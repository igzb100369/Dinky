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

export const DetalleSesionQRSection: React.FC<{ ctx: DetalleSesionCtx }> = ({ ctx }) => {
  const {
    codigoCitaActual,
    codigoCopiado,
    eliminandoCita,
    esTatuadorAutenticado,
    form,
    guardando,
    onAbrirManualSesion,
    setCodigoCopiado,
    setErrorEliminar,
    setModalEliminarAbierto,
    setTutorialSesionAbierto,
  } = ctx;
  if (!form) return null;
  return (
    <>
      <div className="no-print flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 min-w-0">
        <div className="text-xs font-mono text-[var(--color-texto-claro-suave)] tabular-nums min-w-0 break-words">
          {form.ID_sesion} · Cliente: {form.Cliente_ID} · {form.Correo_cliente}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[var(--color-texto-claro-suave)] tabular-nums">
          <DinkyMotionButton
            type="button"
            onClick={() => setTutorialSesionAbierto(true)}
            className="px-2.5 py-1.5 border border-[var(--color-borde)]/60 bg-[var(--color-superficie-oscura)] hover:border-[var(--color-acento)]/70 rounded-[4px] font-sans text-xs font-medium text-[var(--color-texto-claro)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            title="Abrir tutorial paso a paso de la sesión"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[var(--color-acento)]" aria-hidden="true" />
            Tutorial
          </DinkyMotionButton>
          {onAbrirManualSesion && (
            <DinkyMotionButton
              type="button"
              onClick={() => onAbrirManualSesion(form.ID_sesion)}
              className="px-2.5 py-1.5 border border-[var(--color-borde)]/60 bg-[var(--color-superficie-oscura)] hover:border-[var(--color-acento)]/70 rounded-[4px] font-sans text-xs font-medium text-[var(--color-texto-claro)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              title="Abrir manual con seguimiento para esta sesión"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--color-acento)]" aria-hidden="true" />
              Manual
            </DinkyMotionButton>
          )}
          {codigoCitaActual && (
            <DinkyMotionButton
              type="button"
              onClick={() => {
                void navigator.clipboard
                  ?.writeText(codigoCitaActual)
                  .then(() => setCodigoCopiado(true))
                  .catch(() => {});
              }}
              className="px-2.5 py-1 border border-[var(--color-borde)]/60 bg-[var(--color-superficie-oscura)] hover:border-[var(--color-acento)]/70 rounded-[4px] text-[var(--color-texto-claro)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              title="Copiar código de cita para el cliente"
            >
              <span>Código: {codigoCitaActual}</span>
              {codigoCopiado ? (
                <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="w-3 h-3 text-[var(--color-texto-claro-suave)]" aria-hidden="true" />
              )}
            </DinkyMotionButton>
          )}
          {esTatuadorAutenticado && (
            <DinkyMotionButton
              type="button"
              disabled={guardando || eliminandoCita}
              onClick={() => {
                setErrorEliminar(null);
                setModalEliminarAbierto(true);
              }}
              className="px-3 py-1.5 font-sans text-xs font-semibold bg-[var(--color-error)] text-[var(--color-texto-claro)] rounded-[4px] hover:bg-[var(--color-acento-secundario-oscuro)] disabled:opacity-60 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Eliminar cita
            </DinkyMotionButton>
          )}
        </div>
      </div>
    </>
  );
};
