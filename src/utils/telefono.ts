// TEL.1 — Normalización y formato universal de números de teléfono con código de país

export interface InfoPaisTelefono {
  iso: string;
  nombre: string;
  prefijo: string; // ej. '+58'
  digitos: string; // ej. '58'
  ejemploLocal: string; // ej. '412 1234567'
}

export const PAISES_TELEFONO: readonly InfoPaisTelefono[] = [
  { iso: 'VE', nombre: 'Venezuela', prefijo: '+58', digitos: '58', ejemploLocal: '412 1234567' },
  { iso: 'US', nombre: 'Estados Unidos', prefijo: '+1', digitos: '1', ejemploLocal: '305 5551234' },
  { iso: 'CO', nombre: 'Colombia', prefijo: '+57', digitos: '57', ejemploLocal: '300 1234567' },
  { iso: 'MX', nombre: 'México', prefijo: '+52', digitos: '52', ejemploLocal: '55 12345678' },
  { iso: 'ES', nombre: 'España', prefijo: '+34', digitos: '34', ejemploLocal: '612 345678' },
  { iso: 'AR', nombre: 'Argentina', prefijo: '+54', digitos: '54', ejemploLocal: '11 12345678' },
  { iso: 'CL', nombre: 'Chile', prefijo: '+56', digitos: '56', ejemploLocal: '9 12345678' },
  { iso: 'PE', nombre: 'Perú', prefijo: '+51', digitos: '51', ejemploLocal: '912 345678' },
  { iso: 'EC', nombre: 'Ecuador', prefijo: '+593', digitos: '593', ejemploLocal: '99 1234567' },
  { iso: 'PA', nombre: 'Panamá', prefijo: '+507', digitos: '507', ejemploLocal: '6123 4567' },
  { iso: 'DO', nombre: 'República Dominicana', prefijo: '+1', digitos: '1', ejemploLocal: '809 5551234' },
  { iso: 'BR', nombre: 'Brasil', prefijo: '+55', digitos: '55', ejemploLocal: '11 912345678' },
  { iso: 'UY', nombre: 'Uruguay', prefijo: '+598', digitos: '598', ejemploLocal: '91 234567' },
  { iso: 'CR', nombre: 'Costa Rica', prefijo: '+506', digitos: '506', ejemploLocal: '8123 4567' },
  { iso: 'PT', nombre: 'Portugal', prefijo: '+351', digitos: '351', ejemploLocal: '912 345678' },
  { iso: 'IT', nombre: 'Italia', prefijo: '+39', digitos: '39', ejemploLocal: '312 3456789' },
] as const;

export const CODIGO_PAIS_POR_DEFECTO = 'VE';

export const MENSAJE_ERROR_TELEFONO =
  'Ingresa un número de teléfono válido con código de país (ej. +58 412 1234567).';

export function obtenerInfoPais(codigoPais?: string): InfoPaisTelefono {
  const iso = (codigoPais ?? '').trim().toUpperCase();
  return (
    PAISES_TELEFONO.find((p) => p.iso === iso || p.prefijo === iso || p.digitos === iso) ??
    PAISES_TELEFONO[0]
  );
}

/**
 * Normaliza un número de teléfono a formato "+[código][número]".
 * - Elimina espacios, guiones, paréntesis y puntos.
 * - Elimina el "0" inicial si no tiene "+".
 * - Añade el código de país por defecto si no inicia con "+".
 * - Valida entre 8 y 15 dígitos (sin contar el "+").
 * - Retorna null si el número no es válido.
 */
export function normalizarTelefono(
  telefono: string,
  codigoPais: string = CODIGO_PAIS_POR_DEFECTO,
): string | null {
  const limpio = (telefono ?? '')
    .trim()
    .replace(/[\s\-().]+/g, '');
  if (!limpio) return null;

  let conMas = limpio;
  if (conMas.startsWith('00')) {
    conMas = `+${conMas.slice(2)}`;
  }

  if (!conMas.startsWith('+')) {
    // Quitar 0 inicial(es) en números locales
    const sinCeroInicial = conMas.replace(/^0+/, '');
    if (!/^[0-9]+$/.test(sinCeroInicial)) return null;
    const pais = obtenerInfoPais(codigoPais);
    conMas = `${pais.prefijo}${sinCeroInicial}`;
  }

  if (!/^\+[0-9]+$/.test(conMas)) return null;
  const soloDigitos = conMas.slice(1);
  if (soloDigitos.length < 8 || soloDigitos.length > 15) return null;

  return conMas;
}

/**
 * Valida un campo de teléfono opcional:
 * - Si está vacío, retorna { valido: true, valor: '' }.
 * - Si tiene texto, lo normaliza y retorna { valido: false, error } si es inválido.
 */
export function validarTelefonoOpcional(
  telefono: string,
  codigoPais: string = CODIGO_PAIS_POR_DEFECTO,
): { valido: boolean; valor: string; error?: string } {
  const raw = (telefono ?? '').trim();
  if (!raw) {
    return { valido: true, valor: '' };
  }
  const normalizado = normalizarTelefono(raw, codigoPais);
  if (!normalizado) {
    return { valido: false, valor: raw, error: MENSAJE_ERROR_TELEFONO };
  }
  return { valido: true, valor: normalizado };
}

/**
 * Da formato legible "+58 412 1234567" a un número guardado o ingresado.
 */
export function formatearTelefono(
  telefono: string | undefined | null,
  codigoPaisPorDefecto: string = CODIGO_PAIS_POR_DEFECTO,
): string {
  const raw = (telefono ?? '').trim();
  if (!raw) return '';
  const normalizado = normalizarTelefono(raw, codigoPaisPorDefecto);
  if (!normalizado) return raw;

  const digitos = normalizado.slice(1);
  // Buscar el prefijo de país más largo que coincida
  const ordenados = [...PAISES_TELEFONO].sort(
    (a, b) => b.digitos.length - a.digitos.length,
  );
  const match = ordenados.find((p) => digitos.startsWith(p.digitos));
  if (!match) {
    // Formato genérico
    if (digitos.length <= 10) {
      return `+${digitos.slice(0, 2)} ${digitos.slice(2)}`;
    }
    return `+${digitos.slice(0, 3)} ${digitos.slice(3, 6)} ${digitos.slice(6)}`;
  }

  const resto = digitos.slice(match.digitos.length);
  if (match.digitos === '58' && resto.length === 10) {
    // +58 412 1234567
    return `+58 ${resto.slice(0, 3)} ${resto.slice(3)}`;
  }
  if (resto.length >= 9) {
    return `+${match.digitos} ${resto.slice(0, 3)} ${resto.slice(3)}`;
  }
  if (resto.length >= 7) {
    return `+${match.digitos} ${resto.slice(0, 3)} ${resto.slice(3)}`;
  }
  return `+${match.digitos} ${resto}`;
}

/**
 * Devuelve solo la porción visual sin el prefijo de país (si ya coincide) para mostrar en el input.
 */
export function extraerNumeroSinPrefijo(
  telefono: string,
  codigoPais: string = CODIGO_PAIS_POR_DEFECTO,
): string {
  const raw = (telefono ?? '').trim();
  if (!raw) return '';
  const pais = obtenerInfoPais(codigoPais);
  if (raw.startsWith(pais.prefijo)) {
    return raw.slice(pais.prefijo.length).trim();
  }
  return raw;
}
