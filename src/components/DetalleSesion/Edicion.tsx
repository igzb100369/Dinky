import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatFechaHora, formatNumero } from '../../utils/formatoRegional';
import {
  calcularMermaMaterial,
  formatearDuracionMin,
} from '../../utils/flujoCliente';
import { useTranslation } from '../../i18n';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Calculator,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Copy,
  DollarSign,
  HelpCircle,
  History,
  Info,
  Lock,
  Mail,
  MessageCircle,
  Package,
  PenTool,
  Pill,
  Plus,
  RefreshCw,
  Ruler,
  Save,
  Scale,
  Send,
  ShieldAlert,
  Shuffle,
  Trash2,
  User,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { auth } from '../../firebase';
import {
  calcularConsistenciaValidacion,
  calcularDiagnosticoPiezas,
  obtenerPerfilArquetipo,
} from '../../engine/archetypeEngine';
import {
  actualizarSesion,
  crearSesion,
  descontarInventarioPorSesionFinalizada,
  eliminarSesion,
  enviarOProgramarRecordatorio48h,
  guardarDocumentosConsulta,
  guardarFirmaTatuadorSesion,
  guardarFotoCedulaCliente,
  migrarSesionAlLeer,
  obtenerItemsInventarioUnaVez,
  obtenerLogsSesion,
  obtenerMovimientosPorSesion,
  obtenerParametrosEstudio,
  obtenerRecetasInventarioUnaVez,
  type ResultadoDescuentoInventarioSesion,
  ResultadoNotificacionCorreo,
  sesionRequiereMigracionCamposLimpios,
} from '../../services/dinkyDb';
import {
  type Artista,
  BLOQUE_I_OPCIONES,
  BLOQUE_II_OPCIONES,
  BLOQUE_III_OPCIONES,
  BLOQUE_IV_OPCIONES,
  BLUEPRINT_LIMITS,
  CATEGORIAS_VERBALIZACION,
  Cliente,
  CONDICIONES_ABONO_TEXTO,
  CONFIRMACIONES_VERBALIZACION,
  CONSISTENCIA_PESO_OPCIONES,
  CONSISTENCIA_RITMO_OPCIONES,
  CONSISTENCIA_VACIO_OPCIONES,
  DETALLE_V_OPCIONES,
  ESTADOS_BOCETO_OPCIONES,
  ESTADOS_SESION,
  type HistorialEstadoItem,
  type InventarioItem,
  type MarcaCalidadRitual,
  type MaterialUsadoItem,
  METODOS_PAGO_OPCIONES,
  MONEDAS_SESION_OPCIONES,
  type MovimientoInventario,
  ORIGEN_V_OPCIONES,
  type OrigenesRitual,
  type OrigenRespuestaRitual,
  type ParametrosEstudio,
  PerfilEstudio,
  PiezaSesion,
  type RecetaInventario,
  Sesion,
  type SesionLogEntry,
  sesionTieneArquetipoPendienteDeAnalizar,
  TRANSFORMACION_V_OPCIONES,
  VerbalizacionGuiada,
} from '../../types/dinky';
import { CitaQrCard, construirUrlMiCita } from '../CitaQrCard';
import { LazyViewFallback } from '../LazyViewFallback';

import {
  fechaSugeridaDiagnostica,
  formatearFechaHoraLog,
  etiquetaCampoLog,
  colorPuntoEstado,
  CONECTORES_ESCENA_INTENTO_2,
  PASOS_VERBALIZACION_PANEL,
  crearPiezaVaciaDesdeSesion,
  DetalleSesionViewProps,
} from './helpers';


export const CedulaAutorCard = React.lazy(() =>
  import('../CedulaAutorCard').then((m) => ({ default: m.CedulaAutorCard })),
);
import {
  CompletarConsultaModal,
  FirmaDigitalCanvas,
  FotoCedulaCapture,
  type PayloadConsultaPresencial,
} from '../DocumentosConsultaFields';
import {
  detectarEsMenorDeEdad,
  obtenerCamposPendientesConsulta,
  sesionTieneCamposPendientesConsulta,
} from '../../utils/imagenConsulta';
import { RitualCartasSelector } from '../RitualCartasSelector';
import {
  BinderClip,
  DinkyMotionButton,
  EstadoMetalBadge,
  MetalBadge,
} from '../DinkyMotifs';
import { EstiloSelectField } from '../EstiloSelectField';
import {
  formatearResumenHorarioSesion,
  type ResultadoSyncGoogleCalendar,
  type SolicitudSyncGoogleCalendar,
} from '../GoogleCalendarConfirmModal';
import {
  actualizarNotasGenerales,
  MontoAcordadoField,
  obtenerNotasGenerales,
} from '../MontoAcordadoField';
import { RitualBloqueVModal, ValoresBloqueV } from '../RitualBloqueVModal';
import { TamanoSelectField } from '../TamanoSelectField';
import { TutorialSesionModal } from '../TutorialesModals';
import { ZonaSelectField } from '../ZonaSelectField';
import {
  obtenerMensajeCargaAleatorio,
  TONO_DINKY,
} from '../../utils/personalidadDinky';
import { obtenerAnalisisPresupuestoDeSesion } from '../../utils/presupuestoAnalisis';
import {
  AVISO_REFERENCIA_CULTURAL,
  BLOQUE_INTRODUCCIONES,
  elegirIdeaAleatoriaSegura,
  obtenerFraseSecundariaArquetipo,
  obtenerPersonalidadCarta,
  obtenerRecomendacionesArquetipo,
  PREGUNTA_BASE_VERBALIZACION_GUIA,
  SUGERENCIAS_VERBALIZACION_1,
} from '../../utils/narrativaRitual';
import {
  construirCorreoEnvioCedula,
  construirMensajeEnvioArquetipo,
  construirMensajeWhatsAppSesion,
  MENSAJE_SIN_TELEFONO_WHATSAPP,
} from '../../utils/perfilEstudioHelpers';
import {
  actualizarVerbalizacionEnNotas,
  calcularCalidadResultadoRitual,
  esRespuestaIndefinida,
  evaluarInconsistenciaVerbalizacion,
  extraerVerbalizacion,
  tieneOrigenesRegistrados,
} from '../../utils/verbalizacion';
import { evaluarSesionDiagnosticaQ2 } from '../../utils/diagnosticoSesionRegla';
import {
  formatearMonto,
  parsearMontoNumerico,
} from '../../utils/finanzasHelpers';
import {
  calcularComparacionTresVias,
  calcularPricingSesion,
  formatearDiferenciaPricing,
  formatearHorasPricing,
  formatearMontoPricing,
  indexarInventarioParaPricing,
  MENSAJE_FALTAN_DATOS_PRICING,
} from '../../utils/inventarioPricing';
import { MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO } from '../../services/googleCalendar';
import {
  extraerHoraDeSesion,
  fechaLocalHoyYYYYMMDD,
} from '../../utils/panelOperativo';
import { formatearTelefono } from '../../utils/telefono';

import type { DetalleSesionCtx } from './useDetalleSesion';
import { DetalleSesionCedulaAutorSection } from './CedulaAutor';
import { DetalleSesionConsistenciaSection } from './Consistencia';
import { DetalleSesionVerbalizacionSection } from './Verbalizacion';

