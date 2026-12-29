import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from '../../firebase';
import {
  PLANTILLAS_FAQ,
  type VerticalFaqId,
} from '../../config/plantillasFaq';
import { SERVICIOS_ESTUDIO_PRINCIPAL_ID } from './servicios';

export const PREGUNTAS_FRECUENTES_COL = 'preguntas_frecuentes';
const MAX_FAQ_POR_ESTUDIO = 100;

export interface FaqItem {
  id: string;
  titulo: string;
  respuesta: string;
  categoria?: string;
  orden: number;
  activa: boolean;
  estudioId: string;
  actualizadoEn?: string;
}

export function normalizarFaqId(raw: string): string {
  const limpio = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  return limpio || `faq-${Date.now().toString(36)}`;
}

export function construirFaqDocId(estudioId: string, id: string): string {
  return `${estudioId}__${id}`;
}

function sanitizarTexto(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLen);
}

function mapearDocFaq(raw: Record<string, unknown>, docId: string): FaqItem | null {
  const id = sanitizarTexto(raw.id, 64);
  const titulo = sanitizarTexto(raw.titulo, 200);
  const respuesta = sanitizarTexto(raw.respuesta, 2500);
  const estudioId = sanitizarTexto(raw.estudioId, 128);
  const categoriaRaw = sanitizarTexto(raw.categoria, 60);
  const ordenRaw = typeof raw.orden === 'number' && Number.isFinite(raw.orden) ? raw.orden : 0;
  const activa = raw.activa !== false;
  const actualizadoEn = sanitizarTexto(raw.actualizadoEn, 64);

  if (!id || !titulo || !respuesta || !estudioId) {
    // fallback if docId matches pattern
    if (!id && !docId) return null;
    if (!titulo || !respuesta || !estudioId) return null;
  }

  return {
    id: id || docId,
    titulo,
    respuesta,
    ...(categoriaRaw ? { categoria: categoriaRaw } : {}),
    orden: Math.max(0, Math.min(1000, Math.round(ordenRaw))),
    activa,
    estudioId,
    ...(actualizadoEn ? { actualizadoEn } : {}),
  };
}

