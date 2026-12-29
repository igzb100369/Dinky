import {
  type AlquilerEspacioTipo,
  type InventarioItem,
  type ModeloNegocio,
  type MonedaBaseParametros,
  PARAMETROS_ESTUDIO_INICIAL,
  type ParametrosEstudio,
  type RecetaInventario,
  type Sesion,
} from '../types/dinky';
import { parsearMontoNumerico } from './finanzasHelpers';
import { formatMoneda, formatNumero } from './formatoRegional';
import {
  analizarPresupuestoCliente,
  type EstadoDesviacionPresupuesto,
  obtenerAnalisisPresupuestoDeSesion,
} from './presupuestoAnalisis';
import type { DesgloseCostoHora } from './costoHoraEstadistico';

export const MENSAJE_FALTAN_DATOS_PRICING =
  'Faltan datos para calcular el precio sugerido.';

export const MENSAJE_SUGERIDO_SUPERA_CLIENTE =
  'El precio sugerido supera el presupuesto del cliente. Considerar rediseño, pieza más pequeña, o catálogo de flash.';

export const MENSAJE_MARGEN_SALUDABLE_CLIENTE =
  'Margen saludable. Puedes ofrecer más detalle o más sesiones.';

const EPSILON = 1e-6;

function redondear2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function redondear4(valor: number): number {
  return Math.round(valor * 10000) / 10000;
}

function normalizarClaveEstilo(estilo: string | undefined | null): string {
  return (estilo ?? '').trim().toLocaleLowerCase('es');
}

export interface IndiceInventarioPricing {
  mapaItems: Map<string, InventarioItem>;
  recetasPorEstilo: Map<string, RecetaInventario[]>;
}

export function indexarInventarioParaPricing(
  items: readonly InventarioItem[],
  recetas: readonly RecetaInventario[],
): IndiceInventarioPricing {
  const mapaItems = new Map<string, InventarioItem>();
  for (const item of items) {
    mapaItems.set(item.ID_item, item);
  }

  const recetasPorEstilo = new Map<string, RecetaInventario[]>();
  for (const receta of recetas) {
    const clave = normalizarClaveEstilo(receta.Estilo);
    if (
      !clave ||
      !Number.isFinite(receta.Cantidad_necesaria) ||
      receta.Cantidad_necesaria <= 0
    ) {
      continue;
    }
    const lista = recetasPorEstilo.get(clave);
    if (lista) {
      lista.push(receta);
    } else {
      recetasPorEstilo.set(clave, [receta]);
    }
  }

  return { mapaItems, recetasPorEstilo };
}

export interface PricingSesionResultado {
  calculable: boolean;
  monedaBase: MonedaBaseParametros;
  modeloNegocio: ModeloNegocio;
  alquilerEspacioTipo: AlquilerEspacioTipo;
  sesionesDelDia: number;
  costoHora: number | null;
  horasEstimadas: number | null;
  costoManoObra: number | null;
  materialEstimado: number | null;
  subtotal: number | null;
  alquilerEspacio: number | null;
  margenSeguridadPct: number | null;
  margenGananciaPct: number | null;
  margenGananciaMonto: number | null;
  reinversionPct: number | null;
  reinversionMonto: number | null;
  margenMonto: number | null;
  precioSugerido: number | null;
  montoAcordadoRaw: string;
  montoAcordadoNum: number | null;
  monedaSesion: string;
  monedaDistinta: boolean;
  diferencia: number | null;
  faltantes: string[];
  itemsFaltantes: string[];
  hayUnidadesDistintas: boolean;
  hayItemSinPrecio: boolean;
  hayMonedaBaseNoUsd: boolean;
  totalMaterialesReceta: number;
  origenCostoHora: 'estadistico' | 'manual' | 'ninguno';
  desgloseCostoHora: DesgloseCostoHora | null;
}

export interface CalcularPricingSesionInput {
  estilo: string | undefined | null;
  horasEstimadas: number | null | undefined;
  montoAcordado: string | undefined | null;
  monedaSesion?: string | undefined | null;
  sesionesDelDia?: number;
  parametros: ParametrosEstudio | null;
  parametrosExiste: boolean;
  indice: IndiceInventarioPricing;
  costoHoraCalculado?: number | null;
  desgloseCostoHora?: DesgloseCostoHora | null;
}