export const DetalleSesionEdicionSection: React.FC<{ ctx: DetalleSesionCtx }> = ({ ctx }) => {
  const {
    comparacionTresVias,
    actualizarPiezaEnIndice,
    agendandoDiagnostica,
    agregarPiezaASesion,
    analisisPresupuesto,
    artistas,
    avisoCalendar,
    avisoCorreo,
    avisoDocumentos,
    avisoMaterialPlaneado,
    avisoMaterialUsado,
    avisoRecordatorio48h,
    avisoWhatsApp,
    bloquesVSeccionRef,
    calidadResultado,
    cargandoMovimientosSesion,
    cargandoPricing,
    cargarDatosPricing,
    cargarMovimientosSesion,
    claseTextoOrigen,
    clienteHizoRitual,
    clienteVinculado,
    codigoCita,
    codigoCitaActual,
    condicionesCopiadas,
    diagQ2,
    editandoFirmaAutor,
    enviandoRecordatorio48h,
    envioArquetipo,
    error,
    errorDiagnostica,
    errorMovimientosSesion,
    errorPricing,
    esDueno,
    esNoDefinido,
    estadoDiagnostica,
    estadoPendienteCambio,
    estadoSeccionRef,
    fechaDiagnostica,
    form,
    formatearOrigenEtiqueta,
    fraseSecundaria,
    googleCalendarConectado,
    grupoDineroAbierto,
    grupoSeguimientoAbierto,
    guardadoOk,
    guardando,
    guardandoFirmaAutor,
    guiaPreparacionConsulta,
    handleActualizarCantidadMaterial,
    handleActualizarCantidadMaterialPlaneado,
    handleActualizarFotoCedulaRapida,
    handleAgendarSesionDiagnostica,
    handleAgregarMaterialPlaneado,
    handleAgregarMaterialUsado,
    handleCambioEstado,
    handleConfirmarCambioEstado,
    handleEliminarMaterialPlaneado,
    handleEliminarMaterialUsado,
    handleEnviarRecordatorioAhora,
    handleGuardarCambios,
    handleGuardarFirmaTatuador,
    handleGuardarRitualBloqueV,
    handlePrellenarMaterialDesdeReceta,
    handlePrellenarPlaneadoDesdeReceta,
    horasEstimadasInput,
    inconsistencia,
    indicePricing,
    listaMaterialPlaneado,
    listaMaterialUsado,
    mensajeArquetipoCopiado,
    mostrarAgendarDiagnostica,
    mostrarSeccionBloquesV,
    motivoCambioEstado,
    motivoCambioFecha,
    motivoSesionDiagnostica,
    nuevoMaterialCantidad,
    nuevoMaterialItemId,
    nuevoMaterialPlaneadoCantidad,
    nuevoMaterialPlaneadoItemId,
    setNuevoMaterialPlaneadoCantidad,
    setNuevoMaterialPlaneadoItemId,
    onIrAIntegraciones,
    onSolicitarSyncGoogleCalendar,
    origenesRitual,
    pendienteAnalizarBloqueV,
    perfilEstudio,
    piezasEditables,
    presupuestoSeccionRef,
    pricingCargado,
    pricingItems,
    pricingParams,
    pricingSesion,
    quitarPiezaDeSesion,
    recomendacionConsulta,
    recomendacionesRef,
    requiereSesionDiagnostica,
    resaltarRecomendaciones,
    resultadoDescuento,
    resumenPiezasPreview,
    ritualAbierto,
    ritualSeccionRef,
    salidasSesion,
    sendgridConfigurado,
    sesion,
    sesionDiagnosticaCreada,
    setAvisoCalendar,
    setAvisoRecordatorio48h,
    setAvisoWhatsApp,
    setCondicionesCopiadas,
    setEditandoFirmaAutor,
    setErrorDiagnostica,
    setEstadoDiagnostica,
    setEstadoPendienteCambio,
    setFechaDiagnostica,
    setForm,
    setGrupoDineroAbierto,
    setGrupoSeguimientoAbierto,
    setHorasEstimadasInput,
    setMensajeArquetipoCopiado,
    setModalConsultaAbierto,
    setMostrarAgendarDiagnostica,
    setMostrarBloquesVManual,
    setMotivoCambioEstado,
    setMotivoCambioFecha,
    setNuevoMaterialCantidad,
    setNuevoMaterialItemId,
    setResultadoDescuento,
    setRitualAbierto,
    setUltimoEstadoCambiado,
    tonoCalidadResultado,
    ultimoEstadoCambiado,
    waCambioEstado,
    waConfirmacion,
    waRecordatorio24h,
  } = ctx;
  const { t, regionLocale } = useTranslation();
  const resumenMermaSesion = useMemo(
    () => calcularMermaMaterial(listaMaterialPlaneado, listaMaterialUsado),
    [listaMaterialPlaneado, listaMaterialUsado],
  );
  const tieneDatosCierreReal = Boolean(
    form &&
      (form.Hora_inicio_real ||
        form.Hora_cierre_real ||
        (form.Duracion_real_min !== null && form.Duracion_real_min !== undefined) ||
        form.Resultado_diseno ||
        (form.Necesita_retoque !== null && form.Necesita_retoque !== undefined) ||
        form.Nota_cliente_cierre),
  );
  if (!form || !sesion) return null;
  return (
    <>
      {/* Flujo de estado y datos del cliente */}
      <section
        id="detalle-estado-seccion"
        ref={estadoSeccionRef}
        className="no-print dinky-paper-sheet p-3.5 sm:p-6 space-y-4 sm:space-y-5 scroll-mt-6 min-w-0"
      >
        <BinderClip />
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[var(--color-texto-oscuro-suave)]">Cliente vinculado</span>
              <EstadoMetalBadge estado={form.Estado} />
            </div>
            <h2 className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)] mt-0.5">
              {clienteVinculado?.Nombre || form.Correo_cliente}
            </h2>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
              {clienteVinculado
                ? `Tel: ${formatearTelefono(clienteVinculado.Teléfono) || '—'} · Cédula: ${clienteVinculado.Nro_cedula || '—'} · Alergias: ${clienteVinculado.Alergias || 'Sin alergias declaradas'}`
                : form.Correo_cliente}
            </p>
            {(!esNoDefinido || calidadResultado) && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-heading uppercase tracking-wider font-semibold text-[var(--color-acento-secundario)]">
                  Arquetipo: {form.Arquetipo || 'No definido'}
                </span>
                {calidadResultado && (
                  <>
                    <span aria-hidden="true" className="text-[var(--color-texto-oscuro-suave)]">
                      ·
                    </span>
                    <MetalBadge
                      label={calidadResultado}
                      tono={tonoCalidadResultado as "neutral" | "ok" | "alerta" | "critico" | "cobre"}
                    />
                    {guiaPreparacionConsulta && (
                      <span className="text-[var(--color-texto-oscuro-suave)]">
                        {guiaPreparacionConsulta}
                      </span>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {ESTADOS_SESION.map((est) => {
                const activo = form.Estado === est;
                const seleccionadoCambio = estadoPendienteCambio === est;
                return (
                  <DinkyMotionButton
                    key={est}
                    type="button"
                    disabled={guardando}
                    onClick={() => handleCambioEstado(est)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-[4px] border transition-colors whitespace-nowrap ${
                      activo
                        ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] border-[var(--color-texto-oscuro)]'
                        : seleccionadoCambio
                          ? 'bg-[var(--color-papel)] text-[var(--color-texto-oscuro)] border-[var(--color-acento-secundario)]'
                          : 'bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro-suave)] border-[var(--color-texto-oscuro)]/20 hover:text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel)]'
                    }`}
                  >
                    {est}
                  </DinkyMotionButton>
                );
              })}
            </div>
            {estadoPendienteCambio && (
              <div className="p-3 dinky-paper-inset border border-[var(--color-acento-secundario)]/35 rounded-[4px] space-y-2">
                <div className="text-xs font-medium text-[var(--color-texto-oscuro)]">
                  Cambiar estado: <span className="text-[var(--color-texto-oscuro-suave)]">{form.Estado}</span>{' '}
                  <span aria-hidden="true" className="text-[var(--color-acento-secundario)]">
                    →
                  </span>{' '}
                  <span className="font-semibold text-[var(--color-acento-secundario)]">
                    {estadoPendienteCambio}
                  </span>
                </div>
                {estadoPendienteCambio === 'Finalizada' && (
                  <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                    Al confirmar, se descontarán automáticamente del inventario los materiales de la receta del estilo actual.
                  </p>
                )}
                {form.Estado === 'Finalizada' &&
                  estadoPendienteCambio !== 'Finalizada' && (
                    <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      El descuento de inventario no se revierte automáticamente. Si necesitas corregirlo, crea un movimiento de tipo Ajuste manualmente.
                    </p>
                  )}
                {estadoPendienteCambio === 'Confirmada' && (
                  <p
                    className={`text-[11px] ${
                      googleCalendarConectado
                        ? 'text-[var(--color-texto-oscuro-suave)]'
                        : 'text-[var(--color-advertencia)]'
                    }`}
                  >
                    {googleCalendarConectado
                      ? (sesion.Google_calendar_event_id ?? '').trim()
                        ? 'Tras guardar, te pediremos confirmar la actualización del evento vinculado en Google Calendar.'
                        : 'Tras guardar, te pediremos confirmar la creación del evento en Google Calendar.'
                      : MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO}
                  </p>
                )}
                {estadoPendienteCambio === 'Cancelada' &&
                  Boolean((sesion.Google_calendar_event_id ?? '').trim()) && (
                    <p
                      className={`text-[11px] ${
                        googleCalendarConectado
                          ? 'text-[var(--color-texto-oscuro-suave)]'
                          : 'text-[var(--color-advertencia)]'
                      }`}
                    >
                      {googleCalendarConectado
                        ? 'Tras guardar, te pediremos confirmar la eliminación del evento vinculado en Google Calendar.'
                        : MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO}
                    </p>
                  )}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.log.Motivo}
                    value={motivoCambioEstado}
                    onChange={(e) => setMotivoCambioEstado(e.target.value)}
                    placeholder="Motivo del cambio (opcional)"
                    aria-label="Motivo del cambio de estado"
                    className="dinky-input-paper flex-1 px-2.5 py-1.5 text-xs"
                  />
                  <div className="flex items-center gap-1.5 shrink-0">
                    <DinkyMotionButton
                      type="button"
                      disabled={guardando}
                      onClick={() => void handleConfirmarCambioEstado()}
                      className="px-3 py-1.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] disabled:opacity-60 whitespace-nowrap"
                    >
                      {guardando ? 'Guardando...' : 'Confirmar'}
                    </DinkyMotionButton>
                    <button
                      type="button"
                      disabled={guardando}
                      onClick={() => {
                        setEstadoPendienteCambio(null);
                        setMotivoCambioEstado('');
                      }}
                      className="px-2.5 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-white/80 text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] rounded-[4px] whitespace-nowrap"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* WSP.1 — Acciones rápidas de WhatsApp (Confirmación, Recordatorio 24h y Cambio de estado) */}
        <div className="no-print space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {waConfirmacion.whatsappUrl ? (
              <a
                href={waConfirmacion.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setAvisoWhatsApp(null)}
                className="px-3.5 py-1.5 border border-[var(--color-exito)]/40 bg-[var(--color-exito)] hover:bg-[var(--color-exito-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Enviar WhatsApp
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setAvisoWhatsApp(MENSAJE_SIN_TELEFONO_WHATSAPP)}
                className="px-3.5 py-1.5 border border-[var(--color-exito)]/35 bg-[var(--color-exito-fondo)] hover:bg-[var(--color-exito-borde)] text-[var(--color-exito)] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Enviar WhatsApp
              </button>
            )}

            {waRecordatorio24h.whatsappUrl ? (
              <a
                href={waRecordatorio24h.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setAvisoWhatsApp(null)}
                className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Bell className="w-3.5 h-3.5 text-[var(--color-exito)]" aria-hidden="true" />
                Recordatorio 24h (WhatsApp)
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setAvisoWhatsApp(MENSAJE_SIN_TELEFONO_WHATSAPP)}
                className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Bell className="w-3.5 h-3.5 text-[var(--color-exito)]" aria-hidden="true" />
                Recordatorio 24h (WhatsApp)
              </button>
            )}

            {waCambioEstado.whatsappUrl ? (
              <a
                href={waCambioEstado.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setAvisoWhatsApp(null)}
                className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[var(--color-exito)]" aria-hidden="true" />
                Avisar estado ({form.Estado})
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setAvisoWhatsApp(MENSAJE_SIN_TELEFONO_WHATSAPP)}
                className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[var(--color-exito)]" aria-hidden="true" />
                Avisar estado ({form.Estado})
              </button>
            )}

            <span className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
              Abre WhatsApp (<span className="font-mono">wa.me</span>) con el mensaje listo para enviar.
            </span>
          </div>

          {ultimoEstadoCambiado && (
            <div
              role="status"
              className="p-3 rounded-[4px] border border-[var(--color-exito-borde)] bg-[var(--color-exito-fondo)] text-xs text-[var(--color-exito)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            >
              <span>
                Estado actualizado a <strong>{ultimoEstadoCambiado}</strong>. ¿Quieres avisar al cliente por WhatsApp?
              </span>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {waCambioEstado.whatsappUrl ? (
                  <a
                    href={waCambioEstado.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setAvisoWhatsApp(null)}
                    className="px-3 py-1.5 bg-[var(--color-exito)] hover:bg-[var(--color-exito-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    Enviar cambio por WhatsApp
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setAvisoWhatsApp(MENSAJE_SIN_TELEFONO_WHATSAPP)
                    }
                    className="px-3 py-1.5 bg-[var(--color-exito)] hover:bg-[var(--color-exito-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    Enviar cambio por WhatsApp
                  </button>
                )}
                {ultimoEstadoCambiado === 'Confirmada' &&
                  (waConfirmacion.whatsappUrl ? (
                    <a
                      href={waConfirmacion.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setAvisoWhatsApp(null)}
                      className="px-3 py-1.5 border border-[var(--color-exito)]/40 bg-white hover:bg-[var(--color-exito-borde)] text-[var(--color-exito)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      Confirmación de cita
                    </a>
                  ) : null)}
                <button
                  type="button"
                  onClick={() => setUltimoEstadoCambiado(null)}
                  className="text-[11px] underline hover:opacity-80 whitespace-nowrap"
                >
                  Ocultar
                </button>
              </div>
            </div>
          )}

          {avisoWhatsApp && (
            <div
              role="alert"
              className="p-3 rounded-[4px] border border-[var(--color-advertencia-media)] bg-[var(--color-advertencia-fondo)] text-xs text-[var(--color-advertencia)] flex items-center justify-between gap-3"
            >
              <span className="font-medium">{avisoWhatsApp}</span>
              <button
                type="button"
                onClick={() => setAvisoWhatsApp(null)}
                className="underline whitespace-nowrap hover:opacity-80"
              >
                Cerrar
              </button>
            </div>
          )}
        </div>

        {resultadoDescuento && (
          <div
            role={
              resultadoDescuento.estado === 'completado' ||
              resultadoDescuento.estado === 'ya_descontado'
                ? 'status'
                : 'alert'
            }
            className={`no-print p-3.5 rounded-[4px] border text-xs flex items-start justify-between gap-3 ${
              resultadoDescuento.estado === 'completado'
                ? 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)] text-[var(--color-exito)]'
                : resultadoDescuento.estado === 'error'
                  ? 'bg-[var(--color-error-fondo)] border-[var(--color-error-borde)] text-[var(--color-error)]'
                  : 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-media)] text-[var(--color-advertencia)]'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0 space-y-0">
              {resultadoDescuento.estado === 'completado' ? (
                <CheckCircle2
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              ) : (
                <AlertTriangle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              <div className="space-y-1 min-w-0">
                {resultadoDescuento.estado === 'sin_receta' && (
                  <p className="font-medium">
                    {resultadoDescuento.mensajeSinReceta ||
                      'Este estilo no tiene receta definida. No se descontó material.'}
                  </p>
                )}

                {resultadoDescuento.estado === 'ya_descontado' && (
                  <p className="font-medium">
                    El material de esta sesión ya había sido descontado anteriormente. Si necesitas ajustar el stock, crea un movimiento de tipo Ajuste manualmente en Inventario.
                  </p>
                )}

                {resultadoDescuento.descontados.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {resultadoDescuento.estado === 'completado'
                        ? 'Material descontado del inventario al finalizar la sesión:'
                        : 'Se descontaron los siguientes ítems disponibles:'}
                    </p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {resultadoDescuento.descontados.map((item) => (
                        <li key={item.movimientoId}>
                          <span className="font-medium">{item.nombre}</span>:{' '}
                          <span className="font-mono tabular-nums">
                            −
                            {formatNumero(item.cantidad, regionLocale, {
                              maximumFractionDigits: 4,
                            })}
                            {item.unidad ? ` ${item.unidad}` : ''}
                          </span>
                          {item.unidadesDistintas
                            ? ' (revisar unidad entre receta y stock)'
                            : ''}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {resultadoDescuento.insuficientes.length > 0 && (
                  <ul className="space-y-0.5">
                    {resultadoDescuento.insuficientes.map((ins) => (
                      <li key={ins.itemId} className="font-medium">
                        {ins.mensaje}
                      </li>
                    ))}
                  </ul>
                )}

                {resultadoDescuento.errores.length > 0 && (
                  <ul className="space-y-0.5">
                    {resultadoDescuento.errores.map((msg, idx) => (
                      <li key={`${idx}-${msg}`}>{msg}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setResultadoDescuento(null)}
              aria-label="Cerrar aviso de inventario"
              className="p-1 rounded hover:bg-black/5 shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {codigoCitaActual && (
          <CitaQrCard
            sesionId={form.ID_sesion}
            codigoCita={codigoCitaActual}
            compact
            telefonoCliente={clienteVinculado?.['Teléfono'] ?? ''}
            nombreCliente={clienteVinculado?.Nombre ?? ''}
            arquetipo={form.Arquetipo}
            nombreTatuador={perfilEstudio?.nombreTatuador ?? ''}
          />
        )}

        {esNoDefinido && (
          <div className="p-4 dinky-paper-inset rounded-[4px] flex items-start gap-3">
            <Info className="w-5 h-5 text-[var(--color-texto-oscuro-suave)] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm text-[var(--color-texto-oscuro-suave)]">
              Falta al menos uno de los cuatro bloques (I, II, III o IV). El arquetipo es{' '}
              <strong className="text-[var(--color-texto-oscuro)]">No definido</strong> y los 6 campos calculados
              permanecen vacíos hasta completar los 4 bloques.
            </div>
          </div>
        )}

        {pendienteAnalizarBloqueV && (
          <div
            role="status"
            className="p-4 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="w-5 h-5 text-[var(--color-advertencia)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-[var(--color-advertencia)]">
                Arquetipo pendiente de analizar. Este cliente hizo el descubrimiento. Completa los bloques V en la sesión.
              </p>
            </div>
            <DinkyMotionButton
              type="button"
              onClick={() => setRitualAbierto(true)}
              className="px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              Completar ritual
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </DinkyMotionButton>
          </div>
        )}

        {inconsistencia.tipo !== 'ninguna' && (
          <div
            role="status"
            className="p-4 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] flex items-start gap-3"
          >
            <AlertTriangle
              className="w-5 h-5 text-[var(--color-error)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-[var(--color-error)]">
              {inconsistencia.mensaje}
            </p>
          </div>
        )}
      </section>

      {/* NAV.6 — GRUPO 2: RITUAL Y CÉDULA */}
      <div className="no-print flex items-center gap-3 pt-3 pb-0.5 border-b border-[var(--color-borde)]/35">
        <span className="text-[11px] font-heading font-semibold uppercase tracking-[0.16em] text-[var(--color-acento)]">
          Ritual y cédula
        </span>
        <span className="text-[11px] text-[var(--color-texto-claro-suave)]">
          Recomendaciones, Cédula de Autor, ritual de cartas y verbalización
        </span>
      </div>

      {clienteHizoRitual && (
      <section
        id="recomendaciones-consulta"
        ref={recomendacionesRef}
        tabIndex={-1}
        className={`no-print dinky-paper-sheet p-3.5 sm:p-5 space-y-4 scroll-mt-6 focus:outline-none transition-shadow min-w-0 ${
          resaltarRecomendaciones ? 'ring-2 ring-[var(--color-advertencia-media)]/80' : ''
        }`}
      >
        <BinderClip />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
          <div>
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              Recomendaciones de consulta
            </h3>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
              Guía cultural y criterio de preparación para el tatuador antes de diseñar.
            </p>
          </div>
          {recomendacionConsulta && (
            <span className="text-xs font-medium text-[var(--color-texto-oscuro-suave)]">
              Etapa emocional:{' '}
              <strong className="text-[var(--color-texto-oscuro)]">
                {recomendacionConsulta.etapaEmocional}
              </strong>
            </span>
          )}
        </div>

        <dl className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
          <div>
            <dt className="text-xs font-medium text-[var(--color-texto-oscuro-suave)]">
              Enfoque de consulta
            </dt>
            <dd className="text-[var(--color-texto-oscuro)] mt-1 leading-relaxed">
              {recomendacionConsulta
                ? recomendacionConsulta.enfoqueConsulta
                : 'Completar los 4 bloques del ritual en consulta para revelar el arquetipo y definir el tema central.'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--color-texto-oscuro-suave)]">
              Tradición de referencia
            </dt>
            <dd className="text-[var(--color-acento-secundario)] font-semibold mt-1 leading-relaxed">
              {recomendacionConsulta
                ? recomendacionConsulta.tradicion
                : 'Pendiente de definir arquetipo'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--color-texto-oscuro-suave)]">
              Sesión diagnóstica
            </dt>
            <dd className="mt-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <MetalBadge
                  label={requiereSesionDiagnostica ? 'Sí' : 'No'}
                  tono={requiereSesionDiagnostica ? 'alerta' : 'ok'}
                />
                {requiereSesionDiagnostica && !mostrarAgendarDiagnostica && (
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setErrorDiagnostica(null);
                      setMostrarAgendarDiagnostica(true);
                    }}
                    className="px-2.5 py-1 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-[11px] font-semibold rounded-[4px] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <Calendar className="w-3 h-3 text-[var(--color-acento)]" aria-hidden="true" />
                    Agendar sesión diagnóstica
                  </DinkyMotionButton>
                )}
              </div>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                {motivoSesionDiagnostica}
              </p>
              {diagQ2.requiere && (
                <p className="text-[11px] text-[var(--color-advertencia)] bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)]/50 rounded-[4px] px-2.5 py-1.5 leading-relaxed">
                  {diagQ2.mensajeCliente}
                </p>
              )}
              {sesionDiagnosticaCreada && (
                <div
                  role="status"
                  className="p-2.5 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] text-xs text-[var(--color-exito)] space-y-0.5"
                >
                  <div className="font-semibold">
                    Sesión diagnóstica agendada ({sesionDiagnosticaCreada.ID_sesion})
                  </div>
                  <div className="font-mono text-[11px]">
                    Fecha: {sesionDiagnosticaCreada.Fecha_sesión}
                    {sesionDiagnosticaCreada.Codigo_cita
                      ? ` · Código: ${sesionDiagnosticaCreada.Codigo_cita}`
                      : ''}
                  </div>
                </div>
              )}
            </dd>
          </div>
        </dl>

        <div className="border-t border-[var(--color-texto-oscuro)]/12 pt-3 space-y-2">
          <p className="text-xs text-[var(--color-texto-oscuro-suave)] bg-[var(--color-papel-claro)]/85 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] px-3 py-2 leading-relaxed">
            {AVISO_REFERENCIA_CULTURAL}
          </p>
          <p className="text-xs text-[var(--color-texto-oscuro-suave)] italic">
            El cliente vio esta recomendación narrativa en la revelación.
          </p>
        </div>

        {mostrarAgendarDiagnostica && (
          <form
            onSubmit={handleAgendarSesionDiagnostica}
            className="p-4 dinky-paper-inset rounded-[4px] space-y-3 border border-[var(--color-texto-oscuro)]/20"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                Agendar sesión diagnóstica adicional
              </div>
              <button
                type="button"
                onClick={() => setMostrarAgendarDiagnostica(false)}
                className="text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]"
              >
                Cancelar
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  Fecha de sesión diagnóstica *
                </label>
                <input
                  type="date"
                  required
                  value={fechaDiagnostica}
                  onChange={(e) => setFechaDiagnostica(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-xs font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  Estado inicial
                </label>
                <select
                  value={estadoDiagnostica}
                  onChange={(e) =>
                    setEstadoDiagnostica(
                      e.target.value as 'Pendiente' | 'Confirmada',
                    )
                  }
                  className="dinky-input-paper w-full px-3 py-2 text-xs"
                >
                  <option value="Pendiente">Pendiente</option>
                  <option value="Confirmada">Confirmada</option>
                </select>
              </div>
              <DinkyMotionButton
                type="submit"
                disabled={agendandoDiagnostica}
                className="px-4 py-2 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {agendandoDiagnostica
                  ? 'Agendando...'
                  : 'Confirmar sesión diagnóstica'}
              </DinkyMotionButton>
            </div>
            {errorDiagnostica && (
              <div className="p-2.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
                {errorDiagnostica}
              </div>
            )}
          </form>
        )}
      </section>
      )}

      <RitualBloqueVModal
        abierto={ritualAbierto}
        nombreCliente={clienteVinculado?.Nombre || form.Correo_cliente}
        sesionId={form.ID_sesion}
        valoresIniciales={{
          Detalle_V: form.Detalle_V,
          Origen_V: form.Origen_V,
          Transformación_V: form.Transformación_V,
          Nombre_V: form.Nombre_V,
        }}
        guardando={guardando}
        onCerrar={() => setRitualAbierto(false)}
        onGuardar={handleGuardarRitualBloqueV}
      />

      {!esNoDefinido && envioArquetipo && (
        <section className="no-print dinky-paper-sheet p-3.5 sm:p-5 space-y-3 min-w-0">
          <BinderClip />
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                  Enviar arquetipo al cliente (correo / WhatsApp)
                </h3>
                {!form.Fecha_sesión && (
                  <MetalBadge label="Sin fecha · Envío manual" tono="alerta" />
                )}
              </div>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
                Incluye su arquetipo, frases, recomendación y la firma del perfil del estudio.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <DinkyMotionButton
                type="button"
                onClick={() => {
                  void navigator.clipboard
                    ?.writeText(envioArquetipo.cuerpo)
                    .then(() => setMensajeArquetipoCopiado(true))
                    .catch(() => {});
                }}
                className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] rounded-[4px] text-xs font-medium text-[var(--color-texto-oscuro)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {mensajeArquetipoCopiado ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--color-exito)]" aria-hidden="true" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copiar mensaje
                  </>
                )}
              </DinkyMotionButton>
              <a
                href={envioArquetipo.mailtoUrl}
                className="px-3 py-1.5 border border-[var(--color-texto-oscuro)] bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] hover:bg-[var(--color-superficie-oscura)] rounded-[4px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                Abrir correo
              </a>
              {envioArquetipo.whatsappUrl && (
                <a
                  href={envioArquetipo.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] text-[var(--color-texto-oscuro)] rounded-[4px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  WhatsApp
                </a>
              )}
            </div>
          </div>
          <pre className="p-3.5 dinky-paper-inset rounded-[4px] text-xs text-[var(--color-texto-oscuro)] font-sans whitespace-pre-wrap leading-relaxed">
            {envioArquetipo.cuerpo}
          </pre>
        </section>
      )}

      {/* CONS.1 — Documentos y firmas */}
      <section
        id="detalle-documentos-firmas"
        className="no-print dinky-paper-sheet p-3.5 sm:p-6 space-y-4 min-w-0"
      >
        <BinderClip align="right" />
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
          <div>
            <h3 className="font-heading text-base font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
              Documentos y firmas
            </h3>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
              Fotos de cédula del cliente y firmas digitales registradas en consulta.
            </p>
          </div>
          {clienteVinculado && (
            <DinkyMotionButton
              type="button"
              onClick={() => setModalConsultaAbierto(true)}
              className="px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] whitespace-nowrap"
            >
              Completar en consulta
            </DinkyMotionButton>
          )}
        </div>

        {avisoDocumentos && (
          <div
            role={avisoDocumentos.tipo === 'error' ? 'alert' : 'status'}
            className={`px-3.5 py-2.5 rounded-[4px] text-xs border ${
              avisoDocumentos.tipo === 'error'
                ? 'bg-[var(--color-error-fondo)] border-[var(--color-error-borde)] text-[var(--color-error)]'
                : 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)] text-[var(--color-exito)]'
            }`}
          >
            {avisoDocumentos.mensaje}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FotoCedulaCapture
            id="detalle-cedula-frontal"
            label="Foto de cédula (frontal)"
            value={clienteVinculado?.Foto_cedula_frontal || ''}
            onChange={(url) => void handleActualizarFotoCedulaRapida('frontal', url)}
            disabled={!clienteVinculado}
          />
          <FotoCedulaCapture
            id="detalle-cedula-trasera"
            label="Foto de cédula (trasera)"
            value={clienteVinculado?.Foto_cedula_trasera || ''}
            onChange={(url) => void handleActualizarFotoCedulaRapida('trasera', url)}
            disabled={!clienteVinculado}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3.5 dinky-paper-inset rounded-[4px] space-y-2">
            <div className="text-xs font-semibold text-[var(--color-texto-oscuro)]">Firma del cliente</div>
            {form.Firma_cliente ? (
              <div className="bg-white border border-[var(--color-texto-oscuro)]/20 rounded-[4px] p-2 flex items-center justify-center">
                <img
                  src={form.Firma_cliente}
                  alt="Firma del cliente"
                  className="max-h-24 w-auto object-contain"
                />
              </div>
            ) : (
              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">Sin firma registrada.</p>
            )}
          </div>

          <div className="p-3.5 dinky-paper-inset rounded-[4px] space-y-2">
            <div className="text-xs font-semibold text-[var(--color-texto-oscuro)]">
              Firma del tutor {detectarEsMenorDeEdad(clienteVinculado, form) ? '*' : '(si aplica)'}
            </div>
            {form.Firma_tutor ? (
              <div className="bg-white border border-[var(--color-texto-oscuro)]/20 rounded-[4px] p-2 flex items-center justify-center">
                <img
                  src={form.Firma_tutor}
                  alt="Firma del tutor"
                  className="max-h-24 w-auto object-contain"
                />
              </div>
            ) : (
              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                {detectarEsMenorDeEdad(clienteVinculado, form)
                  ? 'Pendiente: cliente menor de edad.'
                  : 'No requerida (mayor de edad).'}
              </p>
            )}
          </div>

          <div className="p-3.5 dinky-paper-inset rounded-[4px] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[var(--color-texto-oscuro)]">
                Firma del tatuador (opcional)
              </div>
              <button
                type="button"
                onClick={() => setEditandoFirmaAutor((v) => !v)}
                className="text-[11px] font-medium text-[var(--color-acento-secundario)] hover:underline whitespace-nowrap"
              >
                {editandoFirmaAutor ? 'Cerrar' : form.Firma_tatuador ? 'Cambiar' : 'Firmar'}
              </button>
            </div>
            {form.Firma_tatuador && !editandoFirmaAutor ? (
              <div className="bg-white border border-[var(--color-texto-oscuro)]/20 rounded-[4px] p-2 flex items-center justify-center">
                <img
                  src={form.Firma_tatuador}
                  alt="Firma del tatuador"
                  className="max-h-24 w-auto object-contain"
                />
              </div>
            ) : !editandoFirmaAutor ? (
              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                Opcional. Se mostrará en la Cédula de Autor.
              </p>
            ) : null}
          </div>
        </div>

        {editandoFirmaAutor && (
          <FirmaDigitalCanvas
            label="Firma digital del tatuador (Cédula de Autor)"
            value={form.Firma_tatuador || ''}
            onChange={(url) => void handleGuardarFirmaTatuador(url)}
            disabled={guardandoFirmaAutor}
          />
        )}
      </section>
      <DetalleSesionCedulaAutorSection ctx={ctx} />
      {/* Edición de los 28 campos (campos 22-28 siempre calculados en backend) */}
      <form
        ref={ritualSeccionRef}
        onSubmit={handleGuardarCambios}
        className="no-print dinky-paper-sheet p-3.5 sm:p-6 space-y-4 sm:space-y-6 scroll-mt-6 min-w-0"
      >
        <BinderClip />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
          <div>
            <h3 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              Ritual de cartas y edición operativa
            </h3>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
              Los valores del diagnóstico no se editan manualmente; se recalculan en el servidor al guardar.
            </p>
          </div>
          <DinkyMotionButton
            type="submit"
            disabled={guardando}
            className="px-4 py-2 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            {guardando ? 'Recalculando...' : 'Guardar y recalcular'}
          </DinkyMotionButton>
        </div>

        {guardadoOk && (
          <div className="p-3 dinky-paper-inset rounded-[4px] text-xs text-[var(--color-texto-oscuro)] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />
            <span>{TONO_DINKY.guardado} Sesión actualizada y diagnóstico recalculado.</span>
          </div>
        )}

        {avisoCorreo?.mensaje && (
          <div
            className={`p-3 border rounded-[4px] text-xs ${
              avisoCorreo.enviado
                ? 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)] text-[var(--color-exito)]'
                : 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-media)] text-[var(--color-advertencia)]'
            }`}
          >
            {avisoCorreo.mensaje}
          </div>
        )}

        {avisoCalendar && (
          <div
            role={avisoCalendar.tipo === 'ok' ? 'status' : 'alert'}
            className={`p-3 border rounded-[4px] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
              avisoCalendar.tipo === 'ok'
                ? 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)] text-[var(--color-exito)]'
                : avisoCalendar.tipo === 'error'
                  ? 'bg-[var(--color-error-fondo)] border-[var(--color-error-borde)] text-[var(--color-error)]'
                  : 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-media)] text-[var(--color-advertencia)]'
            }`}
          >
            <span>{avisoCalendar.texto}</span>
            {avisoCalendar.requiereReconectar && onIrAIntegraciones && (
              <button
                type="button"
                onClick={onIrAIntegraciones}
                className="self-start sm:self-auto font-semibold underline whitespace-nowrap hover:opacity-80"
              >
                Ir a Integraciones
              </button>
            )}
          </div>
        )}

        {error && (
          <div className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2 lg:col-span-4">
            <RitualCartasSelector
              sesionKey={sesion.ID_sesion}
              bloques={{
                Bloque_I: form.Bloque_I,
                Bloque_II: form.Bloque_II,
                Bloque_III: form.Bloque_III,
                Bloque_IV: form.Bloque_IV,
              }}
              origenes={{
                Bloque_I: origenesRitual.Bloque_I,
                Bloque_II: origenesRitual.Bloque_II,
                Bloque_III: origenesRitual.Bloque_III,
                Bloque_IV: origenesRitual.Bloque_IV,
              }}
              formatearOrigenEtiqueta={formatearOrigenEtiqueta}
              claseTextoOrigen={claseTextoOrigen}
              onChangeBloque={(campo, valor) =>
                actualizarPiezaEnIndice(0, { [campo]: valor })
              }
            />
          </div>

          {!esNoDefinido && (form.Frase_autor || fraseSecundaria || calidadResultado) && (
            <div className="sm:col-span-2 lg:col-span-4 p-4 dinky-paper-inset rounded-[4px] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                  Frases del arquetipo · {form.Arquetipo}
                </div>
                {calidadResultado && (
                  <MetalBadge
                    label={calidadResultado}
                    tono={tonoCalidadResultado as "neutral" | "ok" | "alerta" | "critico" | "cobre"}
                  />
                )}
              </div>
              {form.Frase_autor && (
                <p className="text-xs sm:text-sm italic text-[var(--color-texto-oscuro)] leading-relaxed">
                  {form.Frase_autor}
                </p>
              )}
              {fraseSecundaria && (
                <p className="text-xs sm:text-sm italic text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                  {fraseSecundaria}
                </p>
              )}
            </div>
          )}

          <div className="sm:col-span-2 lg:col-span-4 border-t border-[var(--color-texto-oscuro)]/15 pt-4 space-y-3">
            {(() => {
              const prev = calcularConsistenciaValidacion({
                Consistencia_peso: form.Consistencia_peso,
                Consistencia_ritmo: form.Consistencia_ritmo,
                Consistencia_vacio: form.Consistencia_vacio,
                Consistencia_puntaje: form.Consistencia_puntaje,
              });
              return (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-semibold text-[var(--color-texto-oscuro)]">
                      Validación de consistencia (0–6 puntos)
                    </h4>
                    <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
                      Preguntas posteriores al Bloque IV para calcular el puntaje y nivel de consistencia.
                    </p>
                  </div>
                  <div className="text-xs font-mono tabular-nums px-2.5 py-1 dinky-paper-inset rounded-[4px] text-[var(--color-texto-oscuro)] self-start sm:self-auto">
                    {prev.puntaje !== null
                      ? `${prev.puntaje}/6 · ${prev.nivel}`
                      : 'Sin validar'}
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  1. El Peso: ¿Hubo una opción más pesada o ligera que las otras? ¿Cuál y por qué?
                </label>
                <select
                  value={form.Consistencia_peso || ''}
                  onChange={(e) => {
                    const peso = e.target.value;
                    const calc = calcularConsistenciaValidacion({
                      Consistencia_peso: peso,
                      Consistencia_ritmo: form.Consistencia_ritmo,
                      Consistencia_vacio: form.Consistencia_vacio,
                    });
                    setForm({
                      ...form,
                      Consistencia_peso: peso,
                      Consistencia_puntaje: calc.puntaje,
                    });
                  }}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Seleccionar...</option>
                  {CONSISTENCIA_PESO_OPCIONES.map((op) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  2. El Ritmo: ¿Fue un proceso natural o tuviste que forzarlo?
                </label>
                <select
                  value={form.Consistencia_ritmo || ''}
                  onChange={(e) => {
                    const ritmo = e.target.value;
                    const calc = calcularConsistenciaValidacion({
                      Consistencia_peso: form.Consistencia_peso,
                      Consistencia_ritmo: ritmo,
                      Consistencia_vacio: form.Consistencia_vacio,
                    });
                    setForm({
                      ...form,
                      Consistencia_ritmo: ritmo,
                      Consistencia_puntaje: calc.puntaje,
                    });
                  }}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Seleccionar...</option>
                  {CONSISTENCIA_RITMO_OPCIONES.map((op) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  3. El Vacío: ¿Sientes que falta algo o las opciones cubren lo que necesitas?
                </label>
                <select
                  value={form.Consistencia_vacio || ''}
                  onChange={(e) => {
                    const vacio = e.target.value;
                    const calc = calcularConsistenciaValidacion({
                      Consistencia_peso: form.Consistencia_peso,
                      Consistencia_ritmo: form.Consistencia_ritmo,
                      Consistencia_vacio: vacio,
                    });
                    setForm({
                      ...form,
                      Consistencia_vacio: vacio,
                      Consistencia_puntaje: calc.puntaje,
                    });
                  }}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Seleccionar...</option>
                  {CONSISTENCIA_VACIO_OPCIONES.map((op) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {!clienteHizoRitual ? (
            <div
              role="note"
              className="sm:col-span-2 lg:col-span-4 p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] text-xs text-[var(--color-texto-oscuro-suave)] flex items-start gap-2.5"
            >
              <Info className="w-4 h-4 text-[var(--color-acento-secundario)] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Este cliente no hizo el ritual. Los apartados de verbalización y bloques V no aplican.
              </span>
            </div>
          ) : !mostrarSeccionBloquesV ? (
            <div
              ref={bloquesVSeccionRef}
              className="sm:col-span-2 lg:col-span-4 p-4 rounded-[4px] border border-dashed border-[var(--color-texto-oscuro)]/25 dinky-paper-inset flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 scroll-mt-6"
            >
              <div>
                <p className="text-xs font-semibold text-[var(--color-texto-oscuro)]">
                  Bloques V pendientes de completar
                </p>
                <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                  Este apartado se mantiene oculto hasta que decidas registrarlo.
                </p>
              </div>
              <DinkyMotionButton
                type="button"
                onClick={() => setMostrarBloquesVManual(true)}
                className="self-start sm:self-auto px-3 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap"
              >
                Completar bloques V
              </DinkyMotionButton>
            </div>
          ) : (
          <div
            ref={bloquesVSeccionRef}
            className="sm:col-span-2 lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 scroll-mt-6"
          >
          <div>
            <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
              Detalle (Bloque V)
            </label>
            <select
              value={form.Detalle_V}
              onChange={(e) => setForm({ ...form, Detalle_V: e.target.value })}
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            >
              <option value="">Seleccionar...</option>
              {DETALLE_V_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
              Origen (Bloque V)
            </label>
            <select
              value={form.Origen_V}
              onChange={(e) => setForm({ ...form, Origen_V: e.target.value })}
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            >
              <option value="">Seleccionar...</option>
              {ORIGEN_V_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
              Transformación (Bloque V)
            </label>
            <select
              value={form.Transformación_V}
              onChange={(e) =>
                setForm({ ...form, Transformación_V: e.target.value })
              }
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            >
              <option value="">Seleccionar...</option>
              {TRANSFORMACION_V_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
              Nombre verbalizado (Bloque V)
            </label>
            <input
              type="text"
              value={form.Nombre_V}
              onChange={(e) => setForm({ ...form, Nombre_V: e.target.value })}
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            />
          </div>
          </div>
          )}
        </div>

      <DetalleSesionVerbalizacionSection ctx={ctx} />
        {/* Múltiples piezas por sesión (CAMBIO 9) */}
        <div className="border-t border-[var(--color-texto-oscuro)]/15 pt-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h4 className="font-heading text-sm font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                Piezas de la sesión ({piezasEditables.length})
              </h4>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
                La suma de centímetros de todas las piezas determina el total de sesiones recomendadas al guardar.
              </p>
            </div>
            {piezasEditables.length < 8 && (
              <DinkyMotionButton
                type="button"
                onClick={agregarPiezaASesion}
                className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] hover:bg-white text-xs font-semibold text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                Agregar otra pieza
              </DinkyMotionButton>
            )}
          </div>

          {piezasEditables.length > 1 && (
            <div className="p-3 dinky-paper-inset rounded-[4px] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[var(--color-texto-oscuro)]">
                Total acumulado: <strong className="font-mono tabular-nums">{resumenPiezasPreview.totalCm} cm</strong> entre {piezasEditables.length} piezas
              </span>
              <span className="font-mono font-semibold text-[var(--color-acento-secundario)] tabular-nums">
                Sesiones recomendadas totales: {resumenPiezasPreview.sesionesRecomendadasTotales || '—'}
              </span>
            </div>
          )}

          {piezasEditables.length > 1 && (
            <div className="space-y-3">
              {piezasEditables.map((pieza, idx) => {
                const diagPieza = resumenPiezasPreview.piezas[idx];
                return (
                  <div
                    key={`pieza-detalle-${idx}`}
                    className="p-4 dinky-paper-inset rounded-[4px] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/10 pb-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-heading text-xs uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                          Pieza {idx + 1}
                        </span>
                        {diagPieza?.Arquetipo && diagPieza.Arquetipo !== 'No definido' && (
                          <MetalBadge label={diagPieza.Arquetipo} tono="cobre" />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => quitarPiezaDeSesion(idx)}
                        className="text-xs text-[var(--color-error)] hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                        Quitar
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <ZonaSelectField
                        value={pieza.Zona}
                        onChange={(nuevaZona) =>
                          actualizarPiezaEnIndice(idx, { Zona: nuevaZona })
                        }
                        label="Zona"
                        labelClassName="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                      />
                      <TamanoSelectField
                        value={pieza.Tamaño}
                        onChange={(nuevoTam) =>
                          actualizarPiezaEnIndice(idx, { Tamaño: nuevoTam })
                        }
                        labelClassName="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                      />
                      <div>
                        <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                          Bloque I
                        </label>
                        <select
                          value={pieza.Bloque_I}
                          onChange={(e) =>
                            actualizarPiezaEnIndice(idx, { Bloque_I: e.target.value })
                          }
                          className="dinky-input-paper w-full px-3 py-2 text-xs"
                        >
                          <option value="">Sin definir</option>
                          {BLOQUE_I_OPCIONES.map((op) => (
                            <option key={op} value={op}>
                              {op}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                          Bloque II
                        </label>
                        <select
                          value={pieza.Bloque_II}
                          onChange={(e) =>
                            actualizarPiezaEnIndice(idx, { Bloque_II: e.target.value })
                          }
                          className="dinky-input-paper w-full px-3 py-2 text-xs"
                        >
                          <option value="">Sin definir</option>
                          {BLOQUE_II_OPCIONES.map((op) => (
                            <option key={op} value={op}>
                              {op}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                          Bloque III
                        </label>
                        <select
                          value={pieza.Bloque_III}
                          onChange={(e) =>
                            actualizarPiezaEnIndice(idx, { Bloque_III: e.target.value })
                          }
                          className="dinky-input-paper w-full px-3 py-2 text-xs"
                        >
                          <option value="">Sin definir</option>
                          {BLOQUE_III_OPCIONES.map((op) => (
                            <option key={op} value={op}>
                              {op}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                          Bloque IV
                        </label>
                        <select
                          value={pieza.Bloque_IV}
                          onChange={(e) =>
                            actualizarPiezaEnIndice(idx, { Bloque_IV: e.target.value })
                          }
                          className="dinky-input-paper w-full px-3 py-2 text-xs"
                        >
                          <option value="">Sin definir</option>
                          {BLOQUE_IV_OPCIONES.map((op) => (
                            <option key={op} value={op}>
                              {op}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2 flex items-end">
                        <div className="text-xs text-[var(--color-texto-oscuro-suave)] bg-white/70 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] px-3 py-2 w-full">
                          Presupuesto est.:{' '}
                          <span className="font-mono font-semibold text-[var(--color-texto-oscuro)]">
                            {diagPieza?.Presupuesto_estimado || '—'}
                          </span>
                          {' · '}Sesiones pieza:{' '}
                          <span className="font-mono font-semibold text-[var(--color-texto-oscuro)]">
                            {diagPieza?.Sesiones_recomendadas || '—'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-[var(--color-texto-oscuro)]/15 pt-6">
          <div>
            <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
              Fecha de sesión
            </label>
            <input
              type="date"
              value={form.Fecha_sesión}
              onChange={(e) => setForm({ ...form, Fecha_sesión: e.target.value })}
              className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
            />
            {(form.Fecha_sesión || '').trim() !== (sesion.Fecha_sesión || '').trim() && (
              <div className="mt-2 space-y-1">
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.log.Motivo}
                  value={motivoCambioFecha}
                  onChange={(e) => setMotivoCambioFecha(e.target.value)}
                  placeholder="Motivo del cambio (opcional)"
                  aria-label="Motivo del cambio de fecha"
                  className="dinky-input-paper w-full px-2.5 py-1.5 text-xs"
                />
                <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                  Se registrará en el historial al guardar.
                </p>
              </div>
            )}
          </div>
          <div>
            <label
              htmlFor="detalle-hora-sesion"
              className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
            >
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" aria-hidden="true" />
                Hora de sesión
              </span>
            </label>
            <input
              id="detalle-hora-sesion"
              type="time"
              value={form.Hora_sesión ?? ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  Hora_sesión: e.target.value.slice(
                    0,
                    BLUEPRINT_LIMITS.sesion.Hora_sesión,
                  ),
                })
              }
              className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="detalle-duracion-estimada"
              className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
            >
              Duración estimada (min)
            </label>
            <input
              id="detalle-duracion-estimada"
              type="number"
              min={0}
              max={1440}
              step={15}
              placeholder="Ej. 120"
              value={
                typeof form.Duracion_estimada === 'number'
                  ? form.Duracion_estimada
                  : ''
              }
              onChange={(e) => {
                const raw = e.target.value.trim();
                if (!raw) {
                  setForm({ ...form, Duracion_estimada: null });
                  return;
                }
                const num = Math.max(0, Math.min(1440, Math.round(Number(raw))));
                setForm({
                  ...form,
                  Duracion_estimada: Number.isFinite(num) ? num : null,
                });
              }}
              className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
            />
          </div>
          {esDueno && (
            <div>
              <label
                htmlFor="detalle-artista-asignado"
                className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
              >
                <span className="inline-flex items-center gap-1">
                  <User className="w-3 h-3" aria-hidden="true" />
                  Artista asignado
                </span>
              </label>
              <select
                id="detalle-artista-asignado"
                value={form.Artista_ID ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    Artista_ID: e.target.value.slice(
                      0,
                      BLUEPRINT_LIMITS.sesion.Artista_ID,
                    ),
                  })
                }
                className="dinky-input-paper w-full px-3 py-2 text-sm"
              >
                <option value="">Sin asignar</option>
                {artistas.map((art) => (
                  <option key={art.UID} value={art.UID}>
                    {art.Nombre} ({art.Rol}
                    {art.Estado === 'Inactivo' ? ' · Inactivo' : ''})
                  </option>
                ))}
                {form.Artista_ID &&
                  !artistas.some((a) => a.UID === form.Artista_ID) && (
                    <option value={form.Artista_ID}>
                      UID: {form.Artista_ID}
                    </option>
                  )}
              </select>
            </div>
          )}
          <EstiloSelectField
            value={form.Estilo}
            onChange={(nuevoEstilo) => setForm({ ...form, Estilo: nuevoEstilo })}
            labelClassName="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
          />
          <TamanoSelectField
            value={form.Tamaño}
            onChange={(nuevoTamano) =>
              actualizarPiezaEnIndice(0, { Tamaño: nuevoTamano })
            }
            labelClassName="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
          />
          <ZonaSelectField
            value={form.Zona}
            onChange={(nuevaZona) =>
              piezasEditables.length > 1
                ? setForm({ ...form, Zona: nuevaZona })
                : actualizarPiezaEnIndice(0, { Zona: nuevaZona })
            }
            labelClassName="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
          />

          <div>
            <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
              Sesiones estimadas
            </label>
            <input
              type="text"
              value={form.Sesiones_estimadas}
              onChange={(e) =>
                setForm({ ...form, Sesiones_estimadas: e.target.value })
              }
              className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
              Nivel de detalle
            </label>
            <input
              type="text"
              value={form.Nivel_detalle}
              onChange={(e) =>
                setForm({ ...form, Nivel_detalle: e.target.value })
              }
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
              Cover up
            </label>
            <select
              value={form.Cover_up}
              onChange={(e) => setForm({ ...form, Cover_up: e.target.value })}
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            >
              <option value="">Sin especificar</option>
              <option value="No">No</option>
              <option value="Sí">Sí</option>
            </select>
          </div>
          {analisisPresupuesto && (
            <div className="sm:col-span-2 lg:col-span-4 p-4 dinky-paper-inset rounded-[4px] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                  Análisis de presupuesto
                </h4>
                {analisisPresupuesto.estado && (
                  <MetalBadge
                    label={analisisPresupuesto.estado}
                    tono={
                      analisisPresupuesto.estado === 'Atípico'
                        ? 'critico'
                        : analisisPresupuesto.estado === 'Bajo' ||
                            analisisPresupuesto.estado === 'Alto'
                          ? 'alerta'
                          : 'ok'
                    }
                  />
                )}
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-[var(--color-texto-oscuro-suave)]">Presupuesto del cliente</dt>
                  <dd className="font-mono font-semibold tabular-nums text-[var(--color-texto-oscuro)] mt-0.5">
                    {analisisPresupuesto.presupuestoCliente}
                  </dd>
                </div>
                {analisisPresupuesto.presupuestoArquetipo && (
                  <div>
                    <dt className="text-[var(--color-texto-oscuro-suave)]">Presupuesto del arquetipo</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[var(--color-texto-oscuro)] mt-0.5">
                      {analisisPresupuesto.presupuestoArquetipo}
                    </dd>
                  </div>
                )}
              </dl>

              {analisisPresupuesto.recomendacion && (
                <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed border-t border-[var(--color-texto-oscuro)]/15 pt-2">
                  <span className="font-medium text-[var(--color-texto-oscuro)]">
                    Recomendación:{' '}
                  </span>
                  {analisisPresupuesto.recomendacion}
                </p>
              )}
            </div>
          )}
          <MontoAcordadoField
            montoAcordado={form.Monto_acordado}
            tipoMonto={form.Tipo_monto}
            notasPago={form.Notas_pago}
            onChange={({ Monto_acordado, Tipo_monto, Notas_pago }) =>
              setForm({
                ...form,
                Monto_acordado,
                Tipo_monto,
                Notas_pago,
              })
            }
            labelClassName="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
          />

          {/* FIN.1 — Control financiero */}
          {(() => {
            const monedaActual = form.Moneda || 'USD';
            const esBs = monedaActual === 'Bs a tasa BCV';
            const acordadoNum = parsearMontoNumerico(form.Monto_acordado);
            const senaNum = parsearMontoNumerico(form.Sena_monto);
            const saldoNum = parsearMontoNumerico(form.Saldo_pendiente);
            const tasaNum = parsearMontoNumerico(form.Tasa_bcv);
            const mostrarEquivalente =
              tasaNum !== null &&
              tasaNum > 0 &&
              (acordadoNum !== null || senaNum !== null || saldoNum !== null);
            const puedeCalcularSaldo = acordadoNum !== null && senaNum !== null;
            const estadoBoceto = form.Boceto_estado || 'Pendiente';
            const tonoBoceto: 'ok' | 'alerta' | 'cobre' | 'critico' =
              estadoBoceto === 'Aprobado'
                ? 'ok'
                : estadoBoceto === 'Enviado'
                  ? 'cobre'
                  : estadoBoceto === 'Rechazado'
                    ? 'critico'
                    : 'alerta';
            const estadoRem = form.Recordatorio_48h_estado || 'Pendiente';
            const tonoRem: 'ok' | 'alerta' | 'cobre' | 'neutral' =
              estadoRem === 'Enviado'
                ? 'ok'
                : estadoRem === 'Programado'
                  ? 'cobre'
                  : estadoRem === 'Omitido'
                    ? 'neutral'
                    : 'alerta';
            return (
              <div className="no-print sm:col-span-2 lg:col-span-4 space-y-4">
                {/* NAV.6 — GRUPO 3: DINERO */}
                <div className="pt-2 border-t-2 border-[var(--color-texto-oscuro)]/18 space-y-3">
                  <button
                    type="button"
                    aria-expanded={grupoDineroAbierto}
                    onClick={() => setGrupoDineroAbierto((v) => !v)}
                    className="w-full flex items-center justify-between gap-3 text-left group"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-heading font-semibold uppercase tracking-[0.16em] text-[var(--color-texto-oscuro-suave)] group-hover:text-[var(--color-texto-oscuro)] transition-colors">
                        Dinero
                      </span>
                      <span className="text-[11px] text-[var(--color-borde)]">
                        Control financiero · Comparación de tres vías · Condiciones de abono
                      </span>
                    </div>
                    {grupoDineroAbierto ? (
                      <ChevronDown className="w-4 h-4 text-[var(--color-texto-oscuro-suave)] shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[var(--color-texto-oscuro-suave)] shrink-0" aria-hidden="true" />
                    )}
                  </button>
                  <div className={grupoDineroAbierto ? 'space-y-4' : 'hidden'}>
                <div
                  id="detalle-presupuesto-seccion"
                  ref={presupuestoSeccionRef}
                  className="p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 dinky-paper-inset space-y-4 scroll-mt-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/15 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Wallet
                        className="w-4 h-4 text-[var(--color-acento-secundario)]"
                        aria-hidden="true"
                      />
                      <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                        Control financiero
                      </h4>
                    </div>
                    <MetalBadge label={monedaActual} tono="neutral" />
                  </div>

                  {/* INV.7 — Pricing real: Horas estimadas y comparación junto al monto acordado */}
                  <div className="p-3.5 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 bg-white/75 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Calculator
                          className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]"
                          aria-hidden="true"
                        />
                        <span className="font-heading text-[11px] font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                          Pricing real · Comparación
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={cargandoPricing}
                        onClick={() => void cargarDatosPricing()}
                        className="text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${cargandoPricing ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{cargandoPricing ? 'Actualizando...' : 'Recargar'}</span>
                      </button>
                    </div>

                    {errorPricing && (
                      <p className="text-[11px] text-[var(--color-error)]" role="alert">
                        {errorPricing}
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-start">
                      <div>
                        <div className="flex items-center justify-between gap-1.5 mb-1">
                          <label
                            htmlFor="fin-horas-estimadas"
                            className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)]"
                          >
                            Horas estimadas (h)
                          </label>
                          {typeof form.Duracion_estimada === 'number' &&
                            form.Duracion_estimada > 0 &&
                            !(
                              typeof form.Horas_estimadas === 'number' &&
                              form.Horas_estimadas > 0
                            ) && (
                              <button
                                type="button"
                                onClick={() => {
                                  const hrs =
                                    Math.round((form.Duracion_estimada! / 60) * 100) /
                                    100;
                                  setHorasEstimadasInput(String(hrs));
                                  setForm((prev) =>
                                    prev ? { ...prev, Horas_estimadas: hrs } : prev,
                                  );
                                }}
                                className="text-[10px] font-medium text-[var(--color-acento-secundario)] hover:underline whitespace-nowrap"
                              >
                                Usar {formatearHorasPricing(form.Duracion_estimada / 60)}
                              </button>
                            )}
                        </div>
                        <input
                          id="fin-horas-estimadas"
                          type="number"
                          step="any"
                          min={0}
                          max={BLUEPRINT_LIMITS.sesion.maxHorasEstimadas}
                          placeholder="Ej. 2.5"
                          value={horasEstimadasInput}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setHorasEstimadasInput(raw);
                            const limpio = raw.trim();
                            if (!limpio) {
                              setForm((prev) =>
                                prev ? { ...prev, Horas_estimadas: null } : prev,
                              );
                              return;
                            }
                            const num = Number(limpio);
                            if (
                              Number.isFinite(num) &&
                              num >= 0 &&
                              num <= BLUEPRINT_LIMITS.sesion.maxHorasEstimadas
                            ) {
                              setForm((prev) =>
                                prev ? { ...prev, Horas_estimadas: num } : prev,
                              );
                            }
                          }}
                          onBlur={() => {
                            const limpio = horasEstimadasInput.trim();
                            if (!limpio) {
                              setHorasEstimadasInput('');
                              setForm((prev) =>
                                prev ? { ...prev, Horas_estimadas: null } : prev,
                              );
                              return;
                            }
                            const num = Number(limpio);
                            if (!Number.isFinite(num) || num < 0) {
                              setHorasEstimadasInput(
                                typeof form.Horas_estimadas === 'number'
                                  ? String(form.Horas_estimadas)
                                  : '',
                              );
                              return;
                            }
                            const acotado =
                              Math.round(
                                Math.min(
                                  BLUEPRINT_LIMITS.sesion.maxHorasEstimadas,
                                  num,
                                ) * 10000,
                              ) / 10000;
                            setHorasEstimadasInput(String(acotado));
                            setForm((prev) =>
                              prev ? { ...prev, Horas_estimadas: acotado } : prev,
                            );
                          }}
                          className="dinky-input-paper w-full px-3 py-1.5 text-sm font-mono tabular-nums"
                        />
                        <p className="text-[10px] text-[var(--color-texto-oscuro-suave)] mt-1">
                          Se guarda al pulsar Guardar cambios.
                        </p>
                      </div>

                      <div className="p-2.5 rounded-[4px] bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/12 space-y-0.5">
                        <span className="block text-[10px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                          Precio sugerido
                        </span>
                        {cargandoPricing && !pricingCargado ? (
                          <span className="block h-5 w-20 bg-[var(--color-texto-oscuro)]/10 rounded animate-pulse mt-1" />
                        ) : pricingSesion?.calculable &&
                          pricingSesion.precioSugerido !== null ? (
                          <>
                            <span className="block font-mono text-base font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                              {formatearMontoPricing(
                                pricingSesion.precioSugerido,
                                pricingSesion.monedaBase,
                              )}
                            </span>
                            {pricingSesion.origenCostoHora === 'estadistico' &&
                            pricingSesion.desgloseCostoHora ? (
                              <>
                                <span className="block text-[10px] font-medium text-[var(--color-tinta-acento)] leading-snug">
                                  Costo/h estadístico ({pricingSesion.desgloseCostoHora.sesionesAnalizadas} ses.)
                                </span>
                                <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)] tabular-nums leading-snug break-words">
                                  {pricingSesion.desgloseCostoHora.textoDesglose}
                                </span>
                              </>
                            ) : (
                              <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)] tabular-nums leading-snug">
                                Horas:{' '}
                                {formatearMontoPricing(
                                  pricingSesion.costoManoObra ?? 0,
                                  pricingSesion.monedaBase,
                                )}{' '}
                                + Mat.:{' '}
                                {formatearMontoPricing(
                                  pricingSesion.materialEstimado ?? 0,
                                  pricingSesion.monedaBase,
                                )}{' '}
                                + {pricingSesion.margenSeguridadPct ?? 0}%
                              </span>
                            )}
                          </>
                        ) : (
                          <>
                            <span className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] leading-snug">
                              {MENSAJE_FALTAN_DATOS_PRICING}
                            </span>
                            {pricingSesion && pricingSesion.faltantes.length > 0 && (
                              <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)] leading-snug">
                                Falta: {pricingSesion.faltantes.join(', ')}.
                              </span>
                            )}
                          </>
                        )}
                      </div>

                      <div className="p-2.5 rounded-[4px] bg-[var(--color-papel-claro)]/70 border border-[var(--color-texto-oscuro)]/10 space-y-0.5">
                        <span className="block text-[10px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                          Monto acordado
                        </span>
                        <span className="block font-mono text-base font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                          {acordadoNum !== null
                            ? formatearMontoPricing(acordadoNum, monedaActual)
                            : form.Monto_acordado.trim() || '—'}
                        </span>
                        <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                          {monedaActual}
                        </span>
                      </div>

                      <div className="p-2.5 rounded-[4px] bg-[var(--color-papel-claro)]/70 border border-[var(--color-texto-oscuro)]/10 space-y-0.5">
                        <span className="block text-[10px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                          Diferencia
                        </span>
                        {pricingSesion?.diferencia !== null &&
                        pricingSesion?.diferencia !== undefined ? (
                          <>
                            <span
                              className={`block font-mono text-base font-semibold tabular-nums ${
                                pricingSesion.diferencia >= 0
                                  ? 'text-[var(--color-exito)]'
                                  : 'text-[var(--color-error)]'
                              }`}
                            >
                              {formatearDiferenciaPricing(
                                pricingSesion.diferencia,
                                pricingSesion.monedaBase,
                              )}
                            </span>
                            <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                              Acordado − sugerido
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="block font-mono text-base font-semibold text-[var(--color-texto-oscuro-suave)] tabular-nums">
                              —
                            </span>
                            <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                              {pricingSesion?.monedaDistinta
                                ? 'Otra moneda'
                                : pricingSesion?.calculable && acordadoNum === null
                                  ? 'Sin monto acordado'
                                  : 'Acordado − sugerido'}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {pricingSesion &&
                      (pricingSesion.hayMonedaBaseNoUsd ||
                        pricingSesion.monedaDistinta ||
                        pricingSesion.hayUnidadesDistintas) && (
                        <div className="text-[11px] text-[var(--color-advertencia)] bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)]/60 rounded-[4px] px-2.5 py-1.5 space-y-0.5">
                          {pricingSesion.hayMonedaBaseNoUsd && (
                            <p>
                              La moneda base en Parámetros es {pricingSesion.monedaBase}, mientras que los precios de ítems se guardan en USD; no se aplica conversión automática.
                            </p>
                          )}
                          {pricingSesion.monedaDistinta && (
                            <p>
                              La sesión está en {pricingSesion.monedaSesion} y Parámetros en {pricingSesion.monedaBase}; no se calcula la diferencia automáticamente.
                            </p>
                          )}
                          {pricingSesion.hayUnidadesDistintas && (
                            <p>
                              Algún ítem de la receta usa una unidad distinta a su stock; revisa la receta del estilo.
                            </p>
                          )}
                        </div>
                      )}
                  </div>

      <DetalleSesionConsistenciaSection
        ctx={ctx}
        comparacionTresVias={comparacionTresVias}
        pricingSesion={pricingSesion}
      />
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div>
                      <label
                        htmlFor="fin-monto-acordado"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                      >
                        Monto acordado
                      </label>
                      <input
                        id="fin-monto-acordado"
                        type="text"
                        maxLength={BLUEPRINT_LIMITS.sesion.Monto_acordado}
                        placeholder={esBs ? 'Ej. 7300' : 'Ej. 200'}
                        value={form.Monto_acordado}
                        onChange={(e) =>
                          setForm({ ...form, Monto_acordado: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="fin-moneda"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                      >
                        Moneda
                      </label>
                      <select
                        id="fin-moneda"
                        value={form.Moneda ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, Moneda: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm"
                      >
                        <option value="">USD (por defecto)</option>
                        {MONEDAS_SESION_OPCIONES.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="fin-tasa-bcv"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                      >
                        Tasa BCV (Bs/USD)
                      </label>
                      <input
                        id="fin-tasa-bcv"
                        type="text"
                        maxLength={BLUEPRINT_LIMITS.sesion.Tasa_bcv}
                        placeholder="Ej. 36.50"
                        value={form.Tasa_bcv ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, Tasa_bcv: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="fin-sena-monto"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                      >
                        Seña pagada (monto)
                      </label>
                      <input
                        id="fin-sena-monto"
                        type="text"
                        maxLength={BLUEPRINT_LIMITS.sesion.Sena_monto}
                        placeholder={esBs ? 'Ej. 1825' : 'Ej. 50'}
                        value={form.Sena_monto ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, Sena_monto: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="fin-sena-fecha"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                      >
                        Seña pagada (fecha)
                      </label>
                      <input
                        id="fin-sena-fecha"
                        type="date"
                        value={form.Sena_fecha ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, Sena_fecha: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="fin-sena-metodo"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                      >
                        Seña pagada (método)
                      </label>
                      <select
                        id="fin-sena-metodo"
                        value={form.Sena_metodo ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, Sena_metodo: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm"
                      >
                        <option value="">Sin especificar</option>
                        {METODOS_PAGO_OPCIONES.map((mp) => (
                          <option key={mp} value={mp}>
                            {mp}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label
                          htmlFor="fin-saldo-pendiente"
                          className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)]"
                        >
                          Saldo pendiente
                        </label>
                        <button
                          type="button"
                          disabled={!puedeCalcularSaldo}
                          onClick={() => {
                            if (acordadoNum === null || senaNum === null) return;
                            const diff = Math.max(
                              0,
                              Math.round((acordadoNum - senaNum) * 100) / 100,
                            );
                            setForm({ ...form, Saldo_pendiente: String(diff) });
                          }}
                          className="text-[11px] font-medium text-[var(--color-acento-secundario)] hover:underline disabled:opacity-40 disabled:no-underline"
                        >
                          Calcular
                        </button>
                      </div>
                      <input
                        id="fin-saldo-pendiente"
                        type="text"
                        maxLength={BLUEPRINT_LIMITS.sesion.Saldo_pendiente}
                        placeholder={esBs ? 'Ej. 5475' : 'Ej. 150'}
                        value={form.Saldo_pendiente ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, Saldo_pendiente: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="fin-fecha-abono"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                      >
                        Fecha de abono
                      </label>
                      <input
                        id="fin-fecha-abono"
                        type="date"
                        value={form.Fecha_abono ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, Fecha_abono: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="fin-metodo-pago"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                      >
                        Método de pago
                      </label>
                      <select
                        id="fin-metodo-pago"
                        value={form.Metodo_pago ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, Metodo_pago: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm"
                      >
                        <option value="">Sin especificar</option>
                        {METODOS_PAGO_OPCIONES.map((mp) => (
                          <option key={mp} value={mp}>
                            {mp}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {mostrarEquivalente && tasaNum !== null && (
                    <div className="pt-2.5 border-t border-[var(--color-texto-oscuro)]/12 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      <span className="font-medium text-[var(--color-texto-oscuro)]">
                        Equivalente a tasa BCV ({tasaNum}):
                      </span>
                      {acordadoNum !== null && (
                        <span className="font-mono tabular-nums">
                          Acordado:{' '}
                          {esBs
                            ? formatearMonto(acordadoNum / tasaNum, 'USD')
                            : formatearMonto(acordadoNum * tasaNum, 'Bs a tasa BCV')}
                        </span>
                      )}
                      {senaNum !== null && (
                        <span className="font-mono tabular-nums">
                          Seña:{' '}
                          {esBs
                            ? formatearMonto(senaNum / tasaNum, 'USD')
                            : formatearMonto(senaNum * tasaNum, 'Bs a tasa BCV')}
                        </span>
                      )}
                      {saldoNum !== null && (
                        <span className="font-mono tabular-nums">
                          Saldo:{' '}
                          {esBs
                            ? formatearMonto(saldoNum / tasaNum, 'USD')
                            : formatearMonto(saldoNum * tasaNum, 'Bs a tasa BCV')}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Condiciones de abono dentro de GRUPO 3: DINERO */}
                <div className="p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 bg-white/60 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="detalle-condiciones-abono"
                      className="block text-xs font-semibold text-[var(--color-texto-oscuro)]"
                    >
                      Condiciones de abono
                    </label>
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        void navigator.clipboard
                          ?.writeText(CONDICIONES_ABONO_TEXTO)
                          .then(() => setCondicionesCopiadas(true))
                          .catch(() => {});
                      }}
                      className="px-2.5 py-1 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] rounded-[4px] text-xs font-medium text-[var(--color-texto-oscuro)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      {condicionesCopiadas ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[var(--color-exito)]" aria-hidden="true" />
                          Copiadas
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          Copiar texto
                        </>
                      )}
                    </DinkyMotionButton>
                  </div>
                  <div
                    id="detalle-condiciones-abono"
                    className="p-3.5 dinky-paper-inset rounded-[4px] text-xs text-[var(--color-texto-oscuro)] leading-relaxed whitespace-pre-line"
                  >
                    {CONDICIONES_ABONO_TEXTO}
                  </div>
                </div>
                  </div>
                </div>

                {/* NAV.6 — GRUPO 4: SEGUIMIENTO */}
                <div className="pt-3 border-t-2 border-[var(--color-texto-oscuro)]/18 space-y-3">
                  <button
                    type="button"
                    aria-expanded={grupoSeguimientoAbierto}
                    onClick={() => setGrupoSeguimientoAbierto((v) => !v)}
                    className="w-full flex items-center justify-between gap-3 text-left group"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-heading font-semibold uppercase tracking-[0.16em] text-[var(--color-texto-oscuro-suave)] group-hover:text-[var(--color-texto-oscuro)] transition-colors">
                        Seguimiento
                      </span>
                      <span className="text-[11px] text-[var(--color-borde)]">
                        Diseño · Post-cuidado · Material descontado · Recordatorios
                      </span>
                    </div>
                    {grupoSeguimientoAbierto ? (
                      <ChevronDown className="w-4 h-4 text-[var(--color-texto-oscuro-suave)] shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[var(--color-texto-oscuro-suave)] shrink-0" aria-hidden="true" />
                    )}
                  </button>
                  <div className={grupoSeguimientoAbierto ? 'space-y-4' : 'hidden'}>

                {/* FLUJO.1 — Resumen de ejecución en vivo y cierre */}
                {tieneDatosCierreReal && (
                  <div className="p-4 rounded-[4px] border border-[var(--color-acento-secundario)]/30 bg-[var(--color-papel-claro)]/80 space-y-2.5">
                    <div className="flex items-center gap-2 border-b border-[var(--color-texto-oscuro)]/12 pb-2">
                      <Clock className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                      <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                        Ejecución y cierre real
                      </h4>
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      {form.Hora_inicio_real && (
                        <div>
                          <dt className="text-[var(--color-texto-oscuro-suave)]">Inicio real</dt>
                          <dd className="font-mono text-[var(--color-texto-oscuro)] tabular-nums mt-0.5">
                            {formatFechaHora(new Date(form.Hora_inicio_real), regionLocale)}
                          </dd>
                        </div>
                      )}
                      {form.Hora_cierre_real && (
                        <div>
                          <dt className="text-[var(--color-texto-oscuro-suave)]">Cierre real</dt>
                          <dd className="font-mono text-[var(--color-texto-oscuro)] tabular-nums mt-0.5">
                            {formatFechaHora(new Date(form.Hora_cierre_real), regionLocale)}
                          </dd>
                        </div>
                      )}
                      {form.Duracion_real_min !== null && form.Duracion_real_min !== undefined && (
                        <div>
                          <dt className="text-[var(--color-texto-oscuro-suave)]">Duración real</dt>
                          <dd className="font-mono font-semibold text-[var(--color-texto-oscuro)] tabular-nums mt-0.5">
                            {formatearDuracionMin(form.Duracion_real_min)}
                          </dd>
                        </div>
                      )}
                      {form.Resultado_diseno && (
                        <div>
                          <dt className="text-[var(--color-texto-oscuro-suave)]">Resultado del diseño</dt>
                          <dd className="font-medium text-[var(--color-texto-oscuro)] mt-0.5">
                            {form.Resultado_diseno}
                          </dd>
                        </div>
                      )}
                      {form.Necesita_retoque !== null && form.Necesita_retoque !== undefined && (
                        <div>
                          <dt className="text-[var(--color-texto-oscuro-suave)]">¿Necesita retoque?</dt>
                          <dd className="font-medium text-[var(--color-texto-oscuro)] mt-0.5">
                            {form.Necesita_retoque ? 'Sí' : 'No'}
                          </dd>
                        </div>
                      )}
                    </dl>
                    {form.Nota_cliente_cierre && (
                      <div className="pt-2 border-t border-[var(--color-texto-oscuro)]/10 text-xs">
                        <span className="text-[var(--color-texto-oscuro-suave)] block mb-0.5">
                          Nota para el cliente
                        </span>
                        <p className="text-[var(--color-texto-oscuro)] whitespace-pre-wrap">
                          {form.Nota_cliente_cierre}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* FLUJO.1 — Material planeado antes de la sesión */}
                <div className="p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 dinky-paper-inset space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/15 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Package
                        className="w-4 h-4 text-[var(--color-acento-secundario)]"
                        aria-hidden="true"
                      />
                      <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                        {t('flujo.merma.planeadoTitulo')}
                      </h4>
                      <MetalBadge
                        label={String(listaMaterialPlaneado.length)}
                        tono={listaMaterialPlaneado.length > 0 ? 'ok' : 'neutral'}
                      />
                    </div>
                    <DinkyMotionButton
                      type="button"
                      disabled={cargandoPricing}
                      onClick={handlePrellenarPlaneadoDesdeReceta}
                      className="min-h-[30px] px-3 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-superficie-tarjeta)] hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] text-[var(--color-texto-oscuro)] text-[11px] font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                    >
                      {t('flujo.modo.prellenarReceta')}
                    </DinkyMotionButton>
                  </div>

                  {avisoMaterialPlaneado && (
                    <div
                      role={avisoMaterialPlaneado.tipo === 'error' ? 'alert' : 'status'}
                      className={`p-2.5 rounded-[4px] border text-xs ${
                        avisoMaterialPlaneado.tipo === 'ok'
                          ? 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)] text-[var(--color-exito)]'
                          : avisoMaterialPlaneado.tipo === 'info'
                            ? 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-borde)] text-[var(--color-advertencia)]'
                            : 'bg-[var(--color-error-fondo)] border-[var(--color-error-borde)] text-[var(--color-error)]'
                      }`}
                    >
                      {avisoMaterialPlaneado.texto}
                    </div>
                  )}

                  {listaMaterialPlaneado.length === 0 ? (
                    <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                      {t('flujo.merma.vacioPlaneado')}
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {listaMaterialPlaneado.map((m, idx) => {
                        const infoItem = pricingItems.find(
                          (it) => it.ID_item === m.item_id,
                        );
                        return (
                          <li
                            key={`plan-${m.item_id}-${idx}`}
                            className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-[var(--color-superficie-tarjeta)] border border-[var(--color-texto-oscuro)]/10 rounded-[4px]"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-medium text-[var(--color-texto-oscuro)] truncate">
                                {infoItem?.Nombre || m.item_id}
                              </p>
                              <p className="text-[10px] font-mono text-[var(--color-texto-oscuro-suave)]">
                                {m.item_id}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={m.cantidad}
                                aria-label={`Cantidad planeada de ${infoItem?.Nombre || m.item_id}`}
                                onChange={(e) =>
                                  handleActualizarCantidadMaterialPlaneado(
                                    idx,
                                    e.target.value,
                                  )
                                }
                                className="dinky-input-paper w-20 px-2 py-1 text-xs font-mono text-right"
                              />
                              <span className="text-xs text-[var(--color-texto-oscuro-suave)] min-w-[44px]">
                                {m.unidad}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleEliminarMaterialPlaneado(idx)}
                                aria-label={`Quitar planeado ${infoItem?.Nombre || m.item_id}`}
                                className="min-w-[28px] min-h-[28px] inline-flex items-center justify-center text-[var(--color-error)] hover:bg-[var(--color-error-fondo)] rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <div className="pt-2 border-t border-[var(--color-texto-oscuro)]/10 flex flex-col sm:flex-row sm:items-end gap-2">
                    <div className="flex-1 min-w-0">
                      <label
                        htmlFor="mat-planeado-item"
                        className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                      >
                        Ítem de inventario
                      </label>
                      <select
                        id="mat-planeado-item"
                        value={nuevoMaterialPlaneadoItemId}
                        onChange={(e) => setNuevoMaterialPlaneadoItemId(e.target.value)}
                        className="dinky-input-paper w-full px-2.5 py-1.5 text-xs"
                      >
                        <option value="">Seleccionar ítem...</option>
                        {pricingItems.map((it) => (
                          <option key={it.ID_item} value={it.ID_item}>
                            {it.Nombre} ({it.Unidad})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="w-full sm:w-28">
                      <label
                        htmlFor="mat-planeado-cantidad"
                        className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                      >
                        Cantidad
                      </label>
                      <input
                        id="mat-planeado-cantidad"
                        type="number"
                        min="0.01"
                        step="any"
                        value={nuevoMaterialPlaneadoCantidad}
                        onChange={(e) => setNuevoMaterialPlaneadoCantidad(e.target.value)}
                        className="dinky-input-paper w-full px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                    <DinkyMotionButton
                      type="button"
                      onClick={handleAgregarMaterialPlaneado}
                      className="min-h-[34px] px-3 py-1.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Agregar ítem
                    </DinkyMotionButton>
                  </div>
                </div>

                {/* MAT.1 — Registro de material usado por sesión */}
                <div className="p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 dinky-paper-inset space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/15 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Package
                        className="w-4 h-4 text-[var(--color-acento-secundario)]"
                        aria-hidden="true"
                      />
                      <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                        Material usado
                      </h4>
                      <MetalBadge
                        label={String(listaMaterialUsado.length)}
                        tono={listaMaterialUsado.length > 0 ? 'cobre' : 'neutral'}
                      />
                    </div>
                    <DinkyMotionButton
                      type="button"
                      disabled={cargandoPricing}
                      onClick={handlePrellenarMaterialDesdeReceta}
                      className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] text-[var(--color-texto-oscuro)] text-[11px] font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                    >
                      Prellenar desde receta
                    </DinkyMotionButton>
                  </div>

                  {form.Estado === 'Finalizada' && (
                    <p className="text-[11px] text-[var(--color-advertencia)] bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-borde)] rounded-[4px] px-3 py-2">
                      Sesión finalizada: revisa y ajusta el material realmente utilizado antes de guardar.
                    </p>
                  )}

                  {avisoMaterialUsado && (
                    <div
                      role={avisoMaterialUsado.tipo === 'error' ? 'alert' : 'status'}
                      className={`p-2.5 rounded-[4px] border text-xs ${
                        avisoMaterialUsado.tipo === 'ok'
                          ? 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)] text-[var(--color-exito)]'
                          : avisoMaterialUsado.tipo === 'info'
                            ? 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-borde)] text-[var(--color-advertencia)]'
                            : 'bg-[var(--color-error-fondo)] border-[var(--color-error-borde)] text-[var(--color-error)]'
                      }`}
                    >
                      {avisoMaterialUsado.texto}
                    </div>
                  )}

                  {listaMaterialUsado.length === 0 ? (
                    <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                      Aún no hay material registrado para esta sesión. Agrega ítems manualmente o usa «Prellenar desde receta».
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {listaMaterialUsado.map((m, idx) => {
                        const infoItem = pricingItems.find(
                          (it) => it.ID_item === m.item_id,
                        );
                        return (
                          <li
                            key={`${m.item_id}-${idx}`}
                            className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-white/80 border border-[var(--color-texto-oscuro)]/10 rounded-[4px]"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-medium text-[var(--color-texto-oscuro)] truncate">
                                {infoItem?.Nombre || m.item_id}
                              </p>
                              <p className="text-[10px] font-mono text-[var(--color-texto-oscuro-suave)]">
                                {m.item_id}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={m.cantidad}
                                aria-label={`Cantidad de ${infoItem?.Nombre || m.item_id}`}
                                onChange={(e) =>
                                  handleActualizarCantidadMaterial(
                                    idx,
                                    e.target.value,
                                  )
                                }
                                className="dinky-input-paper w-20 px-2 py-1 text-xs font-mono text-right"
                              />
                              <span className="text-xs text-[var(--color-texto-oscuro-suave)] min-w-[44px]">
                                {m.unidad}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleEliminarMaterialUsado(idx)}
                                aria-label={`Quitar ${infoItem?.Nombre || m.item_id}`}
                                className="p-1 text-[var(--color-error)] hover:bg-[var(--color-error-fondo)] rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <div className="pt-2 border-t border-[var(--color-texto-oscuro)]/10 flex flex-col sm:flex-row sm:items-end gap-2">
                    <div className="flex-1 min-w-0">
                      <label
                        htmlFor="mat-usado-item"
                        className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                      >
                        Ítem de inventario
                      </label>
                      <select
                        id="mat-usado-item"
                        value={nuevoMaterialItemId}
                        onChange={(e) => setNuevoMaterialItemId(e.target.value)}
                        className="dinky-input-paper w-full px-2.5 py-1.5 text-xs"
                      >
                        <option value="">Seleccionar ítem...</option>
                        {pricingItems.map((it) => (
                          <option key={it.ID_item} value={it.ID_item}>
                            {it.Nombre} ({it.Unidad})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="w-full sm:w-28">
                      <label
                        htmlFor="mat-usado-cantidad"
                        className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                      >
                        Cantidad
                      </label>
                      <input
                        id="mat-usado-cantidad"
                        type="number"
                        min="0.01"
                        step="any"
                        value={nuevoMaterialCantidad}
                        onChange={(e) => setNuevoMaterialCantidad(e.target.value)}
                        className="dinky-input-paper w-full px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                    <DinkyMotionButton
                      type="button"
                      onClick={handleAgregarMaterialUsado}
                      className="px-3 py-1.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Agregar ítem
                    </DinkyMotionButton>
                  </div>

                  <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                    Los cambios en «Material usado» se guardan al pulsar «Guardar y recalcular».
                  </p>
                </div>

                {/* FLUJO.1 — Comparativo Material planeado vs. Material usado (Merma) */}
                {resumenMermaSesion.items.length > 0 && (
                  <div className="p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)]/75 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/12 pb-2">
                      <span className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                        {t('flujo.merma.colMerma')}
                      </span>
                      <span className="font-mono text-xs text-[var(--color-texto-oscuro)] tabular-nums">
                        {t('flujo.merma.resumen', {
                          planeado: String(resumenMermaSesion.totalPlaneado),
                          usado: String(resumenMermaSesion.totalUsado),
                          merma: String(resumenMermaSesion.totalMerma),
                        })}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[var(--color-texto-oscuro)]/12 text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                            <th className="py-1.5 pr-3">{t('flujo.merma.colItem')}</th>
                            <th className="py-1.5 pr-3 text-right">{t('flujo.merma.colPlaneado')}</th>
                            <th className="py-1.5 pr-3 text-right">{t('flujo.merma.colUsado')}</th>
                            <th className="py-1.5 text-right">{t('flujo.merma.colMerma')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--color-texto-oscuro)]/10">
                          {resumenMermaSesion.items.map((row) => {
                            const info = pricingItems.find((it) => it.ID_item === row.item_id);
                            return (
                              <tr key={row.item_id}>
                                <td className="py-1.5 pr-3 text-[var(--color-texto-oscuro)]">
                                  {info?.Nombre || row.item_id}{' '}
                                  <span className="text-[10px] text-[var(--color-texto-oscuro-suave)]">
                                    ({row.unidad})
                                  </span>
                                </td>
                                <td className="py-1.5 pr-3 font-mono text-right tabular-nums text-[var(--color-texto-oscuro-suave)]">
                                  {row.planeado}
                                </td>
                                <td className="py-1.5 pr-3 font-mono text-right tabular-nums text-[var(--color-texto-oscuro)]">
                                  {row.usado}
                                </td>
                                <td
                                  className={`py-1.5 font-mono font-semibold text-right tabular-nums ${
                                    row.merma > 0
                                      ? 'text-[var(--color-advertencia)]'
                                      : row.merma < 0
                                        ? 'text-[var(--color-exito)]'
                                        : 'text-[var(--color-texto-oscuro-suave)]'
                                  }`}
                                >
                                  {row.merma > 0 ? `+${row.merma}` : row.merma}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* INV.8 — Material descontado al finalizar */}
                {(form.Estado === 'Finalizada' ||
                  salidasSesion.length > 0 ||
                  resultadoDescuento !== null ||
                  errorMovimientosSesion !== null) && (
                  <div className="p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 dinky-paper-inset space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/15 pb-2.5">
                      <div className="flex items-center gap-2">
                        <Package
                          className="w-4 h-4 text-[var(--color-acento-secundario)]"
                          aria-hidden="true"
                        />
                        <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                          Material descontado
                        </h4>
                        <MetalBadge
                          label={String(salidasSesion.length)}
                          tono={salidasSesion.length > 0 ? 'ok' : 'neutral'}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={cargandoMovimientosSesion}
                        onClick={() =>
                          void cargarMovimientosSesion(form.ID_sesion)
                        }
                        className="text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${cargandoMovimientosSesion ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>
                          {cargandoMovimientosSesion
                            ? 'Actualizando...'
                            : 'Recargar'}
                        </span>
                      </button>
                    </div>

                    {errorMovimientosSesion && (
                      <p className="text-xs text-[var(--color-error)]" role="alert">
                        {errorMovimientosSesion}
                      </p>
                    )}

                    {cargandoMovimientosSesion && salidasSesion.length === 0 ? (
                      <div className="space-y-2 animate-pulse">
                        <div className="h-8 bg-[var(--color-texto-oscuro)]/10 rounded" />
                        <div className="h-8 bg-[var(--color-texto-oscuro)]/10 rounded" />
                      </div>
                    ) : salidasSesion.length === 0 ? (
                      <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                        {resultadoDescuento?.estado === 'sin_receta'
                          ? resultadoDescuento.mensajeSinReceta ||
                            'Este estilo no tiene receta definida. No se descontó material.'
                          : 'No hay salidas de material registradas para esta sesión.'}
                      </p>
                    ) : (
                      <ul className="border border-[var(--color-texto-oscuro)]/15 rounded-[4px] bg-white/70 divide-y divide-[var(--color-texto-oscuro)]/10 text-xs">
                        {salidasSesion.map((mov) => {
                          const itemCatalogo = indicePricing.mapaItems.get(
                            mov.Item_ID,
                          );
                          const itemReciente =
                            resultadoDescuento?.descontados.find(
                              (d) =>
                                d.movimientoId === mov.ID_movimiento ||
                                d.itemId === mov.Item_ID,
                            );
                          const nombre =
                            itemCatalogo?.Nombre ||
                            itemReciente?.nombre ||
                            mov.Item_ID;
                          const unidad =
                            itemCatalogo?.Unidad || itemReciente?.unidad || '';
                          return (
                            <li
                              key={mov.ID_movimiento}
                              className="px-3 py-2 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="font-medium text-[var(--color-texto-oscuro)] truncate">
                                  {nombre}
                                </p>
                                <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                                  {mov.Motivo} ·{' '}
                                  {formatearFechaHoraLog(mov.Fecha)}
                                </p>
                              </div>
                              <span className="font-mono font-semibold text-[var(--color-error)] tabular-nums whitespace-nowrap shrink-0">
                                −
                                {formatNumero(mov.Cantidad, regionLocale, {
                                  maximumFractionDigits: 4,
                                })}
                                {unidad ? ` ${unidad}` : ''}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      Los movimientos de salida son inmutables y no se revierten si la sesión cambia de estado. Para corregir el stock, registra un movimiento de tipo <strong>Ajuste</strong> en Inventario.
                    </p>
                  </div>
                )}

                {/* SEG.1 — Seguimiento de diseño */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 dinky-paper-inset space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/15 pb-2.5">
                      <div className="flex items-center gap-2">
                        <PenTool
                          className="w-4 h-4 text-[var(--color-acento-secundario)]"
                          aria-hidden="true"
                        />
                        <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                          Seguimiento de diseño
                        </h4>
                      </div>
                      <MetalBadge label={estadoBoceto} tono={tonoBoceto} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="seg-boceto-estado"
                          className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                        >
                          Estado del boceto
                        </label>
                        <select
                          id="seg-boceto-estado"
                          value={form.Boceto_estado ?? ''}
                          onChange={(e) => {
                            const nuevo = e.target.value;
                            const fechaAprob =
                              nuevo === 'Aprobado' &&
                              !(form.Boceto_fecha_aprobacion ?? '').trim()
                                ? fechaLocalHoyYYYYMMDD()
                                : (form.Boceto_fecha_aprobacion ?? '');
                            setForm({
                              ...form,
                              Boceto_estado: nuevo,
                              Boceto_fecha_aprobacion: fechaAprob,
                            });
                          }}
                          className="dinky-input-paper w-full px-3 py-2 text-sm"
                        >
                          <option value="">Sin definir</option>
                          {ESTADOS_BOCETO_OPCIONES.map((op) => (
                            <option key={op} value={op}>
                              {op}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="seg-boceto-fecha"
                          className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                        >
                          Fecha de aprobación
                        </label>
                        <input
                          id="seg-boceto-fecha"
                          type="date"
                          value={form.Boceto_fecha_aprobacion ?? ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              Boceto_fecha_aprobacion: e.target.value,
                            })
                          }
                          className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="seg-boceto-notas"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                      >
                        Notas de aprobación
                      </label>
                      <textarea
                        id="seg-boceto-notas"
                        rows={2}
                        maxLength={BLUEPRINT_LIMITS.sesion.Boceto_notas}
                        value={form.Boceto_notas ?? ''}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            Boceto_notas: e.target.value.slice(
                              0,
                              BLUEPRINT_LIMITS.sesion.Boceto_notas,
                            ),
                          })
                        }
                        placeholder="Ajustes pedidos por el cliente, referencias aprobadas..."
                        className="dinky-input-paper w-full px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  {/* SEG.1 — Post-cuidado */}
                  <div className="p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 dinky-paper-inset space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/15 pb-2.5">
                      <div className="flex items-center gap-2">
                        <ClipboardCheck
                          className="w-4 h-4 text-[var(--color-acento-secundario)]"
                          aria-hidden="true"
                        />
                        <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                          Post-cuidado
                        </h4>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--color-texto-oscuro)]">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(form.Curacion_limpieza)}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              Curacion_limpieza: e.target.checked,
                            })
                          }
                          className="rounded border-[var(--color-texto-oscuro)]/30 accent-[var(--color-acento-secundario)]"
                        />
                        <span>Limpieza</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(form.Curacion_crema)}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              Curacion_crema: e.target.checked,
                            })
                          }
                          className="rounded border-[var(--color-texto-oscuro)]/30 accent-[var(--color-acento-secundario)]"
                        />
                        <span>Crema</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(form.Curacion_proteccion)}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              Curacion_proteccion: e.target.checked,
                            })
                          }
                          className="rounded border-[var(--color-texto-oscuro)]/30 accent-[var(--color-acento-secundario)]"
                        />
                        <span>Protección</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <span className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                          Fecha de sesión
                        </span>
                        <div className="px-3 py-2 text-sm font-mono tabular-nums bg-white/60 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] text-[var(--color-texto-oscuro-suave)]">
                          {form.Fecha_sesión || 'Sin fecha'}
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="seg-fecha-retoque"
                          className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                        >
                          Fecha de retoque
                        </label>
                        <input
                          id="seg-fecha-retoque"
                          type="date"
                          value={form.Fecha_retoque ?? ''}
                          onChange={(e) =>
                            setForm({ ...form, Fecha_retoque: e.target.value })
                          }
                          className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="seg-curacion-notas"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                      >
                        Notas de curación
                      </label>
                      <textarea
                        id="seg-curacion-notas"
                        rows={2}
                        maxLength={BLUEPRINT_LIMITS.sesion.Curacion_notas}
                        value={form.Curacion_notas ?? ''}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            Curacion_notas: e.target.value.slice(
                              0,
                              BLUEPRINT_LIMITS.sesion.Curacion_notas,
                            ),
                          })
                        }
                        placeholder="Evolución de la piel, indicaciones entregadas, retoques necesarios..."
                        className="dinky-input-paper w-full px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* REM.1 — Recordatorio automático 48h */}
                {form.Estado === 'Confirmada' && (
                  <div className="p-3.5 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)]/90 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Bell
                          className="w-4 h-4 text-[var(--color-acento-secundario)] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-[var(--color-texto-oscuro)]">
                          Recordatorio automático 48h
                        </span>
                        <MetalBadge label={estadoRem} tono={tonoRem} />
                        {form.Recordatorio_48h_para && (
                          <span className="text-[11px] font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums">
                            Objetivo:{' '}
                            {formatearFechaHoraLog(form.Recordatorio_48h_para)}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {waRecordatorio24h.whatsappUrl ? (
                          <a
                            href={waRecordatorio24h.whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setAvisoRecordatorio48h(null)}
                            className="px-3 py-1.5 border border-[var(--color-exito)]/35 bg-[var(--color-exito-fondo)] hover:bg-[var(--color-exito-borde)] text-[var(--color-exito)] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <MessageCircle
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            WhatsApp 24h
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setAvisoRecordatorio48h({
                                tipo: 'info',
                                texto: MENSAJE_SIN_TELEFONO_WHATSAPP,
                              })
                            }
                            className="px-3 py-1.5 border border-[var(--color-exito)]/35 bg-[var(--color-exito-fondo)] hover:bg-[var(--color-exito-borde)] text-[var(--color-exito)] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <MessageCircle
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            WhatsApp 24h
                          </button>
                        )}
                        <DinkyMotionButton
                          type="button"
                          disabled={
                            enviandoRecordatorio48h ||
                            sendgridConfigurado === false ||
                            !(form.Correo_cliente ?? '').trim()
                          }
                          onClick={() => void handleEnviarRecordatorioAhora()}
                          className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Send className="w-3.5 h-3.5" aria-hidden="true" />
                          {enviandoRecordatorio48h
                            ? 'Enviando...'
                            : 'Enviar recordatorio ahora'}
                        </DinkyMotionButton>
                      </div>
                    </div>
                    {sendgridConfigurado === false && (
                      <p className="text-[11px] text-[var(--color-advertencia)]">
                        SendGrid no está configurado. Los recordatorios automáticos no se enviarán.
                      </p>
                    )}
                    {avisoRecordatorio48h && (
                      <p
                        role="status"
                        className={`text-[11px] ${
                          avisoRecordatorio48h.tipo === 'ok'
                            ? 'text-[var(--color-exito)]'
                            : avisoRecordatorio48h.tipo === 'info'
                              ? 'text-[var(--color-advertencia)]'
                              : 'text-[var(--color-error)]'
                        }`}
                      >
                        {avisoRecordatorio48h.texto}
                      </p>
                    )}
                  </div>
                )}

                {/* GCAL.1 — Google Calendar */}
                {(() => {
                  const eventIdVinculado = (
                    sesion.Google_calendar_event_id ??
                    form.Google_calendar_event_id ??
                    ''
                  ).trim();
                  const mostrarBloqueGcal =
                    form.Estado === 'Confirmada' || Boolean(eventIdVinculado);
                  if (!mostrarBloqueGcal) return null;
                  const hayCambiosHorarioSinGuardar =
                    (form.Fecha_sesión || '').trim() !==
                      (sesion.Fecha_sesión || '').trim() ||
                    (form.Hora_sesión || '').trim() !==
                      (sesion.Hora_sesión || '').trim() ||
                    (form.Duracion_estimada ?? null) !==
                      (sesion.Duracion_estimada ?? null);
                  const sesionGuardadaParaSync: Sesion = eventIdVinculado
                    ? { ...sesion, Google_calendar_event_id: eventIdVinculado }
                    : sesion;
                  const dispararManual = (
                    tipo: 'crear' | 'actualizar' | 'eliminar',
                  ) => {
                    setAvisoCalendar(null);
                    const res = onSolicitarSyncGoogleCalendar?.({
                      tipo,
                      sesion: sesionGuardadaParaSync,
                      cliente: clienteVinculado,
                      horasEstandar: pricingParams?.Horas_sesion_estandar,
                      onResultado: (r: ResultadoSyncGoogleCalendar) => setAvisoCalendar(r),
                    });
                    if (res) setAvisoCalendar(res);
                  };
                  return (
                    <div className="p-3.5 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)]/90 space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <Calendar
                            className="w-4 h-4 text-[var(--color-acento-secundario)] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="font-semibold text-[var(--color-texto-oscuro)]">
                            Google Calendar
                          </span>
                          <MetalBadge
                            label={
                              eventIdVinculado
                                ? 'Evento vinculado'
                                : 'Sin evento'
                            }
                            tono={eventIdVinculado ? 'ok' : 'neutral'}
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {googleCalendarConectado ? (
                            eventIdVinculado ? (
                              <>
                                <DinkyMotionButton
                                  type="button"
                                  disabled={guardando}
                                  onClick={() => dispararManual('actualizar')}
                                  className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                                >
                                  <RefreshCw
                                    className="w-3.5 h-3.5"
                                    aria-hidden="true"
                                  />
                                  Actualizar evento
                                </DinkyMotionButton>
                                <DinkyMotionButton
                                  type="button"
                                  disabled={guardando}
                                  onClick={() => dispararManual('eliminar')}
                                  className="px-3 py-1.5 border border-[var(--color-error)]/35 bg-[var(--color-error-fondo)] hover:bg-[var(--color-error-borde)] text-[var(--color-error)] text-xs font-medium rounded-[4px] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                                >
                                  <Trash2
                                    className="w-3.5 h-3.5"
                                    aria-hidden="true"
                                  />
                                  Eliminar de Calendar
                                </DinkyMotionButton>
                              </>
                            ) : (
                              <DinkyMotionButton
                                type="button"
                                disabled={guardando}
                                onClick={() => dispararManual('crear')}
                                className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <CalendarPlus
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                Crear evento en Calendar
                              </DinkyMotionButton>
                            )
                          ) : (
                            onIrAIntegraciones && (
                              <DinkyMotionButton
                                type="button"
                                onClick={onIrAIntegraciones}
                                className="px-3 py-1.5 border border-[var(--color-advertencia-media)]/50 bg-white hover:bg-[var(--color-advertencia-fondo)] text-[var(--color-advertencia)] text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap"
                              >
                                Ir a Integraciones
                              </DinkyMotionButton>
                            )
                          )}
                        </div>
                      </div>
                      {!googleCalendarConectado && (
                        <p className="text-[11px] text-[var(--color-advertencia)]">
                          {MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO}
                        </p>
                      )}
                      {googleCalendarConectado && hayCambiosHorarioSinGuardar && (
                        <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                          Tienes cambios de fecha, hora o duración sin guardar. Pulsa «Guardar y recalcular» para sincronizar el nuevo horario.
                        </p>
                      )}
                    </div>
                  );
                })()}

                <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                  Los cambios de horario, artista, control financiero, diseño, post-cuidado y notas internas se guardan con «Guardar y recalcular».
                </p>
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="sm:col-span-2 lg:col-span-4">
            <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
              Notas de la sesión
            </label>
            <textarea
              rows={3}
              value={obtenerNotasGenerales(form.Notas_sesión)}
              onChange={(e) =>
                setForm({
                  ...form,
                  Notas_sesión: actualizarNotasGenerales(
                    form.Notas_sesión,
                    e.target.value,
                  ),
                })
              }
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            />
          </div>

        </div>
      </form>
    </>
  );
};
