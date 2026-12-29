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

export const FormularioVerbalizacionSection: React.FC<{ ctx: FormularioPublicoCtx }> = ({ ctx }) => {
  const {
    screenMotionProps,
    apellidoRitual,
    ayudaPantalla1Abierta,
    ayudaPantalla2Abierta,
    bloqueI,
    bloqueII,
    bloqueIII,
    calculandoArquetipo,
    categoriaVerbalizacion,
    continuacionConector,
    entrarABloqueRitual,
    errorDescubrimiento,
    ideaAceptada1,
    ideaAceptada2,
    ideaSorpresa1,
    ideaSorpresa2,
    inputConector1Ref,
    inputIntento1Ref,
    inputIntento2Ref,
    intento1,
    intento2,
    nombre,
    nombrePilaRitual,
    pasoVerbalizacion,
    puedeContinuarPantalla1,
    reducedMotion,
    renderPausaRevelacion,
    reproducirLapizSuave,
    sacudirSorpresa1,
    sacudirSorpresa2,
    setApellidoRitual,
    setAyudaPantalla1Abierta,
    setAyudaPantalla2Abierta,
    setCategoriaVerbalizacion,
    setContinuacionConector,
    setErrorDescubrimiento,
    setIdeaAceptada1,
    setIdeaAceptada2,
    setIdeaSorpresa1,
    setIdeaSorpresa2,
    setIntento1,
    setIntento2,
    setModo,
    setNombrePilaRitual,
    setOrigenCategoria,
    setOrigenIntento1,
    setOrigenIntento2,
    setPasoVerbalizacion,
    setSacudirSorpresa1,
    setSacudirSorpresa2,
    setSugerenciaConectorId,
    sugerenciaConectorActiva,
    sugerenciaConectorId,
    ultimoPencilAudioRef,
  } = ctx;
  return (
            <motion.section
              key={`verbalizacion-${pasoVerbalizacion}`}
              {...screenMotionProps}
              className="dinky-paper-sheet p-3.5 sm:p-8 space-y-3.5 sm:space-y-6"
            >
              <BinderClip align="right" />
            {pasoVerbalizacion === 0 && (
              <div className="space-y-6">
                <div className="space-y-3 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
                  <div className="font-heading text-xs uppercase tracking-wider text-[var(--color-texto-oscuro-suave)] tabular-nums">
                    Verbalización · Antes de comenzar
                  </div>
                  <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                    Una imagen que te represente
                  </h1>
                  <p className="text-sm text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                    Cuanto más me cuentes, más preciso será tu resultado. No hay respuestas correctas: solo lo que sientas.
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      entrarABloqueRitual(4, true);
                    }}
                    className="px-4 py-2.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Atrás
                  </DinkyMotionButton>

                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      setAyudaPantalla1Abierta(false);
                      setPasoVerbalizacion(1);
                      ultimoPencilAudioRef.current = Date.now();
                      reproducirEfecto('pencil');
                    }}
                    className="px-6 py-2.5 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    Comenzar
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </DinkyMotionButton>
                </div>
              </div>
            )}

            {pasoVerbalizacion === 1 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const valorFinal = sugerenciaConectorActiva
                    ? continuacionConector.trim()
                      ? `${sugerenciaConectorActiva.prefijoGuardado} ${continuacionConector.trim()}`
                      : ''
                    : intento1.trim();
                  if (!valorFinal) return;
                  setIntento1(valorFinal);
                  if (esRespuestaIndefinida(valorFinal)) {
                    setOrigenIntento1('Azar');
                  } else if (sugerenciaConectorActiva) {
                    setOrigenIntento1('Guiada');
                  } else if (
                    ideaAceptada1 &&
                    valorFinal === ideaAceptada1.trim()
                  ) {
                    setOrigenIntento1('Recomendada');
                  } else {
                    setOrigenIntento1('Original');
                  }
                  setSugerenciaConectorId(null);
                  setContinuacionConector('');
                  setIdeaSorpresa1(null);
                  setIdeaSorpresa2(null);
                  setAyudaPantalla1Abierta(false);
                  setAyudaPantalla2Abierta(false);
                  setErrorDescubrimiento(null);
                  setPasoVerbalizacion(2);
                }}
                className="space-y-6"
              >
                <div className="space-y-3 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
                  <div className="font-heading text-xs uppercase tracking-wider text-[var(--color-texto-oscuro-suave)] tabular-nums">
                    Verbalización · Paso 1 de 3
                  </div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                    Una imagen que te represente
                  </h1>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="publico-verbalizacion-intento1"
                      className="block text-sm font-medium text-[var(--color-texto-oscuro)]"
                    >
                      ¿Hay algún animal, planta, objeto o símbolo que sientas que te representa?
                    </label>
                    <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                      {PREGUNTA_BASE_VERBALIZACION_GUIA}
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      ref={inputIntento1Ref}
                      id="publico-verbalizacion-intento1"
                      type="text"
                      value={intento1}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSugerenciaConectorId(null);
                        setContinuacionConector('');
                        setIntento1(val);
                        if (ideaAceptada1 && val.trim() === ideaAceptada1.trim()) {
                          setOrigenIntento1('Recomendada');
                        } else {
                          setIdeaAceptada1('');
                          setOrigenIntento1(
                            esRespuestaIndefinida(val) ? 'Azar' : 'Original',
                          );
                        }
                        setErrorDescubrimiento(null);
                        if (val.trim()) {
                          reproducirLapizSuave();
                        }
                      }}
                      placeholder="Ej. Un colibrí, una brújula, un roble..."
                      className="dinky-input-paper flex-1 px-3.5 py-2.5 text-sm"
                    />
                    <motion.button
                      type="button"
                      animate={
                        sacudirSorpresa1 && !reducedMotion
                          ? { rotate: [0, -3, 3, -2, 0] }
                          : { rotate: 0 }
                      }
                      transition={{ duration: 0.35 }}
                      onAnimationComplete={() => setSacudirSorpresa1(false)}
                      whileHover={
                        reducedMotion
                          ? undefined
                          : { scale: 1.02, transition: { duration: 0.2 } }
                      }
                      whileTap={
                        reducedMotion
                          ? undefined
                          : { scale: 0.98, transition: { duration: 0.1 } }
                      }
                      onClick={() => {
                        setSacudirSorpresa1(true);
                        setIdeaSorpresa1((prev) => elegirIdeaAleatoriaSegura(prev));
                        setErrorDescubrimiento(null);
                      }}
                      className="px-4 py-2.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] hover:border-[var(--color-cobre)] hover:bg-white text-xs sm:text-sm font-medium text-[var(--color-texto-oscuro)] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                      Sorpréndeme
                    </motion.button>
                  </div>

                  {ideaSorpresa1 && (
                    <div
                      role="region"
                      aria-label="Idea sugerida"
                      className="p-4 dinky-paper-inset space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[var(--color-texto-oscuro-suave)]">
                          Idea para inspirarte
                        </span>
                        <button
                          type="button"
                          onClick={() => setIdeaSorpresa1(null)}
                          className="text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]"
                        >
                          Cerrar
                        </button>
                      </div>
                      <p className="font-serif italic text-base sm:text-lg text-[var(--color-texto-oscuro)]">
                        &ldquo;{ideaSorpresa1}&rdquo;
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <DinkyMotionButton
                          type="button"
                          onClick={() => {
                            setSugerenciaConectorId(null);
                            setContinuacionConector('');
                            setIntento1(ideaSorpresa1);
                            setIdeaAceptada1(ideaSorpresa1);
                            setOrigenIntento1('Recomendada');
                            setIdeaSorpresa1(null);
                            setErrorDescubrimiento(null);
                          }}
                          className="px-3.5 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Aceptar
                        </DinkyMotionButton>
                        <DinkyMotionButton
                          type="button"
                          onClick={() => {
                            setIdeaSorpresa1((prev) =>
                              elegirIdeaAleatoriaSegura(prev),
                            );
                          }}
                          className="px-3.5 py-2 border border-[var(--color-texto-oscuro)]/20 bg-white hover:border-[var(--color-texto-oscuro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                          Otra idea
                        </DinkyMotionButton>
                        <DinkyMotionButton
                          type="button"
                          onClick={() => {
                            setSugerenciaConectorId(null);
                            setContinuacionConector('');
                            setIntento1(ideaSorpresa1);
                            setIdeaAceptada1(ideaSorpresa1);
                            setOrigenIntento1('Recomendada');
                            setIdeaSorpresa1(null);
                            setErrorDescubrimiento(null);
                            setTimeout(() => {
                              inputIntento1Ref.current?.focus();
                            }, 0);
                          }}
                          className="px-3.5 py-2 border border-[var(--color-texto-oscuro)]/20 bg-white hover:border-[var(--color-texto-oscuro)] text-xs font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] rounded-[4px] transition-colors whitespace-nowrap"
                        >
                          Editar
                        </DinkyMotionButton>
                      </div>
                    </div>
                  )}
                </div>

                {ayudaPantalla1Abierta && (
                  <div className="p-4 sm:p-5 dinky-paper-inset space-y-4">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[var(--color-texto-oscuro)]">
                        Te ayudo a empezar
                      </div>
                      <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                        Elige una dirección para recibir un inicio de frase:
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {SUGERENCIAS_VERBALIZACION_1.map((sugerencia) => {
                        const activa = sugerenciaConectorId === sugerencia.id;
                        return (
                          <DinkyMotionButton
                            key={sugerencia.id}
                            type="button"
                              onClick={() => {
                              setSugerenciaConectorId(sugerencia.id);
                              setIdeaSorpresa1(null);
                              setIdeaAceptada1('');
                              setOrigenIntento1('Guiada');
                              setIntento1(
                                continuacionConector.trim()
                                  ? `${sugerencia.prefijoGuardado} ${continuacionConector.trim()}`
                                  : '',
                              );
                              setErrorDescubrimiento(null);
                              setTimeout(() => {
                                inputConector1Ref.current?.focus();
                              }, 0);
                            }}
                            className={`px-3.5 py-2 text-xs font-medium border rounded-[4px] transition-colors ${
                              activa
                                ? 'border-[var(--color-acento-secundario)] bg-white text-[var(--color-acento-secundario)] font-semibold'
                                : 'border-[var(--color-texto-oscuro)]/20 bg-white text-[var(--color-texto-oscuro)] hover:border-[var(--color-cobre)]'
                            }`}
                          >
                            {sugerencia.label}
                          </DinkyMotionButton>
                        );
                      })}
                    </div>

                    {sugerenciaConectorActiva ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="publico-verbalizacion-intento1-conector"
                            className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)]"
                          >
                            Completa la frase que empieza con tu elección:
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setSugerenciaConectorId(null);
                              setContinuacionConector('');
                              setIntento1('');
                              setOrigenIntento1('');
                            }}
                            className="text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] underline underline-offset-4 whitespace-nowrap"
                          >
                            Escribir libre
                          </button>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <div className="dinky-input-paper flex-1 flex items-center overflow-hidden">
                            <span className="px-3 py-2 bg-[var(--color-papel)] border-r border-[var(--color-texto-oscuro)]/15 text-xs sm:text-sm font-medium text-[var(--color-texto-oscuro)] whitespace-nowrap shrink-0 select-none">
                              {sugerenciaConectorActiva.conector}
                            </span>
                            <input
                              ref={inputConector1Ref}
                              id="publico-verbalizacion-intento1-conector"
                              type="text"
                              value={continuacionConector}
                              onChange={(e) => {
                                const resto = e.target.value;
                                setContinuacionConector(resto);
                                setIdeaAceptada1('');
                                setOrigenIntento1(
                                  esRespuestaIndefinida(resto) ? 'Azar' : 'Guiada',
                                );
                                setIntento1(
                                  resto.trim()
                                    ? `${sugerenciaConectorActiva.prefijoGuardado} ${resto.trim()}`
                                    : '',
                                );
                                setErrorDescubrimiento(null);
                              }}
                              placeholder="escribe aquí lo que sigue..."
                              className="w-full px-3 py-2 bg-transparent text-sm text-[var(--color-texto-oscuro)] focus:outline-none"
                            />
                          </div>
                          <span className="text-xs text-[var(--color-texto-oscuro-suave)] whitespace-nowrap shrink-0">
                            (completar idea)
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <label
                          htmlFor="publico-verbalizacion-intento1-ayuda"
                          className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1.5"
                        >
                          O escribe libremente lo primero que te venga:
                        </label>
                        <input
                          id="publico-verbalizacion-intento1-ayuda"
                          type="text"
                          value={intento1}
                          onChange={(e) => {
                            const val = e.target.value;
                            setIntento1(val);
                            setIdeaAceptada1('');
                            setOrigenIntento1(
                              esRespuestaIndefinida(val) ? 'Azar' : 'Original',
                            );
                            setErrorDescubrimiento(null);
                          }}
                          placeholder="Ej. Un animal nocturno, unas llaves viejas..."
                          className="dinky-input-paper w-full px-3.5 py-2 text-sm"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[var(--color-texto-oscuro)]/15">
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      setIdeaSorpresa1(null);
                      setPasoVerbalizacion(0);
                    }}
                    className="px-4 py-2.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Atrás
                  </DinkyMotionButton>

                  <div className="flex flex-wrap items-center justify-end gap-2.5">
                    {!ayudaPantalla1Abierta && (
                      <DinkyMotionButton
                        type="button"
                        onClick={() => {
                          setAyudaPantalla1Abierta(true);
                          setErrorDescubrimiento(null);
                        }}
                        className="px-4 py-2.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-xs sm:text-sm font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                      >
                        No sé, ayúdame
                      </DinkyMotionButton>
                    )}
                    <DinkyMotionButton
                      type="submit"
                      disabled={!puedeContinuarPantalla1}
                      className="px-5 py-2.5 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Continuar
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </DinkyMotionButton>
                  </div>
                </div>
              </form>
            )}

            {pasoVerbalizacion === 2 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const valor = intento2.trim();
                  if (!valor) return;
                  setIntento2(valor);
                  if (esRespuestaIndefinida(valor)) {
                    setOrigenIntento2('Azar');
                  } else if (ideaAceptada2 && valor === ideaAceptada2.trim()) {
                    setOrigenIntento2('Recomendada');
                  } else {
                    setOrigenIntento2('Original');
                  }
                  setIdeaSorpresa2(null);
                  setAyudaPantalla2Abierta(false);
                  setErrorDescubrimiento(null);
                  setPasoVerbalizacion(3);
                }}
                className="space-y-6"
              >
                <div className="space-y-3 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
                  <div className="font-heading text-xs uppercase tracking-wider text-[var(--color-texto-oscuro-suave)] tabular-nums">
                    Verbalización · Paso 2 de 3
                  </div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                    Otra forma de mirarlo
                  </h1>
                  <p className="text-xs sm:text-sm text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                    A veces la imagen no llega como un objeto, sino como una escena.
                  </p>
                </div>

                <div className="space-y-3">
                  {(() => {
                    const eleccionesPrevias = [bloqueI, bloqueII, bloqueIII]
                      .map((v) => v.trim())
                      .filter(Boolean);
                    const preguntaPantalla2 =
                      eleccionesPrevias.length === 3
                        ? `Elegiste: ${eleccionesPrevias.join(', ')}. ¿Qué imagen te viene a la mente cuando piensas en esas tres juntas?`
                        : eleccionesPrevias.length > 0
                          ? `Elegiste: ${eleccionesPrevias.join(', ')}. ¿Qué imagen te viene a la mente cuando piensas en esas opciones juntas?`
                          : '¿Qué imagen te viene a la mente cuando piensas en las tres opciones juntas?';
                    return (
                      <label
                        htmlFor="publico-verbalizacion-intento2"
                        className="block text-sm font-medium text-[var(--color-texto-oscuro)] leading-relaxed"
                      >
                        {preguntaPantalla2}
                      </label>
                    );
                  })()}
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      ref={inputIntento2Ref}
                      id="publico-verbalizacion-intento2"
                      type="text"
                      value={intento2}
                      onChange={(e) => {
                        const val = e.target.value;
                        setIntento2(val);
                        if (ideaAceptada2 && val.trim() === ideaAceptada2.trim()) {
                          setOrigenIntento2('Recomendada');
                        } else {
                          setIdeaAceptada2('');
                          setOrigenIntento2(
                            esRespuestaIndefinida(val) ? 'Azar' : 'Original',
                          );
                        }
                        setErrorDescubrimiento(null);
                        if (val.trim()) {
                          reproducirLapizSuave();
                        }
                      }}
                      placeholder="Ej. Un camino entre montañas, fuego..."
                      className="dinky-input-paper flex-1 px-3.5 py-2.5 text-sm"
                    />
                    <motion.button
                      type="button"
                      animate={
                        sacudirSorpresa2 && !reducedMotion
                          ? { rotate: [0, -3, 3, -2, 0] }
                          : { rotate: 0 }
                      }
                      transition={{ duration: 0.35 }}
                      onAnimationComplete={() => setSacudirSorpresa2(false)}
                      whileHover={
                        reducedMotion
                          ? undefined
                          : { scale: 1.02, transition: { duration: 0.2 } }
                      }
                      whileTap={
                        reducedMotion
                          ? undefined
                          : { scale: 0.98, transition: { duration: 0.1 } }
                      }
                      onClick={() => {
                        setSacudirSorpresa2(true);
                        setIdeaSorpresa2((prev) => elegirIdeaAleatoriaSegura(prev));
                        setErrorDescubrimiento(null);
                      }}
                      className="px-4 py-2.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] hover:border-[var(--color-cobre)] hover:bg-white text-xs sm:text-sm font-medium text-[var(--color-texto-oscuro)] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                      Sorpréndeme
                    </motion.button>
                  </div>

                  {ideaSorpresa2 && (
                    <div
                      role="region"
                      aria-label="Idea de escena sugerida"
                      className="p-4 dinky-paper-inset space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[var(--color-texto-oscuro-suave)]">
                          Idea para inspirarte
                        </span>
                        <button
                          type="button"
                          onClick={() => setIdeaSorpresa2(null)}
                          className="text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]"
                        >
                          Cerrar
                        </button>
                      </div>
                      <p className="font-serif italic text-base sm:text-lg text-[var(--color-texto-oscuro)]">
                        &ldquo;{ideaSorpresa2}&rdquo;
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <DinkyMotionButton
                          type="button"
                          onClick={() => {
                            setIntento2(ideaSorpresa2);
                            setIdeaAceptada2(ideaSorpresa2);
                            setOrigenIntento2('Recomendada');
                            setIdeaSorpresa2(null);
                            setErrorDescubrimiento(null);
                          }}
                          className="px-3.5 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Aceptar
                        </DinkyMotionButton>
                        <DinkyMotionButton
                          type="button"
                          onClick={() => {
                            setIdeaSorpresa2((prev) =>
                              elegirIdeaAleatoriaSegura(prev),
                            );
                          }}
                          className="px-3.5 py-2 border border-[var(--color-texto-oscuro)]/20 bg-white hover:border-[var(--color-texto-oscuro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                          Otra idea
                        </DinkyMotionButton>
                        <DinkyMotionButton
                          type="button"
                          onClick={() => {
                            setIntento2(ideaSorpresa2);
                            setIdeaAceptada2(ideaSorpresa2);
                            setOrigenIntento2('Recomendada');
                            setIdeaSorpresa2(null);
                            setErrorDescubrimiento(null);
                            setTimeout(() => {
                              inputIntento2Ref.current?.focus();
                            }, 0);
                          }}
                          className="px-3.5 py-2 border border-[var(--color-texto-oscuro)]/20 bg-white hover:border-[var(--color-texto-oscuro)] text-xs font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] rounded-[4px] transition-colors whitespace-nowrap"
                        >
                          Editar
                        </DinkyMotionButton>
                      </div>
                    </div>
                  )}
                </div>

                {ayudaPantalla2Abierta && (
                  <div className="p-4 sm:p-5 dinky-paper-inset space-y-4">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[var(--color-texto-oscuro)]">
                        Ejemplo para inspirarte
                      </div>
                      <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                        Por ejemplo: &ldquo;Una fogata encendida bajo la lluvia&rdquo;, &ldquo;Un puente colgante entre dos rocas&rdquo; o simplemente &ldquo;calma antes de una tormenta&rdquo;.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="publico-verbalizacion-intento2-ayuda"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1.5"
                      >
                        Escribe cualquier escena, lugar o sensación que te aparezca:
                      </label>
                      <input
                        id="publico-verbalizacion-intento2-ayuda"
                        type="text"
                        value={intento2}
                        onChange={(e) => {
                          const val = e.target.value;
                          setIntento2(val);
                          setIdeaAceptada2('');
                          setOrigenIntento2(
                            esRespuestaIndefinida(val) ? 'Azar' : 'Original',
                          );
                          setErrorDescubrimiento(null);
                        }}
                        placeholder="Ej. Un faro en la niebla..."
                        className="dinky-input-paper w-full px-3.5 py-2 text-sm"
                      />
                    </div>

                    <div className="pt-1 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setIntento2('');
                          setIdeaAceptada2('');
                          setOrigenIntento2(
                            esRespuestaIndefinida(intento1) ? 'Azar' : '',
                          );
                          setIdeaSorpresa2(null);
                          setAyudaPantalla2Abierta(false);
                          setErrorDescubrimiento(null);
                          setPasoVerbalizacion(3);
                        }}
                        className="text-xs font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] underline underline-offset-4"
                      >
                        Sigo sin imaginar una escena, pasar a categorías
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[var(--color-texto-oscuro)]/15">
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      setIdeaSorpresa2(null);
                      setPasoVerbalizacion(1);
                    }}
                    className="px-4 py-2.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Atrás
                  </DinkyMotionButton>

                  <div className="flex flex-wrap items-center justify-end gap-2.5">
                    {!ayudaPantalla2Abierta && (
                      <DinkyMotionButton
                        type="button"
                        onClick={() => {
                          setAyudaPantalla2Abierta(true);
                          setErrorDescubrimiento(null);
                        }}
                        className="px-4 py-2.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-xs sm:text-sm font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                      >
                        No sé, ayúdame
                      </DinkyMotionButton>
                    )}
                    <DinkyMotionButton
                      type="submit"
                      disabled={!intento2.trim()}
                      className="px-5 py-2.5 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Continuar
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </DinkyMotionButton>
                  </div>
                </div>
              </form>
            )}

            {pasoVerbalizacion === 3 && (() => {
              const i1 = intento1.trim();
              const i2 = intento2.trim();
              const abreboca =
                i1 && i2
                  ? `Elegiste ${i1} y ${i2}. Con eso en mente, ¿qué categoría te representa más?`
                  : i1 || i2
                    ? `Elegiste ${i1 || i2}. Con eso en mente, ¿qué categoría te representa más?`
                    : '';

              return (
                <div className="space-y-6">
                  <div className="space-y-3 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
                    <div className="font-heading text-xs uppercase tracking-wider text-[var(--color-texto-oscuro-suave)] tabular-nums">
                      Verbalización · Paso 3 de 3
                    </div>
                    <h1 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                      Una última pista
                    </h1>
                    {!abreboca && (
                      <p className="text-xs sm:text-sm text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                        Si aún no hay una figura, elige la categoría que más te llame. Con eso trabajamos en consulta.
                      </p>
                    )}
                  </div>

                  {calculandoArquetipo ? (
                    renderPausaRevelacion('Interpretando tus elecciones...')
                  ) : (
                    <>
                  <fieldset className="space-y-3">
                    {abreboca ? (
                      <>
                        <legend className="sr-only">
                          ¿Qué categoría te representa más?
                        </legend>
                        <motion.p
                          initial={
                            reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: reducedMotion ? 0.2 : 0.3,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="text-sm font-medium text-[var(--color-texto-oscuro)] leading-relaxed"
                        >
                          {abreboca}
                        </motion.p>
                      </>
                    ) : (
                      <legend className="block text-sm font-medium text-[var(--color-texto-oscuro)]">
                        ¿Qué categoría te representa más?
                      </legend>
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 py-1">
                      {CATEGORIAS_VERBALIZACION.map((cat, idx) => {
                        const seleccionada = categoriaVerbalizacion === cat;
                        const atenuada = Boolean(categoriaVerbalizacion) && !seleccionada;
                        return (
                          <motion.button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setCategoriaVerbalizacion(cat);
                              setOrigenCategoria('Categoría');
                              setErrorDescubrimiento(null);
                              reproducirEfecto('select');
                            }}
                            initial={
                              reducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, scale: 0.96 }
                            }
                            animate={
                              reducedMotion
                                ? { opacity: atenuada ? 0.55 : 1 }
                                : {
                                    opacity: atenuada ? 0.55 : 1,
                                    scale: seleccionada ? [1, 1.05, 1.02] : 1,
                                  }
                            }
                            whileHover={
                              reducedMotion
                                ? undefined
                                : { y: -3, transition: { duration: 0.2 } }
                            }
                            transition={
                              reducedMotion
                                ? { duration: 0.2 }
                                : {
                                    duration: 0.3,
                                    delay: idx * 0.05,
                                    ease: [0.16, 1, 0.3, 1],
                                  }
                            }
                            className={`p-4 text-left border rounded-[4px] text-sm transition-shadow ${
                              seleccionada
                                ? 'border-[var(--color-acento-secundario)] bg-white font-semibold text-[var(--color-texto-oscuro)] shadow-[0_8px_20px_rgba(158,42,43,0.18)]'
                                : 'border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] font-medium text-[var(--color-texto-oscuro-suave)] hover:border-[var(--color-cobre)] hover:text-[var(--color-texto-oscuro)]'
                            }`}
                          >
                            {cat}
                          </motion.button>
                        );
                      })}
                    </div>
                  </fieldset>

                  {errorDescubrimiento && (
                    <div className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
                      {errorDescubrimiento}
                    </div>
                  )}

                  <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[var(--color-texto-oscuro)]/15">
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        setErrorDescubrimiento(null);
                        setPasoVerbalizacion(2);
                      }}
                      className="px-4 py-2.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      Atrás
                    </DinkyMotionButton>

                    <DinkyMotionButton
                      type="button"
                      disabled={!categoriaVerbalizacion || calculandoArquetipo}
                      onClick={() => {
                        if (!categoriaVerbalizacion || calculandoArquetipo) return;
                        setErrorDescubrimiento(null);
                        if (nombre.trim() && !nombrePilaRitual && !apellidoRitual) {
                          const partes = separarNombreCompleto(nombre);
                          setNombrePilaRitual(partes.nombre);
                          setApellidoRitual(partes.apellido);
                        }
                        setModo('descubrimiento_datos');
                      }}
                      className="px-5 py-2.5 bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-acento-secundario-oscuro)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Continuar
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </DinkyMotionButton>
                  </div>
                    </>
                  )}
                </div>
              );
            })()}
          </motion.section>
  );
};
