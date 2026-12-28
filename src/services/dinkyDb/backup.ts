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
  CLIENTES_COL,
  SESIONES_COL,
  CORREOS_COL,
  CITAS_PUBLICAS_COL,
  SESION_CODIGOS_COL,
  CLIENTES_RECURRENTES_PUBLICOS_COL,
  ERRORES_COL,
  LOGS_COL,
  BLOQUEOS_COL,
  ARTISTAS_COL,
  ITEMS_COL,
  RECETAS_COL,
  MOVIMIENTOS_COL,
  PROVEEDORES_COL,
  CONTADORES_DOC,
  PARAMETROS_DOC,
  assertStudioOwnerAuth,
  PERFIL_ESTUDIO_COL,
} from './_core';

function serializarValorParaBackup(valor: unknown): unknown {
  if (valor === null || valor === undefined) return valor;
  if (valor instanceof Timestamp) {
    return valor.toDate().toISOString();
  }
  if (Array.isArray(valor)) {
    return valor.map((item) => serializarValorParaBackup(item));
  }
  if (typeof valor === 'object') {
    if (
      'toDate' in valor &&
      typeof (valor as { toDate?: unknown }).toDate === 'function'
    ) {
      try {
        return (valor as { toDate: () => Date }).toDate().toISOString();
      } catch {
        return String(valor);
      }
    }
    const res: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(valor)) {
      res[k] = serializarValorParaBackup(v);
    }
    return res;
  }
  return valor;
}

function fechaLocalYYYYMMDD(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function exportarBackupCompletoFirestore(): Promise<BackupExportResult> {
  assertStudioOwnerAuth();
  const usuarioEmail = auth.currentUser?.email ?? STUDIO_OWNER_EMAIL;

  try {
    const [
      clientesSnap,
      sesionesSnap,
      perfilSnap,
      recurrentesSnap,
      citasPublicasSnap,
      sesionCodigosSnap,
      erroresSnap,
      bloqueosSnap,
      artistasSnap,
      logsSnap,
      itemsSnap,
      recetasSnap,
      movimientosSnap,
      proveedoresSnap,
      contadorSnap,
      parametrosSnap,
    ] = await Promise.all([
      getDocs(collection(db, CLIENTES_COL)),
      getDocs(collection(db, SESIONES_COL)),
      getDocs(collection(db, PERFIL_ESTUDIO_COL)),
      getDocs(collection(db, CLIENTES_RECURRENTES_PUBLICOS_COL)),
      getDocs(collection(db, CITAS_PUBLICAS_COL)),
      getDocs(collection(db, SESION_CODIGOS_COL)),
      getDocs(collection(db, ERRORES_COL)),
      getDocs(collection(db, BLOQUEOS_COL)),
      getDocs(collection(db, ARTISTAS_COL)),
      getDocs(collection(db, LOGS_COL)),
      getDocs(collection(db, ITEMS_COL)),
      getDocs(collection(db, RECETAS_COL)),
      getDocs(collection(db, MOVIMIENTOS_COL)),
      getDocs(collection(db, PROVEEDORES_COL)),
      getDoc(CONTADORES_DOC),
      getDoc(PARAMETROS_DOC),
    ]);

    const clientes: Array<Record<string, unknown>> = clientesSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const sesiones: Array<Record<string, unknown>> = sesionesSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const perfil_estudio = perfilSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const clientes_recurrentes_publico = recurrentesSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const citas_publicas = citasPublicasSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const sesion_codigos = sesionCodigosSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const errores = erroresSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const bloqueos = bloqueosSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const artistas = artistasSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const logs = logsSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const items = itemsSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const recetas = recetasSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const movimientos = movimientosSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const proveedores = proveedoresSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const contadores = contadorSnap.exists()
      ? [
          {
            _docId: contadorSnap.id,
            ...(serializarValorParaBackup(
              contadorSnap.data(),
            ) as Record<string, unknown>),
          },
        ]
      : [];

    const parametros = parametrosSnap.exists()
      ? [
          {
            _docId: parametrosSnap.id,
            ...(serializarValorParaBackup(
              parametrosSnap.data(),
            ) as Record<string, unknown>),
          },
        ]
      : [];

    // correos_unicos tiene allow list: if false en reglas; se consulta puntualmente por cada correo único existente
    const correosSet = new Set<string>();
    for (const c of clientes) {
      const correo = normalizarCorreo(String(c.Correo ?? ''));
      if (correo && correo.length >= 3 && correo.length <= 180 && !correo.includes('/')) {
        correosSet.add(correo);
      }
    }
    for (const s of sesiones) {
      const correo = normalizarCorreo(String(s.Correo_cliente ?? ''));
      if (correo && correo.length >= 3 && correo.length <= 180 && !correo.includes('/')) {
        correosSet.add(correo);
      }
    }

    const correosLista = Array.from(correosSet);
    const correos_unicos: Array<Record<string, unknown>> = [];
    for (let i = 0; i < correosLista.length; i += 20) {
      const lote = correosLista.slice(i, i + 20);
      const snaps = await Promise.all(
        lote.map((clave) =>
          getDoc(doc(db, CORREOS_COL, clave)).catch(() => null),
        ),
      );
      for (const snap of snaps) {
        if (snap && snap.exists()) {
          correos_unicos.push({
            _docId: snap.id,
            ...(serializarValorParaBackup(
              snap.data(),
            ) as Record<string, unknown>),
          });
        }
      }
    }

    const fecha = fechaLocalYYYYMMDD();
    const exportadoEn = new Date().toISOString();
    const nombreArchivo = `${BRAND_CONFIG.prefijoArchivo.toLowerCase()}-backup-${fecha}.json`;

    const conteos = {
      clientes: clientes.length,
      sesiones: sesiones.length,
      correos_unicos: correos_unicos.length,
      contadores: contadores.length,
      perfil_estudio: perfil_estudio.length,
      clientes_recurrentes_publico: clientes_recurrentes_publico.length,
      citas_publicas: citas_publicas.length,
      sesion_codigos: sesion_codigos.length,
      errores: errores.length,
      bloqueos: bloqueos.length,
      artistas: artistas.length,
      logs: logs.length,
      items: items.length,
      recetas: recetas.length,
      movimientos: movimientos.length,
      proveedores: proveedores.length,
      parametros: parametros.length,
    };

    const payload = {
      metadata: {
        app: BRAND_CONFIG.nombreEstudio,
        exportadoEn,
        fecha,
        exportadoPor: usuarioEmail,
        version: 5,
        conteos,
        notas: [
          'Respaldo manual generado desde el navegador del dueño autenticado (SDK cliente de Firestore).',
          'correos_unicos, contadores/dinky y parametros/dinky se consultaron por documento puntual conforme a las reglas vigentes de Firestore.',
        ],
      },
      colecciones: {
        clientes,
        sesiones,
        correos_unicos,
        contadores,
        perfil_estudio,
        clientes_recurrentes_publico,
        citas_publicas,
        sesion_codigos,
        errores,
        bloqueos,
        artistas,
        logs,
        items,
        recetas,
        movimientos,
        proveedores,
        parametros,
      },
    };

    return {
      nombreArchivo,
      fecha,
      exportadoEn,
      conteos,
      payload,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.LIST,
      'backup_completo_firestore',
    );
  }
}

// --- AG.1: Agenda y bloqueos ---
