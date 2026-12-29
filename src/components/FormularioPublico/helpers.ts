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


export function esErrorPermisoCliente(err: unknown): boolean {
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

export function formatearMensajeErrorPublico(err: unknown, fallback: string): string {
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

export type ModoPublico =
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

export interface PiezaDraftPublica {
  id: string;
  Zona: string;
  Tamaño: string;
  Bloque_I: string;
  Bloque_II: string;
  Bloque_III: string;
  Bloque_IV: string;
  editarBloques: boolean;
}

export const TITULOS_PASO_CITA: Record<1 | 2 | 3, string> = {
  1: 'Datos de contacto',
  2: 'Pre-cita',
  3: 'Presupuesto',
};

export function crearPiezaDraftVacia(prefill?: {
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

export const MENSAJE_DESPEDIDA_ARQUETIPO =
  'Gracias por descubrir tu arquetipo. Si algún día quieres agendar tu cita, aquí estaremos.';

export type NumeroBloqueRitual = 1 | 2 | 3 | 4;

export function normalizarNumeroBloque(paso: number): NumeroBloqueRitual {
  if (paso <= 1) return 1;
  if (paso === 2) return 2;
  if (paso === 3) return 3;
  return 4;
}

export function obtenerOpcionesBaseBloque(
  paso: NumeroBloqueRitual,
): readonly string[] {
  if (paso === 1) return BLOQUE_I_OPCIONES;
  if (paso === 2) return BLOQUE_II_OPCIONES;
  if (paso === 3) return BLOQUE_III_OPCIONES;
  return BLOQUE_IV_OPCIONES;
}

export function barajarOpcionesBloque(opciones: readonly string[]): string[] {
  const copia = [...opciones];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copia[i];
    copia[i] = copia[j];
    copia[j] = tmp;
  }
  return copia;
}

export function crearOrdenInicialBloques(): Record<NumeroBloqueRitual, string[]> {
  return {
    1: barajarOpcionesBloque(BLOQUE_I_OPCIONES),
    2: barajarOpcionesBloque(BLOQUE_II_OPCIONES),
    3: barajarOpcionesBloque(BLOQUE_III_OPCIONES),
    4: barajarOpcionesBloque(BLOQUE_IV_OPCIONES),
  };
}

export interface FormularioPublicoViewProps {
  onIrAAccesoTatuador: () => void;
  onIrAFaq?: () => void;
  invitacionCodigoInicial?: string;
  esModoInvitado?: boolean;
}

export function leerParametrosMiCitaUrl(): {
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

export function leerPromoSlugUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const pathMatch = window.location.pathname.match(/^\/promo\/([^/?#]+)\/?$/i);
    if (pathMatch && pathMatch[1]) {
      return decodeURIComponent(pathMatch[1])
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 64);
    }
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get('promo') ?? params.get('oferta') ?? '').trim();
    if (!raw) return '';
    return raw
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64);
  } catch {
    return '';
  }
}

export function limpiarParametrosUrl() {
  if (typeof window === 'undefined') return;
  try {
    const esPromoPath = /^\/promo\//i.test(window.location.pathname);
    if (!window.location.search && !esPromoPath) return;
    const actuales = new URLSearchParams(window.location.search);
    const conservados = new URLSearchParams();
    for (const clave of ['invitacion', 'inv', 'modo']) {
      const val = actuales.get(clave);
      if (val) conservados.set(clave, val);
    }
    const search = conservados.toString();
    const basePath = esPromoPath ? '/' : window.location.pathname;
    window.history.replaceState(
      null,
      '',
      `${basePath}${search ? `?${search}` : ''}${window.location.hash}`,
    );
  } catch {
    // Ignorar si history.replaceState no está disponible
  }
}

export const RITUAL_COMPLETADO_STORAGE_KEY = 'dinky_ritual_completado_v1';

export function leerRitualCompletadoLocal(): boolean {
  try {
    return window.localStorage.getItem(RITUAL_COMPLETADO_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function marcarRitualCompletadoLocal(): void {
  try {
    window.localStorage.setItem(RITUAL_COMPLETADO_STORAGE_KEY, '1');
  } catch {
    // Ignorar si localStorage no está disponible
  }
}

export const BORRADOR_CITA_STORAGE_KEY_PREFIX = 'dinky_borrador_flujo_v2_';
export const BORRADOR_CITA_LEGACY_KEY = 'dinky_borrador_cita_v1';
export const ENVIO_ACTIVO_STORAGE_KEY_PREFIX = 'dinky_envio_activo_v1_';
export const BORRADOR_CITA_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function obtenerClaveBorrador(invitacionCodigo?: string): string {
  const sufijo = (invitacionCodigo ?? '').trim().toLowerCase() || 'general';
  return `${BORRADOR_CITA_STORAGE_KEY_PREFIX}${sufijo}`;
}

export function obtenerClaveEnvioActivo(invitacionCodigo?: string): string {
  const sufijo = (invitacionCodigo ?? '').trim().toLowerCase() || 'general';
  return `${ENVIO_ACTIVO_STORAGE_KEY_PREFIX}${sufijo}`;
}

export function leerIdEnvioActivoLocal(invitacionCodigo?: string): string {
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

export function guardarIdEnvioActivoLocal(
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

export function limpiarIdEnvioActivoLocal(invitacionCodigo?: string): void {
  try {
    window.localStorage.removeItem(obtenerClaveEnvioActivo(invitacionCodigo));
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function obtenerOCrearIdEnvioActivo(invitacionCodigo?: string): string {
  const existente = leerIdEnvioActivoLocal(invitacionCodigo);
  if (existente) return existente;
  const nuevo = generarIdEnvioInvitacion();
  guardarIdEnvioActivoLocal(nuevo, invitacionCodigo);
  return nuevo;
}

export type PasoCitaNumero = 1 | 2 | 3;
export type CampoPersonalConocido =
  | 'nombre'
  | 'correo'
  | 'mayorDeEdad'
  | 'edad'
  | 'telefono'
  | 'cedula'
  | 'genero'
  | 'canalCaptacion'
  | 'alergias';

export interface BorradorCitaLocal {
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

export const MODOS_RETOMABLES: ModoPublico[] = [
  'descubrimiento_bloques',
  'descubrimiento_verbalizacion',
  'descubrimiento_datos',
  'descubrimiento_filtro',
  'descubrimiento_revelacion',
  'cita',
];

export function leerBorradorCitaLocal(invitacionCodigo?: string): BorradorCitaLocal | null {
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

export function guardarBorradorCitaLocal(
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

export function limpiarBorradorCitaLocal(invitacionCodigo?: string): void {
  try {
    window.localStorage.removeItem(obtenerClaveBorrador(invitacionCodigo));
    if (!invitacionCodigo) {
      window.localStorage.removeItem(BORRADOR_CITA_LEGACY_KEY);
    }
  } catch {
    // Ignorar si localStorage no está disponible
  }
}

export function esArquetipoAnteriorValido(valor?: string | null): boolean {
  const limpio = (valor ?? '').trim();
  return Boolean(limpio && limpio !== 'No definido' && limpio !== 'Por definir');
}

export function describirProgresoBorrador(borrador: BorradorCitaLocal): string {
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

