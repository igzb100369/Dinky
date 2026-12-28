import { BRAND_CONFIG } from '../config/marca';
import { translateNow } from '../i18n';
import type {
  MarcaCalidadRitual,
  OrigenesRitual,
  PiezaSesion,
  VerbalizacionGuiada,
} from '../types/dinky';
import { construirUrlInvitacion, normalizarCodigoInvitacion } from './invitacionUrl';
import {
  actualizarVerbalizacionEnNotas,
  calcularSintesisPublica,
} from './verbalizacion';

export const DINKY_EXPORT_VERSION = 'DINKY-EXP-V1' as const;
const EXPORT_MARKER_OPEN = '[DINKY-DATA:';
const EXPORT_MARKER_CLOSE = ']';
export const REF_NOTA_PREFIX = '[DINKY-REF:';

export function generarIdEnvioInvitacion(): string {
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const longitud = 12;
  let sufijo = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(longitud);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < longitud; i += 1) {
      sufijo += alfabeto[bytes[i] % alfabeto.length];
    }
  } else {
    for (let i = 0; i < longitud; i += 1) {
      sufijo += alfabeto[Math.floor(Math.random() * alfabeto.length)];
    }
  }
  return `SOL-${sufijo}`;
}

export function extraerIdEnvioDeNotas(notas?: string): string {
  if (!notas) return '';
  const match = notas.match(/\[DINKY-REF:([A-Z0-9_-]{4,24})\]/i);
  return match ? match[1].toUpperCase() : '';
}

export interface PaqueteInvitacionCliente {
  nombre: string;
  correo: string;
  telefono: string;
  edad: string;
  mayorDeEdad: boolean | null;
  alergias: string;
  yaTatuado: string;
  cantidadTatuajes: string;
  modificaciones: string;
  estiloInteres: string;
  estiloInteresOtro: string;
  tamanoIdeal: string;
}

export interface PaqueteInvitacionRitual {
  bloqueI: string;
  bloqueII: string;
  bloqueIII: string;
  bloqueIV: string;
  matizIII: string;
  intento1: string;
  intento2: string;
  categoria: string;
  sintesis: string;
  origenes?: OrigenesRitual;
  calidad?: MarcaCalidadRitual | '';
}

export interface PaqueteInvitacionDiagnostico {
  arquetipo: string;
  estilo: string;
  tamano: string;
  sesiones: string;
  presupuesto: string;
  fraseAutor: string;
}

export interface PaqueteInvitacionCita {
  fechaTentativa: string;
  zona: string;
  idea: string;
  rangoPresupuesto: string;
  observaciones: string;
  estiloDeseado: string;
  colorDeseado: string;
  nivelDetalleDeseado: string;
  piezas?: Array<{
    zona: string;
    tamano: string;
    estilo: string;
    descripcion: string;
  }>;
}

export interface PaqueteInvitacionDinky {
  version: typeof DINKY_EXPORT_VERSION;
  idEnvio?: string;
  actualizacion?: boolean;
  creadoEn: string;
  tipo: 'arquetipo' | 'cita';
  invitacion: {
    codigo: string;
    artistaId: string;
    artistaNombre: string;
  };
  cliente: PaqueteInvitacionCliente;
  ritual: PaqueteInvitacionRitual;
  diagnostico: PaqueteInvitacionDiagnostico | null;
  cita: PaqueteInvitacionCita;
}

function recortarTexto(valor: unknown, max: number): string {
  if (typeof valor !== 'string') return '';
  return valor.trim().slice(0, max);
}

function limpiarUrlDatos(valor: string): string {
  if (!valor) return '';
  return valor.trim().toLowerCase().startsWith('data:') ? '' : valor.trim();
}

