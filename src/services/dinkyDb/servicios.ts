import { BRAND_CONFIG } from '../../config/marca';
import { formatNumero } from '../../utils/formatoRegional';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  type DocumentReference,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  calcularConsistenciaValidacion,
  calcularDiagnosticoPiezas,
  type DiagnosticoCalculado,
  normalizarCorreo,
} from '../../engine/archetypeEngine';
import {
  type CatalogoServiciosEstudio,
  CATEGORIAS_SERVICIO_DEFAULT,
  type CategoriaServicioConfig,
  clonarCatalogoServiciosDefault,
  type CondicionesGeneralesServicios,
  construirCategoriaServicioDocId,
  normalizarCategoriaId,
  normalizarFechaVencimientoAIso,
  normalizarSlugServicio,
  type ServicioEstudioItem,
} from '../../data/serviciosEstudio';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  registrarErrorSilencioso,
} from '../../firebase';
import {
  type AccesoAutorizado,
  ARQUETIPOS_PORTAFOLIO_OPCIONES,
  type Artista,
  type BackupExportResult,
  type BloqueoAgenda,
  BLUEPRINT_LIMITS,
  CANAL_CAPTACION_REFERIDO,
  type CapturaInvitado,
  type CategoriaItemInventario,
  CATEGORIAS_ITEM_INVENTARIO,
  CitaPublica,
  Cliente,
  ErrorLogEntry,
  type EstadoArtista,
  type EstadoCapturaInvitado,
  type EstadoLaboralArtista,
  type EstadoTurnoTrabajo,
  ESTADOS_ARTISTA,
  ESTADOS_BOCETO_OPCIONES,
  ESTADOS_LABORALES_ARTISTA,
  type HorarioArtista,
  type TurnoTrabajo,
  ALQUILER_ESPACIO_OPCIONES,
  type AlquilerEspacioTipo,
  ESTADOS_RECORDATORIO_48H,
  ESTADOS_SESION,
  HistorialEstadoItem,
  type InventarioItem,
  MARCA_MIGRACION_PENDIENTE,
  MarcaCalidadRitual,
  type MaterialUsadoItem,
  type ModeloNegocio,
  MODELOS_NEGOCIO,
  type ModoSistema,
  MODOS_SISTEMA,
  type MonedaBaseParametros,
  MONEDAS_BASE_PARAMETROS,
  MONEDAS_SESION_OPCIONES,
  type MovimientoInventario,
  OrigenesRitual,
  PARAMETROS_ESTUDIO_INICIAL,
  type ParametrosEstudio,
  PERFIL_ESTUDIO_INICIAL,
  PerfilEstudio,
  type PerfilInvitacion,
  PiezaSesion,
  type ProveedorInventario,
  type RecetaInventario,
  ResultadoMigracionSesion,
  type RolArtista,
  ROLES_ARTISTA,
  Sesion,
  SesionLogEntry,
  STUDIO_OWNER_EMAIL,
  type TipoBloqueoAgenda,
  type TipoItemInventario,
  type TipoMaquina,
  type TipoMovimientoInventario,
  TIPOS_BLOQUEO_AGENDA,
  TIPOS_ITEM_INVENTARIO,
  TIPOS_MAQUINA,
  TIPOS_MOVIMIENTO_INVENTARIO,
  type UnidadInventario,
  UNIDADES_INVENTARIO,
} from '../../types/dinky';
import {
  CATALOGO_ESTANDAR_ITEMS,
  PLANTILLAS_RECETAS_ESTILO,
} from '../../data/catalogoEstandar';
import {
  analizarPresupuestoCliente,
  extraerYLimpiarPresupuestoDeNotas,
  formatearLineaAnalisisPresupuesto,
} from '../../utils/presupuestoAnalisis';
import {
  extraerYLimpiarPagoDeNotas,
  normalizarTipoMonto,
} from '../../components/MontoAcordadoField';
import {
  actualizarVerbalizacionEnNotas,
  calcularCalidadResultadoRitual,
  calcularSintesisPublica,
  tieneOrigenesRegistrados,
  VERBALIZACION_VACIA,
} from '../../utils/verbalizacion';
import {
  contarRitualesPorClienteId,
  sesionTieneRitualCompletado,
} from '../../utils/panelOperativo';
import { CODIGO_PAIS_POR_DEFECTO } from '../../utils/telefono';
import {
  esCodigoInvitacionValido,
  normalizarCodigoInvitacion,
} from '../../utils/invitacionUrl';

import {
  PARAMETROS_DOC,
  recortar,
} from './_core';

export const CATEGORIAS_SERVICIO_COL = 'categorias_servicio';
export const SERVICIOS_ESTUDIO_COL = 'configuracion_servicios';
export const SERVICIOS_ESTUDIO_PRINCIPAL_ID = 'principal';
const SERVICIOS_ITEMS_SUBCOL = 'servicios';
const SERVICIOS_GUIAS_SUBCOL = 'guias';
const MAX_CATEGORIAS_SERVICIO = 16;

