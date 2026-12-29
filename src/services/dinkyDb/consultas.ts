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
  const nombre = input.nombre.trim().slice(0, 160);
  const correo = input.correo.trim().toLowerCase().slice(0, 180);
  const telefono = (input.telefono ?? '').trim().slice(0, 40);
  const interes = input.interes.trim().slice(0, 1500);
  const servicioInteresId = (input.servicioInteresId ?? '')
    .trim()
    .slice(0, 64)
    .replace(/[^a-zA-Z0-9_-]/g, '');
  const servicioInteresTitulo = (input.servicioInteresTitulo ?? '')
    .trim()
    .slice(0, 120);

  if (!nombre) {
    throw new Error('El nombre es obligatorio.');
  }
  if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    throw new Error('Ingresa un correo electrónico válido.');
  }
  if (!interes) {
    throw new Error('Indica qué servicio te interesa.');
  }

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
      }),
    });
    if (response.ok) {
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
