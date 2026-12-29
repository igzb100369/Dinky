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

export const DetalleSesionConsistenciaSection: React.FC<{
  ctx: DetalleSesionCtx;
  comparacionTresVias: any;
  pricingSesion: any;
}> = ({ ctx, comparacionTresVias, pricingSesion }) => {
  const {
    cargandoPricing,
    esNoDefinido,
    form,
    pricingCargado,
  } = ctx;
  if (!form) return null;
  return (
    <>
                  <div className="p-3.5 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 bg-white/75 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Scale
                          className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]"
                          aria-hidden="true"
                        />
                        <span className="font-heading text-[11px] font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                          Comparación de tres vías
                        </span>
                      </div>
                      <span className="text-[10px] text-[var(--color-texto-oscuro-suave)]">
                        Presupuesto del cliente · Arquetipo · Precio sugerido
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="p-2.5 rounded-[4px] bg-[var(--color-papel-claro)]/80 border border-[var(--color-texto-oscuro)]/12 space-y-0.5">
                        <span className="block text-[10px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                          Presupuesto del cliente
                        </span>
                        <span className="block font-mono text-base font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                          {comparacionTresVias.presupuestoClienteTexto || '—'}
                        </span>
                        <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                          {comparacionTresVias.presupuestoClienteTexto
                            ? 'USD referencial'
                            : 'Sin registrar'}
                        </span>
                      </div>

                      <div className="p-2.5 rounded-[4px] bg-[var(--color-papel-claro)]/80 border border-[var(--color-texto-oscuro)]/12 space-y-0.5">
                        <span className="block text-[10px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                          Rango del arquetipo
                        </span>
                        <span className="block font-mono text-base font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                          {comparacionTresVias.rangoArquetipoTexto || '—'}
                        </span>
                        <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                          {comparacionTresVias.rangoArquetipoTexto
                            ? !esNoDefinido
                              ? `${form.Arquetipo} · USD`
                              : 'USD referencial'
                            : 'Sin definir'}
                        </span>
                      </div>

                      <div className="p-2.5 rounded-[4px] bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/15 space-y-0.5">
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
                            <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                              {pricingSesion.monedaBase} ·{' '}
                              {pricingSesion.origenCostoHora === 'estadistico'
                                ? 'costo/h estadístico'
                                : 'cálculo real'}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="block font-mono text-base font-semibold text-[var(--color-texto-oscuro-suave)] tabular-nums">
                              —
                            </span>
                            <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                              Faltan datos de pricing
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {/* 1. Cliente vs. arquetipo */}
                      <div className="p-2.5 rounded-[4px] border border-[var(--color-texto-oscuro)]/12 bg-white space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[10px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                            Cliente vs. arquetipo
                          </span>
                          {comparacionTresVias.clienteVsArquetipo.estado && (
                            <MetalBadge
                              label={comparacionTresVias.clienteVsArquetipo.estado}
                              tono={
                                comparacionTresVias.clienteVsArquetipo.estado ===
                                'Atípico'
                                  ? 'critico'
                                  : comparacionTresVias.clienteVsArquetipo.estado ===
                                        'Bajo' ||
                                      comparacionTresVias.clienteVsArquetipo.estado ===
                                        'Alto'
                                    ? 'alerta'
                                    : 'ok'
                              }
                            />
                          )}
                        </div>
                        <span
                          className={`block font-mono text-sm font-semibold tabular-nums ${
                            comparacionTresVias.clienteVsArquetipo.estado === 'Atípico'
                              ? 'text-[var(--color-error)]'
                              : comparacionTresVias.clienteVsArquetipo.estado ===
                                    'Bajo' ||
                                  comparacionTresVias.clienteVsArquetipo.estado ===
                                    'Alto'
                                ? 'text-[var(--color-advertencia)]'
                                : comparacionTresVias.clienteVsArquetipo.estado ===
                                    'Alineado'
                                  ? 'text-[var(--color-exito)]'
                                  : 'text-[var(--color-texto-oscuro-suave)]'
                          }`}
                        >
                          {comparacionTresVias.clienteVsArquetipo.valorPrincipal}
                        </span>
                        <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)] leading-snug">
                          {comparacionTresVias.clienteVsArquetipo.detalle}
                        </span>
                      </div>

                      {/* 2. Cliente vs. precio sugerido */}
                      <div className="p-2.5 rounded-[4px] border border-[var(--color-texto-oscuro)]/12 bg-white space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[10px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                            Cliente vs. sugerido
                          </span>
                          {comparacionTresVias.clienteVsSugerido.relacion !==
                            'sin_datos' && (
                            <MetalBadge
                              label={comparacionTresVias.clienteVsSugerido.etiqueta}
                              tono={
                                comparacionTresVias.clienteVsSugerido.relacion ===
                                'sugerido_mayor'
                                  ? 'critico'
                                  : comparacionTresVias.clienteVsSugerido.relacion ===
                                        'sugerido_menor' ||
                                      comparacionTresVias.clienteVsSugerido.relacion ===
                                        'igual'
                                    ? 'ok'
                                    : comparacionTresVias.clienteVsSugerido.relacion ===
                                        'dentro_rango'
                                      ? 'cobre'
                                      : comparacionTresVias.clienteVsSugerido
                                            .relacion === 'moneda_distinta'
                                        ? 'alerta'
                                        : 'neutral'
                              }
                            />
                          )}
                        </div>
                        <span
                          className={`block font-mono text-sm font-semibold tabular-nums ${
                            comparacionTresVias.clienteVsSugerido.relacion ===
                            'sugerido_mayor'
                              ? 'text-[var(--color-error)]'
                              : comparacionTresVias.clienteVsSugerido.relacion ===
                                    'sugerido_menor' ||
                                  comparacionTresVias.clienteVsSugerido.relacion ===
                                    'igual'
                                ? 'text-[var(--color-exito)]'
                                : comparacionTresVias.clienteVsSugerido.relacion ===
                                    'dentro_rango'
                                  ? 'text-[var(--color-texto-oscuro)]'
                                  : comparacionTresVias.clienteVsSugerido.relacion ===
                                      'moneda_distinta'
                                    ? 'text-[var(--color-advertencia)]'
                                    : 'text-[var(--color-texto-oscuro-suave)]'
                          }`}
                        >
                          {comparacionTresVias.clienteVsSugerido.valorPrincipal}
                        </span>
                        <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)] leading-snug">
                          {comparacionTresVias.clienteVsSugerido.detalle}
                        </span>
                      </div>

                      {/* 3. Arquetipo vs. precio sugerido */}
                      <div className="p-2.5 rounded-[4px] border border-[var(--color-texto-oscuro)]/12 bg-white space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[10px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                            Arquetipo vs. sugerido
                          </span>
                          {comparacionTresVias.arquetipoVsSugerido.relacion !==
                            'sin_datos' && (
                            <MetalBadge
                              label={comparacionTresVias.arquetipoVsSugerido.etiqueta}
                              tono={
                                comparacionTresVias.arquetipoVsSugerido.relacion ===
                                'sugerido_mayor'
                                  ? 'alerta'
                                  : comparacionTresVias.arquetipoVsSugerido.relacion ===
                                        'sugerido_menor' ||
                                      comparacionTresVias.arquetipoVsSugerido
                                        .relacion === 'igual'
                                    ? 'ok'
                                    : comparacionTresVias.arquetipoVsSugerido
                                          .relacion === 'dentro_rango'
                                      ? 'cobre'
                                      : comparacionTresVias.arquetipoVsSugerido
                                            .relacion === 'moneda_distinta'
                                        ? 'alerta'
                                        : 'neutral'
                              }
                            />
                          )}
                        </div>
                        <span
                          className={`block font-mono text-sm font-semibold tabular-nums ${
                            comparacionTresVias.arquetipoVsSugerido.relacion ===
                            'sugerido_mayor'
                              ? 'text-[var(--color-advertencia)]'
                              : comparacionTresVias.arquetipoVsSugerido.relacion ===
                                    'sugerido_menor' ||
                                  comparacionTresVias.arquetipoVsSugerido.relacion ===
                                    'igual'
                                ? 'text-[var(--color-exito)]'
                                : comparacionTresVias.arquetipoVsSugerido.relacion ===
                                    'dentro_rango'
                                  ? 'text-[var(--color-texto-oscuro)]'
                                  : comparacionTresVias.arquetipoVsSugerido.relacion ===
                                      'moneda_distinta'
                                    ? 'text-[var(--color-advertencia)]'
                                    : 'text-[var(--color-texto-oscuro-suave)]'
                          }`}
                        >
                          {comparacionTresVias.arquetipoVsSugerido.valorPrincipal}
                        </span>
                        <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)] leading-snug">
                          {comparacionTresVias.arquetipoVsSugerido.detalle}
                        </span>
                      </div>
                    </div>

                    {comparacionTresVias.avisoClienteVsSugerido && (
                      <div
                        role={
                          comparacionTresVias.avisoClienteVsSugerido.tipo === 'alerta'
                            ? 'alert'
                            : 'status'
                        }
                        className={`flex items-start gap-2 rounded-[4px] border px-3 py-2 text-xs leading-snug ${
                          comparacionTresVias.avisoClienteVsSugerido.tipo === 'alerta'
                            ? 'bg-[var(--color-error-fondo)] border-[var(--color-error-borde)] text-[var(--color-error)]'
                            : 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)] text-[var(--color-exito)]'
                        }`}
                      >
                        {comparacionTresVias.avisoClienteVsSugerido.tipo ===
                        'alerta' ? (
                          <AlertTriangle
                            className="w-4 h-4 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <CheckCircle2
                            className="w-4 h-4 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {comparacionTresVias.avisoClienteVsSugerido.texto}
                        </span>
                      </div>
                    )}

                    {comparacionTresVias.clienteVsSugerido.relacion ===
                      'rango_abierto' && (
                      <div
                        role="note"
                        className="flex items-start gap-2 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)] px-3 py-2 text-[11px] text-[var(--color-texto-oscuro-suave)] leading-snug"
                      >
                        <Info
                          className="w-3.5 h-3.5 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>
                          El cliente indicó un rango abierto ({comparacionTresVias.presupuestoClienteTexto}). Confirma su tope máximo para validar si cubre el precio sugerido.
                        </span>
                      </div>
                    )}

                    {comparacionTresVias.monedaNoCompatibleConUsd &&
                      pricingSesion?.calculable && (
                        <div
                          role="note"
                          className="flex items-start gap-2 rounded-[4px] border border-[var(--color-advertencia-media)]/60 bg-[var(--color-advertencia-fondo)] px-3 py-2 text-[11px] text-[var(--color-advertencia)] leading-snug"
                        >
                          <Info
                            className="w-3.5 h-3.5 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>
                            Los presupuestos del cliente y del arquetipo están en USD y Parámetros usa {comparacionTresVias.monedaBase}; las diferencias contra el precio sugerido no se calculan automáticamente.
                          </span>
                        </div>
                      )}
                  </div>
    </>
  );
};
