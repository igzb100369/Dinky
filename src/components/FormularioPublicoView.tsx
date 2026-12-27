import React, { useEffect, useRef, useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';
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
} from '../engine/archetypeEngine';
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
} from '../services/dinkyDb';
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
} from '../types/dinky';
import dinkyMesaInicio from '../assets/images/dinky_mesa_inicio_1797789205828.jpg';
import {
  ArquetipoIlustracion,
  CartaRitualOpcion,
  CartaRitualVisual,
} from '../utils/cartasVisuales';
import { analizarPresupuestoCliente } from '../utils/presupuestoAnalisis';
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
} from '../utils/narrativaRitual';
import {
  calcularCalidadResultadoRitual,
  calcularSintesisPublica,
  esRespuestaIndefinida,
} from '../utils/verbalizacion';
import {
  evaluarSesionDiagnosticaQ2,
  MENSAJE_SESION_DIAGNOSTICA_Q2,
} from '../utils/diagnosticoSesionRegla';
import {
  desbloquearAudioInteraccion,
  habilitarAudioRitual,
  reproducirEfecto,
  reproducirNotificacionSonora,
} from '../utils/audioRitual';
import {
  construirUrlInvitacion,
  esUrlEnModoInvitado,
  leerCodigoInvitacionUrl,
} from '../utils/invitacionUrl';
import { AdSensePlaceholder } from './AdSensePlaceholder';
import { CartaCeroOverlay } from './CartaCeroOverlay';
import { CitaQrCard } from './CitaQrCard';
import { ClientTopBar } from './ClientTopBar';
import {
  ConsentimientoTutorModal,
  DatosTutorMenor,
} from './ConsentimientoTutorModal';
import { ConsultaServiciosView } from './ConsultaServiciosView';
import {
  normalizarNombreCompleto,
  separarNombreCompleto,
  unirNombreCompleto,
} from '../utils/nombreCliente';
import {
  formatearTelefono,
  MENSAJE_ERROR_TELEFONO,
  normalizarTelefono,
} from '../utils/telefono';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';
import { TelefonoInput } from './TelefonoInput';
import { MiCitaView } from './MiCitaView';
import { EscenaRitualId, RitualEscenaLayer } from './RitualEscenaLayer';
import { TamanoSelectField } from './TamanoSelectField';
import { ZonaSelectField } from './ZonaSelectField';
import {
  construirEnlaceMailtoExport,
  construirPaqueteInvitacion,
  descargarArchivoExportInvitacion,
  formatearMensajeExportInvitacion,
  generarIdEnvioInvitacion,
  type PaqueteInvitacionDinky,
} from '../utils/invitacionExport';

import { TatuadorBannerCard } from './TatuadorBannerCard';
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
} from '../utils/cedulaImagen';
import { DinkyLogo } from './DinkyLogo';

function esErrorPermisoCliente(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const raw = err.message.toLowerCase();
  if (
    raw.includes('permission-denied') ||
    raw.includes('missing or insufficient permissions')
  ) {
    return true;
  }
  if (err.message.startsWith('{')) {
    try {
      const parsed = JSON.parse(err.message) as { error?: string };
      const inner = (parsed.error ?? '').toLowerCase();
      return (
        inner.includes('permission-denied') ||
        inner.includes('missing or insufficient permissions')
      );
    } catch {
      return false;
    }
  }
  return false;
}

function formatearMensajeErrorPublico(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  if (!err.message.startsWith('{')) return err.message;
  try {
    const parsed = JSON.parse(err.message) as { error?: string };
    const raw = (parsed.error ?? '').toLowerCase();
    if (raw.includes('permission-denied') || raw.includes('missing or insufficient permissions')) {
      return 'No pudimos guardar tus datos por un permiso del estudio. Verifica que el enlace sea válido o intenta de nuevo en unos segundos.';
    }
    if (raw.includes('resource-exhausted') || raw.includes('quota')) {
      return 'El sistema recibió demasiadas solicitudes por un momento. Espera un minuto e inténtalo de nuevo.';
    }
    if (raw.includes('unavailable') || raw.includes('deadline-exceeded') || raw.includes('offline')) {
      return 'Sin conexión temporal con el servidor. Revisa tu internet e inténtalo de nuevo.';
    }
  } catch {
    // Usar mensaje genérico si el JSON no es legible
  }
  return fallback;
}

type ModoPublico =
  | 'portada'
  | 'mi_cita'
  | 'consulta_servicios'
  | 'descubrimiento_carta0'
  | 'descubrimiento_datos'
  | 'descubrimiento_bloques'
  | 'descubrimiento_verbalizacion'
  | 'descubrimiento_filtro'
  | 'descubrimiento_revelacion'
  | 'cita';

interface PiezaDraftPublica {
  id: string;
  Zona: string;
  Tamaño: string;
  Bloque_I: string;
  Bloque_II: string;
  Bloque_III: string;
  Bloque_IV: string;
  editarBloques: boolean;
}

const TITULOS_PASO_CITA: Record<1 | 2 | 3, string> = {
  1: 'Datos de contacto',
  2: 'Pre-cita',
  3: 'Presupuesto',
};

function crearPiezaDraftVacia(prefill?: {
  Bloque_I?: string;
  Bloque_II?: string;
  Bloque_III?: string;
  Bloque_IV?: string;
}): PiezaDraftPublica {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    Zona: '',
    Tamaño: '',
    Bloque_I: prefill?.Bloque_I ?? '',
    Bloque_II: prefill?.Bloque_II ?? '',
    Bloque_III: prefill?.Bloque_III ?? '',
    Bloque_IV: prefill?.Bloque_IV ?? '',
    editarBloques: false,
  };
}

const MENSAJE_DESPEDIDA_ARQUETIPO =
  'Gracias por descubrir tu arquetipo. Si algún día quieres agendar tu cita, aquí estaremos.';

type NumeroBloqueRitual = 1 | 2 | 3 | 4;

function normalizarNumeroBloque(paso: number): NumeroBloqueRitual {
  if (paso <= 1) return 1;
  if (paso === 2) return 2;
  if (paso === 3) return 3;
  return 4;
}

function obtenerOpcionesBaseBloque(
  paso: NumeroBloqueRitual,
): readonly string[] {
  if (paso === 1) return BLOQUE_I_OPCIONES;
  if (paso === 2) return BLOQUE_II_OPCIONES;
  if (paso === 3) return BLOQUE_III_OPCIONES;
  return BLOQUE_IV_OPCIONES;
}

function barajarOpcionesBloque(opciones: readonly string[]): string[] {
  const copia = [...opciones];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copia[i];
    copia[i] = copia[j];
    copia[j] = tmp;
  }
  return copia;
}

function crearOrdenInicialBloques(): Record<NumeroBloqueRitual, string[]> {
  return {
    1: barajarOpcionesBloque(BLOQUE_I_OPCIONES),
    2: barajarOpcionesBloque(BLOQUE_II_OPCIONES),
    3: barajarOpcionesBloque(BLOQUE_III_OPCIONES),
    4: barajarOpcionesBloque(BLOQUE_IV_OPCIONES),
  };
}

interface FormularioPublicoViewProps {
  onIrAAccesoTatuador: () => void;
  invitacionCodigoInicial?: string;
  esModoInvitado?: boolean;
}

function leerParametrosMiCitaUrl(): {
  abrirMiCita: boolean;
  sesionId: string;
  codigo: string;
} {
  if (typeof window === 'undefined') {
    return { abrirMiCita: false, sesionId: '', codigo: '' };
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const vista = (params.get('vista') ?? '').trim().toLowerCase();
    const sesionId = (params.get('sesion') ?? '').trim().toUpperCase();
    const codigo = (params.get('codigo') ?? '').trim().toUpperCase();
    const abrirMiCita =
      vista === 'mi_cita' || Boolean(sesionId && codigo);
    return { abrirMiCita, sesionId, codigo };
  } catch {
    return { abrirMiCita: false, sesionId: '', codigo: '' };
  }
}