export async function listarPreguntasFrecuentes(opciones?: {
  estudioId?: string;
  soloActivas?: boolean;
}): Promise<FaqItem[]> {
  const estudioId = (opciones?.estudioId ?? SERVICIOS_ESTUDIO_PRINCIPAL_ID).trim();
  const soloActivas = opciones?.soloActivas ?? false;

  try {
    const colRef = collection(db, PREGUNTAS_FRECUENTES_COL);
    const q = soloActivas
      ? query(
          colRef,
          where('estudioId', '==', estudioId),
          where('activa', '==', true),
          limit(MAX_FAQ_POR_ESTUDIO),
        )
      : query(
          colRef,
          where('estudioId', '==', estudioId),
          limit(MAX_FAQ_POR_ESTUDIO),
        );

    const snap = await getDocs(q);
    const items: FaqItem[] = [];
    for (const d of snap.docs) {
      const mapped = mapearDocFaq(d.data() as Record<string, unknown>, d.id);
      if (mapped) {
        if (!soloActivas || mapped.activa) {
          items.push(mapped);
        }
      }
    }
    return items.sort((a, b) => a.orden - b.orden || a.titulo.localeCompare(b.titulo, 'es'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PREGUNTAS_FRECUENTES_COL);
    return [];
  }
}

export async function crearPreguntaFrecuente(input: {
  id?: string;
  titulo: string;
  respuesta: string;
  categoria?: string;
  orden: number;
  activa?: boolean;
  estudioId?: string;
}): Promise<FaqItem> {
  const estudioId = (input.estudioId ?? SERVICIOS_ESTUDIO_PRINCIPAL_ID).trim();
  const titulo = sanitizarTexto(input.titulo, 200);
  const respuesta = sanitizarTexto(input.respuesta, 2500);
  const categoria = sanitizarTexto(input.categoria, 60);
  const orden = Math.max(0, Math.min(1000, Math.round(input.orden)));
  const activa = input.activa ?? true;

  if (!titulo || !respuesta) {
    throw new Error('La pregunta y la respuesta son obligatorias.');
  }

  const baseId = input.id
    ? normalizarFaqId(input.id)
    : normalizarFaqId(`${titulo.slice(0, 32)}-${Date.now().toString(36)}`);
  const docId = construirFaqDocId(estudioId, baseId);
  const actualizadoEn = new Date().toISOString();

  const payload: FaqItem = {
    id: baseId,
    titulo,
    respuesta,
    ...(categoria ? { categoria } : {}),
    orden,
    activa,
    estudioId,
    actualizadoEn,
  };

  try {
    await setDoc(doc(db, PREGUNTAS_FRECUENTES_COL, docId), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${PREGUNTAS_FRECUENTES_COL}/${docId}`);
    throw error;
  }
}

export async function actualizarPreguntaFrecuente(
  item: Pick<FaqItem, 'id' | 'estudioId'>,
  cambios: Partial<Pick<FaqItem, 'titulo' | 'respuesta' | 'categoria' | 'orden' | 'activa'>>,
): Promise<void> {
  const estudioId = item.estudioId.trim();
  const docId = construirFaqDocId(estudioId, item.id);
  const actualizadoEn = new Date().toISOString();

  const updateData: Record<string, unknown> = { actualizadoEn };
  if (typeof cambios.titulo === 'string') {
    const limpio = sanitizarTexto(cambios.titulo, 200);
    if (!limpio) throw new Error('El título de la pregunta no puede quedar vacío.');
    updateData.titulo = limpio;
  }
  if (typeof cambios.respuesta === 'string') {
    const limpio = sanitizarTexto(cambios.respuesta, 2500);
    if (!limpio) throw new Error('La respuesta no puede quedar vacía.');
    updateData.respuesta = limpio;
  }
  if (cambios.categoria !== undefined) {
    updateData.categoria = sanitizarTexto(cambios.categoria, 60);
  }
  if (typeof cambios.orden === 'number' && Number.isFinite(cambios.orden)) {
    updateData.orden = Math.max(0, Math.min(1000, Math.round(cambios.orden)));
  }
  if (typeof cambios.activa === 'boolean') {
    updateData.activa = cambios.activa;
  }

  try {
    await updateDoc(doc(db, PREGUNTAS_FRECUENTES_COL, docId), updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${PREGUNTAS_FRECUENTES_COL}/${docId}`);
    throw error;
  }
}

export async function reordenarPreguntasFrecuentes(
  itemsOrdenados: FaqItem[],
): Promise<void> {
  if (itemsOrdenados.length === 0) return;
  const actualizadoEn = new Date().toISOString();
  const batch = writeBatch(db);
  itemsOrdenados.forEach((item, index) => {
    const docId = construirFaqDocId(item.estudioId, item.id);
    batch.update(doc(db, PREGUNTAS_FRECUENTES_COL, docId), {
      orden: index + 1,
      actualizadoEn,
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, PREGUNTAS_FRECUENTES_COL);
    throw error;
  }
}

export async function eliminarPreguntaFrecuente(
  item: Pick<FaqItem, 'id' | 'estudioId'>,
): Promise<void> {
  const docId = construirFaqDocId(item.estudioId, item.id);
  try {
    await deleteDoc(doc(db, PREGUNTAS_FRECUENTES_COL, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${PREGUNTAS_FRECUENTES_COL}/${docId}`);
    throw error;
  }
}

export async function cargarPlantillaFaqEstudio(
  vertical: VerticalFaqId,
  estudioId: string = SERVICIOS_ESTUDIO_PRINCIPAL_ID,
  ordenInicial = 1,
): Promise<FaqItem[]> {
  const plantilla = PLANTILLAS_FAQ[vertical];
  if (!plantilla) throw new Error('Plantilla de preguntas no encontrada.');
  const studio = estudioId.trim();
  const actualizadoEn = new Date().toISOString();
  const batch = writeBatch(db);
  const creados: FaqItem[] = [];

  plantilla.items.forEach((p, idx) => {
    const id = normalizarFaqId(p.id);
    const docId = construirFaqDocId(studio, id);
    const item: FaqItem = {
      id,
      titulo: sanitizarTexto(p.titulo, 200),
      respuesta: sanitizarTexto(p.respuesta, 2500),
      ...(p.categoria ? { categoria: sanitizarTexto(p.categoria, 60) } : {}),
      orden: Math.max(0, Math.min(1000, ordenInicial + idx)),
      activa: true,
      estudioId: studio,
      actualizadoEn,
    };
    batch.set(doc(db, PREGUNTAS_FRECUENTES_COL, docId), item);
    creados.push(item);
  });

  try {
    await batch.commit();
    return creados;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, PREGUNTAS_FRECUENTES_COL);
    throw error;
  }
}