function sanitizarCategoriasServicio(raw: unknown): CategoriaServicioConfig[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return CATEGORIAS_SERVICIO_DEFAULT.map((c) => ({ ...c, activa: true }));
  }
  const vistos = new Set<string>();
  const limpias: CategoriaServicioConfig[] = [];
  for (let i = 0; i < raw.length && limpias.length < MAX_CATEGORIAS_SERVICIO; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const obj = item as Record<string, unknown>;
    const nombre =
      typeof obj.nombre === 'string' ? obj.nombre.trim().slice(0, 60) : '';
    const idBase = normalizarCategoriaId(
      typeof obj.id === 'string' && obj.id.trim() ? obj.id : nombre,
      `cat_${limpias.length + 1}`,
    );
    if (!idBase || vistos.has(idBase)) continue;
    vistos.add(idBase);
    const ordenRaw =
      typeof obj.orden === 'number' && Number.isFinite(obj.orden)
        ? Math.max(0, Math.min(100, Math.floor(obj.orden)))
        : limpias.length;
    const estudioIdRaw =
      typeof obj.estudioId === 'string' && obj.estudioId.trim()
        ? obj.estudioId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128)
        : undefined;
    limpias.push({
      id: idBase,
      nombre: nombre || idBase,
      orden: ordenRaw,
      activa: obj.activa !== false,
      ...(estudioIdRaw ? { estudioId: estudioIdRaw } : {}),
    });
  }
  if (limpias.length === 0) {
    return CATEGORIAS_SERVICIO_DEFAULT.map((c) => ({ ...c, activa: true }));
  }
  return limpias
    .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
    .map((c, idx) => ({ ...c, orden: idx }));
}

export async function listarCategoriasServicio(opciones?: {
  estudioId?: string;
  soloActivas?: boolean;
}): Promise<{ categorias: CategoriaServicioConfig[]; existeEnDb: boolean }> {
  const estudioId = sanitizarEstudioId(opciones?.estudioId);
  const soloActivas = opciones?.soloActivas === true;
  const colRef = collection(db, CATEGORIAS_SERVICIO_COL);
  const q = soloActivas
    ? query(
        colRef,
        where('estudioId', '==', estudioId),
        where('activa', '==', true),
        limit(50),
      )
    : query(colRef, where('estudioId', '==', estudioId), limit(50));

  const snap = await getDocs(q);
  if (snap.empty) {
    return {
      categorias: CATEGORIAS_SERVICIO_DEFAULT.map((c) => ({
        ...c,
        activa: true,
        estudioId,
      })),
      existeEnDb: false,
    };
  }

  const rawLista = snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: typeof data.id === 'string' && data.id.trim() ? data.id : d.id,
      nombre: typeof data.nombre === 'string' ? data.nombre : '',
      orden: typeof data.orden === 'number' ? data.orden : 0,
      activa: data.activa !== false,
      estudioId: typeof data.estudioId === 'string' ? data.estudioId : estudioId,
    };
  });

  const ordenadas = rawLista
    .map((c) => ({
      id: normalizarCategoriaId(c.id, 'categoria'),
      nombre: c.nombre.trim() || c.id,
      orden: Math.max(0, Math.min(100, Math.floor(c.orden))),
      activa: c.activa !== false,
      estudioId,
    }))
    .sort((a, b) => a.orden - b.orden);

  return {
    categorias: soloActivas ? ordenadas.filter((c) => c.activa) : ordenadas,
    existeEnDb: true,
  };
}

