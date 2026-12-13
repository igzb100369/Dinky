import {
  collection,
  deleteDoc,
  doc,
  type DocumentReference,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  calcularConsistenciaValidacion,
  type DiagnosticoCalculado,
  normalizarCorreo,
} from '../engine/archetypeEngine';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  BLUEPRINT_LIMITS,
  CANAL_CAPTACION_REFERIDO,
  CitaPublica,
  Cliente,
  PERFIL_ESTUDIO_INICIAL,
  PerfilEstudio,
  Sesion,
  STUDIO_OWNER_EMAIL,
} from '../types/dinky';
import {
  analizarPresupuestoCliente,
  formatearLineaAnalisisPresupuesto,
} from '../utils/presupuestoAnalisis';
import {
  actualizarVerbalizacionEnNotas,
  calcularSintesisPublica,
  VERBALIZACION_VACIA,
} from '../utils/verbalizacion';

const CLIENTES_COL = 'clientes';
const SESIONES_COL = 'sesiones';
const CORREOS_COL = 'correos_unicos';
const CITAS_PUBLICAS_COL = 'citas_publicas';
const SESION_CODIGOS_COL = 'sesion_codigos';
const CONTADORES_DOC = doc(db, 'contadores', 'dinky');
const ALFABETO_CODIGO_CITA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const LONGITUD_CODIGO_RANDOM = 6;

function recortar(valor: string | undefined | null, max: number): string {
  return (valor ?? '').trim().slice(0, max);
}

function formatearSecuencia(prefijo: 'CLI' | 'SES', numero: number): string {
  return `${prefijo}-${String(numero).padStart(4, '0')}`;
}

export function generarCodigoCita(): string {
  const chars: string[] = [];
  const limiteSinSesgo =
    Math.floor(256 / ALFABETO_CODIGO_CITA.length) * ALFABETO_CODIGO_CITA.length;

  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    while (chars.length < LONGITUD_CODIGO_RANDOM) {
      const buf = new Uint8Array(16);
      globalThis.crypto.getRandomValues(buf);
      for (const byte of buf) {
        if (byte < limiteSinSesgo) {
          chars.push(ALFABETO_CODIGO_CITA[byte % ALFABETO_CODIGO_CITA.length]);
          if (chars.length >= LONGITUD_CODIGO_RANDOM) break;
        }
      }
    }
  } else {
    for (let i = 0; i < LONGITUD_CODIGO_RANDOM; i += 1) {
      const idx = Math.floor(Math.random() * ALFABETO_CODIGO_CITA.length);
      chars.push(ALFABETO_CODIGO_CITA[idx]);
    }
  }

  return chars.join('');
}

export function normalizarCodigoCita(codigo: string): string {
  return (codigo ?? '').trim().toUpperCase();
}

export function esCodigoCitaValido(codigo: string): boolean {
  return /^[A-Z0-9]{6}$/.test(normalizarCodigoCita(codigo));
}

export function normalizarSesionIdInput(sesionId: string): string {
  const limpio = (sesionId ?? '').trim();
  if (/^ses-\d+$/i.test(limpio)) {
    return limpio.toUpperCase();
  }
  return limpio;
}

function construirCitaLookupKey(sesionId: string, codigoCita: string): string {
  return `${normalizarSesionIdInput(sesionId)}_${normalizarCodigoCita(codigoCita)}`;
}

function construirCitaPublicaDoc(sesion: Sesion, codigoCita: string) {
  return {
    Codigo_cita: normalizarCodigoCita(codigoCita),
    Sesion_ID: recortar(sesion.ID_sesion, BLUEPRINT_LIMITS.citaPublica.Sesion_ID),
    Fecha_sesión: recortar(sesion.Fecha_sesión, BLUEPRINT_LIMITS.citaPublica.Fecha_sesión),
    Zona: recortar(sesion.Zona, BLUEPRINT_LIMITS.citaPublica.Zona),
    Arquetipo: recortar(
      sesion.Arquetipo || 'No definido',
      BLUEPRINT_LIMITS.citaPublica.Arquetipo,
    ),
    Estado: recortar(
      sesion.Estado || 'Pendiente',
      BLUEPRINT_LIMITS.citaPublica.Estado,
    ),
    Actualizado_cliente_at: serverTimestamp(),
  };
}

function parsearFechaLocal(fechaStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((fechaStr ?? '').trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const date = new Date(y, m - 1, d, 0, 0, 0, 0);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return null;
  }
  return date;
}

export function evaluarRegla48Horas(fechaSesion: string): {
  puedeReagendar: boolean;
  horasRestantes: number | null;
  motivoBloqueo: string | null;
} {
  const fecha = parsearFechaLocal(fechaSesion);
  if (!fecha) {
    return {
      puedeReagendar: false,
      horasRestantes: null,
      motivoBloqueo:
        'No puedes reagendar con menos de 48 horas. Contacta al estudio.',
    };
  }
  const horasRestantes = (fecha.getTime() - Date.now()) / 3_600_000;
  if (horasRestantes <= 48) {
    return {
      puedeReagendar: false,
      horasRestantes,
      motivoBloqueo:
        'No puedes reagendar con menos de 48 horas. Contacta al estudio.',
    };
  }
  return {
    puedeReagendar: true,
    horasRestantes,
    motivoBloqueo: null,
  };
}

export function obtenerFechaMinimaReagendado(): string {
  const ahora = new Date();
  const cursor = new Date(
    ahora.getFullYear(),
    ahora.getMonth(),
    ahora.getDate() + 2,
    0,
    0,
    0,
    0,
  );
  while ((cursor.getTime() - Date.now()) / 3_600_000 <= 48) {
    cursor.setDate(cursor.getDate() + 1);
  }
  const y = cursor.getFullYear();
  const m = String(cursor.getMonth() + 1).padStart(2, '0');
  const d = String(cursor.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function reservarSecuencia(opts: {
  cliente?: boolean;
  sesion?: boolean;
}): Promise<{ clienteId?: string; sesionId?: string }> {
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(CONTADORES_DOC);
      const data = snap.exists()
        ? (snap.data() as { nextClienteSeq?: number; nextSesionSeq?: number })
        : {};
      const actualCliente =
        typeof data.nextClienteSeq === 'number' && data.nextClienteSeq >= 1
          ? data.nextClienteSeq
          : 1;
      const actualSesion =
        typeof data.nextSesionSeq === 'number' && data.nextSesionSeq >= 1
          ? data.nextSesionSeq
          : 1;

      const siguienteCliente = opts.cliente ? actualCliente + 1 : actualCliente;
      const siguienteSesion = opts.sesion ? actualSesion + 1 : actualSesion;

      tx.set(CONTADORES_DOC, {
        nextClienteSeq: siguienteCliente,
        nextSesionSeq: siguienteSesion,
      });

      return {
        clienteId: opts.cliente
          ? formatearSecuencia('CLI', actualCliente)
          : undefined,
        sesionId: opts.sesion
          ? formatearSecuencia('SES', actualSesion)
          : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'contadores/dinky');
  }
}

async function calcularEnBackend(input: {
  Bloque_I: string;
  Bloque_II: string;
  Bloque_III: string;
  Bloque_IV: string;
  Matiz_III?: string;
  Nombre_V?: string;
  Consistencia_peso?: string;
  Consistencia_ritmo?: string;
  Consistencia_vacio?: string;
  Consistencia_puntaje?: number | null;
}): Promise<DiagnosticoCalculado> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Debes iniciar sesión como tatuador para calcular sesiones.');
  }
  const token = await user.getIdToken();
  const response = await fetch('/api/sesiones/calcular', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const errBody = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(
      errBody.error || 'Error al calcular el diagnóstico en el servidor.',
    );
  }

  const data = (await response.json()) as { diagnostico: DiagnosticoCalculado };
  return data.diagnostico;
}

function sanitizarCliente(c: Cliente): Cliente {
  const edadRaw = c.Edad;
  const edadNum =
    edadRaw !== null &&
    edadRaw !== undefined &&
    String(edadRaw).trim() !== '' &&
    Number.isFinite(Number(edadRaw))
      ? Math.round(Number(edadRaw))
      : null;
  const edadLimpia =
    edadNum !== null && edadNum >= 1 && edadNum <= 130 ? edadNum : null;
  return {
    ID_cliente: recortar(c.ID_cliente, BLUEPRINT_LIMITS.cliente.ID_cliente),
    Nombre: recortar(c.Nombre, BLUEPRINT_LIMITS.cliente.Nombre),
    Correo: normalizarCorreo(recortar(c.Correo, BLUEPRINT_LIMITS.cliente.Correo)),
    Teléfono: recortar(c.Teléfono, BLUEPRINT_LIMITS.cliente.Teléfono),
    Nro_cedula: recortar(c.Nro_cedula, BLUEPRINT_LIMITS.cliente.Nro_cedula),
    Edad: edadLimpia,
    Género: recortar(c.Género, BLUEPRINT_LIMITS.cliente.Género),
    Canal_captacion: recortar(c.Canal_captacion, BLUEPRINT_LIMITS.cliente.Canal_captacion),
    Alergias: recortar(c.Alergias, BLUEPRINT_LIMITS.cliente.Alergias),
    Consentimiento: Boolean(c.Consentimiento),
    Timestamp_consentimiento: recortar(
      c.Timestamp_consentimiento,
      BLUEPRINT_LIMITS.cliente.Timestamp_consentimiento,
    ),
    Tipo_cliente: recortar(c.Tipo_cliente || 'Nuevo', BLUEPRINT_LIMITS.cliente.Tipo_cliente),
    Notas: recortar(c.Notas, BLUEPRINT_LIMITS.cliente.Notas),
    Estilo_deseado: recortar(c.Estilo_deseado, BLUEPRINT_LIMITS.cliente.Estilo_deseado),
    Color_deseado: recortar(c.Color_deseado, BLUEPRINT_LIMITS.cliente.Color_deseado),
    Nivel_detalle_deseado: recortar(
      c.Nivel_detalle_deseado,
      BLUEPRINT_LIMITS.cliente.Nivel_detalle_deseado,
    ),
    Imagen_referencia_url: recortar(
      c.Imagen_referencia_url,
      BLUEPRINT_LIMITS.cliente.Imagen_referencia_url,
    ),
    Fecha_registro: recortar(c.Fecha_registro, BLUEPRINT_LIMITS.cliente.Fecha_registro),
  };
}

