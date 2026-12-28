import {
  CODIGO_PAIS_POR_DEFECTO,
  formatearTelefono as formatearTelefonoBase,
} from './telefono';

export const REGION_LOCALE_STORAGE_KEY = 'dinky_region_locale_v1';

export type RegionPreference =
  | 'auto'
  | 'es-VE'
  | 'en-US'
  | 'es-ES'
  | 'es-MX'
  | 'es-CO'
  | 'es-AR'
  | 'en-GB'
  | 'pt-BR';

export interface RegionOption {
  id: RegionPreference;
  labelEs: string;
  labelEn: string;
  exampleDate: string;
}

export const REGION_OPTIONS: ReadonlyArray<RegionOption> = [
  { id: 'auto', labelEs: 'Automático (navegador)', labelEn: 'Automatic (browser)', exampleDate: '' },
  { id: 'es-VE', labelEs: 'Venezuela (es-VE)', labelEn: 'Venezuela (es-VE)', exampleDate: '27/12/2026' },
  { id: 'en-US', labelEs: 'Estados Unidos (en-US)', labelEn: 'United States (en-US)', exampleDate: '12/27/2026' },
  { id: 'es-ES', labelEs: 'España (es-ES)', labelEn: 'Spain (es-ES)', exampleDate: '27/12/2026' },
  { id: 'es-MX', labelEs: 'México (es-MX)', labelEn: 'Mexico (es-MX)', exampleDate: '27/12/2026' },
  { id: 'es-CO', labelEs: 'Colombia (es-CO)', labelEn: 'Colombia (es-CO)', exampleDate: '27/12/2026' },
  { id: 'es-AR', labelEs: 'Argentina (es-AR)', labelEn: 'Argentina (es-AR)', exampleDate: '27/12/2026' },
  { id: 'en-GB', labelEs: 'Reino Unido (en-GB)', labelEn: 'United Kingdom (en-GB)', exampleDate: '27/12/2026' },
  { id: 'pt-BR', labelEs: 'Brasil (pt-BR)', labelEn: 'Brazil (pt-BR)', exampleDate: '27/12/2026' },
] as const;

const VALID_PREFS = new Set<string>(REGION_OPTIONS.map((o) => o.id));

export function getDefaultBrowserLocale(): string {
  if (typeof navigator !== 'undefined' && typeof navigator.language === 'string') {
    const raw = navigator.language.trim();
    if (raw) {
      try {
        const [canonical] = Intl.getCanonicalLocales(raw);
        if (canonical) return canonical;
      } catch {
        return 'es-VE';
      }
    }
  }
  return 'es-VE';
}

export function getStoredRegionPreference(): RegionPreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(REGION_LOCALE_STORAGE_KEY);
    if (raw && VALID_PREFS.has(raw)) {
      return raw as RegionPreference;
    }
  } catch {
    // Ignore storage errors
  }
  return 'auto';
}

export function resolveRegionLocale(pref?: RegionPreference | string): string {
  const chosen = (pref ?? getStoredRegionPreference()).trim();
  if (!chosen || chosen === 'auto') {
    return getDefaultBrowserLocale();
  }
  try {
    const [canonical] = Intl.getCanonicalLocales(chosen);
    return canonical || getDefaultBrowserLocale();
  } catch {
    return getDefaultBrowserLocale();
  }
}

let activeRegionPreference: RegionPreference = getStoredRegionPreference();
let activeRegionLocale: string = resolveRegionLocale(activeRegionPreference);
const listeners = new Set<(locale: string, pref: RegionPreference) => void>();

export function getActiveRegionPreference(): RegionPreference {
  return activeRegionPreference;
}

export function getActiveRegionLocale(): string {
  return activeRegionLocale;
}

export function setActiveRegionPreference(pref: RegionPreference): string {
  activeRegionPreference = VALID_PREFS.has(pref) ? pref : 'auto';
  activeRegionLocale = resolveRegionLocale(activeRegionPreference);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(REGION_LOCALE_STORAGE_KEY, activeRegionPreference);
    } catch {
      // Ignore storage errors
    }
  }
  listeners.forEach((cb) => cb(activeRegionLocale, activeRegionPreference));
  return activeRegionLocale;
}

