import type {
  InventarioItem,
  MovimientoInventario,
  RecetaInventario,
  Sesion,
} from '../types/dinky';
import {
  extraerMesYYYYMM,
  parsearMontoNumerico,
} from './finanzasHelpers';
import { formatNumero } from './formatoRegional';
import {
  construirVentanaMeses,
  formatearYmdLocal,
  VENTANA_MESES_TENDENCIAS,
} from './estadisticasTendencias';
import { indexarInventarioParaPricing } from './inventarioPricing';
import { parsearFechaSesionLocal } from './panelOperativo';

export const MENSAJE_SIN_DATOS_CIERRES = 'Aún no hay datos de cierres.';
export const LIMITE_MOVIMIENTOS_CIERRES = 500;

function redondear2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function redondear1(valor: number): number {
  return Math.round(valor * 10) / 10;
}

function normalizarClaveEstilo(estilo: string | undefined | null): string {
  return (estilo ?? '').trim().toLocaleLowerCase('es');
}

function obtenerMesLocalDesdeIso(iso: string | undefined | null): string {
  const limpio = (iso ?? '').trim();
  if (!limpio) return '';
  const ms = Date.parse(limpio);
  if (Number.isFinite(ms)) {
    return formatearYmdLocal(new Date(ms)).slice(0, 7);
  }
  return extraerMesYYYYMM(limpio);
}

function obtenerMesSesionFinalizada(sesion: Sesion): string {
  const parsed = parsearFechaSesionLocal(sesion.Fecha_sesión);
  if (parsed) return parsed.fechaYmd.slice(0, 7);

  if (Array.isArray(sesion.Historial_estados) && sesion.Historial_estados.length > 0) {
    let mayorFinalizadaMs = Number.NEGATIVE_INFINITY;
    for (const entry of sesion.Historial_estados) {
      if ((entry?.estado ?? '').trim() !== 'Finalizada') continue;
      const ms = Date.parse((entry?.timestamp ?? '').trim());
      if (Number.isFinite(ms) && ms > mayorFinalizadaMs) {
        mayorFinalizadaMs = ms;
      }
    }
    if (Number.isFinite(mayorFinalizadaMs)) {
      return formatearYmdLocal(new Date(mayorFinalizadaMs)).slice(0, 7);
    }
  }
  return '';
}

function calcularSaldoPendienteSesion(sesion: Sesion): number {
  const acordadoNum = parsearMontoNumerico(sesion.Monto_acordado);
  const senaNum = parsearMontoNumerico(sesion.Sena_monto);
  const saldoExplicito = parsearMontoNumerico(sesion.Saldo_pendiente);
  if (saldoExplicito !== null) return saldoExplicito;
  if (acordadoNum !== null && senaNum !== null) {
    return Math.max(0, acordadoNum - senaNum);
  }
  if (acordadoNum !== null && (sesion.Estado ?? '').trim() !== 'Finalizada') {
    return acordadoNum;
  }
  return 0;
}

export interface FilaCierreMensual {
  claveMes: string;
  etiquetaCorta: string;
  etiquetaLarga: string;
  esMesActual: boolean;
  sesionesFinalizadas: number;
  entradasCount: number;
  ingresosUsd: number;
  ingresosBs: number;
  gastoMaterialRecetaUsd: number;
  gastoEntradasInventarioUsd: number;
  gastosTotalUsd: number;
  margenUsd: number;
  margenPct: number | null;
  senasUsd: number;
  senasBs: number;
  saldosUsd: number;
  saldosBs: number;
}

export interface ReporteCierresMensuales {
  rangoEtiqueta: string;
  filas: FilaCierreMensual[];
  mesActual: FilaCierreMensual;
  totalSesionesFinalizadas: number;
  totalIngresosUsd: number;
  totalIngresosBs: number;
  totalGastoMaterialRecetaUsd: number;
  totalGastoEntradasInventarioUsd: number;
  totalGastosUsd: number;
  totalMargenUsd: number;
  totalMargenPct: number | null;
  totalSenasUsd: number;
  totalSenasBs: number;
  totalSaldosUsd: number;
  totalSaldosBs: number;
  tieneDatos: boolean;
  hayMontosEnBs: boolean;
  conMontoNoNumerico: number;
  sesionesFinalizadasSinReceta: number;
  sesionesConItemRecetaFaltante: number;
  entradasItemFaltante: number;
  hayUnidadesDistintas: boolean;
  catalogoAlLimite: boolean;
  movimientosAlLimite: boolean;
}

export interface CalcularCierresInput {
  sesiones: readonly Sesion[];
  items: readonly InventarioItem[];
  recetas: readonly RecetaInventario[];
  movimientos: readonly MovimientoInventario[];
  fechaReferencia?: Date;
}

