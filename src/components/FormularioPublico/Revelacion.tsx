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
import { ServiciosRevelacionCard } from './ServiciosRevelacionCard';

export const FormularioRevelacionSection: React.FC<{ ctx: FormularioPublicoCtx }> = ({ ctx }) => {
  const {
    screenMotionProps,
    avisoImagen,
    bloqueI,
    bloqueII,
    bloqueIII,
    bloqueIV,
    calidadResultadoRitual,
    cantidadTatuajes,
    cartaMazoActiva,
    categoriaVerbalizacion,
    codigoSoloCopiado,
    condicionesArtistaDestino,
    construirOrigenesRitualActual,
    construirUrlAgendaActual,
    correo,
    correoArtistaDestino,
    edad,
    enviandoCorreoArquetipo,
    errorCorreoArquetipo,
    esRitualRepetido,
    estiloDeseado,
    estiloInteres,
    estiloInteresOtro,
    formatoCedulaImagen,
    generandoImagen,
    generandoVistaPrevia,
    handleAgendarConArquetipo,
    handleCompartirEstadoWhatsApp,
    handleDescargarHojaCedula,
    handleSoloQueriaDescubrir,
    handleVerVistaPreviaPapiro,
    horariosArtistaDestino,
    idEnvioActual,
    instagramArtistaDestino,
    intento1,
    intento2,
    invitacionActivaArtistaId,
    invitacionActivaCodigo,
    invitacionCodigo,
    invitacionPerfil,
    matizIII,
    mayorDeEdad,
    modalidadesArtistaDestino,
    modificaciones,
    nivelDetalleDeseado,
    nombre,
    nombreArtistaDestino,
    perfilEstudioPublico,
    piezasCita,
    portafolioArtistaDestino,
    rangoPresupuesto,
    reducedMotion,
    resultadoDescubrimiento,
    resumenCopiado,
    resumenRecurrente,
    ritualGuardado,
    setCartaMazoActiva,
    setCodigoSoloCopiado,
    setFormatoCedulaImagen,
    setIdeaFrase,
    setModo,
    setObservacionesCliente,
    setResumenCopiado,
    setVistaPreviaPapiro,
    setWhatsappRitualEnviado,
    sincronizarCaptura,
    tamanoIdeal,
    telefono,
    ubicacionArtistaDestino,
    vistaPreviaPapiro,
    whatsappArtistaDestino,
    whatsappRitualEnviado,
    yaTatuado,
    zonaCuerpo,
  } = ctx;
  if (!resultadoDescubrimiento) return null;
  return (
          <motion.section
            key="revelacion"
            {...screenMotionProps}
            className="bg-[var(--color-superficie-oscura)]/95 text-[var(--color-texto-claro)] border border-[var(--color-borde)] rounded-[4px] shadow-[0_14px_28px_rgba(0,0,0,0.55)] p-3.5 sm:p-10 md:p-12 space-y-4 sm:space-y-8"
          >
            <div className="grid grid-cols-1 md:grid-cols-[minmax(0,290px)_1fr] gap-5 sm:gap-8 items-start border-b border-white/15 pb-5 sm:pb-8">
              <motion.div
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{
                  duration: reducedMotion ? 0.2 : 0.85,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="dinky-shimmer-card rounded-[6px]"
              >
                <ArquetipoIlustracion arquetipo={resultadoDescubrimiento.Arquetipo} />
              </motion.div>

              <div className="space-y-5">
                <div className="space-y-2.5">
                  <motion.div
                    initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className="text-xs text-[var(--color-texto-claro-suave)] flex flex-wrap items-center gap-2"
                  >
                    <span>{nombre.trim() || `Ritual ${BRAND_CONFIG.nombreCorto}`}</span>
                    <span aria-hidden="true">·</span>
                    <span>Resultado de tus elecciones</span>
                  </motion.div>
                  <motion.h1
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: reducedMotion ? 0.2 : 0.8,
                      delay: reducedMotion ? 0 : 0.08,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-wide text-[var(--color-texto-claro)] leading-tight"
                  >
                    Tu arquetipo es {resultadoDescubrimiento.Arquetipo}
                  </motion.h1>
                  <motion.div
                    aria-hidden="true"
                    initial={reducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{
                      duration: reducedMotion ? 0.1 : 0.9,
                      delay: reducedMotion ? 0 : 0.24,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{ transformOrigin: 'left center' }}
                    className="h-px w-36 bg-gradient-to-r from-[var(--color-acento)] via-[var(--color-cobre)] to-transparent"
                  />
                </div>

                {resultadoDescubrimiento.Frase_autor && (
                  <motion.blockquote
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: reducedMotion ? 0.2 : 0.72,
                      delay: reducedMotion ? 0 : 0.22,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="text-base sm:text-xl italic text-[var(--color-papel-claro)] leading-relaxed font-serif"
                  >
                    {resultadoDescubrimiento.Frase_autor}
                  </motion.blockquote>
                )}

                <div className="pt-2 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-[var(--color-texto-claro-suave)]">Estilo recomendado</div>
                    <div className="text-base sm:text-lg font-semibold text-[var(--color-acento)] mt-1">
                      {resultadoDescubrimiento.Estilo_recomendado || 'Personalizado en estudio'}
                    </div>
                  </div>
                  {tamanoIdeal && (
                    <div>
                      <div className="text-xs text-[var(--color-texto-claro-suave)]">Tamaño que elegiste</div>
                      <div className="text-base font-medium text-[var(--color-texto-claro)] mt-1">
                        {tamanoIdeal}
                      </div>
                    </div>
                  )}
                </div>

                {(() => {
                  const cartasElegidas = [
                    { num: 1 as const, etiqueta: 'I', valor: bloqueI },
                    { num: 2 as const, etiqueta: 'II', valor: bloqueII },
                    { num: 3 as const, etiqueta: 'III', valor: bloqueIII },
                    { num: 4 as const, etiqueta: 'IV', valor: bloqueIV },
                  ].filter((c) => Boolean(c.valor));
                  if (cartasElegidas.length === 0) return null;
                  const activa =
                    cartasElegidas.find((c) => c.num === cartaMazoActiva) ??
                    cartasElegidas.find((c) => c.num === 2) ??
                    cartasElegidas[0];
                  return (
                    <div className="pt-4 border-t border-white/15 flex items-center gap-4">
                      <div className="w-[78px] sm:w-[92px] shrink-0">
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={`${activa.num}-${activa.valor}`}
                            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, rotateY: -22, scale: 0.94 }}
                            animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, rotateY: 22, scale: 0.94 }}
                            transition={{ duration: reducedMotion ? 0.12 : 0.32, ease: [0.22, 1, 0.36, 1] }}
                            style={{ perspective: 700 }}
                          >
                            <CartaRitualVisual
                              opcion={activa.valor}
                              revelada
                              className="w-full aspect-[385/600]"
                            />
                          </motion.div>
                        </AnimatePresence>
                      </div>
                      <div className="space-y-2 min-w-0 flex-1">
                        <div className="text-xs text-[var(--color-texto-claro-suave)]">
                          Carta más representativa de tu paso por el mazo
                        </div>
                        <div className="text-sm font-semibold text-[var(--color-texto-claro)] truncate">
                          {activa.valor}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {cartasElegidas.map((c) => (
                            <button
                              key={c.num}
                              type="button"
                              onClick={() => {
                                setCartaMazoActiva(c.num);
                                reproducirEfecto('card-flip');
                              }}
                              className={`px-2.5 py-1 text-[11px] font-medium rounded-[4px] border transition-colors whitespace-nowrap shrink-0 ${
                                c.num === activa.num
                                  ? 'border-[var(--color-acento)] bg-[var(--color-acento)]/18 text-[var(--color-texto-claro)]'
                                  : 'border-white/15 bg-[var(--color-fondo-oscuro)] text-[var(--color-texto-claro-suave)] hover:text-[var(--color-texto-claro)] hover:border-white/35'
                              }`}
                            >
                              Carta {c.etiqueta}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reducedMotion ? 0.2 : 0.6,
                delay: reducedMotion ? 0 : 0.3,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="space-y-6"
            >
              {(() => {
                const arquetipoAnteriorSesiones = esArquetipoAnteriorValido(
                  resumenRecurrente?.ultimoArquetipo,
                )
                  ? resumenRecurrente!.ultimoArquetipo.trim()
                  : '';
                if (arquetipoAnteriorSesiones) {
                  return (
                    <div
                      role="status"
                      className="p-3.5 sm:p-4 bg-[var(--color-fondo-oscuro)] border border-[var(--color-acento)]/60 rounded-[4px] text-xs sm:text-sm text-[var(--color-acento-claro)] leading-relaxed"
                    >
                      Este cliente ya tiene un arquetipo ({arquetipoAnteriorSesiones}). Este nuevo resultado es una fotografía del momento. Si es distinto, es porque el cliente está en un momento distinto.
                    </div>
                  );
                }
                if (esRitualRepetido) {
                  return (
                    <p className="text-xs sm:text-sm text-[var(--color-acento-claro)] leading-relaxed">
                      Los arquetipos son fotografías del momento. Si vuelves a hacer el ritual en otro momento, puede salir otro.
                    </p>
                  );
                }
                return null;
              })()}

              {(() => {
                const guiaTatuaje = obtenerGuiaTatuajeArquetipo(
                  resultadoDescubrimiento.Arquetipo,
                );
                return (
                  <div className="bg-[var(--color-fondo-oscuro)] border border-white/15 rounded-[4px] p-5 sm:p-7 space-y-6">
                    <div className="border-b border-white/15 pb-3">
                      <h2 className="font-display text-lg sm:text-xl font-semibold uppercase tracking-wide text-[var(--color-texto-claro)]">
                        ¿Qué significa esto para tu tatuaje?
                      </h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2 rounded-[4px] border border-[var(--color-exito-medio)]/40 bg-[var(--color-exito-oscuro)]/55 p-4">
                        <h3 className="font-heading text-xs uppercase tracking-wider text-[var(--color-exito-claro)]">
                          Tu esencia
                        </h3>
                        <ul className="space-y-2 text-sm text-[var(--color-papel-claro)]/92 pt-1">
                          {guiaTatuaje.cualidadesSi.map((cualidad) => (
                            <li key={cualidad} className="flex items-start gap-2.5 leading-relaxed">
                              <span
                                aria-hidden="true"
                                className="text-[var(--color-exito-claro)] select-none shrink-0"
                              >
                                ✦
                              </span>
                              <span>{cualidad}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-2 rounded-[4px] border border-[var(--color-texto-apagado)]/35 bg-[var(--color-superficie-borde)]/65 p-4">
                        <h3 className="font-heading text-xs uppercase tracking-wider text-[var(--color-borde-claro)]">
                          Lejos de tu trazo
                        </h3>
                        <ul className="space-y-2 text-sm text-[var(--color-papel-claro)]/88 pt-1">
                          {guiaTatuaje.cualidadesNo.map((cualidad) => (
                            <li key={cualidad} className="flex items-start gap-2.5 leading-relaxed">
                              <span
                                aria-hidden="true"
                                className="text-[var(--color-texto-apagado)] select-none shrink-0"
                              >
                                ✦
                              </span>
                              <span>{cualidad}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="space-y-1.5 border-t border-white/10 pt-4">
                      <h3 className="font-heading text-xs uppercase tracking-wider text-[var(--color-acento)]">
                        La brújula de tu camino
                      </h3>
                      <p className="text-sm text-[var(--color-papel-claro)]/90 leading-relaxed">
                        {guiaTatuaje.porQue}
                      </p>
                    </div>

                    <div className="space-y-1.5 border-t border-white/10 pt-4">
                      <h3 className="font-heading text-xs uppercase tracking-wider text-[var(--color-acento)]">
                        Un paso siguiente
                      </h3>
                      <p className="text-sm text-[var(--color-texto-claro)] leading-relaxed">
                        Si quieres, agenda tu cita y trabajamos juntos el diseño. El arquetipo es una guía, no una sentencia.
                      </p>
                    </div>
                  </div>
                );
              })()}

              {(() => {
                const perfilEtapa = obtenerPerfilArquetipo(
                  resultadoDescubrimiento.Arquetipo,
                );
                const figuraRitual = calcularSintesisPublica({
                  intento1,
                  intento2,
                });
                const recTatuaje = obtenerRecomendacionesArquetipo({
                  arquetipo: resultadoDescubrimiento.Arquetipo,
                  estilo: resultadoDescubrimiento.Estilo_recomendado,
                  tamano: resultadoDescubrimiento.Tamaño_recomendado,
                  zona: zonaCuerpo,
                  etapaEmocional: perfilEtapa?.Etapa_proceso,
                  figuraVerbalizada: figuraRitual,
                });
                if (!recTatuaje) return null;

                return (
                  <div className="bg-[var(--color-fondo-oscuro)] border border-[var(--color-acento)]/45 rounded-[4px] p-5 sm:p-6 space-y-4">
                    <div className="border-b border-white/15 pb-3">
                      <h3 className="font-display text-base sm:text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-claro)]">
                        Lo que te recomendamos
                      </h3>
                    </div>

                    <p className="text-xs sm:text-sm font-medium text-[var(--color-acento)] leading-relaxed">
                      {recTatuaje.tradicion}
                    </p>

                    <div className="space-y-3.5 text-sm text-[var(--color-papel-claro)]/92 leading-relaxed">
                      <p>{recTatuaje.narrativa.parrafo1}</p>
                      <p>{recTatuaje.narrativa.parrafo2}</p>
                      <p>{recTatuaje.narrativa.parrafo3}</p>
                      <p className="text-[var(--color-texto-claro)] font-medium border-t border-white/10 pt-3">
                        {recTatuaje.narrativa.parrafo4}
                      </p>
                    </div>

                    <p className="text-xs text-[var(--color-texto-claro-suave)] italic border-t border-white/10 pt-3 leading-relaxed">
                      {AVISO_REFERENCIA_CULTURAL}
                    </p>

                    <div className="pt-1">
                      <DinkyMotionButton
                        type="button"
                        onClick={handleAgendarConArquetipo}
                        className="w-full sm:w-auto px-5 py-2.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs sm:text-sm font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        <Calendar className="w-4 h-4 text-[var(--color-acento)]" aria-hidden="true" />
                        Agendar sesión diagnóstica
                      </DinkyMotionButton>
                    </div>
                  </div>
                );
              })()}

              <ServiciosRevelacionCard
                arquetipo={resultadoDescubrimiento.Arquetipo}
                nombreCliente={nombre || resumenRecurrente?.nombre || ''}
                correoCliente={correo || resumenRecurrente?.correo || ''}
                telefonoCliente={telefono || resumenRecurrente?.clienteCompleto?.Teléfono || ''}
                onAgendarServicio={({ titulo, categoria, precio }) => {
                  const detallePrecio = precio ? ` (${precio})` : '';
                  const lineaServicio = `Servicio de interés: ${titulo} · ${categoria}${detallePrecio} · Arquetipo: ${resultadoDescubrimiento.Arquetipo}`;
                  setIdeaFrase((prev) =>
                    prev.includes(titulo) ? prev : [prev.trim(), lineaServicio].filter(Boolean).join('\n'),
                  );
                  setObservacionesCliente((prev) =>
                    prev.includes(titulo) ? prev : [prev.trim(), lineaServicio].filter(Boolean).join('\n'),
                  );
                  handleAgendarConArquetipo();
                }}
                onVerTodosServicios={() => {
                  setModo('consulta_servicios');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />

              {(() => {
                const origenesActuales = construirOrigenesRitualActual();
                const calidadActual: MarcaCalidadRitual =
                  calidadResultadoRitual ||
                  calcularCalidadResultadoRitual({
                    origenes: origenesActuales,
                    intento1,
                    intento2,
                    categoria: categoriaVerbalizacion,
                  });
                const descripcionCalidad =
                  calidadActual === 'Resultado sólido'
                    ? 'Tus elecciones y descripciones surgieron de forma propia o guiada con sentido claro.'
                    : calidadActual === 'Resultado con apoyo'
                      ? 'Usaste sugerencias o apoyos guiados para dar forma a tu idea; lo profundizaremos en consulta.'
                      : 'Algunas respuestas quedaron abiertas o rápidas; validaremos juntos tus elecciones en consulta.';
                const colorMarca =
                  calidadActual === 'Resultado sólido'
                    ? 'text-emerald-300 border-emerald-400/35'
                    : calidadActual === 'Resultado con apoyo'
                      ? 'text-[var(--color-acento-claro)] border-[var(--color-acento)]/40'
                      : 'text-amber-300 border-amber-400/40';

                return (
                  <div className={`bg-[var(--color-fondo-oscuro)] border rounded-[4px] p-5 space-y-2 ${colorMarca}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-heading text-xs uppercase tracking-wider text-[var(--color-texto-claro-suave)]">
                        Validación del resultado
                      </span>
                      <span className="font-heading text-sm font-semibold uppercase tracking-wide">
                        {calidadActual}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[var(--color-papel-claro)]/85 leading-relaxed">
                      {descripcionCalidad}
                    </p>
                  </div>
                );
              })()}

              {(() => {
                const diagQ2Revelacion = evaluarSesionDiagnosticaQ2({
                  piezas: piezasCita.some((p) => p.Tamaño.trim())
                    ? piezasCita
                    : undefined,
                  tamanoRecomendado: resultadoDescubrimiento.Tamaño_recomendado,
                  bloqueIII,
                  estiloRecomendado: resultadoDescubrimiento.Estilo_recomendado,
                  estiloDeseado,
                  nivelDetalleDeseado,
                });
                if (!diagQ2Revelacion.requiere) return null;
                return (
                  <div
                    role="status"
                    className="bg-[var(--color-fondo-oscuro)] border border-[var(--color-acento)]/55 rounded-[4px] p-5 space-y-1.5"
                  >
                    <div className="font-heading text-xs uppercase tracking-wider text-[var(--color-acento)]">
                      Sesión diagnóstica recomendada
                    </div>
                    <p className="text-sm text-[var(--color-texto-claro)] leading-relaxed">
                      {diagQ2Revelacion.mensajeCliente}
                    </p>
                  </div>
                );
              })()}
            </motion.div>

            {/* // ESPACIO PARA ANUNCIO ADSENSE - publisher ID: ca-pub-XXX, slot ID: XXX */}
            {/* // PENDIENTE: integrar código real de AdSense cuando esté aprobado */}
            <AdSensePlaceholder
              variante="oscuro"
              ubicacion="Espacio reservado para anuncio · Resultados"
            />

            {errorCorreoArquetipo && (
              <div className="p-3.5 bg-[var(--color-acento-secundario)]/20 border border-[var(--color-acento-secundario)]/60 rounded-[4px] text-xs text-[var(--color-texto-claro)]">
                {errorCorreoArquetipo}
              </div>
            )}

            {(() => {
              const paqueteRevelacion = construirPaqueteInvitacion({
                tipo: 'arquetipo',
                idEnvio: idEnvioActual || undefined,
                invitacionCodigo: invitacionActivaCodigo || invitacionCodigo,
                artistaId: invitacionActivaArtistaId,
                artistaNombre: nombreArtistaDestino,
                nombre,
                correo: correo.trim().toLowerCase(),
                telefono: telefono.trim(),
                edad,
                mayorDeEdad: mayorDeEdad === 'Sí' ? true : mayorDeEdad === 'No' ? false : null,
                yaTatuado,
                cantidadTatuajes: yaTatuado === 'Sí' ? cantidadTatuajes : '',
                modificaciones,
                estiloInteres,
                estiloInteresOtro:
                  estiloInteres === 'Otro' ? estiloInteresOtro.trim() : '',
                tamanoIdeal,
                bloqueI,
                bloqueII,
                bloqueIII,
                bloqueIV,
                matizIII,
                intento1: intento1.trim(),
                intento2: intento2.trim(),
                categoriaVerbalizacion,
                sintesisFigura: calcularSintesisPublica({ intento1, intento2 }),
                origenesRitual: construirOrigenesRitualActual(),
                calidadResultado: calidadResultadoRitual || undefined,
                diagnostico: resultadoDescubrimiento,
                rangoPresupuesto,
              });
              return (
                <div className="pt-6 border-t border-white/15 space-y-4">
                  {/* Banner discreto con el perfil, Instagram, portafolio y últimos trabajos del tatuador */}
                  <TatuadorBannerCard
                    perfil={invitacionPerfil}
                    nombreFallback={nombreArtistaDestino}
                    estudioFallback={perfilEstudioPublico?.nombreTatuador || BRAND_CONFIG.nombreEstudio}
                    instagramFallback={perfilEstudioPublico?.instagram || ''}
                    ubicacionFallback={perfilEstudioPublico?.direccion || ''}
                    arquetipo={resultadoDescubrimiento?.Arquetipo || ''}
                    estiloRecomendado={resultadoDescubrimiento?.Estilo_recomendado || ''}
                    tema="oscuro"
                  />

                  <div className="bg-[var(--color-fondo-oscuro)] border border-white/15 rounded-[4px] p-4 sm:p-5 space-y-4">
                    {/* Bloque del código único para compartir o agendar */}
                    {paqueteRevelacion.idEnvio && (
                      <div className="bg-[var(--color-fondo-elevado)] border border-[var(--color-acento)]/30 rounded-[4px] p-3.5 space-y-2">
                        <div className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-acento)]">
                          Resumen de tu cédula · Código para agendar tu cita
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-base sm:text-lg font-bold tracking-wider text-[var(--color-texto-claro)] select-all">
                            {paqueteRevelacion.idEnvio}
                          </span>
                          <div className="flex items-center gap-2">
                            <DinkyMotionButton
                              type="button"
                              onClick={() => {
                                const code = paqueteRevelacion.idEnvio ?? '';
                                if (!code) return;
                                void navigator.clipboard
                                  ?.writeText(code)
                                  .then(() => {
                                    setCodigoSoloCopiado(true);
                                    setTimeout(() => setCodigoSoloCopiado(false), 2500);
                                  })
                                  .catch(() => {});
                              }}
                              className="px-3 py-1.5 bg-[var(--color-acento)] hover:bg-[var(--color-acento)] text-[var(--color-fondo-oscuro)] text-[11px] font-semibold rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
                            >
                              {codigoSoloCopiado ? (
                                <>
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  Código copiado
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                  Copiar solo el código
                                </>
                              )}
                            </DinkyMotionButton>
                            <DinkyMotionButton
                              type="button"
                              onClick={() =>
                                descargarArchivoExportInvitacion(paqueteRevelacion)
                              }
                              className="px-2.5 py-1.5 border border-white/25 bg-transparent hover:bg-white/10 text-[11px] font-medium text-[var(--color-texto-claro)] rounded-[4px] inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                              .txt
                            </DinkyMotionButton>
                          </div>
                        </div>
                        <p className="text-[11px] text-[var(--color-texto-claro-suave)] leading-relaxed">
                          Este es el resumen de tu cédula. Comparte únicamente este código con {nombreArtistaDestino} para que cargue tu ficha directamente.
                        </p>
                      </div>
                    )}

                    <div className="bg-[var(--color-fondo-elevado)] border border-[var(--color-acento)]/30 rounded-[4px] p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-acento)]">
                          Papiro ilustrado de tu arquetipo
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <DinkyMotionButton
                            type="button"
                            disabled={generandoImagen !== null}
                            onClick={() =>
                              void handleCompartirEstadoWhatsApp(
                                paqueteRevelacion,
                                ritualGuardado?.codigoCita,
                              )
                            }
                            className="px-3 py-1.5 bg-[var(--color-exito-oscuro)] hover:bg-[var(--color-exito-oscuro)] text-[var(--color-texto-claro)] text-[11px] font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60"
                          >
                            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                            {generandoImagen === 'estado_wa'
                              ? 'Optimizando...'
                              : 'Estado de WhatsApp'}
                          </DinkyMotionButton>
                          <DinkyMotionButton
                            type="button"
                            disabled={generandoVistaPrevia}
                            onClick={() =>
                              void handleVerVistaPreviaPapiro(
                                paqueteRevelacion,
                                'hoja1',
                                ritualGuardado?.codigoCita,
                              )
                            }
                            className="px-2.5 py-1.5 border border-[var(--color-acento)]/60 bg-transparent hover:bg-white/10 text-[var(--color-papel-claro)] text-[11px] font-medium rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60"
                          >
                            {generandoVistaPrevia ? 'Preparando...' : 'Ver vista previa'}
                          </DinkyMotionButton>
                          <DinkyMotionButton
                            type="button"
                            disabled={generandoImagen !== null}
                            onClick={() =>
                              void handleDescargarHojaCedula(
                                paqueteRevelacion,
                                'hoja1',
                                ritualGuardado?.codigoCita,
                              )
                            }
                            className="px-3 py-1.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-[11px] font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60"
                          >
                            <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                            {generandoImagen === 'hoja1'
                              ? 'Generando...'
                              : `Descargar (${FORMATOS_CEDULA_IMAGEN[formatoCedulaImagen].etiqueta})`}
                          </DinkyMotionButton>
                        </div>
                      </div>
                      <div
                        role="group"
                        aria-label="Formato para compartir tu arquetipo"
                        className="flex flex-wrap gap-1.5"
                      >
                        {LISTA_FORMATOS_CEDULA.map((f) => {
                          const activo = formatoCedulaImagen === f.id;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              aria-pressed={activo}
                              onClick={() => {
                                setFormatoCedulaImagen(f.id);
                                if (vistaPreviaPapiro?.tipo === 'hoja1') {
                                  void handleVerVistaPreviaPapiro(
                                    paqueteRevelacion,
                                    'hoja1',
                                    ritualGuardado?.codigoCita,
                                    f.id,
                                  );
                                }
                              }}
                              className={`px-2.5 py-1 rounded-[4px] border text-[10px] font-medium transition-colors ${
                                activo
                                  ? 'bg-[var(--color-acento)] border-[var(--color-acento)] text-[var(--color-fondo-oscuro)]'
                                  : 'bg-[var(--color-fondo-oscuro)] border-white/15 text-[var(--color-texto-claro-suave)] hover:border-[var(--color-acento)]/60'
                              }`}
                            >
                              {f.etiqueta} ({f.subtitulo})
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-[var(--color-texto-claro-suave)] leading-relaxed">
                        Incluye la ilustración de tu arquetipo, las 4 cartas que elegiste, referencia cultural, frase de autor y datos de contacto de {nombreArtistaDestino}. Lista para compartir en redes.
                      </p>
                      {vistaPreviaPapiro?.tipo === 'hoja1' && (
                        <div className="pt-2 space-y-2">
                          <img
                            src={vistaPreviaPapiro.url}
                            alt="Vista previa de tu Cédula de Arquetipo en papiro ilustrado"
                            className="w-full max-w-[340px] mx-auto rounded-[4px] border border-[var(--color-acento)]/50 shadow-[0_12px_28px_rgba(0,0,0,0.5)] block"
                          />
                          <div className="text-center">
                            <button
                              type="button"
                              onClick={() => setVistaPreviaPapiro(null)}
                              className="text-[11px] text-[var(--color-texto-claro-suave)] hover:text-[var(--color-texto-claro)] underline"
                            >
                              Ocultar vista previa
                            </button>
                          </div>
                        </div>
                      )}
                      {avisoImagen && (
                        <p className="text-[11px] text-[var(--color-exito-claro)] font-medium">
                          {avisoImagen}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                        <div className="text-xs font-heading uppercase tracking-wider text-[var(--color-acento)]">
                          {whatsappRitualEnviado
                            ? `WhatsApp listo para ${nombreArtistaDestino}`
                            : 'Envía tu cédula a tu WhatsApp o escríbenos'}
                        </div>
                        {ritualGuardado?.codigoCita && (
                          <div className="text-[11px] text-[var(--color-texto-claro-suave)]">
                            Código de cita: {ritualGuardado.codigoCita}
                          </div>
                        )}
                      </div>

                      <p className="text-xs text-[var(--color-papel-claro)]/85 leading-relaxed">
                        Guarda tu resultado en tu propio WhatsApp junto con el contacto de{' '}
                        <strong className="text-[var(--color-texto-claro)]">{nombreArtistaDestino}</strong>, o escríbele directamente cuando quieras seguir con tu diseño personalizado.
                        {paqueteRevelacion.idEnvio
                          ? ` Si luego agendas cita, se actualizará esta misma referencia (${paqueteRevelacion.idEnvio}).`
                          : ''}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <a
                        href={construirWhatsAppCedulaSoloArquetipo({
                          telefonoCliente: telefono,
                          nombreCliente: nombre.trim() || 'Invitado',
                          paquete: paqueteRevelacion,
                          nombreArtista: nombreArtistaDestino,
                          whatsappArtista: whatsappArtistaDestino,
                          instagramArtista: instagramArtistaDestino,
                          correoArtista: correoArtistaDestino,
                          ubicacionArtista: ubicacionArtistaDestino,
                          portafolioUrl: portafolioArtistaDestino,
                          horariosArtista: horariosArtistaDestino,
                          modalidadesServicio: modalidadesArtistaDestino,
                          condicionesPersonalizadas: condicionesArtistaDestino,
                          urlAgenda: construirUrlAgendaActual(),
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2.5 bg-[var(--color-acento)] hover:bg-[var(--color-acento)] text-[var(--color-fondo-oscuro)] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        Guardar cédula en mi WhatsApp
                      </a>

                      <a
                        href={construirWhatsAppResumenCortoArtista({
                          whatsappArtista: whatsappArtistaDestino,
                          nombreArtista: nombreArtistaDestino,
                          paquete: paqueteRevelacion,
                          codigoCita: ritualGuardado?.codigoCita,
                          modalidadesServicio: modalidadesArtistaDestino,
                          condicionesPersonalizadas: condicionesArtistaDestino,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          setWhatsappRitualEnviado(true);
                          if (paqueteRevelacion.idEnvio) {
                            sincronizarCaptura('arquetipo_listo', {
                              ID_envio: paqueteRevelacion.idEnvio,
                              WhatsApp_abierto: true,
                            });
                          }
                        }}
                        className="px-4 py-2.5 border border-[var(--color-exito-claro)]/45 bg-[var(--color-exito-oscuro)]/50 hover:bg-[var(--color-exito-oscuro)]/75 text-xs font-semibold text-[var(--color-exito-borde)] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        Escribir a {nombreArtistaDestino}
                      </a>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <a
                        href={construirEnlaceMailtoExport(
                          paqueteRevelacion,
                          correoArtistaDestino,
                        )}
                        className="px-4 py-2 border border-white/25 bg-white/10 hover:bg-white/20 text-xs font-semibold text-[var(--color-texto-claro)] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                        Enviar por correo
                      </a>

                      <DinkyMotionButton
                        type="button"
                        onClick={() => {
                          void navigator.clipboard
                            ?.writeText(
                              formatearMensajeExportInvitacion(paqueteRevelacion),
                            )
                            .then(() => {
                              setResumenCopiado(true);
                              setTimeout(() => setResumenCopiado(false), 2500);
                            })
                            .catch(() => {});
                        }}
                        className="px-4 py-2 border border-white/20 bg-transparent hover:bg-white/10 text-xs font-medium text-[var(--color-texto-claro)] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        {resumenCopiado ? (
                          <>
                            <Check className="w-4 h-4 text-[var(--color-exito-claro)]" aria-hidden="true" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" aria-hidden="true" />
                            Copiar resumen
                          </>
                        )}
                      </DinkyMotionButton>

                      <DinkyMotionButton
                        type="button"
                        onClick={() =>
                          descargarArchivoExportInvitacion(paqueteRevelacion)
                        }
                        className="px-4 py-2 border border-white/20 bg-transparent hover:bg-white/10 text-xs font-medium text-[var(--color-texto-claro)] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Download className="w-4 h-4" aria-hidden="true" />
                        Descargar .txt
                      </DinkyMotionButton>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="text-xs text-[var(--color-texto-claro-suave)]">
                      Perfil:{' '}
                      <strong className="text-[var(--color-texto-claro)] font-medium">
                        {correo.trim().toLowerCase() || 'invitado'}
                      </strong>
                      {ritualGuardado?.codigoCita && (
                        <>
                          {' '}· Código:{' '}
                          <span className="font-mono text-[var(--color-acento)] font-semibold">
                            {ritualGuardado.codigoCita}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-3">
                      <DinkyMotionButton
                        type="button"
                        disabled={enviandoCorreoArquetipo}
                        onClick={() => void handleSoloQueriaDescubrir()}
                        className="px-5 py-3 border border-white/25 text-xs sm:text-sm font-medium text-[var(--color-texto-claro)] hover:bg-white/10 rounded-[4px] transition-colors whitespace-nowrap disabled:opacity-60"
                      >
                        Solo quería descubrir
                      </DinkyMotionButton>

                      <DinkyMotionButton
                        type="button"
                        onClick={handleAgendarConArquetipo}
                        className="px-6 py-3 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-sm font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        Quiero agendar
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </DinkyMotionButton>
                    </div>
                  </div>
                </div>
              );
            })()}
          </motion.section>
  );
};
