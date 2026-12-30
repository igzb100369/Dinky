import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from '../../firebase';
import {
  contieneHtmlOPeligro,
  esCorreoValido,
  esTelefonoValidoOpcional,
  sanitizarTextoPlano,
} from '../../utils/sanitizacion';
import { obtenerTokenCaptcha } from '../../utils/botProtection';

export const CONSULTAS_SERVICIOS_COL = 'consultas_servicios';

export type EstadoConsultaServicio =
  | 'nueva'
  | 'en_conversacion'
  | 'agendada'
  | 'archivada';

export interface ConsultaServicioItem {
  id: string;
  nombre: string;
  correo: string;
  telefono?: string;
  mensaje: string;
  servicioId?: string;
  servicioTitulo?: string;
  estado: EstadoConsultaServicio;
  notasPrivadas?: string;
  fechaUltimoContacto?: unknown;
  clienteId?: string;
  sesionId?: string;
  convertidaEn?: unknown;
  creadaEn?: unknown;
}

export interface CrearConsultaServicioPublicaInput {
  nombre: string;
  correo: string;
  telefono?: string;
  interes: string;
  servicioInteresId?: string;
  servicioInteresTitulo?: string;
  honeypot?: string;
}

/**
 * Envía una consulta pública de interés en un servicio.
 * Intenta primero /api/consultas-servicios (para notificación por correo y respaldo servidor).
 * Si el backend no logra persistir en Firestore remoto, realiza el alta directa
 * en `consultas_servicios` cumpliendo el esquema estricto de `isValidPublicConsultaServicioCreate`.
 */
export async function crearConsultaServicioPublica(
  input: CrearConsultaServicioPublicaInput,
): Promise<{ id: string; persistidoRemoto: boolean }> {
  const honeypot = (input.honeypot ?? '').trim();
  if (honeypot) {
    throw new Error('Solicitud rechazada por validación de seguridad.');
  }
  const nombre = sanitizarTextoPlano(input.nombre, 160);
  const correo = sanitizarTextoPlano(input.correo, 180).toLowerCase();
  const telefono = sanitizarTextoPlano(input.telefono ?? '', 40);
  const interes = sanitizarTextoPlano(input.interes, 1500);
  const servicioInteresId = sanitizarTextoPlano(input.servicioInteresId ?? '', 64)
    .replace(/[^a-zA-Z0-9_-]/g, '');
  const servicioInteresTitulo = sanitizarTextoPlano(
    input.servicioInteresTitulo ?? '',
    120,
  );

  if (
    contieneHtmlOPeligro(nombre) ||
    contieneHtmlOPeligro(correo) ||
    contieneHtmlOPeligro(telefono) ||
    contieneHtmlOPeligro(interes) ||
    contieneHtmlOPeligro(servicioInteresTitulo)
  ) {
    throw new Error('Los campos no pueden contener código HTML ni scripts.');
  }
  if (!nombre) {
    throw new Error('El nombre es obligatorio.');
  }
  if (!esCorreoValido(correo)) {
    throw new Error('Ingresa un correo electrónico válido.');
  }
  if (!esTelefonoValidoOpcional(telefono)) {
    throw new Error('Ingresa un número de teléfono válido.');
  }
  if (!interes) {
    throw new Error('Indica qué servicio te interesa.');
  }

  const captchaToken = await obtenerTokenCaptcha('consulta_servicio');

  let rechazoServidor: Error | null = null;
  try {
    const response = await fetch('/api/consultas-servicios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre,
        correo,
        ...(telefono ? { telefono } : {}),
        interes,
        ...(servicioInteresId ? { servicioInteresId } : {}),
        ...(servicioInteresTitulo ? { servicioInteresTitulo } : {}),
        ...(captchaToken ? { captchaToken } : {}),
        website: honeypot,
      }),
    });
    if (response.status === 403 || response.status === 429 || response.status === 400) {
      const errData = (await response.json().catch(() => ({}))) as { error?: string };
      rechazoServidor = new Error(
        errData.error || 'No pudimos enviar tu consulta en este momento.',
      );
    } else if (response.ok) {
      const data = (await response.json().catch(() => ({}))) as {
        id?: string;
        persistidoRemoto?: boolean;
      };
      if (data.persistidoRemoto && data.id) {
        return { id: data.id, persistidoRemoto: true };
      }
      // Si el servidor no pudo persistir con adminDb (plan Spark sin credenciales IAM),
      // aseguramos el registro directo en Firestore con el mismo ID generado.
      const id =
        data.id && /^CON-[A-Za-z0-9_-]{4,60}$/.test(data.id)
          ? data.id
          : `CON-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const ahoraIso = new Date().toISOString();
      await setDoc(doc(db, CONSULTAS_SERVICIOS_COL, id), {
        id,
        nombre,
        correo,
        ...(telefono ? { telefono } : {}),
        interes,
        ...(servicioInteresId ? { servicioInteresId } : {}),
        ...(servicioInteresTitulo ? { servicioInteresTitulo } : {}),
        estado: 'nueva',
        notasPrivadas: '',
        creadaEn: ahoraIso,
        actualizadaEn: ahoraIso,
        correoEnviado: false,
      });
      return { id, persistidoRemoto: true };
    }
  } catch {
    // Fallback directo a Firestore cumpliendo las reglas públicas estrictas
  }
  if (rechazoServidor) {
    throw rechazoServidor;
  }

  const id = `CON-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const ahoraIso = new Date().toISOString();
  try {
    await setDoc(doc(db, CONSULTAS_SERVICIOS_COL, id), {
      id,
      nombre,
      correo,
      ...(telefono ? { telefono } : {}),
      interes,
      ...(servicioInteresId ? { servicioInteresId } : {}),
      ...(servicioInteresTitulo ? { servicioInteresTitulo } : {}),
      estado: 'nueva',
      notasPrivadas: '',
      creadaEn: ahoraIso,
      actualizadaEn: ahoraIso,
      correoEnviado: false,
    });
    return { id, persistidoRemoto: true };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `${CONSULTAS_SERVICIOS_COL}/${id}`,
    );
    throw error;
  }
}

