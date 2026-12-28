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

export const FormularioPortadaSection: React.FC<{ ctx: FormularioPublicoCtx }> = ({ ctx }) => {
  const {
    screenMotionProps,
    alergiasEditRecurrente,
    aplicarBorradorCita,
    avisoDatosRecurrente,
    borradorDisponible,
    cargandoPortadaRecurrente,
    cedula,
    cedulaValidacion,
    correo,
    correoPortada,
    descartarBorradorCita,
    editandoDatosRecurrente,
    errorPortadaRecurrente,
    falloPermisoPortada,
    guardandoDatosRecurrente,
    handleBuscarCorreoPortada,
    handleGuardarDatosRecurrente,
    handleValidarIdentidadPortada,
    idEnvioActual,
    invitacionCodigo,
    invitacionEstado,
    invitacionPerfil,
    limpiarDescubrimiento,
    mensajeDespedida,
    nombreEditRecurrente,
    pasoPortadaRecurrente,
    prellenarFormularioDesdeResumen,
    reiniciarFlujoRecurrentePortada,
    resumenRecurrente,
    setAlergiasEditRecurrente,
    setAvisoDatosRecurrente,
    setBorradorRetomado,
    setCamposConocidosRecurrente,
    setCedulaValidacion,
    setCorreo,
    setCorreoPortada,
    setEditandoDatosRecurrente,
    setEditarDatosConocidos,
    setError,
    setErrorDescubrimiento,
    setErrorPortadaRecurrente,
    setMensajeDespedida,
    setMiCitaPrefill,
    setModo,
    setNombreEditRecurrente,
    setPasoCita,
    setPiezasCita,
    setResumenRecurrente,
    setTelefonoEditRecurrente,
    setTelefonoValidacion,
    telefono,
    telefonoEditRecurrente,
    telefonoValidacion,
  } = ctx;
  return (
            <motion.section
              key="portada"
              {...screenMotionProps}
              className="space-y-5 sm:space-y-6"
            >
              {/* // ESPACIO PARA ANUNCIO ADSENSE - publisher ID: ca-pub-XXX, slot ID: XXX */}
              {/* // PENDIENTE: integrar código real de AdSense cuando esté aprobado */}
              <AdSensePlaceholder
                variante="oscuro"
                ubicacion="Espacio reservado para anuncio · Portada"
              />
              {mensajeDespedida && (
                <div
                  role="status"
                  className="dinky-paper-sheet p-5 flex items-start justify-between gap-4"
                >
                  <p className="text-sm text-[var(--color-texto-oscuro)] leading-relaxed">
                    {mensajeDespedida}
                  </p>
                  <button
                    type="button"
                    onClick={() => setMensajeDespedida(null)}
                    className="text-xs font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] whitespace-nowrap shrink-0"
                  >
                    Cerrar
                  </button>
                </div>
              )}

              {invitacionCodigo && invitacionEstado === 'activa' && invitacionPerfil && (
                <div
                  role="status"
                  className="dinky-paper-sheet px-5 py-3.5 border-l-4 border-l-[var(--color-exito)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-texto-oscuro)]"
                >
                  <span>
                    Invitación personal de{' '}
                    <strong>{invitacionPerfil.Nombre_publico}</strong>
                    {invitacionPerfil.Nombre_estudio
                      ? ` · ${invitacionPerfil.Nombre_estudio}`
                      : ''}
                    . Puedes descubrir tu arquetipo y agendar sin crear cuenta.
                  </span>
                </div>
              )}

              {invitacionCodigo && invitacionEstado === 'inactiva' && (
                <div
                  role="status"
                  className="dinky-paper-sheet px-5 py-3.5 border-l-4 border-l-[var(--color-acento-secundario)] text-xs text-[var(--color-texto-oscuro-suave)]"
                >
                  Este enlace de invitación está pausado por el momento, pero puedes descubrir tu arquetipo y enviar tu solicitud general al estudio.
                </div>
              )}

              {borradorDisponible && (
                <div
                  role="status"
                  className="dinky-paper-sheet p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-l-4 border-l-[var(--color-acento-secundario)]"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[var(--color-texto-oscuro)]">
                        Tienes una sesión activa
                      </p>
                      {(borradorDisponible.idEnvio || idEnvioActual) && (
                        <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-[4px] bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/15 text-[var(--color-acento-secundario)]">
                          Ref. {borradorDisponible.idEnvio || idEnvioActual}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                      {describirProgresoBorrador(borradorDisponible)} Todo se sigue actualizando sobre esta misma sesión.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => descartarBorradorCita(false)}
                      className="px-3.5 py-2 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                    >
                      Empezar nueva
                    </button>
                    <DinkyMotionButton
                      type="button"
                      onClick={() => aplicarBorradorCita(borradorDisponible)}
                      className="px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      Continuar donde quedaste
                    </DinkyMotionButton>
                  </div>
                </div>
              )}

              <div className="dinky-paper-sheet overflow-hidden p-6 sm:p-10 space-y-6">
                <BinderClip align="right" />

                <div className="overflow-hidden rounded-[6px] border border-[var(--color-tinta-acento-claro)]/40 shadow-[0_12px_28px_rgba(24,24,24,0.18)]">
                  <img
                    src={dinkyMesaInicio}
                    alt={`Mazo de cartas ${BRAND_CONFIG.nombreCorto} sobre mesa de madera junto a bocetos de tatuaje de distintos estilos`}
                    referrerPolicy="no-referrer"
                    className="w-full aspect-[16/9] object-cover block dinky-ken-burns"
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <DinkyLogo className="h-14 w-14 sm:h-16 sm:w-16 shrink-0" />
                    <div>
                      <div className="font-display text-lg sm:text-xl font-bold uppercase tracking-[0.16em] text-[var(--color-texto-oscuro)] leading-none">
                        {BRAND_CONFIG.nombreCorto}
                      </div>
                      <div className="font-script text-2xl sm:text-[26px] text-[var(--color-acento-secundario)] leading-none mt-0.5">
                        {BRAND_CONFIG.subtitulo}
                      </div>
                    </div>
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)] leading-tight">
                    {PORTADA_NARRATIVA.titulo}
                  </h1>
                  <p className="text-sm sm:text-base text-[var(--color-texto-oscuro-suave)] leading-relaxed max-w-xl">
                    {PORTADA_NARRATIVA.subtitulo}
                  </p>
                </div>

                <div className="pt-2 space-y-4">
                  <div className="space-y-2">
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        setMensajeDespedida(null);
                        setErrorDescubrimiento(null);
                        setModo('descubrimiento_carta0');
                      }}
                      className="w-full py-5 px-6 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] rounded-[4px] shadow-[0_8px_18px_rgba(158,42,43,0.32)] transition-colors flex items-center justify-between gap-4 text-left"
                    >
                      <div className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wider">
                        {PORTADA_NARRATIVA.boton}
                      </div>
                      <ArrowRight className="w-6 h-6 shrink-0" aria-hidden="true" />
                    </DinkyMotionButton>
                    <p className="text-xs sm:text-sm text-[var(--color-texto-oscuro-suave)]">
                      {PORTADA_NARRATIVA.bajoBoton}
                    </p>
                  </div>

                  <div className="pt-4 flex flex-col gap-4 border-t border-[var(--color-texto-oscuro)]/15">
                    <div className="p-4 sm:p-5 dinky-paper-inset rounded-[4px] space-y-3">
                      <div className="space-y-1">
                        <div className="font-heading text-xs uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                          Agendar con tu correo
                        </div>
                        <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                          {PORTADA_NARRATIVA.enlaceSecundario} Si ya viniste antes, validamos tu identidad antes de mostrar tu historial.
                        </p>
                      </div>

                      {pasoPortadaRecurrente === 'correo' && (
                        <form
                          onSubmit={handleBuscarCorreoPortada}
                          className="flex flex-col sm:flex-row gap-2.5"
                        >
                          <label htmlFor="portada-correo-input" className="sr-only">
                            Correo electrónico
                          </label>
                          <input
                            id="portada-correo-input"
                            type="email"
                            required
                            value={correoPortada}
                            onChange={(e) => {
                              setCorreoPortada(e.target.value);
                              setErrorPortadaRecurrente(null);
                            }}
                            placeholder="Ingresa tu correo electrónico"
                            className="dinky-input-paper flex-1 px-3.5 py-2.5 text-sm"
                          />
                          <DinkyMotionButton
                            type="submit"
                            disabled={cargandoPortadaRecurrente}
                            className="px-4 py-2.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs sm:text-sm font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-60"
                          >
                            <Calendar className="w-4 h-4 text-[var(--color-acento)]" aria-hidden="true" />
                            {cargandoPortadaRecurrente
                              ? 'Verificando...'
                              : 'Continuar'}
                          </DinkyMotionButton>
                        </form>
                      )}

                      {pasoPortadaRecurrente === 'validar' && (
                        <form
                          onSubmit={handleValidarIdentidadPortada}
                          className="space-y-3"
                        >
                          <div
                            role="status"
                            className="p-3 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] text-xs sm:text-sm font-medium text-[var(--color-advertencia)]"
                          >
                            Ya tenemos tu correo registrado. Para ver tu resumen, ingresa tu cédula y tu teléfono.
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label
                                htmlFor="portada-validacion-cedula"
                                className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
                              >
                                Número de cédula *
                              </label>
                              <input
                                id="portada-validacion-cedula"
                                type="text"
                                required
                                value={cedulaValidacion}
                                onChange={(e) =>
                                  setCedulaValidacion(e.target.value)
                                }
                                placeholder="Tu cédula registrada"
                                className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="portada-validacion-telefono"
                                className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
                              >
                                Teléfono / WhatsApp *
                              </label>
                              <input
                                id="portada-validacion-telefono"
                                type="text"
                                required
                                value={telefonoValidacion}
                                onChange={(e) =>
                                  setTelefonoValidacion(e.target.value)
                                }
                                placeholder="Tu teléfono registrado"
                                className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                              />
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <div className="flex flex-wrap items-center gap-3">
                              <button
                                type="button"
                                onClick={reiniciarFlujoRecurrentePortada}
                                className="text-xs font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] underline underline-offset-4"
                              >
                                Usar otro correo
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const correoLimpio = correoPortada.trim().toLowerCase();
                                  limpiarDescubrimiento();
                                  setResumenRecurrente(null);
                                  setCamposConocidosRecurrente({});
                                  setEditarDatosConocidos(false);
                                  setBorradorRetomado(false);
                                  setErrorPortadaRecurrente(null);
                                  setError(null);
                                  setCorreo(correoLimpio);
                                  setPiezasCita([crearPiezaDraftVacia()]);
                                  setPasoCita(1);
                                  setModo('cita');
                                }}
                                className="text-xs font-semibold text-[var(--color-acento-secundario)] hover:text-[var(--color-acento-secundario-oscuro)] underline underline-offset-4"
                              >
                                Agendar nueva cita sin resumen
                              </button>
                            </div>
                            <DinkyMotionButton
                              type="submit"
                              disabled={cargandoPortadaRecurrente}
                              className="px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] transition-colors disabled:opacity-60 whitespace-nowrap"
                            >
                              {cargandoPortadaRecurrente
                                ? 'Validando...'
                                : 'Ver mi resumen'}
                            </DinkyMotionButton>
                          </div>
                        </form>
                      )}

                      {pasoPortadaRecurrente === 'resumen' && resumenRecurrente && (
                        <div className="space-y-4">
                          <div className="border-b border-[var(--color-texto-oscuro)]/15 pb-2.5 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                                Identidad verificada
                              </div>
                              <div className="text-base font-bold text-[var(--color-texto-oscuro)]">
                                {resumenRecurrente.nombre}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={reiniciarFlujoRecurrentePortada}
                              className="text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] underline underline-offset-4"
                            >
                              Cerrar resumen
                            </button>
                          </div>

                          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                              <dt className="text-[var(--color-texto-oscuro-suave)]">
                                Arquetipo de la última sesión
                              </dt>
                              <dd className="font-semibold text-[var(--color-acento-secundario)] mt-0.5">
                                {resumenRecurrente.ultimoArquetipo}
                                {resumenRecurrente.fechaUltimaSesion
                                  ? ` · ${resumenRecurrente.fechaUltimaSesion}`
                                  : ''}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[var(--color-texto-oscuro-suave)]">
                                Correo registrado
                              </dt>
                              <dd className="font-medium text-[var(--color-texto-oscuro)] mt-0.5 break-all">
                                {resumenRecurrente.correo}
                              </dd>
                            </div>
                          </dl>

                          <div className="space-y-1.5">
                            <div className="text-xs font-medium text-[var(--color-texto-oscuro-suave)]">
                              Citas pendientes ({resumenRecurrente.citasPendientes.length})
                            </div>
                            {resumenRecurrente.citasPendientes.length === 0 ? (
                              <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                                No tienes citas pendientes por ahora.
                              </p>
                            ) : (
                              <ul className="space-y-1.5">
                                {resumenRecurrente.citasPendientes.map((c) => (
                                  <li
                                    key={c.ID_sesion}
                                    className="px-3 py-2 bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/15 rounded-[4px] text-xs flex flex-wrap items-center justify-between gap-2"
                                  >
                                    <span className="font-mono text-[var(--color-texto-oscuro)]">
                                      {c.Fecha_sesión || 'Por definir'} · {c.Zona}
                                    </span>
                                    <span className="font-semibold text-[var(--color-acento-secundario)]">
                                      {c.Estado}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          {avisoDatosRecurrente && (
                            <div
                              role="status"
                              className="p-2.5 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] text-xs text-[var(--color-exito)]"
                            >
                              {avisoDatosRecurrente}
                            </div>
                          )}

                          {editandoDatosRecurrente ? (
                            <form
                              onSubmit={handleGuardarDatosRecurrente}
                              className="p-3.5 bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/20 rounded-[4px] space-y-3"
                            >
                              <div className="text-xs font-semibold text-[var(--color-texto-oscuro)]">
                                Actualizar mis datos
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <div>
                                  <label className="block text-[11px] text-[var(--color-texto-oscuro-suave)] mb-1">
                                    Nombre completo
                                  </label>
                                  <input
                                    type="text"
                                    required
                                    value={nombreEditRecurrente}
                                    onChange={(e) =>
                                      setNombreEditRecurrente(e.target.value)
                                    }
                                    className="dinky-input-paper w-full px-2.5 py-1.5 text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[var(--color-texto-oscuro-suave)] mb-1">
                                    Teléfono / WhatsApp
                                  </label>
                                  <input
                                    type="text"
                                    required
                                    value={telefonoEditRecurrente}
                                    onChange={(e) =>
                                      setTelefonoEditRecurrente(e.target.value)
                                    }
                                    className="dinky-input-paper w-full px-2.5 py-1.5 text-xs font-mono"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[var(--color-texto-oscuro-suave)] mb-1">
                                    Alergias
                                  </label>
                                  <input
                                    type="text"
                                    value={alergiasEditRecurrente}
                                    onChange={(e) =>
                                      setAlergiasEditRecurrente(e.target.value)
                                    }
                                    placeholder="Ninguna"
                                    className="dinky-input-paper w-full px-2.5 py-1.5 text-xs"
                                  />
                                </div>
                              </div>
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditandoDatosRecurrente(false)
                                  }
                                  className="px-3 py-1.5 text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]"
                                >
                                  Cancelar
                                </button>
                                <DinkyMotionButton
                                  type="submit"
                                  disabled={guardandoDatosRecurrente}
                                  className="px-3.5 py-1.5 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] disabled:opacity-60"
                                >
                                  {guardandoDatosRecurrente
                                    ? 'Guardando...'
                                    : 'Guardar datos'}
                                </DinkyMotionButton>
                              </div>
                            </form>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2.5 pt-1">
                              <DinkyMotionButton
                                type="button"
                                onClick={() => {
                                  limpiarDescubrimiento();
                                  prellenarFormularioDesdeResumen(
                                    resumenRecurrente,
                                  );
                                  setBorradorRetomado(false);
                                  setPiezasCita([crearPiezaDraftVacia()]);
                                  const cliR = resumenRecurrente.clienteCompleto;
                                  const tieneContactoMinimo = Boolean(
                                    (nombreEditRecurrente.trim() || resumenRecurrente.nombre || cliR?.Nombre) &&
                                    (resumenRecurrente.correo || cliR?.Correo) &&
                                    (telefonoEditRecurrente.trim() || telefonoValidacion.trim() || cliR?.Teléfono) &&
                                    cliR?.Edad !== null &&
                                    cliR?.Edad !== undefined,
                                  );
                                  setPasoCita(tieneContactoMinimo ? 2 : 1);
                                  setModo('cita');
                                }}
                                className="px-4 py-2 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5"
                              >
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                Confirmar que mis datos son correctos
                              </DinkyMotionButton>
                              <DinkyMotionButton
                                type="button"
                                onClick={() => {
                                  setAvisoDatosRecurrente(null);
                                  setEditandoDatosRecurrente(true);
                                }}
                                className="px-4 py-2 border border-[var(--color-texto-oscuro)]/30 bg-[var(--color-papel-claro)] hover:bg-white text-[var(--color-texto-oscuro)] text-xs font-semibold rounded-[4px] transition-colors"
                              >
                                Actualizar mis datos
                              </DinkyMotionButton>
                            </div>
                          )}
                        </div>
                      )}

                      {errorPortadaRecurrente && (
                        <div className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)] space-y-2">
                          <p>{errorPortadaRecurrente}</p>
                          {falloPermisoPortada && (
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--color-error-borde)]">
                              <span className="text-[11px] text-[var(--color-acento-secundario-oscuro)]">
                                Por privacidad, el historial completo solo se consulta en sesión del estudio.
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  limpiarDescubrimiento();
                                  setCorreo(correoPortada.trim().toLowerCase());
                                  setPiezasCita([crearPiezaDraftVacia()]);
                                  setPasoCita(1);
                                  setModo('cita');
                                }}
                                className="px-3 py-1.5 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-[11px] font-semibold rounded-[4px] whitespace-nowrap"
                              >
                                Continuar a agendar con este correo
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <DinkyMotionButton
                        type="button"
                        onClick={() => {
                          setMensajeDespedida(null);
                          limpiarDescubrimiento();
                          setPiezasCita([crearPiezaDraftVacia()]);
                          setPasoCita(1);
                          setModo('cita');
                        }}
                        className="px-4 py-2 border border-[var(--color-texto-oscuro)]/30 bg-[var(--color-papel-claro)] text-xs font-semibold text-[var(--color-texto-oscuro)] hover:bg-white rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Calendar className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                        Agendar directamente
                      </DinkyMotionButton>
                      <DinkyMotionButton
                        type="button"
                        onClick={() => {
                          setMensajeDespedida(null);
                          setMiCitaPrefill({ sesionId: '', codigo: '' });
                          setModo('mi_cita');
                        }}
                        className="px-4 py-2 border border-[var(--color-texto-oscuro)]/30 bg-[var(--color-papel-claro)] text-xs font-semibold text-[var(--color-texto-oscuro)] hover:bg-white rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <CalendarSearch className="w-3.5 h-3.5" aria-hidden="true" />
                        Mi cita
                      </DinkyMotionButton>
                      <DinkyMotionButton
                        type="button"
                        onClick={() => {
                          setMensajeDespedida(null);
                          setModo('consulta_servicios');
                        }}
                        className="px-4 py-2 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] text-xs font-semibold text-[var(--color-texto-oscuro)] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                      >
                        Consulta de servicios
                      </DinkyMotionButton>
                    </div>
                  </div>
                </div>
              </div>

            </motion.section>
  );
};
