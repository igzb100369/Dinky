import {
  type InventarioItem,
  PARAMETROS_ESTUDIO_INICIAL,
  type ParametrosEstudio,
  type ProveedorInventario,
  type RecetaInventario,
  type Sesion,
} from '../types/dinky';
import {
  extraerMesYYYYMM,
  mesActualYYYYMM,
  parsearMontoNumerico,
} from './finanzasHelpers';
import {
  calcularCapacidadPorEstilo,
  type CapacidadEstiloResultado,
} from './inventarioCapacidad';
import { calcularRecomendacionesCompra } from './inventarioCompras';

export interface ItemStockBajoResumen {
  item: InventarioItem;
  stockActual: number;
  stockMinimo: number;
  faltante: number;
  ratioCobertura: number;
  porcentajeCobertura: number;
  sinStock: boolean;
}

export interface ResumenFinancieroMesDashboard {
  mesActual: string;
  sesionesFinalizadasMes: number;
  ingresosMes: number;
  reinversionPctConfig: number;
  reinversionMes: number;
  costoMaterialMes: number;
  diferenciaReinversionMes: number;
  deficitReinversionMes: boolean;
  modeloNegocio: 'independiente' | 'estudio';
  alquilerEspacioTipo: 'no' | 'por_dia' | 'por_cliente' | 'porcentaje';
  costoAlquilerMes: number;
  margenGananciaPctConfig: number;
  margenGananciaPromedio: number;
  reinversionPromedio: number;
  ingresoNetoMes: number;
}

export interface DashboardInventarioResumen {
  totalItems: number;
  totalStockBajo: number;
  totalSinStock: number;
  totalRecetas: number;
  totalProveedores: number;
  costoTotalEstimadoCompra: number;
  totalItemsAComprar: number;
  fechaDesdeCompras: string;
  fechaHastaCompras: string;
  totalSesionesEvaluadas: number;
  estilosConCapacidad: number;
  estilosSinCapacidad: number;
  estilosSinReceta: number;
  capacidadPorEstilo: CapacidadEstiloResultado[];
  topStockBajo: ItemStockBajoResumen[];
  finanzasMes: ResumenFinancieroMesDashboard;
}

const EPSILON = 1e-6;
const RATIO_EPSILON = 1e-9;

function redondear2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function redondear4(valor: number): number {
  return Math.round(valor * 10000) / 10000;
}

function prioridadEstadoCapacidad(
  estado: CapacidadEstiloResultado['estado'],
): number {
  if (estado === 'sin_stock') return 0;
  if (estado === 'disponible') return 1;
  return 2;
}

