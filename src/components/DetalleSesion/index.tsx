import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatFechaHora, formatNumero } from '../../utils/formatoRegional';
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


import { useDetalleSesion } from './useDetalleSesion';
import { DetalleSesionQRSection } from './QR';
import { DetalleSesionEdicionSection } from './Edicion';

export type { DetalleSesionViewProps } from './helpers';

export const DetalleSesionView: React.FC<DetalleSesionViewProps> = (props) => {
  if (!props.sesion) {
    return (
      <div className="dinky-paper-sheet p-10 text-center">
        <BinderClip />
        <p className="text-sm text-[var(--color-texto-oscuro-suave)]">
          Selecciona una sesión desde el historial o desde la ficha de un cliente para ver su diagnóstico completo y Cédula de Autor.
        </p>
      </div>
    );
  }
  return <DetalleSesionLoaded {...props} sesion={props.sesion} />;
};

const DetalleSesionLoaded: React.FC<DetalleSesionViewProps & { sesion: Sesion }> = (props) => {
  const ctx = useDetalleSesion(props);
  const {
    alertasCriticas,
    avisoMigracionSesion,
    cargandoLogs,
    clienteVinculado,
    codigoCitaMostrar,
    eliminandoCita,
    errorEliminar,
    errorLogs,
    esDueno,
    form,
    grupoHistorialAbierto,
    guardando,
    guardandoConsulta,
    handleConfirmarEliminarCita,
    handleGuardarConsultaPresencial,
    hayAlertaCriticaRoja,
    historialEstados,
    logsSesion,
    modalConsultaAbierto,
    modalEliminarAbierto,
    recomendacionesRef,
    sesion,
    setErrorEliminar,
    setForm,
    setGrupoHistorialAbierto,
    setModalConsultaAbierto,
    setModalEliminarAbierto,
    setRecargaLogsTick,
    setTutorialSesionAbierto,
    tutorialSesionAbierto,
  } = ctx;

  if (!form || !sesion) return null;

  return (
    <div className="w-full max-w-full min-w-0 overflow-x-clip space-y-5 sm:space-y-6">
      <DetalleSesionQRSection ctx={ctx} />
      {avisoMigracionSesion && (
        <div
          role="status"
          className={`no-print p-3.5 rounded-[4px] border text-xs flex items-start gap-2.5 ${
            avisoMigracionSesion.metodo === 'extraida'
              ? 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)] text-[var(--color-exito)]'
              : 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-media)] text-[var(--color-advertencia)]'
          }`}
        >
          {avisoMigracionSesion.metodo === 'extraida' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>{avisoMigracionSesion.mensaje}</span>
        </div>
      )}

      {/* AGEND.1 — Banner de campos pendientes de completar en consulta */}
      {sesionTieneCamposPendientesConsulta(form, clienteVinculado) && (
        <div
          role="alert"
          className="no-print p-4 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[var(--color-advertencia-oscuro)]"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle className="w-4 h-4 text-[var(--color-advertencia)] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5 text-xs sm:text-sm">
              <p className="font-semibold">
                Esta sesión tiene campos pendientes de completar en consulta. Complétalos el día de la cita.
              </p>
              <p className="text-[11px] opacity-90">
                Pendiente:{' '}
                {obtenerCamposPendientesConsulta(form, clienteVinculado).join(' · ')}
              </p>
            </div>
          </div>
          {clienteVinculado && (
            <DinkyMotionButton
              type="button"
              onClick={() => setModalConsultaAbierto(true)}
              className="self-start sm:self-auto px-4 py-2 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap shrink-0"
            >
              Completar en consulta
            </DinkyMotionButton>
          )}
        </div>
      )}

      {/* CONS.1 — Aviso si falta foto de cédula */}
      {(!clienteVinculado?.Foto_cedula_frontal?.trim() ||
        !clienteVinculado?.Foto_cedula_trasera?.trim()) && (
        <div
          role="status"
          className="no-print px-4 py-2.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-error)]"
        >
          <span className="font-medium inline-flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            Falta foto de cédula. Tómala en consulta.
          </span>
          {clienteVinculado && (
            <button
              type="button"
              onClick={() => setModalConsultaAbierto(true)}
              className="underline font-semibold whitespace-nowrap hover:opacity-80"
            >
              Abrir consulta
            </button>
          )}
        </div>
      )}

      {/* NAV.6 — GRUPO 1: CLIENTE Y ESTADO */}
      <div className="no-print flex items-center gap-3 pt-1 pb-0.5 border-b border-[var(--color-borde)]/35">
        <span className="text-[11px] font-heading font-semibold uppercase tracking-[0.16em] text-[var(--color-acento)]">
          Cliente y estado
        </span>
        <span className="text-[11px] text-[var(--color-texto-claro-suave)]">
          Resumen, estado actual y alertas críticas
        </span>
      </div>

      {/* Alertas críticas (ALC.1) */}
      <section
        aria-label="Alertas críticas"
        className={`no-print rounded-[4px] border px-4 py-3 ${
          alertasCriticas.length === 0
            ? 'bg-[var(--color-superficie-oscura)] border-[var(--color-borde)]/50 text-[var(--color-neutro-claro)]'
            : hayAlertaCriticaRoja
              ? 'bg-[var(--color-error-fondo)] border-[var(--color-error-intenso)]/60 text-[var(--color-acento-secundario-oscuro)]'
              : 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-media)]/60 text-[var(--color-advertencia-oscuro)]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2">
            {alertasCriticas.length === 0 ? (
              <CheckCircle2
                className="w-4 h-4 text-emerald-400 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <ShieldAlert
                className={`w-4 h-4 shrink-0 ${
                  hayAlertaCriticaRoja ? 'text-[var(--color-error-intenso)]' : 'text-[var(--color-advertencia)]'
                }`}
                aria-hidden="true"
              />
            )}
            <h2 className="font-heading text-xs font-semibold uppercase tracking-wider">
              Alertas críticas
              {alertasCriticas.length > 0 ? ` (${alertasCriticas.length})` : ''}
            </h2>
          </div>
          {alertasCriticas.length === 0 && (
            <span className="text-xs text-[var(--color-texto-claro-suave)]">Sin alertas críticas.</span>
          )}
        </div>

        {alertasCriticas.length > 0 && (
          <div className="mt-2.5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {alertasCriticas.map((alerta) => {
              const Icono =
                alerta.icono === 'alergias'
                  ? AlertTriangle
                  : alerta.icono === 'anticoagulantes'
                    ? Pill
                    : alerta.icono === 'menor'
                      ? UserCheck
                      : alerta.icono === 'complejidad'
                        ? Ruler
                        : alerta.icono === 'presupuesto'
                          ? DollarSign
                          : Activity;
              const claseItem =
                alerta.tono === 'critico'
                  ? 'bg-white border-[var(--color-error-borde)] text-[var(--color-acento-secundario-oscuro)]'
                  : 'bg-white border-[var(--color-advertencia-borde)] text-[var(--color-advertencia-oscuro)]';
              const claseIcono =
                alerta.tono === 'critico' ? 'text-[var(--color-error-intenso)]' : 'text-[var(--color-advertencia)]';
              const contenido = (
                <>
                  <Icono
                    className={`w-4 h-4 shrink-0 mt-0.5 ${claseIcono}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold leading-tight">
                      {alerta.titulo}
                    </div>
                    <p className="text-[11px] leading-snug opacity-90 mt-0.5 break-words">
                      {alerta.detalle}
                    </p>
                  </div>
                </>
              );
              if (alerta.irARecomendaciones) {
                return (
                  <button
                    key={alerta.id}
                    type="button"
                    onClick={() =>
                      recomendacionesRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start',
                      })
                    }
                    className={`flex items-start gap-2 rounded-[4px] border px-2.5 py-2 text-left hover:brightness-95 transition ${claseItem}`}
                    title="Ver recomendaciones de consulta"
                  >
                    {contenido}
                  </button>
                );
              }
              return (
                <div
                  key={alerta.id}
                  className={`flex items-start gap-2 rounded-[4px] border px-2.5 py-2 ${claseItem}`}
                >
                  {contenido}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <DetalleSesionEdicionSection ctx={ctx} />
      {/* NAV.6 — GRUPO 5: HISTORIAL (cerrado por defecto) */}
      <div className="no-print space-y-4 pt-2">
        <button
          type="button"
          aria-expanded={grupoHistorialAbierto}
          onClick={() => setGrupoHistorialAbierto((v) => !v)}
          className="w-full px-4 py-3 rounded-[4px] bg-[var(--color-superficie-oscura)] hover:bg-[var(--color-fondo-elevado)] border border-[var(--color-borde)]/40 text-left flex items-center justify-between gap-3 transition-colors"
        >
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <span className="text-[11px] font-heading font-semibold uppercase tracking-[0.16em] text-[var(--color-acento)]">
              Historial
            </span>
            <span className="text-[11px] text-[var(--color-texto-claro-suave)]">
              {historialEstados.length} estados
              {esDueno ? ` · ${logsSesion.length} cambios` : ''} · Notas internas
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--color-texto-claro-suave)] shrink-0">
            {grupoHistorialAbierto ? 'Ocultar' : 'Mostrar'}
            {grupoHistorialAbierto ? (
              <ChevronDown className="w-4 h-4 text-[var(--color-acento)]" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[var(--color-acento)]" aria-hidden="true" />
            )}
          </span>
        </button>

        {grupoHistorialAbierto && (
          <div className="space-y-6">
            <section className="no-print dinky-paper-sheet p-3.5 sm:p-6 space-y-4 min-w-0">
              <BinderClip />
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3.5">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                  <h3 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                    Historial de estados
                  </h3>
                  <MetalBadge
                    label={String(historialEstados.length)}
                    tono={historialEstados.length > 0 ? 'neutral' : 'ok'}
                  />
                </div>
                {historialEstados.length > 0 && (
                  <span className="text-xs text-[var(--color-texto-oscuro-suave)]">
                    Orden cronológico
                  </span>
                )}
              </div>

              {historialEstados.length === 0 ? (
                <div className="dinky-paper-inset p-4 text-xs text-[var(--color-texto-oscuro-suave)]">
                  Sin historial de estados.
                </div>
              ) : (
                <ol className="relative border-l-2 border-[var(--color-texto-oscuro)]/18 ml-2.5 pl-5 space-y-4 py-1">
                  {historialEstados.map((item, idx) => {
                    const esUltimo =
                      idx === historialEstados.length - 1 &&
                      item.estado === form.Estado;
                    return (
                      <li
                        key={`${item.timestamp}-${item.estado}-${idx}`}
                        className="relative"
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute -left-[27px] top-1.5 w-3 h-3 rounded-full ring-4 ring-[var(--color-papel-claro)] ${colorPuntoEstado(item.estado)}`}
                        />
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <EstadoMetalBadge estado={item.estado} />
                          {esUltimo && (
                            <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-acento-secundario)]">
                              Actual
                            </span>
                          )}
                          <span className="font-mono text-xs tabular-nums text-[var(--color-texto-oscuro-suave)]">
                            {formatearFechaHoraLog(item.timestamp)}
                          </span>
                        </div>
                        <div className="mt-1 text-xs font-mono text-[var(--color-texto-oscuro-suave)] break-all">
                          {item.usuario === 'público'
                            ? 'Cliente (público)'
                            : item.usuario}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>

            {esDueno && (
              <section className="no-print dinky-paper-sheet p-3.5 sm:p-6 space-y-4 min-w-0">
                <BinderClip />
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3.5">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                    <h3 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                      Historial de cambios
                    </h3>
                    <MetalBadge
                      label={String(logsSesion.length)}
                      tono={logsSesion.length > 0 ? 'neutral' : 'ok'}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={cargandoLogs}
                    onClick={() => setRecargaLogsTick((t) => t + 1)}
                    className="px-2.5 py-1 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] rounded-[4px] text-xs font-medium text-[var(--color-texto-oscuro)] inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${cargandoLogs ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    Actualizar
                  </button>
                </div>

                {errorLogs && (
                  <div className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
                    {errorLogs}
                  </div>
                )}

                {cargandoLogs ? (
                  <div className="py-4 text-xs text-[var(--color-texto-oscuro-suave)]">
                    {obtenerMensajeCargaAleatorio()}
                  </div>
                ) : logsSesion.length === 0 ? (
                  <div className="dinky-paper-inset p-4 text-xs text-[var(--color-texto-oscuro-suave)]">
                    Aún no hay cambios de fecha o estado registrados para esta sesión.
                  </div>
                ) : (
                  <div className="w-full max-w-full overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[var(--color-texto-oscuro)]/15 text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                          <th className="py-2 pr-3 whitespace-nowrap">Fecha</th>
                          <th className="py-2 pr-3 whitespace-nowrap">Campo</th>
                          <th className="py-2 pr-3 whitespace-nowrap">Anterior → Nuevo</th>
                          <th className="py-2 pr-3 whitespace-nowrap">Usuario</th>
                          <th className="py-2 whitespace-nowrap">Motivo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--color-texto-oscuro)]/12">
                        {logsSesion.map((log) => (
                          <tr key={log.id} className="align-top">
                            <td className="py-2.5 pr-3 font-mono tabular-nums text-[var(--color-texto-oscuro-suave)] whitespace-nowrap">
                              {formatearFechaHoraLog(log.Timestamp)}
                            </td>
                            <td className="py-2.5 pr-3 font-medium text-[var(--color-texto-oscuro)] whitespace-nowrap">
                              {etiquetaCampoLog(log.Campo)}
                            </td>
                            <td className="py-2.5 pr-3 text-[var(--color-texto-oscuro)]">
                              <span className="font-mono text-[var(--color-texto-oscuro-suave)]">
                                {log.Valor_anterior || '—'}
                              </span>{' '}
                              <span aria-hidden="true" className="text-[var(--color-acento-secundario)]">
                                →
                              </span>{' '}
                              <span className="font-mono font-semibold text-[var(--color-texto-oscuro)]">
                                {log.Valor_nuevo || '—'}
                              </span>
                            </td>
                            <td className="py-2.5 pr-3 font-mono text-[var(--color-texto-oscuro-suave)] break-all">
                              {log.Usuario}
                            </td>
                            <td className="py-2.5 text-[var(--color-texto-oscuro-suave)] max-w-xs break-words">
                              {log.Motivo || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            <section className="no-print dinky-paper-sheet p-3.5 sm:p-6 space-y-3 min-w-0">
              <BinderClip />
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
                <label
                  htmlFor="detalle-notas-internas"
                  className="inline-flex items-center gap-1.5 font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
                >
                  <Lock className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                  Notas internas
                </label>
                <span className="text-[11px] font-medium text-[var(--color-texto-oscuro-suave)]">
                  Solo uso interno del tatuador
                </span>
              </div>
              <textarea
                id="detalle-notas-internas"
                rows={3}
                maxLength={BLUEPRINT_LIMITS.sesion.Notas_internas}
                value={form.Notas_internas ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    Notas_internas: e.target.value.slice(
                      0,
                      BLUEPRINT_LIMITS.sesion.Notas_internas,
                    ),
                  })
                }
                placeholder="Observaciones privadas de la sesión, ajustes técnicos, sensibilidades o recordatorios solo para ti..."
                className="dinky-input-paper w-full px-3 py-2 text-sm"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--color-texto-oscuro-suave)]">
                <span>
                  No se muestran en la Cédula de Autor, en el formulario público ni al cliente. Se guardan con «Guardar y recalcular».
                </span>
                <span className="font-mono tabular-nums">
                  {(form.Notas_internas ?? '').length}/
                  {BLUEPRINT_LIMITS.sesion.Notas_internas}
                </span>
              </div>
            </section>
          </div>
        )}
      </div>

      {modalEliminarAbierto && (
        <div className="no-print fixed inset-0 z-50 bg-[var(--color-fondo-oscuro)]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-eliminar-cita-titulo"
            className="dinky-paper-sheet max-w-md w-full p-6 space-y-5"
          >
            <BinderClip />
            <div className="flex items-start gap-3">
              <div className="p-2 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-[var(--color-error)] shrink-0">
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2
                  id="modal-eliminar-cita-titulo"
                  className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
                >
                  Eliminar cita
                </h2>
                <p className="text-sm text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                  ¿Eliminar la cita{' '}
                  <strong className="font-mono text-[var(--color-texto-oscuro)]">{form.ID_sesion}</strong>
                  ? Se borrará también su código de cita{' '}
                  <strong className="font-mono text-[var(--color-texto-oscuro)]">{codigoCitaMostrar}</strong>{' '}
                  y no se puede deshacer.
                </p>
              </div>
            </div>

            {errorEliminar && (
              <div className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
                {errorEliminar}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--color-texto-oscuro)]/15">
              <DinkyMotionButton
                type="button"
                disabled={eliminandoCita}
                onClick={() => {
                  setModalEliminarAbierto(false);
                  setErrorEliminar(null);
                }}
                className="px-4 py-2 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] text-xs sm:text-sm font-medium text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel)] rounded-[4px] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                Cancelar
              </DinkyMotionButton>
              <DinkyMotionButton
                type="button"
                disabled={eliminandoCita}
                onClick={() => void handleConfirmarEliminarCita()}
                className="px-4 py-2 bg-[var(--color-error)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs sm:text-sm font-semibold rounded-[4px] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {eliminandoCita ? 'Eliminando...' : 'Eliminar definitivamente'}
              </DinkyMotionButton>
            </div>
          </div>
        </div>
      )}

      <TutorialSesionModal
        abierto={tutorialSesionAbierto}
        onCerrar={() => setTutorialSesionAbierto(false)}
      />

      {clienteVinculado && (
        <CompletarConsultaModal
          abierto={modalConsultaAbierto}
          sesion={form}
          cliente={clienteVinculado}
          guardando={guardandoConsulta}
          onCerrar={() => setModalConsultaAbierto(false)}
          onGuardar={handleGuardarConsultaPresencial}
        />
      )}
    </div>
  );
};