function construirSesionConDiagnostico(
  s: Omit<
    Sesion,
    | 'Arquetipo'
    | 'Consistencia'
    | 'Estilo_recomendado'
    | 'Tamaño_recomendado'
    | 'Sesiones_recomendadas'
    | 'Presupuesto_estimado'
    | 'Frase_autor'
  >,
  diag: DiagnosticoCalculado,
): Sesion {
  const consistenciaCalc = calcularConsistenciaValidacion({
    Consistencia_peso: s.Consistencia_peso,
    Consistencia_ritmo: s.Consistencia_ritmo,
    Consistencia_vacio: s.Consistencia_vacio,
    Consistencia_puntaje: s.Consistencia_puntaje,
  });

  return {
    ID_sesion: recortar(s.ID_sesion, BLUEPRINT_LIMITS.sesion.ID_sesion),
    Cliente_ID: recortar(s.Cliente_ID, BLUEPRINT_LIMITS.sesion.Cliente_ID),
    Correo_cliente: normalizarCorreo(
      recortar(s.Correo_cliente, BLUEPRINT_LIMITS.sesion.Correo_cliente),
    ),
    Fecha_sesión: recortar(s.Fecha_sesión, BLUEPRINT_LIMITS.sesion.Fecha_sesión),
    Bloque_I: recortar(s.Bloque_I, BLUEPRINT_LIMITS.sesion.Bloque_I),
    Bloque_II: recortar(s.Bloque_II, BLUEPRINT_LIMITS.sesion.Bloque_II),
    Bloque_III: recortar(s.Bloque_III, BLUEPRINT_LIMITS.sesion.Bloque_III),
    Bloque_IV: recortar(s.Bloque_IV, BLUEPRINT_LIMITS.sesion.Bloque_IV),
    Detalle_V: recortar(s.Detalle_V, BLUEPRINT_LIMITS.sesion.Detalle_V),
    Origen_V: recortar(s.Origen_V, BLUEPRINT_LIMITS.sesion.Origen_V),
    Transformación_V: recortar(
      s.Transformación_V,
      BLUEPRINT_LIMITS.sesion.Transformación_V,
    ),
    Nombre_V: recortar(s.Nombre_V, BLUEPRINT_LIMITS.sesion.Nombre_V),
    Notas_sesión: recortar(s.Notas_sesión, BLUEPRINT_LIMITS.sesion.Notas_sesión),
    Estilo: recortar(s.Estilo, BLUEPRINT_LIMITS.sesion.Estilo),
    Tamaño: recortar(s.Tamaño, BLUEPRINT_LIMITS.sesion.Tamaño),
    Zona: recortar(s.Zona, BLUEPRINT_LIMITS.sesion.Zona),
    Sesiones_estimadas: recortar(
      s.Sesiones_estimadas,
      BLUEPRINT_LIMITS.sesion.Sesiones_estimadas,
    ),
    Nivel_detalle: recortar(s.Nivel_detalle, BLUEPRINT_LIMITS.sesion.Nivel_detalle),
    Cover_up: recortar(s.Cover_up, BLUEPRINT_LIMITS.sesion.Cover_up),
    Monto_acordado: recortar(s.Monto_acordado, BLUEPRINT_LIMITS.sesion.Monto_acordado),
    Estado: recortar(s.Estado || 'Pendiente', BLUEPRINT_LIMITS.sesion.Estado),
    Arquetipo: recortar(diag.Arquetipo, BLUEPRINT_LIMITS.sesion.Arquetipo),
    Consistencia: recortar(diag.Consistencia, BLUEPRINT_LIMITS.sesion.Consistencia),
    Estilo_recomendado: recortar(
      diag.Estilo_recomendado,
      BLUEPRINT_LIMITS.sesion.Estilo_recomendado,
    ),
    Tamaño_recomendado: recortar(
      diag.Tamaño_recomendado,
      BLUEPRINT_LIMITS.sesion.Tamaño_recomendado,
    ),
    Sesiones_recomendadas: recortar(
      diag.Sesiones_recomendadas,
      BLUEPRINT_LIMITS.sesion.Sesiones_recomendadas,
    ),
    Presupuesto_estimado: recortar(
      diag.Presupuesto_estimado,
      BLUEPRINT_LIMITS.sesion.Presupuesto_estimado,
    ),
    Frase_autor: recortar(diag.Frase_autor, BLUEPRINT_LIMITS.sesion.Frase_autor),
    Matiz_III: recortar(s.Matiz_III, BLUEPRINT_LIMITS.sesion.Matiz_III),
    Consistencia_peso: recortar(
      s.Consistencia_peso,
      BLUEPRINT_LIMITS.sesion.Consistencia_peso,
    ),
    Consistencia_ritmo: recortar(
      s.Consistencia_ritmo,
      BLUEPRINT_LIMITS.sesion.Consistencia_ritmo,
    ),
    Consistencia_vacio: recortar(
      s.Consistencia_vacio,
      BLUEPRINT_LIMITS.sesion.Consistencia_vacio,
    ),
    Consistencia_puntaje: consistenciaCalc.puntaje,
    ...(s.Codigo_cita && esCodigoCitaValido(s.Codigo_cita)
      ? { Codigo_cita: normalizarCodigoCita(s.Codigo_cita) }
      : {}),
  };
}

