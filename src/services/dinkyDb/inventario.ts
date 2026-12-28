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
  ITEMS_COL,
  RECETAS_COL,
  MOVIMIENTOS_COL,
  PROVEEDORES_COL,
  PARAMETROS_DOC,
  recortar,
  assertStudioOwnerAuth,
  assertPanelStaffAuth,
} from './_core';
import { sincronizarTasaBcvPublicaServicios } from './servicios';

class ValidacionInventarioError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidacionInventarioError';
  }
}

function redondearInventario(valor: number): number {
  return Math.round(valor * 10000) / 10000;
}

function formatearCantidadInventarioTexto(valor: number): string {
  const redondeado = redondearInventario(valor);
  return Number.isInteger(redondeado) ? String(redondeado) : String(redondeado);
}

function leerTimestampIso(valor: unknown, fallback = ''): string {
  if (valor instanceof Timestamp) {
    return valor.toDate().toISOString();
  }
  if (typeof valor === 'string' && valor.trim()) {
    return valor;
  }
  return fallback;
}

function generarIdInventario(prefijo: 'ITM' | 'REC' | 'MOV' | 'PRV'): string {
  return `${prefijo}-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function normalizarItemInventario(
  id: string,
  raw: Record<string, unknown>,
): InventarioItem {
  const catRaw = String(raw['Categoría'] ?? 'Otro');
  const categoria: CategoriaItemInventario = (
    CATEGORIAS_ITEM_INVENTARIO as readonly string[]
  ).includes(catRaw)
    ? (catRaw as CategoriaItemInventario)
    : 'Otro';

  const unidadRaw = String(raw.Unidad ?? 'Unidad');
  const unidad: UnidadInventario = (
    UNIDADES_INVENTARIO as readonly string[]
  ).includes(unidadRaw)
    ? (unidadRaw as UnidadInventario)
    : 'Unidad';

  const stockActual = Number(raw.Stock_actual);
  const stockMinimo = Number(raw.Stock_minimo);
  const precioUnitario = Number(raw.Precio_unitario);

  const tipoRaw = String(raw.Tipo ?? 'Consumible');
  const tipo: TipoItemInventario = (
    TIPOS_ITEM_INVENTARIO as readonly string[]
  ).includes(tipoRaw)
    ? (tipoRaw as TipoItemInventario)
    : 'Consumible';

  return {
    ID_item: String(raw.ID_item ?? id),
    Nombre: String(raw.Nombre ?? ''),
    Categoría: categoria,
    Tipo: tipo,
    Unidad: unidad,
    Stock_actual: Number.isFinite(stockActual) ? redondearInventario(stockActual) : 0,
    Stock_minimo: Number.isFinite(stockMinimo) ? redondearInventario(stockMinimo) : 0,
    Precio_unitario: Number.isFinite(precioUnitario)
      ? redondearInventario(precioUnitario)
      : 0,
    Proveedor_ID: typeof raw.Proveedor_ID === 'string' ? raw.Proveedor_ID : '',
    Notas: typeof raw.Notas === 'string' ? raw.Notas : '',
    Fecha_actualizacion: leerTimestampIso(raw.Fecha_actualizacion),
  };
}

export function subscribeItemsInventario(
  onData: (items: InventarioItem[]) => void,
  onError?: (error: Error) => void,
): () => void {
  const q = query(collection(db, ITEMS_COL), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      const lista = snapshot.docs
        .map((d) =>
          normalizarItemInventario(d.id, d.data() as Record<string, unknown>),
        )
        .sort((a, b) => {
          const cmp = a.Nombre.localeCompare(b.Nombre, 'es', {
            sensitivity: 'base',
          });
          return cmp !== 0 ? cmp : a.ID_item.localeCompare(b.ID_item);
        });
      onData(lista);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ITEMS_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function guardarItemInventario(
  datos: {
    Nombre: string;
    Categoría: CategoriaItemInventario;
    Tipo?: TipoItemInventario;
    Unidad: UnidadInventario;
    Stock_actual: number;
    Stock_minimo: number;
    Precio_unitario: number;
    Proveedor_ID?: string;
    Notas?: string;
  },
  itemIdExistente?: string | null,
): Promise<InventarioItem> {
  assertPanelStaffAuth();
  const tipoFinal: TipoItemInventario =
    datos.Tipo && (TIPOS_ITEM_INVENTARIO as readonly string[]).includes(datos.Tipo)
      ? datos.Tipo
      : 'Consumible';
  const nombre = recortar(datos.Nombre, BLUEPRINT_LIMITS.inventarioItem.Nombre);
  if (!nombre) {
    throw new Error('Ingresa el nombre del ítem.');
  }
  if (
    !(CATEGORIAS_ITEM_INVENTARIO as readonly string[]).includes(datos['Categoría'])
  ) {
    throw new Error('Selecciona una categoría válida.');
  }
  if (!(UNIDADES_INVENTARIO as readonly string[]).includes(datos.Unidad)) {
    throw new Error('Selecciona una unidad válida.');
  }

  const maxCant = BLUEPRINT_LIMITS.inventarioItem.maxCantidad;
  const stockActual = redondearInventario(Number(datos.Stock_actual));
  const stockMinimo = redondearInventario(Number(datos.Stock_minimo));
  const precioUnitario = redondearInventario(Number(datos.Precio_unitario));

  if (!Number.isFinite(stockActual) || stockActual < 0 || stockActual > maxCant) {
    throw new Error('El stock actual debe ser un número mayor o igual a 0.');
  }
  if (!Number.isFinite(stockMinimo) || stockMinimo < 0 || stockMinimo > maxCant) {
    throw new Error('El stock mínimo debe ser un número mayor o igual a 0.');
  }
  if (
    !Number.isFinite(precioUnitario) ||
    precioUnitario < 0 ||
    precioUnitario > maxCant
  ) {
    throw new Error('El precio unitario debe ser un número mayor o igual a 0.');
  }

  const proveedorId = recortar(
    datos.Proveedor_ID,
    BLUEPRINT_LIMITS.inventarioItem.Proveedor_ID,
  );
  if (proveedorId && !BLUEPRINT_LIMITS.ID_PATTERN.test(proveedorId)) {
    throw new Error(
      'El código de proveedor solo puede contener letras, números, guiones y guion bajo.',
    );
  }
  const notas = recortar(datos.Notas, BLUEPRINT_LIMITS.inventarioItem.Notas);

  const existente = recortar(
    itemIdExistente,
    BLUEPRINT_LIMITS.inventarioItem.ID_item,
  );
  const ahoraIso = new Date().toISOString();

  if (existente) {
    if (!BLUEPRINT_LIMITS.ID_PATTERN.test(existente)) {
      throw new Error('ID de ítem inválido.');
    }
    const path = `${ITEMS_COL}/${existente}`;
    try {
      await updateDoc(doc(db, ITEMS_COL, existente), {
        Nombre: nombre,
        Categoría: datos['Categoría'],
        Tipo: tipoFinal,
        Unidad: datos.Unidad,
        Stock_actual: stockActual,
        Stock_minimo: stockMinimo,
        Precio_unitario: precioUnitario,
        Proveedor_ID: proveedorId ? proveedorId : deleteField(),
        ...(datos.Notas !== undefined
          ? { Notas: notas ? notas : deleteField() }
          : {}),
        Fecha_actualizacion: serverTimestamp(),
      });
      return {
        ID_item: existente,
        Nombre: nombre,
        Categoría: datos['Categoría'],
        Tipo: tipoFinal,
        Unidad: datos.Unidad,
        Stock_actual: stockActual,
        Stock_minimo: stockMinimo,
        Precio_unitario: precioUnitario,
        Proveedor_ID: proveedorId,
        Notas: notas,
        Fecha_actualizacion: ahoraIso,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const id = generarIdInventario('ITM');
  const path = `${ITEMS_COL}/${id}`;
  try {
    await setDoc(doc(db, ITEMS_COL, id), {
      ID_item: id,
      Nombre: nombre,
      Categoría: datos['Categoría'],
      Tipo: tipoFinal,
      Unidad: datos.Unidad,
      Stock_actual: stockActual,
      Stock_minimo: stockMinimo,
      Precio_unitario: precioUnitario,
      ...(proveedorId ? { Proveedor_ID: proveedorId } : {}),
      ...(notas ? { Notas: notas } : {}),
      Fecha_actualizacion: serverTimestamp(),
    });
    return {
      ID_item: id,
      Nombre: nombre,
      Categoría: datos['Categoría'],
      Tipo: tipoFinal,
      Unidad: datos.Unidad,
      Stock_actual: stockActual,
      Stock_minimo: stockMinimo,
      Precio_unitario: precioUnitario,
      Proveedor_ID: proveedorId,
      Notas: notas,
      Fecha_actualizacion: ahoraIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function eliminarItemInventario(itemId: string): Promise<void> {
  assertStudioOwnerAuth();
  const id = recortar(itemId, BLUEPRINT_LIMITS.inventarioItem.ID_item);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id)) return;
  const path = `${ITEMS_COL}/${id}`;
  try {
    await deleteDoc(doc(db, ITEMS_COL, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function normalizarRecetaInventario(
  id: string,
  raw: Record<string, unknown>,
): RecetaInventario {
  const unidadRaw = recortar(
    typeof raw.Unidad === 'string' ? raw.Unidad : 'Unidad',
    BLUEPRINT_LIMITS.receta.Unidad,
  );
  const unidad = unidadRaw || 'Unidad';
  const cantidad = Number(raw.Cantidad_necesaria);

  return {
    ID_receta: String(raw.ID_receta ?? id),
    Estilo: String(raw.Estilo ?? ''),
    Item_ID: String(raw.Item_ID ?? ''),
    Cantidad_necesaria: Number.isFinite(cantidad)
      ? redondearInventario(cantidad)
      : 0,
    Unidad: unidad,
  };
}

export async function obtenerItemsInventarioUnaVez(): Promise<InventarioItem[]> {
  assertPanelStaffAuth();
  try {
    const snapshot = await getDocs(query(collection(db, ITEMS_COL), limit(500)));
    return snapshot.docs
      .map((d) =>
        normalizarItemInventario(d.id, d.data() as Record<string, unknown>),
      )
      .sort((a, b) => {
        const cmp = a.Nombre.localeCompare(b.Nombre, 'es', {
          sensitivity: 'base',
        });
        return cmp !== 0 ? cmp : a.ID_item.localeCompare(b.ID_item);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ITEMS_COL);
  }
}

export async function obtenerRecetasInventarioUnaVez(): Promise<
  RecetaInventario[]
> {
  assertPanelStaffAuth();
  try {
    const snapshot = await getDocs(
      query(collection(db, RECETAS_COL), limit(500)),
    );
    return snapshot.docs
      .map((d) =>
        normalizarRecetaInventario(d.id, d.data() as Record<string, unknown>),
      )
      .sort((a, b) => {
        const cmp = a.Estilo.localeCompare(b.Estilo, 'es', {
          sensitivity: 'base',
        });
        return cmp !== 0 ? cmp : a.ID_receta.localeCompare(b.ID_receta);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, RECETAS_COL);
  }
}

export function subscribeRecetasInventario(
  onData: (recetas: RecetaInventario[]) => void,
  onError?: (error: Error) => void,
): () => void {
  const q = query(collection(db, RECETAS_COL), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      const lista = snapshot.docs
        .map((d) =>
          normalizarRecetaInventario(d.id, d.data() as Record<string, unknown>),
        )
        .sort((a, b) => {
          const cmp = a.Estilo.localeCompare(b.Estilo, 'es', {
            sensitivity: 'base',
          });
          return cmp !== 0 ? cmp : a.ID_receta.localeCompare(b.ID_receta);
        });
      onData(lista);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, RECETAS_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function guardarRecetaInventario(
  datos: {
    Estilo: string;
    Item_ID: string;
    Cantidad_necesaria: number;
    Unidad: string;
  },
  recetaIdExistente?: string | null,
): Promise<RecetaInventario> {
  assertPanelStaffAuth();
  const estilo = recortar(datos.Estilo, BLUEPRINT_LIMITS.receta.Estilo);
  if (!estilo) {
    throw new Error('Selecciona o escribe el estilo de la receta.');
  }
  const itemId = recortar(datos.Item_ID, BLUEPRINT_LIMITS.receta.Item_ID);
  if (!itemId || !BLUEPRINT_LIMITS.ID_PATTERN.test(itemId)) {
    throw new Error('Selecciona un ítem válido del inventario.');
  }
  const cantidad = redondearInventario(Number(datos.Cantidad_necesaria));
  if (
    !Number.isFinite(cantidad) ||
    cantidad <= 0 ||
    cantidad > BLUEPRINT_LIMITS.receta.maxCantidad
  ) {
    throw new Error('La cantidad necesaria debe ser un número mayor que 0.');
  }
  const unidad = recortar(datos.Unidad, BLUEPRINT_LIMITS.receta.Unidad);
  if (!unidad) {
    throw new Error('Ingresa o selecciona una unidad válida.');
  }

  const existente = recortar(
    recetaIdExistente,
    BLUEPRINT_LIMITS.receta.ID_receta,
  );
  if (existente) {
    if (!BLUEPRINT_LIMITS.ID_PATTERN.test(existente)) {
      throw new Error('ID de receta inválido.');
    }
    const path = `${RECETAS_COL}/${existente}`;
    try {
      await updateDoc(doc(db, RECETAS_COL, existente), {
        Estilo: estilo,
        Item_ID: itemId,
        Cantidad_necesaria: cantidad,
        Unidad: unidad,
      });
      return {
        ID_receta: existente,
        Estilo: estilo,
        Item_ID: itemId,
        Cantidad_necesaria: cantidad,
        Unidad: unidad,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const id = generarIdInventario('REC');
  const path = `${RECETAS_COL}/${id}`;
  try {
    await setDoc(doc(db, RECETAS_COL, id), {
      ID_receta: id,
      Estilo: estilo,
      Item_ID: itemId,
      Cantidad_necesaria: cantidad,
      Unidad: unidad,
    });
    return {
      ID_receta: id,
      Estilo: estilo,
      Item_ID: itemId,
      Cantidad_necesaria: cantidad,
      Unidad: unidad,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function eliminarRecetaInventario(recetaId: string): Promise<void> {
  assertStudioOwnerAuth();
  const id = recortar(recetaId, BLUEPRINT_LIMITS.receta.ID_receta);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id)) return;
  const path = `${RECETAS_COL}/${id}`;
  try {
    await deleteDoc(doc(db, RECETAS_COL, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function normalizarMovimientoInventario(
  id: string,
  raw: Record<string, unknown>,
  ahoraIsoFallback: string,
): { mov: MovimientoInventario; pendiente: boolean } {
  const tipoRaw = String(raw.Tipo ?? 'Ajuste');
  const tipo: TipoMovimientoInventario = (
    TIPOS_MOVIMIENTO_INVENTARIO as readonly string[]
  ).includes(tipoRaw)
    ? (tipoRaw as TipoMovimientoInventario)
    : 'Ajuste';
  const cantidad = Number(raw.Cantidad);
  const fechaResuelta = leerTimestampIso(raw.Fecha);
  const pendiente = !fechaResuelta;

  return {
    pendiente,
    mov: {
      ID_movimiento: String(raw.ID_movimiento ?? id),
      Item_ID: String(raw.Item_ID ?? ''),
      Tipo: tipo,
      Cantidad: Number.isFinite(cantidad) ? redondearInventario(cantidad) : 0,
      Fecha: fechaResuelta || ahoraIsoFallback,
      Motivo: String(raw.Motivo ?? ''),
      Sesion_ID: typeof raw.Sesion_ID === 'string' ? raw.Sesion_ID : '',
    },
  };
}

export async function obtenerMovimientosInventarioUnaVez(
  limite = 500,
): Promise<MovimientoInventario[]> {
  assertPanelStaffAuth();
  const maxDocs = Math.max(1, Math.min(1000, Math.floor(limite)));
  try {
    const snapshot = await getDocs(
      query(
        collection(db, MOVIMIENTOS_COL),
        orderBy('Fecha', 'desc'),
        limit(maxDocs),
      ),
    );
    const ahoraIso = new Date().toISOString();
    return snapshot.docs
      .map((d) =>
        normalizarMovimientoInventario(
          d.id,
          d.data() as Record<string, unknown>,
          ahoraIso,
        ),
      )
      .sort((a, b) => {
        if (a.pendiente !== b.pendiente) return a.pendiente ? -1 : 1;
        return b.mov.Fecha.localeCompare(a.mov.Fecha);
      })
      .map((entry) => entry.mov);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, MOVIMIENTOS_COL);
  }
}

export function subscribeMovimientosInventario(
  onData: (movimientos: MovimientoInventario[]) => void,
  onError?: (error: Error) => void,
): () => void {
  const q = query(
    collection(db, MOVIMIENTOS_COL),
    orderBy('Fecha', 'desc'),
    limit(300),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const ahoraIso = new Date().toISOString();
      const lista = snapshot.docs
        .map((d) =>
          normalizarMovimientoInventario(
            d.id,
            d.data() as Record<string, unknown>,
            ahoraIso,
          ),
        )
        .sort((a, b) => {
          if (a.pendiente !== b.pendiente) return a.pendiente ? -1 : 1;
          return b.mov.Fecha.localeCompare(a.mov.Fecha);
        })
        .map((entry) => entry.mov);
      onData(lista);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, MOVIMIENTOS_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function registrarMovimientoInventario(datos: {
  Item_ID: string;
  Tipo: TipoMovimientoInventario;
  Cantidad: number;
  Motivo: string;
  Sesion_ID?: string;
}): Promise<{ movimiento: MovimientoInventario; nuevoStock: number }> {
  assertPanelStaffAuth();
  const itemId = recortar(datos.Item_ID, BLUEPRINT_LIMITS.movimiento.Item_ID);
  if (!itemId || !BLUEPRINT_LIMITS.ID_PATTERN.test(itemId)) {
    throw new Error('Selecciona un ítem válido del inventario.');
  }
  if (!(TIPOS_MOVIMIENTO_INVENTARIO as readonly string[]).includes(datos.Tipo)) {
    throw new Error('Selecciona un tipo de movimiento válido.');
  }

  const maxCant = BLUEPRINT_LIMITS.movimiento.maxCantidad;
  const cantidad = redondearInventario(Number(datos.Cantidad));
  if (!Number.isFinite(cantidad) || cantidad > maxCant) {
    throw new Error('Ingresa una cantidad numérica válida.');
  }
  if (datos.Tipo === 'Ajuste') {
    if (cantidad < 0) {
      throw new Error('El nuevo stock total no puede ser negativo.');
    }
  } else if (cantidad <= 0) {
    throw new Error('La cantidad debe ser mayor que 0.');
  }

  const motivo = recortar(datos.Motivo, BLUEPRINT_LIMITS.movimiento.Motivo);
  if (!motivo) {
    throw new Error('Indica el motivo del movimiento.');
  }

  const sesionId = recortar(
    datos.Sesion_ID,
    BLUEPRINT_LIMITS.movimiento.Sesion_ID,
  );
  if (sesionId && !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) {
    throw new Error('La sesión seleccionada no es válida.');
  }

  const movId = generarIdInventario('MOV');
  const itemRef = doc(db, ITEMS_COL, itemId);
  const movRef = doc(db, MOVIMIENTOS_COL, movId);
  const path = `${MOVIMIENTOS_COL}/${movId}`;

  try {
    const nuevoStock = await runTransaction(db, async (tx) => {
      const itemSnap = await tx.get(itemRef);
      if (!itemSnap.exists()) {
        throw new ValidacionInventarioError(
          'El ítem seleccionado ya no existe en el inventario.',
        );
      }
      const itemData = itemSnap.data() as Record<string, unknown>;
      const stockActualRaw = Number(itemData.Stock_actual ?? 0);
      const stockActual = Number.isFinite(stockActualRaw) ? stockActualRaw : 0;
      const unidad = String(itemData.Unidad ?? '');

      let calculado = stockActual;
      if (datos.Tipo === 'Entrada') {
        calculado = redondearInventario(stockActual + cantidad);
        if (calculado > BLUEPRINT_LIMITS.inventarioItem.maxCantidad) {
          throw new ValidacionInventarioError(
            'El stock resultante supera el límite permitido.',
          );
        }
      } else if (datos.Tipo === 'Salida') {
        const diff = stockActual - cantidad;
        if (diff < -0.0001) {
          throw new ValidacionInventarioError(
            `Stock insuficiente (disponible: ${formatearCantidadInventarioTexto(stockActual)} ${unidad}).`,
          );
        }
        calculado = diff <= 0 ? 0 : redondearInventario(diff);
      } else {
        calculado = cantidad;
      }

      tx.update(itemRef, {
        Stock_actual: calculado,
        Fecha_actualizacion: serverTimestamp(),
      });
      tx.set(movRef, {
        ID_movimiento: movId,
        Item_ID: itemId,
        Tipo: datos.Tipo,
        Cantidad: cantidad,
        Fecha: serverTimestamp(),
        Motivo: motivo,
        ...(sesionId ? { Sesion_ID: sesionId } : {}),
      });
      return calculado;
    });

    return {
      nuevoStock,
      movimiento: {
        ID_movimiento: movId,
        Item_ID: itemId,
        Tipo: datos.Tipo,
        Cantidad: cantidad,
        Fecha: new Date().toISOString(),
        Motivo: motivo,
        Sesion_ID: sesionId,
      },
    };
  } catch (error) {
    if (error instanceof ValidacionInventarioError) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- INV.4: Proveedores ---
const PATRON_CORREO_PROVEEDOR = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizarProveedorInventario(
  id: string,
  raw: Record<string, unknown>,
): ProveedorInventario {
  return {
    ID_proveedor: String(raw.ID_proveedor ?? id),
    Nombre: String(raw.Nombre ?? ''),
    Contacto: String(raw.Contacto ?? ''),
    Teléfono: String(raw['Teléfono'] ?? ''),
    Correo: String(raw.Correo ?? ''),
    Dirección: typeof raw['Dirección'] === 'string' ? raw['Dirección'] : '',
    Notas: typeof raw.Notas === 'string' ? raw.Notas : '',
    Fecha_registro: leerTimestampIso(raw.Fecha_registro),
  };
}

export function subscribeProveedoresInventario(
  onData: (proveedores: ProveedorInventario[]) => void,
  onError?: (error: Error) => void,
): () => void {
  const q = query(collection(db, PROVEEDORES_COL), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      const lista = snapshot.docs
        .map((d) =>
          normalizarProveedorInventario(d.id, d.data() as Record<string, unknown>),
        )
        .sort((a, b) => {
          const cmp = a.Nombre.localeCompare(b.Nombre, 'es', {
            sensitivity: 'base',
          });
          return cmp !== 0 ? cmp : a.ID_proveedor.localeCompare(b.ID_proveedor);
        });
      onData(lista);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, PROVEEDORES_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function guardarProveedorInventario(
  datos: {
    Nombre: string;
    Contacto: string;
    Teléfono: string;
    Correo: string;
    Dirección?: string;
    Notas?: string;
  },
  proveedorIdExistente?: string | null,
): Promise<ProveedorInventario> {
  assertPanelStaffAuth();
  const nombre = recortar(datos.Nombre, BLUEPRINT_LIMITS.proveedor.Nombre);
  if (!nombre) {
    throw new Error('Ingresa el nombre del proveedor.');
  }
  const contacto = recortar(datos.Contacto, BLUEPRINT_LIMITS.proveedor.Contacto);
  const telefono = recortar(
    datos['Teléfono'],
    BLUEPRINT_LIMITS.proveedor['Teléfono'],
  );
  const correo = normalizarCorreo(
    recortar(datos.Correo, BLUEPRINT_LIMITS.proveedor.Correo),
  );
  if (correo && !PATRON_CORREO_PROVEEDOR.test(correo)) {
    throw new Error('Ingresa un correo electrónico válido (o déjalo vacío).');
  }
  const direccion = recortar(
    datos['Dirección'],
    BLUEPRINT_LIMITS.proveedor['Dirección'],
  );
  const notas = recortar(datos.Notas, BLUEPRINT_LIMITS.proveedor.Notas);

  const existente = recortar(
    proveedorIdExistente,
    BLUEPRINT_LIMITS.proveedor.ID_proveedor,
  );
  const ahoraIso = new Date().toISOString();

  if (existente) {
    if (!BLUEPRINT_LIMITS.ID_PATTERN.test(existente)) {
      throw new Error('ID de proveedor inválido.');
    }
    const path = `${PROVEEDORES_COL}/${existente}`;
    try {
      await updateDoc(doc(db, PROVEEDORES_COL, existente), {
        Nombre: nombre,
        Contacto: contacto,
        Teléfono: telefono,
        Correo: correo,
        Dirección: direccion ? direccion : deleteField(),
        Notas: notas ? notas : deleteField(),
      });
      return {
        ID_proveedor: existente,
        Nombre: nombre,
        Contacto: contacto,
        Teléfono: telefono,
        Correo: correo,
        Dirección: direccion,
        Notas: notas,
        Fecha_registro: ahoraIso,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const id = generarIdInventario('PRV');
  const path = `${PROVEEDORES_COL}/${id}`;
  try {
    await setDoc(doc(db, PROVEEDORES_COL, id), {
      ID_proveedor: id,
      Nombre: nombre,
      Contacto: contacto,
      Teléfono: telefono,
      Correo: correo,
      ...(direccion ? { Dirección: direccion } : {}),
      ...(notas ? { Notas: notas } : {}),
      Fecha_registro: serverTimestamp(),
    });
    return {
      ID_proveedor: id,
      Nombre: nombre,
      Contacto: contacto,
      Teléfono: telefono,
      Correo: correo,
      Dirección: direccion,
      Notas: notas,
      Fecha_registro: ahoraIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function eliminarProveedorInventario(
  proveedorId: string,
): Promise<void> {
  assertStudioOwnerAuth();
  const id = recortar(proveedorId, BLUEPRINT_LIMITS.proveedor.ID_proveedor);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id)) return;
  const path = `${PROVEEDORES_COL}/${id}`;
  try {
    await deleteDoc(doc(db, PROVEEDORES_COL, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- INV.5: Parámetros del estudio (documento único parametros/dinky) ---
function normalizarParametrosEstudio(
  raw: Record<string, unknown>,
): ParametrosEstudio {
  const lim = BLUEPRINT_LIMITS.parametros;
  const costoHora = Number(raw.Costo_hora);
  const margen = Number(raw.Margen_seguridad);
  const tasaBcv = Number(raw.Tasa_bcv);
  const horasSesion = Number(raw.Horas_sesion_estandar);
  const monedaRaw = String(raw.Moneda_base ?? PARAMETROS_ESTUDIO_INICIAL.Moneda_base);
  const moneda: MonedaBaseParametros = (
    MONEDAS_BASE_PARAMETROS as readonly string[]
  ).includes(monedaRaw)
    ? (monedaRaw as MonedaBaseParametros)
    : PARAMETROS_ESTUDIO_INICIAL.Moneda_base;

  const modoRaw = String(raw.Modo_sistema ?? '').trim();
  const modoSistema: ModoSistema | undefined = (
    MODOS_SISTEMA as readonly string[]
  ).includes(modoRaw)
    ? (modoRaw as ModoSistema)
    : undefined;
  const nombreEstudio = recortar(
    typeof raw.Nombre_estudio === 'string' ? raw.Nombre_estudio : '',
    lim.Nombre_estudio,
  );
  const cantidadArtistasRaw = raw.Cantidad_artistas;
  const cantidadArtistas =
    cantidadArtistasRaw === null || cantidadArtistasRaw === undefined || cantidadArtistasRaw === ''
      ? null
      : Number.isFinite(Number(cantidadArtistasRaw)) && Number(cantidadArtistasRaw) >= 1
        ? Math.min(lim.maxCantidadArtistas, Math.round(Number(cantidadArtistasRaw)))
        : null;

  const modeloNegocioRaw = String(raw.Modelo_negocio ?? '').trim();
  const modeloNegocio: ModeloNegocio = (
    MODELOS_NEGOCIO as readonly string[]
  ).includes(modeloNegocioRaw)
    ? (modeloNegocioRaw as ModeloNegocio)
    : (PARAMETROS_ESTUDIO_INICIAL.Modelo_negocio ?? 'independiente');

  const tipoMaquinaRaw = String(raw.Tipo_maquina ?? '').trim();
  const tipoMaquina: TipoMaquina = (
    TIPOS_MAQUINA as readonly string[]
  ).includes(tipoMaquinaRaw)
    ? (tipoMaquinaRaw as TipoMaquina)
    : (PARAMETROS_ESTUDIO_INICIAL.Tipo_maquina ?? 'rotativa');

  const alquilerEspacioRaw = String(raw.Alquiler_espacio ?? '').trim();
  const alquilerEspacio: AlquilerEspacioTipo = (
    ALQUILER_ESPACIO_OPCIONES as readonly string[]
  ).includes(alquilerEspacioRaw)
    ? (alquilerEspacioRaw as AlquilerEspacioTipo)
    : (PARAMETROS_ESTUDIO_INICIAL.Alquiler_espacio ?? 'no');

  const alquilerMontoRaw = Number(raw.Alquiler_monto);
  const margenGananciaRaw = Number(raw.Margen_ganancia_estandar);
  const reinversionRaw = Number(raw.Reinversion_materiales);

  return {
    Costo_hora:
      Number.isFinite(costoHora) && costoHora >= 0
        ? redondearInventario(Math.min(costoHora, lim.maxCostoHora))
        : PARAMETROS_ESTUDIO_INICIAL.Costo_hora,
    Margen_seguridad:
      Number.isFinite(margen) && margen >= 0
        ? redondearInventario(Math.min(margen, lim.maxMargenSeguridad))
        : PARAMETROS_ESTUDIO_INICIAL.Margen_seguridad,
    Moneda_base: moneda,
    Tasa_bcv:
      Number.isFinite(tasaBcv) && tasaBcv >= 0
        ? redondearInventario(Math.min(tasaBcv, lim.maxTasaBcv))
        : PARAMETROS_ESTUDIO_INICIAL.Tasa_bcv,
    Horas_sesion_estandar:
      Number.isFinite(horasSesion) && horasSesion > 0
        ? redondearInventario(Math.min(horasSesion, lim.maxHorasSesion))
        : PARAMETROS_ESTUDIO_INICIAL.Horas_sesion_estandar,
    Notas: recortar(
      typeof raw.Notas === 'string' ? raw.Notas : '',
      lim.Notas,
    ),
    ...(modoSistema ? { Modo_sistema: modoSistema } : {}),
    ...(nombreEstudio ? { Nombre_estudio: nombreEstudio } : {}),
    Cantidad_artistas: cantidadArtistas,
    Codigo_pais:
      recortar(
        typeof raw.Codigo_pais === 'string' ? raw.Codigo_pais.toUpperCase() : '',
        lim.Codigo_pais,
      ) || CODIGO_PAIS_POR_DEFECTO,
    Modelo_negocio: modeloNegocio,
    Tipo_maquina: tipoMaquina,
    Alquiler_espacio: alquilerEspacio,
    Alquiler_monto:
      Number.isFinite(alquilerMontoRaw) && alquilerMontoRaw >= 0
        ? redondearInventario(Math.min(alquilerMontoRaw, lim.maxAlquilerMonto))
        : (PARAMETROS_ESTUDIO_INICIAL.Alquiler_monto ?? 0),
    Margen_ganancia_estandar:
      Number.isFinite(margenGananciaRaw) && margenGananciaRaw >= 0
        ? redondearInventario(Math.min(margenGananciaRaw, lim.maxMargenGanancia))
        : (PARAMETROS_ESTUDIO_INICIAL.Margen_ganancia_estandar ?? 30),
    Reinversion_materiales:
      Number.isFinite(reinversionRaw) && reinversionRaw >= 0
        ? redondearInventario(Math.min(reinversionRaw, lim.maxReinversionMateriales))
        : (PARAMETROS_ESTUDIO_INICIAL.Reinversion_materiales ?? 15),
    Actualizado_en: leerTimestampIso(raw.Actualizado_en, ''),
    Actualizado_por: recortar(
      typeof raw.Actualizado_por === 'string' ? raw.Actualizado_por : '',
      lim.Actualizado_por,
    ),
  };
}

export async function obtenerParametrosEstudio(): Promise<{
  parametros: ParametrosEstudio;
  existeEnDb: boolean;
}> {
  assertPanelStaffAuth();
  try {
    const snap = await getDoc(PARAMETROS_DOC);
    if (!snap.exists()) {
      return {
        parametros: { ...PARAMETROS_ESTUDIO_INICIAL },
        existeEnDb: false,
      };
    }
    return {
      parametros: normalizarParametrosEstudio(
        snap.data() as Record<string, unknown>,
      ),
      existeEnDb: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'parametros/dinky');
  }
}

export async function guardarParametrosEstudio(datos: {
  Costo_hora: number;
  Margen_seguridad: number;
  Moneda_base: MonedaBaseParametros;
  Tasa_bcv: number;
  Horas_sesion_estandar: number;
  Notas?: string;
  Modo_sistema?: ModoSistema;
  Nombre_estudio?: string;
  Cantidad_artistas?: number | null;
  Codigo_pais?: string;
  Modelo_negocio?: ModeloNegocio;
  Tipo_maquina?: TipoMaquina;
  Alquiler_espacio?: AlquilerEspacioTipo;
  Alquiler_monto?: number;
  Margen_ganancia_estandar?: number;
  Reinversion_materiales?: number;
}): Promise<ParametrosEstudio> {
  assertPanelStaffAuth();
  const lim = BLUEPRINT_LIMITS.parametros;

  const costoHora = redondearInventario(Number(datos.Costo_hora));
  if (!Number.isFinite(costoHora) || costoHora < 0 || costoHora > lim.maxCostoHora) {
    throw new ValidacionInventarioError(
      `El costo por hora debe ser un número entre 0 y ${formatNumero(lim.maxCostoHora)}.`,
    );
  }

  const margenSeguridad = redondearInventario(Number(datos.Margen_seguridad));
  if (
    !Number.isFinite(margenSeguridad) ||
    margenSeguridad < 0 ||
    margenSeguridad > lim.maxMargenSeguridad
  ) {
    throw new ValidacionInventarioError(
      `El margen de seguridad debe estar entre 0% y ${lim.maxMargenSeguridad}%.`,
    );
  }

  const monedaBase = String(datos.Moneda_base ?? '').trim();
  if (!(MONEDAS_BASE_PARAMETROS as readonly string[]).includes(monedaBase)) {
    throw new ValidacionInventarioError('Selecciona una moneda base válida.');
  }

  const tasaBcv = redondearInventario(Number(datos.Tasa_bcv));
  if (!Number.isFinite(tasaBcv) || tasaBcv < 0 || tasaBcv > lim.maxTasaBcv) {
    throw new ValidacionInventarioError(
      `La tasa BCV debe ser un número entre 0 y ${formatNumero(lim.maxTasaBcv)}.`,
    );
  }

  const horasSesion = redondearInventario(Number(datos.Horas_sesion_estandar));
  if (
    !Number.isFinite(horasSesion) ||
    horasSesion <= 0 ||
    horasSesion > lim.maxHorasSesion
  ) {
    throw new ValidacionInventarioError(
      `Las horas por sesión estándar deben ser mayores a 0 y como máximo ${lim.maxHorasSesion}.`,
    );
  }

  const notas = recortar(datos.Notas, lim.Notas);
  const correoEditor = recortar(
    normalizarCorreo(auth.currentUser?.email ?? ''),
    lim.Actualizado_por,
  );
  const ahoraIso = new Date().toISOString();

  // Preservar campos opcionales si no vienen explícitamente en el guardado.
  let existente: ParametrosEstudio | null = null;
  if (
    datos.Modo_sistema === undefined ||
    datos.Nombre_estudio === undefined ||
    datos.Cantidad_artistas === undefined ||
    datos.Codigo_pais === undefined ||
    datos.Modelo_negocio === undefined ||
    datos.Tipo_maquina === undefined ||
    datos.Alquiler_espacio === undefined ||
    datos.Alquiler_monto === undefined ||
    datos.Margen_ganancia_estandar === undefined ||
    datos.Reinversion_materiales === undefined
  ) {
    const snap = await getDoc(PARAMETROS_DOC).catch(() => null);
    if (snap?.exists()) {
      existente = normalizarParametrosEstudio(snap.data() as Record<string, unknown>);
    }
  }

  const modoFinal =
    datos.Modo_sistema !== undefined
      ? datos.Modo_sistema
      : existente?.Modo_sistema;
  const nombreEstudioFinal =
    datos.Nombre_estudio !== undefined
      ? recortar(datos.Nombre_estudio, lim.Nombre_estudio)
      : (existente?.Nombre_estudio ?? '');
  const cantidadArtistasFinalRaw =
    datos.Cantidad_artistas !== undefined
      ? datos.Cantidad_artistas
      : (existente?.Cantidad_artistas ?? null);
  const cantidadArtistasFinal =
    cantidadArtistasFinalRaw !== null &&
    Number.isFinite(Number(cantidadArtistasFinalRaw)) &&
    Number(cantidadArtistasFinalRaw) >= 1
      ? Math.min(lim.maxCantidadArtistas, Math.round(Number(cantidadArtistasFinalRaw)))
      : null;
  const codigoPaisFinal =
    recortar(
      (datos.Codigo_pais ?? existente?.Codigo_pais ?? CODIGO_PAIS_POR_DEFECTO).toUpperCase(),
      lim.Codigo_pais,
    ) || CODIGO_PAIS_POR_DEFECTO;

  const modeloNegocioFinal: ModeloNegocio =
    datos.Modelo_negocio ?? existente?.Modelo_negocio ?? 'independiente';
  if (!(MODELOS_NEGOCIO as readonly string[]).includes(modeloNegocioFinal)) {
    throw new ValidacionInventarioError('Selecciona un modelo de negocio válido.');
  }

  const tipoMaquinaFinal: TipoMaquina =
    datos.Tipo_maquina ?? existente?.Tipo_maquina ?? 'rotativa';
  if (!(TIPOS_MAQUINA as readonly string[]).includes(tipoMaquinaFinal)) {
    throw new ValidacionInventarioError('Selecciona un tipo de máquina válido.');
  }

  const alquilerEspacioFinal: AlquilerEspacioTipo =
    datos.Alquiler_espacio ?? existente?.Alquiler_espacio ?? 'no';
  if (!(ALQUILER_ESPACIO_OPCIONES as readonly string[]).includes(alquilerEspacioFinal)) {
    throw new ValidacionInventarioError('Selecciona una modalidad de alquiler válida.');
  }

  const alquilerMontoFinal = redondearInventario(
    Number(datos.Alquiler_monto ?? existente?.Alquiler_monto ?? 0),
  );
  if (
    !Number.isFinite(alquilerMontoFinal) ||
    alquilerMontoFinal < 0 ||
    alquilerMontoFinal > lim.maxAlquilerMonto
  ) {
    throw new ValidacionInventarioError(
      `El monto de alquiler debe estar entre 0 y ${formatNumero(lim.maxAlquilerMonto)}.`,
    );
  }

  const margenGananciaFinal = redondearInventario(
    Number(
      datos.Margen_ganancia_estandar ??
        existente?.Margen_ganancia_estandar ??
        PARAMETROS_ESTUDIO_INICIAL.Margen_ganancia_estandar ??
        30,
    ),
  );
  if (
    !Number.isFinite(margenGananciaFinal) ||
    margenGananciaFinal < 0 ||
    margenGananciaFinal > lim.maxMargenGanancia
  ) {
    throw new ValidacionInventarioError(
      `El margen de ganancia estándar debe estar entre 0% y ${lim.maxMargenGanancia}%.`,
    );
  }

  const reinversionFinal = redondearInventario(
    Number(
      datos.Reinversion_materiales ??
        existente?.Reinversion_materiales ??
        PARAMETROS_ESTUDIO_INICIAL.Reinversion_materiales ??
        15,
    ),
  );
  if (
    !Number.isFinite(reinversionFinal) ||
    reinversionFinal < 0 ||
    reinversionFinal > lim.maxReinversionMateriales
  ) {
    throw new ValidacionInventarioError(
      `La reinversión de materiales debe estar entre 0% y ${lim.maxReinversionMateriales}%.`,
    );
  }

  try {
    await setDoc(PARAMETROS_DOC, {
      Costo_hora: costoHora,
      Margen_seguridad: margenSeguridad,
      Moneda_base: monedaBase as MonedaBaseParametros,
      Tasa_bcv: tasaBcv,
      Horas_sesion_estandar: horasSesion,
      ...(notas ? { Notas: notas } : {}),
      ...(modoFinal ? { Modo_sistema: modoFinal } : {}),
      ...(nombreEstudioFinal ? { Nombre_estudio: nombreEstudioFinal } : {}),
      ...(cantidadArtistasFinal !== null
        ? { Cantidad_artistas: cantidadArtistasFinal }
        : {}),
      Codigo_pais: codigoPaisFinal,
      Modelo_negocio: modeloNegocioFinal,
      Tipo_maquina: tipoMaquinaFinal,
      Alquiler_espacio: alquilerEspacioFinal,
      Alquiler_monto: alquilerMontoFinal,
      Margen_ganancia_estandar: margenGananciaFinal,
      Reinversion_materiales: reinversionFinal,
      Actualizado_en: serverTimestamp(),
      ...(correoEditor ? { Actualizado_por: correoEditor } : {}),
    });

    // Sincronizar únicamente la tasa BCV numérica pública con el catálogo de servicios
    void sincronizarTasaBcvPublicaServicios(tasaBcv);

    return {
      Costo_hora: costoHora,
      Margen_seguridad: margenSeguridad,
      Moneda_base: monedaBase as MonedaBaseParametros,
      Tasa_bcv: tasaBcv,
      Horas_sesion_estandar: horasSesion,
      Notas: notas,
      ...(modoFinal ? { Modo_sistema: modoFinal } : {}),
      ...(nombreEstudioFinal ? { Nombre_estudio: nombreEstudioFinal } : {}),
      Cantidad_artistas: cantidadArtistasFinal,
      Codigo_pais: codigoPaisFinal,
      Modelo_negocio: modeloNegocioFinal,
      Tipo_maquina: tipoMaquinaFinal,
      Alquiler_espacio: alquilerEspacioFinal,
      Alquiler_monto: alquilerMontoFinal,
      Margen_ganancia_estandar: margenGananciaFinal,
      Reinversion_materiales: reinversionFinal,
      Actualizado_en: ahoraIso,
      Actualizado_por: correoEditor,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'parametros/dinky');
  }
}

// --- INV.8: Conectar inventario con sesiones (descuento automático al finalizar) ---
export const MOTIVO_SALIDA_SESION_FINALIZADA = 'Sesión finalizada';

export interface ItemDescontadoSesion {
  itemId: string;
  nombre: string;
  cantidad: number;
  unidad: string;
  nuevoStock: number;
  movimientoId: string;
  unidadesDistintas: boolean;
}

export interface ItemStockInsuficienteSesion {
  itemId: string;
  nombre: string;
  cantidadNecesaria: number;
  stockActual: number;
  faltan: number;
  unidad: string;
  mensaje: string;
}

export interface ResultadoDescuentoInventarioSesion {
  estado:
    | 'completado'
    | 'parcial'
    | 'sin_descuento'
    | 'sin_receta'
    | 'ya_descontado'
    | 'error';
  estilo: string;
  descontados: ItemDescontadoSesion[];
  insuficientes: ItemStockInsuficienteSesion[];
  errores: string[];
  mensajeSinReceta?: string;
}

function formatearNumeroAvisoInventario(valor: number): string {
  return formatNumero(redondearInventario(valor), undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  });
}

export async function obtenerMovimientosPorSesion(
  sesionId: string,
): Promise<MovimientoInventario[]> {
  assertPanelStaffAuth();
  const id = recortar(sesionId, BLUEPRINT_LIMITS.movimiento.Sesion_ID);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id)) return [];
  try {
    const snapshot = await getDocs(
      query(
        collection(db, MOVIMIENTOS_COL),
        where('Sesion_ID', '==', id),
        limit(100),
      ),
    );
    const ahoraIso = new Date().toISOString();
    return snapshot.docs
      .map((d) =>
        normalizarMovimientoInventario(
          d.id,
          d.data() as Record<string, unknown>,
          ahoraIso,
        ),
      )
      .sort((a, b) => {
        if (a.pendiente !== b.pendiente) return a.pendiente ? -1 : 1;
        return b.mov.Fecha.localeCompare(a.mov.Fecha);
      })
      .map((entry) => entry.mov);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, MOVIMIENTOS_COL);
  }
}

export async function descontarInventarioPorSesionFinalizada(params: {
  sesionId: string;
  estilo: string;
}): Promise<ResultadoDescuentoInventarioSesion> {
  assertPanelStaffAuth();
  const sesionId = recortar(
    params.sesionId,
    BLUEPRINT_LIMITS.movimiento.Sesion_ID,
  );
  const estiloLimpio = (params.estilo ?? '').trim();

  if (!sesionId || !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) {
    return {
      estado: 'error',
      estilo: estiloLimpio,
      descontados: [],
      insuficientes: [],
      errores: ['Identificador de sesión inválido para descontar inventario.'],
    };
  }

  const existentes = await obtenerMovimientosPorSesion(sesionId);
  const motivoNormalizado = MOTIVO_SALIDA_SESION_FINALIZADA.toLowerCase();
  const yaDescontado = existentes.some(
    (m) =>
      m.Tipo === 'Salida' &&
      m.Motivo.trim().toLowerCase() === motivoNormalizado,
  );
  if (yaDescontado) {
    return {
      estado: 'ya_descontado',
      estilo: estiloLimpio,
      descontados: [],
      insuficientes: [],
      errores: [],
    };
  }

  if (!estiloLimpio) {
    return {
      estado: 'sin_receta',
      estilo: '',
      descontados: [],
      insuficientes: [],
      errores: [],
      mensajeSinReceta:
        'Este estilo no tiene receta definida. No se descontó material.',
    };
  }

  const claveEstilo = estiloLimpio.toLocaleLowerCase('es');
  const todasRecetas = await obtenerRecetasInventarioUnaVez();
  const recetasEstilo = todasRecetas.filter(
    (r) =>
      r.Estilo.trim().toLocaleLowerCase('es') === claveEstilo &&
      Number.isFinite(r.Cantidad_necesaria) &&
      r.Cantidad_necesaria > 0,
  );

  if (recetasEstilo.length === 0) {
    return {
      estado: 'sin_receta',
      estilo: estiloLimpio,
      descontados: [],
      insuficientes: [],
      errores: [],
      mensajeSinReceta:
        'Este estilo no tiene receta definida. No se descontó material.',
    };
  }

  // Agregar si la receta repite el mismo Item_ID para ejecutar 1 transacción atómica por ítem
  const agrupados = new Map<
    string,
    { itemId: string; cantidadNecesaria: number; unidadesReceta: Set<string> }
  >();
  for (const rec of recetasEstilo) {
    const itemId = recortar(rec.Item_ID, BLUEPRINT_LIMITS.movimiento.Item_ID);
    if (!itemId || !BLUEPRINT_LIMITS.ID_PATTERN.test(itemId)) continue;
    const prev = agrupados.get(itemId);
    if (prev) {
      prev.cantidadNecesaria = redondearInventario(
        prev.cantidadNecesaria + rec.Cantidad_necesaria,
      );
      prev.unidadesReceta.add(rec.Unidad);
    } else {
      agrupados.set(itemId, {
        itemId,
        cantidadNecesaria: redondearInventario(rec.Cantidad_necesaria),
        unidadesReceta: new Set([rec.Unidad]),
      });
    }
  }

  const descontados: ItemDescontadoSesion[] = [];
  const insuficientes: ItemStockInsuficienteSesion[] = [];
  const errores: string[] = [];
  const maxCant = BLUEPRINT_LIMITS.movimiento.maxCantidad;

  let idx = 0;
  for (const entry of agrupados.values()) {
    idx += 1;
    if (entry.cantidadNecesaria <= 0 || entry.cantidadNecesaria > maxCant) {
      errores.push(
        `Cantidad inválida en la receta para el ítem ${entry.itemId}; no se descontó.`,
      );
      continue;
    }

    const movId = `${generarIdInventario('MOV')}-${idx}`;
    const itemRef = doc(db, ITEMS_COL, entry.itemId);
    const movRef = doc(db, MOVIMIENTOS_COL, movId);

    try {
      const txRes = await runTransaction(db, async (tx) => {
        const itemSnap = await tx.get(itemRef);
        if (!itemSnap.exists()) {
          return { tipo: 'no_existe' as const };
        }
        const raw = itemSnap.data() as Record<string, unknown>;
        // INV.9: Los ítems de tipo "Equipo" no se descuentan por sesión.
        if (String(raw.Tipo ?? 'Consumible') === 'Equipo') {
          return { tipo: 'equipo' as const };
        }
        const nombre = String(raw.Nombre ?? entry.itemId);
        const unidadStock = String(raw.Unidad ?? '');
        const stockRaw = Number(raw.Stock_actual ?? 0);
        const stockActual = Number.isFinite(stockRaw)
          ? redondearInventario(Math.max(0, stockRaw))
          : 0;

        const diff = stockActual - entry.cantidadNecesaria;
        if (diff < -0.0001) {
          const faltan = redondearInventario(
            entry.cantidadNecesaria - stockActual,
          );
          return {
            tipo: 'insuficiente' as const,
            nombre,
            unidadStock,
            stockActual,
            faltan,
          };
        }

        const nuevoStock = diff <= 0 ? 0 : redondearInventario(diff);
        tx.update(itemRef, {
          Stock_actual: nuevoStock,
          Fecha_actualizacion: serverTimestamp(),
        });
        tx.set(movRef, {
          ID_movimiento: movId,
          Item_ID: entry.itemId,
          Tipo: 'Salida',
          Cantidad: entry.cantidadNecesaria,
          Fecha: serverTimestamp(),
          Motivo: MOTIVO_SALIDA_SESION_FINALIZADA,
          Sesion_ID: sesionId,
        });
        return {
          tipo: 'ok' as const,
          nombre,
          unidadStock,
          nuevoStock,
        };
      });

      if (txRes.tipo === 'no_existe') {
        errores.push(
          `El ítem de la receta (${entry.itemId}) ya no existe en el inventario; no se descontó.`,
        );
      } else if (txRes.tipo === 'equipo') {
        // INV.9: Equipos no se descuentan por sesión
        continue;
      } else if (txRes.tipo === 'insuficiente') {
        insuficientes.push({
          itemId: entry.itemId,
          nombre: txRes.nombre,
          cantidadNecesaria: entry.cantidadNecesaria,
          stockActual: txRes.stockActual,
          faltan: txRes.faltan,
          unidad: txRes.unidadStock,
          mensaje: `Stock insuficiente de ${txRes.nombre}. Faltan ${formatearNumeroAvisoInventario(txRes.faltan)} unidades.`,
        });
      } else {
        const unidadesDistintas = Array.from(entry.unidadesReceta).some(
          (u) => Boolean(txRes.unidadStock) && u !== txRes.unidadStock,
        );
        descontados.push({
          itemId: entry.itemId,
          nombre: txRes.nombre,
          cantidad: entry.cantidadNecesaria,
          unidad: txRes.unidadStock,
          nuevoStock: txRes.nuevoStock,
          movimientoId: movId,
          unidadesDistintas,
        });
      }
    } catch (err) {
      const detalle =
        err instanceof Error && err.message
          ? err.message
          : 'error al actualizar Firestore';
      errores.push(
        `No se pudo descontar el ítem ${entry.itemId}: ${detalle}.`,
      );
    }
  }

  let estado: ResultadoDescuentoInventarioSesion['estado'] = 'completado';
  if (descontados.length === 0) {
    estado = 'sin_descuento';
  } else if (insuficientes.length > 0 || errores.length > 0) {
    estado = 'parcial';
  }

  return {
    estado,
    estilo: estiloLimpio,
    descontados,
    insuficientes,
    errores,
  };
}

// --- TUT.5: Progreso del manual de procedimiento sincronizado en Firestore ---

export async function cargarCatalogoEstandarInventario(
  itemsExistentes: InventarioItem[],
): Promise<{ creados: number; omitidos: number }> {
  assertPanelStaffAuth();
  const nombresExistentes = new Set(
    itemsExistentes.map((i) => i.Nombre.trim().toLowerCase()),
  );
  const pendientes = CATALOGO_ESTANDAR_ITEMS.filter(
    (item) => !nombresExistentes.has(item.Nombre.trim().toLowerCase()),
  );
  if (pendientes.length === 0) {
    return { creados: 0, omitidos: CATALOGO_ESTANDAR_ITEMS.length };
  }

  const batch = writeBatch(db);
  const tsBase = Date.now();
  pendientes.forEach((item, idx) => {
    const id = `ITM-STD-${tsBase}-${idx + 1}`;
    batch.set(doc(db, ITEMS_COL, id), {
      ID_item: id,
      Nombre: recortar(item.Nombre, BLUEPRINT_LIMITS.inventarioItem.Nombre),
      Categoría: item['Categoría'],
      Tipo: item.Tipo,
      Unidad: item.Unidad,
      Stock_actual: item.Stock_actual,
      Stock_minimo: item.Stock_minimo,
      Precio_unitario: item.Precio_unitario,
      Fecha_actualizacion: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
    return {
      creados: pendientes.length,
      omitidos: CATALOGO_ESTANDAR_ITEMS.length - pendientes.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, ITEMS_COL);
  }
}

export async function restaurarCatalogoEstandarInventario(
  itemsExistentes: InventarioItem[],
): Promise<{ eliminados: number; restaurados: number }> {
  assertStudioOwnerAuth();
  const tsBase = Date.now();
  const operaciones: Array<
    | { tipo: 'delete'; id: string }
    | { tipo: 'set'; id: string; data: Record<string, unknown> }
  > = [];

  for (const item of itemsExistentes) {
    if (BLUEPRINT_LIMITS.ID_PATTERN.test(item.ID_item)) {
      operaciones.push({ tipo: 'delete', id: item.ID_item });
    }
  }

  CATALOGO_ESTANDAR_ITEMS.forEach((item, idx) => {
    const id = `ITM-STD-${tsBase}-${idx + 1}`;
    operaciones.push({
      tipo: 'set',
      id,
      data: {
        ID_item: id,
        Nombre: recortar(item.Nombre, BLUEPRINT_LIMITS.inventarioItem.Nombre),
        Categoría: item['Categoría'],
        Tipo: item.Tipo,
        Unidad: item.Unidad,
        Stock_actual: item.Stock_actual,
        Stock_minimo: item.Stock_minimo,
        Precio_unitario: item.Precio_unitario,
        Fecha_actualizacion: serverTimestamp(),
      },
    });
  });

  const CHUNK_SIZE = 400;
  try {
    for (let i = 0; i < operaciones.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      for (const op of operaciones.slice(i, i + CHUNK_SIZE)) {
        const ref = doc(db, ITEMS_COL, op.id);
        if (op.tipo === 'delete') batch.delete(ref);
        else batch.set(ref, op.data);
      }
      await batch.commit();
    }
    return {
      eliminados: itemsExistentes.length,
      restaurados: CATALOGO_ESTANDAR_ITEMS.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, ITEMS_COL);
  }
}

export async function cargarPlantillaRecetaEstilo(
  estilo: string,
  itemsExistentes: InventarioItem[],
  recetasExistentes: RecetaInventario[],
): Promise<{ creadas: number; faltantes: string[] }> {
  assertPanelStaffAuth();
  const plantilla = PLANTILLAS_RECETAS_ESTILO.find((p) => p.estilo === estilo);
  if (!plantilla) {
    throw new Error('Selecciona un estilo de plantilla válido.');
  }
  const mapaItemsPorNombre = new Map<string, InventarioItem>();
  for (const item of itemsExistentes) {
    mapaItemsPorNombre.set(item.Nombre.trim().toLowerCase(), item);
  }
  const paresExistentes = new Set(
    recetasExistentes
      .filter((r) => r.Estilo.trim().toLowerCase() === plantilla.estilo.toLowerCase())
      .map((r) => r.Item_ID),
  );

  const batch = writeBatch(db);
  const faltantes: string[] = [];
  let creadas = 0;
  const tsBase = Date.now();

  plantilla.items.forEach((entry, idx) => {
    const item = mapaItemsPorNombre.get(entry.itemNombre.trim().toLowerCase());
    if (!item) {
      faltantes.push(entry.itemNombre);
      return;
    }
    if (paresExistentes.has(item.ID_item)) return;
    const id = `REC-STD-${tsBase}-${idx + 1}`;
    batch.set(doc(db, RECETAS_COL, id), {
      ID_receta: id,
      Estilo: plantilla.estilo,
      Item_ID: item.ID_item,
      Cantidad_necesaria: entry.Cantidad_necesaria,
      Unidad: entry.Unidad,
    });
    creadas += 1;
  });

  if (creadas > 0) {
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, RECETAS_COL);
    }
  }
  return { creadas, faltantes };
}

// --- Capturas automáticas de visitantes del enlace de invitación ---

