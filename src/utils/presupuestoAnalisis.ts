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

export function parsearLineaAnalisisPresupuesto(
  texto: string,
  presupuestoClienteFallback?: string,
  presupuestoArquetipoFallback?: string,
): AnalisisPresupuestoGuardado | null {
  const bruto = (texto ?? '').trim();
  const clienteFallback = (presupuestoClienteFallback ?? '').trim();
  const arqFallback = (presupuestoArquetipoFallback ?? '').trim() || null;

  if (!bruto) {
    if (!clienteFallback) return null;
    return {
      presupuestoCliente: clienteFallback,
      presupuestoArquetipo: arqFallback,
      estado: null,
      recomendacion: null,
    };
  }

  const lineaMatch = bruto.match(/Presupuesto del cliente:\s*([^\r\n]+)/i);
  const contenido = lineaMatch?.[1]?.trim() || bruto;
  const partes = contenido.split('|').map((p) => p.trim()).filter(Boolean);
  const presupuestoCliente =
    (partes[0] && !/^Presupuesto del arquetipo:/i.test(partes[0])
      ? partes[0]
      : clienteFallback) || clienteFallback;

  if (!presupuestoCliente) return null;

  let presupuestoArquetipo: string | null = null;
  let estado: EstadoDesviacionPresupuesto | null = null;
  let recomendacion: string | null = null;

  for (const parte of partes) {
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
    presupuestoArquetipo: presupuestoArquetipo || arqFallback,
    estado,
    recomendacion,
  };
}

export function obtenerAnalisisPresupuestoDeSesion(opts: {
  analisisPresupuesto?: string;
  presupuestoCliente?: string;
  presupuestoArquetipo?: string;
  notasCliente?: string;
}): AnalisisPresupuestoGuardado | null {
  const directo = parsearLineaAnalisisPresupuesto(
    opts.analisisPresupuesto ?? '',
    opts.presupuestoCliente,
    opts.presupuestoArquetipo,
  );
  if (directo) return directo;

  // Respaldo solo con Notas del cliente si la sesión heredada aún no tiene Presupuesto_cliente
  if (opts.notasCliente) {
    return extraerAnalisisPresupuestoGuardado('', opts.notasCliente, opts.presupuestoArquetipo);
  }
  return null;
}

export function extraerYLimpiarPresupuestoDeNotas(
  notasSesion: string,
): {
  notasLimpias: string;
  presupuestoCliente: string;
  analisisPresupuesto: string;
  encontrado: boolean;
} {
  const texto = notasSesion || '';
  if (!texto) {
    return {
      notasLimpias: '',
      presupuestoCliente: '',
      analisisPresupuesto: '',
      encontrado: false,
    };
  }

  const lineas = texto.split(/\r?\n/);
  const restantes: string[] = [];
  let presupuestoCliente = '';
  let analisisPresupuesto = '';
  let encontrado = false;

  for (const linea of lineas) {
    const match = linea.match(/^\s*Presupuesto del cliente:\s*(.+)$/i);
    if (match) {
      encontrado = true;
      const limpiaLinea = linea.trim();
      if (!analisisPresupuesto) {
        analisisPresupuesto = limpiaLinea;
      }
      if (!presupuestoCliente) {
        const primerBloque = match[1].split('|')[0]?.trim() ?? '';
        presupuestoCliente = primerBloque;
      }
      continue;
    }
    restantes.push(linea);
  }

  return {
    notasLimpias: restantes.join('\n').replace(/^\n+|\n+$/g, ''),
    presupuestoCliente,
    analisisPresupuesto,
    encontrado,
  };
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
    const parsed = parsearLineaAnalisisPresupuesto(
      `Presupuesto del cliente: ${lineaMatch[1].trim()}`,
      undefined,
      presupuestoArquetipoSesion,
    );
    if (parsed) return parsed;
  }
  return null;
}
