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
  ERRORES_COL,
  LOGS_COL,
  assertStudioOwnerAuth,
} from './_core';

export function subscribeErrores(
  onData: (errores: ErrorLogEntry[]) => void,
  onError?: (error: Error) => void,
  maxItems = 50,
): () => void {
  const q = query(
    collection(db, ERRORES_COL),
    orderBy('Timestamp', 'desc'),
    limit(Math.max(1, Math.min(maxItems, 100))),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ErrorLogEntry[] = snapshot.docs.map((d) => {
        const raw = d.data() as {
          Timestamp?: unknown;
          Mensaje?: unknown;
          Contexto?: unknown;
          Usuario?: unknown;
          Stack?: unknown;
        };
        let timestampMs = 0;
        let timestampIso = '';
        if (raw.Timestamp instanceof Timestamp) {
          timestampMs = raw.Timestamp.toMillis();
          timestampIso = raw.Timestamp.toDate().toISOString();
        } else if (
          raw.Timestamp &&
          typeof raw.Timestamp === 'object' &&
          'toMillis' in raw.Timestamp &&
          typeof (raw.Timestamp as { toMillis: () => number }).toMillis === 'function'
        ) {
          timestampMs = (raw.Timestamp as { toMillis: () => number }).toMillis();
          timestampIso = new Date(timestampMs).toISOString();
        }
        return {
          id: d.id,
          Timestamp: timestampIso,
          TimestampMs: timestampMs,
          Mensaje: String(raw.Mensaje ?? ''),
          Contexto: String(raw.Contexto ?? ''),
          Usuario: String(raw.Usuario ?? 'público'),
          ...(typeof raw.Stack === 'string' && raw.Stack.trim()
            ? { Stack: raw.Stack }
            : {}),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ERRORES_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function eliminarErrorLog(errorId: string): Promise<void> {
  assertStudioOwnerAuth();
  if (!errorId || !BLUEPRINT_LIMITS.ID_PATTERN.test(errorId)) return;
  const path = `${ERRORES_COL}/${errorId}`;
  try {
    await deleteDoc(doc(db, ERRORES_COL, errorId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function obtenerLogsSesion(
  sesionId: string,
  maxItems = 50,
): Promise<SesionLogEntry[]> {
  if (!auth.currentUser?.emailVerified) {
    throw new Error('Acceso restringido al tatuador autenticado.');
  }
  const idLimpio = (sesionId ?? '').trim();
  if (!idLimpio || !BLUEPRINT_LIMITS.ID_PATTERN.test(idLimpio)) return [];

  try {
    const q = query(
      collection(db, LOGS_COL),
      where('Sesion_ID', '==', idLimpio),
      limit(100),
    );
    const snap = await getDocs(q);
    const items: SesionLogEntry[] = snap.docs.map((d) => {
      const raw = d.data() as {
        Sesion_ID?: unknown;
        Campo?: unknown;
        Valor_anterior?: unknown;
        Valor_nuevo?: unknown;
        Usuario?: unknown;
        Timestamp?: unknown;
        Motivo?: unknown;
      };
      let timestampMs = 0;
      let timestampIso = '';
      if (raw.Timestamp instanceof Timestamp) {
        timestampMs = raw.Timestamp.toMillis();
        timestampIso = raw.Timestamp.toDate().toISOString();
      } else if (
        raw.Timestamp &&
        typeof raw.Timestamp === 'object' &&
        'toMillis' in raw.Timestamp &&
        typeof (raw.Timestamp as { toMillis: () => number }).toMillis === 'function'
      ) {
        timestampMs = (raw.Timestamp as { toMillis: () => number }).toMillis();
        timestampIso = new Date(timestampMs).toISOString();
      }
      const motivo =
        typeof raw.Motivo === 'string' && raw.Motivo.trim()
          ? raw.Motivo.trim()
          : undefined;
      return {
        id: d.id,
        Sesion_ID: String(raw.Sesion_ID ?? idLimpio),
        Campo: String(raw.Campo ?? ''),
        Valor_anterior: String(raw.Valor_anterior ?? ''),
        Valor_nuevo: String(raw.Valor_nuevo ?? ''),
        Usuario: String(raw.Usuario ?? ''),
        Timestamp: timestampIso,
        TimestampMs: timestampMs,
        ...(motivo ? { Motivo: motivo } : {}),
      };
    });

    items.sort((a, b) => {
      if (b.TimestampMs !== a.TimestampMs) return b.TimestampMs - a.TimestampMs;
      return b.id.localeCompare(a.id);
    });
    return items.slice(0, Math.max(1, Math.min(maxItems, 100)));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `${LOGS_COL}?Sesion_ID=${idLimpio}`);
  }
}

