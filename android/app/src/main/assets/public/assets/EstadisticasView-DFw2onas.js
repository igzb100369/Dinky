import { $t as obtenerItemsInventarioUnaVez, Ar as normalizarCorreo, Br as BRAND_CONFIG, Di as Download, F as calcularPromediosTrabajo, Gr as X, Ir as formatNumero, Ji as require_react, Nn as obtenerAnalisisPresupuestoDeSesion, P as calcularMonitoreoOrigen, Pi as CircleCheck, Pr as formatHora, Qi as __toESM, Wr as require_jsx_runtime, Yt as obtenerCapturasInvitadosUnaVez, Zr as TriangleAlert, Zt as obtenerDatosParaEstadisticas, bn as parsearFechaSesionLocal, cn as obtenerTurnosTrabajo, cr as RANGOS_PRESUPUESTO_OPCIONES, d as indexarInventarioParaPricing, f as parsearRangoPresupuestoUsd, gt as MetalBadge, k as obtenerRecomendacionesArquetipo, mt as DinkyMotionButton, on as obtenerRecetasInventarioUnaVez, pt as BinderClip, qi as createLucideIcon, si as RefreshCw, tn as obtenerMovimientosInventarioUnaVez, u as formatearMontoPricing, vt as useTranslation, xn as sesionTieneRitualCompletado, xt as parsearMontoNumerico$1, yt as extraerMesYYYYMM } from "./index-Cyie3Ftb.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Lightbulb = createLucideIcon("lightbulb", [
	["path", {
		d: "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5",
		key: "1gvzjb"
	}],
	["path", {
		d: "M9 18h6",
		key: "x1upvd"
	}],
	["path", {
		d: "M10 22h4",
		key: "ceow96"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Receipt = createLucideIcon("receipt", [
	["path", {
		d: "M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z",
		key: "q3az6g"
	}],
	["path", {
		d: "M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8",
		key: "1h4pet"
	}],
	["path", {
		d: "M12 17.5v-11",
		key: "1jc1ny"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var TrendingUp = createLucideIcon("trending-up", [["path", {
	d: "M16 7h6v6",
	key: "box55l"
}], ["path", {
	d: "m22 7-8.5 8.5-5-5L2 17",
	key: "1t1m79"
}]]);
// src/utils/estadisticasTendencias.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var MENSAJE_TENDENCIAS_INSUFICIENTES = "Aún no hay suficientes datos para generar tendencias.";
var ARQUETIPOS_TENDENCIAS = [
	"Estructuralista",
	"Alquimista",
	"Centinela",
	"Nómada",
	"Ancla",
	"Observador"
];
var MESES_CORTOS_ES = [
	"Ene",
	"Feb",
	"Mar",
	"Abr",
	"May",
	"Jun",
	"Jul",
	"Ago",
	"Sep",
	"Oct",
	"Nov",
	"Dic"
];
function formatearYmdLocal(fecha) {
	return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}`;
}
function construirVentanaMeses(fechaReferencia, cantidad) {
	const anioBase = fechaReferencia.getFullYear();
	const mesBase = fechaReferencia.getMonth();
	const meses = [];
	for (let offset = cantidad - 1; offset >= 0; offset -= 1) {
		const d = new Date(anioBase, mesBase - offset, 1);
		const y = d.getFullYear();
		const m = d.getMonth() + 1;
		const mesCorto = MESES_CORTOS_ES[m - 1];
		const anioCorto = String(y).slice(-2);
		meses.push({
			clave: `${y}-${String(m).padStart(2, "0")}`,
			etiquetaCorta: `${mesCorto} ${anioCorto}`,
			etiquetaLarga: `${mesCorto} ${y}`,
			anio: y,
			mes: m
		});
	}
	return meses;
}
function obtenerFechaEfectivaSesion(sesion) {
	const parsedCita = parsearFechaSesionLocal(sesion.Fecha_sesión);
	if (parsedCita) return {
		fechaYmd: parsedCita.fechaYmd,
		mesClave: parsedCita.fechaYmd.slice(0, 7),
		tieneFechaCita: true
	};
	if (Array.isArray(sesion.Historial_estados) && sesion.Historial_estados.length > 0) {
		let menorMs = Number.POSITIVE_INFINITY;
		for (const item of sesion.Historial_estados) {
			const ts = (item?.timestamp ?? "").trim();
			if (!ts) continue;
			const ms = Date.parse(ts);
			if (Number.isFinite(ms) && ms < menorMs) menorMs = ms;
		}
		if (Number.isFinite(menorMs)) {
			const ymd = formatearYmdLocal(new Date(menorMs));
			return {
				fechaYmd: ymd,
				mesClave: ymd.slice(0, 7),
				tieneFechaCita: false
			};
		}
	}
	return null;
}
function normalizarEtiquetaVisible(texto) {
	const limpio = texto.trim().replace(/\s+/g, " ");
	if (!limpio) return "";
	return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}
function sesionCuentaComoCitaAgendada(sesion, tieneFechaCita) {
	const estado = (sesion.Estado ?? "").trim();
	if (estado === "Cancelada") return false;
	if (estado === "Confirmada" || estado === "En proceso" || estado === "Finalizada") return true;
	return tieneFechaCita;
}
function resolverClaveCliente(sesion, clientePorCorreo) {
	const id = (sesion.Cliente_ID ?? "").trim();
	if (id) return `id:${id}`;
	const correo = normalizarCorreo(sesion.Correo_cliente ?? "");
	if (correo) {
		const idMapeado = clientePorCorreo.get(correo);
		if (idMapeado) return `id:${idMapeado}`;
		return `mail:${correo}`;
	}
	return `ses:${sesion.ID_sesion}`;
}
function calcularTendenciasMensuales(sesiones, clientes, fechaReferencia = /* @__PURE__ */ new Date()) {
	const meses = construirVentanaMeses(fechaReferencia, 6);
	const indicePorMes = new Map(meses.map((m, idx) => [m.clave, idx]));
	const primerMes = meses[0].clave;
	const ultimoMes = meses[meses.length - 1].clave;
	const rangoEtiqueta = `${meses[0].etiquetaLarga} – ${meses[meses.length - 1].etiquetaLarga}`;
	const clientePorCorreo = /* @__PURE__ */ new Map();
	for (const c of clientes) {
		const correo = normalizarCorreo(c.Correo ?? "");
		if (correo && c.ID_cliente && !clientePorCorreo.has(correo)) clientePorCorreo.set(correo, c.ID_cliente);
	}
	const conFecha = sesiones.map((sesion) => ({
		sesion,
		fecha: obtenerFechaEfectivaSesion(sesion)
	}));
	conFecha.sort((a, b) => {
		const fa = a.fecha?.fechaYmd ?? "";
		const fb = b.fecha?.fechaYmd ?? "";
		if (fa !== fb) return fb.localeCompare(fa);
		return (b.sesion.ID_sesion ?? "").localeCompare(a.sesion.ID_sesion ?? "");
	});
	const evaluadas = conFecha.slice(0, 300);
	const sesionesTotalesRecibidas = sesiones.length;
	const sesionesEvaluadas = evaluadas.length;
	const sesionesRecortadas = Math.max(0, sesionesTotalesRecibidas - sesionesEvaluadas);
	const mesCitaMaxPorCliente = /* @__PURE__ */ new Map();
	for (const { sesion, fecha } of evaluadas) {
		if (!fecha) continue;
		if (!sesionCuentaComoCitaAgendada(sesion, fecha.tieneFechaCita)) continue;
		const claveCli = resolverClaveCliente(sesion, clientePorCorreo);
		const previo = mesCitaMaxPorCliente.get(claveCli);
		if (!previo || fecha.mesClave > previo) mesCitaMaxPorCliente.set(claveCli, fecha.mesClave);
	}
	const sesionesPorMes = new Array(6).fill(0);
	let sesionesEnVentana = 0;
	let sesionesSinFecha = 0;
	let sesionesFuturas = 0;
	const conteoArquetipos = new Map(ARQUETIPOS_TENDENCIAS.map((a) => [a, new Array(6).fill(0)]));
	const mapaEstilos = /* @__PURE__ */ new Map();
	const mapaZonas = /* @__PURE__ */ new Map();
	const sumaPresupuestoMes = new Array(6).fill(0);
	const cuentaPresupuestoMes = new Array(6).fill(0);
	const abiertoPresupuestoMes = new Array(6).fill(false);
	const clientesRitualPorMes = Array.from({ length: 6 }, () => /* @__PURE__ */ new Set());
	const primerMesRitualEnVentana = /* @__PURE__ */ new Map();
	for (const { sesion, fecha } of evaluadas) {
		if (!fecha) {
			sesionesSinFecha += 1;
			continue;
		}
		if (fecha.mesClave > ultimoMes) {
			sesionesFuturas += 1;
			continue;
		}
		if (fecha.mesClave < primerMes) continue;
		const idx = indicePorMes.get(fecha.mesClave);
		if (idx === void 0) continue;
		sesionesEnVentana += 1;
		sesionesPorMes[idx] += 1;
		const arq = (sesion.Arquetipo ?? "").trim();
		const filaArq = conteoArquetipos.get(arq);
		if (filaArq) filaArq[idx] += 1;
		const estiloVisible = normalizarEtiquetaVisible((sesion.Estilo ?? "").trim() || (sesion.Estilo_recomendado ?? "").trim());
		if (estiloVisible) {
			const clave = estiloVisible.toLocaleLowerCase("es");
			const previo = mapaEstilos.get(clave);
			if (previo) previo.conteos[idx] += 1;
			else {
				const conteos = new Array(6).fill(0);
				conteos[idx] = 1;
				mapaEstilos.set(clave, {
					etiqueta: estiloVisible,
					conteos
				});
			}
		}
		const zonasSesion = Array.isArray(sesion.Piezas) && sesion.Piezas.length > 0 ? sesion.Piezas.map((p) => p.Zona || "").filter(Boolean) : [sesion.Zona || ""];
		for (const zRaw of zonasSesion) {
			const zonaVisible = normalizarEtiquetaVisible(zRaw);
			if (!zonaVisible) continue;
			const clave = zonaVisible.toLocaleLowerCase("es");
			if (clave === "por definir") continue;
			const previo = mapaZonas.get(clave);
			if (previo) previo.conteos[idx] += 1;
			else {
				const conteos = new Array(6).fill(0);
				conteos[idx] = 1;
				mapaZonas.set(clave, {
					etiqueta: zonaVisible,
					conteos
				});
			}
		}
		let textoPresupuesto = (sesion.Presupuesto_cliente ?? "").trim();
		if (!textoPresupuesto && sesion.Analisis_presupuesto) textoPresupuesto = (obtenerAnalisisPresupuestoDeSesion({ analisisPresupuesto: sesion.Analisis_presupuesto })?.presupuestoCliente ?? "").trim();
		const rangoPres = parsearRangoPresupuestoUsd(textoPresupuesto);
		if (rangoPres && rangoPres.mid > 0) {
			sumaPresupuestoMes[idx] += rangoPres.mid;
			cuentaPresupuestoMes[idx] += 1;
			if (rangoPres.esAbierto) abiertoPresupuestoMes[idx] = true;
		}
		if (sesionTieneRitualCompletado(sesion)) {
			const claveCli = resolverClaveCliente(sesion, clientePorCorreo);
			clientesRitualPorMes[idx].add(claveCli);
			const previoMes = primerMesRitualEnVentana.get(claveCli);
			if (!previoMes || fecha.mesClave < previoMes) primerMesRitualEnVentana.set(claveCli, fecha.mesClave);
		}
	}
	const mesesConDatos = sesionesPorMes.filter((n) => n > 0).length;
	const datosInsuficientes = mesesConDatos < 2;
	const totalArquetiposPorMes = new Array(6).fill(0);
	const arquetiposPorMes = ARQUETIPOS_TENDENCIAS.map((arq) => {
		const conteos = conteoArquetipos.get(arq);
		let total = 0;
		for (let i = 0; i < conteos.length; i += 1) {
			total += conteos[i];
			totalArquetiposPorMes[i] += conteos[i];
		}
		return {
			clave: arq,
			etiqueta: arq,
			conteos,
			total
		};
	});
	const totalArquetipos = totalArquetiposPorMes.reduce((acc, n) => acc + n, 0);
	const totalEstilosPorMes = new Array(6).fill(0);
	const estilosPorMes = Array.from(mapaEstilos.entries()).map(([clave, { etiqueta, conteos }]) => {
		let total = 0;
		for (let i = 0; i < conteos.length; i += 1) {
			total += conteos[i];
			totalEstilosPorMes[i] += conteos[i];
		}
		return {
			clave,
			etiqueta,
			conteos,
			total
		};
	}).sort((a, b) => b.total - a.total || a.etiqueta.localeCompare(b.etiqueta, "es"));
	const totalEstilos = totalEstilosPorMes.reduce((acc, n) => acc + n, 0);
	const totalZonasPorMes = new Array(6).fill(0);
	const zonasPorMes = Array.from(mapaZonas.entries()).map(([clave, { etiqueta, conteos }]) => {
		let total = 0;
		for (let i = 0; i < conteos.length; i += 1) {
			total += conteos[i];
			totalZonasPorMes[i] += conteos[i];
		}
		return {
			clave,
			etiqueta,
			conteos,
			total
		};
	}).sort((a, b) => b.total - a.total || a.etiqueta.localeCompare(b.etiqueta, "es"));
	const totalZonas = totalZonasPorMes.reduce((acc, n) => acc + n, 0);
	let sumaPresupuestoTotal = 0;
	let totalSesionesConPresupuesto = 0;
	let mesesConPresupuesto = 0;
	let incluyeRangoAbiertoPresupuesto = false;
	const presupuestoPorMes = meses.map((m, idx) => {
		const cuenta = cuentaPresupuestoMes[idx];
		const suma = sumaPresupuestoMes[idx];
		const abierto = abiertoPresupuestoMes[idx];
		if (abierto) incluyeRangoAbiertoPresupuesto = true;
		if (cuenta > 0) {
			mesesConPresupuesto += 1;
			sumaPresupuestoTotal += suma;
			totalSesionesConPresupuesto += cuenta;
		}
		return {
			claveMes: m.clave,
			etiquetaCorta: m.etiquetaCorta,
			promedioUsd: cuenta > 0 ? Math.round(suma / cuenta * 100) / 100 : null,
			sesiones: cuenta,
			incluyeRangoAbierto: abierto
		};
	});
	const promedioGeneralPresupuestoUsd = totalSesionesConPresupuesto > 0 ? Math.round(sumaPresupuestoTotal / totalSesionesConPresupuesto * 100) / 100 : null;
	const conversionPorMes = meses.map((m, idx) => {
		const setRitual = clientesRitualPorMes[idx];
		let agendaron = 0;
		for (const claveCli of setRitual) {
			const mesCitaMax = mesCitaMaxPorCliente.get(claveCli);
			if (mesCitaMax && mesCitaMax >= m.clave) agendaron += 1;
		}
		const clientesRitual = setRitual.size;
		return {
			claveMes: m.clave,
			etiquetaCorta: m.etiquetaCorta,
			clientesRitual,
			clientesAgendaron: agendaron,
			tasaPct: clientesRitual > 0 ? Math.round(agendaron / clientesRitual * 100) : null
		};
	});
	const totalClientesRitualUnicos = primerMesRitualEnVentana.size;
	let totalClientesConvertidosUnicos = 0;
	for (const [claveCli, primerMesRitual] of primerMesRitualEnVentana.entries()) {
		const mesCitaMax = mesCitaMaxPorCliente.get(claveCli);
		if (mesCitaMax && mesCitaMax >= primerMesRitual) totalClientesConvertidosUnicos += 1;
	}
	const tasaConversionGlobalPct = totalClientesRitualUnicos > 0 ? Math.round(totalClientesConvertidosUnicos / totalClientesRitualUnicos * 100) : null;
	return {
		meses,
		rangoEtiqueta,
		sesionesTotalesRecibidas,
		sesionesEvaluadas,
		sesionesRecortadas,
		sesionesEnVentana,
		sesionesSinFecha,
		sesionesFuturas,
		sesionesPorMes,
		mesesConDatos,
		datosInsuficientes,
		arquetiposPorMes,
		totalArquetiposPorMes,
		totalArquetipos,
		estilosPorMes,
		totalEstilosPorMes,
		totalEstilos,
		zonasPorMes,
		totalZonasPorMes,
		totalZonas,
		presupuestoPorMes,
		mesesConPresupuesto,
		promedioGeneralPresupuestoUsd,
		totalSesionesConPresupuesto,
		incluyeRangoAbiertoPresupuesto,
		conversionPorMes,
		totalClientesRitualUnicos,
		totalClientesConvertidosUnicos,
		tasaConversionGlobalPct
	};
}
// src/utils/estadisticasCierres.ts
var MENSAJE_SIN_DATOS_CIERRES = "Aún no hay datos de cierres.";
function redondear2(valor) {
	return Math.round(valor * 100) / 100;
}
function redondear1(valor) {
	return Math.round(valor * 10) / 10;
}
function normalizarClaveEstilo(estilo) {
	return (estilo ?? "").trim().toLocaleLowerCase("es");
}
function obtenerMesLocalDesdeIso(iso) {
	const limpio = (iso ?? "").trim();
	if (!limpio) return "";
	const ms = Date.parse(limpio);
	if (Number.isFinite(ms)) return formatearYmdLocal(new Date(ms)).slice(0, 7);
	return extraerMesYYYYMM(limpio);
}
function obtenerMesSesionFinalizada(sesion) {
	const parsed = parsearFechaSesionLocal(sesion.Fecha_sesión);
	if (parsed) return parsed.fechaYmd.slice(0, 7);
	if (Array.isArray(sesion.Historial_estados) && sesion.Historial_estados.length > 0) {
		let mayorFinalizadaMs = Number.NEGATIVE_INFINITY;
		for (const entry of sesion.Historial_estados) {
			if ((entry?.estado ?? "").trim() !== "Finalizada") continue;
			const ms = Date.parse((entry?.timestamp ?? "").trim());
			if (Number.isFinite(ms) && ms > mayorFinalizadaMs) mayorFinalizadaMs = ms;
		}
		if (Number.isFinite(mayorFinalizadaMs)) return formatearYmdLocal(new Date(mayorFinalizadaMs)).slice(0, 7);
	}
	return "";
}
function calcularSaldoPendienteSesion(sesion) {
	const acordadoNum = parsearMontoNumerico$1(sesion.Monto_acordado);
	const senaNum = parsearMontoNumerico$1(sesion.Sena_monto);
	const saldoExplicito = parsearMontoNumerico$1(sesion.Saldo_pendiente);
	if (saldoExplicito !== null) return saldoExplicito;
	if (acordadoNum !== null && senaNum !== null) return Math.max(0, acordadoNum - senaNum);
	if (acordadoNum !== null && (sesion.Estado ?? "").trim() !== "Finalizada") return acordadoNum;
	return 0;
}
function calcularCierresMensuales({ sesiones, items, recetas, movimientos, fechaReferencia = /* @__PURE__ */ new Date() }) {
	const meses = construirVentanaMeses(fechaReferencia, 6);
	const indicePorMes = new Map(meses.map((m, idx) => [m.clave, idx]));
	const rangoEtiqueta = `${meses[0].etiquetaLarga} – ${meses[meses.length - 1].etiquetaLarga}`;
	const claveMesActual = meses[meses.length - 1].clave;
	const indiceInv = indexarInventarioParaPricing(items, recetas);
	const costoRecetaCache = /* @__PURE__ */ new Map();
	const obtenerCostoRecetaEstilo = (estilo) => {
		const clave = normalizarClaveEstilo(estilo);
		if (!clave) return {
			tieneReceta: false,
			costoUsd: 0,
			tieneItemFaltante: false,
			tieneUnidadDistinta: false
		};
		const cached = costoRecetaCache.get(clave);
		if (cached) return cached;
		const lista = indiceInv.recetasPorEstilo.get(clave);
		if (!lista || lista.length === 0) {
			const vacio = {
				tieneReceta: false,
				costoUsd: 0,
				tieneItemFaltante: false,
				tieneUnidadDistinta: false
			};
			costoRecetaCache.set(clave, vacio);
			return vacio;
		}
		let suma = 0;
		let tieneItemFaltante = false;
		let tieneUnidadDistinta = false;
		for (const rec of lista) {
			const item = indiceInv.mapaItems.get(rec.Item_ID);
			if (!item) {
				tieneItemFaltante = true;
				continue;
			}
			if (item.Unidad !== rec.Unidad) tieneUnidadDistinta = true;
			const precio = Number.isFinite(item.Precio_unitario) ? Math.max(0, item.Precio_unitario) : 0;
			suma += rec.Cantidad_necesaria * precio;
		}
		const res = {
			tieneReceta: true,
			costoUsd: suma,
			tieneItemFaltante,
			tieneUnidadDistinta
		};
		costoRecetaCache.set(clave, res);
		return res;
	};
	const buckets = meses.map((m) => ({
		claveMes: m.clave,
		etiquetaCorta: m.etiquetaCorta,
		etiquetaLarga: m.etiquetaLarga,
		esMesActual: m.clave === claveMesActual,
		sesionesFinalizadas: 0,
		entradasCount: 0,
		ingresosUsd: 0,
		ingresosBs: 0,
		gastoMaterialRecetaUsd: 0,
		gastoEntradasInventarioUsd: 0,
		senasUsd: 0,
		senasBs: 0,
		saldosUsd: 0,
		saldosBs: 0
	}));
	let conMontoNoNumerico = 0;
	let sesionesFinalizadasSinReceta = 0;
	let sesionesConItemRecetaFaltante = 0;
	let entradasItemFaltante = 0;
	let hayUnidadesDistintas = false;
	const idsConMontoNoNumerico = /* @__PURE__ */ new Set();
	for (const s of sesiones) {
		const estado = (s.Estado ?? "").trim();
		const esBs = s.Moneda === "Bs a tasa BCV";
		const parsedFecha = parsearFechaSesionLocal(s.Fecha_sesión);
		const mesSesion = parsedFecha ? parsedFecha.fechaYmd.slice(0, 7) : "";
		if (estado === "Finalizada") {
			const mesFin = obtenerMesSesionFinalizada(s);
			const idxFin = mesFin ? indicePorMes.get(mesFin) : void 0;
			if (idxFin !== void 0) {
				const b = buckets[idxFin];
				b.sesionesFinalizadas += 1;
				const acordadoRaw = (s.Monto_acordado ?? "").trim();
				const acordadoNum = parsearMontoNumerico$1(acordadoRaw);
				if (acordadoNum !== null) {
					if (esBs) b.ingresosBs += acordadoNum;
					else b.ingresosUsd += acordadoNum;
				} else if (acordadoRaw) idsConMontoNoNumerico.add(s.ID_sesion);
				const costoRec = obtenerCostoRecetaEstilo(s.Estilo);
				if (!costoRec.tieneReceta) sesionesFinalizadasSinReceta += 1;
				else {
					b.gastoMaterialRecetaUsd += costoRec.costoUsd;
					if (costoRec.tieneItemFaltante) sesionesConItemRecetaFaltante += 1;
					if (costoRec.tieneUnidadDistinta) hayUnidadesDistintas = true;
				}
			}
		}
		if (estado === "Cancelada") continue;
		const senaNum = parsearMontoNumerico$1(s.Sena_monto);
		if (senaNum !== null && senaNum > 0) {
			const mesSena = extraerMesYYYYMM(s.Sena_fecha) || extraerMesYYYYMM(s.Fecha_abono) || mesSesion;
			const idxSena = mesSena ? indicePorMes.get(mesSena) : void 0;
			if (idxSena !== void 0) {
				if (esBs) buckets[idxSena].senasBs += senaNum;
				else buckets[idxSena].senasUsd += senaNum;
			}
		}
		if (mesSesion) {
			const idxSes = indicePorMes.get(mesSesion);
			if (idxSes !== void 0) {
				if ((s.Monto_acordado ?? "").trim() && parsearMontoNumerico$1(s.Monto_acordado) === null && !(s.Saldo_pendiente ?? "").trim()) idsConMontoNoNumerico.add(s.ID_sesion);
				const saldoNum = calcularSaldoPendienteSesion(s);
				if (saldoNum > 0) {
					if (esBs) buckets[idxSes].saldosBs += saldoNum;
					else buckets[idxSes].saldosUsd += saldoNum;
				}
			}
		}
	}
	conMontoNoNumerico = idsConMontoNoNumerico.size;
	for (const mov of movimientos) {
		if (mov.Tipo !== "Entrada") continue;
		const mesMov = obtenerMesLocalDesdeIso(mov.Fecha);
		const idxMov = mesMov ? indicePorMes.get(mesMov) : void 0;
		if (idxMov === void 0) continue;
		const b = buckets[idxMov];
		b.entradasCount += 1;
		const item = indiceInv.mapaItems.get(mov.Item_ID);
		if (!item) {
			entradasItemFaltante += 1;
			continue;
		}
		const precio = Number.isFinite(item.Precio_unitario) ? Math.max(0, item.Precio_unitario) : 0;
		const cantidad = Number.isFinite(mov.Cantidad) ? Math.max(0, mov.Cantidad) : 0;
		b.gastoEntradasInventarioUsd += cantidad * precio;
	}
	const filas = buckets.map((b) => {
		const ingresosUsd = redondear2(b.ingresosUsd);
		const ingresosBs = redondear2(b.ingresosBs);
		const gastoMaterialRecetaUsd = redondear2(b.gastoMaterialRecetaUsd);
		const gastoEntradasInventarioUsd = redondear2(b.gastoEntradasInventarioUsd);
		const gastosTotalUsd = redondear2(b.gastoMaterialRecetaUsd + b.gastoEntradasInventarioUsd);
		const margenUsd = redondear2(ingresosUsd - gastosTotalUsd);
		const margenPct = ingresosUsd > 0 ? redondear1(margenUsd / ingresosUsd * 100) : null;
		return {
			claveMes: b.claveMes,
			etiquetaCorta: b.etiquetaCorta,
			etiquetaLarga: b.etiquetaLarga,
			esMesActual: b.esMesActual,
			sesionesFinalizadas: b.sesionesFinalizadas,
			entradasCount: b.entradasCount,
			ingresosUsd,
			ingresosBs,
			gastoMaterialRecetaUsd,
			gastoEntradasInventarioUsd,
			gastosTotalUsd,
			margenUsd,
			margenPct,
			senasUsd: redondear2(b.senasUsd),
			senasBs: redondear2(b.senasBs),
			saldosUsd: redondear2(b.saldosUsd),
			saldosBs: redondear2(b.saldosBs)
		};
	});
	const mesActual = filas[filas.length - 1];
	const totalSesionesFinalizadas = filas.reduce((acc, f) => acc + f.sesionesFinalizadas, 0);
	const totalIngresosUsd = redondear2(filas.reduce((acc, f) => acc + f.ingresosUsd, 0));
	const totalIngresosBs = redondear2(filas.reduce((acc, f) => acc + f.ingresosBs, 0));
	const totalGastoMaterialRecetaUsd = redondear2(filas.reduce((acc, f) => acc + f.gastoMaterialRecetaUsd, 0));
	const totalGastoEntradasInventarioUsd = redondear2(filas.reduce((acc, f) => acc + f.gastoEntradasInventarioUsd, 0));
	const totalGastosUsd = redondear2(totalGastoMaterialRecetaUsd + totalGastoEntradasInventarioUsd);
	const totalMargenUsd = redondear2(totalIngresosUsd - totalGastosUsd);
	const totalMargenPct = totalIngresosUsd > 0 ? redondear1(totalMargenUsd / totalIngresosUsd * 100) : null;
	const totalSenasUsd = redondear2(filas.reduce((acc, f) => acc + f.senasUsd, 0));
	const totalSenasBs = redondear2(filas.reduce((acc, f) => acc + f.senasBs, 0));
	const totalSaldosUsd = redondear2(filas.reduce((acc, f) => acc + f.saldosUsd, 0));
	const totalSaldosBs = redondear2(filas.reduce((acc, f) => acc + f.saldosBs, 0));
	return {
		rangoEtiqueta,
		filas,
		mesActual,
		totalSesionesFinalizadas,
		totalIngresosUsd,
		totalIngresosBs,
		totalGastoMaterialRecetaUsd,
		totalGastoEntradasInventarioUsd,
		totalGastosUsd,
		totalMargenUsd,
		totalMargenPct,
		totalSenasUsd,
		totalSenasBs,
		totalSaldosUsd,
		totalSaldosBs,
		tieneDatos: filas.some((f) => f.sesionesFinalizadas > 0 || f.entradasCount > 0 || f.ingresosUsd > 0 || f.ingresosBs > 0 || f.gastosTotalUsd > 0 || f.senasUsd > 0 || f.senasBs > 0 || f.saldosUsd > 0 || f.saldosBs > 0),
		hayMontosEnBs: totalIngresosBs > 0 || totalSenasBs > 0 || totalSaldosBs > 0,
		conMontoNoNumerico,
		sesionesFinalizadasSinReceta,
		sesionesConItemRecetaFaltante,
		entradasItemFaltante,
		hayUnidadesDistintas,
		catalogoAlLimite: items.length >= 500 || recetas.length >= 500,
		movimientosAlLimite: movimientos.length >= 500
	};
}
function formatearPorcentajeMargen(pct) {
	if (pct === null || !Number.isFinite(pct)) return "—";
	const redondeado = redondear1(pct);
	const negativo = redondeado < 0;
	const abs = Math.abs(redondeado);
	const fmt = formatNumero(abs, void 0, {
		minimumFractionDigits: abs % 1 === 0 ? 0 : 1,
		maximumFractionDigits: 1
	});
	return `${negativo ? "−" : ""}${fmt}%`;
}
// src/utils/estadisticasCsv.ts
var MENSAJE_SIN_DATOS_EXPORTAR_CSV = "No hay datos para exportar.";
function escaparCeldaCsv(valor) {
	if (valor === null || valor === void 0) return "";
	if (typeof valor === "number") return Number.isFinite(valor) ? String(valor) : "";
	let texto = String(valor);
	if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
	if (/[",\r\n]/.test(texto)) return `"${texto.replace(/"/g, "\"\"")}"`;
	return texto;
}
function filaCsv(celdas) {
	return celdas.map(escaparCeldaCsv).join(",");
}
function formatearFechaHoraLocal(fecha) {
	return `${formatearYmdLocal(fecha)} ${String(fecha.getHours()).padStart(2, "0")}:${String(fecha.getMinutes()).padStart(2, "0")}`;
}
function agregarMatrizMensual(lineas, titulo, columnaNombre, clavesMes, filas, totalesPorMes, totalGeneral, mensajeVacio) {
	lineas.push(filaCsv([titulo]));
	if (filas.length === 0) {
		lineas.push(filaCsv([mensajeVacio]));
		lineas.push("");
		return;
	}
	lineas.push(filaCsv([
		columnaNombre,
		...clavesMes,
		"Total"
	]));
	for (const f of filas) lineas.push(filaCsv([
		f.etiqueta,
		...f.conteos,
		f.total
	]));
	lineas.push(filaCsv([
		"Total",
		...totalesPorMes,
		totalGeneral
	]));
	lineas.push("");
}
function hayDatosParaExportarReportes(tendencias, cierres) {
	return !tendencias.datosInsuficientes || cierres.tieneDatos;
}
function construirCsvReportesEstadisticas({ tendencias, cierres, fechaGeneracion = /* @__PURE__ */ new Date(), notaInventarioIncompleto }) {
	const lineas = [];
	const clavesMesTend = tendencias.meses.map((m) => m.clave);
	lineas.push(filaCsv([`${BRAND_CONFIG.nombreEstudio} - Reportes de Estadísticas`]));
	lineas.push(filaCsv(["Fecha de generación", formatearFechaHoraLocal(fechaGeneracion)]));
	lineas.push(filaCsv(["Período analizado", tendencias.rangoEtiqueta]));
	lineas.push(filaCsv(["Base tendencias", `${tendencias.sesionesEvaluadas} de ${tendencias.sesionesTotalesRecibidas} sesiones (máx. 300 más recientes)`]));
	lineas.push("");
	lineas.push(filaCsv(["SECCION: TENDENCIAS (ULTIMOS 6 MESES)"]));
	lineas.push("");
	if (tendencias.datosInsuficientes) {
		lineas.push(filaCsv([MENSAJE_TENDENCIAS_INSUFICIENTES]));
		lineas.push("");
	} else {
		agregarMatrizMensual(lineas, "Arquetipos por mes", "Arquetipo", clavesMesTend, tendencias.totalArquetipos > 0 ? tendencias.arquetiposPorMes : [], tendencias.totalArquetiposPorMes, tendencias.totalArquetipos, "Sin sesiones con arquetipo definido en el período.");
		agregarMatrizMensual(lineas, "Estilos más pedidos por mes", "Estilo", clavesMesTend, tendencias.estilosPorMes, tendencias.totalEstilosPorMes, tendencias.totalEstilos, "Sin sesiones con estilo registrado en el período.");
		agregarMatrizMensual(lineas, "Zonas más tatuadas por mes", "Zona del cuerpo", clavesMesTend, tendencias.zonasPorMes, tendencias.totalZonasPorMes, tendencias.totalZonas, "Sin zonas corporales registradas en el período.");
		lineas.push(filaCsv(["Presupuesto promedio del cliente por mes (USD)"]));
		if (tendencias.mesesConPresupuesto === 0) lineas.push(filaCsv(["Sin presupuestos del cliente registrados en el período."]));
		else {
			lineas.push(filaCsv([
				"Mes",
				"Promedio USD",
				"Sesiones con dato"
			]));
			for (const p of tendencias.presupuestoPorMes) lineas.push(filaCsv([
				p.claveMes,
				p.promedioUsd,
				p.sesiones
			]));
			lineas.push(filaCsv([
				"Total período",
				tendencias.promedioGeneralPresupuestoUsd,
				tendencias.totalSesionesConPresupuesto
			]));
		}
		lineas.push("");
		lineas.push(filaCsv(["Tasa de conversión (ritual a cita) por mes"]));
		if (tendencias.totalClientesRitualUnicos === 0) lineas.push(filaCsv(["Sin sesiones con ritual completado en el período."]));
		else {
			lineas.push(filaCsv([
				"Mes",
				"Clientes con ritual",
				"Agendaron cita",
				"Tasa de conversión %"
			]));
			for (const f of tendencias.conversionPorMes) lineas.push(filaCsv([
				f.claveMes,
				f.clientesRitual,
				f.clientesAgendaron,
				f.tasaPct
			]));
			lineas.push(filaCsv([
				"Total (únicos)",
				tendencias.totalClientesRitualUnicos,
				tendencias.totalClientesConvertidosUnicos,
				tendencias.tasaConversionGlobalPct
			]));
		}
		lineas.push("");
	}
	lineas.push(filaCsv(["SECCION: CIERRES (ULTIMOS 6 MESES)"]));
	if (notaInventarioIncompleto) lineas.push(filaCsv(["Nota", notaInventarioIncompleto]));
	lineas.push("");
	if (!cierres.tieneDatos) lineas.push(filaCsv([MENSAJE_SIN_DATOS_CIERRES]));
	else {
		lineas.push(filaCsv([
			"Mes",
			"Sesiones finalizadas",
			"Ingresos USD",
			"Ingresos Bs (BCV)",
			"Gastos material receta USD",
			"Gastos entradas inventario USD",
			"Gastos totales USD",
			"Margen USD",
			"Margen %",
			"Seña cobrada USD",
			"Seña cobrada Bs (BCV)",
			"Saldo pendiente USD",
			"Saldo pendiente Bs (BCV)"
		]));
		for (const f of cierres.filas) lineas.push(filaCsv([
			f.claveMes,
			f.sesionesFinalizadas,
			f.ingresosUsd,
			f.ingresosBs,
			f.gastoMaterialRecetaUsd,
			f.gastoEntradasInventarioUsd,
			f.gastosTotalUsd,
			f.margenUsd,
			f.margenPct,
			f.senasUsd,
			f.senasBs,
			f.saldosUsd,
			f.saldosBs
		]));
		lineas.push(filaCsv([
			"Total 6 meses",
			cierres.totalSesionesFinalizadas,
			cierres.totalIngresosUsd,
			cierres.totalIngresosBs,
			cierres.totalGastoMaterialRecetaUsd,
			cierres.totalGastoEntradasInventarioUsd,
			cierres.totalGastosUsd,
			cierres.totalMargenUsd,
			cierres.totalMargenPct,
			cierres.totalSenasUsd,
			cierres.totalSenasBs,
			cierres.totalSaldosUsd,
			cierres.totalSaldosBs
		]));
	}
	return {
		contenido: `\uFEFF${lineas.join("\r\n")}`,
		nombreArchivo: `${BRAND_CONFIG.prefijoArchivo.toLowerCase()}-reportes-${formatearYmdLocal(fechaGeneracion)}.csv`
	};
}
// src/components/EstadisticasView.tsx
var import_jsx_runtime = require_jsx_runtime();
var SEIS_ARQUETIPOS = ARQUETIPOS_TENDENCIAS;
var COLOR_ARQUETIPO_SVG = {
	Estructuralista: "#181818",
	Alquimista: "#9E2A2B",
	Centinela: "#B45309",
	Nómada: "#2F6B5E",
	Ancla: "#4A5D7A",
	Observador: "#9A7B56"
};
var CLASE_SWATCH_ARQUETIPO = {
	Estructuralista: "bg-[#181818]",
	Alquimista: "bg-[#9E2A2B]",
	Centinela: "bg-[#B45309]",
	Nómada: "bg-[#2F6B5E]",
	Ancla: "bg-[#4A5D7A]",
	Observador: "bg-[#9A7B56]"
};
var LIMITE_FILAS_TABLA_TENDENCIAS = 10;
function parsearMontoNumerico(texto) {
	const limpio = (texto ?? "").trim();
	if (!limpio) return null;
	const coincidencias = limpio.match(/\d+(?:[.,]\d+)?/g);
	if (!coincidencias || coincidencias.length === 0) return null;
	const numeros = coincidencias.map((n) => Number(n.replace(",", "."))).filter((n) => Number.isFinite(n) && n >= 0);
	if (numeros.length === 0) return null;
	if (numeros.length === 1) return numeros[0];
	return (Math.min(...numeros) + Math.max(...numeros)) / 2;
}
function formatearUsd(valor) {
	if (valor === null || !Number.isFinite(valor)) return "—";
	const redondeado = Math.round(valor * 100) / 100;
	return Number.isInteger(redondeado) ? `$${redondeado}` : `$${redondeado.toFixed(2)}`;
}
function capitalizarZona(texto) {
	const limpio = texto.trim().replace(/\s+/g, " ");
	if (!limpio) return "";
	return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}
function formatearListaEs(items) {
	if (items.length === 0) return "";
	if (items.length === 1) return items[0];
	if (items.length === 2) return `${items[0]} y ${items[1]}`;
	return `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;
}
var EstadisticasView = ({ onIrASesiones }) => {
	const { regionLocale } = useTranslation();
	const [clientes, setClientes] = (0, import_react.useState)([]);
	const [sesiones, setSesiones] = (0, import_react.useState)([]);
	const [cargando, setCargando] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [calculadoEn, setCalculadoEn] = (0, import_react.useState)(null);
	const [itemsInv, setItemsInv] = (0, import_react.useState)([]);
	const [recetasInv, setRecetasInv] = (0, import_react.useState)([]);
	const [movimientosInv, setMovimientosInv] = (0, import_react.useState)([]);
	const [capturasInv, setCapturasInv] = (0, import_react.useState)([]);
	const [turnosTrabajo, setTurnosTrabajo] = (0, import_react.useState)([]);
	const [errorInventarioCierres, setErrorInventarioCierres] = (0, import_react.useState)(null);
	const [verTodosEstilosTend, setVerTodosEstilosTend] = (0, import_react.useState)(false);
	const [verTodasZonasTend, setVerTodasZonasTend] = (0, import_react.useState)(false);
	const [estadoCsv, setEstadoCsv] = (0, import_react.useState)(null);
	const cargaReqIdRef = (0, import_react.useRef)(0);
	const cargarEstadisticas = (0, import_react.useCallback)(async () => {
		const reqId = ++cargaReqIdRef.current;
		setCargando(true);
		setError(null);
		setErrorInventarioCierres(null);
		setEstadoCsv(null);
		try {
			const [resBase, resInv, resCapturas, resTurnos] = await Promise.allSettled([
				obtenerDatosParaEstadisticas(),
				Promise.all([
					obtenerItemsInventarioUnaVez(),
					obtenerRecetasInventarioUnaVez(),
					obtenerMovimientosInventarioUnaVez(500)
				]),
				obtenerCapturasInvitadosUnaVez({
					esDueno: true,
					artistaUid: ""
				}),
				obtenerTurnosTrabajo({
					esDueno: true,
					artistaUid: ""
				})
			]);
			if (reqId !== cargaReqIdRef.current) return;
			if (resBase.status === "rejected") throw resBase.reason;
			setClientes(resBase.value.clientes);
			setSesiones(resBase.value.sesiones);
			setCapturasInv(resCapturas.status === "fulfilled" ? resCapturas.value : []);
			setTurnosTrabajo(resTurnos.status === "fulfilled" ? resTurnos.value : []);
			if (resInv.status === "fulfilled") {
				const [items, recetas, movimientos] = resInv.value;
				setItemsInv(items);
				setRecetasInv(recetas);
				setMovimientosInv(movimientos);
			} else {
				setItemsInv([]);
				setRecetasInv([]);
				setMovimientosInv([]);
				setErrorInventarioCierres("No se pudieron cargar ítems, recetas o movimientos de inventario; los gastos de cierres podrían mostrarse incompletos.");
			}
			setCalculadoEn(/* @__PURE__ */ new Date());
		} catch (err) {
			if (reqId !== cargaReqIdRef.current) return;
			setError(err instanceof Error ? err.message : "No se pudieron cargar los datos de estadísticas.");
		} finally {
			if (reqId === cargaReqIdRef.current) setCargando(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		cargarEstadisticas();
		return () => {
			cargaReqIdRef.current += 1;
		};
	}, [cargarEstadisticas]);
	const metricas = (0, import_react.useMemo)(() => {
		const totalClientes = clientes.length;
		const totalSesiones = sesiones.length;
		let sesionesPendientes = 0;
		let sesionesConfirmadas = 0;
		for (const s of sesiones) {
			if (s.Estado === "Pendiente") sesionesPendientes += 1;
			if (s.Estado === "Confirmada") sesionesConfirmadas += 1;
		}
		const sesionesOrdenadas = [...sesiones].sort((a, b) => {
			const fechaCmp = (b.Fecha_sesión || "").localeCompare(a.Fecha_sesión || "");
			if (fechaCmp !== 0) return fechaCmp;
			return (b.ID_sesion || "").localeCompare(a.ID_sesion || "");
		});
		const clientePorCorreo = /* @__PURE__ */ new Map();
		const clienteNotasPorId = /* @__PURE__ */ new Map();
		for (const c of clientes) {
			if (c.ID_cliente && c.Notas) clienteNotasPorId.set(c.ID_cliente, c.Notas);
			if (c.Correo) clientePorCorreo.set(normalizarCorreo(c.Correo), c.ID_cliente);
		}
		const arquetipoPorCliente = /* @__PURE__ */ new Map();
		for (const s of sesionesOrdenadas) {
			const arq = (s.Arquetipo || "").trim();
			if (!SEIS_ARQUETIPOS.includes(arq)) continue;
			const claveCliente = (s.Cliente_ID || "").trim() || clientePorCorreo.get(normalizarCorreo(s.Correo_cliente || "")) || normalizarCorreo(s.Correo_cliente || "");
			if (!claveCliente || arquetipoPorCliente.has(claveCliente)) continue;
			arquetipoPorCliente.set(claveCliente, arq);
		}
		const conteoArquetipos = /* @__PURE__ */ new Map();
		for (const arq of SEIS_ARQUETIPOS) conteoArquetipos.set(arq, 0);
		for (const arq of arquetipoPorCliente.values()) conteoArquetipos.set(arq, (conteoArquetipos.get(arq) ?? 0) + 1);
		const clientesConArquetipo = arquetipoPorCliente.size;
		const clientesSinArquetipo = Math.max(0, totalClientes - clientesConArquetipo);
		const maxClientesArquetipo = Math.max(1, ...Array.from(conteoArquetipos.values()));
		const distribucionArquetipos = SEIS_ARQUETIPOS.map((arq) => {
			const cantidad = conteoArquetipos.get(arq) ?? 0;
			return {
				arquetipo: arq,
				cantidad,
				porcentaje: clientesConArquetipo > 0 ? Math.round(cantidad / clientesConArquetipo * 100) : 0,
				alturaPct: Math.round(cantidad / maxClientesArquetipo * 100)
			};
		});
		const mapaEstilos = /* @__PURE__ */ new Map();
		let totalConEstilo = 0;
		for (const s of sesiones) {
			const estilo = (s.Estilo_recomendado || "").trim();
			if (!estilo) continue;
			totalConEstilo += 1;
			mapaEstilos.set(estilo, (mapaEstilos.get(estilo) ?? 0) + 1);
		}
		const estilosMasPedidos = Array.from(mapaEstilos.entries()).map(([etiqueta, cantidad]) => ({
			etiqueta,
			cantidad,
			porcentaje: totalConEstilo > 0 ? Math.round(cantidad / totalConEstilo * 100) : 0
		})).sort((a, b) => b.cantidad - a.cantidad || a.etiqueta.localeCompare(b.etiqueta, "es"));
		const mapaZonas = /* @__PURE__ */ new Map();
		let totalConZona = 0;
		for (const s of sesiones) {
			const zonasSesion = Array.isArray(s.Piezas) && s.Piezas.length > 0 ? s.Piezas.map((p) => p.Zona || "").filter(Boolean) : [s.Zona || ""];
			for (const zRaw of zonasSesion) {
				const zonaLimpia = capitalizarZona(zRaw);
				if (!zonaLimpia) continue;
				totalConZona += 1;
				const clave = zonaLimpia.toLowerCase();
				const previo = mapaZonas.get(clave);
				if (previo) previo.cantidad += 1;
				else mapaZonas.set(clave, {
					etiqueta: zonaLimpia,
					cantidad: 1
				});
			}
		}
		const zonasMasTatuadas = Array.from(mapaZonas.values()).map(({ etiqueta, cantidad }) => ({
			etiqueta,
			cantidad,
			porcentaje: totalConZona > 0 ? Math.round(cantidad / totalConZona * 100) : 0
		})).sort((a, b) => b.cantidad - a.cantidad || a.etiqueta.localeCompare(b.etiqueta, "es"));
		const acumPresupuesto = /* @__PURE__ */ new Map();
		for (const arq of SEIS_ARQUETIPOS) acumPresupuesto.set(arq, {
			sesiones: 0,
			sumaPresupuesto: 0,
			cuentaPresupuesto: 0,
			sumaMontoAcordado: 0,
			cuentaMontoAcordado: 0
		});
		for (const s of sesiones) {
			const arq = (s.Arquetipo || "").trim();
			const bucket = acumPresupuesto.get(arq);
			if (!bucket) continue;
			bucket.sesiones += 1;
			const presupuestoNum = parsearMontoNumerico(s.Presupuesto_estimado);
			if (presupuestoNum !== null) {
				bucket.sumaPresupuesto += presupuestoNum;
				bucket.cuentaPresupuesto += 1;
			}
			const montoAcordadoNum = parsearMontoNumerico(s.Monto_acordado);
			if (montoAcordadoNum !== null) {
				bucket.sumaMontoAcordado += montoAcordadoNum;
				bucket.cuentaMontoAcordado += 1;
			}
		}
		const presupuestoPorArquetipo = SEIS_ARQUETIPOS.map((arq) => {
			const b = acumPresupuesto.get(arq);
			return {
				arquetipo: arq,
				sesiones: b.sesiones,
				presupuestoPromedio: b.cuentaPresupuesto > 0 ? b.sumaPresupuesto / b.cuentaPresupuesto : null,
				montoAcordadoPromedio: b.cuentaMontoAcordado > 0 ? b.sumaMontoAcordado / b.cuentaMontoAcordado : null,
				sesionesConMonto: b.cuentaMontoAcordado
			};
		});
		const presupuestoPorCliente = /* @__PURE__ */ new Map();
		for (const s of sesionesOrdenadas) {
			const claveCliente = (s.Cliente_ID || "").trim() || clientePorCorreo.get(normalizarCorreo(s.Correo_cliente || "")) || normalizarCorreo(s.Correo_cliente || "");
			if (!claveCliente || presupuestoPorCliente.has(claveCliente)) continue;
			let rango = (s.Presupuesto_cliente || "").trim();
			if (!rango) rango = (obtenerAnalisisPresupuestoDeSesion({
				analisisPresupuesto: s.Analisis_presupuesto,
				presupuestoCliente: s.Presupuesto_cliente,
				notasCliente: clienteNotasPorId.get(claveCliente)
			})?.presupuestoCliente || "").trim();
			if (rango) presupuestoPorCliente.set(claveCliente, rango);
		}
		const clientesConPresupuesto = presupuestoPorCliente.size;
		const mapaPresupuestos = /* @__PURE__ */ new Map();
		for (const rango of presupuestoPorCliente.values()) mapaPresupuestos.set(rango, (mapaPresupuestos.get(rango) ?? 0) + 1);
		const ordenRangos = new Map(RANGOS_PRESUPUESTO_OPCIONES.map((r, i) => [r, i]));
		const presupuestosMasFrecuentes = Array.from(mapaPresupuestos.entries()).map(([etiqueta, cantidad]) => ({
			etiqueta,
			cantidad,
			porcentaje: clientesConPresupuesto > 0 ? Math.round(cantidad / clientesConPresupuesto * 100) : 0
		})).sort((a, b) => {
			if (b.cantidad !== a.cantidad) return b.cantidad - a.cantidad;
			const oa = ordenRangos.get(a.etiqueta) ?? Number.MAX_SAFE_INTEGER;
			const ob = ordenRangos.get(b.etiqueta) ?? Number.MAX_SAFE_INTEGER;
			if (oa !== ob) return oa - ob;
			return a.etiqueta.localeCompare(b.etiqueta, "es");
		});
		const recomendacionesPortafolio = [];
		const topArquetipos = [...distribucionArquetipos].filter((a) => a.cantidad > 0).sort((a, b) => b.cantidad - a.cantidad || a.arquetipo.localeCompare(b.arquetipo, "es")).slice(0, 2);
		if (topArquetipos.length > 0) {
			const nombresArq = formatearListaEs(topArquetipos.map((a) => a.arquetipo));
			const estilosAsoc = Array.from(new Set(topArquetipos.map((a) => obtenerRecomendacionesArquetipo({ arquetipo: a.arquetipo })?.estilo || "").filter(Boolean)));
			if (estilosAsoc.length > 0) recomendacionesPortafolio.push({
				clave: "arquetipos",
				categoria: "Arquetipos",
				texto: `Tus arquetipos más frecuentes son ${nombresArq}. Tu portafolio debería tener más piezas de ${formatearListaEs(estilosAsoc)}.`
			});
		}
		const topEstilos = estilosMasPedidos.slice(0, 2);
		if (topEstilos.length > 0) {
			const nombresEstilos = formatearListaEs(topEstilos.map((e) => e.etiqueta));
			recomendacionesPortafolio.push({
				clave: "estilos",
				categoria: "Estilos",
				texto: `Tus estilos más pedidos son ${nombresEstilos}. Si no tienes piezas de ${nombresEstilos} en tu portafolio, estás perdiendo clientes.`
			});
		}
		const topZonas = zonasMasTatuadas.slice(0, 2);
		if (topZonas.length > 0) {
			const nombresZonas = formatearListaEs(topZonas.map((z) => z.etiqueta));
			recomendacionesPortafolio.push({
				clave: "zonas",
				categoria: "Zonas",
				texto: `Tus zonas más tatuadas son ${nombresZonas}. Muestra más piezas de ${nombresZonas} en tu portafolio.`
			});
		}
		const topPresupuesto = presupuestosMasFrecuentes[0];
		if (topPresupuesto && clientesConPresupuesto > 0) recomendacionesPortafolio.push({
			clave: "presupuesto",
			categoria: "Presupuesto",
			texto: `El ${topPresupuesto.porcentaje}% de tus clientes tiene presupuesto ${topPresupuesto.etiqueta}. Tu portafolio debería tener piezas en ese rango.`
		});
		return {
			totalClientes,
			totalSesiones,
			sesionesPendientes,
			sesionesConfirmadas,
			clientesConArquetipo,
			clientesSinArquetipo,
			distribucionArquetipos,
			estilosMasPedidos,
			totalConEstilo,
			zonasMasTatuadas,
			totalConZona,
			presupuestoPorArquetipo,
			recomendacionesPortafolio,
			clientesConPresupuesto
		};
	}, [clientes, sesiones]);
	const tendencias = (0, import_react.useMemo)(() => calcularTendenciasMensuales(sesiones, clientes, calculadoEn ?? /* @__PURE__ */ new Date()), [
		sesiones,
		clientes,
		calculadoEn
	]);
	const cierres = (0, import_react.useMemo)(() => calcularCierresMensuales({
		sesiones,
		items: itemsInv,
		recetas: recetasInv,
		movimientos: movimientosInv,
		fechaReferencia: calculadoEn ?? /* @__PURE__ */ new Date()
	}), [
		sesiones,
		itemsInv,
		recetasInv,
		movimientosInv,
		calculadoEn
	]);
	const monitoreoOrigen = (0, import_react.useMemo)(() => calcularMonitoreoOrigen({
		sesiones,
		capturas: capturasInv
	}), [sesiones, capturasInv]);
	const promediosTrabajo = (0, import_react.useMemo)(() => calcularPromediosTrabajo({
		turnos: turnosTrabajo,
		monitoreo: monitoreoOrigen
	}), [turnosTrabajo, monitoreoOrigen]);
	const handleExportarReportesCsv = (0, import_react.useCallback)(() => {
		if (!hayDatosParaExportarReportes(tendencias, cierres)) {
			setEstadoCsv({
				tipo: "aviso",
				texto: MENSAJE_SIN_DATOS_EXPORTAR_CSV
			});
			return;
		}
		try {
			const { contenido, nombreArchivo } = construirCsvReportesEstadisticas({
				tendencias,
				cierres,
				fechaGeneracion: /* @__PURE__ */ new Date(),
				notaInventarioIncompleto: errorInventarioCierres
			});
			const blob = new Blob([contenido], { type: "text/csv;charset=utf-8;" });
			const url = URL.createObjectURL(blob);
			const link = document.createElement("a");
			link.href = url;
			link.download = nombreArchivo;
			document.body.appendChild(link);
			link.click();
			link.remove();
			window.setTimeout(() => URL.revokeObjectURL(url), 1e3);
			setEstadoCsv({
				tipo: "ok",
				texto: `Reportes exportados en ${nombreArchivo}.`
			});
		} catch {
			setEstadoCsv({
				tipo: "aviso",
				texto: "No se pudo generar el archivo CSV en este navegador."
			});
		}
	}, [
		tendencias,
		cierres,
		errorInventarioCierres
	]);
	if (cargando) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		"aria-busy": "true",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
				children: [
					0,
					1,
					2,
					3
				].map((idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "dinky-paper-sheet p-5 h-24 animate-pulse",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3 w-24 bg-[#D8CEB6] rounded mb-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-7 w-14 bg-[#D8CEB6] rounded" })]
				}, idx))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "dinky-paper-sheet p-6 h-72 animate-pulse",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4 w-48 bg-[#D8CEB6] rounded mb-6" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-44 bg-[#F4F1EA] rounded" })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-2 gap-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dinky-paper-sheet p-6 h-60 animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dinky-paper-sheet p-6 h-60 animate-pulse" })]
			})
		]
	});
	if (error) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "dinky-paper-sheet border-[#FECACA] p-8 text-center space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BinderClip, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-[#991B1B]",
				children: error
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DinkyMotionButton, {
				type: "button",
				onClick: () => void cargarEstadisticas(),
				className: "px-4 py-2 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] transition-colors inline-flex items-center gap-2 whitespace-nowrap",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
					className: "w-4 h-4",
					"aria-hidden": "true"
				}), "Reintentar"]
			})
		]
	});
	const bloqueRecomendacionesPortafolio = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "dinky-paper-sheet",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BinderClip, { align: "right" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-6 py-4 border-b border-[#181818]/15 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lightbulb, {
						className: "w-4 h-4 text-[#9E2A2B] shrink-0 mt-0.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-heading text-base font-semibold uppercase tracking-wide text-[#181818]",
						children: "Recomendaciones de portafolio"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-[#55534D] mt-0.5",
						children: "Sugerencias calculadas al abrir Estadísticas a partir del corte actual"
					})] })]
				}), metricas.clientesConPresupuesto > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-[11px] text-[#55534D] tabular-nums shrink-0",
					children: [
						"Presupuesto: ",
						metricas.clientesConPresupuesto,
						" ",
						metricas.clientesConPresupuesto === 1 ? "cliente" : "clientes",
						" con rango"
					]
				})]
			}),
			metricas.recomendacionesPortafolio.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-6 text-sm text-[#55534D]",
				children: "Aún no hay suficientes datos para generar recomendaciones de portafolio."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "divide-y divide-[#181818]/12",
				children: metricas.recomendacionesPortafolio.map((rec) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "px-6 py-4 flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] font-heading uppercase tracking-wider font-semibold text-[#9E2A2B] sm:w-28 shrink-0",
						children: rec.categoria
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-[#181818] leading-relaxed",
						children: rec.texto
					})]
				}, rec.clave))
			})
		]
	});
	const renderTablaFrecuenciaMensual = (opts) => {
		if (opts.filas.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-[#55534D] py-3",
			children: opts.mensajeVacio
		});
		const hayMas = opts.filas.length > LIMITE_FILAS_TABLA_TENDENCIAS;
		const visibles = hayMas && !opts.mostrarTodas ? opts.filas.slice(0, LIMITE_FILAS_TABLA_TENDENCIAS) : opts.filas;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "overflow-x-auto border border-[#181818]/12 rounded-[4px] bg-white/70",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-left border-collapse text-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-b border-[#181818]/15 bg-[#F4F1EA] text-[11px] font-medium text-[#55534D]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-2 px-3 min-w-[160px]",
									children: opts.columnaNombre
								}),
								tendencias.meses.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-2 px-2.5 text-right whitespace-nowrap font-mono",
									children: m.etiquetaCorta
								}, m.clave)),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-2 px-3 text-right whitespace-nowrap font-semibold text-[#181818]",
									children: "Total"
								})
							]
						}) }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-[#181818]/10",
							children: visibles.map((fila) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "hover:bg-[#F4F1EA]/55 transition-colors",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-2 px-3 font-medium text-[#181818]",
										children: fila.etiqueta
									}),
									fila.conteos.map((valor, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: `py-2 px-2.5 text-right font-mono tabular-nums ${valor > 0 ? "text-[#181818]" : "text-[#55534D]/55"}`,
										children: valor > 0 ? valor : "0"
									}, tendencias.meses[idx].clave)),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-2 px-3 text-right font-mono tabular-nums font-semibold text-[#181818]",
										children: fila.total
									})
								]
							}, fila.clave))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("tfoot", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-t border-[#181818]/20 bg-[#F4F1EA]/70 font-semibold text-[#181818]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2 px-3",
									children: "Total"
								}),
								opts.totalesPorMes.map((valor, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2 px-2.5 text-right font-mono tabular-nums",
									children: valor
								}, tendencias.meses[idx].clave)),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2 px-3 text-right font-mono tabular-nums",
									children: opts.totalGeneral
								})
							]
						}) })
					]
				})
			}), hayMas && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: opts.onToggleTodas,
				className: "text-xs font-medium text-[#9E2A2B] hover:underline",
				children: opts.mostrarTodas ? `Mostrar solo los ${LIMITE_FILAS_TABLA_TENDENCIAS} principales` : `${opts.etiquetaToggle} (${opts.filas.length})`
			})]
		});
	};
	const bloqueTendencias = (() => {
		const maxArqMes = Math.max(1, ...tendencias.totalArquetiposPorMes);
		const svgW = 620;
		const barH = 210;
		const padL = 36;
		const plotW = 568;
		const plotH = 154;
		const slotW = plotW / tendencias.meses.length;
		const anchoBarra = Math.min(48, Math.round(slotW * .56));
		const ticksArq = Array.from(/* @__PURE__ */ new Set([
			0,
			Math.ceil(maxArqMes / 2),
			maxArqMes
		])).sort((a, b) => a - b);
		const lineH = 210;
		const lPadL = 52;
		const lPlotW = 544;
		const lPlotH = 150;
		const valoresPres = tendencias.presupuestoPorMes.map((p) => p.promedioUsd).filter((v) => v !== null && Number.isFinite(v));
		const maxPresRaw = valoresPres.length > 0 ? Math.max(...valoresPres) : 100;
		const techoPres = Math.max(10, Math.ceil(maxPresRaw / 10) * 10);
		const ticksPres = [
			0,
			Math.round(techoPres / 2),
			techoPres
		];
		const puntosPresSvg = tendencias.presupuestoPorMes.map((p, idx) => {
			const cx = lPadL + (tendencias.meses.length > 1 ? idx / (tendencias.meses.length - 1) * lPlotW : lPlotW / 2);
			const cy = p.promedioUsd !== null ? 176 - p.promedioUsd / techoPres * lPlotH : null;
			return {
				...p,
				cx,
				cy,
				idx
			};
		});
		const segmentosLinea = [];
		let puntoPrevio = null;
		for (const pt of puntosPresSvg) {
			if (pt.cy === null) continue;
			if (puntoPrevio !== null) segmentosLinea.push({
				x1: puntoPrevio.cx,
				y1: puntoPrevio.cy,
				x2: pt.cx,
				y2: pt.cy,
				conSalto: pt.idx - puntoPrevio.idx > 1
			});
			puntoPrevio = {
				cx: pt.cx,
				cy: pt.cy,
				idx: pt.idx
			};
		}
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			id: "tendencias",
			"aria-labelledby": "titulo-tendencias",
			className: "dinky-paper-sheet",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BinderClip, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-6 py-4 border-b border-[#181818]/15 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, {
							className: "w-4 h-4 text-[#9E2A2B] shrink-0 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "titulo-tendencias",
							className: "font-heading text-base font-semibold uppercase tracking-wide text-[#181818]",
							children: "Tendencias"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-[#55534D] mt-0.5",
							children: [
								"Evolución de los últimos 6 meses (",
								tendencias.rangoEtiqueta,
								") · calculado al abrir Estadísticas (hasta ",
								300,
								" sesiones más recientes)"
							]
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-[11px] text-[#55534D] tabular-nums shrink-0",
						children: [
							tendencias.mesesConDatos,
							" de 6 meses con datos ·",
							" ",
							tendencias.sesionesEnVentana,
							" ",
							tendencias.sesionesEnVentana === 1 ? "sesión" : "sesiones"
						]
					})]
				}),
				tendencias.datosInsuficientes ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-8 text-center space-y-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium text-[#181818]",
						children: MENSAJE_TENDENCIAS_INSUFICIENTES
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-[#55534D]",
						children: [
							"Se necesitan sesiones registradas en al menos 2 meses distintos dentro de los últimos 6 meses (",
							tendencias.rangoEtiqueta,
							")."
						]
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "divide-y divide-[#181818]/15",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6 space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-heading text-sm font-semibold uppercase tracking-wide text-[#181818]",
									children: "Arquetipos por mes"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-[#55534D]",
									children: "Distribución mensual de sesiones con arquetipo definido (últimos 6 meses)"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs text-[#55534D] tabular-nums shrink-0",
									children: [
										tendencias.totalArquetipos,
										" ",
										tendencias.totalArquetipos === 1 ? "sesión" : "sesiones"
									]
								})]
							}), tendencias.totalArquetipos === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-[#55534D] py-2",
								children: "No hay sesiones con arquetipo definido en los últimos 6 meses."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#55534D]",
									children: ARQUETIPOS_TENDENCIAS.map((arq) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `w-2.5 h-2.5 rounded-[2px] shrink-0 ${CLASE_SWATCH_ARQUETIPO[arq]}`,
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: arq })]
									}, arq))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "overflow-x-auto rounded-[4px] border border-[#181818]/12 bg-[#F4F1EA]/45 p-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "min-w-[460px]",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
											viewBox: `0 0 ${svgW} ${barH}`,
											className: "w-full h-auto max-h-[240px]",
											role: "img",
											"aria-label": "Gráfico de barras apiladas de arquetipos por mes en los últimos 6 meses",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("title", { children: "Arquetipos por mes (últimos 6 meses)" }),
												ticksArq.map((tick) => {
													const y = 176 - tick / maxArqMes * plotH;
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
														x1: padL,
														y1: y,
														x2: 604,
														y2: y,
														stroke: "#181818",
														strokeOpacity: tick === 0 ? .25 : .1,
														strokeDasharray: tick === 0 ? void 0 : "3 3"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
														x: 28,
														y: y + 4,
														textAnchor: "end",
														fontSize: "10",
														fill: "#55534D",
														className: "font-mono",
														children: tick
													})] }, tick);
												}),
												tendencias.meses.map((mes, idx) => {
													const xCentro = padL + slotW * idx + slotW / 2;
													const xBar = xCentro - anchoBarra / 2;
													const totalMes = tendencias.totalArquetiposPorMes[idx];
													let yCursor = 176;
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
														totalMes === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
															x: xBar,
															y: 173,
															width: anchoBarra,
															height: 3,
															rx: 1,
															fill: "#CFC5AF",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("title", { children: [mes.etiquetaLarga, ": 0 sesiones"] })
														}) : tendencias.arquetiposPorMes.map((fila) => {
															const cant = fila.conteos[idx];
															if (cant <= 0) return null;
															const segH = Math.max(2, cant / maxArqMes * plotH);
															const ySeg = yCursor - segH;
															yCursor = ySeg;
															const arqNombre = fila.clave;
															return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
																x: xBar,
																y: ySeg,
																width: anchoBarra,
																height: segH,
																fill: COLOR_ARQUETIPO_SVG[arqNombre],
																stroke: "#FBF9F4",
																strokeWidth: .75,
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("title", { children: [
																	mes.etiquetaLarga,
																	" · ",
																	fila.etiqueta,
																	":",
																	" ",
																	cant
																] })
															}, fila.clave);
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
															x: xCentro,
															y: Math.max(12, yCursor - 6),
															textAnchor: "middle",
															fontSize: "11",
															fontWeight: "600",
															fill: totalMes > 0 ? "#181818" : "#55534D",
															className: "font-mono",
															children: totalMes
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
															x: xCentro,
															y: 195,
															textAnchor: "middle",
															fontSize: "10",
															fill: "#55534D",
															className: "font-mono",
															children: mes.etiquetaCorta
														})
													] }, mes.clave);
												})
											]
										})
									})
								}),
								renderTablaFrecuenciaMensual({
									filas: tendencias.arquetiposPorMes,
									totalesPorMes: tendencias.totalArquetiposPorMes,
									totalGeneral: tendencias.totalArquetipos,
									columnaNombre: "Arquetipo",
									mensajeVacio: "",
									mostrarTodas: true,
									onToggleTodas: () => void 0,
									etiquetaToggle: ""
								})
							] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-heading text-sm font-semibold uppercase tracking-wide text-[#181818]",
									children: "Estilos más pedidos por mes"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-[#55534D]",
									children: "Usa el estilo registrado en la sesión (o el estilo recomendado si aún no fue editado)"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs text-[#55534D] tabular-nums shrink-0",
									children: [
										tendencias.totalEstilos,
										" ",
										tendencias.totalEstilos === 1 ? "sesión" : "sesiones"
									]
								})]
							}), renderTablaFrecuenciaMensual({
								filas: tendencias.estilosPorMes,
								totalesPorMes: tendencias.totalEstilosPorMes,
								totalGeneral: tendencias.totalEstilos,
								columnaNombre: "Estilo",
								mensajeVacio: "No hay sesiones con estilo registrado en los últimos 6 meses.",
								mostrarTodas: verTodosEstilosTend,
								onToggleTodas: () => setVerTodosEstilosTend((prev) => !prev),
								etiquetaToggle: "Ver todos los estilos"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-heading text-sm font-semibold uppercase tracking-wide text-[#181818]",
									children: "Zonas más tatuadas por mes"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-[#55534D]",
									children: "Frecuencia mensual por zona corporal (incluye piezas múltiples; omite \"Por definir\")"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs text-[#55534D] tabular-nums shrink-0",
									children: [
										tendencias.totalZonas,
										" ",
										tendencias.totalZonas === 1 ? "registro" : "registros"
									]
								})]
							}), renderTablaFrecuenciaMensual({
								filas: tendencias.zonasPorMes,
								totalesPorMes: tendencias.totalZonasPorMes,
								totalGeneral: tendencias.totalZonas,
								columnaNombre: "Zona del cuerpo",
								mensajeVacio: "No hay zonas corporales registradas en los últimos 6 meses.",
								mostrarTodas: verTodasZonasTend,
								onToggleTodas: () => setVerTodasZonasTend((prev) => !prev),
								etiquetaToggle: "Ver todas las zonas"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6 space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-heading text-sm font-semibold uppercase tracking-wide text-[#181818]",
									children: "Presupuesto promedio por mes"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-[#55534D]",
									children: "Promedio mensual del presupuesto del cliente en USD (punto medio de cada rango registrado)"
								})] }), tendencias.promedioGeneralPresupuestoUsd !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs text-[#181818] font-mono tabular-nums font-semibold shrink-0",
									children: ["Prom. 6m: ", formatearUsd(tendencias.promedioGeneralPresupuestoUsd)]
								})]
							}), tendencias.mesesConPresupuesto === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-[#55534D] py-2",
								children: "No hay presupuestos del cliente registrados en los últimos 6 meses."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "overflow-x-auto rounded-[4px] border border-[#181818]/12 bg-[#F4F1EA]/45 p-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "min-w-[460px]",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
											viewBox: `0 0 ${svgW} ${lineH}`,
											className: "w-full h-auto max-h-[240px]",
											role: "img",
											"aria-label": "Gráfico de línea del presupuesto promedio del cliente por mes en los últimos 6 meses",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("title", { children: "Presupuesto promedio del cliente por mes (USD)" }),
												ticksPres.map((tick) => {
													const y = 176 - tick / techoPres * lPlotH;
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
														x1: lPadL,
														y1: y,
														x2: 596,
														y2: y,
														stroke: "#181818",
														strokeOpacity: tick === 0 ? .25 : .1,
														strokeDasharray: tick === 0 ? void 0 : "3 3"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("text", {
														x: 44,
														y: y + 4,
														textAnchor: "end",
														fontSize: "10",
														fill: "#55534D",
														className: "font-mono",
														children: ["$", tick]
													})] }, tick);
												}),
												segmentosLinea.map((seg, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
													x1: seg.x1,
													y1: seg.y1,
													x2: seg.x2,
													y2: seg.y2,
													stroke: "#9E2A2B",
													strokeWidth: 2.25,
													strokeDasharray: seg.conSalto ? "5 4" : void 0,
													strokeOpacity: seg.conSalto ? .65 : 1
												}, i)),
												puntosPresSvg.map((pt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [pt.cy !== null && pt.promedioUsd !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
													cx: pt.cx,
													cy: pt.cy,
													r: 4.5,
													fill: "#9E2A2B",
													stroke: "#FBF9F4",
													strokeWidth: 2,
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("title", { children: [
														pt.etiquetaCorta,
														":",
														" ",
														formatearUsd(pt.promedioUsd),
														" (",
														pt.sesiones,
														" ",
														pt.sesiones === 1 ? "sesión" : "sesiones",
														")"
													] })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
													x: pt.cx,
													y: Math.max(13, pt.cy - 10),
													textAnchor: "middle",
													fontSize: "10.5",
													fontWeight: "600",
													fill: "#181818",
													className: "font-mono",
													children: formatearUsd(pt.promedioUsd)
												})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
													cx: pt.cx,
													cy: 176,
													r: 2.5,
													fill: "#CFC5AF",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("title", { children: [pt.etiquetaCorta, ": sin datos"] })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
													x: pt.cx,
													y: 195,
													textAnchor: "middle",
													fontSize: "10",
													fill: "#55534D",
													className: "font-mono",
													children: pt.etiquetaCorta
												})] }, pt.claveMes))
											]
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "overflow-x-auto border border-[#181818]/12 rounded-[4px] bg-white/70",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
										className: "w-full text-left border-collapse text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "border-b border-[#181818]/15 bg-[#F4F1EA] text-[11px] font-medium text-[#55534D]",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 px-3 min-w-[140px]",
													children: "Métrica"
												}),
												tendencias.presupuestoPorMes.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 px-2.5 text-right whitespace-nowrap font-mono",
													children: p.etiquetaCorta
												}, p.claveMes)),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 px-3 text-right whitespace-nowrap font-semibold text-[#181818]",
													children: "Período"
												})
											]
										}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", {
											className: "divide-y divide-[#181818]/10",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 px-3 font-medium text-[#181818]",
													children: "Promedio (USD)"
												}),
												tendencias.presupuestoPorMes.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 px-2.5 text-right font-mono tabular-nums font-semibold text-[#181818]",
													children: formatearUsd(p.promedioUsd)
												}, p.claveMes)),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 px-3 text-right font-mono tabular-nums font-semibold text-[#181818]",
													children: formatearUsd(tendencias.promedioGeneralPresupuestoUsd)
												})
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 px-3 text-[#55534D]",
													children: "Sesiones con dato"
												}),
												tendencias.presupuestoPorMes.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 px-2.5 text-right font-mono tabular-nums text-[#55534D]",
													children: p.sesiones
												}, p.claveMes)),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 px-3 text-right font-mono tabular-nums text-[#55534D]",
													children: tendencias.totalSesionesConPresupuesto
												})
											] })]
										})]
									})
								}),
								tendencias.mesesConPresupuesto === 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-[#55534D]",
									children: "Solo 1 mes cuenta con presupuesto del cliente registrado; la línea aparecerá al registrar al menos 2 meses."
								})
							] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-heading text-sm font-semibold uppercase tracking-wide text-[#181818]",
									children: "Tasa de conversión (ritual → cita) por mes"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-[#55534D]",
									children: "Clientes únicos con ritual completado en el mes que tienen al menos una cita agendada (no cancelada) en ese mes o posterior"
								})] }), tendencias.tasaConversionGlobalPct !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs text-[#181818] font-mono tabular-nums font-semibold shrink-0",
									children: [
										"Global 6m: ",
										tendencias.tasaConversionGlobalPct,
										"%"
									]
								})]
							}), tendencias.totalClientesRitualUnicos === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-[#55534D] py-2",
								children: "No hay sesiones con ritual completado en los últimos 6 meses."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto border border-[#181818]/12 rounded-[4px] bg-white/70",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "w-full text-left border-collapse text-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "border-b border-[#181818]/15 bg-[#F4F1EA] text-[11px] font-medium text-[#55534D]",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 px-3",
													children: "Mes"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 px-3 text-right whitespace-nowrap",
													children: "Clientes con ritual"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 px-3 text-right whitespace-nowrap",
													children: "Agendaron cita"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 px-3 text-right whitespace-nowrap",
													children: "Conversión"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 px-3 w-36 hidden sm:table-cell",
													children: "Progreso"
												})
											]
										}) }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
											className: "divide-y divide-[#181818]/10",
											children: tendencias.conversionPorMes.map((fila) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
												className: "hover:bg-[#F4F1EA]/55 transition-colors",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-2 px-3 font-mono font-medium text-[#181818] whitespace-nowrap",
														children: fila.etiquetaCorta
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-2 px-3 text-right font-mono tabular-nums text-[#181818]",
														children: fila.clientesRitual
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-2 px-3 text-right font-mono tabular-nums text-[#181818]",
														children: fila.clientesAgendaron
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: `py-2 px-3 text-right font-mono tabular-nums font-semibold ${fila.tasaPct === null ? "text-[#55534D]" : fila.tasaPct >= 50 ? "text-[#166534]" : fila.tasaPct > 0 ? "text-[#92400E]" : "text-[#991B1B]"}`,
														children: fila.tasaPct !== null ? `${fila.tasaPct}%` : "—"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-2 px-3 hidden sm:table-cell",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
															viewBox: "0 0 100 8",
															className: "w-[100px] h-2",
															"aria-hidden": "true",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
																x: 0,
																y: 0,
																width: 100,
																height: 8,
																rx: 2,
																fill: "#E6DEC8"
															}), fila.tasaPct !== null && fila.tasaPct > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
																x: 0,
																y: 0,
																width: Math.min(100, fila.tasaPct),
																height: 8,
																rx: 2,
																fill: fila.tasaPct >= 50 ? "#2F6B5E" : "#9E2A2B"
															})]
														})
													})
												]
											}, fila.claveMes))
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("tfoot", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "border-t border-[#181818]/20 bg-[#F4F1EA]/70 font-semibold text-[#181818]",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 px-3",
													children: "Total (únicos)"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 px-3 text-right font-mono tabular-nums",
													children: tendencias.totalClientesRitualUnicos
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 px-3 text-right font-mono tabular-nums",
													children: tendencias.totalClientesConvertidosUnicos
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 px-3 text-right font-mono tabular-nums",
													children: tendencias.tasaConversionGlobalPct !== null ? `${tendencias.tasaConversionGlobalPct}%` : "—"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { className: "py-2 px-3 hidden sm:table-cell" })
											]
										}) })
									]
								})
							})]
						}),
						(tendencias.sesionesRecortadas > 0 || tendencias.sesionesSinFecha > 0 || tendencias.sesionesFuturas > 0 || tendencias.incluyeRangoAbiertoPresupuesto) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-6 py-3 bg-[#F4F1EA]/50 text-[11px] text-[#55534D] space-y-0.5",
							children: [
								tendencias.sesionesRecortadas > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									"Se analizaron las ",
									tendencias.sesionesEvaluadas,
									" sesiones más recientes de ",
									tendencias.sesionesTotalesRecibidas,
									" registradas (se omitieron ",
									tendencias.sesionesRecortadas,
									" más antiguas)."
								] }),
								tendencias.sesionesSinFecha > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									tendencias.sesionesSinFecha,
									" ",
									tendencias.sesionesSinFecha === 1 ? "sesión no tiene" : "sesiones no tienen",
									" ",
									"fecha ni historial de creación y quedaron fuera del cálculo mensual."
								] }),
								tendencias.sesionesFuturas > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									tendencias.sesionesFuturas,
									" ",
									tendencias.sesionesFuturas === 1 ? "sesión tiene fecha posterior al mes actual y queda fuera" : "sesiones tienen fecha posterior al mes actual y quedan fuera",
									" ",
									"de la ventana de 6 meses (aunque sí cuentan para validar citas agendadas en la conversión)."
								] }),
								tendencias.incluyeRangoAbiertoPresupuesto && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "En el promedio de presupuesto, los rangos abiertos (como $150+) se promedian usando su valor mínimo." })
							]
						})
					]
				})
			]
		});
	})();
	const bloqueCierres = (() => {
		const actual = cierres.mesActual;
		const tieneNotasCierre = cierres.hayMontosEnBs || cierres.conMontoNoNumerico > 0 || !errorInventarioCierres && cierres.sesionesFinalizadasSinReceta > 0 || cierres.sesionesConItemRecetaFaltante > 0 || cierres.entradasItemFaltante > 0 || cierres.hayUnidadesDistintas || cierres.catalogoAlLimite || cierres.movimientosAlLimite || cierres.totalGastoMaterialRecetaUsd > 0 && cierres.totalGastoEntradasInventarioUsd > 0;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			id: "cierres",
			"aria-labelledby": "titulo-cierres",
			className: "dinky-paper-sheet",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BinderClip, { align: "right" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-6 py-4 border-b border-[#181818]/15 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Receipt, {
							className: "w-4 h-4 text-[#9E2A2B] shrink-0 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "titulo-cierres",
							className: "font-heading text-base font-semibold uppercase tracking-wide text-[#181818]",
							children: "Cierres"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-[#55534D] mt-0.5",
							children: [
								"Ingresos, gastos, margen, señas cobradas y saldos pendientes (",
								cierres.rangoEtiqueta,
								") · montos base en USD"
							]
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-[11px] text-[#55534D] tabular-nums shrink-0",
						children: ["Mes actual: ", actual.etiquetaLarga]
					})]
				}),
				errorInventarioCierres && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					role: "alert",
					className: "mx-6 mt-4 p-3 bg-[#FFFBEB] border border-[#F59E0B] rounded-[4px] flex items-start gap-2 text-xs text-[#92400E]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
						className: "w-4 h-4 shrink-0 mt-0.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: errorInventarioCierres })]
				}),
				!cierres.tieneDatos ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-8 text-center space-y-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium text-[#181818]",
						children: MENSAJE_SIN_DATOS_CIERRES
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-[#55534D]",
						children: [
							"No hay sesiones finalizadas, señas, saldos pendientes ni entradas de inventario en los últimos 6 meses (",
							cierres.rangoEtiqueta,
							")."
						]
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "divide-y divide-[#181818]/15",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6 space-y-3.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
									className: "font-heading text-sm font-semibold uppercase tracking-wide text-[#181818]",
									children: [
										"Resumen del mes actual (",
										actual.etiquetaLarga,
										")"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs text-[#55534D] tabular-nums",
									children: [
										actual.sesionesFinalizadas,
										" ",
										actual.sesionesFinalizadas === 1 ? "sesión finalizada" : "sesiones finalizadas"
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "dinky-paper-inset p-4 rounded-[4px] border border-[#181818]/15 space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[11px] font-heading uppercase tracking-wider font-semibold text-[#55534D]",
												children: "Ingresos del mes"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block font-mono text-2xl font-bold text-[#181818] tabular-nums",
												children: formatearMontoPricing(actual.ingresosUsd, "USD")
											}),
											actual.ingresosBs > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "block font-mono text-xs text-[#55534D] tabular-nums",
												children: ["+ ", formatearMontoPricing(actual.ingresosBs, "Bs a tasa BCV")]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[10px] text-[#55534D]",
												children: "Montos acordados de sesiones finalizadas"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "dinky-paper-inset p-4 rounded-[4px] border border-[#181818]/15 space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[11px] font-heading uppercase tracking-wider font-semibold text-[#55534D]",
												children: "Gastos del mes"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block font-mono text-2xl font-bold text-[#181818] tabular-nums",
												children: formatearMontoPricing(actual.gastosTotalUsd, "USD")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "block text-[10px] text-[#55534D] tabular-nums",
												children: [
													"Recetas: ",
													formatearMontoPricing(actual.gastoMaterialRecetaUsd, "USD"),
													" · Entradas inv.: ",
													formatearMontoPricing(actual.gastoEntradasInventarioUsd, "USD")
												]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "dinky-paper-inset p-4 rounded-[4px] border border-[#181818]/15 space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[11px] font-heading uppercase tracking-wider font-semibold text-[#55534D]",
												children: "Margen del mes"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `block font-mono text-2xl font-bold tabular-nums ${actual.margenUsd > 0 ? "text-[#166534]" : actual.margenUsd < 0 ? "text-[#991B1B]" : "text-[#181818]"}`,
												children: formatearMontoPricing(actual.margenUsd, "USD")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[10px] text-[#55534D]",
												children: "Ingresos − gastos (USD)"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "dinky-paper-inset p-4 rounded-[4px] border border-[#181818]/15 space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[11px] font-heading uppercase tracking-wider font-semibold text-[#55534D]",
												children: "Margen porcentual"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `block font-mono text-2xl font-bold tabular-nums ${actual.margenPct === null ? "text-[#55534D]" : actual.margenPct >= 0 ? "text-[#166534]" : "text-[#991B1B]"}`,
												children: formatearPorcentajeMargen(actual.margenPct)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[10px] text-[#55534D]",
												children: "(Margen / ingresos) × 100"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "dinky-paper-inset p-4 rounded-[4px] border border-[#181818]/15 space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[11px] font-heading uppercase tracking-wider font-semibold text-[#55534D]",
												children: "Seña cobrada del mes"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block font-mono text-2xl font-bold text-[#181818] tabular-nums",
												children: formatearMontoPricing(actual.senasUsd, "USD")
											}),
											actual.senasBs > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "block font-mono text-xs text-[#55534D] tabular-nums",
												children: ["+ ", formatearMontoPricing(actual.senasBs, "Bs a tasa BCV")]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[10px] text-[#55534D]",
												children: "Señas pagadas en el mes (excluye canceladas)"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "dinky-paper-inset p-4 rounded-[4px] border border-[#181818]/15 space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[11px] font-heading uppercase tracking-wider font-semibold text-[#55534D]",
												children: "Saldo pendiente del mes"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `block font-mono text-2xl font-bold tabular-nums ${actual.saldosUsd > 0 ? "text-[#9E2A2B]" : "text-[#181818]"}`,
												children: formatearMontoPricing(actual.saldosUsd, "USD")
											}),
											actual.saldosBs > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "block font-mono text-xs text-[#55534D] tabular-nums",
												children: ["+ ", formatearMontoPricing(actual.saldosBs, "Bs a tasa BCV")]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[10px] text-[#55534D]",
												children: "Saldos pendientes de sesiones del mes"
											})
										]
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-6 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-heading text-sm font-semibold uppercase tracking-wide text-[#181818]",
									children: "Cierres de los últimos 6 meses"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs text-[#55534D] tabular-nums",
									children: [
										cierres.totalSesionesFinalizadas,
										" ",
										cierres.totalSesionesFinalizadas === 1 ? "sesión finalizada" : "sesiones finalizadas",
										" ",
										"en el período"
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto border border-[#181818]/12 rounded-[4px] bg-white/70",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "w-full text-left border-collapse text-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "border-b border-[#181818]/15 bg-[#F4F1EA] text-[11px] font-medium text-[#55534D]",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 px-4",
													children: "Mes"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 px-4 text-right whitespace-nowrap",
													children: "Ingresos"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 px-4 text-right whitespace-nowrap",
													children: "Gastos"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 px-4 text-right whitespace-nowrap",
													children: "Margen"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 px-4 text-right whitespace-nowrap",
													children: "Margen %"
												})
											]
										}) }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
											className: "divide-y divide-[#181818]/10",
											children: cierres.filas.map((fila) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
												className: `transition-colors ${fila.esMesActual ? "bg-[#F4F1EA]/65" : "hover:bg-[#F4F1EA]/45"}`,
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "py-2.5 px-4 align-top whitespace-nowrap",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono font-semibold text-[#181818]",
																children: fila.etiquetaCorta
															}), fila.esMesActual && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetalBadge, {
																label: "Actual",
																tono: "neutral"
															})]
														}), fila.sesionesFinalizadas > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "block text-[10px] text-[#55534D] mt-0.5 tabular-nums",
															children: [
																fila.sesionesFinalizadas,
																" ",
																fila.sesionesFinalizadas === 1 ? "finalizada" : "finalizadas"
															]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "py-2.5 px-4 align-top text-right font-mono tabular-nums whitespace-nowrap text-[#181818]",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatearMontoPricing(fila.ingresosUsd, "USD") }), fila.ingresosBs > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "block text-[10px] text-[#55534D]",
															children: ["+ ", formatearMontoPricing(fila.ingresosBs, "Bs a tasa BCV")]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "py-2.5 px-4 align-top text-right font-mono tabular-nums whitespace-nowrap text-[#181818]",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatearMontoPricing(fila.gastosTotalUsd, "USD") }), fila.gastosTotalUsd > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "block font-sans text-[10px] text-[#55534D]",
															children: [
																"Mat. ",
																formatearMontoPricing(fila.gastoMaterialRecetaUsd, "USD"),
																" + Inv. ",
																formatearMontoPricing(fila.gastoEntradasInventarioUsd, "USD")
															]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: `py-2.5 px-4 align-top text-right font-mono tabular-nums font-semibold whitespace-nowrap ${fila.margenUsd > 0 ? "text-[#166534]" : fila.margenUsd < 0 ? "text-[#991B1B]" : "text-[#55534D]"}`,
														children: formatearMontoPricing(fila.margenUsd, "USD")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: `py-2.5 px-4 align-top text-right font-mono tabular-nums font-semibold whitespace-nowrap ${fila.margenPct === null ? "text-[#55534D]" : fila.margenPct >= 0 ? "text-[#166534]" : "text-[#991B1B]"}`,
														children: formatearPorcentajeMargen(fila.margenPct)
													})
												]
											}, fila.claveMes))
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("tfoot", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "border-t border-[#181818]/20 bg-[#F4F1EA]/75 font-semibold text-[#181818]",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2.5 px-4 whitespace-nowrap",
													children: "Total 6 meses"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatearMontoPricing(cierres.totalIngresosUsd, "USD") }), cierres.totalIngresosBs > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "block text-[10px] font-normal text-[#55534D]",
														children: ["+ ", formatearMontoPricing(cierres.totalIngresosBs, "Bs a tasa BCV")]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatearMontoPricing(cierres.totalGastosUsd, "USD") }), cierres.totalGastosUsd > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "block font-sans text-[10px] font-normal text-[#55534D]",
														children: [
															"Mat. ",
															formatearMontoPricing(cierres.totalGastoMaterialRecetaUsd, "USD"),
															" + Inv. ",
															formatearMontoPricing(cierres.totalGastoEntradasInventarioUsd, "USD")
														]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: `py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap ${cierres.totalMargenUsd > 0 ? "text-[#166534]" : cierres.totalMargenUsd < 0 ? "text-[#991B1B]" : "text-[#181818]"}`,
													children: formatearMontoPricing(cierres.totalMargenUsd, "USD")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: `py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap ${cierres.totalMargenPct === null ? "text-[#55534D]" : cierres.totalMargenPct >= 0 ? "text-[#166534]" : "text-[#991B1B]"}`,
													children: formatearPorcentajeMargen(cierres.totalMargenPct)
												})
											]
										}) })
									]
								})
							})]
						}),
						tieneNotasCierre && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-6 py-3 bg-[#F4F1EA]/50 text-[11px] text-[#55534D] space-y-0.5",
							children: [
								cierres.totalGastoMaterialRecetaUsd > 0 && cierres.totalGastoEntradasInventarioUsd > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Los gastos suman el costo de material de la receta de cada sesión finalizada más las compras registradas como movimientos de tipo Entrada." }),
								cierres.hayMontosEnBs && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Los montos registrados en Bs a tasa BCV se muestran por separado y no se convierten ni suman al cálculo de margen en USD." }),
								cierres.conMontoNoNumerico > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									cierres.conMontoNoNumerico,
									" ",
									cierres.conMontoNoNumerico === 1 ? "sesión tiene" : "sesiones tienen",
									" ",
									"un monto acordado en texto o rango (ej. \"$40-$80\") y no se incluyó en los totales."
								] }),
								!errorInventarioCierres && cierres.sesionesFinalizadasSinReceta > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									cierres.sesionesFinalizadasSinReceta,
									" ",
									cierres.sesionesFinalizadasSinReceta === 1 ? "sesión finalizada no tiene" : "sesiones finalizadas no tienen",
									" ",
									"receta definida para su estilo (su costo de material se cuenta como $0)."
								] }),
								(cierres.sesionesConItemRecetaFaltante > 0 || cierres.entradasItemFaltante > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Algunos ítems referenciados en recetas o entradas ya no existen en el catálogo y no pudieron valorizarse." }),
								cierres.hayUnidadesDistintas && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Algunas recetas tienen una unidad distinta a la del stock del ítem; el costo se calcula multiplicando directamente cantidad × precio unitario actual." }),
								(cierres.catalogoAlLimite || cierres.movimientosAlLimite) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "La lectura puntual de inventario alcanzó el límite de 500 registros en catálogo o movimientos; los gastos se calculan con los registros cargados." })
							]
						})
					]
				})
			]
		});
	})();
	const avisoExportacionCsv = estadoCsv ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: estadoCsv.tipo === "aviso" ? "alert" : "status",
		className: `px-4 py-2.5 rounded-[4px] border text-xs flex items-center justify-between gap-3 ${estadoCsv.tipo === "ok" ? "bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]" : "bg-[#FFFBEB] border-[#F59E0B] text-[#92400E]"}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2 min-w-0",
			children: [estadoCsv.tipo === "ok" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
				className: "w-4 h-4 shrink-0",
				"aria-hidden": "true"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
				className: "w-4 h-4 shrink-0",
				"aria-hidden": "true"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "truncate",
				children: estadoCsv.texto
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			onClick: () => setEstadoCsv(null),
			"aria-label": "Cerrar aviso de exportación",
			className: "p-0.5 opacity-75 hover:opacity-100 shrink-0",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
				className: "w-3.5 h-3.5",
				"aria-hidden": "true"
			})
		})]
	}) : null;
	if (metricas.totalClientes === 0 && metricas.totalSesiones === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex justify-end",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DinkyMotionButton, {
					type: "button",
					onClick: handleExportarReportesCsv,
					className: "px-4 py-2 border border-[#6E7378]/60 bg-[#232629] text-[#F5F5F3] text-xs font-medium rounded-[4px] hover:border-[#D4A373]/70 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
						className: "w-3.5 h-3.5",
						"aria-hidden": "true"
					}), "Exportar reportes a CSV"]
				})
			}),
			avisoExportacionCsv,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "dinky-paper-sheet p-10 text-center space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BinderClip, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-heading text-base font-semibold uppercase tracking-wide text-[#181818]",
						children: "Sin registros para calcular estadísticas"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-[#55534D] max-w-md mx-auto",
						children: "Cuando registres clientes y sesiones en el estudio, aquí verás el resumen de arquetipos, estilos recomendados, zonas tatuadas y presupuestos."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "pt-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DinkyMotionButton, {
							type: "button",
							onClick: onIrASesiones,
							className: "px-4 py-2 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] transition-colors whitespace-nowrap",
							children: "Ir a Sesiones"
						})
					})
				]
			}),
			bloqueRecomendacionesPortafolio,
			bloqueTendencias,
			bloqueCierres
		]
	});
	const horaCalculo = calculadoEn ? formatHora(calculadoEn, regionLocale, {
		hour: "2-digit",
		minute: "2-digit"
	}) : "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-xs text-[#B8BCC2] flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Corte calculado al abrir la pantalla" }), horaCalculo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						"aria-hidden": "true",
						children: "·"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "tabular-nums font-mono text-[#F5F5F3]",
						children: horaCalculo
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2.5 self-start sm:self-auto",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DinkyMotionButton, {
						type: "button",
						onClick: handleExportarReportesCsv,
						className: "px-4 py-2 border border-[#D4A373]/60 bg-[#9E2A2B] text-[#F5F5F3] text-xs font-medium rounded-[4px] hover:bg-[#842223] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
							className: "w-3.5 h-3.5",
							"aria-hidden": "true"
						}), "Exportar reportes a CSV"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DinkyMotionButton, {
						type: "button",
						onClick: () => void cargarEstadisticas(),
						className: "px-4 py-2 border border-[#6E7378]/60 bg-[#232629] text-[#F5F5F3] text-xs font-medium rounded-[4px] hover:border-[#D4A373]/70 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
							className: "w-3.5 h-3.5",
							"aria-hidden": "true"
						}), "Recalcular"]
					})]
				})]
			}),
			avisoExportacionCsv,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				"aria-label": "Resumen general",
				className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "dinky-paper-sheet p-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs font-heading uppercase tracking-wider text-[#55534D]",
							children: "Total de clientes"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2 text-3xl font-bold text-[#181818] tabular-nums font-display",
							children: metricas.totalClientes
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "dinky-paper-sheet p-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs font-heading uppercase tracking-wider text-[#55534D]",
							children: "Total de sesiones"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2 text-3xl font-bold text-[#181818] tabular-nums font-display",
							children: metricas.totalSesiones
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "dinky-paper-sheet p-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs font-heading uppercase tracking-wider text-[#55534D]",
							children: "Sesiones pendientes"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2 text-3xl font-bold text-[#B45309] tabular-nums font-display",
							children: metricas.sesionesPendientes
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "dinky-paper-sheet p-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs font-heading uppercase tracking-wider text-[#55534D]",
							children: "Sesiones confirmadas"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2 text-3xl font-bold text-[#9E2A2B] tabular-nums font-display",
							children: metricas.sesionesConfirmadas
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "dinky-paper-sheet p-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BinderClip, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 pb-5 border-b border-[#181818]/15",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-heading text-base font-semibold uppercase tracking-wide text-[#181818]",
							children: "Distribución de arquetipos"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-[#55534D] mt-0.5",
							children: "Cantidad de clientes clasificados en cada uno de los 6 arquetipos"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-xs text-[#55534D] tabular-nums",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [metricas.clientesConArquetipo, " clientes diagnosticados"] }), metricas.clientesSinArquetipo > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								"aria-hidden": "true",
								children: " · "
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [metricas.clientesSinArquetipo, " sin definir"] })] })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "pt-6 overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-[560px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-6 gap-4 items-end h-56 pb-3 border-b border-[#181818]/15",
								role: "img",
								"aria-label": "Gráfico de barras de clientes por arquetipo",
								children: metricas.distribucionArquetipos.map((item) => {
									const alturaPx = item.cantidad === 0 ? 4 : Math.max(18, Math.round(item.alturaPct / 100 * 168));
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col items-center justify-end h-full",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-sm font-semibold text-[#181818] tabular-nums mb-1.5",
											children: item.cantidad
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-full max-w-[56px] rounded-t-[3px] transition-opacity",
											style: {
												height: `${alturaPx}px`,
												backgroundColor: item.cantidad > 0 ? "#9E2A2B" : "#CFC5AF"
											}
										})]
									}, item.arquetipo);
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-6 gap-4 pt-3",
								children: metricas.distribucionArquetipos.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-center",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs font-medium text-[#181818] truncate",
										children: item.arquetipo
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-[11px] text-[#55534D] tabular-nums font-mono mt-0.5",
										children: [item.porcentaje, "%"]
									})]
								}, item.arquetipo))
							})]
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-2 gap-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "dinky-paper-sheet",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BinderClip, {}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-6 py-4 border-b border-[#181818]/15 flex items-baseline justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-heading text-base font-semibold uppercase tracking-wide text-[#181818]",
								children: "Estilos más pedidos"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-[#55534D] mt-0.5",
								children: "Frecuencia de estilo recomendado por sesión"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs text-[#55534D] tabular-nums shrink-0",
								children: [metricas.totalConEstilo, " sesiones"]
							})]
						}),
						metricas.estilosMasPedidos.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-6 text-sm text-[#55534D]",
							children: "Aún no hay sesiones con estilo recomendado calculado."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full text-left border-collapse",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "border-b border-[#181818]/15 bg-[#F4F1EA]/70 text-xs font-medium text-[#55534D]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 px-6",
											children: "Estilo recomendado"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 px-4 text-right",
											children: "Sesiones"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 px-6 text-right",
											children: "Part."
										})
									]
								}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									className: "divide-y divide-[#181818]/12 text-sm",
									children: metricas.estilosMasPedidos.map((fila) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-[#F4F1EA]/65 transition-colors",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 px-6 font-medium text-[#181818]",
												children: fila.etiqueta
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 px-4 text-right font-mono tabular-nums text-[#181818]",
												children: fila.cantidad
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-3 px-6 text-right font-mono tabular-nums text-[#55534D]",
												children: [fila.porcentaje, "%"]
											})
										]
									}, fila.etiqueta))
								})]
							})
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "dinky-paper-sheet",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BinderClip, {}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-6 py-4 border-b border-[#181818]/15 flex items-baseline justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-heading text-base font-semibold uppercase tracking-wide text-[#181818]",
								children: "Zonas más tatuadas"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-[#55534D] mt-0.5",
								children: "Zonas corporales registradas en las sesiones"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs text-[#55534D] tabular-nums shrink-0",
								children: [metricas.totalConZona, " sesiones"]
							})]
						}),
						metricas.zonasMasTatuadas.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-6 text-sm text-[#55534D]",
							children: "Aún no hay zonas corporales registradas en las sesiones."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full text-left border-collapse",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "border-b border-[#181818]/15 bg-[#F4F1EA]/70 text-xs font-medium text-[#55534D]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 px-6",
											children: "Zona del cuerpo"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 px-4 text-right",
											children: "Sesiones"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 px-6 text-right",
											children: "Part."
										})
									]
								}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									className: "divide-y divide-[#181818]/12 text-sm",
									children: metricas.zonasMasTatuadas.map((fila) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-[#F4F1EA]/65 transition-colors",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 px-6 font-medium text-[#181818]",
												children: fila.etiqueta
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 px-4 text-right font-mono tabular-nums text-[#181818]",
												children: fila.cantidad
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-3 px-6 text-right font-mono tabular-nums text-[#55534D]",
												children: [fila.porcentaje, "%"]
											})
										]
									}, fila.etiqueta))
								})]
							})
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "dinky-paper-sheet",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BinderClip, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "px-6 py-4 border-b border-[#181818]/15 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-heading text-base font-semibold uppercase tracking-wide text-[#181818]",
							children: "Presupuesto promedio por arquetipo"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-[#55534D] mt-0.5",
							children: "Promedio calculado con el punto medio del presupuesto estimado por sesión y el monto acordado cuando está registrado"
						})] })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left border-collapse",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-b border-[#181818]/15 bg-[#F4F1EA]/70 text-xs font-medium text-[#55534D]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-6",
										children: "Arquetipo"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-4 text-right",
										children: "Sesiones"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-4 text-right",
										children: "Presupuesto estimado prom."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-6 text-right",
										children: "Monto acordado prom."
									})
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-[#181818]/12 text-sm",
								children: metricas.presupuestoPorArquetipo.map((fila) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-[#F4F1EA]/65 transition-colors",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-6 font-medium text-[#181818]",
											children: fila.arquetipo
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-right font-mono tabular-nums text-[#55534D]",
											children: fila.sesiones
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#181818]",
											children: formatearUsd(fila.presupuestoPromedio)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-6 text-right font-mono tabular-nums text-[#55534D]",
											children: fila.montoAcordadoPromedio !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												formatearUsd(fila.montoAcordadoPromedio),
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-[11px]",
													children: [
														"(",
														fila.sesionesConMonto,
														")"
													]
												})
											] }) : "—"
										})
									]
								}, fila.arquetipo))
							})]
						})
					})
				]
			}),
			bloqueRecomendacionesPortafolio,
			bloqueTendencias,
			bloqueCierres,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "dinky-paper-sheet",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BinderClip, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-6 py-4 border-b border-[#181818]/15 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-heading text-base font-semibold uppercase tracking-wide text-[#181818]",
							children: "Origen: Enlace de invitación vs. Presencial"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-[#55534D] mt-0.5",
							children: "Separa cuántas personas hicieron el test de arquetipo y cuántas agendaron por el enlace frente a atención presencial, sin depender de WhatsApp ni correo."
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-xs font-mono text-[#55534D] tabular-nums",
							children: ["Entradas por enlace: ", monitoreoOrigen.entraronEnlace]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-6 space-y-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 md:grid-cols-2 gap-5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "dinky-paper-inset p-4 space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-baseline justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "text-xs font-heading uppercase tracking-wider font-semibold text-[#181818]",
												children: "Test del arquetipo"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-xs font-mono text-[#55534D] tabular-nums",
												children: ["Total: ", monitoreoOrigen.totalArquetipos]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "h-3 w-full rounded-full bg-[#181818]/10 overflow-hidden flex",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "bg-[#9E2A2B] h-full",
												style: { width: `${monitoreoOrigen.totalArquetipos > 0 ? monitoreoOrigen.participacionArquetipoEnlacePct : 0}%` }
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "bg-[#181818] h-full",
												style: { width: `${monitoreoOrigen.totalArquetipos > 0 ? 100 - monitoreoOrigen.participacionArquetipoEnlacePct : 0}%` }
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-2 gap-3 text-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-xs text-[#55534D]",
												children: "Por enlace"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "font-mono font-bold text-[#9E2A2B] tabular-nums",
												children: [
													monitoreoOrigen.arquetipoPorEnlace,
													" (",
													monitoreoOrigen.participacionArquetipoEnlacePct,
													"%)"
												]
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-xs text-[#55534D]",
												children: "Presencial"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "font-mono font-bold text-[#181818] tabular-nums",
												children: [
													monitoreoOrigen.arquetipoPresencial,
													" (",
													monitoreoOrigen.totalArquetipos > 0 ? 100 - monitoreoOrigen.participacionArquetipoEnlacePct : 0,
													"%)"
												]
											})] })]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "dinky-paper-inset p-4 space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-baseline justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "text-xs font-heading uppercase tracking-wider font-semibold text-[#181818]",
												children: "Citas y agendamientos"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-xs font-mono text-[#55534D] tabular-nums",
												children: ["Total: ", monitoreoOrigen.totalAgendados]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "h-3 w-full rounded-full bg-[#181818]/10 overflow-hidden flex",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "bg-[#9E2A2B] h-full",
												style: { width: `${monitoreoOrigen.totalAgendados > 0 ? monitoreoOrigen.participacionCitaEnlacePct : 0}%` }
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "bg-[#181818] h-full",
												style: { width: `${monitoreoOrigen.totalAgendados > 0 ? 100 - monitoreoOrigen.participacionCitaEnlacePct : 0}%` }
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-2 gap-3 text-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-xs text-[#55534D]",
												children: "Por enlace"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "font-mono font-bold text-[#9E2A2B] tabular-nums",
												children: [
													monitoreoOrigen.agendadoPorEnlace,
													" (",
													monitoreoOrigen.participacionCitaEnlacePct,
													"%)"
												]
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-xs text-[#55534D]",
												children: "Presencial"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "font-mono font-bold text-[#181818] tabular-nums",
												children: [
													monitoreoOrigen.agendadoPresencial,
													" (",
													monitoreoOrigen.totalAgendados > 0 ? 100 - monitoreoOrigen.participacionCitaEnlacePct : 0,
													"%)"
												]
											})] })]
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "dinky-paper-inset px-3 py-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[10px] text-[#55534D]",
											children: "Conversión a arquetipo"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "font-mono text-base font-bold text-[#181818] tabular-nums",
											children: [monitoreoOrigen.tasaArquetipoEnlacePct, "%"]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "dinky-paper-inset px-3 py-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[10px] text-[#55534D]",
											children: "Conversión a cita"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "font-mono text-base font-bold text-[#166534] tabular-nums",
											children: [monitoreoOrigen.tasaCitaEnlacePct, "%"]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "dinky-paper-inset px-3 py-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[10px] text-[#55534D]",
											children: "Turnos cerrados"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "font-mono text-base font-bold text-[#181818] tabular-nums",
											children: promediosTrabajo.cantidadTurnos
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "dinky-paper-inset px-3 py-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[10px] text-[#55534D]",
											children: "Horas trabajadas"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "font-mono text-base font-bold text-[#181818] tabular-nums",
											children: [promediosTrabajo.totalHoras, " h"]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "dinky-paper-inset px-3 py-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[10px] text-[#55534D]",
											children: "Entradas / hora"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "font-mono text-base font-bold text-[#9E2A2B] tabular-nums",
											children: promediosTrabajo.visitantesPorHora !== null ? promediosTrabajo.visitantesPorHora : "—"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "dinky-paper-inset px-3 py-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[10px] text-[#55534D]",
											children: "Citas / turno"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "font-mono text-base font-bold text-[#181818] tabular-nums",
											children: promediosTrabajo.citasPorTurno !== null ? promediosTrabajo.citasPorTurno : "—"
										})]
									})
								]
							}),
							monitoreoOrigen.canceladasPresencial > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] text-[#55534D]",
								children: [
									"Nota: ",
									monitoreoOrigen.canceladasPresencial,
									" sesión",
									monitoreoOrigen.canceladasPresencial === 1 ? "" : "es",
									" presencial",
									monitoreoOrigen.canceladasPresencial === 1 ? "" : "es",
									" cancelada",
									monitoreoOrigen.canceladasPresencial === 1 ? "" : "s",
									" excluida",
									monitoreoOrigen.canceladasPresencial === 1 ? "" : "s",
									" del total de agendamientos."
								]
							})
						]
					})
				]
			})
		]
	});
};
export { EstadisticasView };