export function calcularPricingSesion({
  estilo,
  horasEstimadas,
  montoAcordado,
  monedaSesion,
  sesionesDelDia = 1,
  parametros,
  parametrosExiste,
  indice,
  costoHoraCalculado = null,
  desgloseCostoHora = null,
}: CalcularPricingSesionInput): PricingSesionResultado {
  const monedaBase: MonedaBaseParametros =
    parametrosExiste && parametros
      ? parametros.Moneda_base
      : PARAMETROS_ESTUDIO_INICIAL.Moneda_base;
  const hayMonedaBaseNoUsd = parametrosExiste && monedaBase !== 'USD';

  const modeloNegocio: ModeloNegocio =
    parametros?.Modelo_negocio === 'estudio' ? 'estudio' : 'independiente';
  const alquilerEspacioTipo: AlquilerEspacioTipo =
    parametros?.Alquiler_espacio ?? 'no';
  const alquilerMontoConfigRaw = Number(parametros?.Alquiler_monto ?? 0);
  const alquilerMontoConfig =
    Number.isFinite(alquilerMontoConfigRaw) && alquilerMontoConfigRaw >= 0
      ? alquilerMontoConfigRaw
      : 0;
  const sesionesDiaSeguras = Math.max(1, Math.round(sesionesDelDia || 1));

  const faltantes: string[] = [];

  const costoHoraEstadisticoVal =
    typeof costoHoraCalculado === 'number' &&
    Number.isFinite(costoHoraCalculado) &&
    costoHoraCalculado > EPSILON
      ? redondear4(costoHoraCalculado)
      : null;

  const costoHoraManualRaw =
    parametrosExiste && parametros ? Number(parametros.Costo_hora) : Number.NaN;
  const costoHoraManual =
    Number.isFinite(costoHoraManualRaw) && costoHoraManualRaw > EPSILON
      ? redondear4(costoHoraManualRaw)
      : null;

  const usandoEstadistico = costoHoraEstadisticoVal !== null;
  const costoHora = usandoEstadistico ? costoHoraEstadisticoVal : costoHoraManual;
  const origenCostoHora: 'estadistico' | 'manual' | 'ninguno' = usandoEstadistico
    ? 'estadistico'
    : costoHoraManual !== null
      ? 'manual'
      : 'ninguno';

  if (costoHora === null) {
    faltantes.push('costo por hora en Parámetros');
  }

  const margenSegRaw =
    parametrosExiste && parametros
      ? Number(parametros.Margen_seguridad)
      : Number.NaN;
  const margenSeguridadPct =
    Number.isFinite(margenSegRaw) && margenSegRaw >= 0
      ? redondear4(margenSegRaw)
      : null;

  const margenGananciaRaw =
    parametrosExiste && parametros
      ? Number(
          parametros.Margen_ganancia_estandar ??
            parametros.Margen_seguridad ??
            PARAMETROS_ESTUDIO_INICIAL.Margen_ganancia_estandar ??
            30,
        )
      : Number.NaN;
  const margenGananciaPct =
    Number.isFinite(margenGananciaRaw) && margenGananciaRaw >= 0
      ? redondear4(margenGananciaRaw)
      : null;
  if (margenGananciaPct === null && parametrosExiste) {
    faltantes.push('margen de ganancia estándar en Parámetros');
  }

  const reinversionRaw =
    parametrosExiste && parametros
      ? Number(
          parametros.Reinversion_materiales ??
            PARAMETROS_ESTUDIO_INICIAL.Reinversion_materiales ??
            15,
        )
      : Number.NaN;
  const reinversionPct =
    Number.isFinite(reinversionRaw) && reinversionRaw >= 0
      ? redondear4(reinversionRaw)
      : null;

  const horasRaw =
    typeof horasEstimadas === 'number' ? horasEstimadas : Number.NaN;
  const horasVal =
    Number.isFinite(horasRaw) && horasRaw > EPSILON
      ? redondear4(horasRaw)
      : null;
  if (horasVal === null) {
    faltantes.push('horas estimadas en la sesión');
  }

  const estiloLimpio = (estilo ?? '').trim();
  const claveEstilo = normalizarClaveEstilo(estiloLimpio);
  let materialEstimado: number | null = null;
  const itemsFaltantes: string[] = [];
  let hayUnidadesDistintas = false;
  let hayItemSinPrecio = false;
  let totalMaterialesReceta = 0;

  if (!claveEstilo) {
    faltantes.push('estilo de la sesión');
  } else {
    const recetasEstilo = indice.recetasPorEstilo.get(claveEstilo);
    if (!recetasEstilo || recetasEstilo.length === 0) {
      faltantes.push(`receta para "${estiloLimpio}"`);
    } else {
      totalMaterialesReceta = recetasEstilo.length;
      let sumaMaterial = 0;
      for (const rec of recetasEstilo) {
        const item = indice.mapaItems.get(rec.Item_ID);
        if (!item) {
          itemsFaltantes.push(rec.Item_ID);
          continue;
        }
        const precio = Number.isFinite(item.Precio_unitario)
          ? Math.max(0, item.Precio_unitario)
          : 0;
        if (precio <= EPSILON) hayItemSinPrecio = true;
        if (item.Unidad !== rec.Unidad) hayUnidadesDistintas = true;
        sumaMaterial += rec.Cantidad_necesaria * precio;
      }
      if (itemsFaltantes.length > 0) {
        faltantes.push(
          itemsFaltantes.length === 1
            ? `ítem de receta no encontrado (${itemsFaltantes[0]})`
            : `${itemsFaltantes.length} ítems de receta no encontrados`,
        );
      } else {
        materialEstimado = redondear4(sumaMaterial);
      }
    }
  }

  const costoManoObra =
    costoHora !== null && horasVal !== null
      ? redondear4(costoHora * horasVal)
      : null;

  const montoAcordadoRaw = (montoAcordado ?? '').trim();
  const montoAcordadoNum = parsearMontoNumerico(montoAcordadoRaw);
  const monedaSesionEfectiva = (monedaSesion ?? '').trim() || 'USD';
  const monedaDistinta =
    parametrosExiste && monedaSesionEfectiva !== monedaBase;

  const calculable = usandoEstadistico
    ? costoHora !== null && horasVal !== null
    : faltantes.length === 0 &&
      costoManoObra !== null &&
      materialEstimado !== null &&
      margenGananciaPct !== null &&
      reinversionPct !== null;

  let subtotal: number | null = null;
  let margenGananciaMonto: number | null = null;
  let reinversionMonto: number | null = null;
  let alquilerEspacio: number | null = null;
  let precioSugerido: number | null = null;

  if (usandoEstadistico && calculable && costoManoObra !== null && horasVal !== null) {
    subtotal = redondear4(costoManoObra);
    margenGananciaMonto = desgloseCostoHora
      ? redondear4(desgloseCostoHora.gananciaPorHora * horasVal)
      : 0;
    reinversionMonto = 0;
    const baseSinAlquiler = subtotal;

    let alquiler = 0;
    if (modeloNegocio === 'estudio' && alquilerEspacioTipo !== 'no') {
      if (alquilerEspacioTipo === 'por_dia') {
        alquiler = alquilerMontoConfig / sesionesDiaSeguras;
      } else if (alquilerEspacioTipo === 'por_cliente') {
        alquiler = alquilerMontoConfig;
      } else if (alquilerEspacioTipo === 'porcentaje') {
        const ingresoBase =
          montoAcordadoNum !== null && !monedaDistinta
            ? montoAcordadoNum
            : baseSinAlquiler;
        alquiler = (alquilerMontoConfig / 100) * ingresoBase;
      }
    }
    alquilerEspacio = redondear2(alquiler);
    precioSugerido = redondear2(baseSinAlquiler + alquilerEspacio);
  } else if (
    calculable &&
    costoManoObra !== null &&
    materialEstimado !== null &&
    margenGananciaPct !== null &&
    reinversionPct !== null
  ) {
    subtotal = redondear4(costoManoObra + materialEstimado);
    margenGananciaMonto = redondear4((margenGananciaPct / 100) * subtotal);
    reinversionMonto = redondear4((reinversionPct / 100) * materialEstimado);
    const baseSinAlquiler = subtotal + margenGananciaMonto + reinversionMonto;

    let alquiler = 0;
    if (modeloNegocio === 'estudio' && alquilerEspacioTipo !== 'no') {
      if (alquilerEspacioTipo === 'por_dia') {
        alquiler = alquilerMontoConfig / sesionesDiaSeguras;
      } else if (alquilerEspacioTipo === 'por_cliente') {
        alquiler = alquilerMontoConfig;
      } else if (alquilerEspacioTipo === 'porcentaje') {
        const ingresoBase =
          montoAcordadoNum !== null && !monedaDistinta
            ? montoAcordadoNum
            : baseSinAlquiler;
        alquiler = (alquilerMontoConfig / 100) * ingresoBase;
      }
    }
    alquilerEspacio = redondear2(alquiler);
    precioSugerido = redondear2(baseSinAlquiler + alquilerEspacio);
  }

  const diferencia =
    calculable &&
    precioSugerido !== null &&
    montoAcordadoNum !== null &&
    !monedaDistinta
      ? redondear2(montoAcordadoNum - precioSugerido)
      : null;

  return {
    calculable,
    monedaBase,
    modeloNegocio,
    alquilerEspacioTipo,
    sesionesDelDia: sesionesDiaSeguras,
    costoHora,
    horasEstimadas: horasVal,
    costoManoObra,
    materialEstimado,
    subtotal,
    alquilerEspacio,
    margenSeguridadPct,
    margenGananciaPct,
    margenGananciaMonto,
    reinversionPct,
    reinversionMonto,
    margenMonto: margenGananciaMonto,
    precioSugerido,
    montoAcordadoRaw,
    montoAcordadoNum,
    monedaSesion: monedaSesionEfectiva,
    monedaDistinta,
    diferencia,
    faltantes,
    itemsFaltantes,
    hayUnidadesDistintas,
    hayItemSinPrecio,
    hayMonedaBaseNoUsd,
    totalMaterialesReceta,
    origenCostoHora,
    desgloseCostoHora: usandoEstadistico ? desgloseCostoHora : null,
  };
}

