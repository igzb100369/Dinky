import type { Sesion } from '../types/dinky';
import type { IndiceInventarioPricing } from './inventarioPricing';

export const COSTOS_OPERATIVOS_LIMITS = {
  maxCostoHora: 10000,
  maxMargenGanancia: 500,
  minSesionesMuestra: 1,
  maxSesionesMuestra: 100,
  estudioIdMax: 128,
} as const;

export interface CostosOperativosConfig {
  estudioId: string;
  costoMesaPorHora: number;
  manoDeObraPorHora: number;
  margenGanancia: number;
  sesionesMuestra?: number;
  actualizadoEn?: string;
}

export const COSTOS_OPERATIVOS_DEFAULT: CostosOperativosConfig = {
  estudioId: 'principal',
  costoMesaPorHora: 0,
  manoDeObraPorHora: 0,
  margenGanancia: 30,
  sesionesMuestra: 20,
};

export interface DesgloseCostoHora {
  materialesPromedio: number;
  tiempoPromedioHoras: number;
  materialesPorHora: number;
  tiempoCostoPromedio: number;
  mesaPorHora: number;
  manoDeObraPorHora: number;
  margenGananciaPct: number;
  subtotalPorHora: number;
  gananciaPorHora: number;
  costoHoraCalculado: number;
  sesionesAnalizadas: number;
  sesionesConMaterialReal: number;
  sesionesConMaterialReceta: number;
  sesionesConTiempoReal: number;
  sesionesConTiempoEstimado: number;
  usandoFallbackMaterial: boolean;
  usandoFallbackTiempo: boolean;
  textoDesglose: string;
}

export interface CalcularCostoHoraEstadisticoInput {
  sesiones: readonly Sesion[];
  indice: IndiceInventarioPricing;
  costosOperativos: CostosOperativosConfig;
  maxSesiones?: number;
  horasEstandar?: number;
}

const EPSILON = 1e-6;
const MIN_HORAS_REAL_VALIDA = 0.1;
const MAX_HORAS_REAL_VALIDA = 24;

const ESTADOS_CIERRE_SESION = new Set([
  'finalizada',
  'realizada',
  'cerrada',
  'completada',
]);

function redondear2(valor: number): number {
  if (!Number.isFinite(valor)) return 0;
  return Math.round(valor * 100) / 100;
}

function normalizarTextoClave(valor: string | undefined | null): string {
  return (valor ?? '').trim().toLocaleLowerCase('es');
}

