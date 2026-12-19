// INV.9 — Catálogo estandarizado de materiales de tatuaje y plantillas de recetas por estilo
import {
  type CategoriaItemInventario,
  type TipoItemInventario,
  type UnidadInventario,
} from '../types/dinky';

export interface ItemCatalogoEstandar {
  Nombre: string;
  Categoría: CategoriaItemInventario;
  Tipo: TipoItemInventario;
  Unidad: UnidadInventario;
  Precio_unitario: number;
  Stock_actual: number;
  Stock_minimo: number;
}

export const CATALOGO_ESTANDAR_ITEMS: readonly ItemCatalogoEstandar[] = [
  // MAQUINARIA Y FUENTES DE ENERGÍA
  { Nombre: 'Máquina rotativa tipo Pen', Categoría: 'Maquinaria', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 150, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Máquina rotativa tradicional', Categoría: 'Maquinaria', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 120, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Máquina de bobina', Categoría: 'Maquinaria', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 120, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Fuente de poder digital', Categoría: 'Maquinaria', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 80, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Batería inalámbrica externa', Categoría: 'Maquinaria', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 60, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cable RCA', Categoría: 'Maquinaria', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 10, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Clip cord', Categoría: 'Maquinaria', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 10, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Pedal', Categoría: 'Maquinaria', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 20, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Ligas / rubber bands (Caja x 100)', Categoría: 'Maquinaria', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Ojales / grommets (Caja x 100)', Categoría: 'Maquinaria', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Adaptadores de grip', Categoría: 'Maquinaria', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Llaves Allen (Set)', Categoría: 'Maquinaria', Tipo: 'Equipo', Unidad: 'Set', Precio_unitario: 10, Stock_actual: 0, Stock_minimo: 0 },

  // AGUJAS Y CARTUCHOS
  { Nombre: 'Aguja RL1 - #12 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja RL3 - #12 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja RL5 - #10 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja RL7 - #10 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja RL9 - #10 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja RL11 - #10 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.6, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja RL14 - #10 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.7, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja RS3 - #12 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja RS5 - #8 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja RS7 - #10 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja RM5 - #12 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.6, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja RM7 - #12 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.6, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja RM9 - #12 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.6, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja RM11 - #12 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.7, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja RM15 - #12 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.8, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja M2 7 - #12 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.6, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja M2 9 - #12 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.6, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Aguja M2 11 - #12 - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.7, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cartucho RL3 - #12 - Caja x 20', Categoría: 'Cartucho', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 1.5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cartucho RL5 - #10 - Caja x 20', Categoría: 'Cartucho', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 1.5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cartucho RL7 - #10 - Caja x 20', Categoría: 'Cartucho', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 1.5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cartucho RS5 - #8 - Caja x 20', Categoría: 'Cartucho', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 1.5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cartucho RM9 - #12 - Caja x 20', Categoría: 'Cartucho', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 1.8, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cartucho F7 - #14 - Caja x 20', Categoría: 'Cartucho', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 2.0, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Varilla tradicional - Caja x 50', Categoría: 'Aguja', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.4, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Grip desechable', Categoría: 'Cartucho', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Grip de acero inoxidable', Categoría: 'Cartucho', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 15, Stock_actual: 0, Stock_minimo: 0 },

  // TINTAS Y PIGMENTOS
  { Nombre: 'Tinta Negra (Línea) - Botella 1oz', Categoría: 'Tinta', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.15, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Tinta Negra (Relleno) - Botella 1oz', Categoría: 'Tinta', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.15, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Tinta Triple Black - Botella 1oz', Categoría: 'Tinta', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.2, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Tinta Gris (Lavado) - Botella 1oz', Categoría: 'Tinta', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.2, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Tinta Roja - Botella 1oz', Categoría: 'Tinta', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.2, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Tinta Blanca - Botella 1oz', Categoría: 'Tinta', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.2, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Tinta Color (set) - Botella 1oz', Categoría: 'Tinta', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.25, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Solución mezcladora - Botella', Categoría: 'Tinta', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.05, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cap XS (Caja x 100)', Categoría: 'Tinta', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 3, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cap S (Caja x 100)', Categoría: 'Tinta', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 3, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cap M (Caja x 100)', Categoría: 'Tinta', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 3, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cap L (Caja x 100)', Categoría: 'Tinta', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 3, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cap XL (Caja x 100)', Categoría: 'Tinta', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 4, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Portacaps', Categoría: 'Tinta', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Mezclador de tinta', Categoría: 'Tinta', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 15, Stock_actual: 0, Stock_minimo: 0 },

  // PREPARACIÓN DE LA PIEL Y STENCIL
  { Nombre: 'Rastrillo desechable', Categoría: 'Preparación', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.2, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Jabón verde (Green Soap) - Botella', Categoría: 'Preparación', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.02, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Botella rociadora', Categoría: 'Preparación', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 2, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Espumador', Categoría: 'Preparación', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 3, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Alcohol isopropílico - Botella', Categoría: 'Preparación', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.01, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Clorhexidina - Botella', Categoría: 'Preparación', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.02, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Papel hectográfico termal', Categoría: 'Preparación', Tipo: 'Consumible', Unidad: 'Hoja', Precio_unitario: 0.2, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Papel hectográfico freehand', Categoría: 'Preparación', Tipo: 'Consumible', Unidad: 'Hoja', Precio_unitario: 0.2, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Gel de transfer - Botella', Categoría: 'Preparación', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.05, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Marcador quirúrgico', Categoría: 'Preparación', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.5, Stock_actual: 0, Stock_minimo: 0 },

  // DURANTE EL PROCESO
  { Nombre: 'Vaselina blanca pura - Tarro', Categoría: 'Proceso', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.02, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Manteca vegana (Tattoo Butter) - Tarro', Categoría: 'Proceso', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.05, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Espuma limpiadora calmante - Botella', Categoría: 'Proceso', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.03, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Crema anestésica - Tubo', Categoría: 'Proceso', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.1, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cinta cohesiva autoadherente 2.5cm', Categoría: 'Proceso', Tipo: 'Consumible', Unidad: 'Rollo', Precio_unitario: 2, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cinta cohesiva autoadherente 5cm', Categoría: 'Proceso', Tipo: 'Consumible', Unidad: 'Rollo', Precio_unitario: 3, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cinta cohesiva autoadherente 7.5cm', Categoría: 'Proceso', Tipo: 'Consumible', Unidad: 'Rollo', Precio_unitario: 4, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Grip de silicona', Categoría: 'Proceso', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 1, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Papel absorbente', Categoría: 'Proceso', Tipo: 'Consumible', Unidad: 'Rollo', Precio_unitario: 1, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Bajalenguas de madera (Caja x 100)', Categoría: 'Proceso', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 2, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Agua destilada - Botella', Categoría: 'Proceso', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.01, Stock_actual: 0, Stock_minimo: 0 },

  // BIOSEGURIDAD E HIGIENE
  { Nombre: 'Guantes de nitrilo S (Caja x 100)', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 8, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Guantes de nitrilo M (Caja x 100)', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 8, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Guantes de nitrilo L (Caja x 100)', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 8, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Guantes de nitrilo XL (Caja x 100)', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 9, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Mascarilla quirúrgica (Caja x 50)', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Mascarilla KN95 (Caja x 50)', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 15, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Delantal desechable', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 0.5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Mangas desechables', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Par', Precio_unitario: 0.3, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Film osmótico', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Rollo', Precio_unitario: 5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Bolsas protectoras para máquinas (Caja x 100)', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cubiertas desechables para botellas (Caja x 100)', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Campos dentales impermeables (Caja x 50)', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Cinta adhesiva de papel', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Rollo', Precio_unitario: 1, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Desinfectante de superficies', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Botella', Precio_unitario: 5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Contenedor rígido para punzocortantes', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Unidad', Precio_unitario: 10, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Bolsas rojas para desechos biológicos (Caja x 100)', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 5, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Gel antibacterial', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Botella', Precio_unitario: 2, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Jabón quirúrgico', Categoría: 'Bioseguridad', Tipo: 'Consumible', Unidad: 'Botella', Precio_unitario: 3, Stock_actual: 0, Stock_minimo: 0 },

  // CUIDADO POSTERIOR (AFTERCARE)
  { Nombre: 'Parche dérmico (Second Skin) 10cm x 10m', Categoría: 'Aftercare', Tipo: 'Consumible', Unidad: 'Rollo', Precio_unitario: 15, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Parche dérmico 15cm x 10m', Categoría: 'Aftercare', Tipo: 'Consumible', Unidad: 'Rollo', Precio_unitario: 20, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Parche dérmico 20cm x 10m', Categoría: 'Aftercare', Tipo: 'Consumible', Unidad: 'Rollo', Precio_unitario: 25, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Láminas precortadas 15x15cm (Caja x 10)', Categoría: 'Aftercare', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 10, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Bálsamo cicatrizante - Tubo', Categoría: 'Aftercare', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.05, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Jabón neutro pH balanceado - Botella', Categoría: 'Aftercare', Tipo: 'Consumible', Unidad: 'ml', Precio_unitario: 0.02, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Folletos informativos (Caja x 100)', Categoría: 'Aftercare', Tipo: 'Consumible', Unidad: 'Caja', Precio_unitario: 10, Stock_actual: 0, Stock_minimo: 0 },

  // PRÁCTICA Y FORMACIÓN
  { Nombre: 'Piel sintética 1.5mm', Categoría: 'Práctica', Tipo: 'Consumible', Unidad: 'Hoja', Precio_unitario: 2, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Piel sintética 3.0mm', Categoría: 'Práctica', Tipo: 'Consumible', Unidad: 'Hoja', Precio_unitario: 3, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Tinta de práctica', Categoría: 'Práctica', Tipo: 'Consumible', Unidad: 'Botella', Precio_unitario: 3, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Kit de inicio', Categoría: 'Práctica', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 50, Stock_actual: 0, Stock_minimo: 0 },

  // MOBILIARIO Y EQUIPAMIENTO
  { Nombre: 'Camilla hidráulica', Categoría: 'Mobiliario', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 300, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Camilla plegable', Categoría: 'Mobiliario', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 150, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Silla ergonómica', Categoría: 'Mobiliario', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 150, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Taburete', Categoría: 'Mobiliario', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 60, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Apoyabrazos ajustable', Categoría: 'Mobiliario', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 40, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Lámpara LED articulada', Categoría: 'Mobiliario', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 50, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Carro de trabajo', Categoría: 'Mobiliario', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 100, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Lente CPL polarizador para celular', Categoría: 'Mobiliario', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 20, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Autoclave', Categoría: 'Mobiliario', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 300, Stock_actual: 0, Stock_minimo: 0 },
  { Nombre: 'Filtro polarizado', Categoría: 'Mobiliario', Tipo: 'Equipo', Unidad: 'Unidad', Precio_unitario: 80, Stock_actual: 0, Stock_minimo: 0 },
];

export interface PlantillaRecetaItem {
  itemNombre: string;
  Cantidad_necesaria: number;
  Unidad: UnidadInventario;
}

export interface PlantillaRecetaEstilo {
  estilo: 'Línea fina' | 'Blackwork' | 'Color' | 'Realismo' | 'Cover-up';
  descripcion: string;
  items: PlantillaRecetaItem[];
}

export const PLANTILLAS_RECETAS_ESTILO: readonly PlantillaRecetaEstilo[] = [
  {
    estilo: 'Línea fina',
    descripcion: 'Trazo delicado con cartucho fino, tinta negra y preparación básica.',
    items: [
      { itemNombre: 'Cartucho RL3 - #12 - Caja x 20', Cantidad_necesaria: 1, Unidad: 'Unidad' },
      { itemNombre: 'Tinta Negra (Línea) - Botella 1oz', Cantidad_necesaria: 3, Unidad: 'ml' },
      { itemNombre: 'Papel hectográfico termal', Cantidad_necesaria: 1, Unidad: 'Hoja' },
      { itemNombre: 'Gel de transfer - Botella', Cantidad_necesaria: 2, Unidad: 'ml' },
      { itemNombre: 'Vaselina blanca pura - Tarro', Cantidad_necesaria: 5, Unidad: 'ml' },
      { itemNombre: 'Rastrillo desechable', Cantidad_necesaria: 1, Unidad: 'Unidad' },
    ],
  },
  {
    estilo: 'Blackwork',
    descripcion: 'Saturación negra intensa con líneas medias y relleno sólido.',
    items: [
      { itemNombre: 'Cartucho RL7 - #10 - Caja x 20', Cantidad_necesaria: 1, Unidad: 'Unidad' },
      { itemNombre: 'Cartucho RM9 - #12 - Caja x 20', Cantidad_necesaria: 1, Unidad: 'Unidad' },
      { itemNombre: 'Tinta Triple Black - Botella 1oz', Cantidad_necesaria: 8, Unidad: 'ml' },
      { itemNombre: 'Tinta Negra (Relleno) - Botella 1oz', Cantidad_necesaria: 6, Unidad: 'ml' },
      { itemNombre: 'Jabón verde (Green Soap) - Botella', Cantidad_necesaria: 15, Unidad: 'ml' },
      { itemNombre: 'Papel hectográfico termal', Cantidad_necesaria: 1, Unidad: 'Hoja' },
      { itemNombre: 'Manteca vegana (Tattoo Butter) - Tarro', Cantidad_necesaria: 10, Unidad: 'ml' },
    ],
  },
  {
    estilo: 'Color',
    descripcion: 'Línea firme, relleno a color, solución mezcladora y limpieza constante.',
    items: [
      { itemNombre: 'Cartucho RL5 - #10 - Caja x 20', Cantidad_necesaria: 1, Unidad: 'Unidad' },
      { itemNombre: 'Cartucho RM9 - #12 - Caja x 20', Cantidad_necesaria: 1, Unidad: 'Unidad' },
      { itemNombre: 'Tinta Negra (Línea) - Botella 1oz', Cantidad_necesaria: 4, Unidad: 'ml' },
      { itemNombre: 'Tinta Color (set) - Botella 1oz', Cantidad_necesaria: 10, Unidad: 'ml' },
      { itemNombre: 'Tinta Blanca - Botella 1oz', Cantidad_necesaria: 2, Unidad: 'ml' },
      { itemNombre: 'Agua destilada - Botella', Cantidad_necesaria: 20, Unidad: 'ml' },
      { itemNombre: 'Espuma limpiadora calmante - Botella', Cantidad_necesaria: 10, Unidad: 'ml' },
    ],
  },
  {
    estilo: 'Realismo',
    descripcion: 'Degradados con lavado de grises, detalles en blanco y sesiones largas.',
    items: [
      { itemNombre: 'Cartucho RL3 - #12 - Caja x 20', Cantidad_necesaria: 1, Unidad: 'Unidad' },
      { itemNombre: 'Cartucho RS5 - #8 - Caja x 20', Cantidad_necesaria: 1, Unidad: 'Unidad' },
      { itemNombre: 'Cartucho RM9 - #12 - Caja x 20', Cantidad_necesaria: 1, Unidad: 'Unidad' },
      { itemNombre: 'Tinta Gris (Lavado) - Botella 1oz', Cantidad_necesaria: 10, Unidad: 'ml' },
      { itemNombre: 'Tinta Negra (Relleno) - Botella 1oz', Cantidad_necesaria: 6, Unidad: 'ml' },
      { itemNombre: 'Tinta Blanca - Botella 1oz', Cantidad_necesaria: 3, Unidad: 'ml' },
      { itemNombre: 'Solución mezcladora - Botella', Cantidad_necesaria: 10, Unidad: 'ml' },
      { itemNombre: 'Manteca vegana (Tattoo Butter) - Tarro', Cantidad_necesaria: 12, Unidad: 'ml' },
    ],
  },
  {
    estilo: 'Cover-up',
    descripcion: 'Cobertura de pigmento previo con alta carga de negro y soporte de relleno.',
    items: [
      { itemNombre: 'Cartucho RL7 - #10 - Caja x 20', Cantidad_necesaria: 1, Unidad: 'Unidad' },
      { itemNombre: 'Cartucho RM9 - #12 - Caja x 20', Cantidad_necesaria: 2, Unidad: 'Unidad' },
      { itemNombre: 'Tinta Triple Black - Botella 1oz', Cantidad_necesaria: 10, Unidad: 'ml' },
      { itemNombre: 'Tinta Negra (Relleno) - Botella 1oz', Cantidad_necesaria: 8, Unidad: 'ml' },
      { itemNombre: 'Tinta Blanca - Botella 1oz', Cantidad_necesaria: 2, Unidad: 'ml' },
      { itemNombre: 'Papel hectográfico freehand', Cantidad_necesaria: 1, Unidad: 'Hoja' },
      { itemNombre: 'Marcador quirúrgico', Cantidad_necesaria: 1, Unidad: 'Unidad' },
      { itemNombre: 'Manteca vegana (Tattoo Butter) - Tarro', Cantidad_necesaria: 12, Unidad: 'ml' },
    ],
  },
];
