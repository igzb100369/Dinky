import {
  type InventarioItem,
  PARAMETROS_ESTUDIO_INICIAL,
  type ParametrosEstudio,
  type RecetaInventario,
  type Sesion,
  type UnidadInventario,
} from '../types/dinky';

export interface FilaAnalisisMaterialEstilo {
  estilo: string;
  sesionesAnalizadas: number;
  esperadoTotal: number;
  realPromedioTotal: number;
  diferencia: number;
  porcentajeDesviacion: number;
  superaUmbral20: boolean;
  detalleItems: Array<{
    itemId: string;
    nombre: string;
    unidad: string;
    esperado: number;
    realPromedio: number;
    diferencia: number;
  }>;
}

export interface ResumenMaterialMensual {
  mes: string; // YYYY-MM
  sesionesFinalizadas: number;
  totalCantidad: number;
  porItem: Array<{
    itemId: string;
    nombre: string;
    unidad: UnidadInventario | string;
    cantidadTotal: number;
  }>;
}

export interface ResultadoAnalisisMaterial {
  filasPorEstilo: FilaAnalisisMaterialEstilo[];
  alertasDesviacion: FilaAnalisisMaterialEstilo[];
  resumenMensual: ResumenMaterialMensual[];
  totalSesionesConMaterial: number;
  // FIN.2 — métricas promedio reales vs receta y reinversión estimada
  reinversionEstimadaPct: number;
  sesionesConRecetaAnalizadas: number;
  materialRealPromedioPorSesion: number;
  materialRecetaPromedioPorSesion: number;
  diferenciaMaterialPromedio: number;
  costoRealPromedioPorSesion: number;
  costoRecetaPromedioPorSesion: number;
  diferenciaCostoPromedio: number;
}

function normalizarClaveEstilo(estilo: string): string {
  return (estilo ?? '').trim().toLowerCase();
}

