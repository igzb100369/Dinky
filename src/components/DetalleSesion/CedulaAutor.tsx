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

export const DetalleSesionCedulaAutorSection: React.FC<{ ctx: DetalleSesionCtx }> = ({ ctx }) => {
  const {
    avisoEnvioCedula,
    clienteVinculado,
    error,
    form,
    handleEnviarCedulaPorCorreo,
    perfilEstudio,
    sesion,
    setAvisoEnvioCedula,
    waCedula,
  } = ctx;
  if (!form || !sesion) return null;
  return (
    <>
      <Suspense fallback={<LazyViewFallback variant="card" />}>
        <CedulaAutorCard
        sesion={form}
        cliente={clienteVinculado}
        perfilEstudio={perfilEstudio}
        accionesExtra={
          <>
            <DinkyMotionButton
              type="button"
              onClick={handleEnviarCedulaPorCorreo}
              className="px-3.5 py-2 border border-[var(--color-borde)] bg-[var(--color-superficie-oscura)] text-xs font-medium text-[var(--color-texto-claro)] rounded-[4px] hover:border-[var(--color-acento)] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5 text-[var(--color-acento)]" aria-hidden="true" />
              Enviar Cédula por correo
            </DinkyMotionButton>
            {waCedula.whatsappUrl ? (
              <a
                href={waCedula.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setAvisoEnvioCedula(null)}
                className="px-3.5 py-2 border border-[var(--color-exito)] bg-[var(--color-exito)] hover:bg-[var(--color-exito-oscuro)] text-xs font-medium text-[var(--color-texto-claro)] rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Enviar Cédula por WhatsApp
              </a>
            ) : (
              <DinkyMotionButton
                type="button"
                onClick={() =>
                  setAvisoEnvioCedula({
                    tipo: 'error',
                    mensaje: MENSAJE_SIN_TELEFONO_WHATSAPP,
                  })
                }
                className="px-3.5 py-2 border border-[var(--color-borde)] bg-[var(--color-superficie-oscura)] text-xs font-medium text-[var(--color-texto-claro)] rounded-[4px] hover:border-[var(--color-exito-claro)] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle
                  className="w-3.5 h-3.5 text-[var(--color-exito-claro)]"
                  aria-hidden="true"
                />
                Enviar Cédula por WhatsApp
              </DinkyMotionButton>
            )}
          </>
        }
        avisoExtra={
          avisoEnvioCedula ? (
            <div
              role={avisoEnvioCedula.tipo === 'error' ? 'alert' : 'status'}
              className={`no-print px-4 py-2.5 rounded-[4px] border text-xs flex items-center justify-between gap-3 ${
                avisoEnvioCedula.tipo === 'error'
                  ? 'bg-[var(--color-error)]/20 border-[var(--color-error-claro)]/40 text-[var(--color-error-borde)]'
                  : 'bg-[var(--color-fondo-oscuro)] border-[var(--color-acento)]/45 text-[var(--color-papel-claro)]'
              }`}
            >
              <span>{avisoEnvioCedula.mensaje}</span>
              <button
                type="button"
                onClick={() => setAvisoEnvioCedula(null)}
                className="underline whitespace-nowrap hover:opacity-80"
              >
                Cerrar
              </button>
            </div>
          ) : null
        }
      />
      </Suspense>
    </>
  );
};