function limpiarParametrosUrl() {
  if (typeof window === 'undefined' || !window.location.search) return;
  try {
    const actuales = new URLSearchParams(window.location.search);
    const conservados = new URLSearchParams();
    for (const clave of ['invitacion', 'inv', 'modo']) {
      const val = actuales.get(clave);
      if (val) conservados.set(clave, val);
    }
    const search = conservados.toString();
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`,
    );
  } catch {
    // Ignorar si history.replaceState no está disponible
  }
}

const RITUAL_COMPLETADO_STORAGE_KEY = 'dinky_ritual_completado_v1';

function leerRitualCompletadoLocal(): boolean {
  try {
    return window.localStorage.getItem(RITUAL_COMPLETADO_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function marcarRitualCompletadoLocal(): void {
  try {
    window.localStorage.setItem(RITUAL_COMPLETADO_STORAGE_KEY, '1');
  } catch {
    // Ignorar si localStorage no está disponible
  }
}

const BORRADOR_CITA_STORAGE_KEY_PREFIX = 'dinky_borrador_flujo_v2_';
const BORRADOR_CITA_LEGACY_KEY = 'dinky_borrador_cita_v1';
const ENVIO_ACTIVO_STORAGE_KEY_PREFIX = 'dinky_envio_activo_v1_';
const BORRADOR_CITA_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function obtenerClaveBorrador(invitacionCodigo?: string): string {
  const sufijo = (invitacionCodigo ?? '').trim().toLowerCase() || 'general';
  return `${BORRADOR_CITA_STORAGE_KEY_PREFIX}${sufijo}`;
}

function obtenerClaveEnvioActivo(invitacionCodigo?: string): string {
  const sufijo = (invitacionCodigo ?? '').trim().toLowerCase() || 'general';
  return `${ENVIO_ACTIVO_STORAGE_KEY_PREFIX}${sufijo}`;
}

function leerIdEnvioActivoLocal(invitacionCodigo?: string): string {
  try {
    const raw = (
      window.localStorage.getItem(obtenerClaveEnvioActivo(invitacionCodigo)) || ''
    )
      .trim()
      .toUpperCase();
    return /^SOL-[A-Z0-9]{8,20}$/.test(raw) ? raw : '';
  } catch {
    return '';
  }
}

function guardarIdEnvioActivoLocal(
  idEnvio: string,
  invitacionCodigo?: string,
): void {
  try {
    const limpio = idEnvio.trim().toUpperCase();
    if (!/^SOL-[A-Z0-9]{8,20}$/.test(limpio)) return;
    window.localStorage.setItem(obtenerClaveEnvioActivo(invitacionCodigo), limpio);
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function limpiarIdEnvioActivoLocal(invitacionCodigo?: string): void {
  try {
    window.localStorage.removeItem(obtenerClaveEnvioActivo(invitacionCodigo));
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function obtenerOCrearIdEnvioActivo(invitacionCodigo?: string): string {
  const existente = leerIdEnvioActivoLocal(invitacionCodigo);
  if (existente) return existente;
  const nuevo = generarIdEnvioInvitacion();
  guardarIdEnvioActivoLocal(nuevo, invitacionCodigo);
  return nuevo;
}

type PasoCitaNumero = 1 | 2 | 3;
type CampoPersonalConocido =
  | 'nombre'
  | 'correo'
  | 'mayorDeEdad'
  | 'edad'
  | 'telefono'
  | 'cedula'
  | 'genero'
  | 'canalCaptacion'
  | 'alergias';

interface BorradorCitaLocal {
  modoGuardado: ModoPublico;
  pasoBloque: number;
  pasoVerbalizacion: 0 | 1 | 2 | 3;
  bloqueI: string;
  bloqueII: string;
  bloqueIII: string;
  matizIII: string;
  bloqueIV: string;
  intento1: string;
  intento2: string;
  categoriaVerbalizacion: string;
  origenesBloques: {
    I: OrigenRespuestaRitual | '';
    II: OrigenRespuestaRitual | '';
    III: OrigenRespuestaRitual | '';
    IV: OrigenRespuestaRitual | '';
  };
  nombrePilaRitual: string;
  apellidoRitual: string;
  yaTatuado: string;
  cantidadTatuajes: string;
  modificaciones: string;
  estiloInteres: string;
  estiloInteresOtro: string;
  tamanoIdeal: string;
  resultadoDescubrimiento: DiagnosticoCalculado | null;
  calidadResultadoRitual: MarcaCalidadRitual | '';
  ritualGuardado: {
    clienteId: string;
    sesionId: string;
    codigoCita: string;
  } | null;
  pasoCita: PasoCitaNumero;
  nombre: string;
  correo: string;
  mayorDeEdad: string;
  telefono: string;
  cedula: string;
  edad: string;
  genero: string;
  canalCaptacion: string;
  canalCaptacionOtro: string;
  alergias: string;
  anticoagulantes: string;
  condicionPiel: string;
  enfermedadSanguinea: string;
  medicamentos: string;
  medicamentosDetalle: string;
  embarazoLactancia: string;
  diabetes: string;
  epilepsia: string;
  fechaTentativa: string;
  zonaCuerpo: string;
  piezasCita: PiezaDraftPublica[];
  ideaFrase: string;
  estiloDeseado: string;
  colorDeseado: string;
  nivelDetalleDeseado: string;
  imagenReferenciaUrl: string;
  rangoPresupuesto: string;
  observacionesCliente: string;
  idEnvio?: string;
  whatsappRitualEnviado?: boolean;
  guardadoEn: string;
}

const MODOS_RETOMABLES: ModoPublico[] = [
  'descubrimiento_bloques',
  'descubrimiento_verbalizacion',
  'descubrimiento_datos',
  'descubrimiento_filtro',
  'descubrimiento_revelacion',
  'cita',
];

function leerBorradorCitaLocal(invitacionCodigo?: string): BorradorCitaLocal | null {
  try {
    const key = obtenerClaveBorrador(invitacionCodigo);
    const raw =
      window.localStorage.getItem(key) ||
      (!invitacionCodigo ? window.localStorage.getItem(BORRADOR_CITA_LEGACY_KEY) : null);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BorradorCitaLocal> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const guardadoMs =
      typeof parsed.guardadoEn === 'string' ? Date.parse(parsed.guardadoEn) : NaN;
    if (!Number.isNaN(guardadoMs) && Date.now() - guardadoMs > BORRADOR_CITA_TTL_MS) {
      window.localStorage.removeItem(key);
      return null;
    }
    const pasoNum = Number(parsed.pasoCita);
    const pasoCita: PasoCitaNumero =
      pasoNum >= 1 && pasoNum <= 3
        ? (pasoNum as PasoCitaNumero)
        : pasoNum === 4
          ? 2
          : pasoNum >= 5
            ? 3
            : 1;
    const str = (val: unknown) => (typeof val === 'string' ? val : '');
    const piezasRaw = Array.isArray(parsed.piezasCita) ? parsed.piezasCita : [];
    const piezasCita: PiezaDraftPublica[] =
      piezasRaw.length > 0
        ? piezasRaw.map((p, idx) => ({
            id: str(p?.id) || `draft-${idx}-${Date.now()}`,
            Zona: str(p?.Zona),
            Tamaño: str(p?.Tamaño),
            Bloque_I: str(p?.Bloque_I),
            Bloque_II: str(p?.Bloque_II),
            Bloque_III: str(p?.Bloque_III),
            Bloque_IV: str(p?.Bloque_IV),
            editarBloques: Boolean(p?.editarBloques),
          }))
        : [crearPiezaDraftVacia()];

    const modoCandidato = str(parsed.modoGuardado) as ModoPublico;
    const modoGuardado: ModoPublico = MODOS_RETOMABLES.includes(modoCandidato)
      ? modoCandidato
      : 'cita';
    const pasoBloqueNum = Number(parsed.pasoBloque);
    const pasoBloque =
      pasoBloqueNum >= 1 && pasoBloqueNum <= 4 ? Math.round(pasoBloqueNum) : 1;
    const pasoVerbNum = Number(parsed.pasoVerbalizacion);
    const pasoVerbalizacion: 0 | 1 | 2 | 3 =
      pasoVerbNum >= 0 && pasoVerbNum <= 3
        ? (Math.round(pasoVerbNum) as 0 | 1 | 2 | 3)
        : 0;
    const origenesRaw = parsed.origenesBloques;
    const origenesBloques = {
      I: str(origenesRaw?.I) as OrigenRespuestaRitual | '',
      II: str(origenesRaw?.II) as OrigenRespuestaRitual | '',
      III: str(origenesRaw?.III) as OrigenRespuestaRitual | '',
      IV: str(origenesRaw?.IV) as OrigenRespuestaRitual | '',
    };
    const resultadoRaw = parsed.resultadoDescubrimiento;
    const resultadoDescubrimiento: DiagnosticoCalculado | null =
      resultadoRaw &&
      typeof resultadoRaw === 'object' &&
      typeof resultadoRaw.Arquetipo === 'string' &&
      resultadoRaw.Arquetipo.trim()
        ? resultadoRaw
        : null;
    const ritualGuardadoRaw = parsed.ritualGuardado;
    const ritualGuardado =
      ritualGuardadoRaw &&
      typeof ritualGuardadoRaw === 'object' &&
      typeof ritualGuardadoRaw.clienteId === 'string' &&
      typeof ritualGuardadoRaw.sesionId === 'string' &&
      typeof ritualGuardadoRaw.codigoCita === 'string'
        ? ritualGuardadoRaw
        : null;

    return {
      modoGuardado,
      pasoBloque,
      pasoVerbalizacion,
      bloqueI: str(parsed.bloqueI),
      bloqueII: str(parsed.bloqueII),
      bloqueIII: str(parsed.bloqueIII),
      matizIII: str(parsed.matizIII),
      bloqueIV: str(parsed.bloqueIV),
      intento1: str(parsed.intento1),
      intento2: str(parsed.intento2),
      categoriaVerbalizacion: str(parsed.categoriaVerbalizacion),
      origenesBloques,
      nombrePilaRitual: str(parsed.nombrePilaRitual),
      apellidoRitual: str(parsed.apellidoRitual),
      yaTatuado: str(parsed.yaTatuado),
      cantidadTatuajes: str(parsed.cantidadTatuajes),
      modificaciones: str(parsed.modificaciones),
      estiloInteres: str(parsed.estiloInteres),
      estiloInteresOtro: str(parsed.estiloInteresOtro),
      tamanoIdeal: str(parsed.tamanoIdeal),
      resultadoDescubrimiento,
      calidadResultadoRitual: str(parsed.calidadResultadoRitual) as
        | MarcaCalidadRitual
        | '',
      ritualGuardado,
      pasoCita,
      nombre: str(parsed.nombre),
      correo: str(parsed.correo),
      mayorDeEdad: str(parsed.mayorDeEdad),
      telefono: str(parsed.telefono),
      cedula: str(parsed.cedula),
      edad: str(parsed.edad),
      genero: str(parsed.genero),
      canalCaptacion: str(parsed.canalCaptacion),
      canalCaptacionOtro: str(parsed.canalCaptacionOtro),
      alergias: str(parsed.alergias),
      anticoagulantes: str(parsed.anticoagulantes),
      condicionPiel: str(parsed.condicionPiel),
      enfermedadSanguinea: str(parsed.enfermedadSanguinea),
      medicamentos: str(parsed.medicamentos),
      medicamentosDetalle: str(parsed.medicamentosDetalle),
      embarazoLactancia: str(parsed.embarazoLactancia),
      diabetes: str(parsed.diabetes),
      epilepsia: str(parsed.epilepsia),
      fechaTentativa: str(parsed.fechaTentativa),
      zonaCuerpo: str(parsed.zonaCuerpo),
      piezasCita,
      ideaFrase: str(parsed.ideaFrase),
      estiloDeseado: str(parsed.estiloDeseado),
      colorDeseado: str(parsed.colorDeseado),
      nivelDetalleDeseado: str(parsed.nivelDetalleDeseado),
      imagenReferenciaUrl: str(parsed.imagenReferenciaUrl),
      rangoPresupuesto: str(parsed.rangoPresupuesto),
      observacionesCliente: str(parsed.observacionesCliente),
      idEnvio: /^SOL-[A-Z0-9]{8,20}$/.test(str(parsed.idEnvio).toUpperCase())
        ? str(parsed.idEnvio).toUpperCase()
        : undefined,
      whatsappRitualEnviado: Boolean(parsed.whatsappRitualEnviado),
      guardadoEn: str(parsed.guardadoEn) || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function guardarBorradorCitaLocal(
  borrador: BorradorCitaLocal,
  invitacionCodigo?: string,
): void {
  try {
    window.localStorage.setItem(
      obtenerClaveBorrador(invitacionCodigo),
      JSON.stringify(borrador),
    );
  } catch {
    // Ignorar si localStorage no está disponible o sin cuota
  }
}

function limpiarBorradorCitaLocal(invitacionCodigo?: string): void {
  try {
    window.localStorage.removeItem(obtenerClaveBorrador(invitacionCodigo));
    if (!invitacionCodigo) {
      window.localStorage.removeItem(BORRADOR_CITA_LEGACY_KEY);
    }
  } catch {
    // Ignorar si localStorage no está disponible
  }
}

function esArquetipoAnteriorValido(valor?: string | null): boolean {
  const limpio = (valor ?? '').trim();
  return Boolean(limpio && limpio !== 'No definido' && limpio !== 'Por definir');
}

function describirProgresoBorrador(borrador: BorradorCitaLocal): string {
  switch (borrador.modoGuardado) {
    case 'descubrimiento_bloques':
      return `Guardado en tu ritual (Bloque ${borrador.pasoBloque} de 4).`;
    case 'descubrimiento_verbalizacion':
      return 'Guardado en la descripción de tu idea.';
    case 'descubrimiento_datos':
      return 'Guardado en tus datos antes de revelar tu arquetipo.';
    case 'descubrimiento_filtro':
      return 'Guardado en las preguntas adicionales de tu perfil.';
    case 'descubrimiento_revelacion':
      return borrador.resultadoDescubrimiento?.Arquetipo
        ? `Tu arquetipo (${borrador.resultadoDescubrimiento.Arquetipo}) quedó guardado en este navegador.`
        : 'Resultado del ritual guardado en este navegador.';
    default:
      return `Guardada en la Sección ${borrador.pasoCita} de 3 en este navegador.`;
  }
}

export const FormularioPublicoView: React.FC<FormularioPublicoViewProps> = ({
  onIrAAccesoTatuador,
  invitacionCodigoInicial = '',
  esModoInvitado = false,
}) => {
  const reducedMotion = useReducedMotion();
  const invitacionCodigo = (
    invitacionCodigoInicial || leerCodigoInvitacionUrl()
  ).trim();
  const enModoInvitado = Boolean(
    esModoInvitado || esUrlEnModoInvitado() || invitacionCodigo,
  );
  const [invitacionPerfil, setInvitacionPerfil] =
    useState<PerfilInvitacion | null>(null);
  const [invitacionEstado, setInvitacionEstado] = useState<
    'ninguna' | 'cargando' | 'activa' | 'inactiva'
  >(() => (invitacionCodigo ? 'cargando' : 'ninguna'));
  const [perfilEstudioPublico, setPerfilEstudioPublico] =
    useState<PerfilEstudio | null>(null);
  const invitacionActivaCodigo =
    invitacionEstado === 'activa' && invitacionPerfil
      ? invitacionPerfil.Codigo
      : '';
  const invitacionActivaArtistaId =
    invitacionEstado === 'activa' && invitacionPerfil
      ? invitacionPerfil.Artista_ID
      : '';

  useEffect(() => {
    let cancelado = false;
    void obtenerPerfilEstudio()
      .then((perfil) => {
        if (!cancelado) setPerfilEstudioPublico(perfil);
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, []);

  // Destino estricto del tatuador que comparte el enlace (o estudio si es enlace general)
  const esInvitacionArtistaIndividual = Boolean(invitacionPerfil?.Artista_ID);
  const whatsappArtistaDestino = (
    invitacionPerfil?.WhatsApp_publico?.trim() ||
    (!esInvitacionArtistaIndividual
      ? perfilEstudioPublico?.whatsapp?.trim() ||
        perfilEstudioPublico?.telefono?.trim() ||
        ''
      : '')
  ).trim();
  const correoArtistaDestino = (
    invitacionPerfil?.Correo_publico?.trim() ||
    (!esInvitacionArtistaIndividual
      ? perfilEstudioPublico?.correo?.trim() || ''
      : '')
  ).trim();
  const nombreArtistaDestino = (
    invitacionPerfil?.Nombre_publico?.trim() ||
    perfilEstudioPublico?.nombreTatuador?.trim() ||
    BRAND_CONFIG.nombreEstudio
  ).trim();
  const instagramArtistaDestino = (
    invitacionPerfil?.Instagram?.trim() ||
    (!esInvitacionArtistaIndividual ? perfilEstudioPublico?.instagram?.trim() || '' : '')
  ).trim();
  const ubicacionArtistaDestino = (
    invitacionPerfil?.Ubicacion_publica?.trim() ||
    perfilEstudioPublico?.direccion?.trim() ||
    ''
  ).trim();
  const portafolioArtistaDestino = (invitacionPerfil?.Portafolio_url?.trim() || '').trim();
  const horariosArtistaDestino =
    invitacionPerfil?.Hora_inicio && invitacionPerfil?.Hora_fin
      ? `${invitacionPerfil.Hora_inicio}–${invitacionPerfil.Hora_fin}`
      : perfilEstudioPublico?.horarios?.trim() || '';
  const modalidadesArtistaDestino = invitacionPerfil?.Modalidades_servicio ?? [];
  const condicionesArtistaDestino = (invitacionPerfil?.Condiciones_publicas?.trim() || '').trim();
  const construirUrlConsultaCita = (sesionId?: string, codigo?: string): string => {
    if (typeof window === 'undefined' || !sesionId || !codigo) return '';
    const base = `${window.location.origin}${window.location.pathname}`;
    const q = new URLSearchParams({ vista: 'mi_cita', sesion: sesionId, codigo });
    return `${base}?${q.toString()}`;
  };
  const construirUrlAgendaActual = (): string => {
    if (typeof window === 'undefined') return '';
    return invitacionActivaCodigo
      ? construirUrlInvitacion(invitacionActivaCodigo)
      : `${window.location.origin}${window.location.pathname}`;
  };

  useEffect(() => {
    if (!invitacionCodigo) {
      setInvitacionPerfil(null);
      setInvitacionEstado('ninguna');
      return;
    }
    let cancelado = false;
    setInvitacionEstado('cargando');
    void obtenerPerfilInvitacionPublico(invitacionCodigo).then((perfil) => {
      if (cancelado) return;
      if (perfil && perfil.Activo) {
        setInvitacionPerfil(perfil);
        setInvitacionEstado('activa');
      } else {
        setInvitacionPerfil(perfil);
        setInvitacionEstado('inactiva');
      }
    });
    return () => {
      cancelado = true;
    };
  }, [invitacionCodigo]);

  const [modo, setModo] = useState<ModoPublico>(() =>
    leerParametrosMiCitaUrl().abrirMiCita ? 'mi_cita' : 'portada',
  );
  const [pasoBloque, setPasoBloque] = useState<number>(1);
  const [bloqueRevelado, setBloqueRevelado] = useState(false);
  const [ordenCartasBloques, setOrdenCartasBloques] = useState<
    Record<NumeroBloqueRitual, string[]>
  >(() => crearOrdenInicialBloques());
  const [pasoVerbalizacion, setPasoVerbalizacion] = useState<0 | 1 | 2 | 3>(0);
  const [ayudaPantalla1Abierta, setAyudaPantalla1Abierta] = useState(false);
  const [ayudaPantalla2Abierta, setAyudaPantalla2Abierta] = useState(false);
  const [sugerenciaConectorId, setSugerenciaConectorId] = useState<string | null>(
    null,
  );
  const [continuacionConector, setContinuacionConector] = useState('');
  const [ideaSorpresa1, setIdeaSorpresa1] = useState<string | null>(null);
  const [ideaSorpresa2, setIdeaSorpresa2] = useState<string | null>(null);
  const [sacudirSorpresa1, setSacudirSorpresa1] = useState(false);
  const [sacudirSorpresa2, setSacudirSorpresa2] = useState(false);
  const inputIntento1Ref = useRef<HTMLInputElement | null>(null);
  const inputIntento2Ref = useRef<HTMLInputElement | null>(null);
  const inputConector1Ref = useRef<HTMLInputElement | null>(null);
  const yaReveloEnSesionRef = useRef(false);
  const [esPrimeraRevelacionActual, setEsPrimeraRevelacionActual] = useState(true);
  const [esRitualRepetido, setEsRitualRepetido] = useState(false);
  const [bloqueI, setBloqueI] = useState('');
  const [bloqueII, setBloqueII] = useState('');
  const [bloqueIII, setBloqueIII] = useState('');
  const [matizIII, setMatizIII] = useState('');
  const [bloqueIV, setBloqueIV] = useState('');
  const [intento1, setIntento1] = useState('');
  const [intento2, setIntento2] = useState('');
  const [categoriaVerbalizacion, setCategoriaVerbalizacion] = useState('');
  const [origenesBloques, setOrigenesBloques] = useState<{
    I: OrigenRespuestaRitual | '';
    II: OrigenRespuestaRitual | '';
    III: OrigenRespuestaRitual | '';
    IV: OrigenRespuestaRitual | '';
  }>({ I: '', II: '', III: '', IV: '' });
  const [origenIntento1, setOrigenIntento1] = useState<OrigenRespuestaRitual | ''>('');
  const [origenIntento2, setOrigenIntento2] = useState<OrigenRespuestaRitual | ''>('');
  const [origenCategoria, setOrigenCategoria] = useState<OrigenRespuestaRitual | ''>('');
  const [ideaAceptada1, setIdeaAceptada1] = useState('');
  const [ideaAceptada2, setIdeaAceptada2] = useState('');
  const inicioPasoBloqueRef = useRef<number>(Date.now());
  const exploroBloqueRef = useRef<Record<number, boolean>>({});
  const [rangoPresupuesto, setRangoPresupuesto] = useState('');
  const [calculandoArquetipo, setCalculandoArquetipo] = useState(false);
  const [resultadoDescubrimiento, setResultadoDescubrimiento] =
    useState<DiagnosticoCalculado | null>(null);
  const [calidadResultadoRitual, setCalidadResultadoRitual] =
    useState<MarcaCalidadRitual | ''>('');
  const [mensajeDespedida, setMensajeDespedida] = useState<string | null>(null);
  const [errorDescubrimiento, setErrorDescubrimiento] = useState<string | null>(null);
  const errorDescubrimientoPrevRef = useRef<string | null>(null);
  const ultimoPencilAudioRef = useRef<number>(0);
  const [modalSalirRitualAbierto, setModalSalirRitualAbierto] = useState(false);

  const reproducirLapizSuave = () => {
    const ahora = Date.now();
    if (ahora - ultimoPencilAudioRef.current < 1600) return;
    ultimoPencilAudioRef.current = ahora;
    reproducirEfecto('pencil');
  };

  useEffect(() => {
    const previo = errorDescubrimientoPrevRef.current;
    errorDescubrimientoPrevRef.current = errorDescubrimiento;
    if (errorDescubrimiento && errorDescubrimiento !== previo) {
      reproducirEfecto('error');
    }
  }, [errorDescubrimiento]);

  const [mostrarFormCorreoArquetipo, setMostrarFormCorreoArquetipo] =
    useState(false);
  const [correoArquetipoInput, setCorreoArquetipoInput] = useState('');
  const [nombreArquetipoInput, setNombreArquetipoInput] = useState('');
  const [consentimientoArquetipo, setConsentimientoArquetipo] = useState(true);
  const [enviandoCorreoArquetipo, setEnviandoCorreoArquetipo] = useState(false);
  const [errorCorreoArquetipo, setErrorCorreoArquetipo] = useState<string | null>(
    null,
  );
  const [correoArquetipoEnviado, setCorreoArquetipoEnviado] = useState<
    string | null
  >(null);

  const [nombre, setNombre] = useState('');
  const [nombrePilaRitual, setNombrePilaRitual] = useState('');
  const [apellidoRitual, setApellidoRitual] = useState('');
  const [correoYaDadoInicio, setCorreoYaDadoInicio] = useState(false);
  const [ritualGuardado, setRitualGuardado] = useState<{
    clienteId: string;
    sesionId: string;
    codigoCita: string;
  } | null>(null);
  const [yaTatuado, setYaTatuado] = useState('');
  const [cantidadTatuajes, setCantidadTatuajes] = useState('');
  const [modificaciones, setModificaciones] = useState('');
  const [estiloInteres, setEstiloInteres] = useState('');
  const [estiloInteresOtro, setEstiloInteresOtro] = useState('');
  const [tamanoIdeal, setTamanoIdeal] = useState('');
  const [cartaMazoActiva, setCartaMazoActiva] = useState<1 | 2 | 3 | 4>(2);
  const [guardandoFiltro, setGuardandoFiltro] = useState(false);
  const [correo, setCorreo] = useState('');
  const [mayorDeEdad, setMayorDeEdad] = useState('');
  const [tutorConsentimiento, setTutorConsentimiento] =
    useState<DatosTutorMenor | null>(null);
  const [modalTutorAbierto, setModalTutorAbierto] = useState(false);
  const [telefono, setTelefono] = useState('');
  const [cedula, setCedula] = useState('');
  const [edad, setEdad] = useState('');
  const [genero, setGenero] = useState('');
  const [canalCaptacion, setCanalCaptacion] = useState('');
  const [canalCaptacionOtro, setCanalCaptacionOtro] = useState('');
  const [alergias, setAlergias] = useState('');
  const [anticoagulantes, setAnticoagulantes] = useState('');
  const [condicionPiel, setCondicionPiel] = useState('');
  const [enfermedadSanguinea, setEnfermedadSanguinea] = useState('');
  const [medicamentos, setMedicamentos] = useState('');
  const [medicamentosDetalle, setMedicamentosDetalle] = useState('');
  const [embarazoLactancia, setEmbarazoLactancia] = useState('');
  const [diabetes, setDiabetes] = useState('');
  const [epilepsia, setEpilepsia] = useState('');
  const [consentimiento, setConsentimiento] = useState(false);
  const [fechaTentativa, setFechaTentativa] = useState('');
  const [zonaCuerpo, setZonaCuerpo] = useState('');
  const [piezasCita, setPiezasCita] = useState<PiezaDraftPublica[]>(() => [
    crearPiezaDraftVacia(),
  ]);
  const [pasoCita, setPasoCita] = useState<PasoCitaNumero>(1);

  // Preguntas 15-19 y observaciones
  const [ideaFrase, setIdeaFrase] = useState('');
  const [estiloDeseado, setEstiloDeseado] = useState('');
  const [colorDeseado, setColorDeseado] = useState('');
  const [nivelDetalleDeseado, setNivelDetalleDeseado] = useState('');
  const [imagenReferenciaUrl, setImagenReferenciaUrl] = useState('');
  const [observacionesCliente, setObservacionesCliente] = useState('');

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmacion, setConfirmacion] = useState<{
    nombre: string;
    clienteExistente: boolean;
    codigoCita: string;
    sesionId: string;
    guardadoDirecto?: boolean;
    paqueteExport?: PaqueteInvitacionDinky;
  } | null>(null);
  const [modoExportRitual, setModoExportRitual] = useState(false);
  const [idEnvioActual, setIdEnvioActual] = useState(() =>
    leerIdEnvioActivoLocal(invitacionCodigo),
  );
  const hitosSincronizadosRef = useRef<Set<string>>(new Set());
  const [whatsappRitualEnviado, setWhatsappRitualEnviado] = useState(false);
  const [whatsappCitaEnviado, setWhatsappCitaEnviado] = useState(false);
  const [resumenCopiado, setResumenCopiado] = useState(false);
  const [codigoSoloCopiado, setCodigoSoloCopiado] = useState(false);
  const [codigoCopiado, setCodigoCopiado] = useState(false);
  const [sesionIdCopiado, setSesionIdCopiado] = useState(false);
  const [generandoImagen, setGenerandoImagen] = useState<
    'hoja1' | 'hoja2' | 'ambas' | 'estado_wa' | null
  >(null);
  const [avisoImagen, setAvisoImagen] = useState<string | null>(null);
  const [formatoCedulaImagen, setFormatoCedulaImagen] =
    useState<FormatoCedulaImagen>('historia');
  const [vistaPreviaPapiro, setVistaPreviaPapiro] = useState<{
    url: string;
    formato: FormatoCedulaImagen;
    tipo: 'hoja1' | 'hoja2';
  } | null>(null);
  const [generandoVistaPrevia, setGenerandoVistaPrevia] = useState(false);

  useEffect(() => {
    return () => {
      if (vistaPreviaPapiro?.url) {
        URL.revokeObjectURL(vistaPreviaPapiro.url);
      }
    };
  }, [vistaPreviaPapiro]);

  const construirDatosImagenActual = (
    paquete: PaqueteInvitacionDinky,
    formatoUso: FormatoCedulaImagen,
    codigoCita?: string,
  ) => ({
    paquete,
    nombreArtista: nombreArtistaDestino,
    nombreEstudio:
      invitacionPerfil?.Nombre_estudio ||
      perfilEstudioPublico?.nombreTatuador ||
      BRAND_CONFIG.nombreEstudio,
    instagram: instagramArtistaDestino,
    whatsapp: whatsappArtistaDestino,
    telefono:
      (!esInvitacionArtistaIndividual
        ? perfilEstudioPublico?.telefono
        : '') || '',
    correo: correoArtistaDestino,
    ubicacion: ubicacionArtistaDestino,
    portafolioUrl: portafolioArtistaDestino,
    horarios: horariosArtistaDestino,
    codigoCita: codigoCita || undefined,
    formato: formatoUso,
    condicionesPersonalizadas: condicionesArtistaDestino,
    modalidadesServicio: modalidadesArtistaDestino,
  });

  const handleVerVistaPreviaPapiro = async (
    paquete: PaqueteInvitacionDinky,
    tipo: 'hoja1' | 'hoja2',
    codigoCita?: string,
    formatoOverride?: FormatoCedulaImagen,
  ) => {
    const formatoUso = formatoOverride || formatoCedulaImagen;
    setGenerandoVistaPrevia(true);
    setAvisoImagen(null);
    desbloquearAudioInteraccion();
    reproducirEfecto('papyrus-write', { forzar: true });
    try {
      await document.fonts?.ready?.catch(() => {});
      const datos = construirDatosImagenActual(paquete, formatoUso, codigoCita);
      const blob =
        tipo === 'hoja1'
          ? await generarImagenHoja1Arquetipo(datos)
          : await generarImagenHoja2Registro(datos);
      const url = URL.createObjectURL(blob);
      setVistaPreviaPapiro({ url, formato: formatoUso, tipo });
    } catch {
      setAvisoImagen('No se pudo generar la vista previa en este dispositivo.');
    } finally {
      setGenerandoVistaPrevia(false);
    }
  };

  const handleCompartirEstadoWhatsApp = async (
    paquete: PaqueteInvitacionDinky,
    codigoCita?: string,
  ) => {
    setGenerandoImagen('estado_wa');
    setAvisoImagen(null);
    desbloquearAudioInteraccion();
    reproducirEfecto('papyrus-write', { forzar: true });
    try {
      await document.fonts?.ready?.catch(() => {});
      const datos = construirDatosImagenActual(paquete, 'historia', codigoCita);
      const slug = (paquete.idEnvio || paquete.cliente.nombre || 'dinky')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .slice(0, 32);
      const blobWa = await generarImagenEstadoWhatsApp(datos);
      setVistaPreviaPapiro({
        url: URL.createObjectURL(blobWa),
        formato: 'historia',
        tipo: 'hoja1',
      });
      const arqNombre = paquete.diagnostico?.arquetipo || BRAND_CONFIG.nombreCorto;
      const resultado = await descargarOCompartirImagen(
        blobWa,
        `${BRAND_CONFIG.prefijoArchivo}-EstadoWA-${slug}.jpg`,
        `Mi arquetipo ${BRAND_CONFIG.nombreCorto} · ${arqNombre}`,
        `Mi arquetipo revelado en ${BRAND_CONFIG.nombreCorto}: ${arqNombre}`,
      );
      setAvisoImagen(
        resultado === 'compartido'
          ? 'Imagen 1080×1920 nítida enviada al menú para publicar en tu Estado de WhatsApp.'
          : 'Imagen 1080×1920 optimizada guardada. Súbela directo a tu Estado de WhatsApp para conservar toda su nitidez.',
      );
    } catch {
      setAvisoImagen('No se pudo preparar la imagen para WhatsApp en este dispositivo.');
    } finally {
      setGenerandoImagen(null);
    }
  };

  const handleDescargarHojaCedula = async (
    paquete: PaqueteInvitacionDinky,
    tipo: 'hoja1' | 'hoja2' | 'ambas',
    codigoCita?: string,
    formatoOverride?: FormatoCedulaImagen,
  ) => {
    const formatoUso = formatoOverride || formatoCedulaImagen;
    const sufijo = FORMATOS_CEDULA_IMAGEN[formatoUso].sufijoArchivo;
    setGenerandoImagen(tipo);
    setAvisoImagen(null);
    desbloquearAudioInteraccion();
    reproducirEfecto(tipo === 'hoja2' ? 'wax-seal' : 'papyrus-write', { forzar: true });
    try {
      await document.fonts?.ready?.catch(() => {});
      const datos = construirDatosImagenActual(paquete, formatoUso, codigoCita);
      const slug = (paquete.idEnvio || paquete.cliente.nombre || 'dinky')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .slice(0, 32);
      if (tipo === 'hoja1' || tipo === 'ambas') {
        const b1 = await generarImagenHoja1Arquetipo(datos);
        setVistaPreviaPapiro({
          url: URL.createObjectURL(b1),
          formato: formatoUso,
          tipo: 'hoja1',
        });
        await descargarOCompartirImagen(
          b1,
          `${BRAND_CONFIG.prefijoArchivo}-Arquetipo-${slug}-${sufijo}.png`,
          `Cédula de Arquetipo · ${BRAND_CONFIG.nombreCorto}`,
        );
      }
      if (tipo === 'hoja2' || tipo === 'ambas') {
        const b2 = await generarImagenHoja2Registro(datos);
        if (tipo === 'hoja2') {
          setVistaPreviaPapiro({
            url: URL.createObjectURL(b2),
            formato: formatoUso,
            tipo: 'hoja2',
          });
        }
        await descargarOCompartirImagen(
          b2,
          `${BRAND_CONFIG.prefijoArchivo}-Registro-${slug}-${sufijo}.png`,
          `Registro Histórico · ${BRAND_CONFIG.nombreCorto}`,
        );
      }
      setAvisoImagen(
        tipo === 'ambas'
          ? 'Tu cédula completa y comprobante están listos en imagen. Puedes adjuntarlos en tu chat de WhatsApp.'
          : tipo === 'hoja1'
            ? 'Tu lámina de arquetipo está lista en imagen.'
            : 'Tu comprobante de registro está listo en imagen.',
      );
    } catch {
      setAvisoImagen('No se pudo generar la imagen en este dispositivo.');
    } finally {
      setGenerandoImagen(null);
    }
  };
  const [miCitaPrefill, setMiCitaPrefill] = useState<{
    sesionId: string;
    codigo: string;
  }>(() => {
    const inicial = leerParametrosMiCitaUrl();
    return { sesionId: inicial.sesionId, codigo: inicial.codigo };
  });

  // Q.3 — Cliente recurrente con doble validación en portada
  const [correoPortada, setCorreoPortada] = useState('');
  const [pasoPortadaRecurrente, setPasoPortadaRecurrente] = useState<
    'correo' | 'validar' | 'resumen'
  >('correo');
  const [cedulaValidacion, setCedulaValidacion] = useState('');
  const [telefonoValidacion, setTelefonoValidacion] = useState('');
  const [cargandoPortadaRecurrente, setCargandoPortadaRecurrente] =
    useState(false);
  const [errorPortadaRecurrente, setErrorPortadaRecurrente] = useState<
    string | null
  >(null);
  const [falloPermisoPortada, setFalloPermisoPortada] = useState(false);
  const [resumenRecurrente, setResumenRecurrente] =
    useState<ResumenClienteRecurrente | null>(null);
  const [editandoDatosRecurrente, setEditandoDatosRecurrente] = useState(false);
  const [nombreEditRecurrente, setNombreEditRecurrente] = useState('');
  const [telefonoEditRecurrente, setTelefonoEditRecurrente] = useState('');
  const [alergiasEditRecurrente, setAlergiasEditRecurrente] = useState('');
  const [guardandoDatosRecurrente, setGuardandoDatosRecurrente] =
    useState(false);
  const [avisoDatosRecurrente, setAvisoDatosRecurrente] = useState<
    string | null
  >(null);
  const [borradorDisponible, setBorradorDisponible] =
    useState<BorradorCitaLocal | null>(() =>
      leerBorradorCitaLocal(invitacionCodigo),
    );
  const [borradorRetomado, setBorradorRetomado] = useState(false);
  const [camposConocidosRecurrente, setCamposConocidosRecurrente] = useState<
    Partial<Record<CampoPersonalConocido, boolean>>
  >({});
  const [editarDatosConocidos, setEditarDatosConocidos] = useState(false);

  useEffect(() => {
    setBorradorDisponible(leerBorradorCitaLocal(invitacionCodigo));
    const existente = leerIdEnvioActivoLocal(invitacionCodigo);
    if (existente) {
      setIdEnvioActual(existente);
    }
    hitosSincronizadosRef.current.clear();
  }, [invitacionCodigo]);

  useEffect(() => {
    if (!MODOS_RETOMABLES.includes(modo) || confirmacion) return;
    const hayContenido = Boolean(
      bloqueI ||
        bloqueII ||
        bloqueIII ||
        bloqueIV ||
        intento1.trim() ||
        intento2.trim() ||
        categoriaVerbalizacion ||
        nombrePilaRitual.trim() ||
        apellidoRitual.trim() ||
        yaTatuado ||
        cantidadTatuajes ||
        modificaciones ||
        estiloInteres ||
        estiloInteresOtro.trim() ||
        tamanoIdeal ||
        resultadoDescubrimiento ||
        pasoCita > 1 ||
        nombre.trim() ||
        correo.trim() ||
        mayorDeEdad ||
        telefono.trim() ||
        cedula.trim() ||
        edad.trim() ||
        genero ||
        canalCaptacion ||
        canalCaptacionOtro.trim() ||
        alergias.trim() ||
        anticoagulantes ||
        condicionPiel ||
        enfermedadSanguinea ||
        medicamentos ||
        medicamentosDetalle.trim() ||
        embarazoLactancia ||
        diabetes ||
        epilepsia ||
        fechaTentativa ||
        zonaCuerpo.trim() ||
        piezasCita.length > 1 ||
        piezasCita.some((p) => p.Zona.trim() || p.Tamaño.trim()) ||
        ideaFrase.trim() ||
        estiloDeseado ||
        colorDeseado ||
        nivelDetalleDeseado ||
        imagenReferenciaUrl.trim() ||
        rangoPresupuesto ||
        observacionesCliente.trim(),
    );
    if (!hayContenido) return;

    const timer = window.setTimeout(() => {
      const borrador: BorradorCitaLocal = {
        modoGuardado: modo,
        pasoBloque,
        pasoVerbalizacion,
        bloqueI,
        bloqueII,
        bloqueIII,
        matizIII,
        bloqueIV,
        intento1,
        intento2,
        categoriaVerbalizacion,
        origenesBloques,
        nombrePilaRitual,
        apellidoRitual,
        yaTatuado,
        cantidadTatuajes,
        modificaciones,
        estiloInteres,
        estiloInteresOtro,
        tamanoIdeal,
        resultadoDescubrimiento,
        calidadResultadoRitual,
        ritualGuardado,
        pasoCita,
        nombre,
        correo,
        mayorDeEdad,
        telefono,
        cedula,
        edad,
        genero,
        canalCaptacion,
        canalCaptacionOtro,
        alergias,
        anticoagulantes,
        condicionPiel,
        enfermedadSanguinea,
        medicamentos,
        medicamentosDetalle,
        embarazoLactancia,
        diabetes,
        epilepsia,
        fechaTentativa,
        zonaCuerpo,
        piezasCita,
        ideaFrase,
        estiloDeseado,
        colorDeseado,
        nivelDetalleDeseado,
        imagenReferenciaUrl,
        rangoPresupuesto,
        observacionesCliente,
        idEnvio: idEnvioActual || undefined,
        whatsappRitualEnviado,
        guardadoEn: new Date().toISOString(),
      };
      guardarBorradorCitaLocal(borrador, invitacionCodigo);
      setBorradorDisponible(borrador);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [
    invitacionCodigo,
    modo,
    confirmacion,
    pasoBloque,
    pasoVerbalizacion,
    bloqueI,
    bloqueII,
    bloqueIII,
    matizIII,
    bloqueIV,
    intento1,
    intento2,
    categoriaVerbalizacion,
    origenesBloques,
    nombrePilaRitual,
    apellidoRitual,
    yaTatuado,
    cantidadTatuajes,
    modificaciones,
    estiloInteres,
    estiloInteresOtro,
    tamanoIdeal,
    resultadoDescubrimiento,
    calidadResultadoRitual,
    ritualGuardado,
    pasoCita,
    nombre,
    correo,
    mayorDeEdad,
    telefono,
    cedula,
    edad,
    genero,
    canalCaptacion,
    canalCaptacionOtro,
    alergias,
    anticoagulantes,
    condicionPiel,
    enfermedadSanguinea,
    medicamentos,
    medicamentosDetalle,
    embarazoLactancia,
    diabetes,
    epilepsia,
    fechaTentativa,
    zonaCuerpo,
    piezasCita,
    ideaFrase,
    estiloDeseado,
    colorDeseado,
    nivelDetalleDeseado,
    imagenReferenciaUrl,
    rangoPresupuesto,
    observacionesCliente,
    idEnvioActual,
    whatsappRitualEnviado,
  ]);

  const asegurarIdEnvio = (): string => {
    if (idEnvioActual && /^SOL-[A-Z0-9]{8,20}$/.test(idEnvioActual)) {
      guardarIdEnvioActivoLocal(idEnvioActual, invitacionCodigo);
      return idEnvioActual;
    }
    const nuevo = obtenerOCrearIdEnvioActivo(invitacionCodigo);
    setIdEnvioActual(nuevo);
    return nuevo;
  };

  const sincronizarCaptura = (
    estado: EntradaGuardarCapturaInvitado['Estado'],
    overrides?: Partial<EntradaGuardarCapturaInvitado>,
  ) => {
    if (invitacionEstado === 'cargando') return;
    const idEnvio = overrides?.ID_envio || asegurarIdEnvio();
    const codigoValido =
      invitacionEstado === 'activa' ? invitacionActivaCodigo : '';
    const artistaIdValido =
      invitacionEstado === 'activa' ? invitacionActivaArtistaId : '';
    const zonaActual =
      overrides?.Zona !== undefined
        ? overrides.Zona
        : piezasCita[0]?.Zona.trim() || zonaCuerpo.trim();
    const payload: EntradaGuardarCapturaInvitado = {
      ID_envio: idEnvio,
      Invitacion_codigo: codigoValido,
      Artista_ID: artistaIdValido,
      Artista_nombre: nombreArtistaDestino,
      Estado: estado,
      Nombre: nombre.trim(),
      Correo: correo.trim().toLowerCase(),
      Telefono: telefono.trim(),
      Edad: edad.trim(),
      Mayor_de_edad:
        mayorDeEdad === 'Sí' || mayorDeEdad === 'No' ? mayorDeEdad : '',
      Ya_tatuado: yaTatuado,
      Cantidad_tatuajes: yaTatuado === 'Sí' ? cantidadTatuajes : '',
      Modificaciones: modificaciones,
      Estilo_interes: estiloInteres,
      Estilo_interes_otro:
        estiloInteres === 'Otro' ? estiloInteresOtro.trim() : '',
      Tamano_ideal: tamanoIdeal,
      Bloque_I: bloqueI,
      Bloque_II: bloqueII,
      Bloque_III: bloqueIII,
      Bloque_IV: bloqueIV,
      Matiz_III: matizIII,
      Intento_1: intento1.trim(),
      Intento_2: intento2.trim(),
      Categoria_verbalizacion: categoriaVerbalizacion,
      Arquetipo: resultadoDescubrimiento?.Arquetipo || '',
      Estilo_recomendado: resultadoDescubrimiento?.Estilo_recomendado || '',
      Fecha_tentativa: fechaTentativa,
      Zona: zonaActual,
      Idea: ideaFrase.trim(),
      Presupuesto: rangoPresupuesto,
      WhatsApp_abierto: Boolean(whatsappRitualEnviado || whatsappCitaEnviado),
      ...overrides,
    };
    void guardarCapturaInvitado(payload);
  };

  // Registrar automáticamente la entrada al enlace cuando termina de validar el perfil de invitación
  useEffect(() => {
    if (invitacionEstado === 'cargando') return;
    if (!enModoInvitado && !invitacionCodigo) return;
    if (confirmacion) return;
    const idEnvio = asegurarIdEnvio();
    const claveEntrada = `entrada:${idEnvio}`;
    if (hitosSincronizadosRef.current.has(claveEntrada)) return;
    hitosSincronizadosRef.current.add(claveEntrada);
    const yaHayProgreso = Boolean(
      bloqueI ||
        bloqueII ||
        bloqueIII ||
        bloqueIV ||
        nombre.trim() ||
        correo.trim() ||
        resultadoDescubrimiento,
    );
    if (!yaHayProgreso) {
      sincronizarCaptura('entrada', { ID_envio: idEnvio });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invitacionEstado, invitacionCodigo, enModoInvitado, confirmacion]);

  // Registrar hitos de avance (sin escrituras por tecla)
  useEffect(() => {
    if (invitacionEstado === 'cargando') return;
    if (confirmacion) return;
    let claveHito = '';
    if (modo === 'descubrimiento_bloques' && pasoBloque >= 2) {
      claveHito = `bloque:${pasoBloque}`;
    } else if (modo === 'descubrimiento_verbalizacion') {
      claveHito = 'verbalizacion';
    } else if (modo === 'descubrimiento_datos') {
      claveHito = 'datos';
    } else if (modo === 'descubrimiento_filtro') {
      claveHito = 'filtro';
    } else if (modo === 'cita') {
      claveHito = `cita:${pasoCita}`;
    }
    if (!claveHito) return;
    const idEnvio = idEnvioActual || leerIdEnvioActivoLocal(invitacionCodigo);
    if (!idEnvio) return;
    const claveCompleta = `${idEnvio}:${claveHito}`;
    if (hitosSincronizadosRef.current.has(claveCompleta)) return;
    hitosSincronizadosRef.current.add(claveCompleta);
    sincronizarCaptura('en_progreso', { ID_envio: idEnvio });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invitacionEstado, modo, pasoBloque, pasoCita, confirmacion]);

  const tieneDescubrimientoPreseleccionado = Boolean(
    bloqueI && bloqueII && bloqueIII && bloqueIV && resultadoDescubrimiento,
  );

  const edadParsed = Number(edad);
  const edadValida =
    edad.trim() !== '' &&
    !Number.isNaN(edadParsed) &&
    edadParsed >= 1 &&
    edadParsed <= 130
      ? edadParsed
      : null;
  const incongruenciaEdad =
    mayorDeEdad === 'Sí' && edadValida !== null && edadValida < 19;
  const requiereTutor = mayorDeEdad === 'No' || incongruenciaEdad;
  const mensajeTutorRequerido = incongruenciaEdad
    ? `Detectamos una incongruencia: indicaste ser mayor de 18, pero tu edad es ${edad.trim()}. Para continuar, necesitamos el consentimiento de un adulto responsable.`
    : 'Para agendar necesitas el consentimiento de un adulto responsable. Completa la autorización de consentimiento para menores.';

  const piezasCalculoPreview = calcularDiagnosticoPiezas(
    piezasCita.map((p, idx) => ({
      Bloque_I:
        p.Bloque_I || (idx === 0 && tieneDescubrimientoPreseleccionado ? bloqueI : ''),
      Bloque_II:
        p.Bloque_II || (idx === 0 && tieneDescubrimientoPreseleccionado ? bloqueII : ''),
      Bloque_III:
        p.Bloque_III || (idx === 0 && tieneDescubrimientoPreseleccionado ? bloqueIII : ''),
      Bloque_IV:
        p.Bloque_IV || (idx === 0 && tieneDescubrimientoPreseleccionado ? bloqueIV : ''),
      Zona: p.Zona,
      Tamaño: p.Tamaño,
    })),
  );

  const canalCaptacionFinal =
    canalCaptacion === 'Otro'
      ? `${CANAL_CAPTACION_OTRO_PREFIX}${canalCaptacionOtro.trim()}`.slice(
          0,
          BLUEPRINT_LIMITS.cliente.Canal_captacion,
        )
      : canalCaptacion;

  const validarPasoCita = (paso: PasoCitaNumero): string | null => {
    if (paso === 1) {
      if (!nombre.trim()) return 'El nombre completo es obligatorio.';
      const correoLimpio = correo.trim().toLowerCase();
      if (!correoLimpio || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
        return 'Ingresa un correo electrónico válido.';
      }
      if (!tieneDescubrimientoPreseleccionado) {
        if (!mayorDeEdad) return 'Indica si eres mayor de 18 años.';
        if (edadValida === null) return 'Ingresa una edad numérica válida.';
      }
      if (!telefono.trim()) return 'El teléfono es obligatorio.';
      if (!normalizarTelefono(telefono)) return MENSAJE_ERROR_TELEFONO;
      return null;
    }

    if (paso === 2) {
      if (!fechaTentativa) {
        return 'Selecciona una fecha tentativa para la sesión.';
      }
      const zonaPrincipal = (piezasCita[0]?.Zona ?? zonaCuerpo).trim();
      if (!zonaPrincipal || zonaPrincipal === 'Otro') {
        return 'Indica o especifica la zona del cuerpo.';
      }
      if (!ideaFrase.trim()) {
        return 'Cuéntame tu idea en una frase.';
      }
      return null;
    }

    if (paso === 3) {
      if (!rangoPresupuesto) {
        return 'Selecciona un rango de presupuesto aproximado para continuar.';
      }
      return null;
    }

    return null;
  };

  const handleSiguientePasoCita = () => {
    const err = validarPasoCita(pasoCita);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    if (pasoCita < 3) {
      setPasoCita((prev) => (prev + 1) as PasoCitaNumero);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pasoCita < 3) {
      handleSiguientePasoCita();
      return;
    }

    setError(null);
    for (const paso of [1, 2, 3] as const) {
      const err = validarPasoCita(paso);
      if (err) {
        setPasoCita(paso);
        setError(err);
        return;
      }
    }

    const correoLimpio = correo.trim().toLowerCase();
    const zonaPrincipal =
      piezasCita[0]?.Zona.trim() || zonaCuerpo.trim();
    const piezasParaEnviar: PiezaSesion[] | undefined =
      piezasCita.length > 1 ? piezasCalculoPreview.piezas : undefined;
    const telefonoNormalizado = normalizarTelefono(telefono) ?? telefono.trim();
    const idEnvioCita = asegurarIdEnvio();
    const esActualizacionDeRitual = Boolean(
      whatsappRitualEnviado || tieneDescubrimientoPreseleccionado,
    );
    const paqueteCitaActual = construirPaqueteInvitacion({
      tipo: 'cita',
      idEnvio: idEnvioCita,
      actualizacion: esActualizacionDeRitual,
      invitacionCodigo: invitacionActivaCodigo || invitacionCodigo,
      artistaId: invitacionActivaArtistaId,
      artistaNombre: nombreArtistaDestino,
      nombre,
      correo: correoLimpio,
      telefono: telefonoNormalizado,
      edad,
      mayorDeEdad:
        mayorDeEdad === 'Sí' ? true : mayorDeEdad === 'No' ? false : null,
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
      fechaTentativa,
      zona: zonaPrincipal,
      idea: ideaFrase,
      rangoPresupuesto,
      piezas: piezasParaEnviar,
    });

    // Registrar la solicitud completa en la base de datos principal sin abrir WhatsApp de golpe
    sincronizarCaptura('cita_solicitada', {
      ID_envio: idEnvioCita,
      Nombre: nombre.trim(),
      Correo: correoLimpio,
      Telefono: telefonoNormalizado,
      Fecha_tentativa: fechaTentativa,
      Zona: zonaPrincipal,
      Idea: ideaFrase.trim(),
      Presupuesto: rangoPresupuesto,
      WhatsApp_abierto: Boolean(whatsappRitualEnviado || whatsappCitaEnviado),
    });

    setEnviando(true);
    try {
      const res = await enviarFormularioPublico({
        nombre,
        correo: correoLimpio,
        mayorDeEdad,
        tutorConsentimiento: null,
        telefono: telefonoNormalizado,
        cedula: '',
        edad,
        genero: '',
        canalCaptacion: '',
        alergias: '',
        anticoagulantes: '',
        condicionPiel: '',
        enfermedadSanguinea: '',
        medicamentos: '',
        medicamentosDetalle: '',
        embarazoLactancia: '',
        diabetes: '',
        epilepsia: '',
        consentimiento: false,
        timestampConsentimiento: '',
        fechaTentativa,
        zonaCuerpo: zonaPrincipal,
        ideaFrase,
        estiloDeseado: '',
        colorDeseado: '',
        nivelDetalleDeseado: '',
        imagenReferenciaUrl: '',
        rangoPresupuesto,
        observacionesCliente: '',
        piezas: piezasParaEnviar,
        pendienteConsulta: true,
        ...(invitacionActivaCodigo
          ? {
              invitacionCodigo: invitacionActivaCodigo,
              artistaId: invitacionActivaArtistaId || undefined,
            }
          : {}),
        yaTatuado,
        cantidadTatuajes: yaTatuado === 'Sí' ? cantidadTatuajes : '',
        modificaciones,
        estiloInteres,
        estiloInteresOtro:
          estiloInteres === 'Otro' ? estiloInteresOtro.trim() : '',
        tamanoIdeal,
        ...(tieneDescubrimientoPreseleccionado && resultadoDescubrimiento
          ? {
              bloqueI,
              bloqueII,
              bloqueIII,
              bloqueIV,
              matizIII,
              diagnostico: resultadoDescubrimiento,
              intento1: intento1.trim(),
              intento2: intento2.trim(),
              categoriaVerbalizacion,
              sintesisFigura: calcularSintesisPublica({ intento1, intento2 }),
              origenesRitual: construirOrigenesRitualActual(),
              calidadResultado: calidadResultadoRitual || undefined,
            }
          : {}),
      });
      limpiarBorradorCitaLocal(invitacionCodigo);
      limpiarIdEnvioActivoLocal(invitacionCodigo);
      setBorradorDisponible(null);
      setBorradorRetomado(false);
      const hizoArquetipoEnCita = Boolean(
        (paqueteCitaActual.diagnostico?.arquetipo || '').trim() &&
          paqueteCitaActual.diagnostico?.arquetipo !== 'No definido',
      );
      reproducirNotificacionSonora(
        hizoArquetipoEnCita ? 'arquetipo_agenda' : 'agendado',
        { forzar: true },
      );
      setConfirmacion({
        nombre: res.nombre,
        clienteExistente: res.clienteExistente,
        codigoCita: res.codigoCita,
        sesionId: res.sesionId,
        guardadoDirecto: true,
        paqueteExport: paqueteCitaActual,
      });
      setCodigoCopiado(false);
      setSesionIdCopiado(false);
      setResumenCopiado(false);
    } catch (err) {
      if (esErrorPermisoCliente(err)) {
        limpiarBorradorCitaLocal(invitacionCodigo);
        limpiarIdEnvioActivoLocal(invitacionCodigo);
        setBorradorDisponible(null);
        setBorradorRetomado(false);
        const hizoArquetipoEnCita = Boolean(
          (paqueteCitaActual.diagnostico?.arquetipo || '').trim() &&
            paqueteCitaActual.diagnostico?.arquetipo !== 'No definido',
        );
        reproducirNotificacionSonora(
          hizoArquetipoEnCita ? 'arquetipo_agenda' : 'agendado',
          { forzar: true },
        );
        setConfirmacion({
          nombre: nombre.trim() || 'Invitado',
          clienteExistente: false,
          codigoCita: '',
          sesionId: '',
          guardadoDirecto: false,
          paqueteExport: paqueteCitaActual,
        });
        setResumenCopiado(false);
        setCodigoCopiado(false);
        setSesionIdCopiado(false);
        return;
      }
      setError(
        formatearMensajeErrorPublico(
          err,
          'No pudimos registrar tu solicitud. Intenta de nuevo.',
        ),
      );
    } finally {
      setEnviando(false);
    }
  };

  const limpiarDescubrimiento = () => {
    setBloqueI('');
    setBloqueII('');
    setBloqueIII('');
    setMatizIII('');
    setBloqueIV('');
    setIntento1('');
    setIntento2('');
    setCategoriaVerbalizacion('');
    setOrigenesBloques({ I: '', II: '', III: '', IV: '' });
    setOrigenIntento1('');
    setOrigenIntento2('');
    setOrigenCategoria('');
    setIdeaAceptada1('');
    setIdeaAceptada2('');
    exploroBloqueRef.current = {};
    setCalidadResultadoRitual('');
    setRangoPresupuesto('');
    setOrdenCartasBloques(crearOrdenInicialBloques());
    setPasoBloque(1);
    setPasoVerbalizacion(0);
    setAyudaPantalla1Abierta(false);
    setAyudaPantalla2Abierta(false);
    setSugerenciaConectorId(null);
    setContinuacionConector('');
    setIdeaSorpresa1(null);
    setIdeaSorpresa2(null);
    setResultadoDescubrimiento(null);
    setErrorDescubrimiento(null);
    setCalculandoArquetipo(false);
    setModalSalirRitualAbierto(false);
    setMostrarFormCorreoArquetipo(false);
    setErrorCorreoArquetipo(null);
    setCorreoArquetipoEnviado(null);
    setEnviandoCorreoArquetipo(false);
    setRitualGuardado(null);
    setYaTatuado('');
    setCantidadTatuajes('');
    setModificaciones('');
    setEstiloInteres('');
    setEstiloInteresOtro('');
    setTamanoIdeal('');
    setCartaMazoActiva(2);
    setGuardandoFiltro(false);
    setModoExportRitual(false);
    setWhatsappRitualEnviado(false);
    setWhatsappCitaEnviado(false);
    setResumenCopiado(false);
  };

  const sugerenciaConectorActiva: SugerenciaConector | null =
    SUGERENCIAS_VERBALIZACION_1.find((s) => s.id === sugerenciaConectorId) ?? null;

  const puedeContinuarPantalla1 = sugerenciaConectorActiva
    ? continuacionConector.trim().length > 0
    : intento1.trim().length > 0;

  const hayProgresoRitual = Boolean(
    bloqueI ||
      bloqueII ||
      bloqueIII ||
      bloqueIV ||
      intento1.trim() ||
      intento2.trim() ||
      categoriaVerbalizacion,
  );

  const enFlujoRitual =
    modo === 'descubrimiento_carta0' ||
    modo === 'descubrimiento_datos' ||
    modo === 'descubrimiento_bloques' ||
    modo === 'descubrimiento_verbalizacion' ||
    modo === 'descubrimiento_filtro' ||
    modo === 'descubrimiento_revelacion';

  const solicitarVolverInicioRitual = () => {
    if (calculandoArquetipo) return;
    if (enFlujoRitual && hayProgresoRitual && !correoArquetipoEnviado) {
      setModalSalirRitualAbierto(true);
      return;
    }
    limpiarParametrosUrl();
    limpiarDescubrimiento();
    setConfirmacion(null);
    setError(null);
    setMensajeDespedida(null);
    setMiCitaPrefill({ sesionId: '', codigo: '' });
    setModo('portada');
  };

  const reiniciarFlujoRecurrentePortada = () => {
    setPasoPortadaRecurrente('correo');
    setCedulaValidacion('');
    setTelefonoValidacion('');
    setErrorPortadaRecurrente(null);
    setFalloPermisoPortada(false);
    setResumenRecurrente(null);
    setEditandoDatosRecurrente(false);
    setAvisoDatosRecurrente(null);
    setCamposConocidosRecurrente({});
    setEditarDatosConocidos(false);
  };

  const prellenarFormularioDesdeResumen = (
    resumen: ResumenClienteRecurrente,
    conservarExistentes = false,
  ) => {
    const cli = resumen.clienteCompleto;
    const conocidos: Partial<Record<CampoPersonalConocido, boolean>> = {};

    const nombreResuelto =
      (conservarExistentes ? nombre.trim() : '') ||
      nombreEditRecurrente.trim() ||
      resumen.nombre ||
      cli?.Nombre ||
      '';
    setNombre(nombreResuelto);
    if (nombreResuelto) conocidos.nombre = true;

    const correoResuelto =
      (conservarExistentes ? correo.trim() : '') ||
      resumen.correo ||
      cli?.Correo ||
      correoPortada.trim().toLowerCase();
    setCorreo(correoResuelto);
    if (correoResuelto) {
      conocidos.correo = true;
      setCorreoYaDadoInicio(true);
    }
    if (nombreResuelto && !nombrePilaRitual && !apellidoRitual) {
      const partes = separarNombreCompleto(nombreResuelto);
      setNombrePilaRitual(partes.nombre);
      setApellidoRitual(partes.apellido);
    }

    const telefonoResuelto =
      (conservarExistentes ? telefono.trim() : '') ||
      telefonoEditRecurrente.trim() ||
      telefonoValidacion.trim() ||
      cli?.Teléfono ||
      '';
    setTelefono(telefonoResuelto);
    if (telefonoResuelto) conocidos.telefono = true;

    const cedulaResuelta =
      (conservarExistentes ? cedula.trim() : '') ||
      cedulaValidacion.trim() ||
      cli?.Nro_cedula ||
      '';
    setCedula(cedulaResuelta);
    if (cedulaResuelta) conocidos.cedula = true;

    if (cli?.Edad !== null && cli?.Edad !== undefined) {
      if (!conservarExistentes || !edad.trim()) {
        setEdad(String(cli.Edad));
      }
      if (!conservarExistentes || !mayorDeEdad) {
        setMayorDeEdad(cli.Edad >= 18 ? 'Sí' : 'No');
      }
      conocidos.edad = true;
      conocidos.mayorDeEdad = true;
    }

    if (cli?.Género) {
      if (!conservarExistentes || !genero) setGenero(cli.Género);
      conocidos.genero = true;
    }

    const canalBruto = (cli?.Canal_captacion ?? '').trim();
    if (canalBruto && (!conservarExistentes || !canalCaptacion)) {
      if (canalBruto.startsWith(CANAL_CAPTACION_OTRO_PREFIX)) {
        const detalle = canalBruto.slice(CANAL_CAPTACION_OTRO_PREFIX.length).trim();
        setCanalCaptacion('Otro');
        setCanalCaptacionOtro(detalle);
        if (detalle) conocidos.canalCaptacion = true;
      } else if (
        (CANAL_CAPTACION_PUBLICO_OPCIONES as readonly string[]).includes(
          canalBruto,
        )
      ) {
        setCanalCaptacion(canalBruto);
        setCanalCaptacionOtro('');
        if (canalBruto !== 'Otro') conocidos.canalCaptacion = true;
      } else {
        setCanalCaptacion('Otro');
        setCanalCaptacionOtro(canalBruto);
        conocidos.canalCaptacion = true;
      }
    } else if (
      conservarExistentes &&
      canalCaptacion &&
      (canalCaptacion !== 'Otro' || canalCaptacionOtro.trim())
    ) {
      conocidos.canalCaptacion = true;
    }

    const alergiasResueltas =
      (conservarExistentes ? alergias.trim() : '') ||
      alergiasEditRecurrente.trim() ||
      (cli?.Alergias ?? '').trim();
    if (alergiasResueltas) {
      setAlergias(alergiasResueltas);
      conocidos.alergias = true;
    }

    if (cli?.Estilo_deseado && (!conservarExistentes || !estiloDeseado)) {
      setEstiloDeseado(cli.Estilo_deseado);
    }
    if (cli?.Color_deseado && (!conservarExistentes || !colorDeseado)) {
      setColorDeseado(cli.Color_deseado);
    }
    if (
      cli?.Nivel_detalle_deseado &&
      (!conservarExistentes || !nivelDetalleDeseado)
    ) {
      setNivelDetalleDeseado(cli.Nivel_detalle_deseado);
    }

    setCamposConocidosRecurrente(conocidos);
    setEditarDatosConocidos(false);
  };

  const handleBuscarCorreoPortada = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensajeDespedida(null);
    setErrorPortadaRecurrente(null);
    setFalloPermisoPortada(false);
    setAvisoDatosRecurrente(null);
    setCargandoPortadaRecurrente(true);
    try {
      const res = await verificarCorreoRegistradoPublico(correoPortada);
      setCorreoPortada(res.correoNormalizado);
      if (res.existe) {
        setCedulaValidacion('');
        setTelefonoValidacion('');
        setResumenRecurrente(null);
        setPasoPortadaRecurrente('validar');
      } else {
        limpiarDescubrimiento();
        setCamposConocidosRecurrente({});
        setEditarDatosConocidos(false);
        setBorradorRetomado(false);
        setCorreo(res.correoNormalizado);
        setPiezasCita([crearPiezaDraftVacia()]);
        setPasoCita(1);
        setModo('cita');
      }
    } catch (err) {
      setErrorPortadaRecurrente(
        err instanceof Error
          ? err.message
          : 'No pudimos verificar tu correo. Intenta de nuevo.',
      );
    } finally {
      setCargandoPortadaRecurrente(false);
    }
  };

  const handleValidarIdentidadPortada = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorPortadaRecurrente(null);
    setFalloPermisoPortada(false);
    setAvisoDatosRecurrente(null);
    setCargandoPortadaRecurrente(true);
    try {
      const res = await verificarIdentidadClienteRecurrentePublico({
        correo: correoPortada,
        cedula: cedulaValidacion,
        telefono: telefonoValidacion,
      });
      if (res.estado === 'verificado') {
        setResumenRecurrente(res.resumen);
        setNombreEditRecurrente(res.resumen.nombre || '');
        setTelefonoEditRecurrente(
          telefonoValidacion.trim() || res.resumen.clienteCompleto?.Teléfono || '',
        );
        setAlergiasEditRecurrente(res.resumen.clienteCompleto?.Alergias || '');
        setEditandoDatosRecurrente(false);
        setPasoPortadaRecurrente('resumen');
      } else {
        setFalloPermisoPortada(Boolean(res.motivoPermisoReglas));
        setErrorPortadaRecurrente(res.mensaje);
      }
    } catch (err) {
      setErrorPortadaRecurrente(
        err instanceof Error
          ? err.message
          : 'No pudimos verificar tu identidad. Si crees que es un error, contacta al estudio.',
      );
    } finally {
      setCargandoPortadaRecurrente(false);
    }
  };

  const handleGuardarDatosRecurrente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumenRecurrente) return;
    setErrorPortadaRecurrente(null);
    setAvisoDatosRecurrente(null);
    setGuardandoDatosRecurrente(true);
    try {
      const res = await actualizarDatosClienteRecurrentePublico({
        clienteId: resumenRecurrente.clienteId,
        nombre: normalizarNombreCompleto(nombreEditRecurrente),
        telefono: telefonoEditRecurrente.trim(),
        alergias: alergiasEditRecurrente.trim(),
      });
      const nombreActualizado = normalizarNombreCompleto(
        res.nombre || nombreEditRecurrente,
      );
      setResumenRecurrente({
        ...resumenRecurrente,
        nombre: nombreActualizado || resumenRecurrente.nombre,
      });
      setNombreEditRecurrente(nombreActualizado);
      if (nombreActualizado) {
        const partes = separarNombreCompleto(nombreActualizado);
        setNombre(nombreActualizado);
        setNombrePilaRitual(partes.nombre);
        setApellidoRitual(partes.apellido);
      }
      setTelefonoEditRecurrente(res.telefono);
      setAlergiasEditRecurrente(res.alergias);
      setEditandoDatosRecurrente(false);
      setAvisoDatosRecurrente(
        res.actualizadoEnBase
          ? 'Tus datos fueron actualizados correctamente.'
          : 'Datos preparados para tu próxima solicitud de cita (se registrarán al enviarla).',
      );
    } catch (err) {
      setErrorPortadaRecurrente(
        err instanceof Error
          ? err.message
          : 'No se pudieron actualizar tus datos.',
      );
    } finally {
      setGuardandoDatosRecurrente(false);
    }
  };

  const confirmarSalirRitual = () => {
    limpiarParametrosUrl();
    setNombre('');
    setTelefono('');
    limpiarDescubrimiento();
    setError(null);
    setModo('portada');
  };

  const reiniciar = () => {
    setNombre('');
    setCorreo('');
    setMayorDeEdad('');
    setTutorConsentimiento(null);
    setModalTutorAbierto(false);
    setTelefono('');
    setCedula('');
    setEdad('');
    setGenero('');
    setCanalCaptacion('');
    setCanalCaptacionOtro('');
    setAlergias('');
    setAnticoagulantes('');
    setCondicionPiel('');
    setEnfermedadSanguinea('');
    setMedicamentos('');
    setMedicamentosDetalle('');
    setEmbarazoLactancia('');
    setDiabetes('');
    setEpilepsia('');
    setConsentimiento(false);
    setFechaTentativa('');
    setZonaCuerpo('');
    setPiezasCita([crearPiezaDraftVacia()]);
    setPasoCita(1);
    setIdeaFrase('');
    setEstiloDeseado('');
    setColorDeseado('');
    setNivelDetalleDeseado('');
    setImagenReferenciaUrl('');
    setObservacionesCliente('');
    limpiarDescubrimiento();
    setCorreoPortada('');
    reiniciarFlujoRecurrentePortada();
    setCorreoArquetipoInput('');
    setNombreArquetipoInput('');
    setConsentimientoArquetipo(true);
    setMensajeDespedida(null);
    setError(null);
    limpiarBorradorCitaLocal(invitacionCodigo);
    setBorradorDisponible(null);
    setBorradorRetomado(false);
    setConfirmacion(null);
    setCodigoCopiado(false);
    setSesionIdCopiado(false);
    limpiarParametrosUrl();
    setMiCitaPrefill({ sesionId: '', codigo: '' });
    setModo('portada');
  };

  const aplicarBorradorCita = (borrador: BorradorCitaLocal) => {
    setBloqueI(borrador.bloqueI);
    setBloqueII(borrador.bloqueII);
    setBloqueIII(borrador.bloqueIII);
    setMatizIII(borrador.matizIII);
    setBloqueIV(borrador.bloqueIV);
    setIntento1(borrador.intento1);
    setIntento2(borrador.intento2);
    setCategoriaVerbalizacion(borrador.categoriaVerbalizacion);
    setOrigenesBloques(borrador.origenesBloques);
    setNombrePilaRitual(borrador.nombrePilaRitual);
    setApellidoRitual(borrador.apellidoRitual);
    setYaTatuado(borrador.yaTatuado);
    setCantidadTatuajes(borrador.cantidadTatuajes);
    setModificaciones(borrador.modificaciones);
    setEstiloInteres(borrador.estiloInteres);
    setEstiloInteresOtro(borrador.estiloInteresOtro);
    setTamanoIdeal(borrador.tamanoIdeal);
    setResultadoDescubrimiento(borrador.resultadoDescubrimiento);
    setCalidadResultadoRitual(borrador.calidadResultadoRitual);
    setRitualGuardado(borrador.ritualGuardado);
    setPasoBloque(borrador.pasoBloque);
    setPasoVerbalizacion(borrador.pasoVerbalizacion);
    setNombre(borrador.nombre);
    setCorreo(borrador.correo);
    setMayorDeEdad(borrador.mayorDeEdad);
    setTutorConsentimiento(null);
    setTelefono(borrador.telefono);
    setCedula(borrador.cedula);
    setEdad(borrador.edad);
    setGenero(borrador.genero);
    setCanalCaptacion(borrador.canalCaptacion);
    setCanalCaptacionOtro(borrador.canalCaptacionOtro);
    setAlergias(borrador.alergias);
    setAnticoagulantes(borrador.anticoagulantes);
    setCondicionPiel(borrador.condicionPiel);
    setEnfermedadSanguinea(borrador.enfermedadSanguinea);
    setMedicamentos(borrador.medicamentos);
    setMedicamentosDetalle(borrador.medicamentosDetalle);
    setEmbarazoLactancia(borrador.embarazoLactancia);
    setDiabetes(borrador.diabetes);
    setEpilepsia(borrador.epilepsia);
    setConsentimiento(false);
    setFechaTentativa(borrador.fechaTentativa);
    setZonaCuerpo(borrador.zonaCuerpo);
    setPiezasCita(
      borrador.piezasCita.length > 0
        ? borrador.piezasCita
        : [crearPiezaDraftVacia()],
    );
    setIdeaFrase(borrador.ideaFrase);
    setEstiloDeseado(borrador.estiloDeseado);
    setColorDeseado(borrador.colorDeseado);
    setNivelDetalleDeseado(borrador.nivelDetalleDeseado);
    setImagenReferenciaUrl(borrador.imagenReferenciaUrl);
    setRangoPresupuesto(borrador.rangoPresupuesto);
    setObservacionesCliente(borrador.observacionesCliente);
    setPasoCita(borrador.pasoCita);
    setCamposConocidosRecurrente({});
    setEditarDatosConocidos(false);
    setError(null);
    setErrorDescubrimiento(null);
    setMensajeDespedida(null);
    if (borrador.idEnvio) {
      setIdEnvioActual(borrador.idEnvio);
      guardarIdEnvioActivoLocal(borrador.idEnvio, invitacionCodigo);
    }
    if (borrador.whatsappRitualEnviado) {
      setWhatsappRitualEnviado(true);
    }
    setBorradorRetomado(true);
    setModo(borrador.modoGuardado || 'cita');
  };

  const descartarBorradorCita = (reiniciarCampos = false) => {
    limpiarBorradorCitaLocal(invitacionCodigo);
    limpiarIdEnvioActivoLocal(invitacionCodigo);
    hitosSincronizadosRef.current.clear();
    const nuevoId = generarIdEnvioInvitacion();
    setIdEnvioActual(nuevoId);
    guardarIdEnvioActivoLocal(nuevoId, invitacionCodigo);
    setWhatsappRitualEnviado(false);
    setWhatsappCitaEnviado(false);
    setBorradorDisponible(null);
    setBorradorRetomado(false);
    if (reiniciarCampos) {
      setNombre('');
      setCorreo('');
      setMayorDeEdad('');
      setTutorConsentimiento(null);
      setTelefono('');
      setCedula('');
      setEdad('');
      setGenero('');
      setCanalCaptacion('');
      setCanalCaptacionOtro('');
      setAlergias('');
      setAnticoagulantes('');
      setCondicionPiel('');
      setEnfermedadSanguinea('');
      setMedicamentos('');
      setMedicamentosDetalle('');
      setEmbarazoLactancia('');
      setDiabetes('');
      setEpilepsia('');
      setConsentimiento(false);
      setFechaTentativa('');
      setZonaCuerpo('');
      setPiezasCita([crearPiezaDraftVacia()]);
      setIdeaFrase('');
      setEstiloDeseado('');
      setColorDeseado('');
      setNivelDetalleDeseado('');
      setImagenReferenciaUrl('');
      setRangoPresupuesto('');
      setObservacionesCliente('');
      setCamposConocidosRecurrente({});
      setEditarDatosConocidos(false);
      setPasoCita(1);
      setError(null);
    }
  };

  const finalizarSalidaSoloDescubrir = () => {
    limpiarBorradorCitaLocal(invitacionCodigo);
    limpiarIdEnvioActivoLocal(invitacionCodigo);
    hitosSincronizadosRef.current.clear();
    setIdEnvioActual('');
    setBorradorDisponible(null);
    setBorradorRetomado(false);
    setNombre('');
    setCorreo('');
    setTelefono('');
    limpiarDescubrimiento();
    setError(null);
    setMensajeDespedida(MENSAJE_DESPEDIDA_ARQUETIPO);
    setModo('portada');
  };

  const handleSoloQueriaDescubrir = async () => {
    if (ritualGuardado || correoArquetipoEnviado || !resultadoDescubrimiento) {
      finalizarSalidaSoloDescubrir();
      return;
    }

    // Registrar arquetipo listo antes de salir sin abrir WhatsApp abruptamente
    if (resultadoDescubrimiento) {
      const idRef = asegurarIdEnvio();
      sincronizarCaptura('arquetipo_listo', {
        ID_envio: idRef,
        Arquetipo: resultadoDescubrimiento.Arquetipo,
        Estilo_recomendado: resultadoDescubrimiento.Estilo_recomendado,
        WhatsApp_abierto: Boolean(whatsappRitualEnviado),
      });
    }

    const correoExistente =
      correo.trim().toLowerCase() ||
      (resumenRecurrente?.correo ?? '').trim().toLowerCase();
    const tieneCorreoValido = Boolean(
      correoExistente && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoExistente),
    );

    setErrorCorreoArquetipo(null);
    setEnviandoCorreoArquetipo(true);
    try {
      await guardarArquetipoPendienteSinCita({
        correo: tieneCorreoValido ? correoExistente : '',
        nombre: tieneCorreoValido
          ? nombre.trim() || resumenRecurrente?.nombre || ''
          : '',
        telefono: tieneCorreoValido ? telefono.trim() : '',
        bloqueI,
        bloqueII,
        bloqueIII,
        bloqueIV,
        rangoPresupuesto,
        diagnostico: resultadoDescubrimiento,
        intento1: intento1.trim(),
        intento2: intento2.trim(),
        categoriaVerbalizacion,
        sintesisFigura: calcularSintesisPublica({ intento1, intento2 }),
        origenesRitual: construirOrigenesRitualActual(),
        calidadResultado: calidadResultadoRitual || undefined,
        permitirSinContacto: !tieneCorreoValido,
        soloDescubrimiento: true,
        ...(invitacionActivaCodigo
          ? {
              invitacionCodigo: invitacionActivaCodigo,
              artistaId: invitacionActivaArtistaId || undefined,
            }
          : {}),
        yaTatuado,
        cantidadTatuajes: yaTatuado === 'Sí' ? cantidadTatuajes : '',
        modificaciones,
        estiloInteres,
        estiloInteresOtro:
          estiloInteres === 'Otro' ? estiloInteresOtro.trim() : '',
        tamanoIdeal,
      });
      finalizarSalidaSoloDescubrir();
    } catch (err) {
      if (esErrorPermisoCliente(err)) {
        if (whatsappRitualEnviado) {
          finalizarSalidaSoloDescubrir();
          return;
        }
        setModoExportRitual(true);
        setErrorCorreoArquetipo(
          `Envía primero tu resumen a ${nombreArtistaDestino} por WhatsApp, correo o descarga el archivo para que no se pierda tu resultado.`,
        );
        return;
      }
      setErrorCorreoArquetipo(
        formatearMensajeErrorPublico(
          err,
          'No pudimos guardar tu resultado. Intenta de nuevo.',
        ),
      );
    } finally {
      setEnviandoCorreoArquetipo(false);
    }
  };

  const abrirFormularioCitaConArquetipo = () => {
    setError(null);
    setErrorDescubrimiento(null);
    setMensajeDespedida(null);
    setBorradorRetomado(false);
    const tieneContactoCompleto = Boolean(
      nombre.trim() &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim().toLowerCase()) &&
        normalizarTelefono(telefono),
    );
    setPasoCita(tieneContactoCompleto ? 2 : 1);
    setPiezasCita((prev) => {
      if (prev.length === 0) {
        return [
          crearPiezaDraftVacia({
            Bloque_I: bloqueI,
            Bloque_II: bloqueII,
            Bloque_III: bloqueIII,
            Bloque_IV: bloqueIV,
          }),
        ];
      }
      const primera = prev[0];
      return [
        {
          ...primera,
          Bloque_I: primera.Bloque_I || bloqueI,
          Bloque_II: primera.Bloque_II || bloqueII,
          Bloque_III: primera.Bloque_III || bloqueIII,
          Bloque_IV: primera.Bloque_IV || bloqueIV,
        },
        ...prev.slice(1),
      ];
    });
    setModo('cita');
  };

  const handleAgendarConArquetipo = () => {
    setError(null);
    setErrorDescubrimiento(null);
    setMensajeDespedida(null);

    if (resumenRecurrente) {
      prellenarFormularioDesdeResumen(resumenRecurrente, true);
    }

    const nombreActual =
      nombre.trim() ||
      nombreEditRecurrente.trim() ||
      resumenRecurrente?.nombre ||
      resumenRecurrente?.clienteCompleto?.Nombre ||
      '';
    const telefonoActual =
      telefono.trim() ||
      telefonoEditRecurrente.trim() ||
      telefonoValidacion.trim() ||
      resumenRecurrente?.clienteCompleto?.Teléfono ||
      '';

    if (!nombreActual || !telefonoActual) {
      setModo('descubrimiento_datos');
      return;
    }

    abrirFormularioCitaConArquetipo();
  };

  const ejecutarEnvioCorreoArquetipo = async (
    correoObjetivo: string,
    nombreObjetivo?: string,
    salirDespues?: boolean,
  ) => {
    if (!resultadoDescubrimiento) return;
    const correoLimpio = correoObjetivo.trim().toLowerCase();
    if (!correoLimpio || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      setErrorCorreoArquetipo('Ingresa un correo electrónico válido.');
      return;
    }
    if (!consentimientoArquetipo) {
      setErrorCorreoArquetipo(
        'Autoriza el envío para poder guardar tu arquetipo y enviártelo.',
      );
      return;
    }

    setErrorCorreoArquetipo(null);
    setEnviandoCorreoArquetipo(true);
    try {
      const res = await guardarArquetipoPendienteSinCita({
        correo: correoLimpio,
        nombre: (nombreObjetivo ?? nombre).trim(),
        telefono: telefono.trim(),
        bloqueI,
        bloqueII,
        bloqueIII,
        bloqueIV,
        rangoPresupuesto,
        diagnostico: resultadoDescubrimiento,
        intento1: intento1.trim(),
        intento2: intento2.trim(),
        categoriaVerbalizacion,
        sintesisFigura: calcularSintesisPublica({ intento1, intento2 }),
        origenesRitual: construirOrigenesRitualActual(),
        calidadResultado: calidadResultadoRitual || undefined,
        ...(invitacionActivaCodigo
          ? {
              invitacionCodigo: invitacionActivaCodigo,
              artistaId: invitacionActivaArtistaId || undefined,
            }
          : {}),
        yaTatuado,
        cantidadTatuajes: yaTatuado === 'Sí' ? cantidadTatuajes : '',
        modificaciones,
        estiloInteres,
        estiloInteresOtro:
          estiloInteres === 'Otro' ? estiloInteresOtro.trim() : '',
        tamanoIdeal,
      });
      if (salirDespues) {
        finalizarSalidaSoloDescubrir();
        return;
      }
      setCorreo(res.correo);
      if (nombreObjetivo?.trim() && !nombre.trim()) {
        setNombre(nombreObjetivo.trim());
      }
      setCorreoArquetipoEnviado(res.correo);
      setMostrarFormCorreoArquetipo(false);
    } catch (err) {
      if (esErrorPermisoCliente(err)) {
        setModoExportRitual(true);
        setMostrarFormCorreoArquetipo(false);
        setErrorCorreoArquetipo(
          `No pudimos guardarlo en línea en este momento. Usa los botones de WhatsApp, correo o descarga para enviarlo directo a ${nombreArtistaDestino}.`,
        );
        return;
      }
      setErrorCorreoArquetipo(
        formatearMensajeErrorPublico(
          err,
          'No pudimos registrar tu solicitud. Intenta de nuevo.',
        ),
      );
    } finally {
      setEnviandoCorreoArquetipo(false);
    }
  };

  const handleClickEnviarArquetipoCorreo = () => {
    setErrorCorreoArquetipo(null);
    const correoExistente = correo.trim().toLowerCase();
    if (correoExistente && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoExistente)) {
      void ejecutarEnvioCorreoArquetipo(correoExistente, nombre);
      return;
    }
    setCorreoArquetipoInput(correoExistente);
    setNombreArquetipoInput(nombre);
    setMostrarFormCorreoArquetipo(true);
  };

  const handleContinuarDatosRitual = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorDescubrimiento(null);
    const nombrePilaLimpio = nombrePilaRitual.trim();
    const apellidoLimpio = apellidoRitual.trim();
    const telefonoLimpio = telefono.trim();
    const correoLimpio = correo.trim().toLowerCase();

    if (!nombrePilaLimpio || !apellidoLimpio || !telefonoLimpio) {
      setErrorDescubrimiento(
        'Completa tu nombre, apellido y teléfono para continuar.',
      );
      return;
    }
    if (!correoLimpio || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      setErrorDescubrimiento('Ingresa un correo electrónico válido.');
      return;
    }
    const telNorm = normalizarTelefono(telefonoLimpio);
    if (!telNorm) {
      setErrorDescubrimiento(MENSAJE_ERROR_TELEFONO);
      return;
    }
    const nombreCompleto = unirNombreCompleto(nombrePilaLimpio, apellidoLimpio);
    setNombre(nombreCompleto);
    setTelefono(telNorm);
    setCorreo(correoLimpio);

    if (resultadoDescubrimiento && ritualGuardado) {
      setModo('descubrimiento_filtro');
      return;
    }
    void handleRevelarArquetipo();
  };

  const handleRevelarArquetipo = async () => {
    if (!bloqueIV) {
      setErrorDescubrimiento('Elige una opción del bloque 4.');
      return;
    }
    const esPrimeraVezEnPantalla = !yaReveloEnSesionRef.current;
    const esRepetido =
      yaReveloEnSesionRef.current || leerRitualCompletadoLocal();
    const pausaMs = esPrimeraVezEnPantalla ? 2200 : 1000;
    setEsPrimeraRevelacionActual(esPrimeraVezEnPantalla);
    setEsRitualRepetido(esRepetido);
    setErrorDescubrimiento(null);
    setCalculandoArquetipo(true);
    try {
      const [diag] = await Promise.all([
        calcularDiagnosticoPublico({
          Bloque_I: bloqueI,
          Bloque_II: bloqueII,
          Bloque_III: bloqueIII,
          Bloque_IV: bloqueIV,
          Matiz_III: matizIII,
        }),
        new Promise<void>((resolve) => {
          setTimeout(resolve, pausaMs);
        }),
      ]);
      const origenesFinales = construirOrigenesRitualActual();
      const calidadFinal = calcularCalidadResultadoRitual({
        origenes: origenesFinales,
        intento1,
        intento2,
        categoria: categoriaVerbalizacion,
      });

      yaReveloEnSesionRef.current = true;
      marcarRitualCompletadoLocal();
      setCalidadResultadoRitual(calidadFinal);
      setResultadoDescubrimiento(diag);
      setModo('descubrimiento_filtro');
    } catch (err) {
      setErrorDescubrimiento(
        formatearMensajeErrorPublico(
          err,
          'No pudimos preparar tu resultado. Intenta de nuevo.',
        ),
      );
    } finally {
      setCalculandoArquetipo(false);
    }
  };

  const handleGuardarFiltroDemografico = async (saltar: boolean) => {
    setGuardandoFiltro(true);
    setErrorDescubrimiento(null);
    try {
      if (saltar) {
        setYaTatuado('');
        setCantidadTatuajes('');
        setModificaciones('');
        setEstiloInteres('');
        setEstiloInteresOtro('');
        setTamanoIdeal('');
      }
      const filtroParaGuardar = saltar
        ? {
            yaTatuado: '',
            cantidadTatuajes: '',
            modificaciones: '',
            estiloInteres: '',
            estiloInteresOtro: '',
            tamanoIdeal: '',
          }
        : {
            yaTatuado,
            cantidadTatuajes: yaTatuado === 'Sí' ? cantidadTatuajes : '',
            modificaciones,
            estiloInteres,
            estiloInteresOtro:
              estiloInteres === 'Otro' ? estiloInteresOtro.trim() : '',
            tamanoIdeal,
          };

      const correoGuardar = correo.trim().toLowerCase();

      const idRefRitual = asegurarIdEnvio();
      // Guardar el arquetipo y datos del invitado automáticamente en la base de datos principal (sin abrir WhatsApp de golpe)
      if (resultadoDescubrimiento) {
        sincronizarCaptura('arquetipo_listo', {
          ID_envio: idRefRitual,
          Correo: correoGuardar,
          Ya_tatuado: filtroParaGuardar.yaTatuado,
          Cantidad_tatuajes: filtroParaGuardar.cantidadTatuajes,
          Modificaciones: filtroParaGuardar.modificaciones,
          Estilo_interes: filtroParaGuardar.estiloInteres,
          Estilo_interes_otro: filtroParaGuardar.estiloInteresOtro,
          Tamano_ideal: filtroParaGuardar.tamanoIdeal,
          Arquetipo: resultadoDescubrimiento.Arquetipo,
          Estilo_recomendado: resultadoDescubrimiento.Estilo_recomendado,
          WhatsApp_abierto: Boolean(whatsappRitualEnviado),
        });
      }
      if (
        resultadoDescubrimiento &&
        !ritualGuardado &&
        correoGuardar &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoGuardar)
      ) {
        const resGuardado = await guardarArquetipoPendienteSinCita({
          correo: correoGuardar,
          nombre: nombre.trim(),
          telefono: telefono.trim(),
          bloqueI,
          bloqueII,
          bloqueIII,
          bloqueIV,
          rangoPresupuesto,
          diagnostico: resultadoDescubrimiento,
          intento1: intento1.trim(),
          intento2: intento2.trim(),
          categoriaVerbalizacion,
          sintesisFigura: calcularSintesisPublica({ intento1, intento2 }),
          origenesRitual: construirOrigenesRitualActual(),
          calidadResultado: calidadResultadoRitual || undefined,
          soloDescubrimiento: true,
          ...(invitacionActivaCodigo
            ? {
                invitacionCodigo: invitacionActivaCodigo,
                artistaId: invitacionActivaArtistaId || undefined,
              }
            : {}),
          ...filtroParaGuardar,
        });
        setRitualGuardado({
          clienteId: resGuardado.clienteId,
          sesionId: resGuardado.sesionId,
          codigoCita: resGuardado.codigoCita,
        });
        setCorreoArquetipoEnviado(resGuardado.correo);
      } else if (!saltar && ritualGuardado?.clienteId) {
        await guardarFiltroDemograficoCliente({
          clienteId: ritualGuardado.clienteId,
          ...filtroParaGuardar,
        }).catch(() => {});
      }

      setCartaMazoActiva(2);
      setModo('descubrimiento_revelacion');
      reproducirEfecto('reveal');
      window.setTimeout(() => {
        reproducirNotificacionSonora('arquetipo_listo');
      }, 280);
    } catch (err) {
      if (esErrorPermisoCliente(err) && resultadoDescubrimiento) {
        setModoExportRitual(true);
        setErrorDescubrimiento(null);
        setCartaMazoActiva(2);
        setModo('descubrimiento_revelacion');
        reproducirEfecto('reveal');
        window.setTimeout(() => {
          reproducirNotificacionSonora('arquetipo_listo');
        }, 280);
        return;
      }
      setErrorDescubrimiento(
        formatearMensajeErrorPublico(
          err,
          'No pudimos guardar tus respuestas. Intenta de nuevo.',
        ),
      );
    } finally {
      setGuardandoFiltro(false);
    }
  };

  const bloqueActualValor =
    pasoBloque === 1
      ? bloqueI
      : pasoBloque === 2
        ? bloqueII
        : pasoBloque === 3
          ? bloqueIII
          : bloqueIV;

  const entrarABloqueRitual = (
    paso: number,
    activarModo = false,
    opts?: { silenciarWhoosh?: boolean },
  ) => {
    const bloque = normalizarNumeroBloque(paso);
    setOrdenCartasBloques((prev) => ({
      ...prev,
      [bloque]: barajarOpcionesBloque(obtenerOpcionesBaseBloque(bloque)),
    }));
    setPasoBloque(bloque);
    if (activarModo) {
      setModo('descubrimiento_bloques');
    }
    if (!opts?.silenciarWhoosh) {
      reproducirEfecto('whoosh');
    }
  };

  const obtenerOpcionesVisiblesBloque = (paso: number): readonly string[] => {
    const bloque = normalizarNumeroBloque(paso);
    return ordenCartasBloques[bloque] ?? obtenerOpcionesBaseBloque(bloque);
  };

  const bloqueActualOpciones = obtenerOpcionesVisiblesBloque(pasoBloque);

  const construirOrigenesRitualActual = (): OrigenesRitual => {
    const i1Norm = intento1.trim();
    const i2Norm = intento2.trim();
    const origenI1: OrigenRespuestaRitual | '' = esRespuestaIndefinida(i1Norm)
      ? 'Azar'
      : origenIntento1 || (i1Norm ? 'Original' : 'Azar');
    const origenI2: OrigenRespuestaRitual | '' = i2Norm
      ? esRespuestaIndefinida(i2Norm)
        ? 'Azar'
        : origenIntento2 || 'Original'
      : esRespuestaIndefinida(i1Norm)
        ? 'Azar'
        : '';

    return {
      Bloque_I: origenesBloques.I || (bloqueI ? 'Original' : ''),
      Bloque_II: origenesBloques.II || (bloqueII ? 'Original' : ''),
      Bloque_III: origenesBloques.III || (bloqueIII ? 'Original' : ''),
      Bloque_IV: origenesBloques.IV || (bloqueIV ? 'Original' : ''),
      Intento_1: origenI1,
      Intento_2: origenI2,
      Categoria: categoriaVerbalizacion ? origenCategoria || 'Categoría' : '',
    };
  };

  useEffect(() => {
    if (modo === 'descubrimiento_bloques') {
      inicioPasoBloqueRef.current = Date.now();
      exploroBloqueRef.current[pasoBloque] = false;
      if (reducedMotion) {
        setBloqueRevelado(true);
        return;
      }
      setBloqueRevelado(false);
      const timer = window.setTimeout(() => {
        setBloqueRevelado(true);
      }, 480);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [modo, pasoBloque, reducedMotion]);

  const setBloqueActualValor = (valor: string) => {
    setBloqueRevelado(true);
    const esPrimeraOpcion = valor === bloqueActualOpciones[0];
    if (!esPrimeraOpcion) {
      exploroBloqueRef.current[pasoBloque] = true;
    }
    const elapsedMs = Date.now() - inicioPasoBloqueRef.current;
    const origenDetectado: OrigenRespuestaRitual =
      esPrimeraOpcion && !exploroBloqueRef.current[pasoBloque] && elapsedMs < 2000
        ? 'Azar'
        : 'Original';

    if (pasoBloque === 1) {
      setBloqueI(valor);
      setOrigenesBloques((prev) => ({ ...prev, I: origenDetectado }));
    } else if (pasoBloque === 2) {
      setBloqueII(valor);
      setOrigenesBloques((prev) => ({ ...prev, II: origenDetectado }));
    } else if (pasoBloque === 3) {
      setBloqueIII(valor);
      setMatizIII('');
      setOrigenesBloques((prev) => ({ ...prev, III: origenDetectado }));
    } else {
      setBloqueIV(valor);
      setOrigenesBloques((prev) => ({ ...prev, IV: origenDetectado }));
    }
    setErrorDescubrimiento(null);
    reproducirEfecto('select');
  };

  const confirmarOrigenBloqueAlAvanzar = (paso: number) => {
    const valor =
      paso === 1
        ? bloqueI
        : paso === 2
          ? bloqueII
          : paso === 3
            ? bloqueIII
            : bloqueIV;
    const opciones = obtenerOpcionesVisiblesBloque(paso);
    const esPrimera = valor === opciones[0];
    const totalMs = Date.now() - inicioPasoBloqueRef.current;
    const clave =
      paso === 1 ? 'I' : paso === 2 ? 'II' : paso === 3 ? 'III' : 'IV';

    if (esPrimera && !exploroBloqueRef.current[paso] && totalMs < 2400) {
      setOrigenesBloques((prev) => ({ ...prev, [clave]: 'Azar' }));
    } else if (!esPrimera || totalMs >= 2400 || exploroBloqueRef.current[paso]) {
      setOrigenesBloques((prev) => ({ ...prev, [clave]: 'Original' }));
    }
  };

  const escenaActiva: EscenaRitualId = confirmacion
    ? 'cita'
    : modo === 'mi_cita'
      ? 'mi_cita'
      : modo === 'consulta_servicios'
        ? 'consulta_servicios'
        : modo === 'descubrimiento_carta0'
          ? 'carta0'
          : modo === 'descubrimiento_bloques'
            ? 'bloques'
            : modo === 'descubrimiento_verbalizacion'
              ? 'verbalizacion'
              : modo === 'descubrimiento_datos'
                ? 'datos'
                : modo === 'descubrimiento_filtro'
                  ? 'datos'
                  : modo === 'descubrimiento_revelacion'
                    ? 'revelacion'
                  : modo === 'cita'
                    ? 'cita'
                    : 'portada';

  const pasoKey = `${confirmacion ? 'confirmacion' : modo}-${pasoBloque}-${pasoVerbalizacion}-${pasoCita}`;

  const screenMotionProps = {
    initial: reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 },
    animate: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reducedMotion ? 0.25 : 0.85,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    },
    exit: reducedMotion
      ? { opacity: 0, transition: { duration: 0.25 } }
      : {
          opacity: 0,
          y: -16,
          transition: {
            duration: 0.45,
            ease: [0.22, 1, 0.36, 1] as const,
          },
        },
  };

  const renderPausaRevelacion = (textoPrincipal: string) => {
    const duracionLuz = esPrimeraRevelacionActual ? 2.0 : 1.0;
    return (
      <div
        role="status"
        aria-live="polite"
        className="relative overflow-hidden rounded-[4px] bg-[#141517] border border-[#D4A373]/45 text-[#F5F5F3] py-16 px-6 text-center flex flex-col items-center justify-center min-h-[300px]"
      >
        {!reducedMotion && (
          <>
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute w-64 h-64 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(244,241,234,0.72) 0%, rgba(212,163,115,0.42) 38%, rgba(158,42,43,0.18) 66%, rgba(20,21,23,0) 78%)',
              }}
              initial={{ scale: 0.15, opacity: 0.18 }}
              animate={{ scale: 2.5, opacity: [0.18, 0.95, 0.72] }}
              transition={{ duration: duracionLuz, ease: [0.16, 1, 0.3, 1] }}
            />
            <motion.svg
              aria-hidden="true"
              viewBox="0 0 220 220"
              fill="none"
              className="pointer-events-none absolute w-56 h-56 opacity-45"
              animate={{ rotate: 360 }}
              transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
            >
              <motion.circle
                cx="110"
                cy="110"
                r="96"
                stroke="#D4A373"
                strokeWidth="0.9"
                strokeDasharray="4 7"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: duracionLuz * 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.polygon
                points="110,22 198,110 110,198 22,110"
                stroke="#E6DEC8"
                strokeWidth="0.7"
                strokeOpacity="0.6"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: duracionLuz, ease: [0.22, 1, 0.36, 1] }}
              />
            </motion.svg>
          </>
        )}

        <div className="relative z-10 mb-5" style={{ perspective: '900px' }}>
          <motion.div
            aria-hidden="true"
            className="w-16 h-24 rounded-[4px] border border-[#D4A373]/80 bg-gradient-to-b from-[#2A2D31] to-[#141517] shadow-[0_14px_28px_rgba(0,0,0,0.68)] flex items-center justify-center dinky-shimmer-card"
            initial={reducedMotion ? { opacity: 0 } : { rotateY: 0, opacity: 0.85, scale: 0.92 }}
            animate={
              reducedMotion
                ? { opacity: 1 }
                : { rotateY: 180, opacity: 1, scale: 1 }
            }
            transition={{
              duration: reducedMotion ? 0.2 : duracionLuz,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            <svg viewBox="0 0 40 56" className="w-8 h-11" fill="none">
              <rect
                x="4"
                y="4"
                width="32"
                height="48"
                rx="2"
                stroke="#D4A373"
                strokeWidth="1.2"
                strokeOpacity="0.7"
              />
              <path
                d="M20 14L27 28L20 42L13 28L20 14Z"
                stroke="#F5F5F3"
                strokeWidth="1.2"
                strokeOpacity="0.9"
              />
              <circle cx="20" cy="28" r="2.2" fill="#D4A373" />
            </svg>
          </motion.div>
        </div>

        <motion.p
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 font-display text-2xl font-bold uppercase tracking-wider text-[#F5F5F3]"
        >
          {textoPrincipal}
        </motion.p>
        <motion.p
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.25 }}
          className="relative z-10 text-xs text-[#D4A373] font-serif italic mt-2.5"
        >
          Trazando la silueta de tu arquetipo sobre el papiro…
        </motion.p>
      </div>
    );
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-clip dinky-bg-slate text-[#F5F5F3] flex flex-col">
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
          ocultarAccesoTatuador={enModoInvitado}
        />
      </div>

      <main className="relative z-10 flex-1 px-3 sm:px-6 py-5 sm:py-10 max-w-3xl w-full mx-auto">
        <AnimatePresence mode="wait">
          {confirmacion ? (
            <motion.section
              key="confirmacion"
              {...screenMotionProps}
              className="dinky-paper-sheet p-8 sm:p-10 text-center space-y-5"
            >
              <BinderClip align="right" />
              <div className="dinky-seal-pop mx-auto w-14 h-14 rounded-full bg-[#9E2A2B] border-2 border-[#C87D55]/85 shadow-[0_8px_20px_rgba(158,42,43,0.4)] flex items-center justify-center">
                <CheckCircle2
                  className="w-7 h-7 text-[#F4F1EA]"
                  aria-hidden="true"
                />
              </div>
              <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-[#181818] leading-snug">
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
                    <div className="p-3.5 bg-white border border-[#181818]/20 rounded-[4px] space-y-2 dinky-shimmer-card">
                      <div className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[#55534D]">
                        Resumen de tu cédula · Código para tu cita
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-base sm:text-lg font-bold tracking-wider text-[#9E2A2B] select-all">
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
                            className="px-2.5 py-1.5 bg-[#181818] hover:bg-[#2E2E2B] text-[#F4F1EA] text-[11px] font-semibold rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            {codigoSoloCopiado ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#4ADE80]" aria-hidden="true" />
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
                            className="px-2.5 py-1.5 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-white text-[11px] font-medium text-[#181818] rounded-[4px] inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            .txt
                          </DinkyMotionButton>
                        </div>
                      </div>
                      <p className="text-[11px] text-[#55534D] leading-relaxed">
                        Este código identifica tu ficha completa en el estudio. También puedes descargar el archivo o enviarlo cuando estés listo.
                      </p>
                    </div>
                  )}

                  {/* Cédula de autor en imagen (2 hojas solo si hizo el ritual de arquetipo; si no, solo comprobante de cita) */}
                  {(() => {
                    const arqConf = (confirmacion.paqueteExport?.diagnostico?.arquetipo || '').trim();
                    const hizoRitualArquetipo = Boolean(arqConf && arqConf !== 'No definido');
                    return (
                      <div className="p-3.5 bg-white/80 border border-[#181818]/15 rounded-[4px] space-y-2.5">
                        <div className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[#9E2A2B]">
                          {hizoRitualArquetipo
                            ? 'Tu cédula ilustrada en papiro'
                            : 'Comprobante de solicitud en imagen'}
                        </div>
                        <p className="text-[11px] text-[#55534D] leading-relaxed">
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
                                    ? 'bg-[#181818] border-[#181818] text-[#F5F5F3]'
                                    : 'bg-[#F4F1EA] border-[#181818]/20 text-[#55534D] hover:text-[#181818]'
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
                                className="px-3 py-2 bg-[#2F5E3B] hover:bg-[#244A2E] text-[#F4F1EA] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60"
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
                                className="px-3 py-2 bg-[#9E2A2B] hover:bg-[#7F2021] text-[#F4F1EA] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60"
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
                                className="px-2.5 py-2 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-white text-[11px] font-medium text-[#181818] rounded-[4px] inline-flex items-center gap-1 disabled:opacity-60"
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
                                className="px-2.5 py-2 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-white text-[11px] font-medium text-[#181818] rounded-[4px] inline-flex items-center gap-1 disabled:opacity-60"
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
                              className="px-3 py-2 bg-[#9E2A2B] hover:bg-[#7F2021] text-[#F4F1EA] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60"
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
                            className="px-2.5 py-2 border border-[#181818]/25 bg-white hover:bg-[#F4F1EA] text-[11px] font-medium text-[#181818] rounded-[4px] inline-flex items-center gap-1 disabled:opacity-60"
                          >
                            {generandoVistaPrevia ? 'Preparando...' : 'Vista previa'}
                          </DinkyMotionButton>
                        </div>
                        {vistaPreviaPapiro && (
                          <div className="pt-2 space-y-2">
                            <img
                              src={vistaPreviaPapiro.url}
                              alt={`Vista previa de tu lámina ${BRAND_CONFIG.nombreCorto}`}
                              className="w-full max-w-[300px] mx-auto rounded-[4px] border border-[#181818]/20 shadow-[0_8px_22px_rgba(24,24,24,0.18)] block"
                            />
                            <div className="text-center">
                              <button
                                type="button"
                                onClick={() => setVistaPreviaPapiro(null)}
                                className="text-[11px] text-[#55534D] hover:text-[#181818] underline"
                              >
                                Ocultar vista previa
                              </button>
                            </div>
                          </div>
                        )}
                        {avisoImagen && (
                          <p className="text-[11px] text-[#166534] font-medium">
                            {avisoImagen}
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-heading uppercase tracking-wider font-semibold text-[#166534]">
                      {whatsappCitaEnviado
                        ? 'Resumen listo en WhatsApp'
                        : 'Envía tu código y resguardo a tu WhatsApp'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#181818] leading-relaxed">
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
                      className="px-4 py-3 bg-[#181818] hover:bg-[#2E2E2B] text-[#F5F5F3] text-xs sm:text-sm font-semibold rounded-[4px] inline-flex items-center justify-center gap-2 transition-colors text-center"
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
                      className="px-4 py-3 bg-[#166534] hover:bg-[#14532D] text-[#F5F5F3] text-xs sm:text-sm font-semibold rounded-[4px] inline-flex items-center justify-center gap-2 transition-colors text-center"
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
                      className="px-4 py-2.5 border border-[#181818]/25 bg-white hover:bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] inline-flex items-center justify-center gap-2 transition-colors text-center"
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
                      className="px-4 py-2.5 border border-[#181818]/25 bg-white hover:bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] inline-flex items-center justify-center gap-2 transition-colors text-center"
                    >
                      {resumenCopiado ? (
                        <>
                          <Check className="w-4 h-4 text-[#166534]" aria-hidden="true" />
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
                  <p className="text-[11px] text-[#55534D] leading-relaxed">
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
                  <p className="text-sm font-semibold text-[#181818] leading-relaxed">
                    Tu código de cita es{' '}
                    <span className="font-mono text-[#9E2A2B] tracking-wider">
                      {confirmacion.codigoCita}
                    </span>
                    . Guárdalo para consultar o reagendar.
                  </p>

                  <div className="space-y-2.5 pt-2 border-t border-[#181818]/15">
                    <div className="flex items-center justify-between gap-2 bg-[#F4F1EA] border border-[#181818]/15 rounded-[4px] px-3.5 py-2.5">
                      <div className="text-left">
                        <div className="text-[11px] text-[#55534D]">
                          Código de cita
                        </div>
                        <div className="font-mono text-base font-bold tracking-wider text-[#181818] tabular-nums">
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
                        className="px-2.5 py-1.5 border border-[#181818]/20 bg-white hover:bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                      >
                        {codigoCopiado ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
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

                    <div className="flex items-center justify-between gap-2 bg-[#F4F1EA] border border-[#181818]/15 rounded-[4px] px-3.5 py-2.5">
                      <div className="text-left">
                        <div className="text-[11px] text-[#55534D]">
                          ID de la sesión
                        </div>
                        <div className="font-mono text-base font-bold tracking-wider text-[#181818] tabular-nums">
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
                        className="px-2.5 py-1.5 border border-[#181818]/20 bg-white hover:bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                      >
                        {sesionIdCopiado ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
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

                  <p className="text-xs text-[#55534D] leading-relaxed">
                    Necesitarás tanto tu <strong className="text-[#181818]">ID de la sesión</strong> como tu <strong className="text-[#181818]">código de cita</strong> para consultar o reagendar en <strong className="text-[#181818]">Mi cita</strong>.
                  </p>
                </div>
              )}

              <div className="max-w-lg mx-auto p-5 dinky-paper-inset text-left space-y-2.5">
                <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#181818]">
                  Condiciones de abono
                </h2>
                <p className="text-xs sm:text-sm text-[#181818] leading-relaxed whitespace-pre-line">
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
                    className="px-5 py-2.5 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <CalendarSearch className="w-4 h-4" aria-hidden="true" />
                    Ver en Mi cita
                  </DinkyMotionButton>
                )}
                <DinkyMotionButton
                  type="button"
                  onClick={reiniciar}
                  className="px-5 py-2.5 border border-[#181818]/25 text-sm font-medium text-[#181818] rounded-[4px] hover:bg-[#F4F1EA] transition-colors whitespace-nowrap"
                >
                  Volver al inicio
                </DinkyMotionButton>
              </div>
            </motion.section>
          ) : modo === 'mi_cita' ? (
            <motion.div key="mi_cita" {...screenMotionProps}>
              <MiCitaView
                sesionIdInicial={miCitaPrefill.sesionId}
                codigoInicial={miCitaPrefill.codigo}
              />
            </motion.div>
          ) : modo === 'consulta_servicios' ? (
            <motion.div key="consulta_servicios" {...screenMotionProps}>
              <ConsultaServiciosView perfilEstudio={perfilEstudioPublico} />
            </motion.div>
          ) : modo === 'portada' ? (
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
                  <p className="text-sm text-[#181818] leading-relaxed">
                    {mensajeDespedida}
                  </p>
                  <button
                    type="button"
                    onClick={() => setMensajeDespedida(null)}
                    className="text-xs font-medium text-[#55534D] hover:text-[#181818] whitespace-nowrap shrink-0"
                  >
                    Cerrar
                  </button>
                </div>
              )}

              {invitacionCodigo && invitacionEstado === 'activa' && invitacionPerfil && (
                <div
                  role="status"
                  className="dinky-paper-sheet px-5 py-3.5 border-l-4 border-l-[#166534] flex flex-wrap items-center justify-between gap-2 text-xs text-[#181818]"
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
                  className="dinky-paper-sheet px-5 py-3.5 border-l-4 border-l-[#9E2A2B] text-xs text-[#55534D]"
                >
                  Este enlace de invitación está pausado por el momento, pero puedes descubrir tu arquetipo y enviar tu solicitud general al estudio.
                </div>
              )}

              {borradorDisponible && (
                <div
                  role="status"
                  className="dinky-paper-sheet p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-l-4 border-l-[#9E2A2B]"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#181818]">
                        Tienes una sesión activa
                      </p>
                      {(borradorDisponible.idEnvio || idEnvioActual) && (
                        <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-[4px] bg-[#F4F1EA] border border-[#181818]/15 text-[#9E2A2B]">
                          Ref. {borradorDisponible.idEnvio || idEnvioActual}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#55534D]">
                      {describirProgresoBorrador(borradorDisponible)} Todo se sigue actualizando sobre esta misma sesión.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => descartarBorradorCita(false)}
                      className="px-3.5 py-2 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#55534D] hover:text-[#181818] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                    >
                      Empezar nueva
                    </button>
                    <DinkyMotionButton
                      type="button"
                      onClick={() => aplicarBorradorCita(borradorDisponible)}
                      className="px-4 py-2 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      Continuar donde quedaste
                    </DinkyMotionButton>
                  </div>
                </div>
              )}

              <div className="dinky-paper-sheet overflow-hidden p-6 sm:p-10 space-y-6">
                <BinderClip align="right" />

                <div className="overflow-hidden rounded-[6px] border border-[#8C6D46]/40 shadow-[0_12px_28px_rgba(24,24,24,0.18)]">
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
                      <div className="font-display text-lg sm:text-xl font-bold uppercase tracking-[0.16em] text-[#181818] leading-none">
                        {BRAND_CONFIG.nombreCorto}
                      </div>
                      <div className="font-script text-2xl sm:text-[26px] text-[#9E2A2B] leading-none mt-0.5">
                        {BRAND_CONFIG.subtitulo}
                      </div>
                    </div>
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-wide text-[#181818] leading-tight">
                    {PORTADA_NARRATIVA.titulo}
                  </h1>
                  <p className="text-sm sm:text-base text-[#55534D] leading-relaxed max-w-xl">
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
                      className="w-full py-5 px-6 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] rounded-[4px] shadow-[0_8px_18px_rgba(158,42,43,0.32)] transition-colors flex items-center justify-between gap-4 text-left"
                    >
                      <div className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wider">
                        {PORTADA_NARRATIVA.boton}
                      </div>
                      <ArrowRight className="w-6 h-6 shrink-0" aria-hidden="true" />
                    </DinkyMotionButton>
                    <p className="text-xs sm:text-sm text-[#55534D]">
                      {PORTADA_NARRATIVA.bajoBoton}
                    </p>
                  </div>

                  <div className="pt-4 flex flex-col gap-4 border-t border-[#181818]/15">
                    <div className="p-4 sm:p-5 dinky-paper-inset rounded-[4px] space-y-3">
                      <div className="space-y-1">
                        <div className="font-heading text-xs uppercase tracking-wider font-semibold text-[#181818]">
                          Agendar con tu correo
                        </div>
                        <p className="text-xs text-[#55534D]">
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
                            className="px-4 py-2.5 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs sm:text-sm font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-60"
                          >
                            <Calendar className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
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
                            className="p-3 bg-[#FFFBEB] border border-[#D97706] rounded-[4px] text-xs sm:text-sm font-medium text-[#92400E]"
                          >
                            Ya tenemos tu correo registrado. Para ver tu resumen, ingresa tu cédula y tu teléfono.
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label
                                htmlFor="portada-validacion-cedula"
                                className="block text-xs font-medium text-[#181818] mb-1"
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
                                className="block text-xs font-medium text-[#181818] mb-1"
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
                                className="text-xs font-medium text-[#55534D] hover:text-[#181818] underline underline-offset-4"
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
                                className="text-xs font-semibold text-[#9E2A2B] hover:text-[#822223] underline underline-offset-4"
                              >
                                Agendar nueva cita sin resumen
                              </button>
                            </div>
                            <DinkyMotionButton
                              type="submit"
                              disabled={cargandoPortadaRecurrente}
                              className="px-4 py-2 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors disabled:opacity-60 whitespace-nowrap"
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
                          <div className="border-b border-[#181818]/15 pb-2.5 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="text-[11px] font-heading uppercase tracking-wider text-[#55534D]">
                                Identidad verificada
                              </div>
                              <div className="text-base font-bold text-[#181818]">
                                {resumenRecurrente.nombre}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={reiniciarFlujoRecurrentePortada}
                              className="text-xs text-[#55534D] hover:text-[#181818] underline underline-offset-4"
                            >
                              Cerrar resumen
                            </button>
                          </div>

                          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                              <dt className="text-[#55534D]">
                                Arquetipo de la última sesión
                              </dt>
                              <dd className="font-semibold text-[#9E2A2B] mt-0.5">
                                {resumenRecurrente.ultimoArquetipo}
                                {resumenRecurrente.fechaUltimaSesion
                                  ? ` · ${resumenRecurrente.fechaUltimaSesion}`
                                  : ''}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[#55534D]">
                                Correo registrado
                              </dt>
                              <dd className="font-medium text-[#181818] mt-0.5 break-all">
                                {resumenRecurrente.correo}
                              </dd>
                            </div>
                          </dl>

                          <div className="space-y-1.5">
                            <div className="text-xs font-medium text-[#55534D]">
                              Citas pendientes ({resumenRecurrente.citasPendientes.length})
                            </div>
                            {resumenRecurrente.citasPendientes.length === 0 ? (
                              <p className="text-xs text-[#55534D]">
                                No tienes citas pendientes por ahora.
                              </p>
                            ) : (
                              <ul className="space-y-1.5">
                                {resumenRecurrente.citasPendientes.map((c) => (
                                  <li
                                    key={c.ID_sesion}
                                    className="px-3 py-2 bg-[#F4F1EA] border border-[#181818]/15 rounded-[4px] text-xs flex flex-wrap items-center justify-between gap-2"
                                  >
                                    <span className="font-mono text-[#181818]">
                                      {c.Fecha_sesión || 'Por definir'} · {c.Zona}
                                    </span>
                                    <span className="font-semibold text-[#9E2A2B]">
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
                              className="p-2.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-[4px] text-xs text-[#166534]"
                            >
                              {avisoDatosRecurrente}
                            </div>
                          )}

                          {editandoDatosRecurrente ? (
                            <form
                              onSubmit={handleGuardarDatosRecurrente}
                              className="p-3.5 bg-[#F4F1EA] border border-[#181818]/20 rounded-[4px] space-y-3"
                            >
                              <div className="text-xs font-semibold text-[#181818]">
                                Actualizar mis datos
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <div>
                                  <label className="block text-[11px] text-[#55534D] mb-1">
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
                                  <label className="block text-[11px] text-[#55534D] mb-1">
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
                                  <label className="block text-[11px] text-[#55534D] mb-1">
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
                                  className="px-3 py-1.5 text-xs text-[#55534D] hover:text-[#181818]"
                                >
                                  Cancelar
                                </button>
                                <DinkyMotionButton
                                  type="submit"
                                  disabled={guardandoDatosRecurrente}
                                  className="px-3.5 py-1.5 bg-[#181818] text-[#F5F5F3] text-xs font-semibold rounded-[4px] disabled:opacity-60"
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
                                className="px-4 py-2 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5"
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
                                className="px-4 py-2 border border-[#181818]/30 bg-[#F4F1EA] hover:bg-white text-[#181818] text-xs font-semibold rounded-[4px] transition-colors"
                              >
                                Actualizar mis datos
                              </DinkyMotionButton>
                            </div>
                          )}
                        </div>
                      )}

                      {errorPortadaRecurrente && (
                        <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B] space-y-2">
                          <p>{errorPortadaRecurrente}</p>
                          {falloPermisoPortada && (
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#FECACA]">
                              <span className="text-[11px] text-[#7F1D1D]">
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
                                className="px-3 py-1.5 bg-[#181818] text-[#F5F5F3] text-[11px] font-semibold rounded-[4px] whitespace-nowrap"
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
                        className="px-4 py-2 border border-[#181818]/30 bg-[#F4F1EA] text-xs font-semibold text-[#181818] hover:bg-white rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Calendar className="w-3.5 h-3.5 text-[#9E2A2B]" aria-hidden="true" />
                        Agendar directamente
                      </DinkyMotionButton>
                      <DinkyMotionButton
                        type="button"
                        onClick={() => {
                          setMensajeDespedida(null);
                          setMiCitaPrefill({ sesionId: '', codigo: '' });
                          setModo('mi_cita');
                        }}
                        className="px-4 py-2 border border-[#181818]/30 bg-[#F4F1EA] text-xs font-semibold text-[#181818] hover:bg-white rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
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
                        className="px-4 py-2 border border-[#181818]/20 bg-[#F4F1EA] text-xs font-semibold text-[#181818] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                      >
                        Consulta de servicios
                      </DinkyMotionButton>
                    </div>
                  </div>
                </div>
              </div>

            </motion.section>
          ) : modo === 'descubrimiento_carta0' ? (
            <motion.div
              key="carta0"
              initial={{ opacity: 0 }}
              animate={{
                opacity: 1,
                transition: { duration: reducedMotion ? 0.2 : 0.35 },
              }}
              exit={{
                opacity: 0,
                transition: { duration: reducedMotion ? 0.2 : 0.25 },
              }}
            >
              <CartaCeroOverlay
                onComenzar={() => {
                  habilitarAudioRitual();
                  reproducirEfecto('card-flip');
                  window.setTimeout(() => {
                    reproducirEfecto('match-strike');
                  }, 160);
                  setErrorDescubrimiento(null);
                  entrarABloqueRitual(1, true, { silenciarWhoosh: true });
                }}
                onVolver={solicitarVolverInicioRitual}
                onIrAAccesoTatuador={onIrAAccesoTatuador}
              />
            </motion.div>
          ) : modo === 'descubrimiento_datos' ? (
            <motion.section
              key="datos-ritual"
              {...screenMotionProps}
              className="dinky-paper-sheet p-6 sm:p-8 space-y-6"
            >
              <BinderClip align="right" />
              <div className="space-y-2 border-b border-[#181818]/15 pb-4">
                <div className="font-heading text-xs uppercase tracking-wider text-[#55534D] tabular-nums">
                  Paso previo a tus preguntas finales
                </div>
                <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-[#181818]">
                  Un paso más...
                </h1>
                <p className="text-sm text-[#55534D] leading-relaxed">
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
                        className="block text-sm font-medium text-[#181818] mb-1.5"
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
                        className="block text-sm font-medium text-[#181818] mb-1.5"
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
                  <p className="text-[11px] text-[#55534D] -mt-3">
                    Se guarda y exporta unificado como <strong>Nombre completo</strong> junto a tu correo y teléfono (y tu cédula si agendas).
                  </p>

                  <div>
                    <label
                      htmlFor="ritual-datos-whatsapp"
                      className="block text-sm font-medium text-[#181818] mb-1.5"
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
                    <div className="p-3.5 dinky-paper-inset rounded-[4px] text-xs text-[#55534D]">
                      Usaremos el correo que indicaste al inicio:{' '}
                      <strong className="text-[#181818] font-medium">
                        {correo.trim().toLowerCase()}
                      </strong>
                    </div>
                  ) : (
                    <div>
                      <label
                        htmlFor="ritual-datos-correo"
                        className="block text-sm font-medium text-[#181818] mb-1.5"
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
                    <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
                      {errorDescubrimiento}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-[#181818]/15">
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        setErrorDescubrimiento(null);
                        setPasoVerbalizacion(3);
                        setModo('descubrimiento_verbalizacion');
                      }}
                      className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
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
                      className="px-6 py-2.5 bg-[#9E2A2B] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#822223] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Continuar
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </DinkyMotionButton>
                  </div>
                </form>
              )}
            </motion.section>
          ) : modo === 'descubrimiento_bloques' ? (
            <motion.section
              key={`bloques-${pasoBloque}`}
              {...screenMotionProps}
              className="dinky-paper-sheet p-3.5 sm:p-8 space-y-3 sm:space-y-6"
            >
              <BinderClip align="right" />
              <div className="space-y-2 sm:space-y-3 border-b border-[#181818]/15 pb-2.5 sm:pb-4">
                <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 font-heading text-[11px] sm:text-xs uppercase tracking-wider text-[#55534D] tabular-nums">
                  <span>Bloque {pasoBloque} de 4</span>
                  <span className="font-sans normal-case tracking-normal text-[10px] sm:text-[11px] text-[#55534D]/85">
                    Avance guardado automáticamente
                  </span>
                </div>

                <div>
                  <h1 className="font-display text-base sm:text-2xl font-bold uppercase tracking-wide text-[#181818] leading-snug">
                    {BLOQUE_INTRODUCCIONES[pasoBloque] ||
                      'Elige la carta que más resuena contigo'}
                  </h1>
                </div>

                <div
                  className="w-full h-1.5 bg-[#181818]/15 rounded-full overflow-hidden"
                  aria-hidden="true"
                >
                  <div
                    className="h-full bg-[#9E2A2B] transition-all duration-200"
                    style={{ width: `${(pasoBloque / 4) * 100}%` }}
                  />
                </div>
              </div>

              {calculandoArquetipo ? (
                renderPausaRevelacion('Interpretando tus cuatro elecciones...')
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:gap-5 py-0.5 sm:py-2">
                  {bloqueActualOpciones.map((op, idx) => {
                    const seleccionado = bloqueActualValor === op;
                    const haySeleccion = Boolean(bloqueActualValor);
                    const atenuada = haySeleccion && !seleccionado;
                    const personalidad = obtenerPersonalidadCarta(op);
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
                            : { opacity: 0, scale: 0.95 }
                        }
                        animate={
                          reducedMotion
                            ? { opacity: atenuada ? 0.5 : 1 }
                            : {
                                opacity: atenuada ? 0.5 : 1,
                                scale: seleccionado ? [1, 1.08, 1.05] : 1,
                              }
                        }
                        whileHover={
                          reducedMotion
                            ? undefined
                            : {
                                y: -4,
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
                        className="text-left flex"
                      >
                        <CartaRitualOpcion
                          opcion={op}
                          descripcion={personalidad}
                          seleccionado={seleccionado}
                          indicadorSuperior={indicadorBloque}
                          pieContenido={pieBloque}
                          revelada={bloqueRevelado || haySeleccion}
                          delayVolteoMs={reducedMotion || haySeleccion ? 0 : idx * 550}
                        />
                      </motion.button>
                    );
                  })}
                </div>
              )}

              {errorDescubrimiento && (
                <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
                  {errorDescubrimiento}
                </div>
              )}

              {!calculandoArquetipo && (
                <div className="flex items-center justify-between pt-2.5 sm:pt-4 border-t border-[#181818]/15">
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
                    className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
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
                      className="px-5 py-2.5 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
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
                      className="px-5 py-2.5 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Siguiente
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </DinkyMotionButton>
                  )}
                </div>
              )}
            </motion.section>
          ) : modo === 'descubrimiento_verbalizacion' ? (
            <motion.section
              key={`verbalizacion-${pasoVerbalizacion}`}
              {...screenMotionProps}
              className="dinky-paper-sheet p-6 sm:p-8 space-y-6"
            >
              <BinderClip align="right" />
            {pasoVerbalizacion === 0 && (
              <div className="space-y-6">
                <div className="space-y-3 border-b border-[#181818]/15 pb-4">
                  <div className="font-heading text-xs uppercase tracking-wider text-[#55534D] tabular-nums">
                    Verbalización · Antes de comenzar
                  </div>
                  <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-[#181818]">
                    Una imagen que te represente
                  </h1>
                  <p className="text-sm text-[#55534D] leading-relaxed">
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
                    className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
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
                    className="px-6 py-2.5 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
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
                <div className="space-y-3 border-b border-[#181818]/15 pb-4">
                  <div className="font-heading text-xs uppercase tracking-wider text-[#55534D] tabular-nums">
                    Verbalización · Paso 1 de 3
                  </div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wide text-[#181818]">
                    Una imagen que te represente
                  </h1>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="publico-verbalizacion-intento1"
                      className="block text-sm font-medium text-[#181818]"
                    >
                      ¿Hay algún animal, planta, objeto o símbolo que sientas que te representa?
                    </label>
                    <p className="text-xs text-[#55534D] leading-relaxed">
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
                      className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] hover:border-[#C87D55] hover:bg-white text-xs sm:text-sm font-medium text-[#181818] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-[#9E2A2B]" aria-hidden="true" />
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
                        <span className="text-xs font-medium text-[#55534D]">
                          Idea para inspirarte
                        </span>
                        <button
                          type="button"
                          onClick={() => setIdeaSorpresa1(null)}
                          className="text-xs text-[#55534D] hover:text-[#181818]"
                        >
                          Cerrar
                        </button>
                      </div>
                      <p className="font-serif italic text-base sm:text-lg text-[#181818]">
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
                          className="px-3.5 py-2 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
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
                          className="px-3.5 py-2 border border-[#181818]/20 bg-white hover:border-[#181818] text-xs font-medium text-[#181818] rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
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
                          className="px-3.5 py-2 border border-[#181818]/20 bg-white hover:border-[#181818] text-xs font-medium text-[#55534D] hover:text-[#181818] rounded-[4px] transition-colors whitespace-nowrap"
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
                      <div className="text-xs font-semibold text-[#181818]">
                        Te ayudo a empezar
                      </div>
                      <p className="text-xs text-[#55534D] leading-relaxed">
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
                                ? 'border-[#9E2A2B] bg-white text-[#9E2A2B] font-semibold'
                                : 'border-[#181818]/20 bg-white text-[#181818] hover:border-[#C87D55]'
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
                            className="block text-xs font-medium text-[#55534D]"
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
                            className="text-xs text-[#55534D] hover:text-[#181818] underline underline-offset-4 whitespace-nowrap"
                          >
                            Escribir libre
                          </button>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <div className="dinky-input-paper flex-1 flex items-center overflow-hidden">
                            <span className="px-3 py-2 bg-[#E6DEC8] border-r border-[#181818]/15 text-xs sm:text-sm font-medium text-[#181818] whitespace-nowrap shrink-0 select-none">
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
                              className="w-full px-3 py-2 bg-transparent text-sm text-[#181818] focus:outline-none"
                            />
                          </div>
                          <span className="text-xs text-[#55534D] whitespace-nowrap shrink-0">
                            (completar idea)
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <label
                          htmlFor="publico-verbalizacion-intento1-ayuda"
                          className="block text-xs font-medium text-[#55534D] mb-1.5"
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

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[#181818]/15">
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      setIdeaSorpresa1(null);
                      setPasoVerbalizacion(0);
                    }}
                    className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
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
                        className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs sm:text-sm font-medium text-[#55534D] hover:text-[#181818] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                      >
                        No sé, ayúdame
                      </DinkyMotionButton>
                    )}
                    <DinkyMotionButton
                      type="submit"
                      disabled={!puedeContinuarPantalla1}
                      className="px-5 py-2.5 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 whitespace-nowrap"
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
                <div className="space-y-3 border-b border-[#181818]/15 pb-4">
                  <div className="font-heading text-xs uppercase tracking-wider text-[#55534D] tabular-nums">
                    Verbalización · Paso 2 de 3
                  </div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wide text-[#181818]">
                    Otra forma de mirarlo
                  </h1>
                  <p className="text-xs sm:text-sm text-[#55534D] leading-relaxed">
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
                        className="block text-sm font-medium text-[#181818] leading-relaxed"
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
                      className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] hover:border-[#C87D55] hover:bg-white text-xs sm:text-sm font-medium text-[#181818] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-[#9E2A2B]" aria-hidden="true" />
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
                        <span className="text-xs font-medium text-[#55534D]">
                          Idea para inspirarte
                        </span>
                        <button
                          type="button"
                          onClick={() => setIdeaSorpresa2(null)}
                          className="text-xs text-[#55534D] hover:text-[#181818]"
                        >
                          Cerrar
                        </button>
                      </div>
                      <p className="font-serif italic text-base sm:text-lg text-[#181818]">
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
                          className="px-3.5 py-2 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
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
                          className="px-3.5 py-2 border border-[#181818]/20 bg-white hover:border-[#181818] text-xs font-medium text-[#181818] rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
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
                          className="px-3.5 py-2 border border-[#181818]/20 bg-white hover:border-[#181818] text-xs font-medium text-[#55534D] hover:text-[#181818] rounded-[4px] transition-colors whitespace-nowrap"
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
                      <div className="text-xs font-semibold text-[#181818]">
                        Ejemplo para inspirarte
                      </div>
                      <p className="text-xs text-[#55534D] leading-relaxed">
                        Por ejemplo: &ldquo;Una fogata encendida bajo la lluvia&rdquo;, &ldquo;Un puente colgante entre dos rocas&rdquo; o simplemente &ldquo;calma antes de una tormenta&rdquo;.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="publico-verbalizacion-intento2-ayuda"
                        className="block text-xs font-medium text-[#55534D] mb-1.5"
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
                        className="text-xs font-medium text-[#55534D] hover:text-[#181818] underline underline-offset-4"
                      >
                        Sigo sin imaginar una escena, pasar a categorías
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[#181818]/15">
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      setIdeaSorpresa2(null);
                      setPasoVerbalizacion(1);
                    }}
                    className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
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
                        className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs sm:text-sm font-medium text-[#55534D] hover:text-[#181818] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                      >
                        No sé, ayúdame
                      </DinkyMotionButton>
                    )}
                    <DinkyMotionButton
                      type="submit"
                      disabled={!intento2.trim()}
                      className="px-5 py-2.5 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 whitespace-nowrap"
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
                  <div className="space-y-3 border-b border-[#181818]/15 pb-4">
                    <div className="font-heading text-xs uppercase tracking-wider text-[#55534D] tabular-nums">
                      Verbalización · Paso 3 de 3
                    </div>
                    <h1 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wide text-[#181818]">
                      Una última pista
                    </h1>
                    {!abreboca && (
                      <p className="text-xs sm:text-sm text-[#55534D] leading-relaxed">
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
                          className="text-sm font-medium text-[#181818] leading-relaxed"
                        >
                          {abreboca}
                        </motion.p>
                      </>
                    ) : (
                      <legend className="block text-sm font-medium text-[#181818]">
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
                                ? 'border-[#9E2A2B] bg-white font-semibold text-[#181818] shadow-[0_8px_20px_rgba(158,42,43,0.18)]'
                                : 'border-[#181818]/20 bg-[#F4F1EA] font-medium text-[#55534D] hover:border-[#C87D55] hover:text-[#181818]'
                            }`}
                          >
                            {cat}
                          </motion.button>
                        );
                      })}
                    </div>
                  </fieldset>

                  {errorDescubrimiento && (
                    <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
                      {errorDescubrimiento}
                    </div>
                  )}

                  <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[#181818]/15">
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        setErrorDescubrimiento(null);
                        setPasoVerbalizacion(2);
                      }}
                      className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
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
                      className="px-5 py-2.5 bg-[#9E2A2B] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#822223] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 whitespace-nowrap"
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
        ) : modo === 'descubrimiento_filtro' && resultadoDescubrimiento ? (
          <motion.section
            key="filtro-demografico"
            {...screenMotionProps}
            className="dinky-paper-sheet p-6 sm:p-8 space-y-6"
          >
            <BinderClip align="right" />
            <div className="space-y-2 border-b border-[#181818]/15 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
                <span className="text-[#9E2A2B]">
                  Opcional · Último paso antes de tu resultado
                </span>
                <span className="font-normal text-[11px] text-[#55534D]/85">
                  Avance guardado automáticamente
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[#181818] leading-tight">
                Cuéntanos un poco sobre tu próximo tatuaje
              </h1>
              <p className="text-sm text-[#55534D]">
                Solo unas preguntas rápidas antes de revelar tu arquetipo. Puedes saltarlas si prefieres.
              </p>
            </div>

            <div className="space-y-6">
              <fieldset className="space-y-2.5">
                <legend className="text-sm font-medium text-[#181818]">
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
                            ? 'border-[#9E2A2B] bg-white text-[#181818] shadow-[0_8px_16px_rgba(158,42,43,0.16)]'
                            : 'border-[#181818]/20 bg-[#F4F1EA] text-[#55534D] hover:border-[#C87D55] hover:text-[#181818]'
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
                  <legend className="text-sm font-medium text-[#181818]">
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
                              ? 'border-[#9E2A2B] bg-white text-[#181818] shadow-[0_8px_16px_rgba(158,42,43,0.16)]'
                              : 'border-[#181818]/20 bg-[#F4F1EA] text-[#55534D] hover:border-[#C87D55] hover:text-[#181818]'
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
                <legend className="text-sm font-medium text-[#181818]">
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
                            ? 'border-[#9E2A2B] bg-white text-[#181818] shadow-[0_8px_16px_rgba(158,42,43,0.16)]'
                            : 'border-[#181818]/20 bg-[#F4F1EA] text-[#55534D] hover:border-[#C87D55] hover:text-[#181818]'
                        }`}
                      >
                        {op}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="space-y-3">
                <legend className="text-sm font-medium text-[#181818]">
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
                            ? 'border-[#9E2A2B] bg-white text-[#181818] shadow-[0_8px_16px_rgba(158,42,43,0.16)]'
                            : 'border-[#181818]/20 bg-[#F4F1EA] text-[#55534D] hover:border-[#C87D55] hover:text-[#181818]'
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
                      className="block text-xs font-medium text-[#55534D] mb-1.5"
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
                <legend className="text-sm font-medium text-[#181818]">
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
                            ? 'border-[#9E2A2B] bg-white text-[#181818] shadow-[0_8px_16px_rgba(158,42,43,0.16)]'
                            : 'border-[#181818]/20 bg-[#F4F1EA] text-[#55534D] hover:border-[#C87D55] hover:text-[#181818]'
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
              <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
                {errorDescubrimiento}
              </div>
            )}

            <div className="pt-5 border-t border-[#181818]/15 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
              <DinkyMotionButton
                type="button"
                disabled={guardandoFiltro}
                onClick={() => void handleGuardarFiltroDemografico(true)}
                className="px-5 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] hover:bg-white text-xs sm:text-sm font-medium text-[#181818] rounded-[4px] transition-colors whitespace-nowrap disabled:opacity-50"
              >
                Saltar y ver mi arquetipo
              </DinkyMotionButton>

              <DinkyMotionButton
                type="button"
                disabled={guardandoFiltro}
                onClick={() => void handleGuardarFiltroDemografico(false)}
                className="px-6 py-2.5 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-sm font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50"
              >
                {guardandoFiltro ? 'Guardando...' : 'Ver mi arquetipo'}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </DinkyMotionButton>
            </div>
          </motion.section>
        ) : modo === 'descubrimiento_revelacion' && resultadoDescubrimiento ? (
          <motion.section
            key="revelacion"
            {...screenMotionProps}
            className="bg-[#232629]/95 text-[#F5F5F3] border border-[#6E7378] rounded-[4px] shadow-[0_14px_28px_rgba(0,0,0,0.55)] p-5 sm:p-10 md:p-12 space-y-6 sm:space-y-8"
          >
            <div className="grid grid-cols-1 md:grid-cols-[minmax(0,290px)_1fr] gap-8 items-start border-b border-white/15 pb-8">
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
                    className="text-xs text-[#B8BCC2] flex flex-wrap items-center gap-2"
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
                    className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-wide text-[#F5F5F3] leading-tight"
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
                    className="h-px w-36 bg-gradient-to-r from-[#D4A373] via-[#C87D55] to-transparent"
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
                    className="text-base sm:text-xl italic text-[#F4F1EA] leading-relaxed font-serif"
                  >
                    {resultadoDescubrimiento.Frase_autor}
                  </motion.blockquote>
                )}

                <div className="pt-2 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-[#B8BCC2]">Estilo recomendado</div>
                    <div className="text-base sm:text-lg font-semibold text-[#D4A373] mt-1">
                      {resultadoDescubrimiento.Estilo_recomendado || 'Personalizado en estudio'}
                    </div>
                  </div>
                  {tamanoIdeal && (
                    <div>
                      <div className="text-xs text-[#B8BCC2]">Tamaño que elegiste</div>
                      <div className="text-base font-medium text-[#F5F5F3] mt-1">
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
                        <div className="text-xs text-[#B8BCC2]">
                          Carta más representativa de tu paso por el mazo
                        </div>
                        <div className="text-sm font-semibold text-[#F5F5F3] truncate">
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
                                  ? 'border-[#D4A373] bg-[#D4A373]/18 text-[#F5F5F3]'
                                  : 'border-white/15 bg-[#141517] text-[#B8BCC2] hover:text-[#F5F5F3] hover:border-white/35'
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
                      className="p-3.5 sm:p-4 bg-[#141517] border border-[#D4A373]/60 rounded-[4px] text-xs sm:text-sm text-[#E2B48A] leading-relaxed"
                    >
                      Este cliente ya tiene un arquetipo ({arquetipoAnteriorSesiones}). Este nuevo resultado es una fotografía del momento. Si es distinto, es porque el cliente está en un momento distinto.
                    </div>
                  );
                }
                if (esRitualRepetido) {
                  return (
                    <p className="text-xs sm:text-sm text-[#E2B48A] leading-relaxed">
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
                  <div className="bg-[#141517] border border-white/15 rounded-[4px] p-5 sm:p-7 space-y-6">
                    <div className="border-b border-white/15 pb-3">
                      <h2 className="font-display text-lg sm:text-xl font-semibold uppercase tracking-wide text-[#F5F5F3]">
                        ¿Qué significa esto para tu tatuaje?
                      </h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2 rounded-[4px] border border-[#5B8C67]/40 bg-[#233228]/55 p-4">
                        <h3 className="font-heading text-xs uppercase tracking-wider text-[#95CFA2]">
                          Tu esencia
                        </h3>
                        <ul className="space-y-2 text-sm text-[#F4F1EA]/92 pt-1">
                          {guiaTatuaje.cualidadesSi.map((cualidad) => (
                            <li key={cualidad} className="flex items-start gap-2.5 leading-relaxed">
                              <span
                                aria-hidden="true"
                                className="text-[#78B987] select-none shrink-0"
                              >
                                ✦
                              </span>
                              <span>{cualidad}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-2 rounded-[4px] border border-[#8E8C88]/35 bg-[#2A2A2C]/65 p-4">
                        <h3 className="font-heading text-xs uppercase tracking-wider text-[#C6C5C1]">
                          Lejos de tu trazo
                        </h3>
                        <ul className="space-y-2 text-sm text-[#F4F1EA]/88 pt-1">
                          {guiaTatuaje.cualidadesNo.map((cualidad) => (
                            <li key={cualidad} className="flex items-start gap-2.5 leading-relaxed">
                              <span
                                aria-hidden="true"
                                className="text-[#9E9C97] select-none shrink-0"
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
                      <h3 className="font-heading text-xs uppercase tracking-wider text-[#D4A373]">
                        La brújula de tu camino
                      </h3>
                      <p className="text-sm text-[#F4F1EA]/90 leading-relaxed">
                        {guiaTatuaje.porQue}
                      </p>
                    </div>

                    <div className="space-y-1.5 border-t border-white/10 pt-4">
                      <h3 className="font-heading text-xs uppercase tracking-wider text-[#D4A373]">
                        Un paso siguiente
                      </h3>
                      <p className="text-sm text-[#F5F5F3] leading-relaxed">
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
                  <div className="bg-[#141517] border border-[#D4A373]/45 rounded-[4px] p-5 sm:p-6 space-y-4">
                    <div className="border-b border-white/15 pb-3">
                      <h3 className="font-display text-base sm:text-lg font-semibold uppercase tracking-wide text-[#F5F5F3]">
                        Lo que te recomendamos
                      </h3>
                    </div>

                    <p className="text-xs sm:text-sm font-medium text-[#D4A373] leading-relaxed">
                      {recTatuaje.tradicion}
                    </p>

                    <div className="space-y-3.5 text-sm text-[#F4F1EA]/92 leading-relaxed">
                      <p>{recTatuaje.narrativa.parrafo1}</p>
                      <p>{recTatuaje.narrativa.parrafo2}</p>
                      <p>{recTatuaje.narrativa.parrafo3}</p>
                      <p className="text-[#F5F5F3] font-medium border-t border-white/10 pt-3">
                        {recTatuaje.narrativa.parrafo4}
                      </p>
                    </div>

                    <p className="text-xs text-[#B8BCC2] italic border-t border-white/10 pt-3 leading-relaxed">
                      {AVISO_REFERENCIA_CULTURAL}
                    </p>

                    <div className="pt-1">
                      <DinkyMotionButton
                        type="button"
                        onClick={handleAgendarConArquetipo}
                        className="w-full sm:w-auto px-5 py-2.5 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs sm:text-sm font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        <Calendar className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                        Agendar sesión diagnóstica
                      </DinkyMotionButton>
                    </div>
                  </div>
                );
              })()}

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
                      ? 'text-[#E2B48A] border-[#D4A373]/40'
                      : 'text-amber-300 border-amber-400/40';

                return (
                  <div className={`bg-[#141517] border rounded-[4px] p-5 space-y-2 ${colorMarca}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-heading text-xs uppercase tracking-wider text-[#B8BCC2]">
                        Validación del resultado
                      </span>
                      <span className="font-heading text-sm font-semibold uppercase tracking-wide">
                        {calidadActual}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#F4F1EA]/85 leading-relaxed">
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
                    className="bg-[#141517] border border-[#D4A373]/55 rounded-[4px] p-5 space-y-1.5"
                  >
                    <div className="font-heading text-xs uppercase tracking-wider text-[#D4A373]">
                      Sesión diagnóstica recomendada
                    </div>
                    <p className="text-sm text-[#F5F5F3] leading-relaxed">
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
              <div className="p-3.5 bg-[#9E2A2B]/20 border border-[#9E2A2B]/60 rounded-[4px] text-xs text-[#F5F5F3]">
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

                  <div className="bg-[#141517] border border-white/15 rounded-[4px] p-4 sm:p-5 space-y-4">
                    {/* Bloque del código único para compartir o agendar */}
                    {paqueteRevelacion.idEnvio && (
                      <div className="bg-[#1C1E21] border border-[#D4A373]/30 rounded-[4px] p-3.5 space-y-2">
                        <div className="text-[11px] font-heading uppercase tracking-wider text-[#D4A373]">
                          Resumen de tu cédula · Código para agendar tu cita
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-base sm:text-lg font-bold tracking-wider text-[#F5F5F3] select-all">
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
                              className="px-3 py-1.5 bg-[#D4A373] hover:bg-[#C69362] text-[#141517] text-[11px] font-semibold rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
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
                              className="px-2.5 py-1.5 border border-white/25 bg-transparent hover:bg-white/10 text-[11px] font-medium text-[#F5F5F3] rounded-[4px] inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                              .txt
                            </DinkyMotionButton>
                          </div>
                        </div>
                        <p className="text-[11px] text-[#B8BCC2] leading-relaxed">
                          Este es el resumen de tu cédula. Comparte únicamente este código con {nombreArtistaDestino} para que cargue tu ficha directamente.
                        </p>
                      </div>
                    )}

                    <div className="bg-[#1C1E21] border border-[#D4A373]/30 rounded-[4px] p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-heading uppercase tracking-wider text-[#D4A373]">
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
                            className="px-3 py-1.5 bg-[#2F5E3B] hover:bg-[#244A2E] text-[#F5F5F3] text-[11px] font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60"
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
                            className="px-2.5 py-1.5 border border-[#D4A373]/60 bg-transparent hover:bg-white/10 text-[#F4F1EA] text-[11px] font-medium rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60"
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
                            className="px-3 py-1.5 bg-[#9E2A2B] hover:bg-[#7F2021] text-[#F5F5F3] text-[11px] font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60"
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
                                  ? 'bg-[#D4A373] border-[#D4A373] text-[#141517]'
                                  : 'bg-[#141517] border-white/15 text-[#B8BCC2] hover:border-[#D4A373]/60'
                              }`}
                            >
                              {f.etiqueta} ({f.subtitulo})
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-[#B8BCC2] leading-relaxed">
                        Incluye la ilustración de tu arquetipo, las 4 cartas que elegiste, referencia cultural, frase de autor y datos de contacto de {nombreArtistaDestino}. Lista para compartir en redes.
                      </p>
                      {vistaPreviaPapiro?.tipo === 'hoja1' && (
                        <div className="pt-2 space-y-2">
                          <img
                            src={vistaPreviaPapiro.url}
                            alt="Vista previa de tu Cédula de Arquetipo en papiro ilustrado"
                            className="w-full max-w-[340px] mx-auto rounded-[4px] border border-[#D4A373]/50 shadow-[0_12px_28px_rgba(0,0,0,0.5)] block"
                          />
                          <div className="text-center">
                            <button
                              type="button"
                              onClick={() => setVistaPreviaPapiro(null)}
                              className="text-[11px] text-[#B8BCC2] hover:text-[#F5F5F3] underline"
                            >
                              Ocultar vista previa
                            </button>
                          </div>
                        </div>
                      )}
                      {avisoImagen && (
                        <p className="text-[11px] text-[#4ADE80] font-medium">
                          {avisoImagen}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                        <div className="text-xs font-heading uppercase tracking-wider text-[#D4A373]">
                          {whatsappRitualEnviado
                            ? `WhatsApp listo para ${nombreArtistaDestino}`
                            : 'Envía tu cédula a tu WhatsApp o escríbenos'}
                        </div>
                        {ritualGuardado?.codigoCita && (
                          <div className="text-[11px] text-[#B8BCC2]">
                            Código de cita: {ritualGuardado.codigoCita}
                          </div>
                        )}
                      </div>

                      <p className="text-xs text-[#F4F1EA]/85 leading-relaxed">
                        Guarda tu resultado en tu propio WhatsApp junto con el contacto de{' '}
                        <strong className="text-[#F5F5F3]">{nombreArtistaDestino}</strong>, o escríbele directamente cuando quieras seguir con tu diseño personalizado.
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
                        className="px-4 py-2.5 bg-[#D4A373] hover:bg-[#C69362] text-[#141517] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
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
                        className="px-4 py-2.5 border border-[#4ADE80]/45 bg-[#14532D]/50 hover:bg-[#14532D]/75 text-xs font-semibold text-[#DCFCE7] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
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
                        className="px-4 py-2 border border-white/25 bg-white/10 hover:bg-white/20 text-xs font-semibold text-[#F5F5F3] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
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
                        className="px-4 py-2 border border-white/20 bg-transparent hover:bg-white/10 text-xs font-medium text-[#F5F5F3] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        {resumenCopiado ? (
                          <>
                            <Check className="w-4 h-4 text-[#4ADE80]" aria-hidden="true" />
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
                        className="px-4 py-2 border border-white/20 bg-transparent hover:bg-white/10 text-xs font-medium text-[#F5F5F3] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Download className="w-4 h-4" aria-hidden="true" />
                        Descargar .txt
                      </DinkyMotionButton>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="text-xs text-[#B8BCC2]">
                      Perfil:{' '}
                      <strong className="text-[#F5F5F3] font-medium">
                        {correo.trim().toLowerCase() || 'invitado'}
                      </strong>
                      {ritualGuardado?.codigoCita && (
                        <>
                          {' '}· Código:{' '}
                          <span className="font-mono text-[#D4A373] font-semibold">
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
                        className="px-5 py-3 border border-white/25 text-xs sm:text-sm font-medium text-[#F5F5F3] hover:bg-white/10 rounded-[4px] transition-colors whitespace-nowrap disabled:opacity-60"
                      >
                        Solo quería descubrir
                      </DinkyMotionButton>

                      <DinkyMotionButton
                        type="button"
                        onClick={handleAgendarConArquetipo}
                        className="px-6 py-3 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-sm font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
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
        ) : (
          <motion.section
            key="cita-form"
            {...screenMotionProps}
            className="dinky-paper-sheet p-6 sm:p-8 space-y-8"
          >
            <BinderClip align="right" />
            <div className="border-b border-[#181818]/15 pb-5">
              <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-[#181818]">
                Solicitud de cita — {BRAND_CONFIG.nombreEstudio}
              </h1>
              <p className="text-sm text-[#55534D] mt-1.5">
                Completa tus datos personales, información de bioseguridad y detalles de tu idea para coordinar tu sesión.
              </p>
            </div>

            {tieneDescubrimientoPreseleccionado && resultadoDescubrimiento && (
              <div className="p-5 dinky-paper-inset space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#E5E3DD] pb-3">
                  <div>
                    <div className="text-xs text-[#5C5B57]">
                      Arquetipo descubierto preseleccionado
                    </div>
                    <div className="text-base font-bold text-[#9E2A2B] mt-0.5">
                      {resultadoDescubrimiento.Arquetipo} ·{' '}
                      <span className="text-[#141413] font-medium text-sm">
                        {resultadoDescubrimiento.Estilo_recomendado}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      entrarABloqueRitual(1, true);
                    }}
                    className="text-xs font-medium text-[#5C5B57] hover:text-[#141413] self-start sm:self-auto whitespace-nowrap"
                  >
                    Modificar bloques
                  </button>
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <dt className="text-[#5C5B57]">Bloque I</dt>
                    <dd className="font-medium text-[#141413] mt-0.5">{bloqueI}</dd>
                  </div>
                  <div>
                    <dt className="text-[#5C5B57]">Bloque II</dt>
                    <dd className="font-medium text-[#141413] mt-0.5">{bloqueII}</dd>
                  </div>
                  <div>
                    <dt className="text-[#5C5B57]">Bloque III</dt>
                    <dd className="font-medium text-[#141413] mt-0.5">
                      {bloqueIII}
                      {matizIII ? ` (${matizIII})` : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#5C5B57]">Bloque IV</dt>
                    <dd className="font-medium text-[#141413] mt-0.5">{bloqueIV}</dd>
                  </div>
                </dl>

                <div className="pt-3 border-t border-[#181818]/10 flex items-start gap-2 text-xs text-[#166534]">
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
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#55534D]">
                <span className="font-heading uppercase tracking-wider font-semibold text-[#181818]">
                  Sección {pasoCita} de 3 · {TITULOS_PASO_CITA[pasoCita]}
                </span>
                <span className="font-mono tabular-nums">
                  {Math.round((pasoCita / 3) * 100)}%
                </span>
              </div>
              <div
                className="w-full h-1.5 bg-[#181818]/15 rounded-full overflow-hidden"
                aria-hidden="true"
              >
                <div
                  className="h-full bg-[#9E2A2B] transition-all duration-300"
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
                        ? 'border-[#9E2A2B] bg-[#9E2A2B] text-[#F5F5F3] font-semibold'
                        : num < pasoCita
                          ? 'border-[#181818]/25 bg-[#F4F1EA] text-[#181818] hover:bg-white cursor-pointer'
                          : 'border-[#181818]/10 bg-transparent text-[#55534D]/60 cursor-default'
                    }`}
                  >
                    {num}. {TITULOS_PASO_CITA[num]}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#55534D]">
                <span>
                  {borradorRetomado
                    ? 'Solicitud retomada. Tu avance se guarda automáticamente en este navegador.'
                    : 'Reserva rápida en 3 pasos. Bioseguridad, cédula, consentimiento y firma se completan en consulta.'}
                </span>
                {(borradorDisponible || borradorRetomado) && (
                  <button
                    type="button"
                    onClick={() => descartarBorradorCita(true)}
                    className="font-medium text-[#55534D] hover:text-[#9E2A2B] underline underline-offset-4 whitespace-nowrap"
                  >
                    Descartar
                  </button>
                )}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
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
                  <h2 className="font-heading text-base font-semibold uppercase tracking-wider text-[#181818] border-b border-[#181818]/15 pb-2">
                    Sección 1: Datos de contacto
                  </h2>

                  {hayCamposConocidos && (
                    <div className="p-4 dinky-paper-inset rounded-[4px] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-semibold text-[#181818]">
                          Datos conocidos prellenados desde tu ficha
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setEditarDatosConocidos((prev) => !prev)
                          }
                          className="text-xs font-medium text-[#9E2A2B] hover:underline underline-offset-4 whitespace-nowrap"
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
                                <dt className="text-[#55534D]">{item.etiqueta}</dt>
                                <dd className="font-medium text-[#181818] break-words">
                                  {item.valor}
                                </dd>
                              </div>
                            ))}
                          </dl>
                          <p className="text-[11px] text-[#55534D]">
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
                    <label className="block text-sm font-medium text-[#181818] mb-1.5">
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
                    <label className="block text-sm font-medium text-[#181818] mb-1.5">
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
                    <label className="block text-sm font-medium text-[#181818] mb-1.5">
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
                      <legend className="block text-sm font-medium text-[#181818] mb-2">
                        4. ¿Eres mayor de 18 años? *
                      </legend>
                      <div className="flex flex-wrap gap-3">
                        {SI_NO_OPCIONES.map((op) => (
                          <label
                            key={op}
                            className={`px-4 py-2 border rounded-[4px] text-sm cursor-pointer transition-colors flex items-center gap-2 ${
                              mayorDeEdad === op
                                ? 'border-[#181818] bg-[#E6DEC8] font-medium text-[#181818]'
                                : 'border-[#181818]/20 bg-[#F4F1EA] text-[#55534D] hover:border-[#181818]/50'
                            }`}
                          >
                            <input
                              type="radio"
                              name="mayorDeEdad"
                              value={op}
                              checked={mayorDeEdad === op}
                              onChange={(e) => setMayorDeEdad(e.target.value)}
                              className="accent-[#9E2A2B]"
                            />
                            <span>{op}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    )}

                    {!ocultarConocido('edad') && (
                    <div>
                      <label className="block text-sm font-medium text-[#181818] mb-1.5">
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
                      className="p-3.5 bg-[#FFFBEB] border border-[#D97706] rounded-[4px] text-xs text-[#92400E]"
                    >
                      Si eres menor de edad, los datos, foto de cédula y firma del representante legal se completarán presencialmente el día de la consulta.
                    </div>
                  )}
                </div>
                );
              })()}

              {pasoCita === 2 && (
                <div className="space-y-5">
                  <h2 className="font-heading text-base font-semibold uppercase tracking-wider text-[#181818] border-b border-[#181818]/15 pb-2">
                    Sección 2: Pre-cita
                  </h2>

                  {(resumenRecurrente || tieneDescubrimientoPreseleccionado) && (
                    <div className="p-3.5 dinky-paper-inset rounded-[4px] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#181818]">
                        Contacto listo: <strong>{nombre}</strong> · {correo}
                        {telefono.trim() ? ` · ${formatearTelefono(telefono)}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPasoCita(1)}
                        className="text-[#9E2A2B] font-medium hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        Editar contacto
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[#181818] mb-1.5">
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
                      labelClassName="block text-sm font-medium text-[#181818] mb-1.5"
                      selectClassName="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                      inputClassName="dinky-input-paper w-full px-3.5 py-2.5 text-sm mt-2"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#181818] mb-1.5">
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

                  <p className="text-[11px] text-[#55534D]">
                    Estilo, color, nivel de detalle, referencias y observaciones los conversamos y registramos el día de tu consulta.
                  </p>
                </div>
              )}

              {pasoCita === 3 && (
                <div className="space-y-5">
                  <div className="border-b border-[#181818]/15 pb-2">
                    <h2 className="font-heading text-base font-semibold uppercase tracking-wider text-[#181818]">
                      Sección 3: Presupuesto
                    </h2>
                    <p className="text-xs text-[#55534D] mt-1">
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
                              ? 'border-[#9E2A2B] bg-white text-[#181818] shadow-[0_8px_18px_rgba(158,42,43,0.16)]'
                              : 'border-[#181818]/20 bg-[#F4F1EA] text-[#55534D] hover:border-[#C87D55] hover:text-[#181818]'
                          }`}
                        >
                          <div className="font-semibold text-sm font-mono tabular-nums text-[#181818]">
                            {op}
                          </div>
                        </DinkyMotionButton>
                      );
                    })}
                  </div>

                  <div className="p-4 dinky-paper-inset rounded-[4px] space-y-2 text-xs">
                    <div className="font-heading uppercase tracking-wider font-semibold text-[#181818]">
                      Resumen rápido de tu solicitud
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <dt className="text-[#55534D]">Contacto</dt>
                        <dd className="font-medium text-[#181818]">
                          {nombre} · {formatearTelefono(telefono)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#55534D]">Fecha y zona</dt>
                        <dd className="font-medium text-[#181818]">
                          {fechaTentativa} · {piezasCita[0]?.Zona || zonaCuerpo}
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-[#55534D]">Idea</dt>
                        <dd className="font-medium text-[#181818]">{ideaFrase}</dd>
                      </div>
                    </dl>
                    <p className="text-[11px] text-[#55534D] pt-1 border-t border-[#181818]/10">
                      Bioseguridad, consentimiento legal, foto de cédula y firma digital se completarán presencialmente el día de tu cita.
                    </p>
                  </div>
                </div>
              )}

              {error && (
                <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[#181818]/15">
                {pasoCita > 1 ? (
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setError(null);
                      setPasoCita((prev) => (prev - 1) as PasoCitaNumero);
                    }}
                    className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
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
                    className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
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
                    className="px-6 py-2.5 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    Siguiente
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </DinkyMotionButton>
                ) : (
                  <DinkyMotionButton
                    type="submit"
                    disabled={enviando}
                    className="px-6 py-3 bg-[#9E2A2B] text-[#F5F5F3] text-sm font-semibold rounded-[4px] hover:bg-[#822223] disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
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
        )}
        </AnimatePresence>

        {modalSalirRitualAbierto && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="salir-ritual-titulo"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#141517]/75 backdrop-blur-sm p-4"
          >
            <div className="dinky-paper-sheet max-w-md w-full p-6 space-y-4">
              <BinderClip align="right" />
              <h2
                id="salir-ritual-titulo"
                className="font-heading text-base font-semibold uppercase tracking-wide text-[#181818]"
              >
                ¿Salir del ritual? Perderás las respuestas que ya elegiste.
              </h2>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <DinkyMotionButton
                  type="button"
                  onClick={() => setModalSalirRitualAbierto(false)}
                  className="px-4 py-2 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                >
                  Cancelar
                </DinkyMotionButton>
                <DinkyMotionButton
                  type="button"
                  onClick={confirmarSalirRitual}
                  className="px-4 py-2 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap"
                >
                  Salir
                </DinkyMotionButton>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
};
