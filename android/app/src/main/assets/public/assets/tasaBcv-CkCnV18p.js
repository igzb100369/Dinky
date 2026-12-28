import { Fr as formatMoneda, Ir as formatNumero, qi as createLucideIcon } from "./index-Cyie3Ftb.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CalendarClock = createLucideIcon("calendar-clock", [
	["path", {
		d: "M16 14v2.2l1.6 1",
		key: "fo4ql5"
	}],
	["path", {
		d: "M16 2v4",
		key: "4m81vk"
	}],
	["path", {
		d: "M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5",
		key: "1osxxc"
	}],
	["path", {
		d: "M3 10h5",
		key: "r794hk"
	}],
	["path", {
		d: "M8 2v4",
		key: "1cmpym"
	}],
	["circle", {
		cx: "16",
		cy: "16",
		r: "6",
		key: "qoo3c4"
	}]
]);
// src/utils/tasaBcv.ts
/**
* Utilidades puras para cálculo y formato de montos en bolívares (Bs)
* usando la tasa BCV numérica unificada desde Parámetros del estudio.
*/
function formatearBs(montoBs) {
	if (!Number.isFinite(montoBs) || montoBs < 0) return "";
	return formatMoneda(montoBs, "VES", void 0, {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	});
}
function formatearTasaBcv(tasaBcv) {
	if (!Number.isFinite(tasaBcv) || tasaBcv <= 0) return "";
	return `Bs. ${formatNumero(tasaBcv, void 0, {
		minimumFractionDigits: 2,
		maximumFractionDigits: 4
	})} / USD`;
}
function calcularBsDesdeUsd(usd, tasaBcv) {
	if (!Number.isFinite(usd) || usd <= 0) return null;
	if (!Number.isFinite(tasaBcv) || tasaBcv <= 0) return null;
	return Math.round(usd * tasaBcv * 100) / 100;
}
/**
* Extrae el precio numérico principal en USD desde un campo numérico explícito
* o desde una etiqueta de texto (ej. "$18", "$15", "USD 25", "18.50$").
* Devuelve null para etiquetas no numéricas como "Aporte único de mesa" o "50% OFF".
*/
function extraerPrecioUsdPrincipal(precioEtiqueta, precioUsd) {
	if (typeof precioUsd === "number" && Number.isFinite(precioUsd) && precioUsd > 0) return precioUsd;
	const limpio = (precioEtiqueta ?? "").trim();
	if (!limpio) return null;
	const matchPrefix = limpio.match(/\$\s*([0-9]+(?:[.,][0-9]{1,2})?)/);
	if (matchPrefix) {
		const val = Number(matchPrefix[1].replace(",", "."));
		return Number.isFinite(val) && val > 0 ? val : null;
	}
	const matchSuffix = limpio.match(/\b([0-9]+(?:[.,][0-9]{1,2})?)\s*(?:\$|USD)\b/i);
	if (matchSuffix) {
		const val = Number(matchSuffix[1].replace(",", "."));
		return Number.isFinite(val) && val > 0 ? val : null;
	}
	return null;
}
/**
* Devuelve un texto corto tipo "≈ Bs 1.530,00" cuando hay precio USD válido y tasa BCV > 0.
*/
function formatearEquivalenteBsEtiqueta(precioEtiqueta, precioUsd, tasaBcv) {
	const tasa = typeof tasaBcv === "number" ? tasaBcv : 0;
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
function anotarMontosUsdConBs(texto, tasaBcv) {
	if (!texto || !Number.isFinite(tasaBcv) || tasaBcv <= 0) return texto;
	if (!texto.includes("$")) return texto;
	const rangeMatch = texto.match(/\$\s*([0-9]+(?:[.,][0-9]{1,2})?)\s*(?:–|-|—|a)\s*\$?\s*([0-9]+(?:[.,][0-9]{1,2})?)/i);
	if (rangeMatch) {
		const minUsd = Number(rangeMatch[1].replace(",", "."));
		const maxUsd = Number(rangeMatch[2].replace(",", "."));
		const minBs = calcularBsDesdeUsd(minUsd, tasaBcv);
		const maxBs = calcularBsDesdeUsd(maxUsd, tasaBcv);
		if (minBs !== null && maxBs !== null) return `${texto} (≈ ${formatearBs(minBs)} – ${formatearBs(maxBs)})`;
	}
	const singleMatch = texto.match(/\$\s*([0-9]+(?:[.,][0-9]{1,2})?)/);
	if (singleMatch) {
		const bs = calcularBsDesdeUsd(Number(singleMatch[1].replace(",", ".")), tasaBcv);
		if (bs !== null) return `${texto} (≈ ${formatearBs(bs)})`;
	}
	return texto;
}
export { CalendarClock as i, formatearEquivalenteBsEtiqueta as n, formatearTasaBcv as r, anotarMontosUsdConBs as t };
