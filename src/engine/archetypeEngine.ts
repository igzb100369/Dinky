export interface DiagnosticoCalculado {
  Arquetipo: string;
  Consistencia: string;
  Estilo_recomendado: string;
  Tamaño_recomendado: string;
  Sesiones_recomendadas: string;
  Presupuesto_estimado: string;
  Frase_autor: string;
}

type Letra = 'A' | 'B' | 'C' | 'D';

const PUNTUACION: Record<Letra, number> = {
  A: 1,
  B: 2,
  C: 3,
  D: 4,
};

const CONSISTENCIA_POR_BLOQUE_IV: Record<Letra, string> = {
  A: 'Muy alta',
  B: 'Muy alta',
  C: 'Baja',
  D: 'Media',
};

interface FilaArquetipo {
  Estilo_recomendado: string;
  Sesiones_recomendadas: string;
  Presupuesto_estimado: string;
  Frase_autor: string;
}

const construirFrase = (cuerpo: string, autor: string): string => `"${cuerpo}" — ${autor}`;

const TABLA_ARQUETIPOS: Record<string, FilaArquetipo> = {
  Estructuralista: {
    Estilo_recomendado: 'Línea fina / Geométrico',
    Sesiones_recomendadas: '1-2',
    Presupuesto_estimado: '$40-$80',
    Frase_autor: construirFrase(
      ['Donde abunda el caos,', 'la mente busca instintivamente', 'la geometría como un refugio.'].join(' '),
      'Arnheim',
    ),
  },
  Alquimista: {
    Estilo_recomendado: 'Orgánico / Fluido',
    Sesiones_recomendadas: '1-2',
    Presupuesto_estimado: '$40-$70',
    Frase_autor: construirFrase(
      ['Lo que no traes', 'a la consciencia,', 'aparece en tu vida como destino.'].join(' '),
      'Jung',
    ),
  },
  Centinela: {
    Estilo_recomendado: 'Alto contraste / Saturación',
    Sesiones_recomendadas: '2-3',
    Presupuesto_estimado: '$60-$100',
    Frase_autor: construirFrase(
      ['Entre el estímulo y la respuesta', 'hay un espacio.', 'En ese espacio está nuestro poder de elegir.'].join(' '),
      'Frankl',
    ),
  },
  Nómada: {
    Estilo_recomendado: 'Fluido / Espacios abiertos',
    Sesiones_recomendadas: '2-3',
    Presupuesto_estimado: '$50-$90',
    Frase_autor: construirFrase(
      ['El viaje no es un medio', 'para llegar a un destino;', 'el viaje es el destino.'].join(' '),
      'Bettelheim',
    ),
  },
  Ancla: {
    Estilo_recomendado: 'Símbolo / Línea fina',
    Sesiones_recomendadas: '1',
    Presupuesto_estimado: '$20-$50',
    Frase_autor: construirFrase(
      ['La seguridad no está', 'en la ausencia de cambio,', 'sino en la presencia de un punto fijo.'].join(' '),
      'Bowlby',
    ),
  },
  Observador: {
    Estilo_recomendado: 'Catálogo / Flash',
    Sesiones_recomendadas: '1',
    Presupuesto_estimado: '$20-$40',
    Frase_autor: construirFrase(
      ['La vida solo puede ser', 'comprendida hacia atrás,', 'pero debe ser vivida hacia adelante.'].join(' '),
      'Kierkegaard',
    ),
  },
};

export function extraerLetra(valor: string): Letra | null {
  const limpio = valor.trim();
  if (!limpio) return null;
  const match = limpio.match(/^(?:I|II|III|IV)\.([ABCD])\b/i);
  if (match) {
    return match[1].toUpperCase() as Letra;
  }
  const soloLetra = limpio.match(/^([ABCD])$/i);
  if (soloLetra) {
    return soloLetra[1].toUpperCase() as Letra;
  }
  return null;
}

function obtenerArquetipoPorSuma(suma: number): string {
  if (suma >= 4 && suma <= 5) return 'Estructuralista';
  if (suma >= 6 && suma <= 8) return 'Alquimista';
  if (suma >= 9 && suma <= 11) return 'Centinela';
  if (suma >= 12 && suma <= 13) return 'Nómada';
  if (suma >= 14 && suma <= 15) return 'Ancla';
  if (suma === 16) return 'Observador';
  return 'No definido';
}

function calcularTamanoRecomendado(
  letraIII: Letra,
  matizIII?: string,
): string {
  const matiz = (matizIII ?? '').trim().toLowerCase();

  if (letraIII === 'A') {
    if (matiz === 'grande') return '15-20 cm';
    if (matiz === 'pequeño' || matiz === 'pequeno') return '5-10 cm';
    return '10-15 cm';
  }
  if (letraIII === 'B') return '10-15 cm';
  if (letraIII === 'C') return 'Variable';
  if (matiz === 'efímero' || matiz === 'efimero') return '5-10 cm';
  return '10-15 cm';
}

export function calcularDiagnosticoSesion(input: {
  Bloque_I: string;
  Bloque_II: string;
  Bloque_III: string;
  Bloque_IV: string;
  Matiz_III?: string;
}): DiagnosticoCalculado {
  const l1 = extraerLetra(input.Bloque_I);
  const l2 = extraerLetra(input.Bloque_II);
  const l3 = extraerLetra(input.Bloque_III);
  const l4 = extraerLetra(input.Bloque_IV);

  if (!l1 || !l2 || !l3 || !l4) {
    return {
      Arquetipo: 'No definido',
      Consistencia: '',
      Estilo_recomendado: '',
      Tamaño_recomendado: '',
      Sesiones_recomendadas: '',
      Presupuesto_estimado: '',
      Frase_autor: '',
    };
  }

  const suma = PUNTUACION[l1] + PUNTUACION[l2] + PUNTUACION[l3] + PUNTUACION[l4];
  const arquetipo = obtenerArquetipoPorSuma(suma);
  const fila = TABLA_ARQUETIPOS[arquetipo];

  if (!fila) {
    return {
      Arquetipo: 'No definido',
      Consistencia: '',
      Estilo_recomendado: '',
      Tamaño_recomendado: '',
      Sesiones_recomendadas: '',
      Presupuesto_estimado: '',
      Frase_autor: '',
    };
  }

  return {
    Arquetipo: arquetipo,
    Consistencia: CONSISTENCIA_POR_BLOQUE_IV[l4],
    Estilo_recomendado: fila.Estilo_recomendado,
    Tamaño_recomendado: calcularTamanoRecomendado(l3, input.Matiz_III),
    Sesiones_recomendadas: fila.Sesiones_recomendadas,
    Presupuesto_estimado: fila.Presupuesto_estimado,
    Frase_autor: fila.Frase_autor,
  };
}

export function normalizarCorreo(correo: string): string {
  return correo.trim().toLowerCase();
}