export async function inicializarCategoriasServicioDefault(
  estudioId = SERVICIOS_ESTUDIO_PRINCIPAL_ID,
  base?: CategoriaServicioConfig[],
): Promise<CategoriaServicioConfig[]> {
  if (!auth.currentUser) {
    throw new Error('Debes iniciar sesión para gestionar categorías.');
  }
  const idEstudio = sanitizarEstudioId(estudioId);
  const ahoraIso = new Date().toISOString();
  const listaBase = (base && base.length > 0 ? base : CATEGORIAS_SERVICIO_DEFAULT)
    .slice(0, MAX_CATEGORIAS_SERVICIO)
    .map((c, idx) => ({
      id: normalizarCategoriaId(c.id, `cat_${idx + 1}`),
      nombre: (c.nombre || '').trim().slice(0, 60) || `Categoría ${idx + 1}`,
      orden: idx,
      activa: c.activa !== false,
      estudioId: idEstudio,
    }));

  const path = `${CATEGORIAS_SERVICIO_COL} (${idEstudio})`;
  try {
    const batch = writeBatch(db);
    for (const cat of listaBase) {
      const docId = construirCategoriaServicioDocId(idEstudio, cat.id);
      batch.set(doc(db, CATEGORIAS_SERVICIO_COL, docId), {
        id: cat.id,
        nombre: cat.nombre,
        orden: cat.orden,
        activa: cat.activa,
        estudioId: idEstudio,
        actualizadoEn: ahoraIso,
      });
    }
    await batch.commit();
    return listaBase;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function crearCategoriaServicio(input: {
  nombre: string;
  orden?: number;
  activa?: boolean;
  estudioId?: string;
  existentesIds?: string[];
}): Promise<CategoriaServicioConfig> {
  if (!auth.currentUser) {
    throw new Error('Debes iniciar sesión para crear categorías.');
  }
  const idEstudio = sanitizarEstudioId(input.estudioId);
  const nombre = (input.nombre ?? '').trim().slice(0, 60);
  if (!nombre) {
    throw new Error('Escribe un nombre para la categoría.');
  }
  const baseId = normalizarCategoriaId(nombre, 'categoria').slice(0, 34);
  const usados = new Set(
    (input.existentesIds ?? []).map((x) => normalizarCategoriaId(x, '')),
  );
  let idFinal = baseId;
  let sufijo = 2;
  while (usados.has(idFinal)) {
    idFinal = `${baseId.slice(0, 30)}_${sufijo}`;
    sufijo += 1;
  }
  const orden =
    typeof input.orden === 'number' && Number.isFinite(input.orden)
      ? Math.max(0, Math.min(100, Math.floor(input.orden)))
      : 0;
  const activa = input.activa !== false;
  const docId = construirCategoriaServicioDocId(idEstudio, idFinal);
  const ahoraIso = new Date().toISOString();
  const path = `${CATEGORIAS_SERVICIO_COL}/${docId}`;

  try {
    await setDoc(doc(db, CATEGORIAS_SERVICIO_COL, docId), {
      id: idFinal,
      nombre,
      orden,
      activa,
      estudioId: idEstudio,
      actualizadoEn: ahoraIso,
    });
    return { id: idFinal, nombre, orden, activa, estudioId: idEstudio };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function actualizarCategoriaServicio(
  id: string,
  patch: { nombre?: string; orden?: number; activa?: boolean },
  estudioId = SERVICIOS_ESTUDIO_PRINCIPAL_ID,
): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Debes iniciar sesión para editar categorías.');
  }
  const idEstudio = sanitizarEstudioId(estudioId);
  const catId = normalizarCategoriaId(id, 'categoria');
  const docId = construirCategoriaServicioDocId(idEstudio, catId);
  const path = `${CATEGORIAS_SERVICIO_COL}/${docId}`;

  const payload: Record<string, unknown> = {
    actualizadoEn: new Date().toISOString(),
  };
  if (patch.nombre !== undefined) {
    const limpio = patch.nombre.trim().slice(0, 60);
    if (!limpio) throw new Error('El nombre de la categoría no puede estar vacío.');
    payload.nombre = limpio;
  }
  if (patch.orden !== undefined && Number.isFinite(patch.orden)) {
    payload.orden = Math.max(0, Math.min(100, Math.floor(patch.orden)));
  }
  if (patch.activa !== undefined) {
    payload.activa = Boolean(patch.activa);
  }

  try {
    await updateDoc(doc(db, CATEGORIAS_SERVICIO_COL, docId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reordenarCategoriasServicio(
  ordenadas: CategoriaServicioConfig[],
  estudioId = SERVICIOS_ESTUDIO_PRINCIPAL_ID,
): Promise<CategoriaServicioConfig[]> {
  if (!auth.currentUser) {
    throw new Error('Debes iniciar sesión para ordenar categorías.');
  }
  const idEstudio = sanitizarEstudioId(estudioId);
  const ahoraIso = new Date().toISOString();
  const limpias = ordenadas
    .slice(0, MAX_CATEGORIAS_SERVICIO)
    .map((c, idx) => ({
      id: normalizarCategoriaId(c.id, `cat_${idx + 1}`),
      nombre: (c.nombre || '').trim().slice(0, 60) || c.id,
      orden: idx,
      activa: c.activa !== false,
      estudioId: idEstudio,
    }));
  const path = `${CATEGORIAS_SERVICIO_COL} (${idEstudio})`;

  try {
    const batch = writeBatch(db);
    for (const cat of limpias) {
      const docId = construirCategoriaServicioDocId(idEstudio, cat.id);
      batch.set(doc(db, CATEGORIAS_SERVICIO_COL, docId), {
        id: cat.id,
        nombre: cat.nombre,
        orden: cat.orden,
        activa: cat.activa,
        estudioId: idEstudio,
        actualizadoEn: ahoraIso,
      });
    }
    await batch.commit();
    return limpias;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function eliminarCategoriaServicio(
  id: string,
  estudioId = SERVICIOS_ESTUDIO_PRINCIPAL_ID,
): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Debes iniciar sesión para eliminar categorías.');
  }
  const idEstudio = sanitizarEstudioId(estudioId);
  const catId = normalizarCategoriaId(id, 'categoria');
  const docId = construirCategoriaServicioDocId(idEstudio, catId);
  const path = `${CATEGORIAS_SERVICIO_COL}/${docId}`;

  try {
    await deleteDoc(doc(db, CATEGORIAS_SERVICIO_COL, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function sanitizarFechaIsoOpcional(raw: unknown): string | undefined {
  return normalizarFechaVencimientoAIso(raw);
}

function fechaIsoATimestampFinDia(iso: string): Timestamp | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
  const [y, m, d] = iso.split('-').map(Number);
  const fecha = new Date(y, m - 1, d, 23, 59, 59, 999);
  if (Number.isNaN(fecha.getTime())) return undefined;
  return Timestamp.fromDate(fecha);
}

function sanitizarCuposDisponibles(raw: unknown): number | undefined {
  if (raw === null || raw === undefined || raw === '') return undefined;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return undefined;
  return Math.min(10000, Math.floor(num));
}

function sanitizarImagenServicioUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const limpio = raw.trim();
  if (!limpio) return undefined;
  if (limpio.startsWith('/') && !limpio.startsWith('//') && limpio.length <= 500) {
    return limpio;
  }
  if (/^https?:\/\/[^\s]+$/i.test(limpio) && limpio.length <= 500) {
    return limpio;
  }
  if (
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(limpio) &&
    limpio.length <= 280000
  ) {
    return limpio;
  }
  return undefined;
}

function sanitizarListaCorta(raw: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function sanitizarServicioId(raw: unknown, fallback: string): string {
  const limpio =
    typeof raw === 'string'
      ? raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
      : '';
  return limpio || fallback;
}

function sanitizarEstudioId(estudioId?: string): string {
  const limpio = (estudioId ?? SERVICIOS_ESTUDIO_PRINCIPAL_ID)
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 128);
  return limpio || SERVICIOS_ESTUDIO_PRINCIPAL_ID;
}

export async function sincronizarTasaBcvPublicaServicios(
  tasaBcv: number,
  estudioId = SERVICIOS_ESTUDIO_PRINCIPAL_ID,
): Promise<void> {
  const tasaSegura =
    Number.isFinite(tasaBcv) && tasaBcv >= 0 ? Math.min(tasaBcv, 100_000_000) : 0;
  const id = sanitizarEstudioId(estudioId);
  const docRef = doc(db, SERVICIOS_ESTUDIO_COL, id);
  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) return;
    await updateDoc(docRef, {
      tasaBcvPublica: tasaSegura,
      actualizadoEn: new Date().toISOString(),
    });
  } catch {
    // Sincronización best-effort: no bloquea el guardado de parámetros
  }
}

export async function obtenerCatalogoServiciosEstudio(opciones?: {
  soloActivos?: boolean;
  estudioId?: string;
}): Promise<{
  catalogo: CatalogoServiciosEstudio;
  existeEnDb: boolean;
  categoriasExisteEnDb: boolean;
}> {
  const soloActivos = opciones?.soloActivos !== false;
  const estudioId = sanitizarEstudioId(opciones?.estudioId);
  const headerRef = doc(db, SERVICIOS_ESTUDIO_COL, estudioId);
  const serviciosRef = collection(
    db,
    SERVICIOS_ESTUDIO_COL,
    estudioId,
    SERVICIOS_ITEMS_SUBCOL,
  );
  const guiasRef = collection(
    db,
    SERVICIOS_ESTUDIO_COL,
    estudioId,
    SERVICIOS_GUIAS_SUBCOL,
  );

  const headerSnap = await getDoc(headerRef);
  const headerExists = headerSnap.exists();
  const headerData = headerExists
    ? (headerSnap.data() as Record<string, unknown>)
    : null;

  const qServicios = soloActivos
    ? query(serviciosRef, where('activo', '==', true), limit(30))
    : query(serviciosRef, limit(30));

  const serviciosSnap = await getDocs(qServicios);
  const guiasMap = new Map<
    string,
    { guiaTatuador: string; checklistTatuador: string[] }
  >();

  if (!soloActivos && auth.currentUser) {
    try {
      const guiasSnap = await getDocs(query(guiasRef, limit(30)));
      for (const gDoc of guiasSnap.docs) {
        const gData = gDoc.data() as Record<string, unknown>;
        guiasMap.set(gDoc.id, {
          guiaTatuador:
            typeof gData.guiaTatuador === 'string' ? gData.guiaTatuador : '',
          checklistTatuador: sanitizarListaCorta(
            gData.checklistTatuador,
            10,
            220,
          ),
        });
      }
    } catch {
      // Si el usuario no tiene permiso sobre guías internas, continuar sin ellas
    }
  }

  let tasaBcvPublica = 0;
  if (
    headerData &&
    typeof headerData.tasaBcvPublica === 'number' &&
    Number.isFinite(headerData.tasaBcvPublica) &&
    headerData.tasaBcvPublica >= 0
  ) {
    tasaBcvPublica = headerData.tasaBcvPublica;
  }

  // Para el panel del tatuador, leer la tasa unificada en vivo desde parametros/dinky
  if (!soloActivos && auth.currentUser) {
    try {
      const paramSnap = await getDoc(PARAMETROS_DOC);
      if (paramSnap.exists()) {
        const pData = paramSnap.data() as Record<string, unknown>;
        const tasaParam = Number(pData.Tasa_bcv);
        if (Number.isFinite(tasaParam) && tasaParam >= 0) {
          tasaBcvPublica = tasaParam;
        }
      }
    } catch {
      // Mantener tasaBcvPublica del documento de servicios si no hay lectura de parámetros
    }
  }

  // Leer categorías desde la colección dedicada `categorias_servicio`
  let categoriasRemotas: CategoriaServicioConfig[] | null = null;
  let categoriasExisteEnDb = false;
  try {
    const resCat = await listarCategoriasServicio({
      estudioId,
      soloActivas: soloActivos,
    });
    if (resCat.existeEnDb) {
      categoriasExisteEnDb = true;
      categoriasRemotas = resCat.categorias;
    }
  } catch {
    // Fallback a headerData.categorias o categorías por defecto
  }

  if (!headerExists && serviciosSnap.empty) {
    const base = clonarCatalogoServiciosDefault();
    base.tasaBcvPublica = tasaBcvPublica;
    if (categoriasRemotas) {
      base.categorias = categoriasRemotas;
    }
    return { catalogo: base, existeEnDb: false, categoriasExisteEnDb };
  }

  const baseDefault = clonarCatalogoServiciosDefault();
  const condRaw =
    headerData?.condicionesGenerales &&
    typeof headerData.condicionesGenerales === 'object'
      ? (headerData.condicionesGenerales as Record<string, unknown>)
      : {};

  const condicionesGenerales: CondicionesGeneralesServicios = {
    notaPreciosBcv:
      typeof condRaw.notaPreciosBcv === 'string'
        ? condRaw.notaPreciosBcv
        : baseDefault.condicionesGenerales.notaPreciosBcv,
    notaGarantia:
      typeof condRaw.notaGarantia === 'string'
        ? condRaw.notaGarantia
        : baseDefault.condicionesGenerales.notaGarantia,
    whatsappPublico:
      typeof condRaw.whatsappPublico === 'string'
        ? condRaw.whatsappPublico
        : baseDefault.condicionesGenerales.whatsappPublico,
    instagramPublico:
      typeof condRaw.instagramPublico === 'string'
        ? condRaw.instagramPublico
        : baseDefault.condicionesGenerales.instagramPublico,
    autorHandle:
      typeof condRaw.autorHandle === 'string'
        ? condRaw.autorHandle
        : baseDefault.condicionesGenerales.autorHandle,
    ciudad:
      typeof condRaw.ciudad === 'string'
        ? condRaw.ciudad
        : baseDefault.condicionesGenerales.ciudad,
  };

  const ordenados = serviciosSnap.docs
    .map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }))
    .sort((a, b) => Number(a.data.orden ?? 0) - Number(b.data.orden ?? 0));

  const categorias = categoriasRemotas
    ? categoriasRemotas
    : sanitizarCategoriasServicio(headerData?.categorias);
  const idsCategoriasValidas = new Set(categorias.map((c) => c.id));
  const categoriaFallback = categorias[0]?.id ?? 'personalizado';

  const servicios: ServicioEstudioItem[] = ordenados.map(({ id, data }) => {
    const guia = guiasMap.get(id);
    const catRaw = typeof data.categoria === 'string' ? data.categoria.trim() : '';
    const catNormalizada = catRaw ? normalizarCategoriaId(catRaw, categoriaFallback) : categoriaFallback;
    const imagenSegura = sanitizarImagenServicioUrl(data.imagenUrl);
    const precioUsdRaw =
      typeof data.precioUsd === 'number' &&
      Number.isFinite(data.precioUsd) &&
      data.precioUsd >= 0
        ? data.precioUsd
        : undefined;
    const slugRaw =
      typeof data.slug === 'string' && data.slug.trim()
        ? normalizarSlugServicio(data.slug, id)
        : undefined;
    const fechaVencimiento = sanitizarFechaIsoOpcional(data.fechaVencimiento);
    const cupoDisponible = sanitizarCuposDisponibles(
      data.cupoDisponible !== undefined ? data.cupoDisponible : data.cuposDisponibles,
    );
    const cupoTotal = sanitizarCuposDisponibles(data.cupoTotal);
    const varsRaw = Array.isArray(data.variables) ? data.variables : [];
    const variables = varsRaw
      .filter(
        (v): v is Record<string, unknown> =>
          Boolean(v && typeof v === 'object' && !Array.isArray(v)),
      )
      .slice(0, 14)
      .map((v) => ({
        clave:
          typeof v.clave === 'string'
            ? v.clave.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 50) || 'var'
            : 'var',
        etiqueta: typeof v.etiqueta === 'string' ? v.etiqueta.slice(0, 80) : '',
        valor: typeof v.valor === 'string' ? v.valor.slice(0, 220) : '',
        ...(typeof v.placeholder === 'string' && v.placeholder.trim()
          ? { placeholder: v.placeholder.slice(0, 80) }
          : {}),
      }));

    return {
      id,
      ...(slugRaw ? { slug: slugRaw } : {}),
      categoria: idsCategoriasValidas.has(catNormalizada)
        ? catNormalizada
        : catNormalizada || categoriaFallback,
      codigo: typeof data.codigo === 'string' ? data.codigo : '',
      titulo: typeof data.titulo === 'string' ? data.titulo : 'Servicio',
      subtitulo: typeof data.subtitulo === 'string' ? data.subtitulo : '',
      destacado: Boolean(data.destacado),
      activo: data.activo !== false,
      ...(fechaVencimiento ? { fechaVencimiento } : {}),
      ...(cupoDisponible !== undefined ? { cupoDisponible } : {}),
      ...(cupoTotal !== undefined ? { cupoTotal } : {}),
      ...(imagenSegura ? { imagenUrl: imagenSegura } : {}),
      precioEtiqueta:
        typeof data.precioEtiqueta === 'string' ? data.precioEtiqueta : '',
      ...(precioUsdRaw !== undefined ? { precioUsd: precioUsdRaw } : {}),
      explicacionCliente:
        typeof data.explicacionCliente === 'string'
          ? data.explicacionCliente
          : '',
      incluyeCliente: sanitizarListaCorta(data.incluyeCliente, 10, 200),
      condicionesCliente:
        typeof data.condicionesCliente === 'string'
          ? data.condicionesCliente
          : '',
      guiaTatuador: guia?.guiaTatuador ?? '',
      checklistTatuador: guia?.checklistTatuador ?? [],
      mensajeWhatsApp:
        typeof data.mensajeWhatsApp === 'string' ? data.mensajeWhatsApp : '',
      variables,
    };
  });

  return {
    catalogo: {
      actualizadoEn:
        typeof headerData?.actualizadoEn === 'string'
          ? headerData.actualizadoEn
          : '',
      tasaBcvPublica,
      categorias,
      condicionesGenerales,
      servicios,
    },
    existeEnDb: true,
    categoriasExisteEnDb,
  };
}

export async function guardarCatalogoServiciosEstudio(
  catalogo: CatalogoServiciosEstudio,
  estudioId = SERVICIOS_ESTUDIO_PRINCIPAL_ID,
): Promise<CatalogoServiciosEstudio> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Debes iniciar sesión para guardar el catálogo de servicios.');
  }

  const idEstudio = sanitizarEstudioId(estudioId);
  const ahoraIso = new Date().toISOString();
  const correoEditor = recortar(user.email ?? '', 180).toLowerCase();
  const headerRef = doc(db, SERVICIOS_ESTUDIO_COL, idEstudio);
  const serviciosRef = collection(
    db,
    SERVICIOS_ESTUDIO_COL,
    idEstudio,
    SERVICIOS_ITEMS_SUBCOL,
  );
  const guiasRef = collection(
    db,
    SERVICIOS_ESTUDIO_COL,
    idEstudio,
    SERVICIOS_GUIAS_SUBCOL,
  );

  // Obtener la tasa BCV numérica unificada desde parametros/dinky
  let tasaBcvUnificada = 0;
  try {
    const paramSnap = await getDoc(PARAMETROS_DOC);
    if (paramSnap.exists()) {
      const tasaRaw = Number((paramSnap.data() as Record<string, unknown>).Tasa_bcv);
      if (Number.isFinite(tasaRaw) && tasaRaw >= 0) {
        tasaBcvUnificada = Math.min(tasaRaw, 100_000_000);
      }
    }
  } catch {
    // Usar el valor previo si no se pudo leer parametros/dinky
    if (
      typeof catalogo.tasaBcvPublica === 'number' &&
      Number.isFinite(catalogo.tasaBcvPublica) &&
      catalogo.tasaBcvPublica >= 0
    ) {
      tasaBcvUnificada = Math.min(catalogo.tasaBcvPublica, 100_000_000);
    }
  }

  let ownerUidFinal = user.uid;
  const headerPrevSnap = await getDoc(headerRef);
  if (headerPrevSnap.exists()) {
    const prevOwner = (headerPrevSnap.data() as Record<string, unknown>).ownerUid;
    if (
      typeof prevOwner === 'string' &&
      /^[a-zA-Z0-9_-]{1,128}$/.test(prevOwner)
    ) {
      ownerUidFinal = prevOwner;
    }
  }

  const condicionesLimpias: CondicionesGeneralesServicios = {
    notaPreciosBcv: recortar(catalogo.condicionesGenerales?.notaPreciosBcv, 400),
    notaGarantia: recortar(catalogo.condicionesGenerales?.notaGarantia, 320),
    whatsappPublico: recortar(catalogo.condicionesGenerales?.whatsappPublico, 40),
    instagramPublico: recortar(catalogo.condicionesGenerales?.instagramPublico, 80),
    autorHandle: recortar(catalogo.condicionesGenerales?.autorHandle, 80),
    ciudad: recortar(catalogo.condicionesGenerales?.ciudad, 80),
  };

  const categoriasLimpias = sanitizarCategoriasServicio(catalogo.categorias);
  const categoriaFallback = categoriasLimpias[0]?.id ?? 'personalizado';
  const idsCategoriasValidas = new Set(categoriasLimpias.map((c) => c.id));
  const slugsUsados = new Set<string>();

  const serviciosLimpios: ServicioEstudioItem[] = (catalogo.servicios ?? [])
    .slice(0, 20)
    .map((s, idx) => {
      const id = sanitizarServicioId(s.id, `srv_${idx + 1}`);
      const tituloLimpio = recortar(s.titulo, 120) || 'Servicio';
      const slugBase = normalizarSlugServicio(
        s.slug?.trim() ? s.slug : tituloLimpio,
        normalizarSlugServicio(id, `oferta-${idx + 1}`),
      );
      let slugFinal = slugBase;
      let sufijo = 2;
      while (slugsUsados.has(slugFinal)) {
        slugFinal = `${slugBase.slice(0, 56)}-${sufijo}`;
        sufijo += 1;
      }
      slugsUsados.add(slugFinal);

      const catCand = normalizarCategoriaId(s.categoria || '', categoriaFallback);
      const categoriaFinal = idsCategoriasValidas.has(catCand)
        ? catCand
        : categoriaFallback;
      const fechaVencimiento = sanitizarFechaIsoOpcional(s.fechaVencimiento);
      const cupoDisponible = sanitizarCuposDisponibles(s.cupoDisponible);
      const cupoTotalRaw = sanitizarCuposDisponibles(s.cupoTotal);
      const cupoTotal =
        cupoTotalRaw !== undefined
          ? cupoDisponible !== undefined
            ? Math.max(cupoTotalRaw, cupoDisponible)
            : cupoTotalRaw
          : undefined;
      const imagenSegura = sanitizarImagenServicioUrl(s.imagenUrl);
      const precioUsdLimpio =
        typeof s.precioUsd === 'number' &&
        Number.isFinite(s.precioUsd) &&
        s.precioUsd >= 0
          ? Math.min(Math.round(s.precioUsd * 100) / 100, 1_000_000)
          : undefined;
      const variables = (Array.isArray(s.variables) ? s.variables : [])
        .slice(0, 14)
        .map((v, vIdx) => ({
          clave:
            sanitizarServicioId(v.clave, `var_${vIdx + 1}`).slice(0, 50),
          etiqueta: recortar(v.etiqueta, 80),
          valor: recortar(v.valor, 220),
          ...(v.placeholder?.trim()
            ? { placeholder: recortar(v.placeholder, 80) }
            : {}),
        }));

      return {
        id,
        slug: slugFinal,
        categoria: categoriaFinal,
        codigo: recortar(s.codigo, 32),
        titulo: tituloLimpio,
        subtitulo: recortar(s.subtitulo, 180),
        destacado: Boolean(s.destacado),
        activo: s.activo !== false,
        ...(fechaVencimiento ? { fechaVencimiento } : {}),
        ...(cupoDisponible !== undefined ? { cupoDisponible } : {}),
        ...(cupoTotal !== undefined ? { cupoTotal } : {}),
        ...(imagenSegura ? { imagenUrl: imagenSegura } : {}),
        precioEtiqueta: recortar(s.precioEtiqueta, 60),
        ...(precioUsdLimpio !== undefined ? { precioUsd: precioUsdLimpio } : {}),
        explicacionCliente: recortar(s.explicacionCliente, 600),
        incluyeCliente: sanitizarListaCorta(s.incluyeCliente, 10, 200),
        condicionesCliente: recortar(s.condicionesCliente, 500),
        guiaTatuador: recortar(s.guiaTatuador, 700),
        checklistTatuador: sanitizarListaCorta(s.checklistTatuador, 10, 220),
        mensajeWhatsApp: recortar(s.mensajeWhatsApp, 160),
        variables,
      };
    });

  const idsActuales = new Set(serviciosLimpios.map((s) => s.id));
  const pathBase = `${SERVICIOS_ESTUDIO_COL}/${idEstudio}`;

  try {
    const [existingServicios, existingGuias] = await Promise.all([
      getDocs(query(serviciosRef, limit(50))),
      getDocs(query(guiasRef, limit(50))),
    ]);

    const batch = writeBatch(db);
    batch.set(headerRef, {
      estudioId: idEstudio,
      ownerUid: ownerUidFinal,
      tasaBcvPublica: tasaBcvUnificada,
      categorias: categoriasLimpias,
      condicionesGenerales: condicionesLimpias,
      actualizadoEn: ahoraIso,
      ...(correoEditor ? { actualizadoPor: correoEditor } : {}),
    });

    for (const oldDoc of existingServicios.docs) {
      if (!idsActuales.has(oldDoc.id)) {
        batch.delete(oldDoc.ref);
      }
    }
    for (const oldGuia of existingGuias.docs) {
      if (!idsActuales.has(oldGuia.id)) {
        batch.delete(oldGuia.ref);
      }
    }

    serviciosLimpios.forEach((s, idx) => {
      const fechaVencimientoTs = s.fechaVencimiento
        ? fechaIsoATimestampFinDia(s.fechaVencimiento)
        : undefined;
      batch.set(doc(serviciosRef, s.id), {
        id: s.id,
        slug: s.slug ?? normalizarSlugServicio(s.titulo, s.id),
        estudioId: idEstudio,
        orden: idx,
        categoria: s.categoria,
        codigo: s.codigo,
        titulo: s.titulo,
        subtitulo: s.subtitulo,
        destacado: Boolean(s.destacado),
        activo: s.activo !== false,
        ...(fechaVencimientoTs ? { fechaVencimiento: fechaVencimientoTs } : {}),
        ...(s.cupoDisponible !== undefined
          ? { cupoDisponible: s.cupoDisponible }
          : {}),
        ...(s.cupoTotal !== undefined
          ? { cupoTotal: s.cupoTotal }
          : {}),
        ...(s.imagenUrl ? { imagenUrl: s.imagenUrl } : {}),
        precioEtiqueta: s.precioEtiqueta,
        ...(s.precioUsd !== undefined ? { precioUsd: s.precioUsd } : {}),
        explicacionCliente: s.explicacionCliente,
        incluyeCliente: s.incluyeCliente,
        condicionesCliente: s.condicionesCliente,
        mensajeWhatsApp: s.mensajeWhatsApp,
        variables: s.variables,
        actualizadoEn: ahoraIso,
      });

      batch.set(doc(guiasRef, s.id), {
        id: s.id,
        estudioId: idEstudio,
        guiaTatuador: s.guiaTatuador,
        checklistTatuador: s.checklistTatuador,
        actualizadoEn: ahoraIso,
      });
    });

    await batch.commit();

    return {
      actualizadoEn: ahoraIso,
      tasaBcvPublica: tasaBcvUnificada,
      categorias: categoriasLimpias,
      condicionesGenerales: condicionesLimpias,
      servicios: serviciosLimpios,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, pathBase);
  }
}

