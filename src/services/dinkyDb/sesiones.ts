import { BRAND_CONFIG } from '../../config/marca';
import { formatNumero } from '../../utils/formatoRegional';
import { verificarEnvioPublicoServidor } from '../../utils/botProtection';
import {
  contieneHtmlOPeligro,
  esCorreoValido,
  esTelefonoValidoOpcional,
} from '../../utils/sanitizacion';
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
  type ResultadoDisenoSesion,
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
  calcularDuracionRealMin,
  calcularMermaMaterial,
} from '../../utils/flujoCliente';

import {
  CLIENTES_COL,
  CAPTURAS_INVITADOS_COL,
  SESIONES_COL,
  CORREOS_COL,
  CITAS_PUBLICAS_COL,
  SESION_CODIGOS_COL,
  CLIENTES_RECURRENTES_PUBLICOS_COL,
  LIMITES_PUBLICOS_COL,
  LOGS_COL,
  BLOQUEOS_COL,
  MANUAL_PROGRESO_COL,
  RECORDATORIOS_RESPUESTAS_COL,
  PROGRESO_MANUAL_COL,
  RECORDATORIOS_SI_NO_COL,
  recortar,
  calcularHashClienteRecurrente,
  evaluarLimitePublicoPorCorreo,
  construirClienteRecurrentePublicoDoc,
  sanitizarHistorialEstados,
  crearEntradaHistorialEstado,
  obtenerUsuarioHistorialCreacion,
  resumirZonasPiezas,
  generarCodigoCita,
  normalizarCodigoCita,
  esCodigoCitaValido,
  normalizarSesionIdInput,
  construirCitaLookupKey,
  esErrorPermisosFirestore,
  construirCitaPublicaDoc,
  parsearFechaLocal,
  evaluarRegla48Horas,
  reservarSecuencia,
  resolverIdSecuenciaLibre,
  detectarColisionDocExistente,
  calcularEnBackend,
  sanitizarCliente,
  construirSesionConDiagnostico,
  sanitizarHoraHm,
  sanitizarDuracionEstimada,
  sanitizarCamposOperativosSesion,
  esStudioOwnerActual,
  assertStudioOwnerAuth,
  assertPanelStaffAuth,
  autorizarArtistaEnCliente,
  incrementarVecesRitualSeguro,
  commitBatchDeletes,
  recolectarRefsRelacionadasSesiones,
  ResultadoNotificacionCorreo,
  notificarSesionConfirmada,
  generarSesionLogId,
  RATE_LIMIT_ERROR_MSG,
  RATE_LIMIT_VERIFICACIONES_KEY,
  RATE_LIMIT_ENVIOS_KEY,
  RATE_LIMIT_CONSULTAS_CITA_KEY,
  MAX_VERIFICACIONES_POR_MINUTO,
  VENTANA_VERIFICACION_MS,
  MAX_ENVIOS_POR_HORA,
  VENTANA_ENVIO_MS,
  MAX_CONSULTAS_CITA_POR_MINUTO,
  leerTimestampsVentana,
  guardarTimestampsVentana,
  sanitizarFiltroDemografico,
  sanitizarEstadoLaboral,
  sanitizarMaterialUsado,
  timestampAIso,
  HORA_HHMM_REGEX,
} from './_core';
import { sincronizarProyeccionRecurrentePorClienteId } from './clientes';

export function subscribeSesiones(
  onData: (sesiones: Sesion[]) => void,
  onError?: (error: Error) => void,
  artistaUidFiltro?: string | null,
): () => void {
  const uid = (artistaUidFiltro ?? '').trim();
  const q = uid
    ? query(
        collection(db, SESIONES_COL),
        where('Artista_ID', '==', uid),
        limit(300),
      )
    : query(
        collection(db, SESIONES_COL),
        orderBy('Fecha_sesión', 'desc'),
        limit(300),
      );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as Sesion);
      if (uid) {
        items.sort((a, b) =>
          (b.Fecha_sesión || '').localeCompare(a.Fecha_sesión || ''),
        );
      }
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

function limpiarMarcaMigracionPendiente(notas: string): string {
  return (notas ?? '')
    .split('\n')
    .filter((linea) => linea.trim() !== MARCA_MIGRACION_PENDIENTE)
    .join('\n')
    .trim();
}

function agregarMarcaMigracionPendiente(notas: string): string {
  const limpia = (notas ?? '').trim();
  if (limpia.includes(MARCA_MIGRACION_PENDIENTE)) {
    return recortar(limpia, BLUEPRINT_LIMITS.sesion.Notas_sesión);
  }
  const separada = limpia ? `${limpia}\n${MARCA_MIGRACION_PENDIENTE}` : MARCA_MIGRACION_PENDIENTE;
  return recortar(separada, BLUEPRINT_LIMITS.sesion.Notas_sesión);
}

export function sesionRequiereMigracionCamposLimpios(s: Sesion): boolean {
  const faltaCampoEnDoc =
    s.Tipo_monto === undefined ||
    s.Notas_pago === undefined ||
    s.Presupuesto_cliente === undefined ||
    s.Analisis_presupuesto === undefined;
  if (faltaCampoEnDoc) return true;

  const pagoExt = extraerYLimpiarPagoDeNotas(s.Notas_sesión ?? '');
  const presExt = extraerYLimpiarPresupuestoDeNotas(pagoExt.notasLimpias);
  return pagoExt.encontrado || presExt.encontrado;
}

function evaluarMigracionSesion(s: Sesion): {
  necesita: boolean;
  metodo: 'ya_migrada' | 'extraida' | 'vacia_pendiente';
  mensaje: string;
  patch: {
    Tipo_monto: string;
    Notas_pago: string;
    Presupuesto_cliente: string;
    Analisis_presupuesto: string;
    Notas_sesión: string;
  };
  sesionMigrada: Sesion;
} {
  const pagoExt = extraerYLimpiarPagoDeNotas(s.Notas_sesión ?? '');
  const presExt = extraerYLimpiarPresupuestoDeNotas(pagoExt.notasLimpias);

  const tipoMontoFinal =
    normalizarTipoMonto(s.Tipo_monto) || pagoExt.tipoMonto || '';
  const notasPagoFinal = recortar(
    s.Notas_pago || pagoExt.notasPago,
    BLUEPRINT_LIMITS.sesion.Notas_pago,
  );
  const presupuestoClienteFinal = recortar(
    s.Presupuesto_cliente || presExt.presupuestoCliente,
    BLUEPRINT_LIMITS.sesion.Presupuesto_cliente,
  );
  const analisisPresupuestoFinal = recortar(
    s.Analisis_presupuesto || presExt.analisisPresupuesto,
    BLUEPRINT_LIMITS.sesion.Analisis_presupuesto,
  );

  const faltaCampoEnDoc =
    s.Tipo_monto === undefined ||
    s.Notas_pago === undefined ||
    s.Presupuesto_cliente === undefined ||
    s.Analisis_presupuesto === undefined;
  const huboLimpieza = pagoExt.encontrado || presExt.encontrado;

  const tieneAlgunDatoLimpio = Boolean(
    tipoMontoFinal ||
      notasPagoFinal ||
      presupuestoClienteFinal ||
      analisisPresupuestoFinal,
  );

  let notasSesionFinal: string;
  let metodo: 'ya_migrada' | 'extraida' | 'vacia_pendiente' = 'ya_migrada';
  let mensaje = '';

  if (huboLimpieza || tieneAlgunDatoLimpio) {
    notasSesionFinal = recortar(
      limpiarMarcaMigracionPendiente(presExt.notasLimpias),
      BLUEPRINT_LIMITS.sesion.Notas_sesión,
    );
    metodo = 'extraida';
    mensaje =
      'Sesión antigua migrada al abrir: se extrajeron los datos de pago/presupuesto desde Notas_sesión.';
  } else if (faltaCampoEnDoc) {
    notasSesionFinal = agregarMarcaMigracionPendiente(presExt.notasLimpias);
    metodo = 'vacia_pendiente';
    mensaje =
      'Sesión sin formato previo de pago/presupuesto: se inicializaron los campos vacíos y se marcó como [Migración pendiente].';
  } else {
    notasSesionFinal = recortar(
      presExt.notasLimpias,
      BLUEPRINT_LIMITS.sesion.Notas_sesión,
    );
  }

  const cambiaAlgunValor =
    s.Tipo_monto !== tipoMontoFinal ||
    s.Notas_pago !== notasPagoFinal ||
    s.Presupuesto_cliente !== presupuestoClienteFinal ||
    s.Analisis_presupuesto !== analisisPresupuestoFinal ||
    (s.Notas_sesión ?? '') !== notasSesionFinal;

  const necesita = Boolean(s.ID_sesion) && (faltaCampoEnDoc || huboLimpieza || cambiaAlgunValor);
  const patch = {
    Tipo_monto: tipoMontoFinal,
    Notas_pago: notasPagoFinal,
    Presupuesto_cliente: presupuestoClienteFinal,
    Analisis_presupuesto: analisisPresupuestoFinal,
    Notas_sesión: notasSesionFinal,
  };

  return {
    necesita,
    metodo: necesita ? metodo : 'ya_migrada',
    mensaje: necesita ? mensaje : '',
    patch,
    sesionMigrada: {
      ...s,
      ...patch,
    },
  };
}