export function calcularCierresMensuales({
  sesiones,
  items,
  recetas,
  movimientos,
  fechaReferencia = new Date(),
}: CalcularCierresInput): ReporteCierresMensuales {
  const meses = construirVentanaMeses(fechaReferencia, VENTANA_MESES_TENDENCIAS);
  const indicePorMes = new Map<string, number>(
    meses.map((m, idx) => [m.clave, idx]),
  );
  const rangoEtiqueta = `${meses[0].etiquetaLarga} – ${meses[meses.length - 1].etiquetaLarga}`;
  const claveMesActual = meses[meses.length - 1].clave;

  const indiceInv = indexarInventarioParaPricing(items, recetas);

  // Cache de costo de receta por clave de estilo normalizada
  const costoRecetaCache = new Map<
    string,
    {
      tieneReceta: boolean;
      costoUsd: number;
      tieneItemFaltante: boolean;
      tieneUnidadDistinta: boolean;
    }
  >();

  const obtenerCostoRecetaEstilo = (estilo: string | undefined | null) => {
    const clave = normalizarClaveEstilo(estilo);
    if (!clave) {
      return {
        tieneReceta: false,
        costoUsd: 0,
        tieneItemFaltante: false,
        tieneUnidadDistinta: false,
      };
    }
    const cached = costoRecetaCache.get(clave);
    if (cached) return cached;

    const lista = indiceInv.recetasPorEstilo.get(clave);
    if (!lista || lista.length === 0) {
      const vacio = {
        tieneReceta: false,
        costoUsd: 0,
        tieneItemFaltante: false,
        tieneUnidadDistinta: false,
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
      const precio = Number.isFinite(item.Precio_unitario)
        ? Math.max(0, item.Precio_unitario)
        : 0;
      suma += rec.Cantidad_necesaria * precio;
    }

    const res = {
      tieneReceta: true,
      costoUsd: suma,
      tieneItemFaltante,
      tieneUnidadDistinta,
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
    saldosBs: 0,
  }));

  let conMontoNoNumerico = 0;
  let sesionesFinalizadasSinReceta = 0;
  let sesionesConItemRecetaFaltante = 0;
  let entradasItemFaltante = 0;
  let hayUnidadesDistintas = false;
  const idsConMontoNoNumerico = new Set<string>();

  for (const s of sesiones) {
    const estado = (s.Estado ?? '').trim();
    const esBs = s.Moneda === 'Bs a tasa BCV';
    const parsedFecha = parsearFechaSesionLocal(s.Fecha_sesión);
    const mesSesion = parsedFecha ? parsedFecha.fechaYmd.slice(0, 7) : '';

    // 1. Ingresos y costo de material (receta) de sesiones finalizadas
    if (estado === 'Finalizada') {
      const mesFin = obtenerMesSesionFinalizada(s);
      const idxFin = mesFin ? indicePorMes.get(mesFin) : undefined;
      if (idxFin !== undefined) {
        const b = buckets[idxFin];
        b.sesionesFinalizadas += 1;

        const acordadoRaw = (s.Monto_acordado ?? '').trim();
        const acordadoNum = parsearMontoNumerico(acordadoRaw);
        if (acordadoNum !== null) {
          if (esBs) b.ingresosBs += acordadoNum;
          else b.ingresosUsd += acordadoNum;
        } else if (acordadoRaw) {
          idsConMontoNoNumerico.add(s.ID_sesion);
        }

        const costoRec = obtenerCostoRecetaEstilo(s.Estilo);
        if (!costoRec.tieneReceta) {
          sesionesFinalizadasSinReceta += 1;
        } else {
          b.gastoMaterialRecetaUsd += costoRec.costoUsd;
          if (costoRec.tieneItemFaltante) sesionesConItemRecetaFaltante += 1;
          if (costoRec.tieneUnidadDistinta) hayUnidadesDistintas = true;
        }
      }
    }

    if (estado === 'Cancelada') continue;

    // 2. Señas cobradas en el mes (usa Sena_fecha, o Fecha_abono, o Fecha_sesión)
    const senaNum = parsearMontoNumerico(s.Sena_monto);
    if (senaNum !== null && senaNum > 0) {
      const mesSena =
        extraerMesYYYYMM(s.Sena_fecha) ||
        extraerMesYYYYMM(s.Fecha_abono) ||
        mesSesion;
      const idxSena = mesSena ? indicePorMes.get(mesSena) : undefined;
      if (idxSena !== undefined) {
        if (esBs) buckets[idxSena].senasBs += senaNum;
        else buckets[idxSena].senasUsd += senaNum;
      }
    }

    // 3. Saldos pendientes de las sesiones del mes
    if (mesSesion) {
      const idxSes = indicePorMes.get(mesSesion);
      if (idxSes !== undefined) {
        if (
          (s.Monto_acordado ?? '').trim() &&
          parsearMontoNumerico(s.Monto_acordado) === null &&
          !(s.Saldo_pendiente ?? '').trim()
        ) {
          idsConMontoNoNumerico.add(s.ID_sesion);
        }
        const saldoNum = calcularSaldoPendienteSesion(s);
        if (saldoNum > 0) {
          if (esBs) buckets[idxSes].saldosBs += saldoNum;
          else buckets[idxSes].saldosUsd += saldoNum;
        }
      }
    }
  }

  conMontoNoNumerico = idsConMontoNoNumerico.size;

  // 4. Gastos de inventario: movimientos de tipo Entrada en el mes
  for (const mov of movimientos) {
    if (mov.Tipo !== 'Entrada') continue;
    const mesMov = obtenerMesLocalDesdeIso(mov.Fecha);
    const idxMov = mesMov ? indicePorMes.get(mesMov) : undefined;
    if (idxMov === undefined) continue;

    const b = buckets[idxMov];
    b.entradasCount += 1;

    const item = indiceInv.mapaItems.get(mov.Item_ID);
    if (!item) {
      entradasItemFaltante += 1;
      continue;
    }
    const precio = Number.isFinite(item.Precio_unitario)
      ? Math.max(0, item.Precio_unitario)
      : 0;
    const cantidad = Number.isFinite(mov.Cantidad)
      ? Math.max(0, mov.Cantidad)
      : 0;
    b.gastoEntradasInventarioUsd += cantidad * precio;
  }

  const filas: FilaCierreMensual[] = buckets.map((b) => {
    const ingresosUsd = redondear2(b.ingresosUsd);
    const ingresosBs = redondear2(b.ingresosBs);
    const gastoMaterialRecetaUsd = redondear2(b.gastoMaterialRecetaUsd);
    const gastoEntradasInventarioUsd = redondear2(b.gastoEntradasInventarioUsd);
    const gastosTotalUsd = redondear2(
      b.gastoMaterialRecetaUsd + b.gastoEntradasInventarioUsd,
    );
    const margenUsd = redondear2(ingresosUsd - gastosTotalUsd);
    const margenPct =
      ingresosUsd > 0 ? redondear1((margenUsd / ingresosUsd) * 100) : null;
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
      saldosBs: redondear2(b.saldosBs),
    };
  });

  const mesActual = filas[filas.length - 1];

  const totalSesionesFinalizadas = filas.reduce(
    (acc, f) => acc + f.sesionesFinalizadas,
    0,
  );
  const totalIngresosUsd = redondear2(
    filas.reduce((acc, f) => acc + f.ingresosUsd, 0),
  );
  const totalIngresosBs = redondear2(
    filas.reduce((acc, f) => acc + f.ingresosBs, 0),
  );
  const totalGastoMaterialRecetaUsd = redondear2(
    filas.reduce((acc, f) => acc + f.gastoMaterialRecetaUsd, 0),
  );
  const totalGastoEntradasInventarioUsd = redondear2(
    filas.reduce((acc, f) => acc + f.gastoEntradasInventarioUsd, 0),
  );
  const totalGastosUsd = redondear2(
    totalGastoMaterialRecetaUsd + totalGastoEntradasInventarioUsd,
  );
  const totalMargenUsd = redondear2(totalIngresosUsd - totalGastosUsd);
  const totalMargenPct =
    totalIngresosUsd > 0
      ? redondear1((totalMargenUsd / totalIngresosUsd) * 100)
      : null;
  const totalSenasUsd = redondear2(
    filas.reduce((acc, f) => acc + f.senasUsd, 0),
  );
  const totalSenasBs = redondear2(filas.reduce((acc, f) => acc + f.senasBs, 0));
  const totalSaldosUsd = redondear2(
    filas.reduce((acc, f) => acc + f.saldosUsd, 0),
  );
  const totalSaldosBs = redondear2(
    filas.reduce((acc, f) => acc + f.saldosBs, 0),
  );

  const tieneDatos = filas.some(
    (f) =>
      f.sesionesFinalizadas > 0 ||
      f.entradasCount > 0 ||
      f.ingresosUsd > 0 ||
      f.ingresosBs > 0 ||
      f.gastosTotalUsd > 0 ||
      f.senasUsd > 0 ||
      f.senasBs > 0 ||
      f.saldosUsd > 0 ||
      f.saldosBs > 0,
  );

  const hayMontosEnBs =
    totalIngresosBs > 0 || totalSenasBs > 0 || totalSaldosBs > 0;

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
    tieneDatos,
    hayMontosEnBs,
    conMontoNoNumerico,
    sesionesFinalizadasSinReceta,
    sesionesConItemRecetaFaltante,
    entradasItemFaltante,
    hayUnidadesDistintas,
    catalogoAlLimite: items.length >= 500 || recetas.length >= 500,
    movimientosAlLimite: movimientos.length >= LIMITE_MOVIMIENTOS_CIERRES,
  };
}

export function formatearPorcentajeMargen(pct: number | null): string {
  if (pct === null || !Number.isFinite(pct)) return '—';
  const redondeado = redondear1(pct);
  const negativo = redondeado < 0;
  const abs = Math.abs(redondeado);
  const fmt = formatNumero(abs, undefined, {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 1,
  });
  return `${negativo ? '−' : ''}${fmt}%`;
}
