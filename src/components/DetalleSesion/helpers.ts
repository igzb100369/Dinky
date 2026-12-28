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

export function fechaSugeridaDiagnostica(): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + 3);
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatearFechaHoraLog(iso: string): string {
  if (!iso) return 'Reciente';
  return formatFechaHora(iso, undefined, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function etiquetaCampoLog(campo: string): string {
  if (campo === 'Fecha_sesión') return 'Fecha de sesión';
  if (campo === 'Hora_sesión') return 'Hora de sesión';
  if (campo === 'Duracion_estimada') return 'Duración estimada';
  if (campo === 'Zona') return 'Zona';
  if (campo === 'Notas_sesión') return 'Notas de la sesión';
  if (campo === 'Estado') return 'Estado';
  return campo;
}

export function colorPuntoEstado(estado: string): string {
  const limpio = (estado || '').trim();
  if (limpio === 'Confirmada') return 'bg-emerald-500';
  if (limpio === 'En proceso') return 'bg-[var(--color-acento)]';
  if (limpio === 'Pendiente') return 'bg-amber-500';
  if (limpio === 'Cancelada') return 'bg-[var(--color-acento-secundario)]';
  return 'bg-[var(--color-borde)]';
}

export const CONECTORES_ESCENA_INTENTO_2 = [
  { id: 'lugar', label: 'En un lugar...', prefijo: 'En un lugar' },
  { id: 'momento', label: 'En un momento...', prefijo: 'En un momento' },
  { id: 'escena', label: 'Una escena donde...', prefijo: 'Una escena donde' },
  { id: 'movimiento', label: 'Algo en movimiento que...', prefijo: 'Algo en movimiento que' },
  { id: 'contraste', label: 'Entre luz y sombra...', prefijo: 'Entre luz y sombra' },
] as const;

export const PASOS_VERBALIZACION_PANEL = [
  { numero: 1, titulo: 'Intento 1 · Pregunta base' },
  { numero: 2, titulo: 'Intento 2 · Primer apoyo' },
  { numero: 3, titulo: 'Intento 3 · Propuesta del tatuador' },
  { numero: 4, titulo: 'Síntesis de figura' },
  { numero: 5, titulo: 'Observaciones' },
] as const;

export function crearPiezaVaciaDesdeSesion(base: Sesion): PiezaSesion {
  return {
    Bloque_I: base.Bloque_I || '',
    Bloque_II: base.Bloque_II || '',
    Bloque_III: base.Bloque_III || '',
    Bloque_IV: base.Bloque_IV || '',
    Zona: '',
    Tamaño: '',
    Arquetipo: '',
    Presupuesto_estimado: '',
    Sesiones_recomendadas: '',
  };
}

export interface DetalleSesionViewProps {
  sesion: Sesion | null;
  clientes: Cliente[];
  codigoCita?: string;
  perfilEstudio?: PerfilEstudio | null;
  artistas?: Artista[];
  esDueno?: boolean;
  sendgridConfigurado?: boolean;
  googleCalendarConectado?: boolean;
  onSolicitarSyncGoogleCalendar?: (
    req: SolicitudSyncGoogleCalendar,
  ) => ResultadoSyncGoogleCalendar | null;
  onIrAIntegraciones?: () => void;
  abrirRecomendacionesInicial?: boolean;
  onRecomendacionesAbiertas?: () => void;
  seccionEnfoqueInicial?:
    | 'ritual'
    | 'verbalizacion'
    | 'bloques-v'
    | 'presupuesto'
    | 'estado'
    | null;
  onSeccionEnfoqueAplicada?: () => void;
  onAbrirManualSesion?: (sesionId: string) => void;
  onSesionEliminada?: (sesionId: string) => void;
}