export async function obtenerServicioPublicoPorSlug(
  slugRaw: string,
  estudioId = SERVICIOS_ESTUDIO_PRINCIPAL_ID,
): Promise<ServicioEstudioItem | null> {
  const slugLimpio = normalizarSlugServicio(slugRaw, '');
  if (!slugLimpio) return null;
  const idEstudio = sanitizarEstudioId(estudioId);
  const serviciosRef = collection(
    db,
    SERVICIOS_ESTUDIO_COL,
    idEstudio,
    SERVICIOS_ITEMS_SUBCOL,
  );

  try {
    const q = query(
      serviciosRef,
      where('slug', '==', slugLimpio),
      where('activo', '==', true),
      limit(1),
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const docSnap = snap.docs[0];
    const data = docSnap.data() as Record<string, unknown>;
    const fechaVencimiento = sanitizarFechaIsoOpcional(data.fechaVencimiento);
    const cupoDisponible = sanitizarCuposDisponibles(
      data.cupoDisponible !== undefined ? data.cupoDisponible : data.cuposDisponibles,
    );
    const cupoTotal = sanitizarCuposDisponibles(data.cupoTotal);
    const imagenSegura = sanitizarImagenServicioUrl(data.imagenUrl);
    const precioUsdRaw =
      typeof data.precioUsd === 'number' &&
      Number.isFinite(data.precioUsd) &&
      data.precioUsd >= 0
        ? data.precioUsd
        : undefined;
    const varsRaw = Array.isArray(data.variables) ? data.variables : [];
    const variables = varsRaw
      .filter(
        (v): v is Record<string, unknown> =>
          Boolean(v && typeof v === 'object' && !Array.isArray(v)),
      )
      .slice(0, 14)
      .map((v) => ({
        clave:
          typeof v.clave === 'string'
            ? v.clave.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 50) || 'var'
            : 'var',
        etiqueta: typeof v.etiqueta === 'string' ? v.etiqueta.slice(0, 80) : '',
        valor: typeof v.valor === 'string' ? v.valor.slice(0, 220) : '',
        ...(typeof v.placeholder === 'string' && v.placeholder.trim()
          ? { placeholder: v.placeholder.slice(0, 80) }
          : {}),
      }));

    return {
      id: docSnap.id,
      slug: slugLimpio,
      categoria: typeof data.categoria === 'string' ? data.categoria : 'promocion',
      codigo: typeof data.codigo === 'string' ? data.codigo : '',
      titulo: typeof data.titulo === 'string' ? data.titulo : 'Servicio',
      subtitulo: typeof data.subtitulo === 'string' ? data.subtitulo : '',
      destacado: Boolean(data.destacado),
      activo: data.activo !== false,
      ...(fechaVencimiento ? { fechaVencimiento } : {}),
      ...(cupoDisponible !== undefined ? { cupoDisponible } : {}),
      ...(cupoTotal !== undefined ? { cupoTotal } : {}),
      ...(imagenSegura ? { imagenUrl: imagenSegura } : {}),
      precioEtiqueta: typeof data.precioEtiqueta === 'string' ? data.precioEtiqueta : '',
      ...(precioUsdRaw !== undefined ? { precioUsd: precioUsdRaw } : {}),
      explicacionCliente:
        typeof data.explicacionCliente === 'string' ? data.explicacionCliente : '',
      incluyeCliente: sanitizarListaCorta(data.incluyeCliente, 10, 200),
      condicionesCliente:
        typeof data.condicionesCliente === 'string' ? data.condicionesCliente : '',
      guiaTatuador: '',
      checklistTatuador: [],
      mensajeWhatsApp:
        typeof data.mensajeWhatsApp === 'string' ? data.mensajeWhatsApp : '',
      variables,
    };
  } catch {
    return null;
  }
}

