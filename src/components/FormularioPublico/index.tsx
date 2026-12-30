import React, { useEffect, useRef, useState } from 'react';
import { BRAND_CONFIG } from '../../config/marca';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarSearch,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Image as ImageIcon,
  Mail,
  MessageCircle,
  Plus,
  RefreshCw,
  Share2,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  calcularDiagnosticoPiezas,
  type DiagnosticoCalculado,
  obtenerPerfilArquetipo,
} from '../../engine/archetypeEngine';
import {
  actualizarDatosClienteRecurrentePublico,
  calcularDiagnosticoPublico,
  enviarFormularioPublico,
  type EntradaGuardarCapturaInvitado,
  guardarArquetipoPendienteSinCita,
  guardarCapturaInvitado,
  guardarFiltroDemograficoCliente,
  obtenerPerfilEstudio,
  obtenerPerfilInvitacionPublico,
  type ResumenClienteRecurrente,
  verificarCorreoRegistradoPublico,
  verificarIdentidadClienteRecurrentePublico,
} from '../../services/dinkyDb';
import {
  ANTICOAGULANTES_OPCIONES,
  BLOQUE_I_OPCIONES,
  BLOQUE_II_OPCIONES,
  BLOQUE_III_OPCIONES,
  BLOQUE_IV_OPCIONES,
  BLUEPRINT_LIMITS,
  CANAL_CAPTACION_OTRO_PREFIX,
  CANAL_CAPTACION_PUBLICO_OPCIONES,
  CANTIDAD_TATUAJES_OPCIONES,
  CATEGORIAS_VERBALIZACION,
  COLOR_DESEADO_OPCIONES,
  CONDICION_PIEL_OPCIONES,
  CONDICIONES_ABONO_TEXTO,
  CONSENTIMIENTO_TEXTO,
  EMBARAZO_LACTANCIA_OPCIONES,
  ESTILO_DESEADO_OPCIONES,
  ESTILO_INTERES_OPCIONES,
  GENERO_OPCIONES,
  type MarcaCalidadRitual,
  MODIFICACIONES_OPCIONES,
  NIVEL_DETALLE_DESEADO_OPCIONES,
  type OrigenesRitual,
  type OrigenRespuestaRitual,
  type PerfilEstudio,
  type PerfilInvitacion,
  type PiezaSesion,
  RANGOS_PRESUPUESTO_OPCIONES,
  SI_NO_NO_SE_OPCIONES,
  SI_NO_OPCIONES,
  TAMANO_IDEAL_OPCIONES,
  YA_TATUADO_OPCIONES,
} from '../../types/dinky';
import dinkyMesaInicio from '../../assets/images/dinky_mesa_inicio_1797789205828.jpg';
import {
  ArquetipoIlustracion,
  CartaRitualOpcion,
  CartaRitualVisual,
} from '../../utils/cartasVisuales';
import { analizarPresupuestoCliente } from '../../utils/presupuestoAnalisis';
import {
  AVISO_REFERENCIA_CULTURAL,
  BLOQUE_INTRODUCCIONES,
  elegirIdeaAleatoriaSegura,
  obtenerGuiaTatuajeArquetipo,
  obtenerPersonalidadCarta,
  obtenerRecomendacionesArquetipo,
  PORTADA_NARRATIVA,
  PREGUNTA_BASE_VERBALIZACION_GUIA,
  SUGERENCIAS_VERBALIZACION_1,
  SugerenciaConector,
} from '../../utils/narrativaRitual';
import {
  calcularCalidadResultadoRitual,
  calcularSintesisPublica,
  esRespuestaIndefinida,
} from '../../utils/verbalizacion';
import {
  evaluarSesionDiagnosticaQ2,
  MENSAJE_SESION_DIAGNOSTICA_Q2,
} from '../../utils/diagnosticoSesionRegla';
import {
  desbloquearAudioInteraccion,
  habilitarAudioRitual,
  reproducirEfecto,
  reproducirNotificacionSonora,
} from '../../utils/audioRitual';
import {
  construirUrlInvitacion,
  esUrlEnModoInvitado,
  leerCodigoInvitacionUrl,
} from '../../utils/invitacionUrl';
import { AdSensePlaceholder } from '../AdSensePlaceholder';
import { CartaCeroOverlay } from '../CartaCeroOverlay';
import { CitaQrCard } from '../CitaQrCard';
import { ClientTopBar } from '../ClientTopBar';
import {
  ConsentimientoTutorModal,
  DatosTutorMenor,
} from '../ConsentimientoTutorModal';
import { ConsultaServiciosView } from '../ConsultaServiciosView';
import {
  normalizarNombreCompleto,
  separarNombreCompleto,
  unirNombreCompleto,
} from '../../utils/nombreCliente';
import {
  formatearTelefono,
  MENSAJE_ERROR_TELEFONO,
  normalizarTelefono,
} from '../../utils/telefono';
import { BinderClip, DinkyMotionButton } from '../DinkyMotifs';
import { DonacionAntiBotModal } from '../DonacionAntiBotModal';
import { TelefonoInput } from '../TelefonoInput';
import { MiCitaView } from '../MiCitaView';
import { EscenaRitualId, RitualEscenaLayer } from '../RitualEscenaLayer';
import { TamanoSelectField } from '../TamanoSelectField';
import { ZonaSelectField } from '../ZonaSelectField';
import {
  construirEnlaceMailtoExport,
  construirPaqueteInvitacion,
  descargarArchivoExportInvitacion,
  formatearMensajeExportInvitacion,
  generarIdEnvioInvitacion,
  type PaqueteInvitacionDinky,
} from '../../utils/invitacionExport';