function fnv1aHex(texto: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < texto.length; i += 1) {
    hash ^= texto.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function utf8ToBase64Url(texto: string): string {
  const bytes = new TextEncoder().encode(texto);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUtf8(b64url: string): string {
  const limpio = b64url.replace(/\s+/g, '');
  if (!/^[A-Za-z0-9\-_]+$/.test(limpio)) {
    throw new Error('Formato de bloque inválido.');
  }
  const padLen = (4 - (limpio.length % 4)) % 4;
  const b64 = limpio.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  if (typeof atob === 'function') {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
  return Buffer.from(b64, 'base64').toString('utf8');
}

export function construirPaqueteInvitacion(input: {
  tipo: 'arquetipo' | 'cita';
  idEnvio?: string;
  actualizacion?: boolean;
  invitacionCodigo?: string;
  artistaId?: string;
  artistaNombre?: string;
  nombre?: string;
  correo?: string;
  telefono?: string;
  edad?: string;
  mayorDeEdad?: boolean | null;
  alergias?: string;
  yaTatuado?: string;
  cantidadTatuajes?: string;
  modificaciones?: string;
  estiloInteres?: string;
  estiloInteresOtro?: string;
  tamanoIdeal?: string;
  bloqueI?: string;
  bloqueII?: string;
  bloqueIII?: string;
  bloqueIV?: string;
  matizIII?: string;
  intento1?: string;
  intento2?: string;
  categoriaVerbalizacion?: string;
  sintesisFigura?: string;
  origenesRitual?: OrigenesRitual;
  calidadResultado?: MarcaCalidadRitual | '';
  diagnostico?: {
    Arquetipo?: string;
    Estilo_recomendado?: string;
    Tamaño_recomendado?: string;
    Sesiones_recomendadas?: string | number;
    Presupuesto_estimado?: string;
    Frase_autor?: string;
  } | null;
  fechaTentativa?: string;
  zona?: string;
  idea?: string;
  rangoPresupuesto?: string;
  observaciones?: string;
  estiloDeseado?: string;
  colorDeseado?: string;
  nivelDetalleDeseado?: string;
  piezas?: PiezaSesion[];
}): PaqueteInvitacionDinky {
  const intento1 = recortarTexto(input.intento1, 240);
  const intento2 = recortarTexto(input.intento2, 240);
  const sintesis =
    recortarTexto(input.sintesisFigura, 280) ||
    calcularSintesisPublica({ intento1, intento2 });
  const diag = input.diagnostico?.Arquetipo
    ? {
        arquetipo: recortarTexto(input.diagnostico.Arquetipo, 120),
        estilo: recortarTexto(input.diagnostico.Estilo_recomendado, 120),
        tamano: recortarTexto(input.diagnostico.Tamaño_recomendado, 120),
        sesiones: recortarTexto(
          input.diagnostico.Sesiones_recomendadas !== undefined
            ? String(input.diagnostico.Sesiones_recomendadas)
            : '',
          60,
        ),
        presupuesto: recortarTexto(input.diagnostico.Presupuesto_estimado, 100),
        fraseAutor: recortarTexto(input.diagnostico.Frase_autor, 280),
      }
    : null;

  const piezasLimpias = Array.isArray(input.piezas)
    ? input.piezas
        .filter((p) => (p.Zona ?? '').trim() || (p.Tamaño ?? '').trim())
        .slice(0, 6)
        .map((p) => ({
          zona: recortarTexto(p.Zona, 100),
          tamano: recortarTexto(p.Tamaño, 60),
          estilo: recortarTexto(p.Arquetipo, 80),
          descripcion: recortarTexto(
            limpiarUrlDatos(
              [p.Sesiones_recomendadas, p.Presupuesto_estimado]
                .filter(Boolean)
                .join(' · '),
            ),
            240,
          ),
        }))
    : undefined;

  const idEnvioLimpio = recortarTexto(input.idEnvio, 24)
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');

  return {
    version: DINKY_EXPORT_VERSION,
    ...(idEnvioLimpio ? { idEnvio: idEnvioLimpio } : {}),
    ...(input.actualizacion ? { actualizacion: true } : {}),
    creadoEn: new Date().toISOString(),
    tipo: input.tipo,
    invitacion: {
      codigo: normalizarCodigoInvitacion(input.invitacionCodigo ?? ''),
      artistaId: recortarTexto(input.artistaId, 128),
      artistaNombre: recortarTexto(input.artistaNombre, 120),
    },
    cliente: {
      nombre: recortarTexto(input.nombre, 120),
      correo: recortarTexto(input.correo, 180).toLowerCase(),
      telefono: recortarTexto(input.telefono, 40),
      edad: recortarTexto(input.edad, 8),
      mayorDeEdad:
        typeof input.mayorDeEdad === 'boolean' ? input.mayorDeEdad : null,
      alergias: recortarTexto(input.alergias, 280),
      yaTatuado: recortarTexto(input.yaTatuado, 20),
      cantidadTatuajes: recortarTexto(input.cantidadTatuajes, 40),
      modificaciones: recortarTexto(input.modificaciones, 80),
      estiloInteres: recortarTexto(input.estiloInteres, 80),
      estiloInteresOtro: recortarTexto(input.estiloInteresOtro, 120),
      tamanoIdeal: recortarTexto(input.tamanoIdeal, 80),
    },
    ritual: {
      bloqueI: recortarTexto(input.bloqueI, 80),
      bloqueII: recortarTexto(input.bloqueII, 80),
      bloqueIII: recortarTexto(input.bloqueIII, 80),
      bloqueIV: recortarTexto(input.bloqueIV, 80),
      matizIII: recortarTexto(input.matizIII, 80),
      intento1,
      intento2,
      categoria: recortarTexto(input.categoriaVerbalizacion, 60),
      sintesis,
      ...(input.origenesRitual ? { origenes: input.origenesRitual } : {}),
      ...(input.calidadResultado ? { calidad: input.calidadResultado } : {}),
    },
    diagnostico: diag,
    cita: {
      fechaTentativa: recortarTexto(input.fechaTentativa, 32),
      zona: recortarTexto(input.zona, 120),
      idea: recortarTexto(limpiarUrlDatos(input.idea ?? ''), 400),
      rangoPresupuesto: recortarTexto(input.rangoPresupuesto, 100),
      observaciones: recortarTexto(
        limpiarUrlDatos(input.observaciones ?? ''),
        400,
      ),
      estiloDeseado: recortarTexto(input.estiloDeseado, 80),
      colorDeseado: recortarTexto(input.colorDeseado, 80),
      nivelDetalleDeseado: recortarTexto(input.nivelDetalleDeseado, 80),
      ...(piezasLimpias && piezasLimpias.length > 0
        ? { piezas: piezasLimpias }
        : {}),
    },
  };
}

export function codificarBloquePaqueteInvitacion(
  paquete: PaqueteInvitacionDinky,
): string {
  const json = JSON.stringify(paquete);
  const checksum = fnv1aHex(json);
  const b64 = utf8ToBase64Url(json);
  return `${EXPORT_MARKER_OPEN}${b64}.${checksum}${EXPORT_MARKER_CLOSE}`;
}

export function formatearMensajeExportInvitacion(
  paquete: PaqueteInvitacionDinky,
): string {
  const titulo =
    paquete.tipo === 'cita'
      ? paquete.actualizacion
        ? `ACTUALIZACIÓN DE SOLICITUD DE CITA — ${BRAND_CONFIG.nombreEstudio}`
        : `SOLICITUD DE CITA — ${BRAND_CONFIG.nombreEstudio}`
      : `RESULTADO DEL RITUAL — ${BRAND_CONFIG.nombreEstudio}`;
  const lineas: string[] = [titulo];

  if (paquete.idEnvio) {
    lineas.push(
      paquete.actualizacion
        ? `Ref. unificada: ${paquete.idEnvio} (actualiza mi resultado previo)`
        : `Ref. solicitud: ${paquete.idEnvio}`,
    );
  }

  if (paquete.invitacion.artistaNombre || paquete.invitacion.codigo) {
    const dest = paquete.invitacion.artistaNombre || 'Estudio general';
    const cod = paquete.invitacion.codigo ? ` (${paquete.invitacion.codigo})` : '';
    lineas.push(`Para: ${dest}${cod}`);
  }

  lineas.push('');
  if (paquete.cliente.nombre) lineas.push(`Nombre: ${paquete.cliente.nombre}`);
  if (paquete.cliente.correo) lineas.push(`Correo: ${paquete.cliente.correo}`);
  if (paquete.cliente.telefono) {
    lineas.push(`Teléfono: ${paquete.cliente.telefono}`);
  }
  if (paquete.cliente.edad) lineas.push(`Edad: ${paquete.cliente.edad}`);

  if (paquete.diagnostico?.arquetipo) {
    lineas.push('');
    lineas.push(`Arquetipo: ${paquete.diagnostico.arquetipo}`);
    if (paquete.diagnostico.estilo) {
      lineas.push(`Estilo recomendado: ${paquete.diagnostico.estilo}`);
    }
    if (paquete.diagnostico.tamano) {
      lineas.push(`Tamaño sugerido: ${paquete.diagnostico.tamano}`);
    }
    if (paquete.diagnostico.sesiones) {
      lineas.push(`Sesiones estimadas: ${paquete.diagnostico.sesiones}`);
    }
    if (paquete.diagnostico.presupuesto) {
      lineas.push(`Presupuesto estimado: ${paquete.diagnostico.presupuesto}`);
    }
  }

  const bloques = [
    paquete.ritual.bloqueI,
    paquete.ritual.bloqueII,
    paquete.ritual.bloqueIII,
    paquete.ritual.bloqueIV,
  ].filter(Boolean);
  if (bloques.length > 0) {
    lineas.push(`Cartas: ${bloques.join(' · ')}`);
  }

  if (paquete.tipo === 'cita') {
    lineas.push('');
    if (paquete.cita.fechaTentativa) {
      lineas.push(`Fecha tentativa: ${paquete.cita.fechaTentativa}`);
    }
    if (paquete.cita.zona) lineas.push(`Zona: ${paquete.cita.zona}`);
    if (paquete.cita.rangoPresupuesto) {
      lineas.push(`Presupuesto: ${paquete.cita.rangoPresupuesto}`);
    }
    if (paquete.cita.idea) lineas.push(`Idea: ${paquete.cita.idea}`);
    if (paquete.cita.piezas && paquete.cita.piezas.length > 1) {
      lineas.push(
        `Piezas: ${paquete.cita.piezas.map((p) => `${p.zona || 'Sin zona'} (${p.tamano || 'por definir'})`).join(' + ')}`,
      );
    }
  }

  if (paquete.invitacion.codigo) {
    lineas.push(`Enlace origen: ${construirUrlInvitacion(paquete.invitacion.codigo)}`);
  }

  lineas.push('');
  lineas.push(
    'Nota: si tienes fotos de referencia o documento, adjúntalos en este mismo chat.',
  );
  lineas.push(
    `--- Código para importar en ${BRAND_CONFIG.nombreCorto} (no editar) ---`,
  );
  lineas.push(codificarBloquePaqueteInvitacion(paquete));
  return lineas.join('\n');
}

export function construirEnlaceWhatsAppExport(
  paquete: PaqueteInvitacionDinky,
  whatsappDestino: string,
): string {
  const digitos = (whatsappDestino ?? '').replace(/[^\d]/g, '');
  const texto = encodeURIComponent(formatearMensajeExportInvitacion(paquete));
  return digitos
    ? `https://wa.me/${digitos}?text=${texto}`
    : `https://wa.me/?text=${texto}`;
}

export function construirEnlaceMailtoExport(
  paquete: PaqueteInvitacionDinky,
  correoDestino: string,
): string {
  const correo = (correoDestino ?? '').trim();
  const sujetoBase =
    paquete.tipo === 'cita'
      ? paquete.actualizacion
        ? translateNow('email.exportSubjectUpdate', { brand: BRAND_CONFIG.nombreCorto })
        : translateNow('email.exportSubjectQuote', { brand: BRAND_CONFIG.nombreCorto })
      : translateNow('email.exportSubjectArchetype', { brand: BRAND_CONFIG.nombreCorto });
  const ref = paquete.idEnvio ? ` [${paquete.idEnvio}]` : '';
  const nombre = paquete.cliente.nombre ? ` — ${paquete.cliente.nombre}` : '';
  const subject = encodeURIComponent(`${sujetoBase}${ref}${nombre}`);
  const body = encodeURIComponent(formatearMensajeExportInvitacion(paquete));
  return `mailto:${correo}?subject=${subject}&body=${body}`;
}

export function descargarArchivoExportInvitacion(
  paquete: PaqueteInvitacionDinky,
): void {
  const contenido = formatearMensajeExportInvitacion(paquete);
  const blob = new Blob([contenido], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const slugNombre =
    (paquete.cliente.nombre || 'invitado')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32) || 'invitado';
  const a = document.createElement('a');
  a.href = url;
  a.download = `${BRAND_CONFIG.prefijoArchivo}-${paquete.tipo}-${slugNombre}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sanitizarPaqueteParseado(raw: unknown): PaqueteInvitacionDinky {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Los datos importados no tienen el formato esperado.');
  }
  const obj = raw as Record<string, unknown>;
  if (obj.version !== DINKY_EXPORT_VERSION) {
    throw new Error('La versión del código importado no es compatible.');
  }
  const invRaw = (obj.invitacion ?? {}) as Record<string, unknown>;
  const cliRaw = (obj.cliente ?? {}) as Record<string, unknown>;
  const ritRaw = (obj.ritual ?? {}) as Record<string, unknown>;
  const diagRaw =
    obj.diagnostico && typeof obj.diagnostico === 'object'
      ? (obj.diagnostico as Record<string, unknown>)
      : null;
  const citaRaw = (obj.cita ?? {}) as Record<string, unknown>;

  const piezasRaw = Array.isArray(citaRaw.piezas)
    ? citaRaw.piezas
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .slice(0, 6)
        .map((p) => ({
          zona: recortarTexto(p.zona, 100),
          tamano: recortarTexto(p.tamano, 60),
          estilo: recortarTexto(p.estilo, 80),
          descripcion: recortarTexto(p.descripcion, 240),
        }))
    : undefined;

  const correoNorm = recortarTexto(cliRaw.correo, 180).toLowerCase();
  const idEnvioLimpio = recortarTexto(obj.idEnvio, 24)
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
  const paquete: PaqueteInvitacionDinky = {
    version: DINKY_EXPORT_VERSION,
    ...(idEnvioLimpio ? { idEnvio: idEnvioLimpio } : {}),
    ...(obj.actualizacion === true ? { actualizacion: true } : {}),
    creadoEn: recortarTexto(obj.creadoEn, 64) || new Date().toISOString(),
    tipo: obj.tipo === 'cita' ? 'cita' : 'arquetipo',
    invitacion: {
      codigo: normalizarCodigoInvitacion(String(invRaw.codigo ?? '')),
      artistaId: recortarTexto(invRaw.artistaId, 128),
      artistaNombre: recortarTexto(invRaw.artistaNombre, 120),
    },
    cliente: {
      nombre: recortarTexto(cliRaw.nombre, 120),
      correo: correoNorm,
      telefono: recortarTexto(cliRaw.telefono, 40),
      edad: recortarTexto(cliRaw.edad, 8),
      mayorDeEdad:
        typeof cliRaw.mayorDeEdad === 'boolean' ? cliRaw.mayorDeEdad : null,
      alergias: recortarTexto(cliRaw.alergias, 280),
      yaTatuado: recortarTexto(cliRaw.yaTatuado, 20),
      cantidadTatuajes: recortarTexto(cliRaw.cantidadTatuajes, 40),
      modificaciones: recortarTexto(cliRaw.modificaciones, 80),
      estiloInteres: recortarTexto(cliRaw.estiloInteres, 80),
      estiloInteresOtro: recortarTexto(cliRaw.estiloInteresOtro, 120),
      tamanoIdeal: recortarTexto(cliRaw.tamanoIdeal, 80),
    },
    ritual: {
      bloqueI: recortarTexto(ritRaw.bloqueI, 80),
      bloqueII: recortarTexto(ritRaw.bloqueII, 80),
      bloqueIII: recortarTexto(ritRaw.bloqueIII, 80),
      bloqueIV: recortarTexto(ritRaw.bloqueIV, 80),
      matizIII: recortarTexto(ritRaw.matizIII, 80),
      intento1: recortarTexto(ritRaw.intento1, 240),
      intento2: recortarTexto(ritRaw.intento2, 240),
      categoria: recortarTexto(ritRaw.categoria, 60),
      sintesis: recortarTexto(ritRaw.sintesis, 280),
      ...(ritRaw.origenes && typeof ritRaw.origenes === 'object'
        ? { origenes: ritRaw.origenes as OrigenesRitual }
        : {}),
      ...(typeof ritRaw.calidad === 'string' && ritRaw.calidad
        ? { calidad: ritRaw.calidad as MarcaCalidadRitual }
        : {}),
    },
    diagnostico: diagRaw
      ? {
          arquetipo: recortarTexto(diagRaw.arquetipo, 120),
          estilo: recortarTexto(diagRaw.estilo, 120),
          tamano: recortarTexto(diagRaw.tamano, 120),
          sesiones: recortarTexto(diagRaw.sesiones, 60),
          presupuesto: recortarTexto(diagRaw.presupuesto, 100),
          fraseAutor: recortarTexto(diagRaw.fraseAutor, 280),
        }
      : null,
    cita: {
      fechaTentativa: recortarTexto(citaRaw.fechaTentativa, 32),
      zona: recortarTexto(citaRaw.zona, 120),
      idea: recortarTexto(citaRaw.idea, 400),
      rangoPresupuesto: recortarTexto(citaRaw.rangoPresupuesto, 100),
      observaciones: recortarTexto(citaRaw.observaciones, 400),
      estiloDeseado: recortarTexto(citaRaw.estiloDeseado, 80),
      colorDeseado: recortarTexto(citaRaw.colorDeseado, 80),
      nivelDetalleDeseado: recortarTexto(citaRaw.nivelDetalleDeseado, 80),
      ...(piezasRaw && piezasRaw.length > 0 ? { piezas: piezasRaw } : {}),
    },
  };

  if (!paquete.cliente.correo && !paquete.cliente.nombre && !paquete.ritual.bloqueI) {
    throw new Error('El paquete importado no contiene datos del cliente ni del ritual.');
  }
  return paquete;
}

export type ResultadoParseoInvitacion =
  | { ok: true; paquete: PaqueteInvitacionDinky }
  | { ok: false; error: string };

export function parsearPaqueteInvitacion(
  textoEntrada: string,
): ResultadoParseoInvitacion {
  const texto = (textoEntrada ?? '').trim();
  if (!texto) {
    return {
      ok: false,
      error: 'Pega el mensaje recibido por WhatsApp/correo o sube el archivo exportado.',
    };
  }

  try {
    const idxInicio = texto.indexOf(EXPORT_MARKER_OPEN);
    if (idxInicio !== -1) {
      const idxFin = texto.indexOf(
        EXPORT_MARKER_CLOSE,
        idxInicio + EXPORT_MARKER_OPEN.length,
      );
      if (idxFin === -1) {
        return {
          ok: false,
          error:
            'El código [DINKY-DATA:...] parece incompleto o cortado. Pide el archivo .txt o copia el mensaje completo.',
        };
      }
      const cuerpo = texto
        .slice(idxInicio + EXPORT_MARKER_OPEN.length, idxFin)
        .replace(/\s+/g, '');
      const ultimoPunto = cuerpo.lastIndexOf('.');
      if (ultimoPunto <= 0) {
        return {
          ok: false,
          error: 'El código [DINKY-DATA:...] no incluye su firma de verificación.',
        };
      }
      const b64 = cuerpo.slice(0, ultimoPunto);
      const checksumEsperado = cuerpo.slice(ultimoPunto + 1).toLowerCase();
      const jsonStr = base64UrlToUtf8(b64);
      const checksumActual = fnv1aHex(jsonStr);
      if (checksumEsperado !== checksumActual) {
        return {
          ok: false,
          error:
            'El código parece haber sido alterado o truncado. Asegúrate de copiarlo entero sin editarlo.',
        };
      }
      const parsed = JSON.parse(jsonStr) as unknown;
      return { ok: true, paquete: sanitizarPaqueteParseado(parsed) };
    }

    // Fallback: raw JSON file
    if (texto.startsWith('{') && texto.endsWith('}')) {
      const parsed = JSON.parse(texto) as unknown;
      return { ok: true, paquete: sanitizarPaqueteParseado(parsed) };
    }

    return {
      ok: false,
      error:
        'No se encontró el bloque [DINKY-DATA:...] en el texto. Copia el mensaje completo enviado por el cliente.',
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'No pudimos leer los datos importados.',
    };
  }
}

export function formatearNotasParaSesionImportada(
  paquete: PaqueteInvitacionDinky,
): string {
  const lineas: string[] = [
    paquete.actualizacion
      ? `Actualización importada desde ${paquete.tipo === 'cita' ? 'solicitud de cita' : 'ritual'} (${paquete.invitacion.codigo || 'directo'}).`
      : `Importado desde ${paquete.tipo === 'cita' ? 'solicitud de cita' : 'ritual'} (${paquete.invitacion.codigo || 'directo'}).`,
  ];
  if (paquete.idEnvio) {
    lineas.push(`${REF_NOTA_PREFIX}${paquete.idEnvio}]`);
  }
  if (paquete.invitacion.artistaNombre) {
    lineas.push(`Enlace de: ${paquete.invitacion.artistaNombre}`);
  }
  if (paquete.cita.rangoPresupuesto) {
    lineas.push(`Presupuesto indicado: ${paquete.cita.rangoPresupuesto}`);
  }
  if (paquete.cita.idea) {
    lineas.push(`Idea del cliente: ${paquete.cita.idea}`);
  }
  if (paquete.cita.estiloDeseado) {
    lineas.push(`Estilo deseado: ${paquete.cita.estiloDeseado}`);
  }
  if (paquete.cita.colorDeseado) {
    lineas.push(`Color: ${paquete.cita.colorDeseado}`);
  }
  if (paquete.cita.nivelDetalleDeseado) {
    lineas.push(`Detalle: ${paquete.cita.nivelDetalleDeseado}`);
  }
  if (paquete.cita.observaciones) {
    lineas.push(`Observaciones: ${paquete.cita.observaciones}`);
  }
  const filtros = [
    paquete.cliente.yaTatuado ? `¿Ya tatuado?: ${paquete.cliente.yaTatuado}` : '',
    paquete.cliente.cantidadTatuajes
      ? `Cantidad: ${paquete.cliente.cantidadTatuajes}`
      : '',
    paquete.cliente.modificaciones
      ? `Modificaciones: ${paquete.cliente.modificaciones}`
      : '',
    paquete.cliente.estiloInteres
      ? `Interés: ${paquete.cliente.estiloInteres === 'Otro' && paquete.cliente.estiloInteresOtro ? paquete.cliente.estiloInteresOtro : paquete.cliente.estiloInteres}`
      : '',
    paquete.cliente.tamanoIdeal ? `Tamaño ideal: ${paquete.cliente.tamanoIdeal}` : '',
  ].filter(Boolean);
  if (filtros.length > 0) {
    lineas.push(`Perfil rápido: ${filtros.join(' · ')}`);
  }

  const base = lineas.join('\n');
  const verbalizacion: VerbalizacionGuiada = {
    Intento_1: paquete.ritual.intento1,
    Intento_2: paquete.ritual.intento2,
    Categoria: paquete.ritual.categoria,
    Intento_3: '',
    Intento_3_confirmacion: '',
    Sintesis_figura: paquete.ritual.sintesis,
    Confirmacion_cliente: '',
    Observaciones_verbalizacion: '',
    ...(paquete.ritual.origenes ? { Origenes: paquete.ritual.origenes } : {}),
    ...(paquete.ritual.calidad ? { Calidad_resultado: paquete.ritual.calidad } : {}),
  };

  return actualizarVerbalizacionEnNotas(base, verbalizacion);
}
