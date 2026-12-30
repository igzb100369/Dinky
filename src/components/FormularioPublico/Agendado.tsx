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

export const FormularioAgendadoSection: React.FC<{
  vista: "confirmacion" | "cita";
  ctx: FormularioPublicoCtx;
}> = ({ vista, ctx }) => {
  const {
    screenMotionProps,
    avisoImagen,
    bloqueI,
    bloqueII,
    bloqueIII,
    bloqueIV,
    borradorDisponible,
    borradorRetomado,
    camposConocidosRecurrente,
    codigoCopiado,
    codigoSoloCopiado,
    condicionesArtistaDestino,
    confirmacion,
    consentimiento,
    construirUrlConsultaCita,
    correo,
    correoArtistaDestino,
    descartarBorradorCita,
    edad,
    editarDatosConocidos,
    entrarABloqueRitual,
    enviando,
    error,
    fechaTentativa,
    formatoCedulaImagen,
    generandoImagen,
    generandoVistaPrevia,
    handleCompartirEstadoWhatsApp,
    handleDescargarHojaCedula,
    handleSiguientePasoCita,
    handleSubmit,
    handleVerVistaPreviaPapiro,
    horariosArtistaDestino,
    idEnvioActual,
    ideaFrase,
    instagramArtistaDestino,
    invitacionPerfil,
    matizIII,
    mayorDeEdad,
    modalTutorAbierto,
    modalidadesArtistaDestino,
    nombre,
    nombreArtistaDestino,
    pasoCita,
    perfilEstudioPublico,
    piezasCita,
    portafolioArtistaDestino,
    rangoPresupuesto,
    reiniciar,
    requiereTutor,
    resultadoDescubrimiento,
    resumenCopiado,
    resumenRecurrente,
    sesionIdCopiado,
    setCodigoCopiado,
    setCodigoSoloCopiado,
    setConfirmacion,
    setCorreo,
    setEdad,
    setEditarDatosConocidos,
    setError,
    setFechaTentativa,
    setFormatoCedulaImagen,
    setIdeaFrase,
    setMayorDeEdad,
    setMiCitaPrefill,
    setModalTutorAbierto,
    setModo,
    setNombre,
    setPasoCita,
    setPiezasCita,
    setRangoPresupuesto,
    setResumenCopiado,
    setSesionIdCopiado,
    setTelefono,
    setTutorConsentimiento,
    setVistaPreviaPapiro,
    setWhatsappCitaEnviado,
    setZonaCuerpo,
    sincronizarCaptura,
    telefono,
    tieneDescubrimientoPreseleccionado,
    tutorConsentimiento,
    ubicacionArtistaDestino,
    vistaPreviaPapiro,
    whatsappArtistaDestino,
    whatsappCitaEnviado,
    whatsappRitualEnviado,
    zonaCuerpo,
    honeypot,
    setHoneypot,
  } = ctx;
  if (vista === "confirmacion") {
    if (!confirmacion) return null;
    return (
            <motion.section
              key="confirmacion"
              {...screenMotionProps}
              className="dinky-paper-sheet p-3.5 sm:p-10 text-center space-y-3.5 sm:space-y-5"
            >
              <BinderClip align="right" />
              <div className="dinky-seal-pop mx-auto w-14 h-14 rounded-full bg-[var(--color-acento-secundario)] border-2 border-[var(--color-cobre)]/85 shadow-[0_8px_20px_rgba(158,42,43,0.4)] flex items-center justify-center">
                <CheckCircle2
                  className="w-7 h-7 text-[var(--color-papel-claro)]"
                  aria-hidden="true"
                />
              </div>
              <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)] leading-snug">
                {confirmacion.paqueteExport?.actualizacion
                  ? `¡Actualizado, ${confirmacion.nombre}! Tu ficha completa se abrió en WhatsApp de ${nombreArtistaDestino}`
                  : confirmacion.guardadoDirecto === false
                    ? `¡Listo, ${confirmacion.nombre}! Se abrió WhatsApp hacia ${nombreArtistaDestino}`
                    : confirmacion.clienteExistente
                      ? 'Ya tienes una cita registrada con este correo. Hemos creado una nueva sesión pendiente para ti.'
                      : `Gracias, ${confirmacion.nombre}. Hemos recibido tu solicitud. Nos pondremos en contacto contigo pronto.`}
              </h1>

              {confirmacion.paqueteExport && (
                <div className="max-w-lg mx-auto p-5 dinky-paper-inset text-left space-y-4">
                  {/* Bloque del código único para agendar / importar */}
                  {confirmacion.paqueteExport.idEnvio && (
                    <div className="p-3.5 bg-white border border-[var(--color-texto-oscuro)]/20 rounded-[4px] space-y-2 dinky-shimmer-card">
                      <div className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                        Resumen de tu cédula · Código para tu cita
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-base sm:text-lg font-bold tracking-wider text-[var(--color-acento-secundario)] select-all">
                          {confirmacion.paqueteExport.idEnvio}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <DinkyMotionButton
                            type="button"
                            onClick={() => {
                              const code = confirmacion.paqueteExport?.idEnvio ?? '';
                              if (!code) return;
                              void navigator.clipboard
                                ?.writeText(code)
                                .then(() => {
                                  setCodigoSoloCopiado(true);
                                  setTimeout(() => setCodigoSoloCopiado(false), 2500);
                                })
                                .catch(() => {});
                            }}
                            className="px-2.5 py-1.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-papel-claro)] text-[11px] font-semibold rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            {codigoSoloCopiado ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[var(--color-exito-claro)]" aria-hidden="true" />
                                Código copiado
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                Copiar código
                              </>
                            )}
                          </DinkyMotionButton>
                          <DinkyMotionButton
                            type="button"
                            onClick={() => {
                              if (confirmacion.paqueteExport) {
                                descargarArchivoExportInvitacion(confirmacion.paqueteExport);
                              }
                            }}
                            className="px-2.5 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-white text-[11px] font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            .txt
                          </DinkyMotionButton>
                        </div>
                      </div>
                      <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                        Este código identifica tu ficha completa en el estudio. También puedes descargar el archivo o enviarlo cuando estés listo.
                      </p>
                    </div>
                  )}

                  {/* Cédula de autor en imagen (2 hojas solo si hizo el ritual de arquetipo; si no, solo comprobante de cita) */}
                  {(() => {
                    const arqConf = (confirmacion.paqueteExport?.diagnostico?.arquetipo || '').trim();
                    const hizoRitualArquetipo = Boolean(arqConf && arqConf !== 'No definido');
                    return (
                      <div className="p-3.5 bg-white/80 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] space-y-2.5">
                        <div className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-acento-secundario)]">
                          {hizoRitualArquetipo
                            ? 'Tu cédula ilustrada en papiro'
                            : 'Comprobante de solicitud en imagen'}
                        </div>
                        <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                          {hizoRitualArquetipo
                            ? 'Guarda tu lámina de arquetipo y tu comprobante de registro con el estilo del reverso de las cartas. Elige el formato para redes o archivo:'
                            : 'Guarda tu ficha de registro con código de verificación, datos de tu solicitud y condiciones del artista.'}
                        </p>
                        <div
                          role="group"
                          aria-label="Formato de descarga de la imagen"
                          className="flex flex-wrap gap-1.5"
                        >
                          {LISTA_FORMATOS_CEDULA.map((f) => {
                            const activo = formatoCedulaImagen === f.id;
                            return (
                              <button
                                key={f.id}
                                type="button"
                                aria-pressed={activo}
                                onClick={() => setFormatoCedulaImagen(f.id)}
                                className={`px-2.5 py-1 rounded-[4px] border text-[11px] font-medium transition-colors ${
                                  activo
                                    ? 'bg-[var(--color-texto-oscuro)] border-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)]'
                                    : 'bg-[var(--color-papel-claro)] border-[var(--color-texto-oscuro)]/20 text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]'
                                }`}
                              >
                                {f.etiqueta}{' '}
                                <span className="opacity-75">· {f.subtitulo}</span>
                              </button>
                            );
                          })}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {hizoRitualArquetipo ? (
                            <>
                              <DinkyMotionButton
                                type="button"
                                disabled={generandoImagen !== null}
                                onClick={() =>
                                  confirmacion.paqueteExport &&
                                  void handleCompartirEstadoWhatsApp(
                                    confirmacion.paqueteExport,
                                    confirmacion.codigoCita,
                                  )
                                }
                                className="px-3 py-2 bg-[var(--color-exito-oscuro)] hover:bg-[var(--color-exito-oscuro)] text-[var(--color-papel-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60"
                              >
                                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                                {generandoImagen === 'estado_wa'
                                  ? 'Optimizando...'
                                  : 'Estado de WhatsApp'}
                              </DinkyMotionButton>
                              <DinkyMotionButton
                                type="button"
                                disabled={generandoImagen !== null}
                                onClick={() =>
                                  confirmacion.paqueteExport &&
                                  void handleDescargarHojaCedula(
                                    confirmacion.paqueteExport,
                                    'ambas',
                                    confirmacion.codigoCita,
                                  )
                                }
                                className="px-3 py-2 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-papel-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60"
                              >
                                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                                {generandoImagen === 'ambas'
                                  ? 'Generando...'
                                  : 'Descargar cédula completa'}
                              </DinkyMotionButton>
                              <DinkyMotionButton
                                type="button"
                                disabled={generandoImagen !== null}
                                onClick={() =>
                                  confirmacion.paqueteExport &&
                                  void handleDescargarHojaCedula(
                                    confirmacion.paqueteExport,
                                    'hoja1',
                                    confirmacion.codigoCita,
                                  )
                                }
                                className="px-2.5 py-2 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-white text-[11px] font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1 disabled:opacity-60"
                              >
                                Lámina · Arquetipo
                              </DinkyMotionButton>
                              <DinkyMotionButton
                                type="button"
                                disabled={generandoImagen !== null}
                                onClick={() =>
                                  confirmacion.paqueteExport &&
                                  void handleDescargarHojaCedula(
                                    confirmacion.paqueteExport,
                                    'hoja2',
                                    confirmacion.codigoCita,
                                  )
                                }
                                className="px-2.5 py-2 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-white text-[11px] font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1 disabled:opacity-60"
                              >
                                Comprobante · Registro
                              </DinkyMotionButton>
                            </>
                          ) : (
                            <DinkyMotionButton
                              type="button"
                              disabled={generandoImagen !== null}
                              onClick={() =>
                                confirmacion.paqueteExport &&
                                void handleDescargarHojaCedula(
                                  confirmacion.paqueteExport,
                                  'hoja2',
                                  confirmacion.codigoCita,
                                )
                              }
                              className="px-3 py-2 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-papel-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60"
                            >
                              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                              {generandoImagen === 'hoja2'
                                ? 'Generando...'
                                : 'Descargar comprobante (PNG)'}
                            </DinkyMotionButton>
                          )}
                          <DinkyMotionButton
                            type="button"
                            disabled={generandoVistaPrevia}
                            onClick={() =>
                              confirmacion.paqueteExport &&
                              void handleVerVistaPreviaPapiro(
                                confirmacion.paqueteExport,
                                hizoRitualArquetipo ? 'hoja1' : 'hoja2',
                                confirmacion.codigoCita,
                              )
                            }
                            className="px-2.5 py-2 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-papel-claro)] text-[11px] font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1 disabled:opacity-60"
                          >
                            {generandoVistaPrevia ? 'Preparando...' : 'Vista previa'}
                          </DinkyMotionButton>
                        </div>
                        {vistaPreviaPapiro && (
                          <div className="pt-2 space-y-2">
                            <img
                              src={vistaPreviaPapiro.url}
                              alt={`Vista previa de tu lámina ${BRAND_CONFIG.nombreCorto}`}
                              className="w-full max-w-[300px] mx-auto rounded-[4px] border border-[var(--color-texto-oscuro)]/20 shadow-[0_8px_22px_rgba(24,24,24,0.18)] block"
                            />
                            <div className="text-center">
                              <button
                                type="button"
                                onClick={() => setVistaPreviaPapiro(null)}
                                className="text-[11px] text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] underline"
                              >
                                Ocultar vista previa
                              </button>
                            </div>
                          </div>
                        )}
                        {avisoImagen && (
                          <p className="text-[11px] text-[var(--color-exito)] font-medium">
                            {avisoImagen}
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-exito)]">
                      {whatsappCitaEnviado
                        ? 'Resumen listo en WhatsApp'
                        : 'Envía tu código y resguardo a tu WhatsApp'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--color-texto-oscuro)] leading-relaxed">
                    El botón abre tu WhatsApp personal prellenado con tu{' '}
                    <strong>código de verificación</strong>, enlace para consultar tu cita, información de bioseguridad, condiciones de pago y el contacto de{' '}
                    <strong>{nombreArtistaDestino}</strong>. Solo pulsa <strong>Enviar</strong>.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <a
                      href={construirWhatsAppAutoMensajeCliente({
                        telefonoCliente:
                          confirmacion.paqueteExport.cliente.telefono || telefono,
                        nombreCliente: confirmacion.nombre,
                        codigoCita: confirmacion.codigoCita,
                        idEnvio: confirmacion.paqueteExport.idEnvio,
                        sesionId: confirmacion.sesionId,
                        fechaTentativa:
                          confirmacion.paqueteExport.cita.fechaTentativa,
                        zona: confirmacion.paqueteExport.cita.zona,
                        arquetipo: confirmacion.paqueteExport.diagnostico?.arquetipo,
                        nombreArtista: nombreArtistaDestino,
                        whatsappArtista: whatsappArtistaDestino,
                        instagramArtista: instagramArtistaDestino,
                        correoArtista: correoArtistaDestino,
                        ubicacionArtista: ubicacionArtistaDestino,
                        portafolioUrl: portafolioArtistaDestino,
                        horariosArtista: horariosArtistaDestino,
                        modalidadesServicio: modalidadesArtistaDestino,
                        condicionesPersonalizadas: condicionesArtistaDestino,
                        urlConsultaCita: construirUrlConsultaCita(
                          confirmacion.sesionId,
                          confirmacion.codigoCita,
                        ),
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-3 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs sm:text-sm font-semibold rounded-[4px] inline-flex items-center justify-center gap-2 transition-colors text-center"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Guardar código en mi WhatsApp
                    </a>
                    <a
                      href={construirWhatsAppResumenCortoArtista({
                        whatsappArtista: whatsappArtistaDestino,
                        nombreArtista: nombreArtistaDestino,
                        paquete: confirmacion.paqueteExport,
                        codigoCita: confirmacion.codigoCita,
                        modalidadesServicio: modalidadesArtistaDestino,
                        condicionesPersonalizadas: condicionesArtistaDestino,
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        setWhatsappCitaEnviado(true);
                        if (confirmacion.paqueteExport?.idEnvio) {
                          sincronizarCaptura('cita_solicitada', {
                            ID_envio: confirmacion.paqueteExport.idEnvio,
                            WhatsApp_abierto: true,
                          });
                        }
                      }}
                      className="px-4 py-3 bg-[var(--color-exito)] hover:bg-[var(--color-exito-oscuro)] text-[var(--color-texto-claro)] text-xs sm:text-sm font-semibold rounded-[4px] inline-flex items-center justify-center gap-2 transition-colors text-center"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {whatsappCitaEnviado
                        ? `Reenviar a ${nombreArtistaDestino}`
                        : `Avisar a ${nombreArtistaDestino}`}
                    </a>
                    <a
                      href={construirEnlaceMailtoExport(
                        confirmacion.paqueteExport,
                        correoArtistaDestino,
                      )}
                      className="px-4 py-2.5 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center justify-center gap-2 transition-colors text-center"
                    >
                      <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Enviar por correo
                    </a>
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        if (!confirmacion.paqueteExport) return;
                        void navigator.clipboard
                          ?.writeText(
                            formatearMensajeExportInvitacion(
                              confirmacion.paqueteExport,
                            ),
                          )
                          .then(() => {
                            setResumenCopiado(true);
                            setTimeout(() => setResumenCopiado(false), 2500);
                          })
                          .catch(() => {});
                      }}
                      className="px-4 py-2.5 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center justify-center gap-2 transition-colors text-center"
                    >
                      {resumenCopiado ? (
                        <>
                          <Check className="w-4 h-4 text-[var(--color-exito)]" aria-hidden="true" />
                          Resumen copiado
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" aria-hidden="true" />
                          Copiar datos completos
                        </>
                      )}
                    </DinkyMotionButton>
                  </div>
                  <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                    Si tienes alguna duda o quieres seguir con tu procedimiento, escríbele directamente a{' '}
                    <strong>{nombreArtistaDestino}</strong>
                    {whatsappArtistaDestino ? ` · WhatsApp ${whatsappArtistaDestino}` : ''}
                    {instagramArtistaDestino ? ` · IG ${instagramArtistaDestino}` : ''}
                    {correoArtistaDestino ? ` · ${correoArtistaDestino}` : ''}.
                  </p>
                </div>
              )}

              <div className="max-w-lg mx-auto">
                <TatuadorBannerCard
                  perfil={invitacionPerfil}
                  nombreFallback={nombreArtistaDestino}
                  estudioFallback={perfilEstudioPublico?.nombreTatuador || BRAND_CONFIG.nombreEstudio}
                  instagramFallback={perfilEstudioPublico?.instagram || ''}
                  ubicacionFallback={perfilEstudioPublico?.direccion || ''}
                  arquetipo={confirmacion.paqueteExport?.diagnostico?.arquetipo || ''}
                  estiloRecomendado={confirmacion.paqueteExport?.diagnostico?.estilo || ''}
                  tema="papel"
                />
              </div>

              {confirmacion.guardadoDirecto !== false && (
                <div className="max-w-md mx-auto p-5 dinky-paper-inset space-y-4">
                  <p className="text-sm font-semibold text-[var(--color-texto-oscuro)] leading-relaxed">
                    Tu código de cita es{' '}
                    <span className="font-mono text-[var(--color-acento-secundario)] tracking-wider">
                      {confirmacion.codigoCita}
                    </span>
                    . Guárdalo para consultar o reagendar.
                  </p>

                  <div className="space-y-2.5 pt-2 border-t border-[var(--color-texto-oscuro)]/15">
                    <div className="flex items-center justify-between gap-2 bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/15 rounded-[4px] px-3.5 py-2.5">
                      <div className="text-left">
                        <div className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                          Código de cita
                        </div>
                        <div className="font-mono text-base font-bold tracking-wider text-[var(--color-texto-oscuro)] tabular-nums">
                          {confirmacion.codigoCita}
                        </div>
                      </div>
                      <DinkyMotionButton
                        type="button"
                        onClick={() => {
                          void navigator.clipboard
                            ?.writeText(confirmacion.codigoCita)
                            .then(() => {
                              setCodigoCopiado(true);
                            })
                            .catch(() => {});
                        }}
                        className="px-2.5 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                      >
                        {codigoCopiado ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[var(--color-exito)]" aria-hidden="true" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            Copiar código
                          </>
                        )}
                      </DinkyMotionButton>
                    </div>

                    <div className="flex items-center justify-between gap-2 bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/15 rounded-[4px] px-3.5 py-2.5">
                      <div className="text-left">
                        <div className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                          ID de la sesión
                        </div>
                        <div className="font-mono text-base font-bold tracking-wider text-[var(--color-texto-oscuro)] tabular-nums">
                          {confirmacion.sesionId}
                        </div>
                      </div>
                      <DinkyMotionButton
                        type="button"
                        onClick={() => {
                          void navigator.clipboard
                            ?.writeText(confirmacion.sesionId)
                            .then(() => {
                              setSesionIdCopiado(true);
                            })
                            .catch(() => {});
                        }}
                        className="px-2.5 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                      >
                        {sesionIdCopiado ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[var(--color-exito)]" aria-hidden="true" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            Copiar ID
                          </>
                        )}
                      </DinkyMotionButton>
                    </div>
                  </div>

                  <CitaQrCard
                    sesionId={confirmacion.sesionId}
                    codigoCita={confirmacion.codigoCita}
                    telefonoCliente={telefono}
                    nombreCliente={confirmacion.nombre}
                    arquetipo={resultadoDescubrimiento?.Arquetipo}
                    nombreTatuador={invitacionPerfil?.Nombre_publico}
                  />

                  <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                    Necesitarás tanto tu <strong className="text-[var(--color-texto-oscuro)]">ID de la sesión</strong> como tu <strong className="text-[var(--color-texto-oscuro)]">código de cita</strong> para consultar o reagendar en <strong className="text-[var(--color-texto-oscuro)]">Mi cita</strong>.
                  </p>
                </div>
              )}

              <div className="max-w-lg mx-auto p-5 dinky-paper-inset text-left space-y-2.5">
                <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                  Condiciones de abono
                </h2>
                <p className="text-xs sm:text-sm text-[var(--color-texto-oscuro)] leading-relaxed whitespace-pre-line">
                  {CONDICIONES_ABONO_TEXTO}
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                {confirmacion.guardadoDirecto !== false && (
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      const sesionGuardada = confirmacion.sesionId;
                      const codigoGuardado = confirmacion.codigoCita;
                      setConfirmacion(null);
                      setMiCitaPrefill({
                        sesionId: sesionGuardada,
                        codigo: codigoGuardado,
                      });
                      setModo('mi_cita');
                    }}
                    className="px-5 py-2.5 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <CalendarSearch className="w-4 h-4" aria-hidden="true" />
                    Ver en Mi cita
                  </DinkyMotionButton>
                )}
                <DinkyMotionButton
                  type="button"
                  onClick={reiniciar}
                  className="px-5 py-2.5 border border-[var(--color-texto-oscuro)]/25 text-sm font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-[var(--color-papel-claro)] transition-colors whitespace-nowrap"
                >
                  Volver al inicio
                </DinkyMotionButton>
              </div>
            </motion.section>
    );
  }
  return (
          <motion.section
            key="cita-form"
            {...screenMotionProps}
            className="dinky-paper-sheet p-3.5 sm:p-8 space-y-4 sm:space-y-8"
          >
            <BinderClip align="right" />
            <div className="border-b border-[var(--color-texto-oscuro)]/15 pb-5">
              <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                Solicitud de cita — {BRAND_CONFIG.nombreEstudio}
              </h1>
              <p className="text-sm text-[var(--color-texto-oscuro-suave)] mt-1.5">
                Completa tus datos personales, información de bioseguridad y detalles de tu idea para coordinar tu sesión.
              </p>
            </div>

            {tieneDescubrimientoPreseleccionado && resultadoDescubrimiento && (
              <div className="p-5 dinky-paper-inset space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[var(--color-papel-crema)] pb-3">
                  <div>
                    <div className="text-xs text-[var(--color-texto-oscuro-suave)]">
                      Arquetipo descubierto preseleccionado
                    </div>
                    <div className="text-base font-bold text-[var(--color-acento-secundario)] mt-0.5">
                      {resultadoDescubrimiento.Arquetipo} ·{' '}
                      <span className="text-[var(--color-fondo-oscuro)] font-medium text-sm">
                        {resultadoDescubrimiento.Estilo_recomendado}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      entrarABloqueRitual(1, true);
                    }}
                    className="text-xs font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-fondo-oscuro)] self-start sm:self-auto whitespace-nowrap"
                  >
                    Modificar bloques
                  </button>
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <dt className="text-[var(--color-texto-oscuro-suave)]">Bloque I</dt>
                    <dd className="font-medium text-[var(--color-fondo-oscuro)] mt-0.5">{bloqueI}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-texto-oscuro-suave)]">Bloque II</dt>
                    <dd className="font-medium text-[var(--color-fondo-oscuro)] mt-0.5">{bloqueII}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-texto-oscuro-suave)]">Bloque III</dt>
                    <dd className="font-medium text-[var(--color-fondo-oscuro)] mt-0.5">
                      {bloqueIII}
                      {matizIII ? ` (${matizIII})` : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-texto-oscuro-suave)]">Bloque IV</dt>
                    <dd className="font-medium text-[var(--color-fondo-oscuro)] mt-0.5">{bloqueIV}</dd>
                  </div>
                </dl>

                <div className="pt-3 border-t border-[var(--color-texto-oscuro)]/10 flex items-start gap-2 text-xs text-[var(--color-exito)]">
                  <MessageCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="leading-relaxed">
                    <strong>Tus datos y respuestas previas ya están incluidos.</strong>{' '}
                    Al confirmar tu cita se actualizará tu misma solicitud
                    {idEnvioActual ? ` (Ref. ${idEnvioActual})` : ''} y tendrás tu resumen listo para compartir con{' '}
                    <strong>{nombreArtistaDestino}</strong> sin volver a llenar lo que ya completaste.
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-texto-oscuro-suave)]">
                <span className="font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                  Sección {pasoCita} de 3 · {TITULOS_PASO_CITA[pasoCita]}
                </span>
                <span className="font-mono tabular-nums">
                  {Math.round((pasoCita / 3) * 100)}%
                </span>
              </div>
              <div
                className="w-full h-1.5 bg-[var(--color-texto-oscuro)]/15 rounded-full overflow-hidden"
                aria-hidden="true"
              >
                <div
                  className="h-full bg-[var(--color-acento-secundario)] transition-all duration-300"
                  style={{ width: `${(pasoCita / 3) * 100}%` }}
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as const).map((num) => (
                  <button
                    key={num}
                    type="button"
                    disabled={num > pasoCita && !(resumenRecurrente && num === 2)}
                    onClick={() => {
                      if (num < pasoCita || (resumenRecurrente && num === 2)) {
                        setError(null);
                        setPasoCita(num);
                      }
                    }}
                    className={`py-2 px-2 text-[11px] font-heading uppercase tracking-wider rounded-[3px] border text-center truncate transition-colors ${
                      num === pasoCita
                        ? 'border-[var(--color-acento-secundario)] bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] font-semibold'
                        : num < pasoCita
                          ? 'border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro)] hover:bg-white cursor-pointer'
                          : 'border-[var(--color-texto-oscuro)]/10 bg-transparent text-[var(--color-texto-oscuro-suave)]/60 cursor-default'
                    }`}
                  >
                    {num}. {TITULOS_PASO_CITA[num]}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--color-texto-oscuro-suave)]">
                <span>
                  {borradorRetomado
                    ? 'Solicitud retomada. Tu avance se guarda automáticamente en este navegador.'
                    : 'Reserva rápida en 3 pasos. Bioseguridad, cédula, consentimiento y firma se completan en consulta.'}
                </span>
                {(borradorDisponible || borradorRetomado) && (
                  <button
                    type="button"
                    onClick={() => descartarBorradorCita(true)}
                    className="font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-acento-secundario)] underline underline-offset-4 whitespace-nowrap"
                  >
                    Descartar
                  </button>
                )}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Campo trampa invisible para detectar envíos automatizados */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="booking-website-hp">Website</label>
                <input
                  id="booking-website-hp"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>
              {pasoCita === 1 && (() => {
                const itemsConocidos: Array<{
                  clave: CampoPersonalConocido;
                  etiqueta: string;
                  valor: string;
                }> = [];
                if (camposConocidosRecurrente.nombre && nombre.trim()) {
                  itemsConocidos.push({
                    clave: 'nombre',
                    etiqueta: 'Nombre',
                    valor: nombre.trim(),
                  });
                }
                if (camposConocidosRecurrente.correo && correo.trim()) {
                  itemsConocidos.push({
                    clave: 'correo',
                    etiqueta: 'Correo',
                    valor: correo.trim(),
                  });
                }
                if (camposConocidosRecurrente.telefono && telefono.trim()) {
                  itemsConocidos.push({
                    clave: 'telefono',
                    etiqueta: 'Teléfono',
                    valor: telefono.trim(),
                  });
                }
                if (camposConocidosRecurrente.mayorDeEdad && mayorDeEdad) {
                  itemsConocidos.push({
                    clave: 'mayorDeEdad',
                    etiqueta: 'Mayor de 18',
                    valor: mayorDeEdad,
                  });
                }
                if (camposConocidosRecurrente.edad && edad.trim()) {
                  itemsConocidos.push({
                    clave: 'edad',
                    etiqueta: 'Edad',
                    valor: `${edad.trim()} años`,
                  });
                }
                const hayCamposConocidos = Boolean(
                  resumenRecurrente && itemsConocidos.length > 0,
                );
                const ocultarConocido = (clave: CampoPersonalConocido) =>
                  hayCamposConocidos &&
                  !editarDatosConocidos &&
                  itemsConocidos.some((item) => item.clave === clave);

                return (
                <div className="space-y-4">
                  <h2 className="font-heading text-base font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)] border-b border-[var(--color-texto-oscuro)]/15 pb-2">
                    Sección 1: Datos de contacto
                  </h2>

                  {hayCamposConocidos && (
                    <div className="p-4 dinky-paper-inset rounded-[4px] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-semibold text-[var(--color-texto-oscuro)]">
                          Datos conocidos prellenados desde tu ficha
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setEditarDatosConocidos((prev) => !prev)
                          }
                          className="text-xs font-medium text-[var(--color-acento-secundario)] hover:underline underline-offset-4 whitespace-nowrap"
                        >
                          {editarDatosConocidos
                            ? 'Ocultar datos conocidos'
                            : 'Editar datos'}
                        </button>
                      </div>
                      {!editarDatosConocidos && (
                        <>
                          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                            {itemsConocidos.map((item) => (
                              <div key={item.clave} className="min-w-0">
                                <dt className="text-[var(--color-texto-oscuro-suave)]">{item.etiqueta}</dt>
                                <dd className="font-medium text-[var(--color-texto-oscuro)] break-words">
                                  {item.valor}
                                </dd>
                              </div>
                            ))}
                          </dl>
                          <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                            {itemsConocidos.length < 5
                              ? 'Completa solo los campos faltantes abajo para continuar.'
                              : 'Todos tus datos de contacto están listos. Pulsa Siguiente.'}
                          </p>
                        </>
                      )}
                    </div>
                  )}

                  {!ocultarConocido('nombre') && (
                  <div>
                    <label className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5">
                      1. Nombre completo *
                    </label>
                    <input
                      type="text"
                      required
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  )}

                  {!ocultarConocido('correo') && (
                  <div>
                    <label className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5">
                      2. Correo electrónico *
                    </label>
                    <input
                      type="email"
                      required
                      value={correo}
                      onChange={(e) => setCorreo(e.target.value)}
                      className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  )}

                  {!ocultarConocido('telefono') && (
                  <div>
                    <label className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5">
                      3. Teléfono / WhatsApp *
                    </label>
                    <TelefonoInput
                      required
                      value={telefono}
                      onChange={setTelefono}
                      inputClassName="px-3 py-2.5 text-sm"
                    />
                  </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    {!ocultarConocido('mayorDeEdad') && (
                    <fieldset>
                      <legend className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-2">
                        4. ¿Eres mayor de 18 años? *
                      </legend>
                      <div className="flex flex-wrap gap-3">
                        {SI_NO_OPCIONES.map((op) => (
                          <label
                            key={op}
                            className={`px-4 py-2 border rounded-[4px] text-sm cursor-pointer transition-colors flex items-center gap-2 ${
                              mayorDeEdad === op
                                ? 'border-[var(--color-texto-oscuro)] bg-[var(--color-papel)] font-medium text-[var(--color-texto-oscuro)]'
                                : 'border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro-suave)] hover:border-[var(--color-texto-oscuro)]/50'
                            }`}
                          >
                            <input
                              type="radio"
                              name="mayorDeEdad"
                              value={op}
                              checked={mayorDeEdad === op}
                              onChange={(e) => setMayorDeEdad(e.target.value)}
                              className="accent-[var(--color-acento-secundario)]"
                            />
                            <span>{op}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    )}

                    {!ocultarConocido('edad') && (
                    <div>
                      <label className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5">
                        5. Edad *
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={130}
                        required
                        value={edad}
                        onChange={(e) => setEdad(e.target.value)}
                        className="dinky-input-paper w-full px-3.5 py-2.5 text-sm font-mono tabular-nums"
                      />
                    </div>
                    )}
                  </div>

                  {requiereTutor && (
                    <div
                      role="status"
                      className="p-3.5 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] text-xs text-[var(--color-advertencia)]"
                    >
                      Si eres menor de edad, los datos, foto de cédula y firma del representante legal se completarán presencialmente el día de la consulta.
                    </div>
                  )}
                </div>
                );
              })()}

              {pasoCita === 2 && (
                <div className="space-y-5">
                  <h2 className="font-heading text-base font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)] border-b border-[var(--color-texto-oscuro)]/15 pb-2">
                    Sección 2: Pre-cita
                  </h2>

                  {(resumenRecurrente || tieneDescubrimientoPreseleccionado) && (
                    <div className="p-3.5 dinky-paper-inset rounded-[4px] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[var(--color-texto-oscuro)]">
                        Contacto listo: <strong>{nombre}</strong> · {correo}
                        {telefono.trim() ? ` · ${formatearTelefono(telefono)}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPasoCita(1)}
                        className="text-[var(--color-acento-secundario)] font-medium hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        Editar contacto
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5">
                        Fecha tentativa de la sesión *
                      </label>
                      <input
                        type="date"
                        required
                        value={fechaTentativa}
                        onChange={(e) => setFechaTentativa(e.target.value)}
                        className="dinky-input-paper w-full px-3.5 py-2.5 text-sm font-mono tabular-nums"
                      />
                    </div>

                    <ZonaSelectField
                      value={piezasCita[0]?.Zona ?? zonaCuerpo}
                      onChange={(nuevoValor) => {
                        setZonaCuerpo(nuevoValor);
                        setPiezasCita((prev) =>
                          prev.length > 0
                            ? [{ ...prev[0], Zona: nuevoValor }, ...prev.slice(1)]
                            : [{ ...crearPiezaDraftVacia(), Zona: nuevoValor }],
                        );
                      }}
                      label="Zona del cuerpo *"
                      required
                      labelClassName="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5"
                      selectClassName="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                      inputClassName="dinky-input-paper w-full px-3.5 py-2.5 text-sm mt-2"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5">
                      Cuéntame tu idea en una frase *
                    </label>
                    <input
                      type="text"
                      required
                      value={ideaFrase}
                      onChange={(e) => setIdeaFrase(e.target.value)}
                      placeholder="Ej. Una polilla minimalista en línea fina en el antebrazo"
                      className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                    Estilo, color, nivel de detalle, referencias y observaciones los conversamos y registramos el día de tu consulta.
                  </p>
                </div>
              )}

              {pasoCita === 3 && (
                <div className="space-y-5">
                  <div className="border-b border-[var(--color-texto-oscuro)]/15 pb-2">
                    <h2 className="font-heading text-base font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                      Sección 3: Presupuesto
                    </h2>
                    <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-1">
                      ¿Cuánto tienes pensado invertir en tu sesión? *
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {RANGOS_PRESUPUESTO_OPCIONES.map((op) => {
                      const seleccionado = rangoPresupuesto === op;
                      return (
                        <DinkyMotionButton
                          key={op}
                          type="button"
                          onClick={() => {
                            setRangoPresupuesto(op);
                            setError(null);
                          }}
                          className={`p-4 text-left border rounded-[4px] transition-colors ${
                            seleccionado
                              ? 'border-[var(--color-acento-secundario)] bg-white text-[var(--color-texto-oscuro)] shadow-[0_8px_18px_rgba(158,42,43,0.16)]'
                              : 'border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro-suave)] hover:border-[var(--color-cobre)] hover:text-[var(--color-texto-oscuro)]'
                          }`}
                        >
                          <div className="font-semibold text-sm font-mono tabular-nums text-[var(--color-texto-oscuro)]">
                            {op}
                          </div>
                        </DinkyMotionButton>
                      );
                    })}
                  </div>

                  <div className="p-4 dinky-paper-inset rounded-[4px] space-y-2 text-xs">
                    <div className="font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                      Resumen rápido de tu solicitud
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <dt className="text-[var(--color-texto-oscuro-suave)]">Contacto</dt>
                        <dd className="font-medium text-[var(--color-texto-oscuro)]">
                          {nombre} · {formatearTelefono(telefono)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--color-texto-oscuro-suave)]">Fecha y zona</dt>
                        <dd className="font-medium text-[var(--color-texto-oscuro)]">
                          {fechaTentativa} · {piezasCita[0]?.Zona || zonaCuerpo}
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-[var(--color-texto-oscuro-suave)]">Idea</dt>
                        <dd className="font-medium text-[var(--color-texto-oscuro)]">{ideaFrase}</dd>
                      </div>
                    </dl>
                    <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] pt-1 border-t border-[var(--color-texto-oscuro)]/10">
                      Bioseguridad, consentimiento legal, foto de cédula y firma digital se completarán presencialmente el día de tu cita.
                    </p>
                  </div>
                </div>
              )}

              {error && (
                <div className="p-3.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[var(--color-texto-oscuro)]/15">
                {pasoCita > 1 ? (
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setError(null);
                      setPasoCita((prev) => (prev - 1) as PasoCitaNumero);
                    }}
                    className="px-4 py-2.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Atrás
                  </DinkyMotionButton>
                ) : tieneDescubrimientoPreseleccionado ? (
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setError(null);
                      setModo('descubrimiento_revelacion');
                    }}
                    className="px-4 py-2.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Volver a mi arquetipo
                  </DinkyMotionButton>
                ) : (
                  <div />
                )}

                {pasoCita < 3 ? (
                  <DinkyMotionButton
                    type="button"
                    onClick={handleSiguientePasoCita}
                    className="px-6 py-2.5 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    Siguiente
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </DinkyMotionButton>
                ) : (
                  <DinkyMotionButton
                    type="submit"
                    disabled={enviando}
                    className="px-6 py-3 bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] text-sm font-semibold rounded-[4px] hover:bg-[var(--color-acento-secundario-oscuro)] disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                  >
                    {enviando
                      ? 'Confirmando solicitud...'
                      : whatsappArtistaDestino
                        ? tieneDescubrimientoPreseleccionado && whatsappRitualEnviado
                          ? 'Confirmar y actualizar en WhatsApp'
                          : 'Confirmar y enviar por WhatsApp'
                        : 'Enviar solicitud'}
                  </DinkyMotionButton>
                )}
              </div>
            </form>

            <ConsentimientoTutorModal
              abierto={modalTutorAbierto}
              nombreMenor={nombre}
              datosIniciales={tutorConsentimiento}
              onCerrar={() => setModalTutorAbierto(false)}
              onConfirmar={(datos) => {
                setTutorConsentimiento(datos);
                setModalTutorAbierto(false);
                setError(null);
              }}
            />
          </motion.section>
  );
};