export function calcularDashboardInventario(
  items: readonly InventarioItem[],
  recetas: readonly RecetaInventario[],
  proveedores: readonly ProveedorInventario[],
  sesiones: readonly Sesion[],
  ahora: Date = new Date(),
  parametros?: ParametrosEstudio | null,
): DashboardInventarioResumen {
  let totalStockBajo = 0;
  let totalSinStock = 0;
  const itemsStockBajo: ItemStockBajoResumen[] = [];

  for (const item of items) {
    const stockActual = Number.isFinite(item.Stock_actual)
      ? Math.max(0, item.Stock_actual)
      : 0;
    const stockMinimo = Number.isFinite(item.Stock_minimo)
      ? Math.max(0, item.Stock_minimo)
      : 0;

    const sinStock = stockActual <= EPSILON;
    if (sinStock) totalSinStock += 1;

    if (stockActual + EPSILON < stockMinimo) {
      totalStockBajo += 1;
      const ratioCobertura = stockMinimo > 0 ? stockActual / stockMinimo : 0;
      itemsStockBajo.push({
        item,
        stockActual: redondear4(stockActual),
        stockMinimo: redondear4(stockMinimo),
        faltante: redondear4(stockMinimo - stockActual),
        ratioCobertura,
        porcentajeCobertura: Math.min(99, Math.max(0, Math.round(ratioCobertura * 100))),
        sinStock,
      });
    }
  }

  itemsStockBajo.sort((a, b) => {
    if (Math.abs(a.ratioCobertura - b.ratioCobertura) > RATIO_EPSILON) {
      return a.ratioCobertura - b.ratioCobertura;
    }
    if (Math.abs(b.faltante - a.faltante) > EPSILON) {
      return b.faltante - a.faltante;
    }
    if (Math.abs(a.stockActual - b.stockActual) > EPSILON) {
      return a.stockActual - b.stockActual;
    }
    return a.item.Nombre.localeCompare(b.item.Nombre, 'es', {
      sensitivity: 'base',
    });
  });

  const capacidadBase = calcularCapacidadPorEstilo(items, recetas);
  let estilosConCapacidad = 0;
  let estilosSinCapacidad = 0;
  let estilosSinReceta = 0;

  for (const fila of capacidadBase) {
    if (fila.estado === 'disponible') estilosConCapacidad += 1;
    else if (fila.estado === 'sin_stock') estilosSinCapacidad += 1;
    else estilosSinReceta += 1;
  }

  const capacidadPorEstilo = [...capacidadBase].sort((a, b) => {
    const pa = prioridadEstadoCapacidad(a.estado);
    const pb = prioridadEstadoCapacidad(b.estado);
    if (pa !== pb) return pa - pb;
    if (a.estado === 'disponible' && b.estado === 'disponible') {
      const ta = a.tatuajesPosibles ?? 0;
      const tb = b.tatuajesPosibles ?? 0;
      if (ta !== tb) return ta - tb;
    }
    return a.estilo.localeCompare(b.estilo, 'es', { sensitivity: 'base' });
  });

  const compras = calcularRecomendacionesCompra(items, recetas, sesiones, ahora);

  // FIN.2 — Reinversión y resumen financiero del mes actual
  const mesActual = mesActualYYYYMM(ahora);
  const mapaItems = new Map<string, InventarioItem>();
  for (const it of items) mapaItems.set(it.ID_item, it);

  const costoRecetaPorEstilo = new Map<string, number>();
  for (const rec of recetas) {
    const clave = (rec.Estilo ?? '').trim().toLowerCase();
    if (!clave) continue;
    const item = mapaItems.get(rec.Item_ID);
    const precio = item && Number.isFinite(item.Precio_unitario) ? Math.max(0, item.Precio_unitario) : 0;
    const cant = Number.isFinite(rec.Cantidad_necesaria) ? Math.max(0, rec.Cantidad_necesaria) : 0;
    costoRecetaPorEstilo.set(clave, (costoRecetaPorEstilo.get(clave) ?? 0) + cant * precio);
  }

  const reinversionPctConfig = Number(
    parametros?.Reinversion_materiales ??
      PARAMETROS_ESTUDIO_INICIAL.Reinversion_materiales ??
      15,
  );
  const margenGananciaPctConfig = Number(
    parametros?.Margen_ganancia_estandar ??
      PARAMETROS_ESTUDIO_INICIAL.Margen_ganancia_estandar ??
      30,
  );
  const costoHoraConfig = Number(parametros?.Costo_hora ?? 0);
  const horasEstandarConfig = Number(
    parametros?.Horas_sesion_estandar ??
      PARAMETROS_ESTUDIO_INICIAL.Horas_sesion_estandar ??
      2,
  );
  const modeloNegocio =
    parametros?.Modelo_negocio === 'estudio' ? 'estudio' : 'independiente';
  const alquilerEspacioTipo = parametros?.Alquiler_espacio ?? 'no';
  const alquilerMontoConfig = Math.max(0, Number(parametros?.Alquiler_monto ?? 0));

  const sesionesFinalizadasMes = sesiones.filter(
    (s) =>
      s.Estado === 'Finalizada' &&
      extraerMesYYYYMM(s['Fecha_sesión']) === mesActual,
  );

  let ingresosMes = 0;
  let costoMaterialMes = 0;
  let sumaMargenGanancia = 0;
  let sumaReinversionSesion = 0;
  const diasActivosMes = new Set<string>();

  for (const s of sesionesFinalizadasMes) {
    const dia = (s['Fecha_sesión'] ?? '').trim().slice(0, 10);
    if (dia) diasActivosMes.add(dia);

    const montoNum = parsearMontoNumerico(s.Monto_acordado);
    const ingresoSesion = montoNum ?? 0;
    ingresosMes += ingresoSesion;

    let costoMatSesion = 0;
    if (Array.isArray(s.Material_usado) && s.Material_usado.length > 0) {
      for (const m of s.Material_usado) {
        const precio = mapaItems.get(m.item_id)?.Precio_unitario ?? 0;
        const cant = Number.isFinite(Number(m.cantidad)) ? Math.max(0, Number(m.cantidad)) : 0;
        costoMatSesion += cant * Math.max(0, precio);
      }
    } else {
      const claveEstilo = (s.Estilo ?? '').trim().toLowerCase();
      costoMatSesion = claveEstilo ? (costoRecetaPorEstilo.get(claveEstilo) ?? 0) : 0;
    }
    costoMaterialMes += costoMatSesion;

    const horasSesion =
      typeof s.Horas_estimadas === 'number' && s.Horas_estimadas > 0
        ? s.Horas_estimadas
        : Math.max(0, horasEstandarConfig);
    const subtotalSesion = Math.max(0, costoHoraConfig) * horasSesion + costoMatSesion;
    sumaMargenGanancia += (margenGananciaPctConfig / 100) * subtotalSesion;
    sumaReinversionSesion += (reinversionPctConfig / 100) * costoMatSesion;
  }

  let costoAlquilerMes = 0;
  if (modeloNegocio === 'estudio' && alquilerEspacioTipo !== 'no') {
    if (alquilerEspacioTipo === 'por_dia') {
      costoAlquilerMes = alquilerMontoConfig * diasActivosMes.size;
    } else if (alquilerEspacioTipo === 'por_cliente') {
      costoAlquilerMes = alquilerMontoConfig * sesionesFinalizadasMes.length;
    } else if (alquilerEspacioTipo === 'porcentaje') {
      costoAlquilerMes = (alquilerMontoConfig / 100) * ingresosMes;
    }
  }

  const ingresosMesRed = redondear2(ingresosMes);
  const reinversionMes = redondear2(ingresosMesRed * (reinversionPctConfig / 100));
  const costoMaterialMesRed = redondear2(costoMaterialMes);
  const costoAlquilerMesRed = redondear2(costoAlquilerMes);
  const diferenciaReinversionMes = redondear2(reinversionMes - costoMaterialMesRed);
  const ingresoNetoMes = redondear2(
    ingresosMesRed - costoMaterialMesRed - costoAlquilerMesRed - reinversionMes,
  );
  const nSes = sesionesFinalizadasMes.length;

  return {
    totalItems: items.length,
    totalStockBajo,
    totalSinStock,
    totalRecetas: recetas.length,
    totalProveedores: proveedores.length,
    costoTotalEstimadoCompra: compras.costoTotalEstimado,
    totalItemsAComprar: compras.recomendaciones.length,
    fechaDesdeCompras: compras.fechaDesde,
    fechaHastaCompras: compras.fechaHasta,
    totalSesionesEvaluadas: compras.totalSesionesEvaluadas,
    estilosConCapacidad,
    estilosSinCapacidad,
    estilosSinReceta,
    capacidadPorEstilo,
    topStockBajo: itemsStockBajo.slice(0, 5),
    finanzasMes: {
      mesActual,
      sesionesFinalizadasMes: nSes,
      ingresosMes: ingresosMesRed,
      reinversionPctConfig: redondear2(reinversionPctConfig),
      reinversionMes,
      costoMaterialMes: costoMaterialMesRed,
      diferenciaReinversionMes,
      deficitReinversionMes: diferenciaReinversionMes < 0,
      modeloNegocio,
      alquilerEspacioTipo,
      costoAlquilerMes: costoAlquilerMesRed,
      margenGananciaPctConfig: redondear2(margenGananciaPctConfig),
      margenGananciaPromedio: nSes > 0 ? redondear2(sumaMargenGanancia / nSes) : 0,
      reinversionPromedio: nSes > 0 ? redondear2(sumaReinversionSesion / nSes) : 0,
      ingresoNetoMes,
    },
  };
}
