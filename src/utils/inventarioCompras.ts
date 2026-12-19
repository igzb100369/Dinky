import {
  type InventarioItem,
  type RecetaInventario,
  type Sesion,
} from '../types/dinky';

export interface RecomendacionCompraItem {
  item: InventarioItem;
  demandaSesiones: number;
  consumoEstimado: number;
  cantidadRecomendada: number;
  costoEstimado: number;
  unidadesDistintas: string[];
}

export interface ResultadoRecomendacionesCompra {
  recomendaciones: RecomendacionCompraItem[];
  costoTotalEstimado: number;
  fechaDesde: string;
  fechaHasta: string;
  totalSesionesEvaluadas: number;
}

const EPSILON = 0.0001;

function redondear4(valor: number): number {
  return Math.round(valor * 10000) / 10000;
}

function normalizarClaveEstilo(estilo: string): string {
  return estilo.trim().toLocaleLowerCase('es');
}

function formatearFechaLocalYmd(fecha: Date): string {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function extraerFechaYmd(valor: string | undefined | null): string {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec((valor ?? '').trim());
  return match ? match[1] : '';
}

export function calcularRecomendacionesCompra(
  items: readonly InventarioItem[],
  recetas: readonly RecetaInventario[],
  sesiones: readonly Sesion[],
  ahora: Date = new Date(),
): ResultadoRecomendacionesCompra {
  const fechaHasta = formatearFechaLocalYmd(ahora);
  const inicioVentana = new Date(
    ahora.getFullYear(),
    ahora.getMonth(),
    ahora.getDate() - 30,
  );
  const fechaDesde = formatearFechaLocalYmd(inicioVentana);

  const mapaItems = new Map<string, InventarioItem>();
  for (const item of items) {
    mapaItems.set(item.ID_item, item);
  }

  const recetasPorEstilo = new Map<string, RecetaInventario[]>();
  for (const receta of recetas) {
    const claveEstilo = normalizarClaveEstilo(receta.Estilo);
    if (
      !claveEstilo ||
      !Number.isFinite(receta.Cantidad_necesaria) ||
      receta.Cantidad_necesaria <= 0
    ) {
      continue;
    }
    const lista = recetasPorEstilo.get(claveEstilo);
    if (lista) {
      lista.push(receta);
    } else {
      recetasPorEstilo.set(claveEstilo, [receta]);
    }
  }

  const sesionesPorItem = new Map<string, Set<string>>();
  const consumoPorItem = new Map<string, number>();
  const unidadesDistintasPorItem = new Map<string, Set<string>>();
  let totalSesionesEvaluadas = 0;

  for (const sesion of sesiones) {
    if (sesion.Estado === 'Cancelada') continue;
    const fechaYmd = extraerFechaYmd(sesion['Fecha_sesión']);
    if (!fechaYmd || fechaYmd < fechaDesde || fechaYmd > fechaHasta) continue;
    totalSesionesEvaluadas += 1;

    const claveEstilo = normalizarClaveEstilo(sesion.Estilo);
    if (!claveEstilo) continue;
    const recetasEstilo = recetasPorEstilo.get(claveEstilo);
    if (!recetasEstilo) continue;

    for (const rec of recetasEstilo) {
      const item = mapaItems.get(rec.Item_ID);
      if (!item) continue;

      let setSesiones = sesionesPorItem.get(rec.Item_ID);
      if (!setSesiones) {
        setSesiones = new Set<string>();
        sesionesPorItem.set(rec.Item_ID, setSesiones);
      }
      setSesiones.add(sesion.ID_sesion);

      consumoPorItem.set(
        rec.Item_ID,
        (consumoPorItem.get(rec.Item_ID) ?? 0) + rec.Cantidad_necesaria,
      );

      if (rec.Unidad !== item.Unidad) {
        let setUnidades = unidadesDistintasPorItem.get(rec.Item_ID);
        if (!setUnidades) {
          setUnidades = new Set<string>();
          unidadesDistintasPorItem.set(rec.Item_ID, setUnidades);
        }
        setUnidades.add(rec.Unidad);
      }
    }
  }

  const recomendaciones: RecomendacionCompraItem[] = [];
  let costoTotalAcumulado = 0;

  for (const item of items) {
    const stockActual = Number.isFinite(item.Stock_actual)
      ? Math.max(0, item.Stock_actual)
      : 0;
    const stockMinimo = Number.isFinite(item.Stock_minimo)
      ? Math.max(0, item.Stock_minimo)
      : 0;
    const precioUnitario = Number.isFinite(item.Precio_unitario)
      ? Math.max(0, item.Precio_unitario)
      : 0;

    const demandaSesiones = sesionesPorItem.get(item.ID_item)?.size ?? 0;
    const consumoEstimado = redondear4(consumoPorItem.get(item.ID_item) ?? 0);
    const cantidadRecomendada = redondear4(
      consumoEstimado - stockActual + stockMinimo,
    );

    if (cantidadRecomendada <= EPSILON) continue;

    const costoEstimado = redondear4(cantidadRecomendada * precioUnitario);
    costoTotalAcumulado += costoEstimado;

    recomendaciones.push({
      item,
      demandaSesiones,
      consumoEstimado,
      cantidadRecomendada,
      costoEstimado,
      unidadesDistintas: Array.from(
        unidadesDistintasPorItem.get(item.ID_item) ?? [],
      ),
    });
  }

  recomendaciones.sort((a, b) => {
    if (Math.abs(b.costoEstimado - a.costoEstimado) > EPSILON) {
      return b.costoEstimado - a.costoEstimado;
    }
    if (Math.abs(b.cantidadRecomendada - a.cantidadRecomendada) > EPSILON) {
      return b.cantidadRecomendada - a.cantidadRecomendada;
    }
    return a.item.Nombre.localeCompare(b.item.Nombre, 'es', {
      sensitivity: 'base',
    });
  });

  return {
    recomendaciones,
    costoTotalEstimado: redondear4(costoTotalAcumulado),
    fechaDesde,
    fechaHasta,
    totalSesionesEvaluadas,
  };
}