export function subscribeRegionLocale(
  cb: (locale: string, pref: RegionPreference) => void,
): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function parseFechaEntrada(fecha: Date | string | number | null | undefined): Date | null {
  if (fecha === null || fecha === undefined || fecha === '') return null;
  if (fecha instanceof Date) {
    return Number.isNaN(fecha.getTime()) ? null : fecha;
  }
  if (typeof fecha === 'number') {
    const d = new Date(fecha);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const limpio = fecha.trim();
  if (!limpio) return null;
  // Parse YYYY-MM-DD in local time to prevent UTC day shift
  const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(limpio);
  if (isoDateOnly) {
    const y = Number(isoDateOnly[1]);
    const m = Number(isoDateOnly[2]);
    const d = Number(isoDateOnly[3]);
    const localDate = new Date(y, m - 1, d);
    return Number.isNaN(localDate.getTime()) ? null : localDate;
  }
  const parsed = new Date(limpio);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function resolveLocaleArg(locale?: string): string {
  if (locale && locale.trim()) {
    return resolveRegionLocale(locale);
  }
  return activeRegionLocale;
}

/**
 * Formatea una fecha según el locale indicado (o el locale regional activo).
 * Ejemplos: es-VE -> "27/12/2026", en-US -> "12/27/2026".
 */
export function formatFecha(
  fecha: Date | string | number | null | undefined,
  locale?: string,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = parseFechaEntrada(fecha);
  if (!date) return typeof fecha === 'string' ? fecha : '';
  const loc = resolveLocaleArg(locale);
  try {
    return new Intl.DateTimeFormat(
      loc,
      options ?? {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      },
    ).format(date);
  } catch {
    return date.toLocaleDateString('es-VE');
  }
}

/**
 * Formatea fecha y hora según el locale indicado (o el locale regional activo).
 */
export function formatFechaHora(
  fecha: Date | string | number | null | undefined,
  locale?: string,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = parseFechaEntrada(fecha);
  if (!date) return typeof fecha === 'string' ? fecha : '';
  const loc = resolveLocaleArg(locale);
  try {
    return new Intl.DateTimeFormat(
      loc,
      options ?? {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      },
    ).format(date);
  } catch {
    return date.toLocaleString('es-VE');
  }
}

/**
 * Formatea solo la hora según el locale indicado (o el locale regional activo).
 */
export function formatHora(
  fecha: Date | string | number | null | undefined,
  locale?: string,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = parseFechaEntrada(fecha);
  if (!date) return typeof fecha === 'string' ? fecha : '';
  const loc = resolveLocaleArg(locale);
  try {
    return new Intl.DateTimeFormat(
      loc,
      options ?? {
        hour: '2-digit',
        minute: '2-digit',
      },
    ).format(date);
  } catch {
    return date.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
  }
}

/**
 * Formatea un número según el locale indicado (o el locale regional activo).
 * Ejemplos: es-VE -> "1.234,56", en-US -> "1,234.56".
 */
export function formatNumero(
  numero: number,
  locale?: string,
  options?: Intl.NumberFormatOptions,
): string {
  if (!Number.isFinite(numero)) return '';
  const loc = resolveLocaleArg(locale);
  try {
    return new Intl.NumberFormat(loc, options).format(numero);
  } catch {
    return numero.toLocaleString('es-VE', options);
  }
}

export type MonedaCodigo = 'USD' | 'VES' | 'Bs' | 'Bs a tasa BCV' | 'EUR' | string;

/**
 * Formatea un monto monetario según la moneda y el locale indicado.
 * Ejemplos:
 *  - formatMoneda(1234.56, 'VES', 'es-VE') -> "Bs. 1.234,56"
 *  - formatMoneda(1234.56, 'USD', 'en-US') -> "$1,234.56"
 */
export function formatMoneda(
  monto: number,
  moneda: MonedaCodigo = 'USD',
  locale?: string,
  options?: Intl.NumberFormatOptions,
): string {
  if (!Number.isFinite(monto)) return '';
  const loc = resolveLocaleArg(locale);
  const monedaLimpia = (moneda ?? 'USD').trim();
  const monedaUpper = monedaLimpia.toUpperCase();
  const negativo = monto < 0;
  const abs = Math.abs(monto);
  const signo = negativo ? '−' : '';

  const minFrac = options?.minimumFractionDigits ?? 2;
  const maxFrac = options?.maximumFractionDigits ?? 2;

  const numFmt = formatNumero(abs, loc, {
    ...options,
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac,
  });

  if (
    monedaUpper === 'VES' ||
    monedaUpper === 'BS' ||
    monedaUpper === 'BS.' ||
    monedaLimpia === 'Bs a tasa BCV'
  ) {
    return `${signo}Bs. ${numFmt}`;
  }

  if (monedaUpper === 'EUR' || monedaLimpia === '€') {
    try {
      return new Intl.NumberFormat(loc, {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: minFrac,
        maximumFractionDigits: maxFrac,
        ...options,
      }).format(monto);
    } catch {
      return `${signo}€${numFmt}`;
    }
  }

  // USD default (uses Intl currency formatting so en-US gives "$1,234.56", etc.)
  if (monedaUpper === 'USD' || monedaLimpia === '$') {
    try {
      return new Intl.NumberFormat(loc, {
        style: 'currency',
        currency: 'USD',
        currencyDisplay: 'narrowSymbol',
        minimumFractionDigits: minFrac,
        maximumFractionDigits: maxFrac,
        ...options,
      }).format(monto);
    } catch {
      return `${signo}$${numFmt}`;
    }
  }

  // Fallback for any ISO 4217 currency code
  if (/^[A-Z]{3}$/.test(monedaUpper)) {
    try {
      return new Intl.NumberFormat(loc, {
        style: 'currency',
        currency: monedaUpper,
        minimumFractionDigits: minFrac,
        maximumFractionDigits: maxFrac,
        ...options,
      }).format(monto);
    } catch {
      return `${signo}${monedaUpper} ${numFmt}`;
    }
  }

  return `${signo}$${numFmt}`;
}

function inferCountryIsoFromLocale(locale?: string): string {
  const loc = resolveLocaleArg(locale);
  const parts = loc.replace('_', '-').split('-');
  if (parts.length >= 2) {
    const region = parts[parts.length - 1].toUpperCase();
    if (/^[A-Z]{2}$/.test(region)) {
      return region;
    }
  }
  if (loc.toLowerCase().startsWith('en')) return 'US';
  if (loc.toLowerCase().startsWith('pt')) return 'BR';
  return CODIGO_PAIS_POR_DEFECTO;
}

/**
 * Formatea un número de teléfono usando el código de país inferido desde el locale regional.
 */
export function formatTelefono(
  telefono: string | undefined | null,
  locale?: string,
): string {
  const countryIso = inferCountryIsoFromLocale(locale);
  return formatearTelefonoBase(telefono, countryIso);
}