export async function listarConsultasServicios(
  maxResultados = 200,
): Promise<ConsultaServicioItem[]> {
  try {
    const q = query(
      collection(db, CONSULTAS_SERVICIOS_COL),
      orderBy('creadaEn', 'desc'),
      limit(maxResultados),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const raw = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        nombre: String(raw.nombre ?? ''),
        correo: String(raw.correo ?? ''),
        telefono: typeof raw.telefono === 'string' ? raw.telefono : undefined,
        mensaje: String(raw.interes ?? raw.mensaje ?? ''),
        servicioId:
          typeof raw.servicioInteresId === 'string'
            ? raw.servicioInteresId
            : typeof raw.servicioId === 'string'
              ? raw.servicioId
              : undefined,
        servicioTitulo:
          typeof raw.servicioInteresTitulo === 'string'
            ? raw.servicioInteresTitulo
            : typeof raw.servicioTitulo === 'string'
              ? raw.servicioTitulo
              : undefined,
        estado:
          raw.estado === 'en_conversacion' ||
          raw.estado === 'agendada' ||
          raw.estado === 'archivada'
            ? raw.estado
            : 'nueva',
        notasPrivadas:
          typeof raw.notasPrivadas === 'string' ? raw.notasPrivadas : undefined,
        fechaUltimoContacto: raw.fechaUltimoContacto,
        clienteId:
          typeof raw.clienteId === 'string' ? raw.clienteId : undefined,
        sesionId: typeof raw.sesionId === 'string' ? raw.sesionId : undefined,
        convertidaEn: raw.convertidaEn,
        creadaEn: raw.creadaEn,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, CONSULTAS_SERVICIOS_COL);
    throw error;
  }
}

export async function actualizarConsultaServicio(
  id: string,
  patch: Partial<
    Pick<
      ConsultaServicioItem,
      | 'estado'
      | 'notasPrivadas'
      | 'telefono'
      | 'clienteId'
      | 'sesionId'
      | 'convertidaEn'
    >
  > & { marcarUltimoContacto?: boolean },
): Promise<void> {
  const ref = doc(db, CONSULTAS_SERVICIOS_COL, id);
  const payload: Record<string, unknown> = { ...patch };
  delete payload.marcarUltimoContacto;
  if (patch.marcarUltimoContacto) {
    payload.fechaUltimoContacto = serverTimestamp();
  }
  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${CONSULTAS_SERVICIOS_COL}/${id}`,
    );
    throw error;
  }
}
