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

export const DetalleSesionVerbalizacionSection: React.FC<{ ctx: DetalleSesionCtx }> = ({ ctx }) => {
  const {
    actualizarCampoVerbalizacion,
    calidadResultado,
    claseTextoOrigen,
    clienteHizoRitual,
    formatearOrigenEtiqueta,
    hayOrigenes,
    ideaSorpresaPanel1,
    ideaSorpresaPanel2,
    inconsistencia,
    inputIntento1PanelRef,
    inputIntento2PanelRef,
    mostrarSeccionVerbalizacion,
    origenesRitual,
    pasoVerbalizacionPanel,
    preguntaPaso2Panel,
    reducedMotion,
    sacudirSorpresaPanel1,
    setIdeaSorpresaPanel1,
    setIdeaSorpresaPanel2,
    setMostrarVerbalizacionManual,
    setPasoVerbalizacionPanel,
    setSacudirSorpresaPanel1,
    tonoCalidadResultado,
    verbalizacion,
    verbalizacionSeccionRef,
  } = ctx;
  return (
    <>
        {clienteHizoRitual && (
          !mostrarSeccionVerbalizacion ? (
            <div
              ref={verbalizacionSeccionRef}
              className="border-t border-[var(--color-texto-oscuro)]/15 pt-6 scroll-mt-6"
            >
              <div className="p-4 rounded-[4px] border border-dashed border-[var(--color-texto-oscuro)]/25 dinky-paper-inset flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                    Verbalización guiada pendiente
                  </h4>
                  <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] mt-0.5">
                    Este apartado permanece oculto hasta que decidas iniciar o completar la verbalización.
                  </p>
                </div>
                <DinkyMotionButton
                  type="button"
                  onClick={() => setMostrarVerbalizacionManual(true)}
                  className="self-start sm:self-auto px-3 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap"
                >
                  Completar verbalización
                </DinkyMotionButton>
              </div>
            </div>
          ) : (
        <div
          ref={verbalizacionSeccionRef}
          className="border-t border-[var(--color-texto-oscuro)]/15 pt-6 space-y-4 scroll-mt-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h4 className="font-heading text-sm font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                Verbalización guiada
              </h4>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
                Flujo paso a paso en consulta para concretar y confirmar la figura.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {calidadResultado && (
                <MetalBadge label={calidadResultado} tono={tonoCalidadResultado as "neutral" | "ok" | "alerta" | "critico" | "cobre"} />
              )}
              {verbalizacion.Categoria && (
                <MetalBadge label={`Categoría: ${verbalizacion.Categoria}`} tono="cobre" />
              )}
              <span className="font-mono text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums">
                Paso {pasoVerbalizacionPanel} de 5
              </span>
            </div>
          </div>

          {hayOrigenes && (
            <div className="p-3.5 dinky-paper-inset rounded-[4px] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-heading text-xs uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                  Origen de las respuestas del ritual
                </span>
                {calidadResultado && (
                  <span className="text-xs font-medium text-[var(--color-texto-oscuro-suave)]">
                    Marca: <strong className="text-[var(--color-texto-oscuro)]">{calidadResultado}</strong>
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1.5 text-xs">
                <div>
                  <span className="text-[var(--color-texto-oscuro-suave)]">Intento 1: </span>
                  <span className="text-[var(--color-texto-oscuro)]">
                    {verbalizacion.Intento_1 || 'Sin respuesta'}
                  </span>
                  {origenesRitual.Intento_1 && (
                    <span className={`ml-1.5 ${claseTextoOrigen(origenesRitual.Intento_1)}`}>
                      · {formatearOrigenEtiqueta(origenesRitual.Intento_1)}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-[var(--color-texto-oscuro-suave)]">Intento 2: </span>
                  <span className="text-[var(--color-texto-oscuro)]">
                    {verbalizacion.Intento_2 || 'Sin respuesta'}
                  </span>
                  {origenesRitual.Intento_2 && (
                    <span className={`ml-1.5 ${claseTextoOrigen(origenesRitual.Intento_2)}`}>
                      · {formatearOrigenEtiqueta(origenesRitual.Intento_2)}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-[var(--color-texto-oscuro-suave)]">Categoría: </span>
                  <span className="text-[var(--color-texto-oscuro)]">
                    {verbalizacion.Categoria || '—'}
                  </span>
                  {origenesRitual.Categoria && (
                    <span className={`ml-1.5 ${claseTextoOrigen(origenesRitual.Categoria)}`}>
                      · {formatearOrigenEtiqueta(origenesRitual.Categoria)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Barra de progreso interactiva */}
          <div className="space-y-2">
            <div className="w-full h-1.5 bg-[var(--color-papel)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--color-acento-secundario)] transition-all duration-300"
                style={{ width: `${(pasoVerbalizacionPanel / 5) * 100}%` }}
              />
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {PASOS_VERBALIZACION_PANEL.map((p) => {
                const activo = pasoVerbalizacionPanel === p.numero;
                return (
                  <button
                    key={p.numero}
                    type="button"
                    onClick={() => setPasoVerbalizacionPanel(p.numero)}
                    className={`px-2 py-1.5 text-left rounded-[4px] border text-[11px] transition-colors truncate ${
                      activo
                        ? 'border-[var(--color-acento-secundario)] bg-white font-semibold text-[var(--color-texto-oscuro)]'
                        : 'border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]'
                    }`}
                    title={p.titulo}
                  >
                    <span className="font-mono mr-1">{p.numero}.</span>
                    <span className="hidden sm:inline">{p.titulo.split('·')[1]?.trim() || p.titulo}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {inconsistencia.tipo !== 'ninguna' && (
            <div
              role="status"
              className="p-3.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] flex items-start gap-2.5"
            >
              <AlertTriangle
                className="w-4 h-4 text-[var(--color-error)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-xs sm:text-sm font-medium text-[var(--color-error)]">
                {inconsistencia.mensaje}
              </p>
            </div>
          )}

          <div className="p-4 sm:p-5 dinky-paper-inset rounded-[4px] overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={`panel-verb-${pasoVerbalizacionPanel}`}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -14 }}
                transition={{ duration: reducedMotion ? 0.15 : 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                {pasoVerbalizacionPanel === 1 && (
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="detalle-verb-intento1"
                        className="block text-sm font-semibold text-[var(--color-texto-oscuro)]"
                      >
                        Intento 1 — Pregunta base
                      </label>
                      <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed mt-1">
                        {PREGUNTA_BASE_VERBALIZACION_GUIA}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        ref={inputIntento1PanelRef}
                        id="detalle-verb-intento1"
                        type="text"
                        value={verbalizacion.Intento_1}
                        onChange={(e) => {
                          const val = e.target.value;
                          const norm = val.trim().toLowerCase();
                          const usaConector = SUGERENCIAS_VERBALIZACION_1.some((s) =>
                            norm.startsWith(s.prefijoGuardado.toLowerCase()),
                          );
                          actualizarCampoVerbalizacion(
                            { Intento_1: val },
                            {
                              Intento_1: esRespuestaIndefinida(val)
                                ? 'Azar'
                                : usaConector
                                  ? 'Guiada'
                                  : 'Original',
                            },
                          );
                        }}
                        placeholder="Ej. Un colibrí, una brújula, un roble..."
                        className="dinky-input-paper flex-1 px-3 py-2 text-sm"
                      />
                      <motion.button
                        type="button"
                        animate={
                          sacudirSorpresaPanel1 && !reducedMotion
                            ? { rotate: [0, -3, 3, -2, 0] }
                            : { rotate: 0 }
                        }
                        transition={{ duration: 0.35 }}
                        onAnimationComplete={() => setSacudirSorpresaPanel1(false)}
                        onClick={() => {
                          setSacudirSorpresaPanel1(true);
                          setIdeaSorpresaPanel1((prev) =>
                            elegirIdeaAleatoriaSegura(prev),
                          );
                        }}
                        className="px-3.5 py-2 border border-[var(--color-texto-oscuro)]/25 bg-white hover:border-[var(--color-cobre)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Shuffle className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                        Sorpréndeme
                      </motion.button>
                    </div>

                    {ideaSorpresaPanel1 && (
                      <div className="p-3 bg-white border border-[var(--color-texto-oscuro)]/15 rounded-[4px] space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[var(--color-texto-oscuro-suave)]">
                            Idea para inspirar la conversación
                          </span>
                          <button
                            type="button"
                            onClick={() => setIdeaSorpresaPanel1(null)}
                            className="text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]"
                          >
                            Cerrar
                          </button>
                        </div>
                        <p className="font-serif italic text-sm text-[var(--color-texto-oscuro)]">
                          &ldquo;{ideaSorpresaPanel1}&rdquo;
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <DinkyMotionButton
                            type="button"
                            onClick={() => {
                              actualizarCampoVerbalizacion(
                                { Intento_1: ideaSorpresaPanel1 },
                                { Intento_1: 'Recomendada' },
                              );
                              setIdeaSorpresaPanel1(null);
                            }}
                            className="px-3 py-1.5 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Usar idea
                          </DinkyMotionButton>
                          <DinkyMotionButton
                            type="button"
                            onClick={() =>
                              setIdeaSorpresaPanel1((prev) =>
                                elegirIdeaAleatoriaSegura(prev),
                              )
                            }
                            className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1"
                          >
                            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                            Otra idea
                          </DinkyMotionButton>
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-[var(--color-texto-oscuro-suave)]">
                        Conectores narrativos para desbloquear al cliente:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {SUGERENCIAS_VERBALIZACION_1.map((sug) => (
                          <button
                            key={sug.id}
                            type="button"
                            onClick={() => {
                              actualizarCampoVerbalizacion(
                                { Intento_1: `${sug.prefijoGuardado} ` },
                                { Intento_1: 'Guiada' },
                              );
                              setTimeout(() => {
                                inputIntento1PanelRef.current?.focus();
                              }, 0);
                            }}
                            className="px-2.5 py-1 text-xs border border-[var(--color-texto-oscuro)]/20 bg-white hover:border-[var(--color-acento-secundario)] text-[var(--color-texto-oscuro)] rounded-[4px] transition-colors"
                          >
                            {sug.conector}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {pasoVerbalizacionPanel === 2 && (
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="detalle-verb-intento2"
                        className="block text-sm font-semibold text-[var(--color-texto-oscuro)]"
                      >
                        Intento 2 — Primer apoyo
                      </label>
                      <p className="text-xs text-[var(--color-texto-oscuro)] leading-relaxed mt-1">
                        {preguntaPaso2Panel}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        ref={inputIntento2PanelRef}
                        id="detalle-verb-intento2"
                        type="text"
                        value={verbalizacion.Intento_2}
                        onChange={(e) => {
                          const val = e.target.value;
                          const norm = val.trim().toLowerCase();
                          const usaConector = CONECTORES_ESCENA_INTENTO_2.some((c) =>
                            norm.startsWith(c.prefijo.toLowerCase()),
                          );
                          actualizarCampoVerbalizacion(
                            { Intento_2: val },
                            {
                              Intento_2: esRespuestaIndefinida(val)
                                ? 'Azar'
                                : usaConector
                                  ? 'Guiada'
                                  : 'Original',
                            },
                          );
                        }}
                        placeholder="Imagen o escena que surge al unir las tres cartas"
                        className="dinky-input-paper flex-1 px-3 py-2 text-sm"
                      />
                      <DinkyMotionButton
                        type="button"
                        onClick={() =>
                          setIdeaSorpresaPanel2((prev) =>
                            elegirIdeaAleatoriaSegura(prev),
                          )
                        }
                        className="px-3.5 py-2 border border-[var(--color-texto-oscuro)]/25 bg-white hover:border-[var(--color-cobre)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Shuffle className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                        Sorpréndeme
                      </DinkyMotionButton>
                    </div>

                    {ideaSorpresaPanel2 && (
                      <div className="p-3 bg-white border border-[var(--color-texto-oscuro)]/15 rounded-[4px] space-y-2.5">
                        <p className="font-serif italic text-sm text-[var(--color-texto-oscuro)]">
                          &ldquo;{ideaSorpresaPanel2}&rdquo;
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <DinkyMotionButton
                            type="button"
                            onClick={() => {
                              actualizarCampoVerbalizacion(
                                { Intento_2: ideaSorpresaPanel2 },
                                { Intento_2: 'Recomendada' },
                              );
                              setIdeaSorpresaPanel2(null);
                            }}
                            className="px-3 py-1.5 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px]"
                          >
                            Usar escena
                          </DinkyMotionButton>
                          <button
                            type="button"
                            onClick={() => setIdeaSorpresaPanel2(null)}
                            className="text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]"
                          >
                            Cerrar
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-[var(--color-texto-oscuro-suave)]">
                        Conectores narrativos de escena:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {CONECTORES_ESCENA_INTENTO_2.map((con) => (
                          <button
                            key={con.id}
                            type="button"
                            onClick={() => {
                              actualizarCampoVerbalizacion(
                                { Intento_2: `${con.prefijo} ` },
                                { Intento_2: 'Guiada' },
                              );
                              setTimeout(() => {
                                inputIntento2PanelRef.current?.focus();
                              }, 0);
                            }}
                            className="px-2.5 py-1 text-xs border border-[var(--color-texto-oscuro)]/20 bg-white hover:border-[var(--color-acento-secundario)] text-[var(--color-texto-oscuro)] rounded-[4px] transition-colors"
                          >
                            {con.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {pasoVerbalizacionPanel === 3 && (
                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="detalle-verb-intento3"
                        className="block text-sm font-semibold text-[var(--color-texto-oscuro)]"
                      >
                        Intento 3 — Propuesta del tatuador
                      </label>
                      <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
                        Formula una figura concreta en consulta y registra si resonó con el cliente.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="detalle-verb-intento3"
                          className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                        >
                          Propuesta sugerida
                        </label>
                        <input
                          id="detalle-verb-intento3"
                          type="text"
                          value={verbalizacion.Intento_3}
                          onChange={(e) =>
                            actualizarCampoVerbalizacion({ Intento_3: e.target.value })
                          }
                          placeholder="Propuesta de figura sugerida en consulta"
                          className="dinky-input-paper w-full px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                          Confirmación de la propuesta
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {CONFIRMACIONES_VERBALIZACION.map((op) => {
                            const activa = verbalizacion.Intento_3_confirmacion === op;
                            return (
                              <button
                                key={op}
                                type="button"
                                onClick={() =>
                                  actualizarCampoVerbalizacion({
                                    Intento_3_confirmacion: activa ? '' : op,
                                  })
                                }
                                className={`px-3.5 py-2 text-xs font-medium border rounded-[4px] transition-colors ${
                                  activa
                                    ? 'border-[var(--color-acento-secundario)] bg-white text-[var(--color-acento-secundario)] font-semibold'
                                    : 'border-[var(--color-texto-oscuro)]/20 bg-white/80 text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]'
                                }`}
                              >
                                {op}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {pasoVerbalizacionPanel === 4 && (
                  <div className="space-y-4">
                    <div>
                      <h5 className="text-sm font-semibold text-[var(--color-texto-oscuro)]">
                        Síntesis de figura y categoría
                      </h5>
                      <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
                        Consolida la figura acordada, su categoría de respaldo y la confirmación final del cliente.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <label
                          htmlFor="detalle-verb-sintesis"
                          className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                        >
                          Síntesis de figura
                        </label>
                        <input
                          id="detalle-verb-sintesis"
                          type="text"
                          value={verbalizacion.Sintesis_figura}
                          onChange={(e) =>
                            actualizarCampoVerbalizacion({
                              Sintesis_figura: e.target.value,
                            })
                          }
                          placeholder="Figura concreta acordada o verbalizada"
                          className="dinky-input-paper w-full px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="detalle-verb-categoria"
                          className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                        >
                          Categoría
                        </label>
                        <select
                          id="detalle-verb-categoria"
                          value={verbalizacion.Categoria}
                          onChange={(e) =>
                            actualizarCampoVerbalizacion({
                              Categoria: e.target.value,
                            })
                          }
                          className="dinky-input-paper w-full px-3 py-2 text-sm"
                        >
                          <option value="">Sin categoría</option>
                          {CATEGORIAS_VERBALIZACION.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-3">
                        <span className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1.5">
                          Confirmación del cliente
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {CONFIRMACIONES_VERBALIZACION.map((op) => {
                            const activa = verbalizacion.Confirmacion_cliente === op;
                            return (
                              <button
                                key={op}
                                type="button"
                                onClick={() =>
                                  actualizarCampoVerbalizacion({
                                    Confirmacion_cliente: activa ? '' : op,
                                  })
                                }
                                className={`px-3.5 py-2 text-xs font-medium border rounded-[4px] transition-colors ${
                                  activa
                                    ? 'border-[var(--color-acento-secundario)] bg-white text-[var(--color-acento-secundario)] font-semibold'
                                    : 'border-[var(--color-texto-oscuro)]/20 bg-white/80 text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]'
                                }`}
                              >
                                {op}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {pasoVerbalizacionPanel === 5 && (
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="detalle-verb-observaciones"
                        className="block text-sm font-semibold text-[var(--color-texto-oscuro)]"
                      >
                        Observaciones de verbalización
                      </label>
                      <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
                        Matices de la conversación, resistencias o detalles simbólicos relevantes para el diseño.
                      </p>
                    </div>
                    <textarea
                      id="detalle-verb-observaciones"
                      rows={3}
                      value={verbalizacion.Observaciones_verbalizacion}
                      onChange={(e) =>
                        actualizarCampoVerbalizacion({
                          Observaciones_verbalizacion: e.target.value,
                        })
                      }
                      placeholder="Matices de la conversación, resistencias o detalles simbólicos..."
                      className="dinky-input-paper w-full px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="flex items-center justify-between pt-4 mt-4 border-t border-[var(--color-texto-oscuro)]/15">
              <DinkyMotionButton
                type="button"
                disabled={pasoVerbalizacionPanel <= 1}
                onClick={() =>
                  setPasoVerbalizacionPanel((p) => Math.max(1, p - 1))
                }
                className="px-3.5 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-[var(--color-papel-claro)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Atrás
              </DinkyMotionButton>

              <DinkyMotionButton
                type="button"
                disabled={pasoVerbalizacionPanel >= 5}
                onClick={() =>
                  setPasoVerbalizacionPanel((p) => Math.min(5, p + 1))
                }
                className="px-4 py-1.5 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5"
              >
                Siguiente
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </DinkyMotionButton>
            </div>
          </div>
        </div>
          )
        )}
    </>
  );
};
