import { formatMoneda, formatNumero } from './formatoRegional';

/**
 * Utilidades puras para cálculo y formato de montos en bolívares (Bs)
 * usando la tasa BCV numérica unificada desde Parámetros del estudio.
 */

export function formatearBs(montoBs: number): string {
  if (!Number.isFinite(montoBs) || montoBs < 0) return '';
  return formatMoneda(montoBs, 'VES', undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatearTasaBcv(tasaBcv: number): string {
  if (!Number.isFinite(tasaBcv) || tasaBcv <= 0) return '';
  return `Bs. ${formatNumero(tasaBcv, undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })} / USD`;
}

export function calcularBsDesdeUsd(usd: number, tasaBcv: number): number | null {
  if (!Number.isFinite(usd) || usd <= 0) return null;
  if (!Number.isFinite(tasaBcv) || tasaBcv <= 0) return null;
  return Math.round(usd * tasaBcv * 100) / 100;
}

/**
 * Extrae el precio numérico principal en USD desde un campo numérico explícito
 * o desde una etiqueta de texto (ej. "$18", "$15", "USD 25", "18.50$").
 * Devuelve null para etiquetas no numéricas como "Aporte único de mesa" o "50% OFF".
 */
export function extraerPrecioUsdPrincipal(
  precioEtiqueta?: string,
  precioUsd?: number | null,
): number | null {
  if (typeof precioUsd === 'number' && Number.isFinite(precioUsd) && precioUsd > 0) {
    return precioUsd;
  }
  const limpio = (precioEtiqueta ?? '').trim();
  if (!limpio) return null;

  const matchPrefix = limpio.match(/\$\s*([0-9]+(?:[.,][0-9]{1,2})?)/);
  if (matchPrefix) {
    const val = Number(matchPrefix[1].replace(',', '.'));
    return Number.isFinite(val) && val > 0 ? val : null;
  }
  const matchSuffix = limpio.match(/\b([0-9]+(?:[.,][0-9]{1,2})?)\s*(?:\$|USD)\b/i);
  if (matchSuffix) {
    const val = Number(matchSuffix[1].replace(',', '.'));
    return Number.isFinite(val) && val > 0 ? val : null;
  }
  return null;
}

/**
 * Devuelve un texto corto tipo "≈ Bs 1.530,00" cuando hay precio USD válido y tasa BCV > 0.
 */
export function formatearEquivalenteBsEtiqueta(
  precioEtiqueta?: string,
  precioUsd?: number | null,
  tasaBcv?: number,
): string | null {
  const tasa = typeof tasaBcv === 'number' ? tasaBcv : 0;
  if (tasa <= 0) return null;
  const usd = extraerPrecioUsdPrincipal(precioEtiqueta, precioUsd);
  if (usd === null) return null;
  const bs = calcularBsDesdeUsd(usd, tasa);
  if (bs === null) return null;
  return `≈ ${formatearBs(bs)}`;
}

/**
 * Si una variable contiene un monto o rango en USD (ej. "+$5–7" o "$18"),
 * agrega el equivalente automático en Bs entre paréntesis.
 */
export function anotarMontosUsdConBs(texto: string, tasaBcv: number): string {
  if (!texto || !Number.isFinite(tasaBcv) || tasaBcv <= 0) return texto;
  if (!texto.includes('$')) return texto;

  // Rango ej. "+$5–7" o "$5-7" o "$5 a $7"
  const rangeMatch = texto.match(
    /\$\s*([0-9]+(?:[.,][0-9]{1,2})?)\s*(?:–|-|—|a)\s*\$?\s*([0-9]+(?:[.,][0-9]{1,2})?)/i,
  );
  if (rangeMatch) {
    const minUsd = Number(rangeMatch[1].replace(',', '.'));
    const maxUsd = Number(rangeMatch[2].replace(',', '.'));
    const minBs = calcularBsDesdeUsd(minUsd, tasaBcv);
    const maxBs = calcularBsDesdeUsd(maxUsd, tasaBcv);
    if (minBs !== null && maxBs !== null) {
      return `${texto} (≈ ${formatearBs(minBs)} – ${formatearBs(maxBs)})`;
    }
  }

  const singleMatch = texto.match(/\$\s*([0-9]+(?:[.,][0-9]{1,2})?)/);
  if (singleMatch) {
    const usd = Number(singleMatch[1].replace(',', '.'));
    const bs = calcularBsDesdeUsd(usd, tasaBcv);
    if (bs !== null) {
      return `${texto} (≈ ${formatearBs(bs)})`;
    }
  }

  return texto;
}
