import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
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
        mensaje: String(raw.mensaje ?? ''),
        servicioId:
          typeof raw.servicioId === 'string' ? raw.servicioId : undefined,
        servicioTitulo:
          typeof raw.servicioTitulo === 'string'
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
