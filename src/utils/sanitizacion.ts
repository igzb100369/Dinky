/**
 * Utilidades de validación y sanitización de entradas públicas.
 * Bloquean HTML/scripts, esquemas peligrosos y longitudes excesivas.
 */

const RE_HTML_O_SCRIPT =
  /<\s*\/?\s*[a-zA-Z!][^>]*>|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|on[a-z]+\s*=/i;

const RE_CORREO_VALIDO = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;

const RE_TELEFONO_PERMITIDO = /^[0-9+\s().-]{7,25}$/;

export function contieneHtmlOPeligro(valor: string): boolean {
  if (!valor) return false;
  return RE_HTML_O_SCRIPT.test(valor);
}

export function sanitizarTextoPlano(valor: unknown, maxLen: number): string {
  if (typeof valor !== 'string') return '';
  return valor
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function esCorreoValido(valor: string): boolean {
  const limpio = (valor ?? '').trim().toLowerCase();
  return limpio.length >= 5 && limpio.length <= 180 && RE_CORREO_VALIDO.test(limpio);
}

export function esTelefonoValidoOpcional(valor: string): boolean {
  const limpio = (valor ?? '').trim();
  if (!limpio) return true;
  if (!RE_TELEFONO_PERMITIDO.test(limpio)) return false;
  const soloDigitos = limpio.replace(/\D/g, '');
  return soloDigitos.length >= 8 && soloDigitos.length <= 15;
}

export function esUrlHttpsValida(valor: string, maxLen = 300): boolean {
  const limpio = (valor ?? '').trim();
  if (!limpio || limpio.length > maxLen) return false;
  try {
    const parsed = new URL(limpio);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
