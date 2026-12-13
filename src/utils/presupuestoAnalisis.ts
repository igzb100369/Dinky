import type { DiagnosticoCalculado } from '../engine/archetypeEngine';

export type EstadoDesviacionPresupuesto =
  | 'Alineado'
  | 'Bajo'
  | 'Alto'
  | 'Atípico';

export interface ResultadoAnalisisPresupuesto {
  presupuestoCliente: string;
  presupuestoArquetipo: string;
  estado: EstadoDesviacionPresupuesto;
  mensajeAdaptado: string;
  avisoDesviacion: string | null;
  recomendacion: string;
}

export interface AnalisisPresupuestoGuardado {
  presupuestoCliente: string;
  presupuestoArquetipo: string | null;
  estado: EstadoDesviacionPresupuesto | null;
  recomendacion: string | null;
}

function parsearRangoNumerico(
  rango: string,
): { min: number; max: number | null; mid: number } | null {
  const limpio = rango.trim();
  if (!limpio) return null;
  const masMatch = limpio.match(/\$?\s*(\d+)\s*\+/);
  if (masMatch) {
    const min = Number(masMatch[1]);
    return { min, max: null, mid: min };
  }
  const rangoMatch = limpio.match(/\$?\s*(\d+)\s*-\s*\$?\s*(\d+)/);
  if (rangoMatch) {
    const min = Number(rangoMatch[1]);
    const max = Number(rangoMatch[2]);
    return { min, max, mid: (min + max) / 2 };
  }
  return null;
}

export function analizarPresupuestoCliente(
  rangoCliente: string,
  diag: Pick<
    DiagnosticoCalculado,
    'Presupuesto_estimado' | 'Tamaño_recomendado' | 'Estilo_recomendado'
  >,
): ResultadoAnalisisPresupuesto | null {
  const cliente = parsearRangoNumerico(rangoCliente);
  const arquetipo = parsearRangoNumerico(diag.Presupuesto_estimado);
  if (!cliente || !arquetipo || arquetipo.max === null || arquetipo.mid <= 0) {
    return null;
  }

  const tamanoTexto =
    !diag.Tamaño_recomendado || diag.Tamaño_recomendado === 'Variable'
      ? 'tamaño adaptable'
      : diag.Tamaño_recomendado;
  const estiloTexto = diag.Estilo_recomendado || 'personalizado en estudio';

  const estaAlineado =
    cliente.max !== null &&
    cliente.mid >= arquetipo.min &&
    cliente.mid <= arquetipo.max;

  const diferenciaRelativa =
    Math.abs(cliente.mid - arquetipo.mid) / arquetipo.mid;

  let estado: EstadoDesviacionPresupuesto;
  if (estaAlineado) {
    estado = 'Alineado';
  } else if (diferenciaRelativa > 0.5) {
    estado = 'Atípico';
  } else if (cliente.mid < arquetipo.min) {
    estado = 'Bajo';
  } else {
    estado = 'Alto';
  }

  let mensajeAdaptado: string;
  if (estaAlineado) {
    mensajeAdaptado = `Tu arquetipo y tu presupuesto están alineados. Podemos hacer una pieza de ${tamanoTexto} en estilo ${estiloTexto}.`;
  } else if (cliente.mid < arquetipo.min) {
    mensajeAdaptado =
      'Tu arquetipo sugiere una pieza más grande, pero con tu presupuesto podemos hacer una versión más pequeña en el mismo estilo.';
  } else {
    mensajeAdaptado =
      'Tu presupuesto permite una pieza más grande y detallada. Podemos explorar más opciones.';
  }

  let avisoDesviacion: string | null = null;
  if (estado === 'Bajo') {
    avisoDesviacion =
      'Tu presupuesto está por debajo de lo que sugiere tu arquetipo. Podemos explorar una versión más pequeña o un diseño del catálogo.';
  } else if (estado === 'Alto') {
    avisoDesviacion =
      'Tu presupuesto permite una pieza más grande o más sesiones. Podemos explorar más opciones.';
  } else if (estado === 'Atípico') {
    avisoDesviacion =
      'Detectamos una desviación atípica. Tu caso es especial: lo evaluaremos como lienzo para un rediseño personalizado.';
  }

  return {
    presupuestoCliente: rangoCliente.trim(),
    presupuestoArquetipo: diag.Presupuesto_estimado.trim(),
    estado,
    mensajeAdaptado,
    avisoDesviacion,
    recomendacion: avisoDesviacion ?? mensajeAdaptado,
  };
}

export function formatearLineaAnalisisPresupuesto(
  analisis: ResultadoAnalisisPresupuesto,
): string {
  return `Presupuesto del cliente: ${analisis.presupuestoCliente} | Presupuesto del arquetipo: ${analisis.presupuestoArquetipo} | Estado: ${analisis.estado} | Recomendación: ${analisis.recomendacion}`;
}

export function extraerAnalisisPresupuestoGuardado(
  notasSesion: string,
  notasCliente?: string,
  presupuestoArquetipoSesion?: string,
): AnalisisPresupuestoGuardado | null {
  const fuentes = [notasSesion, notasCliente ?? ''];
  for (const fuente of fuentes) {
    const lineaMatch = fuente.match(/Presupuesto del cliente:\s*([^\r\n]+)/i);
    if (!lineaMatch?.[1]?.trim()) continue;
    const linea = lineaMatch[1].trim();
    const partes = linea.split('|').map((p) => p.trim());
    const presupuestoCliente = partes[0];
    if (!presupuestoCliente) continue;

    let presupuestoArquetipo: string | null = null;
    let estado: EstadoDesviacionPresupuesto | null = null;
    let recomendacion: string | null = null;

    for (const parte of partes.slice(1)) {
      const mArq = parte.match(/^Presupuesto del arquetipo:\s*(.+)$/i);
      if (mArq) {
        presupuestoArquetipo = mArq[1].trim();
        continue;
      }
      const mEstado = parte.match(
        /^Estado:\s*(Alineado|Bajo|Alto|Atípico)$/i,
      );
      if (mEstado) {
        const raw = mEstado[1].toLowerCase();
        if (raw === 'alineado') estado = 'Alineado';
        else if (raw === 'bajo') estado = 'Bajo';
        else if (raw === 'alto') estado = 'Alto';
        else if (raw === 'atípico') estado = 'Atípico';
        continue;
      }
      const mRec = parte.match(/^Recomendación:\s*(.+)$/i);
      if (mRec) {
        recomendacion = mRec[1].trim();
      }
    }

    return {
      presupuestoCliente,
      presupuestoArquetipo:
        presupuestoArquetipo ||
        (presupuestoArquetipoSesion?.trim() || null),
      estado,
      recomendacion,
    };
  }
  return null;
}