import { TatuadorBannerCard } from '../TatuadorBannerCard';
import {
  construirWhatsAppAutoMensajeCliente,
  construirWhatsAppCedulaSoloArquetipo,
  construirWhatsAppResumenCortoArtista,
  descargarOCompartirImagen,
  FORMATOS_CEDULA_IMAGEN,
  type FormatoCedulaImagen,
  generarImagenEstadoWhatsApp,
  generarImagenHoja1Arquetipo,
  generarImagenHoja2Registro,
  LISTA_FORMATOS_CEDULA,
} from '../../utils/cedulaImagen';
import { DinkyLogo } from '../DinkyLogo';

import {
  esErrorPermisoCliente,
  formatearMensajeErrorPublico,
  ModoPublico,
  PiezaDraftPublica,
  TITULOS_PASO_CITA,
  crearPiezaDraftVacia,
  MENSAJE_DESPEDIDA_ARQUETIPO,
  NumeroBloqueRitual,
  normalizarNumeroBloque,
  obtenerOpcionesBaseBloque,
  barajarOpcionesBloque,
  crearOrdenInicialBloques,
  FormularioPublicoViewProps,
  leerParametrosMiCitaUrl,
  leerPromoSlugUrl,
  limpiarParametrosUrl,
  RITUAL_COMPLETADO_STORAGE_KEY,
  leerRitualCompletadoLocal,
  marcarRitualCompletadoLocal,
  BORRADOR_CITA_STORAGE_KEY_PREFIX,
  BORRADOR_CITA_LEGACY_KEY,
  ENVIO_ACTIVO_STORAGE_KEY_PREFIX,
  BORRADOR_CITA_TTL_MS,
  obtenerClaveBorrador,
  obtenerClaveEnvioActivo,
  leerIdEnvioActivoLocal,
  guardarIdEnvioActivoLocal,
  limpiarIdEnvioActivoLocal,
  obtenerOCrearIdEnvioActivo,
  PasoCitaNumero,
  CampoPersonalConocido,
  BorradorCitaLocal,
  MODOS_RETOMABLES,
  leerBorradorCitaLocal,
  guardarBorradorCitaLocal,
  limpiarBorradorCitaLocal,
  esArquetipoAnteriorValido,
  describirProgresoBorrador,
} from './helpers';

import { useFormularioPublico } from './useFormularioPublico';
import { FormularioAgendadoSection } from './Agendado';
import { FormularioBloquesSection } from './BloquesI-IV';
import { FormularioCartaCeroSection } from './CartaCero';
import { FormularioDatosRitualSection } from './DatosRitual';
import { FormularioPortadaSection } from './Portada';
import { FormularioRevelacionSection } from './Revelacion';
import { FormularioVerbalizacionSection } from './Verbalizacion';

export type { FormularioPublicoViewProps } from './helpers';