export interface FilaPricingSesion {
  sesion: Sesion;
  pricing: PricingSesionResultado;
}

export function calcularPricingSesiones(
  sesiones: readonly Sesion[],
  items: readonly InventarioItem[],
  recetas: readonly RecetaInventario[],
  parametros: ParametrosEstudio | null,
  parametrosExiste: boolean,
  opcionesEstadisticas?: {
    costoHoraCalculado?: number | null;
    desgloseCostoHora?: DesgloseCostoHora | null;
  },
): FilaPricingSesion[] {
  const indice = indexarInventarioParaPricing(items, recetas);

  const conteoPorDia = new Map<string, number>();
  for (const s of sesiones) {
    if (s.Estado === 'Cancelada') continue;
    const dia = (s['Fecha_sesión'] ?? '').trim().slice(0, 10);
    if (!dia) continue;
    conteoPorDia.set(dia, (conteoPorDia.get(dia) ?? 0) + 1);
  }

  const ordenadas = [...sesiones].sort((a, b) => {
    const fa = (a['Fecha_sesión'] ?? '').trim();
    const fb = (b['Fecha_sesión'] ?? '').trim();
    if (fa !== fb) return fb.localeCompare(fa);
    return b.ID_sesion.localeCompare(a.ID_sesion);
  });

  return ordenadas.map((sesion) => {
    const dia = (sesion['Fecha_sesión'] ?? '').trim().slice(0, 10);
    const sesionesDelDia = dia ? (conteoPorDia.get(dia) ?? 1) : 1;
    return {
      sesion,
      pricing: calcularPricingSesion({
        estilo: sesion.Estilo,
        horasEstimadas: sesion.Horas_estimadas,
        montoAcordado: sesion.Monto_acordado,
        monedaSesion: sesion.Moneda,
        sesionesDelDia,
        parametros,
        parametrosExiste,
        indice,
        costoHoraCalculado: opcionesEstadisticas?.costoHoraCalculado ?? null,
        desgloseCostoHora: opcionesEstadisticas?.desgloseCostoHora ?? null,
      }),
    };
  });
}

