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
import type { FormularioPublicoCtx } from './useFormularioPublico';

export const FormularioBloquesSection: React.FC<{ ctx: FormularioPublicoCtx }> = ({ ctx }) => {
  const {
    screenMotionProps,
    bloqueActualOpciones,
    bloqueActualValor,
    bloqueIV,
    bloqueRevelado,
    calculandoArquetipo,
    confirmarOrigenBloqueAlAvanzar,
    entrarABloqueRitual,
    errorDescubrimiento,
    pasoBloque,
    reducedMotion,
    renderPausaRevelacion,
    setAyudaPantalla1Abierta,
    setAyudaPantalla2Abierta,
    setBloqueActualValor,
    setContinuacionConector,
    setErrorDescubrimiento,
    setIdeaSorpresa1,
    setIdeaSorpresa2,
    setModo,
    setPasoVerbalizacion,
    setSugerenciaConectorId,
    solicitarVolverInicioRitual,
  } = ctx;
  return (
            <motion.section
              key={`bloques-${pasoBloque}`}
              {...screenMotionProps}
              className="dinky-paper-sheet p-2 sm:p-8 space-y-1.5 sm:space-y-6"
            >
              <BinderClip align="right" />
              <div className="space-y-1 sm:space-y-3 border-b border-[var(--color-texto-oscuro)]/15 pb-1.5 sm:pb-4">
                <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 font-heading text-[10px] sm:text-xs uppercase tracking-wider text-[var(--color-texto-oscuro-suave)] tabular-nums">
                  <span>Bloque {pasoBloque} de 4</span>
                  <span className="hidden sm:inline font-sans normal-case tracking-normal text-[11px] text-[var(--color-texto-oscuro-suave)]/85">
                    Avance guardado automáticamente
                  </span>
                </div>

                <div>
                  <h1 className="font-display text-[14px] sm:text-2xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)] leading-tight sm:leading-snug">
                    {BLOQUE_INTRODUCCIONES[pasoBloque] ||
                      'Elige la carta que más resuena contigo'}
                  </h1>
                </div>

                <div
                  className="w-full h-1 sm:h-1.5 bg-[var(--color-texto-oscuro)]/15 rounded-full overflow-hidden"
                  aria-hidden="true"
                >
                  <div
                    className="h-full bg-[var(--color-acento-secundario)] transition-all duration-200"
                    style={{ width: `${(pasoBloque / 4) * 100}%` }}
                  />
                </div>
              </div>

              {calculandoArquetipo ? (
                renderPausaRevelacion('Interpretando tus cuatro elecciones...')
              ) : (
                <div className="grid grid-cols-2 gap-1.5 sm:gap-5 py-0.5 sm:py-2 px-0.5 sm:px-0">
                  {bloqueActualOpciones.map((op, idx) => {
                    const seleccionado = bloqueActualValor === op;
                    const haySeleccion = Boolean(bloqueActualValor);
                    const atenuada = haySeleccion && !seleccionado;
                    const personalidad = obtenerPersonalidadCarta(op);
                    const inclinacionMesa = [-1.1, 1.0, 0.9, -0.9][idx % 4] ?? 0;
                    const indicadorBloque =
                      pasoBloque === 1
                        ? `Trazo · Contraste ${op.startsWith('I.A') || op.startsWith('I.B') ? 'I' : 'II'}`
                        : pasoBloque === 2
                          ? 'Vínculo · Relación'
                          : pasoBloque === 3
                            ? 'Construcción · Escala'
                            : 'Motor · Prioridad interior';
                    const pieBloque =
                      pasoBloque === 3
                        ? op.startsWith('III.A')
                          ? 'Escala sugerida: 15-20 cm'
                          : op.startsWith('III.B')
                            ? 'Escala sugerida: 5-10 cm'
                            : op.startsWith('III.C')
                              ? 'Escala sugerida: 10-15 cm'
                              : 'Escala sugerida: Variable'
                        : undefined;
                    return (
                      <motion.button
                        key={op}
                        type="button"
                        onClick={() => setBloqueActualValor(op)}
                        initial={
                          reducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 0.94, rotate: inclinacionMesa * 1.4 }
                        }
                        animate={
                          reducedMotion
                            ? { opacity: atenuada ? 0.55 : 1 }
                            : {
                                opacity: atenuada ? 0.55 : 1,
                                scale: seleccionado ? [1, 1.04, 1.02] : 1,
                                rotate: seleccionado ? 0 : inclinacionMesa,
                              }
                        }
                        whileHover={
                          reducedMotion
                            ? undefined
                            : {
                                y: -4,
                                rotate: 0,
                                transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] },
                              }
                        }
                        transition={
                          reducedMotion
                            ? { duration: 0.25 }
                            : {
                                duration: seleccionado ? 0.55 : 0.65,
                                delay: idx * 0.14,
                                ease: [0.22, 1, 0.36, 1],
                              }
                        }
                        className={`text-left flex w-full min-w-0 relative ${seleccionado ? 'z-10' : 'z-0'}`}
                      >
                        <CartaRitualOpcion
                          opcion={op}
                          descripcion={personalidad}
                          seleccionado={seleccionado}
                          indicadorSuperior={indicadorBloque}
                          pieContenido={pieBloque}
                          revelada={bloqueRevelado || haySeleccion}
                          delayVolteoMs={reducedMotion || haySeleccion ? 0 : idx * 550}
                          compactoMovil
                        />
                      </motion.button>
                    );
                  })}
                </div>
              )}

              {errorDescubrimiento && (
                <div className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
                  {errorDescubrimiento}
                </div>
              )}

              {!calculandoArquetipo && (
                <div className="flex items-center justify-between gap-2 pt-1.5 sm:pt-4 border-t border-[var(--color-texto-oscuro)]/15">
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      if (pasoBloque === 1) {
                        solicitarVolverInicioRitual();
                      } else {
                        entrarABloqueRitual(pasoBloque - 1);
                      }
                    }}
                    className="min-h-[36px] px-3.5 sm:px-4 py-1.5 sm:py-2.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Atrás
                  </DinkyMotionButton>

                  {pasoBloque < 4 ? (
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        if (!bloqueActualValor) {
                          setErrorDescubrimiento('Elige una opción para continuar.');
                          return;
                        }
                        confirmarOrigenBloqueAlAvanzar(pasoBloque);
                        setErrorDescubrimiento(null);
                        entrarABloqueRitual(pasoBloque + 1);
                      }}
                      className="min-h-[36px] px-4 sm:px-5 py-1.5 sm:py-2.5 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Siguiente
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </DinkyMotionButton>
                  ) : (
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        if (!bloqueIV) {
                          setErrorDescubrimiento('Elige una opción para continuar.');
                          return;
                        }
                        confirmarOrigenBloqueAlAvanzar(4);
                        setErrorDescubrimiento(null);
                        setPasoVerbalizacion(0);
                        setAyudaPantalla1Abierta(false);
                        setAyudaPantalla2Abierta(false);
                        setSugerenciaConectorId(null);
                        setContinuacionConector('');
                        setIdeaSorpresa1(null);
                        setIdeaSorpresa2(null);
                        setModo('descubrimiento_verbalizacion');
                        reproducirEfecto('whoosh');
                      }}
                      className="min-h-[36px] px-4 sm:px-5 py-1.5 sm:py-2.5 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Siguiente
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </DinkyMotionButton>
                  )}
                </div>
              )}
            </motion.section>
  );
};