function redondear2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calcularAnalisisMaterial(params: {
  sesiones: Sesion[];
  recetas: RecetaInventario[];
  items: InventarioItem[];
  parametros?: ParametrosEstudio | null;
}): ResultadoAnalisisMaterial {
  const { sesiones, recetas, items, parametros } = params;
  const mapaItems = new Map<string, InventarioItem>();
  for (const item of items) {
    mapaItems.set(item.ID_item, item);
  }

  // Agrupar recetas por estilo normalizado
  const recetasPorEstilo = new Map<
    string,
    { etiqueta: string; items: Map<string, { cantidad: number; unidad: string }> }
  >();
  for (const r of recetas) {
    const etiqueta = (r.Estilo ?? '').trim();
    if (!etiqueta) continue;
    const clave = normalizarClaveEstilo(etiqueta);
    if (!recetasPorEstilo.has(clave)) {
      recetasPorEstilo.set(clave, { etiqueta, items: new Map() });
    }
    const grupo = recetasPorEstilo.get(clave)!;
    const prev = grupo.items.get(r.Item_ID);
    const cant = Number.isFinite(r.Cantidad_necesaria) ? r.Cantidad_necesaria : 0;
    grupo.items.set(r.Item_ID, {
      cantidad: (prev?.cantidad ?? 0) + cant,
      unidad: r.Unidad || prev?.unidad || 'Unidad',
    });
  }

  // Filtrar sesiones finalizadas con material registrado
  const sesionesFinalizadasConMaterial = sesiones.filter(
    (s) =>
      s.Estado === 'Finalizada' &&
      Array.isArray(s.Material_usado) &&
      s.Material_usado.length > 0,
  );

  // Agrupar consumo real por estilo y por mes
  const realPorEstilo = new Map<
    string,
    {
      etiqueta: string;
      sesionesCount: number;
      sumaTotal: number;
      sumaPorItem: Map<string, { cantidad: number; unidad: string }>;
    }
  >();

  const mensualMap = new Map<
    string,
    {
      sesionesCount: number;
      totalCantidad: number;
      porItem: Map<string, { itemId: string; nombre: string; unidad: string; cantidadTotal: number }>;
    }
  >();

  for (const s of sesionesFinalizadasConMaterial) {
    const etiquetaEstilo = (s.Estilo ?? '').trim() || 'Sin estilo';
    const claveEstilo = normalizarClaveEstilo(etiquetaEstilo);
    if (!realPorEstilo.has(claveEstilo)) {
      realPorEstilo.set(claveEstilo, {
        etiqueta: etiquetaEstilo,
        sesionesCount: 0,
        sumaTotal: 0,
        sumaPorItem: new Map(),
      });
    }
    const grupoEstilo = realPorEstilo.get(claveEstilo)!;
    grupoEstilo.sesionesCount += 1;

    const fechaRaw = (s.Fecha_sesión ?? '').trim();
    const mes = /^\d{4}-\d{2}/.test(fechaRaw) ? fechaRaw.slice(0, 7) : 'Sin fecha';
    if (!mensualMap.has(mes)) {
      mensualMap.set(mes, {
        sesionesCount: 0,
        totalCantidad: 0,
        porItem: new Map(),
      });
    }
    const grupoMes = mensualMap.get(mes)!;
    grupoMes.sesionesCount += 1;

    for (const m of s.Material_usado ?? []) {
      const cant = Number.isFinite(Number(m.cantidad)) ? Number(m.cantidad) : 0;
      if (cant < 0) continue;
      grupoEstilo.sumaTotal += cant;
      const prevItem = grupoEstilo.sumaPorItem.get(m.item_id);
      const itemObj = mapaItems.get(m.item_id);
      const unidad = m.unidad || itemObj?.Unidad || prevItem?.unidad || 'Unidad';
      grupoEstilo.sumaPorItem.set(m.item_id, {
        cantidad: (prevItem?.cantidad ?? 0) + cant,
        unidad,
      });

      grupoMes.totalCantidad += cant;
      const prevMesItem = grupoMes.porItem.get(m.item_id);
      grupoMes.porItem.set(m.item_id, {
        itemId: m.item_id,
        nombre: itemObj?.Nombre || m.item_id,
        unidad,
        cantidadTotal: (prevMesItem?.cantidadTotal ?? 0) + cant,
      });
    }
  }

  // Unir estilos presentes en recetas o en sesiones finalizadas con material
  const todasClaves = new Set<string>([
    ...recetasPorEstilo.keys(),
    ...realPorEstilo.keys(),
  ]);

  const filasPorEstilo: FilaAnalisisMaterialEstilo[] = [];
  for (const clave of todasClaves) {
    const rec = recetasPorEstilo.get(clave);
    const real = realPorEstilo.get(clave);
    if (!real && !rec) continue;
    const etiqueta = real?.etiqueta || rec?.etiqueta || clave;
    const sesionesAnalizadas = real?.sesionesCount ?? 0;

    let esperadoTotal = 0;
    if (rec) {
      for (const v of rec.items.values()) {
        esperadoTotal += v.cantidad;
      }
    }
    const realPromedioTotal =
      sesionesAnalizadas > 0 ? real!.sumaTotal / sesionesAnalizadas : 0;

    const itemIds = new Set<string>([
      ...(rec ? rec.items.keys() : []),
      ...(real ? real.sumaPorItem.keys() : []),
    ]);
    const detalleItems = Array.from(itemIds).map((itemId) => {
      const esperado = rec?.items.get(itemId)?.cantidad ?? 0;
      const realProm =
        sesionesAnalizadas > 0
          ? (real?.sumaPorItem.get(itemId)?.cantidad ?? 0) / sesionesAnalizadas
          : 0;
      const itemObj = mapaItems.get(itemId);
      const unidad =
        real?.sumaPorItem.get(itemId)?.unidad ||
        rec?.items.get(itemId)?.unidad ||
        itemObj?.Unidad ||
        'Unidad';
      return {
        itemId,
        nombre: itemObj?.Nombre || itemId,
        unidad,
        esperado: redondear2(esperado),
        realPromedio: redondear2(realProm),
        diferencia: redondear2(realProm - esperado),
      };
    });

    const diferencia = realPromedioTotal - esperadoTotal;
    const porcentajeDesviacion =
      sesionesAnalizadas === 0
        ? 0
        : esperadoTotal > 0
          ? (diferencia / esperadoTotal) * 100
          : realPromedioTotal > 0
            ? 100
            : 0;

    filasPorEstilo.push({
      estilo: etiqueta,
      sesionesAnalizadas,
      esperadoTotal: redondear2(esperadoTotal),
      realPromedioTotal: redondear2(realPromedioTotal),
      diferencia: redondear2(diferencia),
      porcentajeDesviacion: redondear2(porcentajeDesviacion),
      superaUmbral20: sesionesAnalizadas > 0 && porcentajeDesviacion > 20,
      detalleItems,
    });
  }

  // Ordenar por porcentaje de desviación (de mayor a menor)
  filasPorEstilo.sort((a, b) => {
    if (b.porcentajeDesviacion !== a.porcentajeDesviacion) {
      return b.porcentajeDesviacion - a.porcentajeDesviacion;
    }
    return b.sesionesAnalizadas - a.sesionesAnalizadas;
  });

  const alertasDesviacion = filasPorEstilo.filter((f) => f.superaUmbral20);

  const resumenMensual: ResumenMaterialMensual[] = Array.from(
    mensualMap.entries(),
  )
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([mes, data]) => ({
      mes,
      sesionesFinalizadas: data.sesionesCount,
      totalCantidad: redondear2(data.totalCantidad),
      porItem: Array.from(data.porItem.values())
        .map((it) => ({ ...it, cantidadTotal: redondear2(it.cantidadTotal) }))
        .sort((a, b) => b.cantidadTotal - a.cantidadTotal),
    }));

  // FIN.2 — promedios por sesión (material real vs receta y costo real vs receta)
  const reinversionEstimadaPct = redondear2(
    Number(
      parametros?.Reinversion_materiales ??
        PARAMETROS_ESTUDIO_INICIAL.Reinversion_materiales ??
        15,
    ),
  );
  let sumaMaterialReal = 0;
  let sumaCostoReal = 0;
  let sumaMaterialReceta = 0;
  let sumaCostoReceta = 0;
  let sesionesConRecetaAnalizadas = 0;

  for (const s of sesionesFinalizadasConMaterial) {
    for (const m of s.Material_usado ?? []) {
      const cant = Number.isFinite(Number(m.cantidad)) ? Math.max(0, Number(m.cantidad)) : 0;
      const precio = mapaItems.get(m.item_id)?.Precio_unitario ?? 0;
      sumaMaterialReal += cant;
      sumaCostoReal += cant * (Number.isFinite(precio) ? Math.max(0, precio) : 0);
    }
    const claveEstilo = normalizarClaveEstilo((s.Estilo ?? '').trim());
    const rec = claveEstilo ? recetasPorEstilo.get(claveEstilo) : undefined;
    if (rec && rec.items.size > 0) {
      sesionesConRecetaAnalizadas += 1;
      for (const [itemId, entry] of rec.items.entries()) {
        const cantRec = Math.max(0, entry.cantidad);
        const precio = mapaItems.get(itemId)?.Precio_unitario ?? 0;
        sumaMaterialReceta += cantRec;
        sumaCostoReceta += cantRec * (Number.isFinite(precio) ? Math.max(0, precio) : 0);
      }
    }
  }

  const totalSes = sesionesFinalizadasConMaterial.length;
  const materialRealPromedioPorSesion = totalSes > 0 ? redondear2(sumaMaterialReal / totalSes) : 0;
  const costoRealPromedioPorSesion = totalSes > 0 ? redondear2(sumaCostoReal / totalSes) : 0;
  const materialRecetaPromedioPorSesion =
    sesionesConRecetaAnalizadas > 0 ? redondear2(sumaMaterialReceta / sesionesConRecetaAnalizadas) : 0;
  const costoRecetaPromedioPorSesion =
    sesionesConRecetaAnalizadas > 0 ? redondear2(sumaCostoReceta / sesionesConRecetaAnalizadas) : 0;

  return {
    filasPorEstilo,
    alertasDesviacion,
    resumenMensual,
    totalSesionesConMaterial: totalSes,
    reinversionEstimadaPct: Number.isFinite(reinversionEstimadaPct)
      ? reinversionEstimadaPct
      : 15,
    sesionesConRecetaAnalizadas,
    materialRealPromedioPorSesion,
    materialRecetaPromedioPorSesion,
    diferenciaMaterialPromedio: redondear2(
      materialRealPromedioPorSesion - materialRecetaPromedioPorSesion,
    ),
    costoRealPromedioPorSesion,
    costoRecetaPromedioPorSesion,
    diferenciaCostoPromedio: redondear2(
      costoRealPromedioPorSesion - costoRecetaPromedioPorSesion,
    ),
  };
}