export function formatearMontoPricing(valor: number, moneda?: string): string {
  const redondeado = redondear2(valor);
  const minFrac = Math.abs(redondeado) % 1 === 0 ? 0 : 2;
  const codigo =
    moneda === 'Bs a tasa BCV'
      ? 'VES'
      : moneda === 'EUR'
        ? 'EUR'
        : 'USD';
  return formatMoneda(redondeado, codigo, undefined, {
    minimumFractionDigits: minFrac,
    maximumFractionDigits: 2,
  });
}

export function formatearDiferenciaPricing(
  valor: number,
  moneda?: string,
): string {
  const redondeado = redondear2(valor);
  if (redondeado > 0) return `+${formatearMontoPricing(redondeado, moneda)}`;
  return formatearMontoPricing(redondeado, moneda);
}

export function formatearHorasPricing(horas: number): string {
  const redondeado = redondear4(horas);
  const fmt = formatNumero(redondeado, undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${fmt} h`;
}

// PRIC.1 — Pricing de tres vías (cliente, arquetipo, precio sugerido)
const TOLERANCIA_CENTAVO = 0.005;

export interface RangoPresupuestoNumerico {
  min: number;
  max: number | null;
  mid: number;
  esValorUnico: boolean;
  esAbierto: boolean;
}

export function parsearRangoPresupuestoUsd(
  texto: string | undefined | null,
): RangoPresupuestoNumerico | null {
  const limpio = (texto ?? '').trim();
  if (!limpio) return null;

  const masMatch = limpio.match(/\$?\s*([\d.,]+)\s*\+/);
  if (masMatch) {
    const min = parsearMontoNumerico(masMatch[1]);
    if (min === null) return null;
    const minRed = redondear2(min);
    return {
      min: minRed,
      max: null,
      mid: minRed,
      esValorUnico: false,
      esAbierto: true,
    };
  }

  const rangoMatch = limpio.match(/\$?\s*([\d.,]+)\s*[-–—]\s*\$?\s*([\d.,]+)/);
  if (rangoMatch) {
    const a = parsearMontoNumerico(rangoMatch[1]);
    const b = parsearMontoNumerico(rangoMatch[2]);
    if (a === null || b === null) return null;
    const min = redondear2(Math.min(a, b));
    const max = redondear2(Math.max(a, b));
    return {
      min,
      max,
      mid: redondear2((min + max) / 2),
      esValorUnico: Math.abs(max - min) <= TOLERANCIA_CENTAVO,
      esAbierto: false,
    };
  }

  const unico = parsearMontoNumerico(limpio);
  if (unico === null) return null;
  const val = redondear2(unico);
  return {
    min: val,
    max: val,
    mid: val,
    esValorUnico: true,
    esAbierto: false,
  };
}

export type RelacionRangoVsSugerido =
  | 'sugerido_mayor'
  | 'sugerido_menor'
  | 'dentro_rango'
  | 'igual'
  | 'rango_abierto'
  | 'moneda_distinta'
  | 'sin_datos';

export interface ComparacionRangoVsSugerido {
  relacion: RelacionRangoVsSugerido;
  diferenciaBorde: number | null;
  diferenciaMin: number | null;
  diferenciaMax: number | null;
  diferenciaMid: number | null;
  etiqueta: string;
  valorPrincipal: string;
  detalle: string;
}

export interface ComparacionClienteVsArquetipo {
  estado: EstadoDesviacionPresupuesto | null;
  diferenciaMid: number | null;
  valorPrincipal: string;
  detalle: string;
}

export interface AvisoPricingTresVias {
  tipo: 'alerta' | 'saludable';
  texto: string;
}

export interface ComparacionPricingTresVias {
  presupuestoClienteTexto: string;
  rangoArquetipoTexto: string;
  rangoCliente: RangoPresupuestoNumerico | null;
  rangoArquetipo: RangoPresupuestoNumerico | null;
  monedaNoCompatibleConUsd: boolean;
  monedaBase: MonedaBaseParametros;
  clienteVsArquetipo: ComparacionClienteVsArquetipo;
  clienteVsSugerido: ComparacionRangoVsSugerido;
  arquetipoVsSugerido: ComparacionRangoVsSugerido;
  avisoClienteVsSugerido: AvisoPricingTresVias | null;
}

export interface CalcularComparacionTresViasInput {
  presupuestoCliente?: string | null;
  presupuestoArquetipo?: string | null;
  analisisPresupuesto?: string | null;
  notasCliente?: string | null;
  pricing: PricingSesionResultado | null;
}

function compararRangoConSugerido(opts: {
  rango: RangoPresupuestoNumerico | null;
  tieneTexto: boolean;
  precioSugerido: number | null;
  sugeridoCalculable: boolean;
  monedaNoUsd: boolean;
  monedaBase: MonedaBaseParametros;
  sujeto: 'cliente' | 'arquetipo';
}): ComparacionRangoVsSugerido {
  const {
    rango,
    tieneTexto,
    precioSugerido,
    sugeridoCalculable,
    monedaNoUsd,
    monedaBase,
    sujeto,
  } = opts;

  const vacio = (
    relacion: RelacionRangoVsSugerido,
    etiqueta: string,
    detalle: string,
  ): ComparacionRangoVsSugerido => ({
    relacion,
    diferenciaBorde: null,
    diferenciaMin: null,
    diferenciaMax: null,
    diferenciaMid: null,
    etiqueta,
    valorPrincipal: '—',
    detalle,
  });

  if (!tieneTexto) {
    return vacio(
      'sin_datos',
      'Sin datos',
      sujeto === 'cliente'
        ? 'Falta presupuesto del cliente'
        : 'Falta rango del arquetipo',
    );
  }
  if (!rango) {
    return vacio(
      'sin_datos',
      'No comparable',
      'Formato de presupuesto no numérico',
    );
  }
  if (!sugeridoCalculable || precioSugerido === null) {
    return vacio('sin_datos', 'Sin datos', 'Falta precio sugerido');
  }
  if (monedaNoUsd) {
    return vacio(
      'moneda_distinta',
      'Otra moneda',
      `Presupuesto en USD y sugerido en ${monedaBase}`,
    );
  }

  const sug = redondear2(precioSugerido);
  const diffMin = redondear2(rango.min - sug);
  const diffMax = rango.max !== null ? redondear2(rango.max - sug) : null;
  const diffMid = redondear2(rango.mid - sug);
  const nombreSujeto = sujeto === 'cliente' ? 'Cliente' : 'Arquetipo';

  if (rango.esAbierto) {
    if (diffMin > TOLERANCIA_CENTAVO) {
      return {
        relacion: 'sugerido_menor',
        diferenciaBorde: diffMin,
        diferenciaMin: diffMin,
        diferenciaMax: null,
        diferenciaMid: diffMid,
        etiqueta: sujeto === 'cliente' ? 'Cliente paga más' : 'Arquetipo mayor',
        valorPrincipal: `${formatearDiferenciaPricing(diffMin, 'USD')}+`,
        detalle: `vs mín. ${formatearMontoPricing(rango.min, 'USD')}+ (sin tope superior)`,
      };
    }
    if (Math.abs(diffMin) <= TOLERANCIA_CENTAVO) {
      return {
        relacion: 'rango_abierto',
        diferenciaBorde: 0,
        diferenciaMin: 0,
        diferenciaMax: null,
        diferenciaMid: 0,
        etiqueta: 'En el mínimo',
        valorPrincipal: '$0+',
        detalle: `Igual al mínimo ${formatearMontoPricing(rango.min, 'USD')}+; sin tope`,
      };
    }
    return {
      relacion: 'rango_abierto',
      diferenciaBorde: diffMin,
      diferenciaMin: diffMin,
      diferenciaMax: null,
      diferenciaMid: diffMid,
      etiqueta: 'Sin tope superior',
      valorPrincipal: `${formatearDiferenciaPricing(diffMin, 'USD')} vs mín.`,
      detalle: `Sugerido supera ${formatearMontoPricing(rango.min, 'USD')}+ en ${formatearMontoPricing(Math.abs(diffMin), 'USD')}`,
    };
  }

  if (rango.esValorUnico) {
    if (Math.abs(diffMin) <= TOLERANCIA_CENTAVO) {
      return {
        relacion: 'igual',
        diferenciaBorde: 0,
        diferenciaMin: 0,
        diferenciaMax: 0,
        diferenciaMid: 0,
        etiqueta: 'Igual al sugerido',
        valorPrincipal: '$0',
        detalle: 'Coincide exactamente con el sugerido',
      };
    }
    if (diffMin < 0) {
      return {
        relacion: 'sugerido_mayor',
        diferenciaBorde: diffMin,
        diferenciaMin: diffMin,
        diferenciaMax: diffMin,
        diferenciaMid: diffMid,
        etiqueta:
          sujeto === 'cliente' ? 'Cliente paga menos' : 'Arquetipo menor',
        valorPrincipal: formatearDiferenciaPricing(diffMin, 'USD'),
        detalle: `${nombreSujeto} − sugerido`,
      };
    }
    return {
      relacion: 'sugerido_menor',
      diferenciaBorde: diffMin,
      diferenciaMin: diffMin,
      diferenciaMax: diffMin,
      diferenciaMid: diffMid,
      etiqueta: sujeto === 'cliente' ? 'Cliente paga más' : 'Arquetipo mayor',
      valorPrincipal: formatearDiferenciaPricing(diffMin, 'USD'),
      detalle: `${nombreSujeto} − sugerido`,
    };
  }

  const maxVal = rango.max ?? rango.min;
  if (diffMax !== null && diffMax < -TOLERANCIA_CENTAVO) {
    return {
      relacion: 'sugerido_mayor',
      diferenciaBorde: diffMax,
      diferenciaMin: diffMin,
      diferenciaMax: diffMax,
      diferenciaMid: diffMid,
      etiqueta: sujeto === 'cliente' ? 'Cliente paga menos' : 'Arquetipo menor',
      valorPrincipal: formatearDiferenciaPricing(diffMax, 'USD'),
      detalle: `vs tope ${formatearMontoPricing(maxVal, 'USD')} · ${formatearDiferenciaPricing(diffMid, 'USD')} vs punto medio`,
    };
  }

  if (diffMin > TOLERANCIA_CENTAVO) {
    return {
      relacion: 'sugerido_menor',
      diferenciaBorde: diffMin,
      diferenciaMin: diffMin,
      diferenciaMax: diffMax,
      diferenciaMid: diffMid,
      etiqueta: sujeto === 'cliente' ? 'Cliente paga más' : 'Arquetipo mayor',
      valorPrincipal: formatearDiferenciaPricing(diffMin, 'USD'),
      detalle: `vs mín. ${formatearMontoPricing(rango.min, 'USD')} · ${formatearDiferenciaPricing(diffMid, 'USD')} vs punto medio`,
    };
  }

  const rangoDiffTexto = `${formatearDiferenciaPricing(diffMin, 'USD')} a ${formatearDiferenciaPricing(diffMax ?? 0, 'USD')}`;
  const detalleMedio =
    Math.abs(diffMid) <= TOLERANCIA_CENTAVO
      ? `Igual al punto medio (${formatearMontoPricing(rango.mid, 'USD')})`
      : `${formatearDiferenciaPricing(diffMid, 'USD')} vs punto medio (${formatearMontoPricing(rango.mid, 'USD')})`;

  return {
    relacion: 'dentro_rango',
    diferenciaBorde: 0,
    diferenciaMin: diffMin,
    diferenciaMax: diffMax,
    diferenciaMid: diffMid,
    etiqueta: 'Dentro del rango',
    valorPrincipal: rangoDiffTexto,
    detalle: detalleMedio,
  };
}

export function calcularComparacionTresVias({
  presupuestoCliente,
  presupuestoArquetipo,
  analisisPresupuesto,
  notasCliente,
  pricing,
}: CalcularComparacionTresViasInput): ComparacionPricingTresVias {
  const analisisGuardado = obtenerAnalisisPresupuestoDeSesion({
    analisisPresupuesto: analisisPresupuesto ?? '',
    presupuestoCliente: presupuestoCliente ?? '',
    presupuestoArquetipo: presupuestoArquetipo ?? '',
    notasCliente: notasCliente ?? '',
  });

  const presupuestoClienteTexto =
    (presupuestoCliente ?? '').trim() ||
    analisisGuardado?.presupuestoCliente?.trim() ||
    '';
  const rangoArquetipoTexto =
    (presupuestoArquetipo ?? '').trim() ||
    analisisGuardado?.presupuestoArquetipo?.trim() ||
    '';

  const rangoCliente = parsearRangoPresupuestoUsd(presupuestoClienteTexto);
  const rangoArquetipo = parsearRangoPresupuestoUsd(rangoArquetipoTexto);

  let estadoClienteArquetipo: EstadoDesviacionPresupuesto | null = null;
  if (presupuestoClienteTexto && rangoArquetipoTexto) {
    const analisisEnVivo = analizarPresupuestoCliente(presupuestoClienteTexto, {
      Presupuesto_estimado: rangoArquetipoTexto,
      Tamaño_recomendado: '',
      Estilo_recomendado: '',
    });
    if (analisisEnVivo) {
      estadoClienteArquetipo = analisisEnVivo.estado;
    } else if (
      rangoCliente &&
      rangoArquetipo &&
      rangoArquetipo.max !== null &&
      rangoArquetipo.mid > 0
    ) {
      const estaAlineado =
        rangoCliente.max !== null &&
        rangoCliente.mid >= rangoArquetipo.min &&
        rangoCliente.mid <= rangoArquetipo.max;
      const diferenciaRelativa =
        Math.abs(rangoCliente.mid - rangoArquetipo.mid) / rangoArquetipo.mid;
      if (estaAlineado) estadoClienteArquetipo = 'Alineado';
      else if (diferenciaRelativa > 0.5) estadoClienteArquetipo = 'Atípico';
      else if (rangoCliente.mid < rangoArquetipo.min)
        estadoClienteArquetipo = 'Bajo';
      else estadoClienteArquetipo = 'Alto';
    }
  }
  if (
    estadoClienteArquetipo === null &&
    analisisGuardado?.estado &&
    (!rangoArquetipoTexto ||
      analisisGuardado.presupuestoArquetipo === rangoArquetipoTexto)
  ) {
    estadoClienteArquetipo = analisisGuardado.estado;
  }

  let diffMidClienteArq: number | null = null;
  let valorClienteArq = '—';
  let detalleClienteArq = '';

  if (rangoCliente && rangoArquetipo) {
    const diff = redondear2(rangoCliente.mid - rangoArquetipo.mid);
    diffMidClienteArq = diff;
    if (rangoCliente.esAbierto && rangoArquetipo.esAbierto) {
      valorClienteArq = formatearDiferenciaPricing(diff, 'USD');
      detalleClienteArq = 'Entre mínimos indicados';
    } else if (rangoCliente.esAbierto) {
      valorClienteArq = `${formatearDiferenciaPricing(diff, 'USD')}+`;
      detalleClienteArq = `Mín. cliente vs punto medio arquetipo (${formatearMontoPricing(rangoArquetipo.mid, 'USD')})`;
    } else if (rangoArquetipo.esAbierto) {
      valorClienteArq = formatearDiferenciaPricing(diff, 'USD');
      detalleClienteArq = `Punto medio cliente vs mín. arquetipo (${formatearMontoPricing(rangoArquetipo.min, 'USD')}+)`;
    } else if (Math.abs(diff) <= TOLERANCIA_CENTAVO) {
      valorClienteArq = '$0';
      detalleClienteArq = `Mismo punto medio (${formatearMontoPricing(rangoArquetipo.mid, 'USD')})`;
    } else {
      valorClienteArq = formatearDiferenciaPricing(diff, 'USD');
      detalleClienteArq = `vs punto medio arquetipo (${formatearMontoPricing(rangoArquetipo.mid, 'USD')})`;
    }
  } else if (!presupuestoClienteTexto) {
    detalleClienteArq = 'Falta presupuesto del cliente';
  } else if (!rangoArquetipoTexto) {
    detalleClienteArq = 'Falta rango del arquetipo';
  } else {
    detalleClienteArq = 'Formato de presupuesto no numérico';
  }

  const monedaBase: MonedaBaseParametros =
    pricing?.monedaBase ?? PARAMETROS_ESTUDIO_INICIAL.Moneda_base;
  const monedaNoCompatibleConUsd = Boolean(
    pricing && pricing.hayMonedaBaseNoUsd,
  );
  const sugeridoCalculable = Boolean(
    pricing?.calculable && pricing.precioSugerido !== null,
  );
  const precioSugerido = pricing?.precioSugerido ?? null;

  const clienteVsSugerido = compararRangoConSugerido({
    rango: rangoCliente,
    tieneTexto: Boolean(presupuestoClienteTexto),
    precioSugerido,
    sugeridoCalculable,
    monedaNoUsd: monedaNoCompatibleConUsd,
    monedaBase,
    sujeto: 'cliente',
  });

  const arquetipoVsSugerido = compararRangoConSugerido({
    rango: rangoArquetipo,
    tieneTexto: Boolean(rangoArquetipoTexto),
    precioSugerido,
    sugeridoCalculable,
    monedaNoUsd: monedaNoCompatibleConUsd,
    monedaBase,
    sujeto: 'arquetipo',
  });

  let avisoClienteVsSugerido: AvisoPricingTresVias | null = null;
  if (clienteVsSugerido.relacion === 'sugerido_mayor') {
    avisoClienteVsSugerido = {
      tipo: 'alerta',
      texto: MENSAJE_SUGERIDO_SUPERA_CLIENTE,
    };
  } else if (clienteVsSugerido.relacion === 'sugerido_menor') {
    avisoClienteVsSugerido = {
      tipo: 'saludable',
      texto: MENSAJE_MARGEN_SALUDABLE_CLIENTE,
    };
  }

  return {
    presupuestoClienteTexto,
    rangoArquetipoTexto,
    rangoCliente,
    rangoArquetipo,
    monedaNoCompatibleConUsd,
    monedaBase,
    clienteVsArquetipo: {
      estado: estadoClienteArquetipo,
      diferenciaMid: diffMidClienteArq,
      valorPrincipal: valorClienteArq,
      detalle: detalleClienteArq,
    },
    clienteVsSugerido,
    arquetipoVsSugerido,
    avisoClienteVsSugerido,
  };
}

export function resumenCortoRangoVsSugerido(
  comp: ComparacionRangoVsSugerido,
): string | null {
  if (comp.relacion === 'sugerido_mayor' && comp.diferenciaBorde !== null) {
    return `Menor (${formatearDiferenciaPricing(comp.diferenciaBorde, 'USD')})`;
  }
  if (comp.relacion === 'sugerido_menor' && comp.diferenciaBorde !== null) {
    const sufijo = comp.diferenciaMax === null ? '+' : '';
    return `Mayor (${formatearDiferenciaPricing(comp.diferenciaBorde, 'USD')}${sufijo})`;
  }
  if (comp.relacion === 'dentro_rango') return 'En rango';
  if (comp.relacion === 'igual') return 'Igual ($0)';
  if (comp.relacion === 'rango_abierto') return 'Sin tope';
  if (comp.relacion === 'moneda_distinta') return 'Otra moneda';
  return null;
}