export function formatearDolarCorto(valor: number): string {
  const n = redondear2(Math.max(0, valor));
  const esEntero = Math.abs(n - Math.round(n)) < EPSILON;
  return `$${n.toLocaleString('en-US', {
    minimumFractionDigits: esEntero ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function obtenerHorasRealesSesion(sesion: Sesion): number | null {
  const historial = sesion.Historial_estados;
  if (!Array.isArray(historial) || historial.length < 2) return null;

  const eventos = historial
    .map((h) => ({
      estado: normalizarTextoClave(h?.estado),
      ms: Date.parse(h?.timestamp ?? ''),
    }))
    .filter((e) => Number.isFinite(e.ms))
    .sort((a, b) => a.ms - b.ms);

  if (eventos.length < 2) return null;

  let inicioMs: number | null = null;
  let ultimaDuracionHoras: number | null = null;

  for (const ev of eventos) {
    if (ev.estado === 'en proceso' && inicioMs === null) {
      inicioMs = ev.ms;
      continue;
    }
    if (inicioMs !== null && ESTADOS_CIERRE_SESION.has(ev.estado)) {
      const horas = (ev.ms - inicioMs) / 3_600_000;
      if (horas >= MIN_HORAS_REAL_VALIDA && horas <= MAX_HORAS_REAL_VALIDA) {
        ultimaDuracionHoras = horas;
      }
      inicioMs = null;
    }
  }

  return ultimaDuracionHoras !== null ? redondear2(ultimaDuracionHoras) : null;
}

export function obtenerHorasSesionParaEstadistica(
  sesion: Sesion,
): { horas: number; esReal: boolean } | null {
  const horasReales = obtenerHorasRealesSesion(sesion);
  if (horasReales !== null) {
    return { horas: horasReales, esReal: true };
  }
  const estimadas =
    typeof sesion.Horas_estimadas === 'number' &&
    Number.isFinite(sesion.Horas_estimadas) &&
    sesion.Horas_estimadas >= MIN_HORAS_REAL_VALIDA &&
    sesion.Horas_estimadas <= MAX_HORAS_REAL_VALIDA
      ? sesion.Horas_estimadas
      : null;
  if (estimadas !== null) {
    return { horas: redondear2(estimadas), esReal: false };
  }
  return null;
}

export function obtenerCostoMaterialSesion(
  sesion: Sesion,
  indice: IndiceInventarioPricing,
): { costo: number; esReal: boolean } | null {
  if (Array.isArray(sesion.Material_usado) && sesion.Material_usado.length > 0) {
    let sumaReal = 0;
    let encontroAlguno = false;
    for (const mat of sesion.Material_usado) {
      if (!mat || !mat.item_id) continue;
      const qty = Number(mat.cantidad);
      if (!Number.isFinite(qty) || qty <= 0) continue;
      const item = indice.mapaItems.get(mat.item_id);
      if (!item) continue;
      const precio = Number.isFinite(item.Precio_unitario)
        ? Math.max(0, item.Precio_unitario)
        : 0;
      sumaReal += qty * precio;
      encontroAlguno = true;
    }
    if (encontroAlguno) {
      return { costo: redondear2(sumaReal), esReal: true };
    }
  }

  const claveEstilo = normalizarTextoClave(sesion.Estilo);
  if (claveEstilo) {
    const recetas = indice.recetasPorEstilo.get(claveEstilo);
    if (recetas && recetas.length > 0) {
      let sumaReceta = 0;
      let encontroAlguno = false;
      for (const rec of recetas) {
        const item = indice.mapaItems.get(rec.Item_ID);
        if (!item) continue;
        const qty = Number(rec.Cantidad_necesaria);
        if (!Number.isFinite(qty) || qty <= 0) continue;
        const precio = Number.isFinite(item.Precio_unitario)
          ? Math.max(0, item.Precio_unitario)
          : 0;
        sumaReceta += qty * precio;
        encontroAlguno = true;
      }
      if (encontroAlguno) {
        return { costo: redondear2(sumaReceta), esReal: false };
      }
    }
  }

  return null;
}

export function formatearDesgloseCostoHora(desglose: {
  materialesPorHora: number;
  tiempoCostoPromedio: number;
  mesaPorHora: number;
  manoDeObraPorHora: number;
  gananciaPorHora: number;
  costoHoraCalculado: number;
}): string {
  return (
    `Materiales: ${formatearDolarCorto(desglose.materialesPorHora)}, ` +
    `Tiempo: ${formatearDolarCorto(desglose.tiempoCostoPromedio)}, ` +
    `Mesa: ${formatearDolarCorto(desglose.mesaPorHora)}, ` +
    `Mano de obra: ${formatearDolarCorto(desglose.manoDeObraPorHora)}, ` +
    `Ganancia: ${formatearDolarCorto(desglose.gananciaPorHora)}, ` +
    `Total: ${formatearDolarCorto(desglose.costoHoraCalculado)}`
  );
}

export function calcularCostoHoraEstadistico({
  sesiones,
  indice,
  costosOperativos,
  maxSesiones,
  horasEstandar = 2,
}: CalcularCostoHoraEstadisticoInput): DesgloseCostoHora {
  const limiteRaw = maxSesiones ?? costosOperativos.sesionesMuestra ?? 20;
  const limite = Math.min(
    COSTOS_OPERATIVOS_LIMITS.maxSesionesMuestra,
    Math.max(COSTOS_OPERATIVOS_LIMITS.minSesionesMuestra, Math.round(limiteRaw || 20)),
  );
  const horasFallbackSeguras =
    Number.isFinite(horasEstandar) && horasEstandar >= MIN_HORAS_REAL_VALIDA
      ? Math.min(MAX_HORAS_REAL_VALIDA, horasEstandar)
      : 2;

  const noCanceladas = sesiones.filter(
    (s) => normalizarTextoClave(s.Estado) !== 'cancelada',
  );
  const finalizadas = noCanceladas.filter((s) =>
    ESTADOS_CIERRE_SESION.has(normalizarTextoClave(s.Estado)),
  );
  const base = finalizadas.length > 0 ? finalizadas : noCanceladas;

  const muestra = [...base]
    .sort((a, b) => {
      const fa = (a['Fecha_sesión'] ?? '').trim();
      const fb = (b['Fecha_sesión'] ?? '').trim();
      if (fa !== fb) return fb.localeCompare(fa);
      return (b.ID_sesion ?? '').localeCompare(a.ID_sesion ?? '');
    })
    .slice(0, limite);

  let sumaMaterial = 0;
  let countMaterial = 0;
  let sesionesConMaterialReal = 0;
  let sesionesConMaterialReceta = 0;

  let sumaHoras = 0;
  let countHoras = 0;
  let sesionesConTiempoReal = 0;
  let sesionesConTiempoEstimado = 0;

  for (const sesion of muestra) {
    const mat = obtenerCostoMaterialSesion(sesion, indice);
    if (mat !== null) {
      sumaMaterial += mat.costo;
      countMaterial += 1;
      if (mat.esReal) sesionesConMaterialReal += 1;
      else sesionesConMaterialReceta += 1;
    }

    const hrs = obtenerHorasSesionParaEstadistica(sesion);
    if (hrs !== null) {
      sumaHoras += hrs.horas;
      countHoras += 1;
      if (hrs.esReal) sesionesConTiempoReal += 1;
      else sesionesConTiempoEstimado += 1;
    }
  }

  const usandoFallbackMaterial = countMaterial === 0 || sesionesConMaterialReal === 0;
  const usandoFallbackTiempo = countHoras === 0 || sesionesConTiempoReal === 0;

  const materialesPromedio =
    countMaterial > 0 ? redondear2(sumaMaterial / countMaterial) : 0;
  const tiempoPromedioHoras =
    countHoras > 0 ? redondear2(sumaHoras / countHoras) : redondear2(horasFallbackSeguras);

  const materialesPorHora =
    tiempoPromedioHoras > EPSILON
      ? redondear2(materialesPromedio / tiempoPromedioHoras)
      : 0;

  const mesaPorHora = redondear2(
    Math.max(
      0,
      Number.isFinite(costosOperativos.costoMesaPorHora)
        ? costosOperativos.costoMesaPorHora
        : 0,
    ),
  );
  const manoDeObraPorHora = redondear2(
    Math.max(
      0,
      Number.isFinite(costosOperativos.manoDeObraPorHora)
        ? costosOperativos.manoDeObraPorHora
        : 0,
    ),
  );
  const margenGananciaPct = redondear2(
    Math.max(
      0,
      Number.isFinite(costosOperativos.margenGanancia)
        ? costosOperativos.margenGanancia
        : 0,
    ),
  );

  const tiempoCostoPromedio = redondear2(
    (mesaPorHora + manoDeObraPorHora) * tiempoPromedioHoras,
  );
  const subtotalPorHora = redondear2(
    materialesPorHora + mesaPorHora + manoDeObraPorHora,
  );
  const gananciaPorHora = redondear2(
    subtotalPorHora * (margenGananciaPct / 100),
  );
  const costoHoraCalculado = redondear2(subtotalPorHora + gananciaPorHora);

  const textoDesglose = formatearDesgloseCostoHora({
    materialesPorHora,
    tiempoCostoPromedio,
    mesaPorHora,
    manoDeObraPorHora,
    gananciaPorHora,
    costoHoraCalculado,
  });

  return {
    materialesPromedio,
    tiempoPromedioHoras,
    materialesPorHora,
    tiempoCostoPromedio,
    mesaPorHora,
    manoDeObraPorHora,
    margenGananciaPct,
    subtotalPorHora,
    gananciaPorHora,
    costoHoraCalculado,
    sesionesAnalizadas: muestra.length,
    sesionesConMaterialReal,
    sesionesConMaterialReceta,
    sesionesConTiempoReal,
    sesionesConTiempoEstimado,
    usandoFallbackMaterial,
    usandoFallbackTiempo,
    textoDesglose,
  };
}
