import { BRAND_CONFIG } from '../config/marca';

export function normalizarCodigoInvitacion(raw: string): string {
  const limpio = (raw ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return limpio;
}

export function esCodigoInvitacionValido(raw: string): boolean {
  const limpio = (raw ?? '').trim();
  return (
    limpio.length >= 3 &&
    limpio.length <= 48 &&
    /^[a-zA-Z0-9_-]+$/.test(limpio)
  );
}

export function generarCodigoInvitacionParaArtista(
  nombre: string,
  uid: string,
): string {
  const baseNombre = normalizarCodigoInvitacion(nombre).slice(0, 24) || 'artista';
  const sufijoUid = (uid ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(-6);
  const candidato = sufijoUid ? `${baseNombre}-${sufijoUid}` : baseNombre;
  const final = candidato.slice(0, 48);
  return esCodigoInvitacionValido(final) ? final : BRAND_CONFIG.prefijoArchivo.toLowerCase();
}

export function leerCodigoInvitacionUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    const directo = (
      params.get('invitacion') ??
      params.get('inv') ??
      ''
    ).trim();
    return esCodigoInvitacionValido(directo) ? directo : '';
  } catch {
    return '';
  }
}

export function esUrlEnModoInvitado(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (leerCodigoInvitacionUrl()) return true;
    const modo = (params.get('modo') ?? '').trim().toLowerCase();
    return modo === 'invitado';
  } catch {
    return false;
  }
}

export function construirUrlInvitacion(codigo: string): string {
  const limpio = (codigo ?? '').trim();
  if (typeof window === 'undefined') {
    return `?invitacion=${encodeURIComponent(limpio)}`;
  }
  const base = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({ invitacion: limpio });
  return `${base}?${params.toString()}`;
}

export function construirEnlaceWhatsAppInvitacion(opts: {
  codigo: string;
  nombrePublico: string;
  nombreEstudio?: string;
  telefonoDestino?: string;
}): string {
  const url = construirUrlInvitacion(opts.codigo);
  const estudio = (opts.nombreEstudio || BRAND_CONFIG.nombreEstudio).trim();
  const nombre = (opts.nombrePublico || estudio).trim();
  const mensaje = [
    `Hola, te comparto mi enlace personal en ${estudio} (${nombre}).`,
    '',
    'Desde aquí puedes descubrir tu arquetipo con el ritual de cartas y agendar tu cita conmigo directamente (sin crear cuenta):',
    url,
  ].join('\n');
  const digitos = (opts.telefonoDestino ?? '').replace(/[^\d]/g, '');
  return digitos
    ? `https://wa.me/${digitos}?text=${encodeURIComponent(mensaje)}`
    : `https://wa.me/?text=${encodeURIComponent(mensaje)}`;
}