export function subscribeClientes(
  onData: (clientes: Cliente[]) => void,
  onError?: (error: Error) => void,
): () => void {
  const q = query(
    collection(db, CLIENTES_COL),
    orderBy('Fecha_registro', 'desc'),
    limit(200),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as Cliente);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, CLIENTES_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export function subscribeSesiones(
  onData: (sesiones: Sesion[]) => void,
  onError?: (error: Error) => void,
): () => void {
  const q = query(
    collection(db, SESIONES_COL),
    orderBy('Fecha_sesión', 'desc'),
    limit(300),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as Sesion);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, SESIONES_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export function subscribeSesionCodigos(
  onData: (codigosPorSesion: Record<string, string>) => void,
  onError?: (error: Error) => void,
): () => void {
  const q = query(collection(db, SESION_CODIGOS_COL), limit(300));
  return onSnapshot(
    q,
    (snapshot) => {
      const mapa: Record<string, string> = {};
      for (const d of snapshot.docs) {
        const data = d.data() as { Sesion_ID?: string; Codigo_cita?: string };
        if (data.Sesion_ID && data.Codigo_cita) {
          mapa[data.Sesion_ID] = data.Codigo_cita;
        }
      }
      onData(mapa);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, SESION_CODIGOS_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function asegurarCodigosCitasFaltantes(
  sesiones: Sesion[],
  codigosActuales: Record<string, string>,
): Promise<void> {
  const faltantes = sesiones.filter((s) => {
    if (!s.ID_sesion) return false;
    const codigoSesionValido = Boolean(s.Codigo_cita && esCodigoCitaValido(s.Codigo_cita));
    const codigoMapaValido = Boolean(
      codigosActuales[s.ID_sesion] && esCodigoCitaValido(codigosActuales[s.ID_sesion]),
    );
    return !codigoSesionValido || !codigoMapaValido;
  });
  if (faltantes.length === 0) return;

  try {
    for (let i = 0; i < faltantes.length; i += 80) {
      const lote = faltantes.slice(i, i + 80);
      const batch = writeBatch(db);
      for (const s of lote) {
        const existenteSesion =
          s.Codigo_cita && esCodigoCitaValido(s.Codigo_cita)
            ? normalizarCodigoCita(s.Codigo_cita)
            : undefined;
        const existenteMapa =
          codigosActuales[s.ID_sesion] && esCodigoCitaValido(codigosActuales[s.ID_sesion])
            ? normalizarCodigoCita(codigosActuales[s.ID_sesion])
            : undefined;
        const codigo = existenteSesion ?? existenteMapa ?? generarCodigoCita();

        if (s.Codigo_cita !== codigo) {
          batch.update(doc(db, SESIONES_COL, s.ID_sesion), {
            Codigo_cita: codigo,
          });
        }
        batch.set(doc(db, SESION_CODIGOS_COL, s.ID_sesion), {
          Sesion_ID: s.ID_sesion,
          Codigo_cita: codigo,
        });
        batch.set(
          doc(db, CITAS_PUBLICAS_COL, construirCitaLookupKey(s.ID_sesion, codigo)),
          construirCitaPublicaDoc(s, codigo),
        );
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SESION_CODIGOS_COL);
  }
}

export async function obtenerDatosParaEstadisticas(): Promise<{
  clientes: Cliente[];
  sesiones: Sesion[];
}> {
  try {
    const [clientesSnap, sesionesSnap] = await Promise.all([
      getDocs(collection(db, CLIENTES_COL)),
      getDocs(collection(db, SESIONES_COL)),
    ]);
    return {
      clientes: clientesSnap.docs.map((d) => d.data() as Cliente),
      sesiones: sesionesSnap.docs.map((d) => d.data() as Sesion),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `${CLIENTES_COL},${SESIONES_COL}`);
  }
}

function assertStudioOwnerAuth(): void {
  const user = auth.currentUser;
  const email = (user?.email ?? '').trim().toLowerCase();
  if (
    !user ||
    !user.emailVerified ||
    email !== STUDIO_OWNER_EMAIL.toLowerCase()
  ) {
    throw new Error('Acceso restringido al tatuador autenticado.');
  }
}

async function commitBatchDeletes(refs: DocumentReference[]): Promise<void> {
  const unicas = new Map<string, DocumentReference>();
  for (const ref of refs) {
    unicas.set(ref.path, ref);
  }
  const lista = Array.from(unicas.values());
  for (let i = 0; i < lista.length; i += 400) {
    const lote = lista.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const ref of lote) {
      batch.delete(ref);
    }
    await batch.commit();
  }
}

async function recolectarRefsRelacionadasSesiones(
  sesiones: Sesion[],
): Promise<DocumentReference[]> {
  const refs: DocumentReference[] = [];
  const sesionIds = sesiones
    .map((s) => s.ID_sesion)
    .filter((id) => Boolean(id && BLUEPRINT_LIMITS.ID_PATTERN.test(id)));

  for (const s of sesiones) {
    if (!s.ID_sesion || !BLUEPRINT_LIMITS.ID_PATTERN.test(s.ID_sesion)) continue;
    refs.push(doc(db, SESIONES_COL, s.ID_sesion));
    refs.push(doc(db, SESION_CODIGOS_COL, s.ID_sesion));
    if (s.Codigo_cita && esCodigoCitaValido(s.Codigo_cita)) {
      refs.push(
        doc(
          db,
          CITAS_PUBLICAS_COL,
          construirCitaLookupKey(s.ID_sesion, s.Codigo_cita),
        ),
      );
    }
  }

  for (let i = 0; i < sesionIds.length; i += 30) {
    const chunk = sesionIds.slice(i, i + 30);
    const citasSnap = await getDocs(
      query(collection(db, CITAS_PUBLICAS_COL), where('Sesion_ID', 'in', chunk)),
    ).catch(() => null);
    if (citasSnap) {
      for (const d of citasSnap.docs) {
        refs.push(d.ref);
      }
    }
  }

  return refs;
}

export async function eliminarClienteYSesiones(cliente: Cliente): Promise<{
  sesionesEliminadas: number;
  sesionIds: string[];
}> {
  assertStudioOwnerAuth();

  if (!cliente.ID_cliente || !BLUEPRINT_LIMITS.ID_PATTERN.test(cliente.ID_cliente)) {
    throw new Error('ID de cliente inválido.');
  }

  const correoNorm = normalizarCorreo(cliente.Correo || '');
  const path = `${CLIENTES_COL}/${cliente.ID_cliente}`;

  try {
    const [porIdSnap, porCorreoSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, SESIONES_COL),
          where('Cliente_ID', '==', cliente.ID_cliente),
        ),
      ),
      correoNorm
        ? getDocs(
            query(
              collection(db, SESIONES_COL),
              where('Correo_cliente', '==', correoNorm),
            ),
          )
        : Promise.resolve(null),
    ]);

    const mapaSesiones = new Map<string, Sesion>();
    for (const d of porIdSnap.docs) {
      const ses = d.data() as Sesion;
      mapaSesiones.set(ses.ID_sesion || d.id, {
        ...ses,
        ID_sesion: ses.ID_sesion || d.id,
      });
    }
    if (porCorreoSnap) {
      for (const d of porCorreoSnap.docs) {
        const ses = d.data() as Sesion;
        mapaSesiones.set(ses.ID_sesion || d.id, {
          ...ses,
          ID_sesion: ses.ID_sesion || d.id,
        });
      }
    }

    const sesionesCliente = Array.from(mapaSesiones.values());
    const refs = await recolectarRefsRelacionadasSesiones(sesionesCliente);
    refs.push(doc(db, CLIENTES_COL, cliente.ID_cliente));

    if (correoNorm) {
      const correoRef = doc(db, CORREOS_COL, correoNorm);
      const correoSnap = await getDoc(correoRef).catch(() => null);
      if (correoSnap?.exists()) {
        const ownerId = (correoSnap.data() as { clienteId?: string }).clienteId;
        if (!ownerId || ownerId === cliente.ID_cliente) {
          refs.push(correoRef);
        }
      }
    }

    await commitBatchDeletes(refs);
    return {
      sesionesEliminadas: sesionesCliente.length,
      sesionIds: sesionesCliente.map((s) => s.ID_sesion),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function eliminarSesion(
  sesion: Sesion,
  codigoCitaAlternativo?: string,
): Promise<void> {
  assertStudioOwnerAuth();

  const sesionId = (sesion.ID_sesion ?? '').trim();
  if (!sesionId || !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) {
    throw new Error('ID de sesión inválido.');
  }

  const path = `${SESIONES_COL}/${sesionId}`;
  try {
    const refs = await recolectarRefsRelacionadasSesiones([sesion]);

    const codigoAlt = codigoCitaAlternativo
      ? normalizarCodigoCita(codigoCitaAlternativo)
      : '';
    if (codigoAlt && esCodigoCitaValido(codigoAlt)) {
      refs.push(
        doc(db, CITAS_PUBLICAS_COL, construirCitaLookupKey(sesionId, codigoAlt)),
      );
    }

    const codigoSnap = await getDoc(doc(db, SESION_CODIGOS_COL, sesionId)).catch(
      () => null,
    );
    if (codigoSnap?.exists()) {
      const codigoDoc = (codigoSnap.data() as { Codigo_cita?: string }).Codigo_cita;
      if (codigoDoc && esCodigoCitaValido(codigoDoc)) {
        refs.push(
          doc(
            db,
            CITAS_PUBLICAS_COL,
            construirCitaLookupKey(sesionId, normalizarCodigoCita(codigoDoc)),
          ),
        );
      }
    }

    await commitBatchDeletes(refs);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function crearCliente(
  datos: Omit<Cliente, 'ID_cliente' | 'Fecha_registro' | 'Timestamp_consentimiento'> & {
    ID_cliente?: string;
    Fecha_registro?: string;
    Timestamp_consentimiento?: string;
  },
): Promise<Cliente> {
  const correoNorm = normalizarCorreo(datos.Correo);
  if (!correoNorm) {
    throw new Error('El correo electrónico es obligatorio.');
  }

  // Verificar duplicado antes de reservar secuencia
  const idxRef = doc(db, CORREOS_COL, correoNorm);
  try {
    const idxSnap = await getDoc(idxRef);
    if (idxSnap.exists()) {
      throw new Error('Ya existe un cliente registrado con ese correo electrónico.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Ya existe')) {
      throw err;
    }
    // Si no existía o falla lectura, el writeBatch validará en reglas
  }

  const ahora = new Date().toISOString();
  let id =
    datos.ID_cliente && BLUEPRINT_LIMITS.ID_PATTERN.test(datos.ID_cliente)
      ? datos.ID_cliente
      : (await reservarSecuencia({ cliente: true })).clienteId!;

  if (!datos.ID_cliente) {
    for (let i = 0; i < 5; i += 1) {
      const existingSnap = await getDoc(doc(db, CLIENTES_COL, id)).catch(() => null);
      if (!existingSnap || !existingSnap.exists()) break;
      id = (await reservarSecuencia({ cliente: true })).clienteId!;
    }
  }

  const cliente = sanitizarCliente({
    ...datos,
    ID_cliente: id,
    Correo: correoNorm,
    Timestamp_consentimiento: datos.Consentimiento
      ? datos.Timestamp_consentimiento || ahora
      : '',
    Fecha_registro: datos.Fecha_registro || ahora,
  });

  const path = `${CLIENTES_COL}/${cliente.ID_cliente}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, CORREOS_COL, cliente.Correo), {
      clienteId: cliente.ID_cliente,
    });
    batch.set(doc(db, CLIENTES_COL, cliente.ID_cliente), cliente);
    await batch.commit();
    return cliente;
  } catch (error) {
    const existingIdx = await getDoc(idxRef).catch(() => null);
    if (existingIdx?.exists()) {
      throw new Error('Ya existe un cliente registrado con ese correo electrónico.');
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function actualizarCliente(
  cliente: Cliente,
  correoAnterior?: string,
): Promise<Cliente> {
  const limpio = sanitizarCliente(cliente);
  const path = `${CLIENTES_COL}/${limpio.ID_cliente}`;
  const anteriorNorm = correoAnterior ? normalizarCorreo(correoAnterior) : limpio.Correo;

  if (anteriorNorm !== limpio.Correo) {
    const nuevoIdx = await getDoc(doc(db, CORREOS_COL, limpio.Correo));
    if (nuevoIdx.exists() && nuevoIdx.data()?.clienteId !== limpio.ID_cliente) {
      throw new Error('Ya existe otro cliente con ese correo electrónico.');
    }
  }

  try {
    await updateDoc(doc(db, CLIENTES_COL, limpio.ID_cliente), {
      Nombre: limpio.Nombre,
      Correo: limpio.Correo,
      Teléfono: limpio.Teléfono,
      Nro_cedula: limpio.Nro_cedula,
      Edad: limpio.Edad,
      Género: limpio.Género,
      Canal_captacion: limpio.Canal_captacion,
      Alergias: limpio.Alergias,
      Consentimiento: limpio.Consentimiento,
      Timestamp_consentimiento: limpio.Timestamp_consentimiento,
      Tipo_cliente: limpio.Tipo_cliente,
      Notas: limpio.Notas,
      Estilo_deseado: limpio.Estilo_deseado,
      Color_deseado: limpio.Color_deseado,
      Nivel_detalle_deseado: limpio.Nivel_detalle_deseado,
      Imagen_referencia_url: limpio.Imagen_referencia_url,
    });

    if (anteriorNorm !== limpio.Correo) {
      await setDoc(doc(db, CORREOS_COL, limpio.Correo), {
        clienteId: limpio.ID_cliente,
      });
      if (anteriorNorm) {
        await deleteDoc(doc(db, CORREOS_COL, anteriorNorm)).catch(() => {});
      }
    }

    return limpio;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface ResultadoNotificacionCorreo {
  intentado: boolean;
  enviado: boolean;
  motivo?: string;
  mensaje?: string;
}

async function notificarSesionConfirmada(
  sesion: Sesion,
  nombreCliente?: string,
): Promise<ResultadoNotificacionCorreo> {
  try {
    const user = auth.currentUser;
    if (!user) {
      return {
        intentado: false,
        enviado: false,
        motivo: 'NO_AUTH',
        mensaje: 'Sesión guardada sin sesión autenticada para notificar.',
      };
    }

    let nombreFinal = (nombreCliente ?? '').trim();
    if (!nombreFinal && sesion.Cliente_ID) {
      const cliSnap = await getDoc(doc(db, CLIENTES_COL, sesion.Cliente_ID)).catch(
        () => null,
      );
      if (cliSnap?.exists()) {
        const cliData = cliSnap.data() as Partial<Cliente>;
        if (typeof cliData.Nombre === 'string') {
          nombreFinal = cliData.Nombre.trim();
        }
      }
    }

    const token = await user.getIdToken();
    const res = await fetch('/api/notificaciones/sesion-confirmada', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        sesionId: sesion.ID_sesion,
        toEmail: sesion.Correo_cliente,
        nombreCliente: nombreFinal || sesion.Correo_cliente,
        fechaSesion: sesion.Fecha_sesión,
        zona: sesion.Zona,
        arquetipo: sesion.Arquetipo,
        fraseAutor: sesion.Frase_autor,
      }),
    });

    const body = (await res.json().catch(() => ({}))) as {
      enviado?: boolean;
      motivo?: string;
      error?: string;
    };

    if (res.ok && body.enviado) {
      return {
        intentado: true,
        enviado: true,
        mensaje: `Correo de confirmación enviado a ${sesion.Correo_cliente}.`,
      };
    }

    if (body.motivo === 'SENDGRID_NOT_CONFIGURED') {
      return {
        intentado: true,
        enviado: false,
        motivo: body.motivo,
        mensaje:
          'Sesión confirmada. Configura SENDGRID_API_KEY y SENDGRID_FROM_EMAIL en Secrets para enviar correos automáticos.',
      };
    }

    return {
      intentado: true,
      enviado: false,
      motivo: body.motivo || 'SENDGRID_ERROR',
      mensaje:
        body.error || 'Sesión confirmada, pero no se pudo enviar el correo al cliente.',
    };
  } catch {
    return {
      intentado: true,
      enviado: false,
      motivo: 'NETWORK_ERROR',
      mensaje: 'Sesión confirmada, pero falló la conexión con el servicio de correo.',
    };
  }
}

export async function crearSesion(
  datos: Omit<
    Sesion,
    | 'ID_sesion'
    | 'Arquetipo'
    | 'Consistencia'
    | 'Estilo_recomendado'
    | 'Tamaño_recomendado'
    | 'Sesiones_recomendadas'
    | 'Presupuesto_estimado'
    | 'Frase_autor'
  > & { ID_sesion?: string },
  opciones?: {
    nombreCliente?: string;
    onNotificacion?: (res: ResultadoNotificacionCorreo) => void;
  },
): Promise<Sesion> {
  if (!datos.Cliente_ID) {
    throw new Error('No se puede crear una sesión sin un cliente existente.');
  }

  // Cálculo determinista en el backend
  const diag = await calcularEnBackend({
    Bloque_I: datos.Bloque_I,
    Bloque_II: datos.Bloque_II,
    Bloque_III: datos.Bloque_III,
    Bloque_IV: datos.Bloque_IV,
    Matiz_III: datos.Matiz_III,
    Nombre_V: datos.Nombre_V,
    Consistencia_peso: datos.Consistencia_peso,
    Consistencia_ritmo: datos.Consistencia_ritmo,
    Consistencia_vacio: datos.Consistencia_vacio,
    Consistencia_puntaje: datos.Consistencia_puntaje,
  });

  let id =
    datos.ID_sesion && BLUEPRINT_LIMITS.ID_PATTERN.test(datos.ID_sesion)
      ? datos.ID_sesion
      : (await reservarSecuencia({ sesion: true })).sesionId!;

  if (!datos.ID_sesion) {
    for (let i = 0; i < 5; i += 1) {
      const existingSnap = await getDoc(doc(db, SESIONES_COL, id)).catch(() => null);
      if (!existingSnap || !existingSnap.exists()) break;
      id = (await reservarSecuencia({ sesion: true })).sesionId!;
    }
  }

  const codigoCita =
    datos.Codigo_cita && esCodigoCitaValido(datos.Codigo_cita)
      ? normalizarCodigoCita(datos.Codigo_cita)
      : generarCodigoCita();

  const sesion = construirSesionConDiagnostico(
    { ...datos, ID_sesion: id, Codigo_cita: codigoCita },
    diag,
  );

  const path = `${SESIONES_COL}/${sesion.ID_sesion}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, SESIONES_COL, sesion.ID_sesion), sesion);
    batch.set(doc(db, SESION_CODIGOS_COL, sesion.ID_sesion), {
      Sesion_ID: sesion.ID_sesion,
      Codigo_cita: codigoCita,
    });
    batch.set(
      doc(db, CITAS_PUBLICAS_COL, construirCitaLookupKey(sesion.ID_sesion, codigoCita)),
      construirCitaPublicaDoc(sesion, codigoCita),
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  if (sesion.Estado === 'Confirmada') {
    const notif = await notificarSesionConfirmada(sesion, opciones?.nombreCliente);
    opciones?.onNotificacion?.(notif);
  }

  return sesion;
}

export async function actualizarSesion(
  sesion: Sesion,
  opciones?: {
    estadoAnterior?: string;
    nombreCliente?: string;
    onNotificacion?: (res: ResultadoNotificacionCorreo) => void;
  },
): Promise<Sesion> {
  // Recalcular siempre de forma determinista en el backend al guardar
  const diag = await calcularEnBackend({
    Bloque_I: sesion.Bloque_I,
    Bloque_II: sesion.Bloque_II,
    Bloque_III: sesion.Bloque_III,
    Bloque_IV: sesion.Bloque_IV,
    Matiz_III: sesion.Matiz_III,
    Nombre_V: sesion.Nombre_V,
    Consistencia_peso: sesion.Consistencia_peso,
    Consistencia_ritmo: sesion.Consistencia_ritmo,
    Consistencia_vacio: sesion.Consistencia_vacio,
    Consistencia_puntaje: sesion.Consistencia_puntaje,
  });

  const path = `${SESIONES_COL}/${sesion.ID_sesion}`;
  try {
    let codigoFinal =
      sesion.Codigo_cita && esCodigoCitaValido(sesion.Codigo_cita)
        ? normalizarCodigoCita(sesion.Codigo_cita)
        : undefined;

    if (!codigoFinal) {
      const codigoSnap = await getDoc(
        doc(db, SESION_CODIGOS_COL, sesion.ID_sesion),
      ).catch(() => null);
      const codigoExistente = codigoSnap?.exists()
        ? (codigoSnap.data() as { Codigo_cita?: string }).Codigo_cita
        : undefined;
      codigoFinal =
        codigoExistente && esCodigoCitaValido(codigoExistente)
          ? normalizarCodigoCita(codigoExistente)
          : generarCodigoCita();
    }

    const limpia = construirSesionConDiagnostico(
      { ...sesion, Codigo_cita: codigoFinal },
      diag,
    );

    const batch = writeBatch(db);
    batch.update(doc(db, SESIONES_COL, limpia.ID_sesion), {
      Correo_cliente: limpia.Correo_cliente,
      Fecha_sesión: limpia.Fecha_sesión,
      Bloque_I: limpia.Bloque_I,
      Bloque_II: limpia.Bloque_II,
      Bloque_III: limpia.Bloque_III,
      Bloque_IV: limpia.Bloque_IV,
      Detalle_V: limpia.Detalle_V,
      Origen_V: limpia.Origen_V,
      Transformación_V: limpia.Transformación_V,
      Nombre_V: limpia.Nombre_V,
      Notas_sesión: limpia.Notas_sesión,
      Estilo: limpia.Estilo,
      Tamaño: limpia.Tamaño,
      Zona: limpia.Zona,
      Sesiones_estimadas: limpia.Sesiones_estimadas,
      Nivel_detalle: limpia.Nivel_detalle,
      Cover_up: limpia.Cover_up,
      Monto_acordado: limpia.Monto_acordado,
      Estado: limpia.Estado,
      Arquetipo: limpia.Arquetipo,
      Consistencia: limpia.Consistencia,
      Estilo_recomendado: limpia.Estilo_recomendado,
      Tamaño_recomendado: limpia.Tamaño_recomendado,
      Sesiones_recomendadas: limpia.Sesiones_recomendadas,
      Presupuesto_estimado: limpia.Presupuesto_estimado,
      Frase_autor: limpia.Frase_autor,
      Matiz_III: limpia.Matiz_III,
      Consistencia_peso: limpia.Consistencia_peso ?? '',
      Consistencia_ritmo: limpia.Consistencia_ritmo ?? '',
      Consistencia_vacio: limpia.Consistencia_vacio ?? '',
      Consistencia_puntaje: limpia.Consistencia_puntaje ?? null,
      Codigo_cita: codigoFinal,
    });
    batch.set(doc(db, SESION_CODIGOS_COL, limpia.ID_sesion), {
      Sesion_ID: limpia.ID_sesion,
      Codigo_cita: codigoFinal,
    });
    batch.set(
      doc(db, CITAS_PUBLICAS_COL, construirCitaLookupKey(limpia.ID_sesion, codigoFinal)),
      construirCitaPublicaDoc(limpia, codigoFinal),
    );
    await batch.commit();

    if (opciones?.estadoAnterior !== 'Confirmada' && limpia.Estado === 'Confirmada') {
      const notif = await notificarSesionConfirmada(limpia, opciones?.nombreCliente);
      opciones?.onNotificacion?.(notif);
    }

    return limpia;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function calcularDiagnosticoPublico(input: {
  Bloque_I: string;
  Bloque_II: string;
  Bloque_III: string;
  Bloque_IV: string;
  Matiz_III?: string;
}): Promise<DiagnosticoCalculado> {
  const response = await fetch('/api/sesiones/calcular-publico', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const errBody = (await response.json().catch(() => ({}))) as { error?: string };
    if (response.status === 429) {
      throw new Error(
        errBody.error ||
          'Demasiadas peticiones. Espera un minuto e inténtalo de nuevo.',
      );
    }
    throw new Error(
      errBody.error || 'No pudimos calcular tu arquetipo. Intenta de nuevo.',
    );
  }

  return (await response.json()) as DiagnosticoCalculado;
}

export interface FormularioPublicoData {
  nombre: string;
  correo: string;
  mayorDeEdad: string;
  tutorConsentimiento?: {
    nombre: string;
    cedula: string;
    telefono: string;
    correo: string;
    fotoMenorUrl?: string;
    fotoRepresentanteUrl?: string;
    consentimiento: boolean;
    timestamp: string;
  } | null;
  telefono: string;
  cedula: string;
  edad: string;
  genero: string;
  canalCaptacion: string;
  referenteNombre?: string;
  referenteCedula?: string;
  alergias: string;
  anticoagulantes: string;
  condicionPiel: string;
  enfermedadSanguinea: string;
  medicamentos: string;
  medicamentosDetalle?: string;
  embarazoLactancia: string;
  diabetes: string;
  epilepsia: string;
  consentimiento: boolean;
  timestampConsentimiento: string;
  fechaTentativa: string;
  zonaCuerpo: string;
  ideaFrase: string;
  estiloDeseado: string;
  colorDeseado: string;
  nivelDetalleDeseado: string;
  imagenReferenciaUrl: string;
  bloqueI?: string;
  bloqueII?: string;
  bloqueIII?: string;
  bloqueIV?: string;
  matizIII?: string;
  rangoPresupuesto?: string;
  diagnostico?: DiagnosticoCalculado;
  intento1?: string;
  intento2?: string;
  categoriaVerbalizacion?: string;
  sintesisFigura?: string;
}

const RATE_LIMIT_ERROR_MSG =
  'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.';
const RATE_LIMIT_VERIFICACIONES_KEY = 'dinky_public_email_checks_v1';
const RATE_LIMIT_ENVIOS_KEY = 'dinky_public_submits_v1';
const RATE_LIMIT_CONSULTAS_CITA_KEY = 'dinky_public_cita_lookups_v1';
const MAX_VERIFICACIONES_POR_MINUTO = 3;
const VENTANA_VERIFICACION_MS = 60_000;
const MAX_ENVIOS_POR_HORA = 5;
const VENTANA_ENVIO_MS = 3_600_000;
const MAX_CONSULTAS_CITA_POR_MINUTO = 10;

const memRateLimitStore: Record<string, number[]> = {};

function leerTimestampsVentana(key: string, ventanaMs: number): number[] {
  const ahora = Date.now();
  let lista: unknown = memRateLimitStore[key] ?? [];
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(key);
      if (raw) {
        lista = JSON.parse(raw);
      }
    }
  } catch {
    // Fallback en memoria si sessionStorage no está disponible
  }
  if (!Array.isArray(lista)) return [];
  return lista.filter((ts): ts is number => typeof ts === 'number' && ahora - ts < ventanaMs);
}

function guardarTimestampsVentana(key: string, timestamps: number[]): void {
  memRateLimitStore[key] = timestamps;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(key, JSON.stringify(timestamps));
    }
  } catch {
    // Ignorar errores de cuota/modo privado en sessionStorage
  }
}

/**
 * Envío público (nivel cliente, sin login):
 * - Si el correo NO existe: crea 1 registro en Clientes (18 campos), 1 sesión en estado "Pendiente",
 *   y su proyección pública sin PII en `citas_publicas` vinculada mediante `sesion_codigos`.
 * - Si el correo YA existe: NO crea cliente nuevo; crea 1 nueva sesión en estado "Pendiente"
 *   vinculada al Cliente_ID existente y su código de cita único.
 *
 * RIESGO ACEPTADO TEMPORALMENTE:
 * Se mantiene la lectura/escritura pública puntual (sin `list`) en `correos_unicos`, `contadores`
 * y `citas_publicas` mitigada con código no adivinable y rate limiting en cliente.
 */
export async function enviarFormularioPublico(
  form: FormularioPublicoData,
): Promise<{
  nombre: string;
  clienteExistente: boolean;
  codigoCita: string;
  sesionId: string;
}> {
  const ahoraMs = Date.now();
  const verificacionesRecientes = leerTimestampsVentana(
    RATE_LIMIT_VERIFICACIONES_KEY,
    VENTANA_VERIFICACION_MS,
  );
  const enviosRecientes = leerTimestampsVentana(
    RATE_LIMIT_ENVIOS_KEY,
    VENTANA_ENVIO_MS,
  );

  if (
    verificacionesRecientes.length >= MAX_VERIFICACIONES_POR_MINUTO ||
    enviosRecientes.length >= MAX_ENVIOS_POR_HORA
  ) {
    throw new Error(RATE_LIMIT_ERROR_MSG);
  }

  guardarTimestampsVentana(RATE_LIMIT_VERIFICACIONES_KEY, [
    ...verificacionesRecientes,
    ahoraMs,
  ]);

  const correoNormalizado = normalizarCorreo(
    recortar(form.correo, BLUEPRINT_LIMITS.cliente.Correo),
  );
  const ahora = form.timestampConsentimiento || new Date().toISOString();
  const enlaceReferencia = form.imagenReferenciaUrl.trim();
  const referenteNombreLimpio =
    form.canalCaptacion === CANAL_CAPTACION_REFERIDO
      ? (form.referenteNombre ?? '').trim()
      : '';
  const referenteCedulaLimpia =
    form.canalCaptacion === CANAL_CAPTACION_REFERIDO
      ? (form.referenteCedula ?? '').trim()
      : '';
  const textoReferido =
    referenteNombreLimpio && referenteCedulaLimpia
      ? `Referido por: ${referenteNombreLimpio} | Cédula: ${referenteCedulaLimpia}`
      : '';
  const valorMedicamentos =
    form.medicamentos === 'Sí' && (form.medicamentosDetalle ?? '').trim()
      ? `Sí (${(form.medicamentosDetalle ?? '').trim()})`
      : form.medicamentos;
  const bioseguridadAmpliada = `Enfermedad sanguínea: ${form.enfermedadSanguinea} | Medicamentos: ${valorMedicamentos} | Embarazo/lactancia: ${form.embarazoLactancia} | Diabetes: ${form.diabetes} | Epilepsia: ${form.epilepsia}`;
  const edadNum = Number(form.edad);
  const edadValida =
    form.edad.trim() !== '' && !Number.isNaN(edadNum) && edadNum >= 1 && edadNum <= 130
      ? edadNum
      : null;
  const incongruenciaEdad =
    form.mayorDeEdad === 'Sí' && edadValida !== null && edadValida < 19;
  const esMenor = form.mayorDeEdad === 'No' || incongruenciaEdad;
  const estadoMenorTexto = `Menor de edad: ${esMenor ? 'Sí' : 'No'} | Incongruencia detectada: ${incongruenciaEdad ? 'Sí' : 'No'}`;
  const textoTutor =
    esMenor && form.tutorConsentimiento
      ? `Tutor: ${form.tutorConsentimiento.nombre.trim()} | Cédula: ${form.tutorConsentimiento.cedula.trim()} | Teléfono: ${form.tutorConsentimiento.telefono.trim()} | Correo: ${form.tutorConsentimiento.correo.trim()} | Consentimiento: ${form.tutorConsentimiento.consentimiento ? 'Sí' : 'No'} | Fecha: ${form.tutorConsentimiento.timestamp}`
      : '';
  const fotoMenorLimpia = (form.tutorConsentimiento?.fotoMenorUrl ?? '').trim();
  const fotoRepresentanteLimpia = (
    form.tutorConsentimiento?.fotoRepresentanteUrl ?? ''
  ).trim();
  const textoFotosTutor =
    esMenor && form.tutorConsentimiento
      ? `Foto menor: ${fotoMenorLimpia || 'No adjunta'} | Foto representante: ${fotoRepresentanteLimpia || 'No adjunta'}`
      : '';
  const tieneBloquesPreseleccionados = Boolean(
    form.bloqueI &&
      form.bloqueII &&
      form.bloqueIII &&
      form.bloqueIV &&
      form.diagnostico?.Arquetipo,
  );
  const presupuestoClienteLimpio = tieneBloquesPreseleccionados
    ? (form.rangoPresupuesto ?? '').trim()
    : '';
  const analisisPresupuesto =
    presupuestoClienteLimpio && form.diagnostico
      ? analizarPresupuestoCliente(presupuestoClienteLimpio, form.diagnostico)
      : null;
  const textoPresupuestoCliente = presupuestoClienteLimpio
    ? `Presupuesto del cliente: ${presupuestoClienteLimpio}`
    : '';
  const textoAnalisisPresupuestoSesion = analisisPresupuesto
    ? formatearLineaAnalisisPresupuesto(analisisPresupuesto)
    : textoPresupuestoCliente;
  const partesNotas = [
    `Anticoagulantes: ${form.anticoagulantes} · Condición de piel: ${form.condicionPiel}`,
    bioseguridadAmpliada,
    estadoMenorTexto,
  ];
  if (textoTutor) {
    partesNotas.push(textoTutor);
  }
  if (textoFotosTutor) {
    partesNotas.push(textoFotosTutor);
  }
  if (textoReferido) {
    partesNotas.push(textoReferido);
  }
  if (textoPresupuestoCliente) {
    partesNotas.push(textoPresupuestoCliente);
  }
  if (enlaceReferencia) {
    partesNotas.push(`Imagen de referencia: ${enlaceReferencia}`);
  }
  const notasCliente = partesNotas.join('\n');

  let clienteExistenteId: string | null = null;
  try {
    const idxSnap = await getDoc(doc(db, CORREOS_COL, correoNormalizado));
    if (idxSnap.exists()) {
      const data = idxSnap.data() as { clienteId?: string };
      if (data.clienteId) {
        clienteExistenteId = data.clienteId;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${CORREOS_COL}/${correoNormalizado}`);
  }

  const notasSesionBase = [
    esMenor
      ? 'Cita con menor: requiere verificación presencial del representante y cédulas.'
      : '',
    textoAnalisisPresupuestoSesion,
    form.ideaFrase.trim(),
    `Preferencias: ${form.estiloDeseado} · ${form.colorDeseado} · ${form.nivelDetalleDeseado}`,
    enlaceReferencia ? `Referencia: ${enlaceReferencia}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const diagnosticoInicial: DiagnosticoCalculado = tieneBloquesPreseleccionados
    ? form.diagnostico!
    : {
        Arquetipo: 'No definido',
        Consistencia: '',
        Estilo_recomendado: '',
        Tamaño_recomendado: '',
        Sesiones_recomendadas: '',
        Presupuesto_estimado: '',
        Frase_autor: '',
      };

  const bloqueIVal = tieneBloquesPreseleccionados ? (form.bloqueI ?? '') : '';
  const bloqueIIVal = tieneBloquesPreseleccionados ? (form.bloqueII ?? '') : '';
  const bloqueIIIVal = tieneBloquesPreseleccionados ? (form.bloqueIII ?? '') : '';
  const bloqueIVVal = tieneBloquesPreseleccionados ? (form.bloqueIV ?? '') : '';
  const matizIIIVal = tieneBloquesPreseleccionados ? (form.matizIII ?? '') : '';

  const verbalizacionPublica = tieneBloquesPreseleccionados
    ? {
        ...VERBALIZACION_VACIA,
        Intento_1: (form.intento1 ?? '').trim(),
        Intento_2: (form.intento2 ?? '').trim(),
        Categoria: (form.categoriaVerbalizacion ?? '').trim(),
        Sintesis_figura:
          (form.sintesisFigura ?? '').trim() ||
          calcularSintesisPublica({
            intento1: form.intento1 ?? '',
            intento2: form.intento2 ?? '',
          }),
      }
    : VERBALIZACION_VACIA;

  const notasSesionBaseConVerbalizacion = actualizarVerbalizacionEnNotas(
    notasSesionBase,
    verbalizacionPublica,
  );

  if (clienteExistenteId) {
    let { sesionId } = await reservarSecuencia({
      cliente: false,
      sesion: true,
    });
    for (let i = 0; i < 5; i += 1) {
      const existingSes = await getDoc(doc(db, SESIONES_COL, sesionId!)).catch(() => null);
      if (!existingSes || !existingSes.exists()) break;
      sesionId = (await reservarSecuencia({ cliente: false, sesion: true })).sesionId!;
    }

    const constanciaDatosRecurrente = [
      `⚠️ Datos declarados en esta solicitud: Teléfono: ${form.telefono.trim()} | Alergias: ${form.alergias.trim()}`,
      bioseguridadAmpliada,
      estadoMenorTexto,
      textoTutor,
      textoFotosTutor,
      textoReferido,
    ]
      .filter(Boolean)
      .join('\n');
    const notasSesionRecurrente = actualizarVerbalizacionEnNotas(
      [constanciaDatosRecurrente, notasSesionBase].filter(Boolean).join('\n'),
      verbalizacionPublica,
    );

    const codigoCita = generarCodigoCita();
    const sesionPendiente: Sesion = construirSesionConDiagnostico(
      {
        ID_sesion: sesionId!,
        Cliente_ID: clienteExistenteId,
        Correo_cliente: correoNormalizado,
        Fecha_sesión: form.fechaTentativa,
        Bloque_I: bloqueIVal,
        Bloque_II: bloqueIIVal,
        Bloque_III: bloqueIIIVal,
        Bloque_IV: bloqueIVVal,
        Detalle_V: '',
        Origen_V: '',
        Transformación_V: '',
        Nombre_V: '',
        Notas_sesión: notasSesionRecurrente,
        Estilo: '',
        Tamaño: '',
        Zona: form.zonaCuerpo.trim(),
        Sesiones_estimadas: '',
        Nivel_detalle: '',
        Cover_up: '',
        Monto_acordado: '',
        Estado: 'Pendiente',
        Matiz_III: matizIIIVal,
        Codigo_cita: codigoCita,
      },
      diagnosticoInicial,
    );

    const path = `${SESIONES_COL}/${sesionPendiente.ID_sesion}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, SESIONES_COL, sesionPendiente.ID_sesion), sesionPendiente);
      batch.set(doc(db, SESION_CODIGOS_COL, sesionPendiente.ID_sesion), {
        Sesion_ID: sesionPendiente.ID_sesion,
        Codigo_cita: codigoCita,
      });
      batch.set(
        doc(
          db,
          CITAS_PUBLICAS_COL,
          construirCitaLookupKey(sesionPendiente.ID_sesion, codigoCita),
        ),
        construirCitaPublicaDoc(sesionPendiente, codigoCita),
      );
      await batch.commit();
      guardarTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, [
        ...leerTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, VENTANA_ENVIO_MS),
        Date.now(),
      ]);
      return {
        nombre: form.nombre.trim(),
        clienteExistente: true,
        codigoCita,
        sesionId: sesionPendiente.ID_sesion,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  let { clienteId, sesionId } = await reservarSecuencia({
    cliente: true,
    sesion: true,
  });
  for (let i = 0; i < 5; i += 1) {
    const existingCli = await getDoc(doc(db, CLIENTES_COL, clienteId!)).catch(() => null);
    if (!existingCli || !existingCli.exists()) break;
    clienteId = (await reservarSecuencia({ cliente: true, sesion: false })).clienteId!;
  }
  for (let i = 0; i < 5; i += 1) {
    const existingSes = await getDoc(doc(db, SESIONES_COL, sesionId!)).catch(() => null);
    if (!existingSes || !existingSes.exists()) break;
    sesionId = (await reservarSecuencia({ cliente: false, sesion: true })).sesionId!;
  }

  const cliente = sanitizarCliente({
    ID_cliente: clienteId!,
    Nombre: form.nombre.trim(),
    Correo: correoNormalizado,
    Teléfono: form.telefono.trim(),
    Nro_cedula: form.cedula.trim(),
    Edad: Number(form.edad) || null,
    Género: form.genero,
    Canal_captacion: form.canalCaptacion,
    Alergias: form.alergias.trim(),
    Consentimiento: true,
    Timestamp_consentimiento: ahora,
    Tipo_cliente: 'Nuevo',
    Notas: notasCliente,
    Estilo_deseado: form.estiloDeseado,
    Color_deseado: form.colorDeseado,
    Nivel_detalle_deseado: form.nivelDetalleDeseado,
    Imagen_referencia_url: enlaceReferencia,
    Fecha_registro: ahora,
  });

  const codigoCita = generarCodigoCita();
  const sesionPendiente: Sesion = construirSesionConDiagnostico(
    {
      ID_sesion: sesionId!,
      Cliente_ID: cliente.ID_cliente,
      Correo_cliente: correoNormalizado,
      Fecha_sesión: form.fechaTentativa,
      Bloque_I: bloqueIVal,
      Bloque_II: bloqueIIVal,
      Bloque_III: bloqueIIIVal,
      Bloque_IV: bloqueIVVal,
      Detalle_V: '',
      Origen_V: '',
      Transformación_V: '',
      Nombre_V: '',
      Notas_sesión: notasSesionBaseConVerbalizacion,
      Estilo: '',
      Tamaño: '',
      Zona: form.zonaCuerpo.trim(),
      Sesiones_estimadas: '',
      Nivel_detalle: '',
      Cover_up: '',
      Monto_acordado: '',
      Estado: 'Pendiente',
      Matiz_III: matizIIIVal,
      Codigo_cita: codigoCita,
    },
    diagnosticoInicial,
  );

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, CORREOS_COL, correoNormalizado), {
      clienteId: cliente.ID_cliente,
    });
    batch.set(doc(db, CLIENTES_COL, cliente.ID_cliente), cliente);
    batch.set(doc(db, SESIONES_COL, sesionPendiente.ID_sesion), sesionPendiente);
    batch.set(doc(db, SESION_CODIGOS_COL, sesionPendiente.ID_sesion), {
      Sesion_ID: sesionPendiente.ID_sesion,
      Codigo_cita: codigoCita,
    });
    batch.set(
      doc(
        db,
        CITAS_PUBLICAS_COL,
        construirCitaLookupKey(sesionPendiente.ID_sesion, codigoCita),
      ),
      construirCitaPublicaDoc(sesionPendiente, codigoCita),
    );
    await batch.commit();
    guardarTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, [
      ...leerTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, VENTANA_ENVIO_MS),
      Date.now(),
    ]);
    return {
      nombre: cliente.Nombre,
      clienteExistente: false,
      codigoCita,
      sesionId: sesionPendiente.ID_sesion,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${CLIENTES_COL}/${cliente.ID_cliente}`);
  }
}

function sanitizarCitaPublicaLeida(raw: Record<string, unknown>): CitaPublica {
  return {
    Codigo_cita: String(raw.Codigo_cita ?? ''),
    Sesion_ID: String(raw.Sesion_ID ?? ''),
    Fecha_sesión: String(raw['Fecha_sesión'] ?? ''),
    Zona: String(raw.Zona ?? ''),
    Arquetipo: String(raw.Arquetipo ?? ''),
    Estado: String(raw.Estado ?? ''),
  };
}

export async function consultarCitaPublica(
  sesionIdInput: string,
  codigoInput: string,
): Promise<CitaPublica | null> {
  const ahoraMs = Date.now();
  const consultasRecientes = leerTimestampsVentana(
    RATE_LIMIT_CONSULTAS_CITA_KEY,
    VENTANA_VERIFICACION_MS,
  );
  if (consultasRecientes.length >= MAX_CONSULTAS_CITA_POR_MINUTO) {
    throw new Error(RATE_LIMIT_ERROR_MSG);
  }
  guardarTimestampsVentana(RATE_LIMIT_CONSULTAS_CITA_KEY, [
    ...consultasRecientes,
    ahoraMs,
  ]);

  const sesionId = normalizarSesionIdInput(sesionIdInput);
  const codigo = normalizarCodigoCita(codigoInput);

  if (
    !sesionId ||
    sesionId.length > BLUEPRINT_LIMITS.sesion.ID_sesion ||
    !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId) ||
    !esCodigoCitaValido(codigo)
  ) {
    return null;
  }

  const lookupKey = construirCitaLookupKey(sesionId, codigo);
  const path = `${CITAS_PUBLICAS_COL}/${lookupKey}`;
  try {
    const snap = await getDoc(doc(db, CITAS_PUBLICAS_COL, lookupKey));
    if (!snap.exists()) {
      return null;
    }
    const cita = sanitizarCitaPublicaLeida(snap.data() as Record<string, unknown>);
    const estadoActivo =
      cita.Estado === 'Pendiente' || cita.Estado === 'Confirmada';
    if (
      cita.Sesion_ID !== sesionId ||
      normalizarCodigoCita(cita.Codigo_cita) !== codigo ||
      !estadoActivo
    ) {
      return null;
    }
    return cita;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function reagendarCitaPublica(
  sesionIdInput: string,
  codigoInput: string,
  nuevaFechaInput: string,
): Promise<CitaPublica> {
  const sesionId = normalizarSesionIdInput(sesionIdInput);
  const codigo = normalizarCodigoCita(codigoInput);
  const nuevaFecha = (nuevaFechaInput ?? '').trim();

  if (
    !sesionId ||
    sesionId.length > BLUEPRINT_LIMITS.sesion.ID_sesion ||
    !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId) ||
    !esCodigoCitaValido(codigo)
  ) {
    throw new Error(
      'No encontramos una cita con ese ID de sesión y código. Si crees que es un error, contacta al estudio.',
    );
  }
  if (!parsearFechaLocal(nuevaFecha)) {
    throw new Error('Selecciona una fecha válida para reagendar tu cita.');
  }

  const lookupKey = construirCitaLookupKey(sesionId, codigo);
  const path = `${CITAS_PUBLICAS_COL}/${lookupKey}`;
  let citaActual: CitaPublica | null = null;
  try {
    const snap = await getDoc(doc(db, CITAS_PUBLICAS_COL, lookupKey));
    if (snap.exists()) {
      citaActual = sanitizarCitaPublicaLeida(snap.data() as Record<string, unknown>);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (
    !citaActual ||
    citaActual.Sesion_ID !== sesionId ||
    normalizarCodigoCita(citaActual.Codigo_cita) !== codigo ||
    (citaActual.Estado !== 'Pendiente' && citaActual.Estado !== 'Confirmada')
  ) {
    throw new Error(
      'No encontramos una cita con ese ID de sesión y código. Si crees que es un error, contacta al estudio.',
    );
  }

  const reglaActual = evaluarRegla48Horas(citaActual.Fecha_sesión);
  if (!reglaActual.puedeReagendar) {
    throw new Error(
      reglaActual.motivoBloqueo ||
        'No puedes reagendar con menos de 48 horas. Contacta al estudio.',
    );
  }

  if (nuevaFecha === citaActual.Fecha_sesión) {
    throw new Error('Elige una fecha diferente a la actual.');
  }

  const reglaNueva = evaluarRegla48Horas(nuevaFecha);
  if (!reglaNueva.puedeReagendar) {
    throw new Error(
      'La nueva fecha debe tener al menos 48 horas de anticipación.',
    );
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, CITAS_PUBLICAS_COL, lookupKey), {
      Fecha_sesión: nuevaFecha,
      Actualizado_cliente_at: serverTimestamp(),
    });
    batch.update(doc(db, SESIONES_COL, sesionId), {
      Fecha_sesión: nuevaFecha,
    });
    await batch.commit();
    return {
      ...citaActual,
      Fecha_sesión: nuevaFecha,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function guardarArquetipoPendienteSinCita(input: {
  correo: string;
  nombre?: string;
  bloqueI: string;
  bloqueII: string;
  bloqueIII: string;
  bloqueIV: string;
  rangoPresupuesto?: string;
  diagnostico: DiagnosticoCalculado;
  intento1?: string;
  intento2?: string;
  categoriaVerbalizacion?: string;
  sintesisFigura?: string;
}): Promise<{
  correo: string;
  sesionId: string;
  codigoCita: string;
  clienteExistente: boolean;
}> {
  const ahoraMs = Date.now();
  const verificacionesRecientes = leerTimestampsVentana(
    RATE_LIMIT_VERIFICACIONES_KEY,
    VENTANA_VERIFICACION_MS,
  );
  const enviosRecientes = leerTimestampsVentana(
    RATE_LIMIT_ENVIOS_KEY,
    VENTANA_ENVIO_MS,
  );

  if (
    verificacionesRecientes.length >= MAX_VERIFICACIONES_POR_MINUTO ||
    enviosRecientes.length >= MAX_ENVIOS_POR_HORA
  ) {
    throw new Error(RATE_LIMIT_ERROR_MSG);
  }

  guardarTimestampsVentana(RATE_LIMIT_VERIFICACIONES_KEY, [
    ...verificacionesRecientes,
    ahoraMs,
  ]);

  const correoNormalizado = normalizarCorreo(
    recortar(input.correo, BLUEPRINT_LIMITS.cliente.Correo),
  );
  if (
    !correoNormalizado ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoNormalizado)
  ) {
    throw new Error('Ingresa un correo electrónico válido.');
  }

  const nombreBase =
    (input.nombre ?? '').trim() ||
    correoNormalizado.split('@')[0]?.slice(0, 60) ||
    'Cliente Ritual';
  const ahora = new Date().toISOString();

  let clienteExistenteId: string | null = null;
  try {
    const idxSnap = await getDoc(doc(db, CORREOS_COL, correoNormalizado));
    if (idxSnap.exists()) {
      const data = idxSnap.data() as { clienteId?: string };
      if (data.clienteId) {
        clienteExistenteId = data.clienteId;
      }
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.GET,
      `${CORREOS_COL}/${correoNormalizado}`,
    );
  }

  const presupuestoClienteLimpio = (input.rangoPresupuesto ?? '').trim();
  const analisisPresupuesto = presupuestoClienteLimpio
    ? analizarPresupuestoCliente(presupuestoClienteLimpio, input.diagnostico)
    : null;
  const lineaPresupuesto = analisisPresupuesto
    ? formatearLineaAnalisisPresupuesto(analisisPresupuesto)
    : presupuestoClienteLimpio
      ? `Presupuesto del cliente: ${presupuestoClienteLimpio}`
      : '';

  const verbalizacion = {
    ...VERBALIZACION_VACIA,
    Intento_1: (input.intento1 ?? '').trim(),
    Intento_2: (input.intento2 ?? '').trim(),
    Categoria: (input.categoriaVerbalizacion ?? '').trim(),
    Sintesis_figura:
      (input.sintesisFigura ?? '').trim() ||
      calcularSintesisPublica({
        intento1: input.intento1 ?? '',
        intento2: input.intento2 ?? '',
      }),
  };

  const notasBase = [
    'Solicitud de envío de arquetipo por correo (sesión sin fecha agendada).',
    lineaPresupuesto,
  ]
    .filter(Boolean)
    .join('\n');
  const notasConVerbalizacion = actualizarVerbalizacionEnNotas(
    notasBase,
    verbalizacion,
  );

  if (clienteExistenteId) {
    let { sesionId } = await reservarSecuencia({
      cliente: false,
      sesion: true,
    });
    for (let i = 0; i < 5; i += 1) {
      const existingSes = await getDoc(doc(db, SESIONES_COL, sesionId!)).catch(
        () => null,
      );
      if (!existingSes || !existingSes.exists()) break;
      sesionId = (await reservarSecuencia({ cliente: false, sesion: true }))
        .sesionId!;
    }

    const codigoCita = generarCodigoCita();
    const sesionPendiente: Sesion = construirSesionConDiagnostico(
      {
        ID_sesion: sesionId!,
        Cliente_ID: clienteExistenteId,
        Correo_cliente: correoNormalizado,
        Fecha_sesión: '',
        Bloque_I: input.bloqueI,
        Bloque_II: input.bloqueII,
        Bloque_III: input.bloqueIII,
        Bloque_IV: input.bloqueIV,
        Detalle_V: '',
        Origen_V: '',
        Transformación_V: '',
        Nombre_V: '',
        Notas_sesión: notasConVerbalizacion,
        Estilo: '',
        Tamaño: '',
        Zona: 'Por definir',
        Sesiones_estimadas: '',
        Nivel_detalle: '',
        Cover_up: '',
        Monto_acordado: '',
        Estado: 'Pendiente',
        Matiz_III: '',
        Codigo_cita: codigoCita,
      },
      input.diagnostico,
    );

    const path = `${SESIONES_COL}/${sesionPendiente.ID_sesion}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, SESIONES_COL, sesionPendiente.ID_sesion), sesionPendiente);
      batch.set(doc(db, SESION_CODIGOS_COL, sesionPendiente.ID_sesion), {
        Sesion_ID: sesionPendiente.ID_sesion,
        Codigo_cita: codigoCita,
      });
      batch.set(
        doc(
          db,
          CITAS_PUBLICAS_COL,
          construirCitaLookupKey(sesionPendiente.ID_sesion, codigoCita),
        ),
        construirCitaPublicaDoc(sesionPendiente, codigoCita),
      );
      await batch.commit();
      guardarTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, [
        ...leerTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, VENTANA_ENVIO_MS),
        Date.now(),
      ]);
      return {
        correo: correoNormalizado,
        sesionId: sesionPendiente.ID_sesion,
        codigoCita,
        clienteExistente: true,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  let { clienteId, sesionId } = await reservarSecuencia({
    cliente: true,
    sesion: true,
  });
  for (let i = 0; i < 5; i += 1) {
    const existingCli = await getDoc(doc(db, CLIENTES_COL, clienteId!)).catch(
      () => null,
    );
    if (!existingCli || !existingCli.exists()) break;
    clienteId = (await reservarSecuencia({ cliente: true, sesion: false }))
      .clienteId!;
  }
  for (let i = 0; i < 5; i += 1) {
    const existingSes = await getDoc(doc(db, SESIONES_COL, sesionId!)).catch(
      () => null,
    );
    if (!existingSes || !existingSes.exists()) break;
    sesionId = (await reservarSecuencia({ cliente: false, sesion: true }))
      .sesionId!;
  }

  const cliente = sanitizarCliente({
    ID_cliente: clienteId!,
    Nombre: nombreBase,
    Correo: correoNormalizado,
    Teléfono: '',
    Nro_cedula: '',
    Edad: null,
    Género: '',
    Canal_captacion: '',
    Alergias: '',
    Consentimiento: true,
    Timestamp_consentimiento: ahora,
    Tipo_cliente: 'Nuevo',
    Notas: 'Registro rápido desde revelación de arquetipo (pendiente de agendar cita).',
    Estilo_deseado: input.diagnostico.Estilo_recomendado || '',
    Color_deseado: '',
    Nivel_detalle_deseado: '',
    Imagen_referencia_url: '',
    Fecha_registro: ahora,
  });

  const codigoCita = generarCodigoCita();
  const sesionPendiente: Sesion = construirSesionConDiagnostico(
    {
      ID_sesion: sesionId!,
      Cliente_ID: cliente.ID_cliente,
      Correo_cliente: correoNormalizado,
      Fecha_sesión: '',
      Bloque_I: input.bloqueI,
      Bloque_II: input.bloqueII,
      Bloque_III: input.bloqueIII,
      Bloque_IV: input.bloqueIV,
      Detalle_V: '',
      Origen_V: '',
      Transformación_V: '',
      Nombre_V: '',
      Notas_sesión: notasConVerbalizacion,
      Estilo: '',
      Tamaño: '',
      Zona: 'Por definir',
      Sesiones_estimadas: '',
      Nivel_detalle: '',
      Cover_up: '',
      Monto_acordado: '',
      Estado: 'Pendiente',
      Matiz_III: '',
      Codigo_cita: codigoCita,
    },
    input.diagnostico,
  );

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, CORREOS_COL, correoNormalizado), {
      clienteId: cliente.ID_cliente,
    });
    batch.set(doc(db, CLIENTES_COL, cliente.ID_cliente), cliente);
    batch.set(doc(db, SESIONES_COL, sesionPendiente.ID_sesion), sesionPendiente);
    batch.set(doc(db, SESION_CODIGOS_COL, sesionPendiente.ID_sesion), {
      Sesion_ID: sesionPendiente.ID_sesion,
      Codigo_cita: codigoCita,
    });
    batch.set(
      doc(
        db,
        CITAS_PUBLICAS_COL,
        construirCitaLookupKey(sesionPendiente.ID_sesion, codigoCita),
      ),
      construirCitaPublicaDoc(sesionPendiente, codigoCita),
    );
    await batch.commit();
    guardarTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, [
      ...leerTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, VENTANA_ENVIO_MS),
      Date.now(),
    ]);
    return {
      correo: correoNormalizado,
      sesionId: sesionPendiente.ID_sesion,
      codigoCita,
      clienteExistente: false,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `${CLIENTES_COL}/${cliente.ID_cliente}`,
    );
  }
}

const PERFIL_ESTUDIO_LOCAL_KEY = 'dinky_perfil_estudio_cache_v1';

function leerPerfilLocalBrowser(): PerfilEstudio | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(PERFIL_ESTUDIO_LOCAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PerfilEstudio>;
    return {
      ...PERFIL_ESTUDIO_INICIAL,
      ...parsed,
    };
  } catch {
    return null;
  }
}

function guardarPerfilLocalBrowser(perfil: PerfilEstudio): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(PERFIL_ESTUDIO_LOCAL_KEY, JSON.stringify(perfil));
  } catch {
    // Ignorar errores de almacenamiento local
  }
}

export async function obtenerPerfilEstudio(): Promise<PerfilEstudio> {
  try {
    const res = await fetch('/api/perfil-estudio');
    if (res.ok) {
      const data = (await res.json()) as { perfil?: Partial<PerfilEstudio> };
      if (data.perfil) {
        const combinado: PerfilEstudio = {
          ...PERFIL_ESTUDIO_INICIAL,
          ...data.perfil,
        };
        guardarPerfilLocalBrowser(combinado);
        return combinado;
      }
    }
  } catch {
    // Fallback a caché local si el servidor no responde
  }
  return leerPerfilLocalBrowser() ?? PERFIL_ESTUDIO_INICIAL;
}

export async function guardarPerfilEstudio(perfil: PerfilEstudio): Promise<{
  perfil: PerfilEstudio;
  persistidoFirestore: boolean;
}> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Debes iniciar sesión como tatuador para guardar el perfil.');
  }
  const token = await user.getIdToken();
  const res = await fetch('/api/perfil-estudio', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(perfil),
  });

  const body = (await res.json().catch(() => ({}))) as {
    perfil?: PerfilEstudio;
    persistidoFirestore?: boolean;
    error?: string;
  };

  if (!res.ok || !body.perfil) {
    throw new Error(body.error || 'No se pudo guardar el perfil del estudio.');
  }

  guardarPerfilLocalBrowser(body.perfil);
  return {
    perfil: body.perfil,
    persistidoFirestore: Boolean(body.persistidoFirestore),
  };
}

