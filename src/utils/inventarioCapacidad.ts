import {
  ESTILO_SESION_OTRO,
  ESTILOS_RECETA_OPCIONES,
  type InventarioItem,
  type RecetaInventario,
  type UnidadInventario,
} from '../types/dinky';

export type EstadoCapacidadEstilo = 'sin_receta' | 'sin_stock' | 'disponible';

export interface ItemLimitanteCapacidad {
  itemId: string;
  nombre: string;
  itemFaltante: boolean;
  stockActual: number;
  unidadStock: UnidadInventario | null;
  cantidadNecesaria: number;
  unidadReceta: UnidadInventario | string;
  unidadesDistintas: boolean;
  tatuajesExactos: number;
  tatuajesPosibles: number;
}

export interface CapacidadEstiloResultado {
  estilo: string;
  estado: EstadoCapacidadEstilo;
  tatuajesPosibles: number | null;
  limitante: ItemLimitanteCapacidad | null;
  empatados: string[];
  totalMaterialesReceta: number;
  hayUnidadesDistintas: boolean;
}

const EPSILON = 1e-9;

const ESTILOS_BASE: readonly string[] = ESTILOS_RECETA_OPCIONES.filter(
  (estilo) => estilo !== ESTILO_SESION_OTRO,
);

function normalizarClaveEstilo(estilo: string): string {
  return estilo.trim().toLocaleLowerCase('es');
}

export function calcularCapacidadPorEstilo(
  items: readonly InventarioItem[],
  recetas: readonly RecetaInventario[],
): CapacidadEstiloResultado[] {
  const mapaItems = new Map<string, InventarioItem>();
  for (const item of items) {
    mapaItems.set(item.ID_item, item);
  }

  const recetasPorClave = new Map<string, RecetaInventario[]>();
  const nombreOriginalPorClave = new Map<string, string>();

  for (const receta of recetas) {
    const limpio = receta.Estilo.trim();
    if (!limpio) continue;
    const clave = normalizarClaveEstilo(limpio);
    if (!nombreOriginalPorClave.has(clave)) {
      nombreOriginalPorClave.set(clave, limpio);
    }
    const lista = recetasPorClave.get(clave);
    if (lista) {
      lista.push(receta);
    } else {
      recetasPorClave.set(clave, [receta]);
    }
  }

  const clavesBase = new Set<string>();
  const ordenEstilos: Array<{ clave: string; nombre: string }> = [];

  for (const estilo of ESTILOS_BASE) {
    const clave = normalizarClaveEstilo(estilo);
    if (clavesBase.has(clave)) continue;
    clavesBase.add(clave);
    ordenEstilos.push({ clave, nombre: estilo });
  }

  const personalizados: Array<{ clave: string; nombre: string }> = [];
  for (const [clave, nombre] of nombreOriginalPorClave.entries()) {
    if (!clavesBase.has(clave)) {
      personalizados.push({ clave, nombre });
    }
  }
  personalizados.sort((a, b) =>
    a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }),
  );
  ordenEstilos.push(...personalizados);

  return ordenEstilos.map(({ clave, nombre }) => {
    const validas = (recetasPorClave.get(clave) ?? []).filter(
      (r) => Number.isFinite(r.Cantidad_necesaria) && r.Cantidad_necesaria > 0,
    );

    if (validas.length === 0) {
      return {
        estilo: nombre,
        estado: 'sin_receta',
        tatuajesPosibles: null,
        limitante: null,
        empatados: [],
        totalMaterialesReceta: 0,
        hayUnidadesDistintas: false,
      };
    }

    const evaluados: ItemLimitanteCapacidad[] = validas.map((rec) => {
      const item = mapaItems.get(rec.Item_ID);
      const stockActual =
        item && Number.isFinite(item.Stock_actual)
          ? Math.max(0, item.Stock_actual)
          : 0;
      const cantidadNecesaria = rec.Cantidad_necesaria;
      const tatuajesExactos = stockActual / cantidadNecesaria;
      const tatuajesPosibles = Math.floor(tatuajesExactos + EPSILON);

      return {
        itemId: rec.Item_ID,
        nombre: item ? item.Nombre : `Ítem eliminado (${rec.Item_ID})`,
        itemFaltante: !item,
        stockActual,
        unidadStock: item ? item.Unidad : null,
        cantidadNecesaria,
        unidadReceta: rec.Unidad,
        unidadesDistintas: Boolean(item && item.Unidad !== rec.Unidad),
        tatuajesExactos,
        tatuajesPosibles,
      };
    });

    evaluados.sort((a, b) => {
      if (a.tatuajesPosibles !== b.tatuajesPosibles) {
        return a.tatuajesPosibles - b.tatuajesPosibles;
      }
      if (Math.abs(a.tatuajesExactos - b.tatuajesExactos) > EPSILON) {
        return a.tatuajesExactos - b.tatuajesExactos;
      }
      return a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' });
    });

    const limitante = evaluados[0];
    const empatadosSet = new Set<string>();
    for (let i = 1; i < evaluados.length; i += 1) {
      const cand = evaluados[i];
      if (
        cand.tatuajesPosibles === limitante.tatuajesPosibles &&
        Math.abs(cand.tatuajesExactos - limitante.tatuajesExactos) <= EPSILON &&
        cand.nombre !== limitante.nombre
      ) {
        empatadosSet.add(cand.nombre);
      }
    }

    return {
      estilo: nombre,
      estado: limitante.tatuajesPosibles <= 0 ? 'sin_stock' : 'disponible',
      tatuajesPosibles: limitante.tatuajesPosibles,
      limitante,
      empatados: Array.from(empatadosSet),
      totalMaterialesReceta: validas.length,
      hayUnidadesDistintas: evaluados.some((e) => e.unidadesDistintas),
    };
  });
}