export const FormularioPublicoView: React.FC<FormularioPublicoViewProps> = (props) => {
  const ctx = useFormularioPublico(props);
  const {
    escenaActiva,
    pasoKey,
    modo,
    resultadoDescubrimiento,
    confirmacion,
    nombreArtistaDestino,
    enModoInvitado,
    solicitarVolverInicioRitual,
    onIrAAccesoTatuador,
    esPantallaRitualCentrada,
    screenMotionProps,
    miCitaPrefill,
    perfilEstudioPublico,
    promoSlugInicial,
    setPromoSlugInicial,
    confirmarSalirRitual,
    modalSalirRitualAbierto,
    setModalSalirRitualAbierto,
    donacionAntiBot,
    setDonacionAntiBot,
    reintentarEnvioConPaseDonacion,
  } = ctx;

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-clip dinky-bg-slate text-[var(--color-texto-claro)] flex flex-col">
      <RitualEscenaLayer
        escena={escenaActiva}
        pasoKey={pasoKey}
        arquetipoActivo={
          modo === 'descubrimiento_revelacion'
            ? resultadoDescubrimiento?.Arquetipo
            : confirmacion?.paqueteExport?.diagnostico?.arquetipo || ''
        }
      />

      <div className="relative z-20">
        <ClientTopBar
          variant="dark"
          onIrInicio={solicitarVolverInicioRitual}
          onIrAAccesoTatuador={onIrAAccesoTatuador}
          onIrAFaq={props.onIrAFaq}
          ocultarAccesoTatuador={enModoInvitado}
        />
      </div>

      <main
        className={`relative z-10 flex-1 flex flex-col px-3 sm:px-6 max-w-3xl w-full mx-auto min-w-0 ${
          esPantallaRitualCentrada
            ? 'justify-center py-2 sm:py-6'
            : 'justify-start pt-2.5 sm:pt-6 pb-8'
        }`}
      >
        <AnimatePresence
          mode="wait"
          onExitComplete={() => {
            window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
            document.documentElement.scrollTop = 0;
            document.body.scrollTop = 0;
          }}
        >
          {confirmacion ? (
            <FormularioAgendadoSection vista="confirmacion" ctx={ctx} />
          ) : modo === 'mi_cita' ? (
            <motion.div key="mi_cita" {...screenMotionProps}>
              <MiCitaView
                sesionIdInicial={miCitaPrefill.sesionId}
                codigoInicial={miCitaPrefill.codigo}
              />
            </motion.div>
          ) : modo === 'consulta_servicios' ? (
            <motion.div key="consulta_servicios" {...screenMotionProps}>
              <ConsultaServiciosView
                perfilEstudio={perfilEstudioPublico}
                promoSlugInicial={promoSlugInicial}
                onLimpiarPromo={() => {
                  setPromoSlugInicial('');
                  limpiarParametrosUrl();
                }}
              />
            </motion.div>
          ) : modo === 'portada' ? (
            <FormularioPortadaSection ctx={ctx} />
          ) : modo === 'descubrimiento_carta0' ? (
            <FormularioCartaCeroSection ctx={ctx} />
          ) : modo === 'descubrimiento_datos' ? (
            <FormularioDatosRitualSection vista="datos" ctx={ctx} />
          ) : modo === 'descubrimiento_bloques' ? (
            <FormularioBloquesSection ctx={ctx} />
          ) : modo === 'descubrimiento_verbalizacion' ? (
            <FormularioVerbalizacionSection ctx={ctx} />
          ) : modo === 'descubrimiento_filtro' && resultadoDescubrimiento ? (
            <FormularioDatosRitualSection vista="filtro" ctx={ctx} />
          ) : modo === 'descubrimiento_revelacion' && resultadoDescubrimiento ? (
            <FormularioRevelacionSection ctx={ctx} />
          ) : (
            <FormularioAgendadoSection vista="cita" ctx={ctx} />
          )}
        </AnimatePresence>

        {modalSalirRitualAbierto && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="salir-ritual-titulo"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-fondo-oscuro)]/75 backdrop-blur-sm p-4"
          >
            <div className="dinky-paper-sheet max-w-md w-full p-6 space-y-4">
              <BinderClip align="right" />
              <h2
                id="salir-ritual-titulo"
                className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
              >
                ¿Salir del ritual? Perderás las respuestas que ya elegiste.
              </h2>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <DinkyMotionButton
                  type="button"
                  onClick={() => setModalSalirRitualAbierto(false)}
                  className="px-4 py-2 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                >
                  Cancelar
                </DinkyMotionButton>
                <DinkyMotionButton
                  type="button"
                  onClick={confirmarSalirRitual}
                  className="px-4 py-2 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap"
                >
                  Salir
                </DinkyMotionButton>
              </div>
            </div>
          </div>
        )}

      </main>

      <DonacionAntiBotModal
        solicitud={donacionAntiBot}
        onCerrar={() => setDonacionAntiBot(null)}
        onConfirmado={(token) => reintentarEnvioConPaseDonacion(token)}
      />
    </div>
  );
};