export async function migrarSesionAlLeer(
  sesion: Sesion,
): Promise<ResultadoMigracionSesion> {
  if (!sesion?.ID_sesion) {
    return {
      sesion,
      migrada: false,
      metodo: 'ya_migrada',
      mensaje: '',
    };
  }

  const evaluacion = evaluarMigracionSesion(sesion);
  if (!evaluacion.necesita) {
    return {
      sesion,
      migrada: false,
      metodo: 'ya_migrada',
      mensaje: '',
    };
  }

  if (!esStudioOwnerActual()) {
    return {
      sesion,
      migrada: false,
      metodo: 'sin_permisos',
      mensaje:
        'Esta cita requiere revisión del estudio. Contacta al estudio para reagendar.',
    };
  }

  const path = `${SESIONES_COL}/${sesion.ID_sesion}`;
  try {
    await updateDoc(doc(db, SESIONES_COL, sesion.ID_sesion), evaluacion.patch);
    return {
      sesion: evaluacion.sesionMigrada,
      migrada: true,
      metodo: evaluacion.metodo,
      mensaje: evaluacion.mensaje,
    };
  } catch (error) {
    if (esErrorPermisosFirestore(error)) {
      void registrarErrorSilencioso({
        error,
        contexto: `migrarSesionAlLeer (${sesion.ID_sesion})`,
        usuario: auth.currentUser?.email ?? 'público',
      });
      return {
        sesion,
        migrada: false,
        metodo: 'sin_permisos',
        mensaje:
          'Esta cita requiere revisión del estudio. Contacta al estudio para reagendar.',
      };
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function migrarCamposLimpiosSesionesFaltantes(
  sesiones: Sesion[],
): Promise<number> {
  const pendientes = sesiones
    .map((s) => {
      if (!s.ID_sesion) return null;
      const ev = evaluarMigracionSesion(s);
      if (!ev.necesita) return null;
      return {
        id: s.ID_sesion,
        patch: ev.patch,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  if (pendientes.length === 0) return 0;

  try {
    for (let i = 0; i < pendientes.length; i += 80) {
      const lote = pendientes.slice(i, i + 80);
      const batch = writeBatch(db);
      for (const item of lote) {
        batch.update(doc(db, SESIONES_COL, item.id), item.patch);
      }
      await batch.commit();
    }
    return pendientes.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SESIONES_COL);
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
    if (sesion.Cliente_ID) {
      await sincronizarProyeccionRecurrentePorClienteId(sesion.Cliente_ID).catch(
        () => {},
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function guardarDocumentosConsulta(params: {
  clienteId: string;
  sesionId: string;
  clientePatch: {
    Nro_cedula: string;
    Género: string;
    Canal_captacion: string;
    Alergias: string;
    Consentimiento: boolean;
    Timestamp_consentimiento: string;
    Notas: string;
    Estilo_deseado: string;
    Color_deseado: string;
    Nivel_detalle_deseado: string;
    Imagen_referencia_url: string;
    Foto_cedula_frontal: string;
    Foto_cedula_trasera: string;
  };
  sesionPatch: {
    Pendiente_consulta: boolean;
    Firma_cliente: string;
    Firma_tutor: string;
    Firma_tatuador: string;
    Notas_sesión: string;
  };
}): Promise<void> {
  const { clienteId, sesionId, clientePatch, sesionPatch } = params;
  const maxFoto = BLUEPRINT_LIMITS.cliente.Foto_cedula_frontal;
  const maxFirma = BLUEPRINT_LIMITS.sesion.Firma_cliente;
  if (clientePatch.Foto_cedula_frontal.length > maxFoto) {
    throw new Error('La foto frontal de la cédula supera el tamaño máximo permitido.');
  }
  if (clientePatch.Foto_cedula_trasera.length > maxFoto) {
    throw new Error('La foto trasera de la cédula supera el tamaño máximo permitido.');
  }
  if (sesionPatch.Firma_cliente.length > maxFirma) {
    throw new Error('La firma del cliente supera el tamaño máximo permitido.');
  }
  if (sesionPatch.Firma_tutor.length > maxFirma) {
    throw new Error('La firma del tutor supera el tamaño máximo permitido.');
  }
  if (sesionPatch.Firma_tatuador.length > maxFirma) {
    throw new Error('La firma del tatuador supera el tamaño máximo permitido.');
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, CLIENTES_COL, clienteId), {
      Nro_cedula: recortar(clientePatch.Nro_cedula, BLUEPRINT_LIMITS.cliente.Nro_cedula),
      Género: recortar(clientePatch.Género, BLUEPRINT_LIMITS.cliente.Género),
      Canal_captacion: recortar(
        clientePatch.Canal_captacion,
        BLUEPRINT_LIMITS.cliente.Canal_captacion,
      ),
      Alergias: recortar(clientePatch.Alergias, BLUEPRINT_LIMITS.cliente.Alergias),
      Consentimiento: Boolean(clientePatch.Consentimiento),
      Timestamp_consentimiento: recortar(
        clientePatch.Timestamp_consentimiento,
        BLUEPRINT_LIMITS.cliente.Timestamp_consentimiento,
      ),
      Notas: recortar(clientePatch.Notas, BLUEPRINT_LIMITS.cliente.Notas),
      Estilo_deseado: recortar(
        clientePatch.Estilo_deseado,
        BLUEPRINT_LIMITS.cliente.Estilo_deseado,
      ),
      Color_deseado: recortar(
        clientePatch.Color_deseado,
        BLUEPRINT_LIMITS.cliente.Color_deseado,
      ),
      Nivel_detalle_deseado: recortar(
        clientePatch.Nivel_detalle_deseado,
        BLUEPRINT_LIMITS.cliente.Nivel_detalle_deseado,
      ),
      Imagen_referencia_url: recortar(
        clientePatch.Imagen_referencia_url,
        BLUEPRINT_LIMITS.cliente.Imagen_referencia_url,
      ),
      Foto_cedula_frontal: clientePatch.Foto_cedula_frontal,
      Foto_cedula_trasera: clientePatch.Foto_cedula_trasera,
    });
    batch.update(doc(db, SESIONES_COL, sesionId), {
      Pendiente_consulta: Boolean(sesionPatch.Pendiente_consulta),
      Firma_cliente: sesionPatch.Firma_cliente,
      Firma_tutor: sesionPatch.Firma_tutor,
      Firma_tatuador: sesionPatch.Firma_tatuador,
      Notas_sesión: recortar(
        sesionPatch.Notas_sesión,
        BLUEPRINT_LIMITS.sesion.Notas_sesión,
      ),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${SESIONES_COL}/${sesionId}`);
  }
}

export async function guardarFirmaTatuadorSesion(
  sesionId: string,
  firmaDataUrl: string,
): Promise<void> {
  if (firmaDataUrl.length > BLUEPRINT_LIMITS.sesion.Firma_tatuador) {
    throw new Error('La firma del tatuador supera el tamaño máximo permitido.');
  }
  try {
    await updateDoc(doc(db, SESIONES_COL, sesionId), {
      Firma_tatuador: firmaDataUrl,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${SESIONES_COL}/${sesionId}`);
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
    esSesionDiagnosticaDerivada?: boolean;
  },
): Promise<Sesion> {
  if (!datos.Cliente_ID) {
    throw new Error('No se puede crear una sesión sin un cliente existente.');
  }

  // Cálculo determinista en el backend
  const calc = await calcularEnBackend({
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
    Piezas: datos.Piezas,
  });

  let id =
    datos.ID_sesion && BLUEPRINT_LIMITS.ID_PATTERN.test(datos.ID_sesion)
      ? datos.ID_sesion
      : (await reservarSecuencia({ sesion: true })).sesionId!;

  if (!datos.ID_sesion) {
    id = await resolverIdSecuenciaLibre(SESIONES_COL, 'sesion', id);
  }

  const codigoCita =
    datos.Codigo_cita && esCodigoCitaValido(datos.Codigo_cita)
      ? normalizarCodigoCita(datos.Codigo_cita)
      : generarCodigoCita();

  const piezasCalculadas =
    calc.piezas && calc.piezas.length > 1 ? calc.piezas : undefined;
  const zonaFinal =
    piezasCalculadas && piezasCalculadas.length > 1
      ? resumirZonasPiezas(piezasCalculadas, datos.Zona)
      : datos.Zona;

  const artistaPorDefecto =
    !esStudioOwnerActual() &&
    auth.currentUser?.emailVerified &&
    !datos.Artista_ID
      ? auth.currentUser.uid
      : datos.Artista_ID;

  const sesion = construirSesionConDiagnostico(
    {
      ...datos,
      ...(artistaPorDefecto !== undefined ? { Artista_ID: artistaPorDefecto } : {}),
      ID_sesion: id,
      Codigo_cita: codigoCita,
      Zona: zonaFinal,
      Piezas: piezasCalculadas,
      Historial_estados: [
        crearEntradaHistorialEstado(
          datos.Estado || 'Pendiente',
          obtenerUsuarioHistorialCreacion(false),
        ),
      ],
    },
    calc.diagnostico,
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
    if (
      !opciones?.esSesionDiagnosticaDerivada &&
      sesionTieneRitualCompletado(sesion)
    ) {
      await incrementarVecesRitualSeguro(sesion.Cliente_ID);
    }
    if (esStudioOwnerActual() && sesion.Artista_ID) {
      await autorizarArtistaEnCliente(sesion.Cliente_ID, sesion.Artista_ID);
    }
    await sincronizarProyeccionRecurrentePorClienteId(sesion.Cliente_ID).catch(
      () => {},
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  if (sesion.Estado === 'Confirmada') {
    const notif = await notificarSesionConfirmada(sesion, opciones?.nombreCliente);
    await enviarOProgramarRecordatorio48h(sesion, {
      nombreCliente: opciones?.nombreCliente,
      enviarAhora: false,
      soloSiNoEnviado: true,
    }).catch(() => null);
    opciones?.onNotificacion?.(notif);
  }

  return sesion;
}

export async function actualizarSesion(
  sesion: Sesion,
  opciones?: {
    estadoAnterior?: string;
    fechaAnterior?: string;
    motivoCambio?: string;
    nombreCliente?: string;
    onNotificacion?: (res: ResultadoNotificacionCorreo) => void;
  },
): Promise<Sesion> {
  // Recalcular siempre de forma determinista en el backend al guardar
  const calc = await calcularEnBackend({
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
    Piezas: sesion.Piezas,
  });

  const path = `${SESIONES_COL}/${sesion.ID_sesion}`;
  try {
    const sesionRef = doc(db, SESIONES_COL, sesion.ID_sesion);
    const sesionActualSnap = await getDoc(sesionRef).catch(() => null);
    const sesionActualRaw = sesionActualSnap?.exists()
      ? (sesionActualSnap.data() as Record<string, unknown>)
      : null;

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

    const piezasCalculadas =
      calc.piezas && calc.piezas.length > 1 ? calc.piezas : undefined;
    const zonaFinal =
      piezasCalculadas && piezasCalculadas.length > 1
        ? resumirZonasPiezas(piezasCalculadas, sesion.Zona)
        : sesion.Zona;

    const tieneDatosLimpiosPagoOPres = Boolean(
      sesion.Tipo_monto?.trim() ||
        sesion.Notas_pago?.trim() ||
        sesion.Presupuesto_cliente?.trim() ||
        sesion.Analisis_presupuesto?.trim(),
    );
    const notasDepuradas = tieneDatosLimpiosPagoOPres
      ? limpiarMarcaMigracionPendiente(sesion.Notas_sesión ?? '')
      : sesion.Notas_sesión;

    const usuarioAutenticadoEmail =
      auth.currentUser?.emailVerified && auth.currentUser?.email
        ? recortar(
            auth.currentUser.email,
            BLUEPRINT_LIMITS.historialEstado.usuario,
          )
        : '';
    const historialExistenteRaw =
      sesionActualRaw && Array.isArray(sesionActualRaw.Historial_estados)
        ? (sesionActualRaw.Historial_estados as HistorialEstadoItem[])
        : null;
    const historialBase =
      historialExistenteRaw !== null
        ? historialExistenteRaw
        : sanitizarHistorialEstados(sesion.Historial_estados);
    const estadoAnteriorReal =
      sesionActualRaw && typeof sesionActualRaw.Estado === 'string'
        ? sesionActualRaw.Estado.trim()
        : (opciones?.estadoAnterior ?? '').trim();
    const estadoNuevoNorm = (sesion.Estado || 'Pendiente').trim();
    const debeRegistrarCambioEstado = Boolean(
      opciones?.estadoAnterior !== undefined &&
        estadoAnteriorReal !== estadoNuevoNorm &&
        usuarioAutenticadoEmail,
    );
    const historialActualizado = debeRegistrarCambioEstado
      ? [
          ...historialBase,
          crearEntradaHistorialEstado(estadoNuevoNorm, usuarioAutenticadoEmail),
        ].slice(-BLUEPRINT_LIMITS.historialEstado.maxItems)
      : sanitizarHistorialEstados(historialBase);

    const limpia = construirSesionConDiagnostico(
      {
        ...sesion,
        Notas_sesión: notasDepuradas,
        Codigo_cita: codigoFinal,
        Zona: zonaFinal,
        Piezas: piezasCalculadas,
        Historial_estados: historialActualizado,
      },
      calc.diagnostico,
    );

    const historialPayload = debeRegistrarCambioEstado
      ? historialActualizado
      : undefined;

    const batch = writeBatch(db);
    batch.update(sesionRef, {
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
      Tipo_monto: limpia.Tipo_monto ?? '',
      Notas_pago: limpia.Notas_pago ?? '',
      Presupuesto_cliente: limpia.Presupuesto_cliente ?? '',
      Analisis_presupuesto: limpia.Analisis_presupuesto ?? '',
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
      Piezas:
        limpia.Piezas && limpia.Piezas.length > 0
          ? limpia.Piezas
          : deleteField(),
      ...(historialPayload && historialPayload.length > 0
        ? { Historial_estados: historialPayload }
        : {}),
      ...(limpia.Notas_internas !== undefined
        ? { Notas_internas: limpia.Notas_internas }
        : {}),
      ...(() => {
        const op = sanitizarCamposOperativosSesion(limpia);
        const raw = op as Record<string, unknown>;
        if (!esStudioOwnerActual()) {
          delete op.Artista_ID;
        } else if (sesionActualRaw && sesionActualRaw.Artista_ID === null && op.Artista_ID === undefined) {
          op.Artista_ID = '';
        }
        // Evitar sobrescribir el ID del evento de Google Calendar con estado previo del formulario,
        // pero corregir si el documento legado contiene null (no válido según reglas).
        if (sesionActualRaw && sesionActualRaw.Google_calendar_event_id === null) {
          op.Google_calendar_event_id = '';
        } else {
          delete op.Google_calendar_event_id;
        }
        // Sanear cualquier campo opcional legado guardado como null en Firestore
        if (sesionActualRaw) {
          const camposStringOpcionales = [
            'Hora_sesión',
            'Sena_monto',
            'Sena_fecha',
            'Sena_metodo',
            'Saldo_pendiente',
            'Moneda',
            'Tasa_bcv',
            'Fecha_abono',
            'Metodo_pago',
            'Boceto_estado',
            'Boceto_fecha_aprobacion',
            'Boceto_notas',
            'Fecha_retoque',
            'Curacion_notas',
            'Recordatorio_48h_estado',
            'Recordatorio_48h_para',
            'Recordatorio_48h_enviado_at',
            'Invitacion_codigo',
            'Firma_cliente',
            'Firma_tutor',
            'Firma_tatuador',
            'Notas_internas',
            'Hora_inicio_real',
            'Hora_cierre_real',
            'Resultado_diseno',
            'Nota_cliente_cierre',
          ];
          for (const campo of camposStringOpcionales) {
            if (sesionActualRaw[campo] === null && raw[campo] === undefined) {
              raw[campo] = '';
            }
          }
          if (sesionActualRaw.Material_usado === null && raw.Material_usado === undefined) {
            raw.Material_usado = [];
          }
          if (sesionActualRaw.Material_planeado === null && raw.Material_planeado === undefined) {
            raw.Material_planeado = [];
          }
          if (sesionActualRaw.Merma_resumen === null && raw.Merma_resumen === undefined) {
            raw.Merma_resumen = [];
          }
          if (sesionActualRaw.Pendiente_consulta === null && raw.Pendiente_consulta === undefined) {
            raw.Pendiente_consulta = false;
          }
        }
        // Recalcular merma automáticamente si se envió material planeado o usado
        if (op.Material_planeado !== undefined || op.Material_usado !== undefined) {
          const planeadoBase =
            op.Material_planeado !== undefined
              ? op.Material_planeado
              : Array.isArray(sesionActualRaw?.Material_planeado)
                ? (sesionActualRaw.Material_planeado as MaterialUsadoItem[])
                : [];
          const usadoBase =
            op.Material_usado !== undefined
              ? op.Material_usado
              : Array.isArray(sesionActualRaw?.Material_usado)
                ? (sesionActualRaw.Material_usado as MaterialUsadoItem[])
                : [];
          op.Merma_resumen = calcularMermaMaterial(planeadoBase, usadoBase).items;
        }
        return op;
      })(),
    });
    batch.set(doc(db, SESION_CODIGOS_COL, limpia.ID_sesion), {
      Sesion_ID: limpia.ID_sesion,
      Codigo_cita: codigoFinal,
    });
    batch.set(
      doc(db, CITAS_PUBLICAS_COL, construirCitaLookupKey(limpia.ID_sesion, codigoFinal)),
      construirCitaPublicaDoc(limpia, codigoFinal),
    );

    const usuarioLogEmail =
      auth.currentUser?.emailVerified && auth.currentUser?.email
        ? recortar(auth.currentUser.email, BLUEPRINT_LIMITS.log.Usuario)
        : '';
    if (usuarioLogEmail) {
      const cambiosLog: Array<{
        campo: string;
        anterior: string;
        nuevo: string;
      }> = [];
      if (opciones?.fechaAnterior !== undefined) {
        const fa = (opciones.fechaAnterior ?? '').trim();
        const fn = limpia.Fecha_sesión.trim();
        if (fa !== fn) {
          cambiosLog.push({
            campo: 'Fecha_sesión',
            anterior: fa || 'Sin fecha',
            nuevo: fn || 'Sin fecha',
          });
        }
      }
      if (opciones?.estadoAnterior !== undefined) {
        const ea = (opciones.estadoAnterior ?? '').trim();
        const en = limpia.Estado.trim();
        if (ea !== en) {
          cambiosLog.push({
            campo: 'Estado',
            anterior: ea || 'Sin estado',
            nuevo: en || 'Sin estado',
          });
        }
      }
      const motivoLimpio = recortar(
        opciones?.motivoCambio,
        BLUEPRINT_LIMITS.log.Motivo,
      );
      cambiosLog.forEach((cambio, idx) => {
        const logId = generarSesionLogId(idx);
        batch.set(doc(db, LOGS_COL, logId), {
          Sesion_ID: limpia.ID_sesion,
          Campo: recortar(cambio.campo, BLUEPRINT_LIMITS.log.Campo),
          Valor_anterior: recortar(
            cambio.anterior,
            BLUEPRINT_LIMITS.log.Valor_anterior,
          ),
          Valor_nuevo: recortar(cambio.nuevo, BLUEPRINT_LIMITS.log.Valor_nuevo),
          Usuario: usuarioLogEmail,
          Timestamp: serverTimestamp(),
          ...(motivoLimpio ? { Motivo: motivoLimpio } : {}),
        });
      });
    }

    await batch.commit();
    if (esStudioOwnerActual() && limpia.Artista_ID) {
      await autorizarArtistaEnCliente(limpia.Cliente_ID, limpia.Artista_ID);
    }
    await sincronizarProyeccionRecurrentePorClienteId(limpia.Cliente_ID).catch(
      () => {},
    );

    if (opciones?.estadoAnterior !== 'Confirmada' && limpia.Estado === 'Confirmada') {
      const notif = await notificarSesionConfirmada(limpia, opciones?.nombreCliente);
      const resRec = await enviarOProgramarRecordatorio48h(limpia, {
        nombreCliente: opciones?.nombreCliente,
        enviarAhora: false,
        soloSiNoEnviado: true,
      }).catch(() => null);
      if (resRec?.estadoActualizado) {
        limpia.Recordatorio_48h_estado = resRec.estadoActualizado;
        if (resRec.paraIso !== undefined) {
          limpia.Recordatorio_48h_para = resRec.paraIso;
        }
        if (resRec.enviadoAt !== undefined) {
          limpia.Recordatorio_48h_enviado_at = resRec.enviadoAt;
        }
      }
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
  try {
    const response = await fetch('/api/sesiones/calcular-publico', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      const errBody = (await response.json().catch(() => ({}))) as { error?: string };
      void registrarErrorSilencioso({
        error: new Error(errBody.error || `HTTP ${response.status}`),
        contexto: `calcularDiagnosticoPublico (HTTP ${response.status})`,
        usuario: auth.currentUser?.email ?? 'público',
      });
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
  } catch (err) {
    void registrarErrorSilencioso({
      error: err,
      contexto: 'calcularDiagnosticoPublico',
      usuario: auth.currentUser?.email ?? 'público',
    });
    throw err;
  }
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
  origenesRitual?: OrigenesRitual;
  calidadResultado?: MarcaCalidadRitual | '';
  observacionesCliente?: string;
  piezas?: PiezaSesion[];
  pendienteConsulta?: boolean;
  invitacionCodigo?: string;
  artistaId?: string;
  yaTatuado?: string;
  cantidadTatuajes?: string;
  modificaciones?: string;
  estiloInteres?: string;
  estiloInteresOtro?: string;
  tamanoIdeal?: string;
  honeypot?: string;
  formLoadedAt?: number;
  donationPassToken?: string;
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
    !esStudioOwnerActual() &&
    (verificacionesRecientes.length >= MAX_VERIFICACIONES_POR_MINUTO ||
      enviosRecientes.length >= MAX_ENVIOS_POR_HORA)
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
  if (
    contieneHtmlOPeligro(form.nombre ?? '') ||
    contieneHtmlOPeligro(form.ideaFrase ?? '') ||
    contieneHtmlOPeligro(form.observacionesCliente ?? '') ||
    contieneHtmlOPeligro(form.alergias ?? '')
  ) {
    throw new Error('Los campos del formulario no pueden contener código HTML ni scripts.');
  }
  if (!esCorreoValido(correoNormalizado)) {
    throw new Error('Ingresa un correo electrónico válido.');
  }
  if (!esTelefonoValidoOpcional(form.telefono ?? '')) {
    throw new Error('Ingresa un número de teléfono válido.');
  }
  if (!esStudioOwnerActual()) {
    await verificarEnvioPublicoServidor({
      action: 'agendar_sesion',
      correo: correoNormalizado,
      honeypot: form.honeypot,
      formLoadedAt: form.formLoadedAt,
      donationPassToken: form.donationPassToken,
    });
  }
  const limitePublico = await evaluarLimitePublicoPorCorreo(correoNormalizado);
  const tsConsentimientoRaw = (form.timestampConsentimiento ?? '').trim();
  const ahora =
    tsConsentimientoRaw.length >= 10
      ? tsConsentimientoRaw
      : new Date().toISOString();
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
  const esAgendadoMinimo = Boolean(form.pendienteConsulta);
  const valorMedicamentos =
    form.medicamentos === 'Sí' && (form.medicamentosDetalle ?? '').trim()
      ? `Sí (${(form.medicamentosDetalle ?? '').trim()})`
      : form.medicamentos;
  const bioseguridadAmpliada = esAgendadoMinimo
    ? ''
    : `Enfermedad sanguínea: ${form.enfermedadSanguinea} | Medicamentos: ${valorMedicamentos} | Embarazo/lactancia: ${form.embarazoLactancia} | Diabetes: ${form.diabetes} | Epilepsia: ${form.epilepsia}`;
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
  const presupuestoClienteLimpio = (form.rangoPresupuesto ?? '').trim();
  const analisisPresupuesto =
    tieneBloquesPreseleccionados && presupuestoClienteLimpio && form.diagnostico
      ? analizarPresupuestoCliente(presupuestoClienteLimpio, form.diagnostico)
      : null;
  const textoPresupuestoCliente = presupuestoClienteLimpio
    ? `Presupuesto del cliente: ${presupuestoClienteLimpio}`
    : '';
  const textoAnalisisPresupuestoSesion = analisisPresupuesto
    ? formatearLineaAnalisisPresupuesto(analisisPresupuesto)
    : textoPresupuestoCliente;
  const partesNotas = esAgendadoMinimo
    ? [
        'Pendiente de completar en consulta (bioseguridad ampliada, consentimiento legal, cédula, fotos y firmas).',
        estadoMenorTexto,
      ]
    : [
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

  const contactoRitualEnCita = tieneBloquesPreseleccionados
    ? [
        form.nombre.trim() ? `Nombre del cliente: ${form.nombre.trim()}` : '',
        form.telefono.trim() ? `WhatsApp: ${form.telefono.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' | ')
    : '';

  const observacionesClienteLimpias = (form.observacionesCliente ?? '').trim();
  const notasSesionBase = [
    esMenor
      ? 'Cita con menor: requiere verificación presencial del representante, cédulas y firma del tutor.'
      : '',
    esAgendadoMinimo
      ? 'Pendiente de completar en consulta: bioseguridad ampliada, consentimiento legal, cédula, fotos y firmas.'
      : '',
    contactoRitualEnCita,
    form.ideaFrase.trim(),
    observacionesClienteLimpias
      ? `Observaciones del cliente: ${observacionesClienteLimpias}`
      : '',
    !esAgendadoMinimo && (form.estiloDeseado || form.colorDeseado || form.nivelDetalleDeseado)
      ? `Preferencias: ${form.estiloDeseado} · ${form.colorDeseado} · ${form.nivelDetalleDeseado}`
      : '',
    enlaceReferencia ? `Referencia: ${enlaceReferencia}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const piezasForm = Array.isArray(form.piezas) ? form.piezas.slice(0, 8) : [];
  const calculoPiezasPublico =
    piezasForm.length > 1
      ? calcularDiagnosticoPiezas(
          piezasForm.map((p) => ({
            Bloque_I: p.Bloque_I,
            Bloque_II: p.Bloque_II,
            Bloque_III: p.Bloque_III,
            Bloque_IV: p.Bloque_IV,
            Zona: p.Zona,
            Tamaño: p.Tamaño,
          })),
        )
      : null;

  const diagnosticoBase: DiagnosticoCalculado = tieneBloquesPreseleccionados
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

  const diagnosticoInicial: DiagnosticoCalculado =
    calculoPiezasPublico && calculoPiezasPublico.sesionesRecomendadasTotales
      ? {
          ...diagnosticoBase,
          Sesiones_recomendadas:
            calculoPiezasPublico.sesionesRecomendadasTotales,
        }
      : diagnosticoBase;

  const piezasPublicasLimpias =
    calculoPiezasPublico && calculoPiezasPublico.piezas.length > 1
      ? calculoPiezasPublico.piezas
      : undefined;
  const zonaPublicaFinal =
    piezasPublicasLimpias && piezasPublicasLimpias.length > 1
      ? resumirZonasPiezas(piezasPublicasLimpias, form.zonaCuerpo.trim())
      : form.zonaCuerpo.trim();
  const tamanoPublicoFinal =
    piezasPublicasLimpias && piezasPublicasLimpias.length > 1
      ? (piezasPublicasLimpias[0]?.Tamaño ?? '').trim()
      : '';

  const bloqueIVal = tieneBloquesPreseleccionados ? (form.bloqueI ?? '') : '';
  const bloqueIIVal = tieneBloquesPreseleccionados ? (form.bloqueII ?? '') : '';
  const bloqueIIIVal = tieneBloquesPreseleccionados ? (form.bloqueIII ?? '') : '';
  const bloqueIVVal = tieneBloquesPreseleccionados ? (form.bloqueIV ?? '') : '';
  const matizIIIVal = tieneBloquesPreseleccionados ? (form.matizIII ?? '') : '';

  const origenesPublicos: OrigenesRitual | undefined = tieneBloquesPreseleccionados
    ? form.origenesRitual && tieneOrigenesRegistrados(form.origenesRitual)
      ? form.origenesRitual
      : {
          Bloque_I: bloqueIVal ? 'Original' : '',
          Bloque_II: bloqueIIVal ? 'Original' : '',
          Bloque_III: bloqueIIIVal ? 'Original' : '',
          Bloque_IV: bloqueIVVal ? 'Original' : '',
          Intento_1: (form.intento1 ?? '').trim() ? 'Original' : '',
          Intento_2: (form.intento2 ?? '').trim() ? 'Original' : '',
          Categoria: (form.categoriaVerbalizacion ?? '').trim()
            ? 'Categoría'
            : '',
        }
    : undefined;

  const calidadPublica: MarcaCalidadRitual | '' = tieneBloquesPreseleccionados
    ? form.calidadResultado ||
      calcularCalidadResultadoRitual({
        origenes: origenesPublicos,
        intento1: form.intento1 ?? '',
        intento2: form.intento2 ?? '',
        categoria: form.categoriaVerbalizacion ?? '',
      })
    : '';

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
        Origenes: origenesPublicos,
        Calidad_resultado: calidadPublica,
      }
    : VERBALIZACION_VACIA;

  const notasSesionBaseConVerbalizacion = actualizarVerbalizacionEnNotas(
    notasSesionBase,
    verbalizacionPublica,
  );

  const invitacionCodigoLimpio =
    form.invitacionCodigo && esCodigoInvitacionValido(form.invitacionCodigo)
      ? form.invitacionCodigo.trim()
      : '';
  const artistaIdInvitacion =
    invitacionCodigoLimpio &&
    form.artistaId &&
    BLUEPRINT_LIMITS.ID_PATTERN.test(form.artistaId.trim())
      ? form.artistaId.trim()
      : '';
  const filtroPublico = sanitizarFiltroDemografico({
    yaTatuado: form.yaTatuado ?? '',
    cantidadTatuajes: form.cantidadTatuajes ?? '',
    modificaciones: form.modificaciones ?? '',
    estiloInteres: form.estiloInteres ?? '',
    estiloInteresOtro: form.estiloInteresOtro ?? '',
    tamanoIdeal: form.tamanoIdeal ?? '',
  });
  const tieneAlgunFiltro = Boolean(
    filtroPublico.Ya_tatuado ||
      filtroPublico.Cantidad_tatuajes ||
      filtroPublico.Modificaciones ||
      filtroPublico.Estilo_interes ||
      filtroPublico.Estilo_interes_otro ||
      filtroPublico.Tamano_ideal,
  );

  if (clienteExistenteId) {
    let { sesionId } = await reservarSecuencia({
      cliente: false,
      sesion: true,
    });
    if (auth.currentUser) {
      for (let i = 0; i < 5; i += 1) {
        const existingSes = await getDoc(doc(db, SESIONES_COL, sesionId!)).catch(() => null);
        if (!existingSes || !existingSes.exists()) break;
        sesionId = (await reservarSecuencia({ cliente: false, sesion: true })).sesionId!;
      }
    }

    const constanciaDatosRecurrente = (
      esAgendadoMinimo
        ? [
            form.telefono.trim()
              ? `Solicitud mínima online · Teléfono: ${form.telefono.trim()}`
              : 'Solicitud mínima online',
            estadoMenorTexto,
          ]
        : [
            `⚠️ Datos declarados en esta solicitud: Teléfono: ${form.telefono.trim()} | Alergias: ${form.alergias.trim()}`,
            bioseguridadAmpliada,
            estadoMenorTexto,
            textoTutor,
            textoFotosTutor,
            textoReferido,
          ]
    )
      .filter(Boolean)
      .join('\n');
    const notasSesionRecurrente = actualizarVerbalizacionEnNotas(
      [constanciaDatosRecurrente, notasSesionBase].filter(Boolean).join('\n'),
      verbalizacionPublica,
    );

    const ejecutarBatchRecurrente = async (idSesionFinal: string) => {
      const codigoCita = generarCodigoCita();
      const sesionPendiente: Sesion = construirSesionConDiagnostico(
        {
          ID_sesion: idSesionFinal,
          Cliente_ID: clienteExistenteId!,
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
          Tamaño: tamanoPublicoFinal,
          Zona: zonaPublicaFinal,
          Sesiones_estimadas: '',
          Nivel_detalle: '',
          Cover_up: '',
          Monto_acordado: '',
          Tipo_monto: '',
          Notas_pago: '',
          Presupuesto_cliente: presupuestoClienteLimpio,
          Analisis_presupuesto: textoAnalisisPresupuestoSesion,
          Estado: 'Pendiente',
          ...(esAgendadoMinimo ? { Pendiente_consulta: true } : {}),
          ...(invitacionCodigoLimpio
            ? { Invitacion_codigo: invitacionCodigoLimpio }
            : {}),
          ...(artistaIdInvitacion ? { Artista_ID: artistaIdInvitacion } : {}),
          Matiz_III: matizIIIVal,
          Codigo_cita: codigoCita,
          Piezas: piezasPublicasLimpias,
          Historial_estados: [
            crearEntradaHistorialEstado(
              'Pendiente',
              obtenerUsuarioHistorialCreacion(true),
            ),
          ],
        },
        diagnosticoInicial,
      );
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
      if (limitePublico) {
        batch.set(doc(db, LIMITES_PUBLICOS_COL, limitePublico.correoHash), {
          Ultimo_envio_at: serverTimestamp(),
          Envios_ventana: limitePublico.nuevoContador,
          Ultima_sesion_id: sesionPendiente.ID_sesion,
        });
      }
      await batch.commit();
      if (tieneBloquesPreseleccionados && esStudioOwnerActual()) {
        await incrementarVecesRitualSeguro(clienteExistenteId!);
      }
      return { codigoCita, sesionId: sesionPendiente.ID_sesion };
    };

    const path = `${SESIONES_COL}/${sesionId!}`;
    try {
      let resultado: { codigoCita: string; sesionId: string };
      try {
        resultado = await ejecutarBatchRecurrente(sesionId!);
      } catch (firstErr) {
        if (esErrorPermisosFirestore(firstErr)) {
          const sesionColision = auth.currentUser
            ? (await detectarColisionDocExistente(SESIONES_COL, sesionId!)) ||
              (await detectarColisionDocExistente(SESION_CODIGOS_COL, sesionId!))
            : true;
          if (sesionColision) {
            resultado = await ejecutarBatchRecurrente(`${sesionId!}-${generarCodigoCita()}`);
          } else {
            throw firstErr;
          }
        } else {
          throw firstErr;
        }
      }
      guardarTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, [
        ...leerTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, VENTANA_ENVIO_MS),
        Date.now(),
      ]);
      return {
        nombre: form.nombre.trim(),
        clienteExistente: true,
        codigoCita: resultado.codigoCita,
        sesionId: resultado.sesionId,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  let { clienteId, sesionId } = await reservarSecuencia({
    cliente: true,
    sesion: true,
  });
  if (auth.currentUser) {
    clienteId = await resolverIdSecuenciaLibre(CLIENTES_COL, 'cliente', clienteId!);
    sesionId = await resolverIdSecuenciaLibre(SESIONES_COL, 'sesion', sesionId!);
  }

  const ejecutarBatchNuevo = async (idClienteFinal: string, idSesionFinal: string) => {
    const cliente = sanitizarCliente({
      ID_cliente: idClienteFinal,
      Nombre: form.nombre.trim(),
      Correo: correoNormalizado,
      Teléfono: form.telefono.trim(),
      Nro_cedula: form.cedula.trim(),
      Edad: Number(form.edad) || null,
      Género: form.genero,
      Canal_captacion: form.canalCaptacion,
      Alergias: form.alergias.trim(),
      Consentimiento: esAgendadoMinimo ? false : Boolean(form.consentimiento),
      Timestamp_consentimiento: esAgendadoMinimo
        ? ''
        : form.consentimiento
          ? ahora
          : '',
      Tipo_cliente: 'Nuevo',
      Notas: notasCliente,
      Estilo_deseado: form.estiloDeseado,
      Color_deseado: form.colorDeseado,
      Nivel_detalle_deseado: form.nivelDetalleDeseado,
      Imagen_referencia_url: enlaceReferencia,
      Fecha_registro: ahora,
      Veces_ritual: tieneBloquesPreseleccionados ? 1 : 0,
      ...(tieneAlgunFiltro ? filtroPublico : {}),
      ...(invitacionCodigoLimpio
        ? { Invitacion_codigo: invitacionCodigoLimpio }
        : {}),
      ...(artistaIdInvitacion
        ? { Artistas_autorizados: [artistaIdInvitacion] }
        : {}),
    });

    const codigoCita = generarCodigoCita();
    const sesionPendiente: Sesion = construirSesionConDiagnostico(
      {
        ID_sesion: idSesionFinal,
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
        Tamaño: tamanoPublicoFinal,
        Zona: zonaPublicaFinal,
        Sesiones_estimadas: '',
        Nivel_detalle: '',
        Cover_up: '',
        Monto_acordado: '',
        Tipo_monto: '',
        Notas_pago: '',
        Presupuesto_cliente: presupuestoClienteLimpio,
        Analisis_presupuesto: textoAnalisisPresupuestoSesion,
        Estado: 'Pendiente',
        ...(esAgendadoMinimo ? { Pendiente_consulta: true } : {}),
        ...(invitacionCodigoLimpio
          ? { Invitacion_codigo: invitacionCodigoLimpio }
          : {}),
        ...(artistaIdInvitacion ? { Artista_ID: artistaIdInvitacion } : {}),
        Matiz_III: matizIIIVal,
        Codigo_cita: codigoCita,
        Piezas: piezasPublicasLimpias,
        Historial_estados: [
          crearEntradaHistorialEstado(
            'Pendiente',
            obtenerUsuarioHistorialCreacion(true),
          ),
        ],
      },
      diagnosticoInicial,
    );

    const lookupHashNuevo = await calcularHashClienteRecurrente(
      cliente.Correo,
      cliente.Nro_cedula,
      cliente.Teléfono,
    );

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
    if (lookupHashNuevo) {
      batch.set(
        doc(db, CLIENTES_RECURRENTES_PUBLICOS_COL, lookupHashNuevo),
        construirClienteRecurrentePublicoDoc(cliente, [sesionPendiente]),
      );
    }
    if (limitePublico) {
      batch.set(doc(db, LIMITES_PUBLICOS_COL, limitePublico.correoHash), {
        Ultimo_envio_at: serverTimestamp(),
        Envios_ventana: limitePublico.nuevoContador,
        Ultima_sesion_id: sesionPendiente.ID_sesion,
      });
    }
    await batch.commit();
    return {
      nombre: cliente.Nombre,
      codigoCita,
      sesionId: sesionPendiente.ID_sesion,
    };
  };

  try {
    let resultado: { nombre: string; codigoCita: string; sesionId: string };
    try {
      resultado = await ejecutarBatchNuevo(clienteId!, sesionId!);
    } catch (firstErr) {
      if (esErrorPermisosFirestore(firstErr)) {
        const idxConcurrente = await getDoc(doc(db, CORREOS_COL, correoNormalizado)).catch(() => null);
        if (idxConcurrente?.exists()) {
          throw new Error(
            'Ya existe un registro con este correo. Intenta enviar nuevamente para asociar tu nueva sesión.',
          );
        }
        const hayColisionId = auth.currentUser
          ? (await detectarColisionDocExistente(CLIENTES_COL, clienteId!)) ||
            (await detectarColisionDocExistente(SESIONES_COL, sesionId!)) ||
            (await detectarColisionDocExistente(SESION_CODIGOS_COL, sesionId!))
          : true;
        if (hayColisionId) {
          const sufijo = generarCodigoCita();
          resultado = await ejecutarBatchNuevo(`${clienteId!}-${sufijo}`, `${sesionId!}-${sufijo}`);
        } else {
          throw firstErr;
        }
      } else {
        throw firstErr;
      }
    }
    guardarTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, [
      ...leerTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, VENTANA_ENVIO_MS),
      Date.now(),
    ]);
    return {
      nombre: resultado.nombre,
      clienteExistente: false,
      codigoCita: resultado.codigoCita,
      sesionId: resultado.sesionId,
    };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('Ya existe un registro con este correo')
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `${CLIENTES_COL}/${clienteId!}`);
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

    // MIG.1: Si el tatuador está autenticado al leer desde "Mi cita", migrar la sesión antigua en el momento
    if (esStudioOwnerActual()) {
      const sesionSnap = await getDoc(doc(db, SESIONES_COL, sesionId)).catch(
        () => null,
      );
      if (sesionSnap?.exists()) {
        await migrarSesionAlLeer(sesionSnap.data() as Sesion).catch(() => null);
      }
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
      'No encontramos una cita con esos datos. Verifica tu ID de sesión y tu código de cita.',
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
      'No encontramos una cita con esos datos. Verifica tu ID de sesión y tu código de cita.',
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

  // MIG.1: Si el tatuador está autenticado, asegurar migración de campos limpios antes de escribir
  if (esStudioOwnerActual()) {
    const sesionSnap = await getDoc(doc(db, SESIONES_COL, sesionId)).catch(
      () => null,
    );
    if (sesionSnap?.exists()) {
      await migrarSesionAlLeer(sesionSnap.data() as Sesion).catch(() => null);
    }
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
    if (esErrorPermisosFirestore(error)) {
      void registrarErrorSilencioso({
        error,
        contexto: `reagendarCitaPublica (${sesionId}): posible sesión sin migrar o permisos insuficientes`,
        usuario: auth.currentUser?.email ?? 'público',
      });
      throw new Error(
        'Esta cita requiere revisión del estudio. Contacta al estudio para reagendar.',
      );
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function normalizarBloqueoDoc(id: string, raw: Record<string, unknown>): BloqueoAgenda {
  let creadoEn = '';
  const ts = raw.Creado_en;
  if (ts instanceof Timestamp) {
    creadoEn = ts.toDate().toISOString();
  } else if (typeof ts === 'string') {
    creadoEn = ts;
  }
  const tipoRaw = String(raw.Tipo ?? 'Otro');
  const tipo: TipoBloqueoAgenda = (TIPOS_BLOQUEO_AGENDA as readonly string[]).includes(
    tipoRaw,
  )
    ? (tipoRaw as TipoBloqueoAgenda)
    : 'Otro';
  return {
    ID_bloqueo: String(raw.ID_bloqueo ?? id),
    Fecha: String(raw.Fecha ?? ''),
    Hora_inicio: String(raw.Hora_inicio ?? ''),
    Hora_fin: String(raw.Hora_fin ?? ''),
    Tipo: tipo,
    Motivo: String(raw.Motivo ?? ''),
    Notas: typeof raw.Notas === 'string' ? raw.Notas : '',
    Artista_ID: String(raw.Artista_ID ?? ''),
    Creado_por: String(raw.Creado_por ?? ''),
    Creado_en: creadoEn,
  };
}

export function subscribeBloqueos(
  onData: (bloqueos: BloqueoAgenda[]) => void,
  onError?: (error: Error) => void,
  artistaUidFiltro?: string | null,
): () => void {
  const uid = (artistaUidFiltro ?? '').trim();
  const q = uid
    ? query(collection(db, BLOQUEOS_COL), where('Artista_ID', '==', uid), limit(300))
    : query(collection(db, BLOQUEOS_COL), limit(300));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => normalizarBloqueoDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => {
          if (a.Fecha !== b.Fecha) return a.Fecha.localeCompare(b.Fecha);
          return a.Hora_inicio.localeCompare(b.Hora_inicio);
        });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, BLOQUEOS_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function crearBloqueoAgenda(datos: {
  Fecha: string;
  Hora_inicio: string;
  Hora_fin: string;
  Tipo: TipoBloqueoAgenda;
  Motivo: string;
  Notas?: string;
  Artista_ID?: string;
}): Promise<BloqueoAgenda> {
  assertPanelStaffAuth();
  const user = auth.currentUser!;
  const fecha = datos.Fecha.trim();
  const horaInicio = sanitizarHoraHm(datos.Hora_inicio);
  const horaFin = sanitizarHoraHm(datos.Hora_fin);
  const motivo = recortar(datos.Motivo, BLUEPRINT_LIMITS.bloqueo.Motivo);
  const notas = recortar(datos.Notas, BLUEPRINT_LIMITS.bloqueo.Notas);
  const tipo: TipoBloqueoAgenda = (TIPOS_BLOQUEO_AGENDA as readonly string[]).includes(
    datos.Tipo,
  )
    ? datos.Tipo
    : 'Otro';

  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    throw new Error('Selecciona una fecha válida (YYYY-MM-DD).');
  }
  if (!horaInicio || !horaFin || horaFin <= horaInicio) {
    throw new Error('La hora de fin debe ser posterior a la hora de inicio.');
  }
  if (!motivo) {
    throw new Error('Indica el motivo del bloqueo.');
  }

  const id = `BLK-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const artistaIdRaw = recortar(datos.Artista_ID, BLUEPRINT_LIMITS.bloqueo.Artista_ID);
  const artistaId = esStudioOwnerActual()
    ? artistaIdRaw && BLUEPRINT_LIMITS.ID_PATTERN.test(artistaIdRaw)
      ? artistaIdRaw
      : ''
    : user.uid;

  const path = `${BLOQUEOS_COL}/${id}`;
  try {
    await setDoc(doc(db, BLOQUEOS_COL, id), {
      ID_bloqueo: id,
      Fecha: fecha,
      Hora_inicio: horaInicio,
      Hora_fin: horaFin,
      Tipo: tipo,
      Motivo: motivo,
      ...(notas ? { Notas: notas } : {}),
      Artista_ID: artistaId,
      Creado_por: user.uid,
      Creado_en: serverTimestamp(),
    });
    return {
      ID_bloqueo: id,
      Fecha: fecha,
      Hora_inicio: horaInicio,
      Hora_fin: horaFin,
      Tipo: tipo,
      Motivo: motivo,
      Notas: notas,
      Artista_ID: artistaId,
      Creado_por: user.uid,
      Creado_en: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function eliminarBloqueoAgenda(bloqueoId: string): Promise<void> {
  assertPanelStaffAuth();
  const id = recortar(bloqueoId, BLUEPRINT_LIMITS.bloqueo.ID_bloqueo);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id)) return;
  const path = `${BLOQUEOS_COL}/${id}`;
  try {
    await deleteDoc(doc(db, BLOQUEOS_COL, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function actualizarHorarioDuracionSesion(
  sesionId: string,
  cambios: { Hora_sesión?: string; Duracion_estimada?: number | null },
): Promise<void> {
  assertPanelStaffAuth();
  const id = recortar(sesionId, BLUEPRINT_LIMITS.sesion.ID_sesion);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id)) {
    throw new Error('ID de sesión inválido.');
  }
  const payload: Record<string, unknown> = {};
  if (cambios.Hora_sesión !== undefined) {
    payload.Hora_sesión = sanitizarHoraHm(cambios.Hora_sesión);
  }
  if (cambios.Duracion_estimada !== undefined) {
    payload.Duracion_estimada = sanitizarDuracionEstimada(cambios.Duracion_estimada);
  }
  if (Object.keys(payload).length === 0) return;
  const path = `${SESIONES_COL}/${id}`;
  try {
    await updateDoc(doc(db, SESIONES_COL, id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function actualizarGoogleCalendarEventIdSesion(
  sesionId: string,
  eventId: string,
): Promise<void> {
  assertPanelStaffAuth();
  const id = recortar(sesionId, BLUEPRINT_LIMITS.sesion.ID_sesion);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id)) {
    throw new Error('ID de sesión inválido.');
  }
  const eid = recortar(
    eventId,
    BLUEPRINT_LIMITS.sesion.Google_calendar_event_id,
  );
  if (eid && !BLUEPRINT_LIMITS.ID_PATTERN.test(eid)) {
    throw new Error('ID de evento de Google Calendar inválido.');
  }
  const path = `${SESIONES_COL}/${id}`;
  try {
    await updateDoc(doc(db, SESIONES_COL, id), {
      Google_calendar_event_id: eid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface CambiosSincronizacionGoogleCalendar {
  Fecha_sesión?: string;
  Hora_sesión?: string;
  Duracion_estimada?: number | null;
  Zona?: string;
  Notas_sesión?: string;
}

export async function aplicarCambiosGoogleCalendarSesion(params: {
  sesion: Sesion;
  cambios: CambiosSincronizacionGoogleCalendar;
  motivo: string;
}): Promise<{ sesionActualizada: Sesion; camposActualizados: string[] }> {
  assertPanelStaffAuth();
  const { sesion, cambios, motivo } = params;
  const id = recortar(sesion.ID_sesion, BLUEPRINT_LIMITS.sesion.ID_sesion);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id)) {
    throw new Error('ID de sesión inválido.');
  }

  const updatePayload: Record<string, unknown> = {};
  const cambiosLog: Array<{
    campo: string;
    anterior: string;
    nuevo: string;
  }> = [];
  const next: Sesion = { ...sesion };

  if (cambios.Fecha_sesión !== undefined) {
    const parsed = parsearFechaLocal(cambios.Fecha_sesión);
    if (parsed) {
      const fechaNueva = cambios.Fecha_sesión.trim();
      const fechaAnterior = (sesion.Fecha_sesión ?? '').trim();
      if (fechaNueva !== fechaAnterior) {
        updatePayload.Fecha_sesión = fechaNueva;
        next.Fecha_sesión = fechaNueva;
        cambiosLog.push({
          campo: 'Fecha_sesión',
          anterior: fechaAnterior || 'Sin fecha',
          nuevo: fechaNueva,
        });
      }
    }
  }

  if (cambios.Hora_sesión !== undefined) {
    const horaNueva = sanitizarHoraHm(cambios.Hora_sesión);
    const horaAnterior = sanitizarHoraHm(sesion.Hora_sesión ?? '');
    if (horaNueva !== horaAnterior) {
      updatePayload.Hora_sesión = horaNueva;
      next.Hora_sesión = horaNueva;
      cambiosLog.push({
        campo: 'Hora_sesión',
        anterior: horaAnterior || 'Sin hora',
        nuevo: horaNueva || 'Sin hora',
      });
    }
  }

  if (cambios.Duracion_estimada !== undefined) {
    const durNueva = sanitizarDuracionEstimada(cambios.Duracion_estimada);
    const durAnterior =
      typeof sesion.Duracion_estimada === 'number' &&
      Number.isFinite(sesion.Duracion_estimada)
        ? Math.round(sesion.Duracion_estimada)
        : null;
    if (durNueva !== durAnterior) {
      updatePayload.Duracion_estimada = durNueva;
      next.Duracion_estimada = durNueva ?? undefined;
      cambiosLog.push({
        campo: 'Duracion_estimada',
        anterior: durAnterior !== null ? `${durAnterior} min` : 'Sin duración',
        nuevo: durNueva !== null ? `${durNueva} min` : 'Sin duración',
      });
    }
  }

  if (cambios.Zona !== undefined) {
    const zonaNueva = recortar(cambios.Zona, BLUEPRINT_LIMITS.sesion.Zona);
    const zonaAnterior = (sesion.Zona ?? '').trim();
    if (zonaNueva && zonaNueva !== zonaAnterior) {
      updatePayload.Zona = zonaNueva;
      next.Zona = zonaNueva;
      cambiosLog.push({
        campo: 'Zona',
        anterior: zonaAnterior || 'Sin zona',
        nuevo: zonaNueva,
      });
    }
  }

  if (cambios.Notas_sesión !== undefined) {
    const notasNuevas = recortar(
      cambios.Notas_sesión,
      BLUEPRINT_LIMITS.sesion.Notas_sesión,
    );
    const notasAnteriores = (sesion.Notas_sesión ?? '').trim();
    if (notasNuevas !== notasAnteriores) {
      updatePayload.Notas_sesión = notasNuevas;
      next.Notas_sesión = notasNuevas;
      cambiosLog.push({
        campo: 'Notas_sesión',
        anterior: recortar(notasAnteriores || 'Sin notas', 480),
        nuevo: recortar(notasNuevas || 'Sin notas', 480),
      });
    }
  }

  if (Object.keys(updatePayload).length === 0) {
    return { sesionActualizada: sesion, camposActualizados: [] };
  }

  const path = `${SESIONES_COL}/${id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, SESIONES_COL, id), updatePayload);

    const requiereActualizarPublica =
      'Fecha_sesión' in updatePayload || 'Zona' in updatePayload;
    if (requiereActualizarPublica) {
      let codigoFinal =
        next.Codigo_cita && esCodigoCitaValido(next.Codigo_cita)
          ? normalizarCodigoCita(next.Codigo_cita)
          : undefined;
      if (!codigoFinal) {
        const codigoSnap = await getDoc(
          doc(db, SESION_CODIGOS_COL, id),
        ).catch(() => null);
        const rawCodigo = codigoSnap?.exists()
          ? (codigoSnap.data() as { Codigo_cita?: string }).Codigo_cita
          : undefined;
        if (rawCodigo && esCodigoCitaValido(rawCodigo)) {
          codigoFinal = normalizarCodigoCita(rawCodigo);
        }
      }
      if (codigoFinal) {
        batch.set(
          doc(
            db,
            CITAS_PUBLICAS_COL,
            construirCitaLookupKey(id, codigoFinal),
          ),
          construirCitaPublicaDoc(next, codigoFinal),
        );
      }
    }

    const usuarioLogEmail =
      auth.currentUser?.emailVerified && auth.currentUser?.email
        ? recortar(auth.currentUser.email, BLUEPRINT_LIMITS.log.Usuario)
        : '';
    const motivoLimpio = recortar(
      motivo || 'Sincronización desde Google Calendar',
      BLUEPRINT_LIMITS.log.Motivo,
    );
    if (usuarioLogEmail) {
      cambiosLog.forEach((cambio, idx) => {
        const logId = generarSesionLogId(idx);
        batch.set(doc(db, LOGS_COL, logId), {
          Sesion_ID: id,
          Campo: recortar(cambio.campo, BLUEPRINT_LIMITS.log.Campo),
          Valor_anterior: recortar(
            cambio.anterior,
            BLUEPRINT_LIMITS.log.Valor_anterior,
          ),
          Valor_nuevo: recortar(
            cambio.nuevo,
            BLUEPRINT_LIMITS.log.Valor_nuevo,
          ),
          Usuario: usuarioLogEmail,
          Timestamp: serverTimestamp(),
          ...(motivoLimpio ? { Motivo: motivoLimpio } : {}),
        });
      });
    }

    await batch.commit();
    return {
      sesionActualizada: next,
      camposActualizados: cambiosLog.map((c) => c.campo),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- MULTI.1: Artistas y roles ---
export interface EstadoNotificacionesServidor {
  sendgridConfigurado: boolean;
  whatsappConfigurado: boolean;
}

export async function obtenerEstadoNotificaciones(): Promise<EstadoNotificacionesServidor> {
  const user = auth.currentUser;
  if (!user) {
    return { sendgridConfigurado: false, whatsappConfigurado: false };
  }
  try {
    const token = await user.getIdToken();
    const res = await fetch('/api/notificaciones/estado', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      return { sendgridConfigurado: false, whatsappConfigurado: false };
    }
    const data = (await res.json()) as Partial<EstadoNotificacionesServidor>;
    return {
      sendgridConfigurado: Boolean(data.sendgridConfigurado),
      whatsappConfigurado: Boolean(data.whatsappConfigurado),
    };
  } catch {
    return { sendgridConfigurado: false, whatsappConfigurado: false };
  }
}

export function calcularFechaObjetivoRecordatorio48h(
  fechaSesion: string,
  horaSesion?: string,
): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2}))?/.exec(
    (fechaSesion ?? '').trim(),
  );
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const horaCampo = (horaSesion ?? '').trim();
  let hh = 10;
  let mm = 0;
  if (/^([01]\d|2[0-3]):[0-5]\d$/.test(horaCampo)) {
    hh = Number(horaCampo.slice(0, 2));
    mm = Number(horaCampo.slice(3, 5));
  } else if (match[4] !== undefined && match[5] !== undefined) {
    hh = Number(match[4]);
    mm = Number(match[5]);
  }
  const fechaCita = new Date(y, m - 1, d, hh, mm, 0, 0);
  if (Number.isNaN(fechaCita.getTime())) return null;
  return new Date(fechaCita.getTime() - 48 * 3600 * 1000);
}

export interface ResultadoRecordatorio48h {
  enviado: boolean;
  programado: boolean;
  motivo?: string;
  mensaje: string;
  estadoActualizado?: 'Pendiente' | 'Programado' | 'Enviado';
  paraIso?: string;
  enviadoAt?: string;
}

export async function enviarOProgramarRecordatorio48h(
  sesion: Sesion,
  opciones?: {
    nombreCliente?: string;
    enviarAhora?: boolean;
    soloSiNoEnviado?: boolean;
  },
): Promise<ResultadoRecordatorio48h> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return {
      enviado: false,
      programado: false,
      motivo: 'NO_AUTH',
      mensaje: 'Inicia sesión para gestionar recordatorios.',
    };
  }

  if (
    opciones?.soloSiNoEnviado &&
    (sesion.Recordatorio_48h_estado === 'Enviado' ||
      sesion.Recordatorio_48h_estado === 'Programado')
  ) {
    return {
      enviado: sesion.Recordatorio_48h_estado === 'Enviado',
      programado: sesion.Recordatorio_48h_estado === 'Programado',
      motivo: 'YA_PROCESADO',
      mensaje: 'El recordatorio 48h ya fue procesado para esta sesión.',
    };
  }

  const objetivo = calcularFechaObjetivoRecordatorio48h(
    sesion.Fecha_sesión,
    sesion.Hora_sesión,
  );
  const paraIso = objetivo ? objetivo.toISOString() : '';
  const sendAtUnix = objetivo ? Math.floor(objetivo.getTime() / 1000) : null;
  const enviarAhora = Boolean(opciones?.enviarAhora);

  if (!enviarAhora && objetivo && objetivo.getTime() <= Date.now()) {
    return {
      enviado: false,
      programado: false,
      motivo: 'CITA_PROXIMA_O_PASADA',
      mensaje: 'Faltan menos de 48h para la cita; puedes enviarlo manualmente si lo deseas.',
    };
  }

  const persistirEstado = async (
    estado: 'Pendiente' | 'Programado' | 'Enviado',
    enviadoAt = '',
  ) => {
    try {
      await updateDoc(doc(db, SESIONES_COL, sesion.ID_sesion), {
        Recordatorio_48h_estado: estado,
        Recordatorio_48h_para: paraIso.slice(0, BLUEPRINT_LIMITS.sesion.Recordatorio_48h_para),
        ...(enviadoAt
          ? {
              Recordatorio_48h_enviado_at: enviadoAt.slice(
                0,
                BLUEPRINT_LIMITS.sesion.Recordatorio_48h_enviado_at,
              ),
            }
          : {}),
      });
    } catch {
      // No interrumpir flujo principal si falla la marca de seguimiento
    }
  };

  try {
    const token = await user.getIdToken();
    const res = await fetch('/api/notificaciones/recordatorio-48h', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        toEmail: sesion.Correo_cliente,
        nombreCliente: opciones?.nombreCliente || sesion.Correo_cliente,
        fechaSesion: sesion.Fecha_sesión,
        horaSesion: sesion.Hora_sesión || '',
        zona: sesion.Zona,
        arquetipo: sesion.Arquetipo,
        enviarAhora,
        sendAtUnix,
      }),
    });

    const body = (await res.json().catch(() => ({}))) as {
      enviado?: boolean;
      programado?: boolean;
      motivo?: string;
      error?: string;
    };

    const ahoraIso = new Date().toISOString();

    if (res.ok && body.programado) {
      await persistirEstado('Programado', ahoraIso);
      return {
        enviado: false,
        programado: true,
        mensaje: 'Recordatorio 48h programado automáticamente en SendGrid.',
        estadoActualizado: 'Programado',
        paraIso,
        enviadoAt: ahoraIso,
      };
    }

    if (res.ok && body.enviado) {
      await persistirEstado('Enviado', ahoraIso);
      return {
        enviado: true,
        programado: false,
        mensaje: `Recordatorio enviado por correo a ${sesion.Correo_cliente}.`,
        estadoActualizado: 'Enviado',
        paraIso,
        enviadoAt: ahoraIso,
      };
    }

    await persistirEstado('Pendiente');

    if (body.motivo === 'SENDGRID_NOT_CONFIGURED') {
      return {
        enviado: false,
        programado: false,
        motivo: body.motivo,
        mensaje:
          'SendGrid no está configurado. Los recordatorios automáticos no se enviarán.',
        estadoActualizado: 'Pendiente',
        paraIso,
      };
    }

    if (body.motivo === 'FUERA_VENTANA_72H') {
      return {
        enviado: false,
        programado: false,
        motivo: body.motivo,
        mensaje:
          'Recordatorio 48h registrado como pendiente (SendGrid solo permite programar hasta 72h antes del envío).',
        estadoActualizado: 'Pendiente',
        paraIso,
      };
    }

    return {
      enviado: false,
      programado: false,
      motivo: body.motivo || 'ERROR',
      mensaje: body.error || 'No se pudo procesar el recordatorio 48h.',
      estadoActualizado: 'Pendiente',
      paraIso,
    };
  } catch {
    await persistirEstado('Pendiente');
    return {
      enviado: false,
      programado: false,
      motivo: 'NETWORK_ERROR',
      mensaje: 'Error de conexión al intentar programar el recordatorio.',
      estadoActualizado: 'Pendiente',
      paraIso,
    };
  }
}

// --- INV.1: Inventario y recetario ---
function sanitizarPasosManual(pasos: string[]): string[] {
  const lim = BLUEPRINT_LIMITS.manualProgreso;
  const unicos = new Set<string>();
  for (const raw of pasos) {
    const limpio = raw.trim().slice(0, lim.pasoKey);
    if (!limpio || !lim.PASO_KEY_PATTERN.test(limpio)) continue;
    unicos.add(limpio);
    if (unicos.size >= lim.maxPasos) break;
  }
  return Array.from(unicos).sort();
}

export function suscribirProgresoManual(
  alcanceIdRaw: string | null | undefined,
  onData: (pasosHechos: string[]) => void,
  onError?: (error: Error) => void,
): () => void {
  const alcanceId = (alcanceIdRaw ?? '').trim() || 'general';
  if (!auth.currentUser || !BLUEPRINT_LIMITS.ID_PATTERN.test(alcanceId)) {
    onData([]);
    return () => {};
  }
  const path = `${MANUAL_PROGRESO_COL}/${alcanceId}`;
  const docRef = doc(db, MANUAL_PROGRESO_COL, alcanceId);
  return onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) {
        onData([]);
        return;
      }
      const data = snap.data() as { Pasos_hechos?: unknown };
      const rawLista = Array.isArray(data.Pasos_hechos)
        ? data.Pasos_hechos.filter((x): x is string => typeof x === 'string')
        : [];
      onData(sanitizarPasosManual(rawLista));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function guardarProgresoManual(
  alcanceIdRaw: string | null | undefined,
  pasosHechos: string[],
): Promise<void> {
  const user = auth.currentUser;
  const correo = normalizarCorreo(user?.email ?? '');
  if (!user || !correo) {
    throw new Error('Inicia sesión para guardar el progreso del manual.');
  }
  const alcanceId = (alcanceIdRaw ?? '').trim() || 'general';
  if (!BLUEPRINT_LIMITS.ID_PATTERN.test(alcanceId)) {
    throw new Error('Identificador de sesión inválido para el progreso del manual.');
  }
  const pasosLimpios = sanitizarPasosManual(pasosHechos);
  const path = `${MANUAL_PROGRESO_COL}/${alcanceId}`;
  try {
    await setDoc(doc(db, MANUAL_PROGRESO_COL, alcanceId), {
      Alcance_ID: alcanceId,
      Pasos_hechos: pasosLimpios,
      Actualizado_en: serverTimestamp(),
      Actualizado_por: recortar(correo, BLUEPRINT_LIMITS.manualProgreso.Actualizado_por),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- PEND.1: Respuestas Sí/No de recordatorios sincronizadas en Firestore ---

export type RespuestaSiNoValor = '' | 'si' | 'no';

export interface RespuestasSiNoSesion {
  ritual: RespuestaSiNoValor;
  verbalizacion: RespuestaSiNoValor;
  bloques_v: RespuestaSiNoValor;
  presupuesto: RespuestaSiNoValor;
  estado: RespuestaSiNoValor;
}

function normalizarRespuestaSiNo(val: unknown): RespuestaSiNoValor {
  return val === 'si' || val === 'no' ? val : '';
}

export function suscribirRespuestasRecordatorios(
  opciones: { artistaUidFiltro?: string | null },
  onData: (mapa: Record<string, 'si' | 'no'>) => void,
  onError?: (error: Error) => void,
): () => void {
  if (!auth.currentUser) {
    onData({});
    return () => {};
  }
  const uid = (opciones.artistaUidFiltro ?? '').trim();
  const q = uid
    ? query(
        collection(db, RECORDATORIOS_RESPUESTAS_COL),
        where('Artista_ID', '==', uid),
        limit(300),
      )
    : query(collection(db, RECORDATORIOS_RESPUESTAS_COL), limit(300));
  return onSnapshot(
    q,
    (snapshot) => {
      const mapa: Record<string, 'si' | 'no'> = {};
      for (const d of snapshot.docs) {
        const data = d.data() as Record<string, unknown>;
        const sesionId = typeof data.Sesion_ID === 'string' && data.Sesion_ID
          ? data.Sesion_ID
          : d.id;
        const pares: Array<[string, unknown]> = [
          ['ritual', data.ritual],
          ['verbalizacion', data.verbalizacion],
          ['bloques-v', data.bloques_v],
          ['presupuesto', data.presupuesto],
          ['estado', data.estado],
        ];
        for (const [clave, raw] of pares) {
          if (raw === 'si' || raw === 'no') {
            mapa[`${sesionId}__${clave}`] = raw;
          }
        }
      }
      onData(mapa);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, RECORDATORIOS_RESPUESTAS_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function guardarRespuestasRecordatorio(params: {
  sesionId: string;
  artistaId?: string;
  respuestas: RespuestasSiNoSesion;
}): Promise<void> {
  const user = auth.currentUser;
  const correo = normalizarCorreo(user?.email ?? '');
  if (!user || !correo) {
    throw new Error('Inicia sesión para guardar las respuestas de verificación.');
  }
  const sesionId = params.sesionId.trim();
  if (!BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) {
    throw new Error('Identificador de sesión inválido.');
  }
  const artistaIdFinal = esStudioOwnerActual()
    ? recortar((params.artistaId ?? '').trim(), BLUEPRINT_LIMITS.recordatorioRespuestas.Artista_ID)
    : user.uid;
  const path = `${RECORDATORIOS_RESPUESTAS_COL}/${sesionId}`;
  try {
    await setDoc(doc(db, RECORDATORIOS_RESPUESTAS_COL, sesionId), {
      Sesion_ID: sesionId,
      Artista_ID: artistaIdFinal,
      ritual: normalizarRespuestaSiNo(params.respuestas.ritual),
      verbalizacion: normalizarRespuestaSiNo(params.respuestas.verbalizacion),
      bloques_v: normalizarRespuestaSiNo(params.respuestas.bloques_v),
      presupuesto: normalizarRespuestaSiNo(params.respuestas.presupuesto),
      estado: normalizarRespuestaSiNo(params.respuestas.estado),
      Actualizado_en: serverTimestamp(),
      Actualizado_por: recortar(
        correo,
        BLUEPRINT_LIMITS.recordatorioRespuestas.Actualizado_por,
      ),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- SYNC.1: Colecciones exactas progreso_manual y recordatorios_si_no + migración desde localStorage ---

export type PreguntaSiNoSync =
  | 'ritual'
  | 'verbalizacion'
  | 'bloques_v'
  | 'presupuesto'
  | 'estado';

function sanitizarSegmentoId(raw: string, maxLen: number): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, maxLen);
}

function docIdProgresoManual(
  correo: string,
  sesionId: string,
  pasoId: string,
): string {
  const userSeg = sanitizarSegmentoId(correo, 48) || 'user';
  const sesSeg = sanitizarSegmentoId(sesionId || 'general', 32) || 'general';
  const pasoSeg = sanitizarSegmentoId(pasoId, 40) || 'paso';
  return `${userSeg}__${sesSeg}__${pasoSeg}`.slice(0, 128);
}

export function suscribirProgresoManualSync(
  sesionIdRaw: string | null | undefined,
  onData: (pasosCompletados: Record<string, boolean>) => void,
  onError?: (error: Error) => void,
): () => void {
  const correo = normalizarCorreo(auth.currentUser?.email ?? '');
  if (!auth.currentUser || !correo) {
    onData({});
    return () => {};
  }
  const sesionObjetivo = (sesionIdRaw ?? '').trim();
  const q = query(
    collection(db, PROGRESO_MANUAL_COL),
    where('ID_usuario', '==', correo),
    limit(400),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const mapa: Record<string, boolean> = {};
      for (const d of snapshot.docs) {
        const data = d.data() as {
          ID_sesion?: string;
          Paso_ID?: string;
          Completado?: boolean;
        };
        const docSesion = (data.ID_sesion ?? '').trim();
        if (docSesion !== sesionObjetivo) continue;
        if (data.Completado === true && typeof data.Paso_ID === 'string' && data.Paso_ID) {
          mapa[data.Paso_ID] = true;
        }
      }
      onData(mapa);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, PROGRESO_MANUAL_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function guardarPasoManualSync(
  sesionIdRaw: string | null | undefined,
  pasoIdRaw: string,
  completado: boolean,
): Promise<void> {
  const correo = normalizarCorreo(auth.currentUser?.email ?? '');
  if (!auth.currentUser || !correo) {
    throw new Error('Inicia sesión para guardar el progreso del manual.');
  }
  const sesionId = (sesionIdRaw ?? '').trim();
  const pasoId = pasoIdRaw.trim().slice(0, 64);
  if (!pasoId || !/^[a-z0-9_-]+$/.test(pasoId)) {
    throw new Error('Identificador de paso inválido.');
  }
  if (sesionId && !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) {
    throw new Error('Identificador de sesión inválido.');
  }
  const docId = docIdProgresoManual(correo, sesionId, pasoId);
  const path = `${PROGRESO_MANUAL_COL}/${docId}`;
  try {
    await setDoc(doc(db, PROGRESO_MANUAL_COL, docId), {
      ID_usuario: correo,
      ...(sesionId ? { ID_sesion: sesionId } : {}),
      Paso_ID: pasoId,
      Completado: Boolean(completado),
      Fecha_actualizacion: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function reiniciarProgresoManualSync(
  sesionIdRaw: string | null | undefined,
  pasosIds: string[],
): Promise<void> {
  const correo = normalizarCorreo(auth.currentUser?.email ?? '');
  if (!auth.currentUser || !correo) {
    throw new Error('Inicia sesión para reiniciar el progreso del manual.');
  }
  const sesionId = (sesionIdRaw ?? '').trim();
  if (pasosIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const pasoId of pasosIds.slice(0, 200)) {
      const limpio = pasoId.trim().slice(0, 64);
      if (!limpio || !/^[a-z0-9_-]+$/.test(limpio)) continue;
      const docId = docIdProgresoManual(correo, sesionId, limpio);
      batch.set(doc(db, PROGRESO_MANUAL_COL, docId), {
        ID_usuario: correo,
        ...(sesionId ? { ID_sesion: sesionId } : {}),
        Paso_ID: limpio,
        Completado: false,
        Fecha_actualizacion: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, PROGRESO_MANUAL_COL);
  }
}

export async function migrarProgresoManualLocalAFirestore(): Promise<number> {
  if (typeof window === 'undefined') return 0;
  const correo = normalizarCorreo(auth.currentUser?.email ?? '');
  if (!auth.currentUser || !correo) return 0;
  const prefijo = 'dinky_manual_progreso_v1__';
  const claves: string[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(prefijo)) claves.push(k);
    }
  } catch {
    return 0;
  }
  if (claves.length === 0) return 0;

  let migrados = 0;
  const batch = writeBatch(db);
  for (const key of claves) {
    const alcance = key.slice(prefijo.length).trim();
    const sesionId = alcance && alcance !== 'general' ? alcance : '';
    if (sesionId && !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) continue;
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) continue;
      for (const [pasoId, val] of Object.entries(parsed as Record<string, unknown>)) {
        if (val !== true) continue;
        const limpio = pasoId.trim().slice(0, 64);
        if (!limpio || !/^[a-z0-9_-]+$/.test(limpio)) continue;
        if (migrados >= 400) break;
        const docId = docIdProgresoManual(correo, sesionId, limpio);
        batch.set(doc(db, PROGRESO_MANUAL_COL, docId), {
          ID_usuario: correo,
          ...(sesionId ? { ID_sesion: sesionId } : {}),
          Paso_ID: limpio,
          Completado: true,
          Fecha_actualizacion: serverTimestamp(),
        });
        migrados += 1;
      }
    } catch {
      // Ignorar clave corrupta
    }
  }
  if (migrados > 0) {
    try {
      await batch.commit();
    } catch {
      return 0;
    }
  }
  try {
    for (const key of claves) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignorar error limpiando localStorage
  }
  return migrados;
}

export function suscribirRecordatoriosSiNoSync(
  onData: (mapa: Record<string, 'si' | 'no'>) => void,
  onError?: (error: Error) => void,
): () => void {
  const correo = normalizarCorreo(auth.currentUser?.email ?? '');
  if (!auth.currentUser || !correo) {
    onData({});
    return () => {};
  }
  const q = esStudioOwnerActual()
    ? query(collection(db, RECORDATORIOS_SI_NO_COL), limit(500))
    : query(
        collection(db, RECORDATORIOS_SI_NO_COL),
        where('ID_usuario', '==', correo),
        limit(500),
      );
  return onSnapshot(
    q,
    (snapshot) => {
      const mapa: Record<string, 'si' | 'no'> = {};
      for (const d of snapshot.docs) {
        const data = d.data() as {
          ID_sesion?: string;
          Pregunta?: string;
          Respuesta?: boolean;
        };
        if (
          typeof data.ID_sesion !== 'string' ||
          !data.ID_sesion ||
          typeof data.Pregunta !== 'string' ||
          typeof data.Respuesta !== 'boolean'
        ) {
          continue;
        }
        const preguntaUi = data.Pregunta === 'bloques_v' ? 'bloques-v' : data.Pregunta;
        mapa[`${data.ID_sesion}__${preguntaUi}`] = data.Respuesta ? 'si' : 'no';
      }
      onData(mapa);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, RECORDATORIOS_SI_NO_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function guardarRecordatorioSiNoSync(params: {
  sesionId: string;
  pregunta: 'ritual' | 'verbalizacion' | 'bloques-v' | 'presupuesto' | 'estado';
  respuesta: boolean;
}): Promise<void> {
  const correo = normalizarCorreo(auth.currentUser?.email ?? '');
  if (!auth.currentUser || !correo) {
    throw new Error('Inicia sesión para guardar las respuestas Sí/No.');
  }
  const sesionId = params.sesionId.trim();
  if (!BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) {
    throw new Error('Identificador de sesión inválido.');
  }
  const preguntaDb: PreguntaSiNoSync =
    params.pregunta === 'bloques-v' ? 'bloques_v' : params.pregunta;
  const docId = `${sesionId}__${preguntaDb}`.slice(0, 128);
  const path = `${RECORDATORIOS_SI_NO_COL}/${docId}`;
  try {
    await setDoc(doc(db, RECORDATORIOS_SI_NO_COL, docId), {
      ID_usuario: correo,
      ID_sesion: sesionId,
      Pregunta: preguntaDb,
      Respuesta: Boolean(params.respuesta),
      Fecha_actualizacion: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function migrarRecordatoriosSiNoLocalAFirestore(): Promise<number> {
  if (typeof window === 'undefined') return 0;
  const correo = normalizarCorreo(auth.currentUser?.email ?? '');
  if (!auth.currentUser || !correo) return 0;
  const key = 'dinky_pendientes_si_no_v1';
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return 0;
  }
  if (!raw) return 0;

  let parsed: unknown = null;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    window.localStorage.removeItem(key);
    return 0;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    window.localStorage.removeItem(key);
    return 0;
  }

  const preguntasValidas = new Set<string>([
    'ritual',
    'verbalizacion',
    'bloques_v',
    'presupuesto',
    'estado',
  ]);
  const batch = writeBatch(db);
  let migrados = 0;

  for (const [clave, valor] of Object.entries(parsed as Record<string, unknown>)) {
    if (valor !== 'si' && valor !== 'no') continue;
    const partes = clave.split('__');
    if (partes.length !== 2) continue;
    const sesionId = partes[0].trim();
    const preguntaRaw = partes[1].trim();
    const preguntaDb = preguntaRaw === 'bloques-v' ? 'bloques_v' : preguntaRaw;
    if (!BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) continue;
    if (!preguntasValidas.has(preguntaDb)) continue;
    if (migrados >= 400) break;
    const docId = `${sesionId}__${preguntaDb}`.slice(0, 128);
    batch.set(doc(db, RECORDATORIOS_SI_NO_COL, docId), {
      ID_usuario: correo,
      ID_sesion: sesionId,
      Pregunta: preguntaDb,
      Respuesta: valor === 'si',
      Fecha_actualizacion: serverTimestamp(),
    });
    migrados += 1;
  }

  if (migrados > 0) {
    try {
      await batch.commit();
    } catch {
      return 0;
    }
  }
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignorar error limpiando localStorage
  }
  return migrados;
}

// --- INV.9: Catálogo estándar y plantillas de recetas por estilo ---

const CAPTURA_SYNC_STORAGE_KEY = 'dinky_captura_sync_v1';
const CAPTURA_ENVIO_ID_REGEX = /^SOL-[A-Z0-9]{8,20}$/;
const CAPTURA_MAX_ACTUALIZACIONES = 25;

interface EstadoSyncCapturaLocal {
  creada: boolean;
  actualizaciones: number;
}

function leerMapaSyncCapturas(): Record<string, EstadoSyncCapturaLocal> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CAPTURA_SYNC_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, EstadoSyncCapturaLocal>;
  } catch {
    return {};
  }
}

function guardarEstadoSyncCaptura(
  envioId: string,
  estado: EstadoSyncCapturaLocal,
): void {
  if (typeof window === 'undefined') return;
  try {
    const mapa = leerMapaSyncCapturas();
    const entradas = Object.entries(mapa);
    if (entradas.length > 30) {
      const recortado = Object.fromEntries(entradas.slice(-20));
      recortado[envioId] = estado;
      window.localStorage.setItem(
        CAPTURA_SYNC_STORAGE_KEY,
        JSON.stringify(recortado),
      );
      return;
    }
    mapa[envioId] = estado;
    window.localStorage.setItem(CAPTURA_SYNC_STORAGE_KEY, JSON.stringify(mapa));
  } catch {
    // Ignorar errores de cuota o privacidad de localStorage
  }
}

function sanitizarMayorDeEdadCaptura(valor: string | undefined): '' | 'Sí' | 'No' {
  if (valor === 'Sí' || valor === 'No') return valor;
  return '';
}

export interface EntradaGuardarCapturaInvitado {
  ID_envio: string;
  Invitacion_codigo?: string;
  Artista_ID?: string;
  Artista_nombre?: string;
  Estado: Exclude<EstadoCapturaInvitado, 'importada'>;
  Nombre?: string;
  Correo?: string;
  Telefono?: string;
  Edad?: string;
  Mayor_de_edad?: string;
  Ya_tatuado?: string;
  Cantidad_tatuajes?: string;
  Modificaciones?: string;
  Estilo_interes?: string;
  Estilo_interes_otro?: string;
  Tamano_ideal?: string;
  Bloque_I?: string;
  Bloque_II?: string;
  Bloque_III?: string;
  Bloque_IV?: string;
  Matiz_III?: string;
  Intento_1?: string;
  Intento_2?: string;
  Categoria_verbalizacion?: string;
  Arquetipo?: string;
  Estilo_recomendado?: string;
  Fecha_tentativa?: string;
  Zona?: string;
  Idea?: string;
  Presupuesto?: string;
  WhatsApp_abierto?: boolean;
}

const capturaQueues = new Map<string, Promise<{ ok: boolean; actualizaciones: number }>>();

export function guardarCapturaInvitado(
  entrada: EntradaGuardarCapturaInvitado,
): Promise<{ ok: boolean; actualizaciones: number }> {
  const envioId = (entrada.ID_envio || '').trim().toUpperCase();
  if (!CAPTURA_ENVIO_ID_REGEX.test(envioId)) {
    return Promise.resolve({ ok: false, actualizaciones: 0 });
  }
  const previa = capturaQueues.get(envioId) ?? Promise.resolve({ ok: true, actualizaciones: 0 });
  const tarea = previa
    .catch(() => ({ ok: false, actualizaciones: 0 }))
    .then(() => ejecutarGuardarCapturaInvitado(envioId, entrada));
  capturaQueues.set(envioId, tarea);
  return tarea;
}

async function ejecutarGuardarCapturaInvitado(
  envioId: string,
  entrada: EntradaGuardarCapturaInvitado,
): Promise<{ ok: boolean; actualizaciones: number }> {

  const mapa = leerMapaSyncCapturas();
  const prev = mapa[envioId];
  const prevAct =
    prev && typeof prev.actualizaciones === 'number' && Number.isFinite(prev.actualizaciones)
      ? Math.max(0, Math.floor(prev.actualizaciones))
      : 0;

  if (prev?.creada && prevAct >= CAPTURA_MAX_ACTUALIZACIONES) {
    return { ok: false, actualizaciones: prevAct };
  }

  const codigoRaw = (entrada.Invitacion_codigo || '').trim();
  const codigo =
    codigoRaw && esCodigoInvitacionValido(codigoRaw)
      ? normalizarCodigoInvitacion(codigoRaw)
      : '';
  const artistaIdRaw = (entrada.Artista_ID || '').trim();
  const artistaId =
    codigo && artistaIdRaw && BLUEPRINT_LIMITS.ID_PATTERN.test(artistaIdRaw)
      ? recortar(artistaIdRaw, 128)
      : '';

  const camposMutables = {
    Artista_nombre: recortar(entrada.Artista_nombre, 120),
    Estado: entrada.Estado,
    Nombre: recortar(entrada.Nombre, 120),
    Correo: normalizarCorreo(recortar(entrada.Correo, 180)),
    Telefono: recortar(entrada.Telefono, 40),
    Edad: recortar(entrada.Edad, 8),
    Mayor_de_edad: sanitizarMayorDeEdadCaptura(entrada.Mayor_de_edad),
    Ya_tatuado: recortar(entrada.Ya_tatuado, 20),
    Cantidad_tatuajes: recortar(entrada.Cantidad_tatuajes, 40),
    Modificaciones: recortar(entrada.Modificaciones, 80),
    Estilo_interes: recortar(entrada.Estilo_interes, 80),
    Estilo_interes_otro: recortar(entrada.Estilo_interes_otro, 120),
    Tamano_ideal: recortar(entrada.Tamano_ideal, 80),
    Bloque_I: recortar(entrada.Bloque_I, 80),
    Bloque_II: recortar(entrada.Bloque_II, 80),
    Bloque_III: recortar(entrada.Bloque_III, 80),
    Bloque_IV: recortar(entrada.Bloque_IV, 80),
    Matiz_III: recortar(entrada.Matiz_III, 80),
    Intento_1: recortar(entrada.Intento_1, 240),
    Intento_2: recortar(entrada.Intento_2, 240),
    Categoria_verbalizacion: recortar(entrada.Categoria_verbalizacion, 60),
    Arquetipo: recortar(entrada.Arquetipo, 80),
    Estilo_recomendado: recortar(entrada.Estilo_recomendado, 120),
    Fecha_tentativa: recortar(entrada.Fecha_tentativa, 32),
    Zona: recortar(entrada.Zona, 160),
    Idea: recortar(entrada.Idea, 400),
    Presupuesto: recortar(entrada.Presupuesto, 100),
    WhatsApp_abierto: Boolean(entrada.WhatsApp_abierto),
  };

  const ref = doc(db, CAPTURAS_INVITADOS_COL, envioId);

  if (!prev?.creada) {
    try {
      await setDoc(ref, {
        ID_envio: envioId,
        Invitacion_codigo: codigo,
        Artista_ID: artistaId,
        ...camposMutables,
        Actualizaciones: 1,
        Creado_at: serverTimestamp(),
        Actualizado_at: serverTimestamp(),
      });
      guardarEstadoSyncCaptura(envioId, { creada: true, actualizaciones: 1 });
      return { ok: true, actualizaciones: 1 };
    } catch {
      return { ok: false, actualizaciones: 0 };
    }
  }

  const siguiente = Math.min(CAPTURA_MAX_ACTUALIZACIONES, prevAct + 1);
  try {
    await updateDoc(ref, {
      ...camposMutables,
      Actualizaciones: siguiente,
      Actualizado_at: serverTimestamp(),
    });
    guardarEstadoSyncCaptura(envioId, { creada: true, actualizaciones: siguiente });
    return { ok: true, actualizaciones: siguiente };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    if (code === 'not-found' || code === 'firestore/not-found') {
      try {
        await setDoc(ref, {
          ID_envio: envioId,
          Invitacion_codigo: codigo,
          Artista_ID: artistaId,
          ...camposMutables,
          Actualizaciones: 1,
          Creado_at: serverTimestamp(),
          Actualizado_at: serverTimestamp(),
        });
        guardarEstadoSyncCaptura(envioId, { creada: true, actualizaciones: 1 });
        return { ok: true, actualizaciones: 1 };
      } catch {
        return { ok: false, actualizaciones: 0 };
      }
    }
    return { ok: false, actualizaciones: prevAct };
  }
}

export function suscribirCapturasInvitados(params: {
  esDueno: boolean;
  artistaUid: string;
  onData: (capturas: CapturaInvitado[]) => void;
  onError?: (error: Error) => void;
}): () => void {
  const { esDueno, artistaUid, onData, onError } = params;
  const colRef = collection(db, CAPTURAS_INVITADOS_COL);
  if (!esDueno && !artistaUid.trim()) {
    onData([]);
    return () => {};
  }
  const q = esDueno
    ? query(colRef, limit(40))
    : query(colRef, where('Artista_ID', '==', artistaUid.trim()), limit(40));

  return onSnapshot(
    q,
    (snapshot) => {
      const lista: CapturaInvitado[] = snapshot.docs.map((docSnap) => {
        const raw = docSnap.data() as Record<string, unknown>;
        return {
          ID_envio: String(raw.ID_envio ?? docSnap.id),
          Invitacion_codigo: String(raw.Invitacion_codigo ?? ''),
          Artista_ID: String(raw.Artista_ID ?? ''),
          Artista_nombre: String(raw.Artista_nombre ?? ''),
          Estado: (String(raw.Estado ?? 'entrada') as EstadoCapturaInvitado),
          Nombre: String(raw.Nombre ?? ''),
          Correo: String(raw.Correo ?? ''),
          Telefono: String(raw.Telefono ?? ''),
          Edad: String(raw.Edad ?? ''),
          Mayor_de_edad: String(raw.Mayor_de_edad ?? ''),
          Ya_tatuado: String(raw.Ya_tatuado ?? ''),
          Cantidad_tatuajes: String(raw.Cantidad_tatuajes ?? ''),
          Modificaciones: String(raw.Modificaciones ?? ''),
          Estilo_interes: String(raw.Estilo_interes ?? ''),
          Estilo_interes_otro: String(raw.Estilo_interes_otro ?? ''),
          Tamano_ideal: String(raw.Tamano_ideal ?? ''),
          Bloque_I: String(raw.Bloque_I ?? ''),
          Bloque_II: String(raw.Bloque_II ?? ''),
          Bloque_III: String(raw.Bloque_III ?? ''),
          Bloque_IV: String(raw.Bloque_IV ?? ''),
          Matiz_III: String(raw.Matiz_III ?? ''),
          Intento_1: String(raw.Intento_1 ?? ''),
          Intento_2: String(raw.Intento_2 ?? ''),
          Categoria_verbalizacion: String(raw.Categoria_verbalizacion ?? ''),
          Arquetipo: String(raw.Arquetipo ?? ''),
          Estilo_recomendado: String(raw.Estilo_recomendado ?? ''),
          Fecha_tentativa: String(raw.Fecha_tentativa ?? ''),
          Zona: String(raw.Zona ?? ''),
          Idea: String(raw.Idea ?? ''),
          Presupuesto: String(raw.Presupuesto ?? ''),
          WhatsApp_abierto: Boolean(raw.WhatsApp_abierto),
          Actualizaciones:
            typeof raw.Actualizaciones === 'number' && Number.isFinite(raw.Actualizaciones)
              ? raw.Actualizaciones
              : 1,
          Creado_at: timestampAIso(raw.Creado_at),
          Actualizado_at: timestampAIso(raw.Actualizado_at),
          ...(typeof raw.Cliente_ID === 'string' && raw.Cliente_ID
            ? { Cliente_ID: raw.Cliente_ID }
            : {}),
          ...(typeof raw.Sesion_ID === 'string' && raw.Sesion_ID
            ? { Sesion_ID: raw.Sesion_ID }
            : {}),
        };
      });
      lista.sort((a, b) => {
        const ta = Date.parse(a.Actualizado_at || a.Creado_at || '') || 0;
        const tb = Date.parse(b.Actualizado_at || b.Creado_at || '') || 0;
        return tb - ta;
      });
      onData(lista);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, CAPTURAS_INVITADOS_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function marcarCapturaInvitadoImportada(params: {
  envioId: string;
  clienteId: string;
  sesionId: string;
  actualizacionesActuales?: number;
}): Promise<void> {
  assertPanelStaffAuth();
  const envioId = params.envioId.trim().toUpperCase();
  if (!CAPTURA_ENVIO_ID_REGEX.test(envioId)) {
    throw new Error('Referencia de captura inválida.');
  }
  const actual =
    typeof params.actualizacionesActuales === 'number' &&
    Number.isFinite(params.actualizacionesActuales)
      ? Math.floor(params.actualizacionesActuales)
      : 1;
  const siguiente = Math.min(CAPTURA_MAX_ACTUALIZACIONES, Math.max(1, actual));
  const path = `${CAPTURAS_INVITADOS_COL}/${envioId}`;
  try {
    await updateDoc(doc(db, CAPTURAS_INVITADOS_COL, envioId), {
      Estado: 'importada',
      Cliente_ID: recortar(params.clienteId, 128),
      Sesion_ID: recortar(params.sesionId, 128),
      Actualizaciones: siguiente,
      Actualizado_at: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function eliminarCapturaInvitado(envioId: string): Promise<void> {
  assertPanelStaffAuth();
  const limpio = envioId.trim().toUpperCase();
  if (!CAPTURA_ENVIO_ID_REGEX.test(limpio)) {
    throw new Error('Referencia de captura inválida.');
  }
  const path = `${CAPTURAS_INVITADOS_COL}/${limpio}`;
  try {
    await deleteDoc(doc(db, CAPTURAS_INVITADOS_COL, limpio));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function obtenerCapturasInvitadosUnaVez(params: {
  esDueno: boolean;
  artistaUid: string;
}): Promise<CapturaInvitado[]> {
  const { esDueno, artistaUid } = params;
  const colRef = collection(db, CAPTURAS_INVITADOS_COL);
  if (!esDueno && !artistaUid.trim()) {
    return [];
  }
  const q = esDueno
    ? query(colRef, limit(40))
    : query(colRef, where('Artista_ID', '==', artistaUid.trim()), limit(40));

  try {
    const snapshot = await getDocs(q);
    const lista: CapturaInvitado[] = snapshot.docs.map((docSnap) => {
      const raw = docSnap.data() as Record<string, unknown>;
      return {
        ID_envio: String(raw.ID_envio ?? docSnap.id),
        Invitacion_codigo: String(raw.Invitacion_codigo ?? ''),
        Artista_ID: String(raw.Artista_ID ?? ''),
        Artista_nombre: String(raw.Artista_nombre ?? ''),
        Estado: String(raw.Estado ?? 'entrada') as EstadoCapturaInvitado,
        Nombre: String(raw.Nombre ?? ''),
        Correo: String(raw.Correo ?? ''),
        Telefono: String(raw.Telefono ?? ''),
        Edad: String(raw.Edad ?? ''),
        Mayor_de_edad: String(raw.Mayor_de_edad ?? ''),
        Ya_tatuado: String(raw.Ya_tatuado ?? ''),
        Cantidad_tatuajes: String(raw.Cantidad_tatuajes ?? ''),
        Modificaciones: String(raw.Modificaciones ?? ''),
        Estilo_interes: String(raw.Estilo_interes ?? ''),
        Estilo_interes_otro: String(raw.Estilo_interes_otro ?? ''),
        Tamano_ideal: String(raw.Tamano_ideal ?? ''),
        Bloque_I: String(raw.Bloque_I ?? ''),
        Bloque_II: String(raw.Bloque_II ?? ''),
        Bloque_III: String(raw.Bloque_III ?? ''),
        Bloque_IV: String(raw.Bloque_IV ?? ''),
        Matiz_III: String(raw.Matiz_III ?? ''),
        Intento_1: String(raw.Intento_1 ?? ''),
        Intento_2: String(raw.Intento_2 ?? ''),
        Categoria_verbalizacion: String(raw.Categoria_verbalizacion ?? ''),
        Arquetipo: String(raw.Arquetipo ?? ''),
        Estilo_recomendado: String(raw.Estilo_recomendado ?? ''),
        Fecha_tentativa: String(raw.Fecha_tentativa ?? ''),
        Zona: String(raw.Zona ?? ''),
        Idea: String(raw.Idea ?? ''),
        Presupuesto: String(raw.Presupuesto ?? ''),
        WhatsApp_abierto: Boolean(raw.WhatsApp_abierto),
        Actualizaciones:
          typeof raw.Actualizaciones === 'number' && Number.isFinite(raw.Actualizaciones)
            ? raw.Actualizaciones
            : 1,
        Creado_at: timestampAIso(raw.Creado_at),
        Actualizado_at: timestampAIso(raw.Actualizado_at),
        ...(typeof raw.Cliente_ID === 'string' && raw.Cliente_ID
          ? { Cliente_ID: raw.Cliente_ID }
          : {}),
        ...(typeof raw.Sesion_ID === 'string' && raw.Sesion_ID
          ? { Sesion_ID: raw.Sesion_ID }
          : {}),
      };
    });
    lista.sort((a, b) => {
      const ta = Date.parse(a.Actualizado_at || a.Creado_at || '') || 0;
      const tb = Date.parse(b.Actualizado_at || b.Creado_at || '') || 0;
      return tb - ta;
    });
    return lista;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, CAPTURAS_INVITADOS_COL);
  }
}

export async function obtenerCapturaInvitadoPorId(
  envioIdRaw: string,
): Promise<CapturaInvitado | null> {
  assertPanelStaffAuth();
  const limpio = (envioIdRaw ?? '').trim().toUpperCase();
  if (!CAPTURA_ENVIO_ID_REGEX.test(limpio)) {
    throw new Error('Ingresa un código válido con formato SOL-XXXXXXXXXXXX.');
  }
  const path = `${CAPTURAS_INVITADOS_COL}/${limpio}`;
  try {
    const docSnap = await getDoc(doc(db, CAPTURAS_INVITADOS_COL, limpio));
    if (!docSnap.exists()) return null;
    const raw = docSnap.data() as Record<string, unknown>;
    return {
      ID_envio: String(raw.ID_envio ?? docSnap.id),
      Invitacion_codigo: String(raw.Invitacion_codigo ?? ''),
      Artista_ID: String(raw.Artista_ID ?? ''),
      Artista_nombre: String(raw.Artista_nombre ?? ''),
      Estado: String(raw.Estado ?? 'entrada') as EstadoCapturaInvitado,
      Nombre: String(raw.Nombre ?? ''),
      Correo: String(raw.Correo ?? ''),
      Telefono: String(raw.Telefono ?? ''),
      Edad: String(raw.Edad ?? ''),
      Mayor_de_edad: String(raw.Mayor_de_edad ?? ''),
      Ya_tatuado: String(raw.Ya_tatuado ?? ''),
      Cantidad_tatuajes: String(raw.Cantidad_tatuajes ?? ''),
      Modificaciones: String(raw.Modificaciones ?? ''),
      Estilo_interes: String(raw.Estilo_interes ?? ''),
      Estilo_interes_otro: String(raw.Estilo_interes_otro ?? ''),
      Tamano_ideal: String(raw.Tamano_ideal ?? ''),
      Bloque_I: String(raw.Bloque_I ?? ''),
      Bloque_II: String(raw.Bloque_II ?? ''),
      Bloque_III: String(raw.Bloque_III ?? ''),
      Bloque_IV: String(raw.Bloque_IV ?? ''),
      Matiz_III: String(raw.Matiz_III ?? ''),
      Intento_1: String(raw.Intento_1 ?? ''),
      Intento_2: String(raw.Intento_2 ?? ''),
      Categoria_verbalizacion: String(raw.Categoria_verbalizacion ?? ''),
      Arquetipo: String(raw.Arquetipo ?? ''),
      Estilo_recomendado: String(raw.Estilo_recomendado ?? ''),
      Fecha_tentativa: String(raw.Fecha_tentativa ?? ''),
      Zona: String(raw.Zona ?? ''),
      Idea: String(raw.Idea ?? ''),
      Presupuesto: String(raw.Presupuesto ?? ''),
      WhatsApp_abierto: Boolean(raw.WhatsApp_abierto),
      Actualizaciones:
        typeof raw.Actualizaciones === 'number' && Number.isFinite(raw.Actualizaciones)
          ? raw.Actualizaciones
          : 1,
      Creado_at: timestampAIso(raw.Creado_at),
      Actualizado_at: timestampAIso(raw.Actualizado_at),
      ...(typeof raw.Cliente_ID === 'string' && raw.Cliente_ID
        ? { Cliente_ID: raw.Cliente_ID }
        : {}),
      ...(typeof raw.Sesion_ID === 'string' && raw.Sesion_ID
        ? { Sesion_ID: raw.Sesion_ID }
        : {}),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

const HORARIOS_ARTISTAS_COL = 'horarios_artistas';
const TURNOS_TRABAJO_COL = 'turnos_trabajo';
const FECHA_YMD_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const TURNO_ID_REGEX = /^TRN-[A-Z0-9]{8,20}$/;

function generarIdTurno(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let sufijo = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length; i += 1) {
      sufijo += chars[bytes[i] % chars.length];
    }
  } else {
    for (let i = 0; i < 12; i += 1) {
      sufijo += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return `TRN-${sufijo}`;
}

export async function obtenerHorarioArtista(
  artistaUid: string,
): Promise<HorarioArtista | null> {
  assertPanelStaffAuth();
  const uid = artistaUid.trim();
  if (!uid || !BLUEPRINT_LIMITS.ID_PATTERN.test(uid)) return null;
  const path = `${HORARIOS_ARTISTAS_COL}/${uid}`;
  try {
    const snap = await getDoc(doc(db, HORARIOS_ARTISTAS_COL, uid));
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    const dias = Array.isArray(raw.Dias_activos)
      ? Array.from(
          new Set(
            raw.Dias_activos.filter(
              (d): d is number => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6,
            ),
          ),
        ).sort((a, b) => a - b)
      : [0, 1, 2, 3, 4, 5];
    const inicio =
      typeof raw.Hora_inicio === 'string' && HORA_HHMM_REGEX.test(raw.Hora_inicio)
        ? raw.Hora_inicio
        : '10:00';
    const fin =
      typeof raw.Hora_fin === 'string' && HORA_HHMM_REGEX.test(raw.Hora_fin)
        ? raw.Hora_fin
        : '18:00';
    const estadoLaboral = sanitizarEstadoLaboral(raw.Estado_laboral) ?? 'activo';
    return {
      Artista_ID: uid,
      Dias_activos: dias,
      Hora_inicio: inicio,
      Hora_fin: fin,
      Sincronizar_invitacion: Boolean(raw.Sincronizar_invitacion),
      Estado_laboral: estadoLaboral,
      Actualizado_en: timestampAIso(raw.Actualizado_en),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function guardarHorarioArtista(
  horario: HorarioArtista,
): Promise<HorarioArtista> {
  assertPanelStaffAuth();
  const uid = horario.Artista_ID.trim();
  if (!uid || !BLUEPRINT_LIMITS.ID_PATTERN.test(uid)) {
    throw new Error('Identificador de artista inválido para guardar el horario.');
  }
  const inicio = horario.Hora_inicio.trim();
  const fin = horario.Hora_fin.trim();
  if (!HORA_HHMM_REGEX.test(inicio) || !HORA_HHMM_REGEX.test(fin)) {
    throw new Error('Ingresa horas válidas en formato HH:MM.');
  }
  const dias = Array.from(
    new Set(
      horario.Dias_activos.filter(
        (d) => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6,
      ),
    ),
  )
    .sort((a, b) => a - b)
    .slice(0, 7);
  const estadoLaboral: EstadoLaboralArtista =
    sanitizarEstadoLaboral(horario.Estado_laboral) ?? 'activo';

  const path = `${HORARIOS_ARTISTAS_COL}/${uid}`;
  try {
    await setDoc(doc(db, HORARIOS_ARTISTAS_COL, uid), {
      Artista_ID: uid,
      Dias_activos: dias,
      Hora_inicio: inicio,
      Hora_fin: fin,
      Sincronizar_invitacion: Boolean(horario.Sincronizar_invitacion),
      Estado_laboral: estadoLaboral,
      Actualizado_en: serverTimestamp(),
    });
    return {
      Artista_ID: uid,
      Dias_activos: dias,
      Hora_inicio: inicio,
      Hora_fin: fin,
      Sincronizar_invitacion: Boolean(horario.Sincronizar_invitacion),
      Estado_laboral: estadoLaboral,
      Actualizado_en: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function mapearTurnoDoc(id: string, raw: Record<string, unknown>): TurnoTrabajo {
  const finIso = timestampAIso(raw.Fin_at);
  return {
    ID_turno: String(raw.ID_turno ?? id),
    Artista_ID: String(raw.Artista_ID ?? ''),
    Fecha: String(raw.Fecha ?? ''),
    Inicio_at: timestampAIso(raw.Inicio_at),
    ...(finIso ? { Fin_at: finIso } : {}),
    Duracion_min:
      typeof raw.Duracion_min === 'number' && Number.isFinite(raw.Duracion_min)
        ? Math.max(0, Math.round(raw.Duracion_min))
        : 0,
    Estado:
      raw.Estado === 'finalizado' ? ('finalizado' as EstadoTurnoTrabajo) : ('activo' as EstadoTurnoTrabajo),
    Entradas_snapshot:
      typeof raw.Entradas_snapshot === 'number' && Number.isFinite(raw.Entradas_snapshot)
        ? Math.max(0, Math.round(raw.Entradas_snapshot))
        : 0,
    Arquetipos_snapshot:
      typeof raw.Arquetipos_snapshot === 'number' && Number.isFinite(raw.Arquetipos_snapshot)
        ? Math.max(0, Math.round(raw.Arquetipos_snapshot))
        : 0,
  };
}

export async function obtenerTurnosTrabajo(params: {
  esDueno: boolean;
  artistaUid: string;
}): Promise<TurnoTrabajo[]> {
  assertPanelStaffAuth();
  const uid = params.artistaUid.trim();
  const colRef = collection(db, TURNOS_TRABAJO_COL);
  if (!params.esDueno && !uid) return [];

  const q = params.esDueno
    ? uid && BLUEPRINT_LIMITS.ID_PATTERN.test(uid)
      ? query(colRef, where('Artista_ID', '==', uid), limit(60))
      : query(colRef, limit(60))
    : query(colRef, where('Artista_ID', '==', uid), limit(60));

  try {
    const snap = await getDocs(q);
    const lista = snap.docs.map((d) =>
      mapearTurnoDoc(d.id, d.data() as Record<string, unknown>),
    );
    lista.sort((a, b) => {
      const ta = Date.parse(a.Inicio_at || '') || 0;
      const tb = Date.parse(b.Inicio_at || '') || 0;
      return tb - ta;
    });
    return lista;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, TURNOS_TRABAJO_COL);
  }
}

export async function iniciarTurnoTrabajo(params: {
  artistaUid: string;
  fechaYmd: string;
  entradasSnapshot: number;
  arquetiposSnapshot: number;
}): Promise<TurnoTrabajo> {
  assertPanelStaffAuth();
  const uid = params.artistaUid.trim();
  if (!uid || !BLUEPRINT_LIMITS.ID_PATTERN.test(uid)) {
    throw new Error('Identificador de artista inválido.');
  }
  const fecha = params.fechaYmd.trim();
  if (!FECHA_YMD_REGEX.test(fecha)) {
    throw new Error('Fecha de turno inválida.');
  }
  const idTurno = generarIdTurno();
  const entradas = Math.max(0, Math.min(100000, Math.round(params.entradasSnapshot)));
  const arquetipos = Math.max(0, Math.min(100000, Math.round(params.arquetiposSnapshot)));
  const path = `${TURNOS_TRABAJO_COL}/${idTurno}`;
  try {
    await setDoc(doc(db, TURNOS_TRABAJO_COL, idTurno), {
      ID_turno: idTurno,
      Artista_ID: uid,
      Fecha: fecha,
      Inicio_at: serverTimestamp(),
      Duracion_min: 0,
      Estado: 'activo',
      Entradas_snapshot: entradas,
      Arquetipos_snapshot: arquetipos,
    });
    return {
      ID_turno: idTurno,
      Artista_ID: uid,
      Fecha: fecha,
      Inicio_at: new Date().toISOString(),
      Duracion_min: 0,
      Estado: 'activo',
      Entradas_snapshot: entradas,
      Arquetipos_snapshot: arquetipos,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function finalizarTurnoTrabajo(params: {
  turno: TurnoTrabajo;
  entradasSnapshot: number;
  arquetiposSnapshot: number;
}): Promise<TurnoTrabajo> {
  assertPanelStaffAuth();
  const idTurno = params.turno.ID_turno.trim().toUpperCase();
  if (!TURNO_ID_REGEX.test(idTurno)) {
    throw new Error('Identificador de turno inválido.');
  }
  const inicioMs = Date.parse(params.turno.Inicio_at || '') || Date.now();
  const ahoraMs = Date.now();
  const duracionMin = Math.max(
    1,
    Math.min(1440, Math.round((ahoraMs - inicioMs) / 60000)),
  );
  const entradas = Math.max(0, Math.min(100000, Math.round(params.entradasSnapshot)));
  const arquetipos = Math.max(0, Math.min(100000, Math.round(params.arquetiposSnapshot)));
  const path = `${TURNOS_TRABAJO_COL}/${idTurno}`;
  try {
    await updateDoc(doc(db, TURNOS_TRABAJO_COL, idTurno), {
      Fin_at: serverTimestamp(),
      Duracion_min: duracionMin,
      Estado: 'finalizado',
      Entradas_snapshot: entradas,
      Arquetipos_snapshot: arquetipos,
    });
    return {
      ...params.turno,
      Fin_at: new Date(ahoraMs).toISOString(),
      Duracion_min: duracionMin,
      Estado: 'finalizado',
      Entradas_snapshot: entradas,
      Arquetipos_snapshot: arquetipos,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function eliminarTurnoTrabajo(turnoId: string): Promise<void> {
  assertPanelStaffAuth();
  const limpio = turnoId.trim().toUpperCase();
  if (!TURNO_ID_REGEX.test(limpio)) {
    throw new Error('Identificador de turno inválido.');
  }
  const path = `${TURNOS_TRABAJO_COL}/${limpio}`;
  try {
    await deleteDoc(doc(db, TURNOS_TRABAJO_COL, limpio));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function iniciarSesionReal(sesion: Sesion): Promise<{
  Estado: 'En proceso';
  Hora_inicio_real: string;
  Historial_estados: HistorialEstadoItem[];
}> {
  assertPanelStaffAuth();
  const sesionId = sesion.ID_sesion.trim();
  if (!sesionId || !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) {
    throw new Error('Identificador de sesión inválido.');
  }
  const usuarioEmail =
    auth.currentUser?.emailVerified && auth.currentUser?.email
      ? recortar(auth.currentUser.email, BLUEPRINT_LIMITS.historialEstado.usuario)
      : '';
  const horaInicioReal = sesion.Hora_inicio_real?.trim() || new Date().toISOString();
  const path = `${SESIONES_COL}/${sesionId}`;
  try {
    const sesionRef = doc(db, SESIONES_COL, sesionId);
    const snap = await getDoc(sesionRef).catch(() => null);
    const actualRaw = snap?.exists() ? (snap.data() as Record<string, unknown>) : null;
    const estadoPrevio =
      actualRaw && typeof actualRaw.Estado === 'string'
        ? actualRaw.Estado.trim()
        : (sesion.Estado ?? '').trim();
    const historialBase =
      actualRaw && Array.isArray(actualRaw.Historial_estados)
        ? (actualRaw.Historial_estados as HistorialEstadoItem[])
        : sanitizarHistorialEstados(sesion.Historial_estados);
    const debeRegistrar = estadoPrevio !== 'En proceso' && Boolean(usuarioEmail);
    const historialFinal = debeRegistrar
      ? [
          ...historialBase,
          crearEntradaHistorialEstado('En proceso', usuarioEmail),
        ].slice(-BLUEPRINT_LIMITS.historialEstado.maxItems)
      : sanitizarHistorialEstados(historialBase);

    await updateDoc(sesionRef, {
      Estado: 'En proceso',
      Hora_inicio_real: horaInicioReal,
      ...(debeRegistrar ? { Historial_estados: historialFinal } : {}),
    });

    return {
      Estado: 'En proceso',
      Hora_inicio_real: horaInicioReal,
      Historial_estados: historialFinal,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cerrarSesionReal(params: {
  sesion: Sesion;
  materialUsado: MaterialUsadoItem[];
  materialPlaneado?: MaterialUsadoItem[];
  resultadoDiseno: ResultadoDisenoSesion;
  necesitaRetoque: boolean;
  notaClienteCierre: string;
  horaInicioReal?: string;
}): Promise<{
  Estado: 'Finalizada';
  Hora_inicio_real: string;
  Hora_cierre_real: string;
  Duracion_real_min: number | null;
  Material_usado: MaterialUsadoItem[];
  Material_planeado: MaterialUsadoItem[];
  Merma_resumen: ReturnType<typeof calcularMermaMaterial>['items'];
  Resultado_diseno: ResultadoDisenoSesion;
  Necesita_retoque: boolean;
  Nota_cliente_cierre: string;
  Historial_estados: HistorialEstadoItem[];
}> {
  assertPanelStaffAuth();
  const sesionId = params.sesion.ID_sesion.trim();
  if (!sesionId || !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) {
    throw new Error('Identificador de sesión inválido.');
  }
  const usuarioEmail =
    auth.currentUser?.emailVerified && auth.currentUser?.email
      ? recortar(auth.currentUser.email, BLUEPRINT_LIMITS.historialEstado.usuario)
      : '';
  const horaInicioReal =
    (params.horaInicioReal ?? params.sesion.Hora_inicio_real ?? '').trim() ||
    new Date().toISOString();
  const horaCierreReal = new Date().toISOString();
  const duracionRealMin = calcularDuracionRealMin(horaInicioReal, horaCierreReal);
  const materialUsadoLimpio = sanitizarMaterialUsado(params.materialUsado);
  const materialPlaneadoLimpio = sanitizarMaterialUsado(
    params.materialPlaneado ?? params.sesion.Material_planeado ?? [],
  );
  const mermaResumen = calcularMermaMaterial(
    materialPlaneadoLimpio,
    materialUsadoLimpio,
  ).items;
  const resultadoDiseno: ResultadoDisenoSesion =
    params.resultadoDiseno === 'Aprobado' ||
    params.resultadoDiseno === 'Pendiente de retoque'
      ? params.resultadoDiseno
      : '';
  const notaLimpia = recortar(
    params.notaClienteCierre,
    BLUEPRINT_LIMITS.sesion.Nota_cliente_cierre,
  );

  const path = `${SESIONES_COL}/${sesionId}`;
  try {
    const sesionRef = doc(db, SESIONES_COL, sesionId);
    const snap = await getDoc(sesionRef).catch(() => null);
    const actualRaw = snap?.exists() ? (snap.data() as Record<string, unknown>) : null;
    const estadoPrevio =
      actualRaw && typeof actualRaw.Estado === 'string'
        ? actualRaw.Estado.trim()
        : (params.sesion.Estado ?? '').trim();
    const historialBase =
      actualRaw && Array.isArray(actualRaw.Historial_estados)
        ? (actualRaw.Historial_estados as HistorialEstadoItem[])
        : sanitizarHistorialEstados(params.sesion.Historial_estados);
    const debeRegistrar = estadoPrevio !== 'Finalizada' && Boolean(usuarioEmail);
    const historialFinal = debeRegistrar
      ? [
          ...historialBase,
          crearEntradaHistorialEstado('Finalizada', usuarioEmail),
        ].slice(-BLUEPRINT_LIMITS.historialEstado.maxItems)
      : sanitizarHistorialEstados(historialBase);

    await updateDoc(sesionRef, {
      Estado: 'Finalizada',
      Hora_inicio_real: horaInicioReal,
      Hora_cierre_real: horaCierreReal,
      Duracion_real_min: duracionRealMin,
      Material_usado: materialUsadoLimpio,
      Material_planeado: materialPlaneadoLimpio,
      Merma_resumen: mermaResumen,
      Resultado_diseno: resultadoDiseno,
      Necesita_retoque: Boolean(params.necesitaRetoque),
      Nota_cliente_cierre: notaLimpia,
      ...(debeRegistrar ? { Historial_estados: historialFinal } : {}),
    });

    return {
      Estado: 'Finalizada',
      Hora_inicio_real: horaInicioReal,
      Hora_cierre_real: horaCierreReal,
      Duracion_real_min: duracionRealMin,
      Material_usado: materialUsadoLimpio,
      Material_planeado: materialPlaneadoLimpio,
      Merma_resumen: mermaResumen,
      Resultado_diseno: resultadoDiseno,
      Necesita_retoque: Boolean(params.necesitaRetoque),
      Nota_cliente_cierre: notaLimpia,
      Historial_estados: historialFinal,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Catálogo de servicios, promociones y flyers persistido en Firestore ---
