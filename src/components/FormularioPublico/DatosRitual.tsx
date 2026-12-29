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

export const FormularioDatosRitualSection: React.FC<{
  vista: "datos" | "filtro";
  ctx: FormularioPublicoCtx;
}> = ({ vista, ctx }) => {
  const {
    screenMotionProps,
    apellidoRitual,
    calculandoArquetipo,
    cantidadTatuajes,
    correo,
    correoYaDadoInicio,
    errorDescubrimiento,
    estiloInteres,
    estiloInteresOtro,
    guardandoFiltro,
    handleContinuarDatosRitual,
    handleGuardarFiltroDemografico,
    modificaciones,
    nombre,
    nombrePilaRitual,
    renderPausaRevelacion,
    setApellidoRitual,
    setCantidadTatuajes,
    setCorreo,
    setErrorDescubrimiento,
    setEstiloInteres,
    setEstiloInteresOtro,
    setModificaciones,
    setModo,
    setNombrePilaRitual,
    setPasoVerbalizacion,
    setTamanoIdeal,
    setTelefono,
    setYaTatuado,
    tamanoIdeal,
    telefono,
    yaTatuado,
  } = ctx;
  if (vista === "datos") {
    return (
            <motion.section
              key="datos-ritual"
              {...screenMotionProps}
              className="dinky-paper-sheet p-3.5 sm:p-8 space-y-3.5 sm:space-y-6"
            >
              <BinderClip align="right" />
              <div className="space-y-2 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
                <div className="font-heading text-xs uppercase tracking-wider text-[var(--color-texto-oscuro-suave)] tabular-nums">
                  Paso previo a tus preguntas finales
                </div>
                <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                  Un paso más...
                </h1>
                <p className="text-sm text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                  Necesitamos tus datos básicos para guardar tu perfil y pasar a unas preguntas rápidas antes de tu resultado.
                </p>
              </div>

              {calculandoArquetipo ? (
                renderPausaRevelacion('Guardando tus datos para continuar...')
              ) : (
                <form onSubmit={handleContinuarDatosRitual} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="ritual-datos-nombre"
                        className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5"
                      >
                        Nombre *
                      </label>
                      <input
                        id="ritual-datos-nombre"
                        type="text"
                        required
                        value={nombrePilaRitual}
                        onChange={(e) => {
                          setNombrePilaRitual(e.target.value);
                          setErrorDescubrimiento(null);
                        }}
                        placeholder="Tu nombre"
                        className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="ritual-datos-apellido"
                        className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5"
                      >
                        Apellido *
                      </label>
                      <input
                        id="ritual-datos-apellido"
                        type="text"
                        required
                        value={apellidoRitual}
                        onChange={(e) => {
                          setApellidoRitual(e.target.value);
                          setErrorDescubrimiento(null);
                        }}
                        placeholder="Tu apellido"
                        className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] -mt-3">
                    Se guarda y exporta unificado como <strong>Nombre completo</strong> junto a tu correo y teléfono (y tu cédula si agendas).
                  </p>

                  <div>
                    <label
                      htmlFor="ritual-datos-whatsapp"
                      className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5"
                    >
                      Teléfono *
                    </label>
                    <TelefonoInput
                      id="ritual-datos-whatsapp"
                      required
                      value={telefono}
                      onChange={(val) => {
                        setTelefono(val);
                        setErrorDescubrimiento(null);
                      }}
                      inputClassName="px-3 py-2.5 text-sm"
                    />
                  </div>

                  {correoYaDadoInicio &&
                  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim().toLowerCase()) ? (
                    <div className="p-3.5 dinky-paper-inset rounded-[4px] text-xs text-[var(--color-texto-oscuro-suave)]">
                      Usaremos el correo que indicaste al inicio:{' '}
                      <strong className="text-[var(--color-texto-oscuro)] font-medium">
                        {correo.trim().toLowerCase()}
                      </strong>
                    </div>
                  ) : (
                    <div>
                      <label
                        htmlFor="ritual-datos-correo"
                        className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5"
                      >
                        Correo electrónico *
                      </label>
                      <input
                        id="ritual-datos-correo"
                        type="email"
                        required
                        value={correo}
                        onChange={(e) => {
                          setCorreo(e.target.value);
                          setErrorDescubrimiento(null);
                        }}
                        placeholder="tu@correo.com"
                        className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  )}

                  {errorDescubrimiento && (
                    <div className="p-3.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
                      {errorDescubrimiento}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-[var(--color-texto-oscuro)]/15">
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        setErrorDescubrimiento(null);
                        setPasoVerbalizacion(3);
                        setModo('descubrimiento_verbalizacion');
                      }}
                      className="px-4 py-2.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      Atrás
                    </DinkyMotionButton>
                    <DinkyMotionButton
                      type="submit"
                      disabled={
                        !nombrePilaRitual.trim() ||
                        !apellidoRitual.trim() ||
                        !telefono.trim() ||
                        !correo.trim()
                      }
                      className="px-6 py-2.5 bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-acento-secundario-oscuro)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Continuar
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </DinkyMotionButton>
                  </div>
                </form>
              )}
            </motion.section>
    );
  }
  return (
          <motion.section
            key="filtro-demografico"
            {...screenMotionProps}
            className="dinky-paper-sheet p-3.5 sm:p-8 space-y-3.5 sm:space-y-6"
          >
            <BinderClip align="right" />
            <div className="space-y-2 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
                <span className="text-[var(--color-acento-secundario)]">
                  Opcional · Último paso antes de tu resultado
                </span>
                <span className="font-normal text-[11px] text-[var(--color-texto-oscuro-suave)]/85">
                  Avance guardado automáticamente
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)] leading-tight">
                Cuéntanos un poco sobre tu próximo tatuaje
              </h1>
              <p className="text-sm text-[var(--color-texto-oscuro-suave)]">
                Solo unas preguntas rápidas antes de revelar tu arquetipo. Puedes saltarlas si prefieres.
              </p>
            </div>

            <div className="space-y-6">
              <fieldset className="space-y-2.5">
                <legend className="text-sm font-medium text-[var(--color-texto-oscuro)]">
                  1. ¿Ya te has tatuado?
                </legend>
                <div className="grid grid-cols-2 gap-3">
                  {YA_TATUADO_OPCIONES.map((op) => {
                    const activo = yaTatuado === op;
                    return (
                      <button
                        key={op}
                        type="button"
                        onClick={() => {
                          setYaTatuado(op);
                          if (op === 'No') setCantidadTatuajes('');
                        }}
                        className={`p-3.5 text-sm border rounded-[4px] transition-colors font-medium ${
                          activo
                            ? 'border-[var(--color-acento-secundario)] bg-white text-[var(--color-texto-oscuro)] shadow-[0_8px_16px_rgba(158,42,43,0.16)]'
                            : 'border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro-suave)] hover:border-[var(--color-cobre)] hover:text-[var(--color-texto-oscuro)]'
                        }`}
                      >
                        {op}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {yaTatuado === 'Sí' && (
                <fieldset className="space-y-2.5">
                  <legend className="text-sm font-medium text-[var(--color-texto-oscuro)]">
                    2. ¿Cuántos aproximadamente?
                  </legend>
                  <div className="grid grid-cols-3 gap-2.5">
                    {CANTIDAD_TATUAJES_OPCIONES.map((op) => {
                      const activo = cantidadTatuajes === op;
                      return (
                        <button
                          key={op}
                          type="button"
                          onClick={() => setCantidadTatuajes(op)}
                          className={`p-3 text-sm border rounded-[4px] transition-colors font-medium ${
                            activo
                              ? 'border-[var(--color-acento-secundario)] bg-white text-[var(--color-texto-oscuro)] shadow-[0_8px_16px_rgba(158,42,43,0.16)]'
                              : 'border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro-suave)] hover:border-[var(--color-cobre)] hover:text-[var(--color-texto-oscuro)]'
                          }`}
                        >
                          {op}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              <fieldset className="space-y-2.5">
                <legend className="text-sm font-medium text-[var(--color-texto-oscuro)]">
                  {yaTatuado === 'Sí' ? '3.' : '2.'} ¿Tienes alguna modificación corporal?
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {MODIFICACIONES_OPCIONES.map((op) => {
                    const activo = modificaciones === op;
                    return (
                      <button
                        key={op}
                        type="button"
                        onClick={() => setModificaciones(op)}
                        className={`p-3 text-sm border rounded-[4px] transition-colors font-medium ${
                          activo
                            ? 'border-[var(--color-acento-secundario)] bg-white text-[var(--color-texto-oscuro)] shadow-[0_8px_16px_rgba(158,42,43,0.16)]'
                            : 'border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro-suave)] hover:border-[var(--color-cobre)] hover:text-[var(--color-texto-oscuro)]'
                        }`}
                      >
                        {op}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="space-y-3">
                <legend className="text-sm font-medium text-[var(--color-texto-oscuro)]">
                  {yaTatuado === 'Sí' ? '4.' : '3.'} ¿Qué estilo te interesa más para tu próximo tatuaje?
                </legend>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {ESTILO_INTERES_OPCIONES.map((op) => {
                    const activo = estiloInteres === op;
                    return (
                      <button
                        key={op}
                        type="button"
                        onClick={() => {
                          setEstiloInteres(op);
                          if (op !== 'Otro') setEstiloInteresOtro('');
                        }}
                        className={`p-3 text-sm border rounded-[4px] transition-colors font-medium ${
                          activo
                            ? 'border-[var(--color-acento-secundario)] bg-white text-[var(--color-texto-oscuro)] shadow-[0_8px_16px_rgba(158,42,43,0.16)]'
                            : 'border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro-suave)] hover:border-[var(--color-cobre)] hover:text-[var(--color-texto-oscuro)]'
                        }`}
                      >
                        {op}
                      </button>
                    );
                  })}
                </div>
                {estiloInteres === 'Otro' && (
                  <div className="pt-1">
                    <label
                      htmlFor="filtro-estilo-otro"
                      className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1.5"
                    >
                      ¿Qué otro estilo tienes en mente? (opcional)
                    </label>
                    <input
                      id="filtro-estilo-otro"
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.cliente.Estilo_interes_otro}
                      value={estiloInteresOtro}
                      onChange={(e) => setEstiloInteresOtro(e.target.value)}
                      placeholder="Ej. Ignorant, cyber-sigilismo, japonés, tribal moderno..."
                      className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>
                )}
              </fieldset>

              <fieldset className="space-y-2.5">
                <legend className="text-sm font-medium text-[var(--color-texto-oscuro)]">
                  {yaTatuado === 'Sí' ? '5.' : '4.'} ¿Cuál sería tu tamaño ideal?
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {TAMANO_IDEAL_OPCIONES.map((op) => {
                    const activo = tamanoIdeal === op;
                    return (
                      <button
                        key={op}
                        type="button"
                        onClick={() => setTamanoIdeal(op)}
                        className={`p-3 text-sm border rounded-[4px] transition-colors font-medium text-left ${
                          activo
                            ? 'border-[var(--color-acento-secundario)] bg-white text-[var(--color-texto-oscuro)] shadow-[0_8px_16px_rgba(158,42,43,0.16)]'
                            : 'border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro-suave)] hover:border-[var(--color-cobre)] hover:text-[var(--color-texto-oscuro)]'
                        }`}
                      >
                        {op}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>

            {errorDescubrimiento && (
              <div className="p-3.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
                {errorDescubrimiento}
              </div>
            )}

            <div className="pt-5 border-t border-[var(--color-texto-oscuro)]/15 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
              <DinkyMotionButton
                type="button"
                disabled={guardandoFiltro}
                onClick={() => void handleGuardarFiltroDemografico(true)}
                className="px-5 py-2.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] hover:bg-white text-xs sm:text-sm font-medium text-[var(--color-texto-oscuro)] rounded-[4px] transition-colors whitespace-nowrap disabled:opacity-50"
              >
                Saltar y ver mi arquetipo
              </DinkyMotionButton>

              <DinkyMotionButton
                type="button"
                disabled={guardandoFiltro}
                onClick={() => void handleGuardarFiltroDemografico(false)}
                className="px-6 py-2.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-sm font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50"
              >
                {guardandoFiltro ? 'Guardando...' : 'Ver mi arquetipo'}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </DinkyMotionButton>
            </div>
          </motion.section>
  );
};
