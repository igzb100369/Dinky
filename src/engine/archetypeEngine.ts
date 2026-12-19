export interface DiagnosticoCalculado {
  Arquetipo: string;
  Consistencia: string;
  Estilo_recomendado: string;
  Tamaño_recomendado: string;
  Sesiones_recomendadas: string;
  Presupuesto_estimado: string;
  Frase_autor: string;
}

export interface ResultadoConsistencia {
  puntaje: number | null;
  nivel: string;
}

export interface PerfilProcesoSocial {
  Etapa_proceso: string;
  Respuesta_social: string;
}

type Letra = 'A' | 'B' | 'C' | 'D';

const PUNTOS_PESO: Record<string, number> = {
  Explicó: 2,
  'No supo': 1,
  'Todas iguales': 0,
};

const PUNTOS_RITMO: Record<string, number> = {
  Natural: 2,
  'Un poco forzado': 1,
  'Muy forzado': 0,
};

const PUNTOS_VACIO: Record<string, number> = {
  Cubren: 2,
  'Falta algo': 1,
  'Falta algo importante': 0,
};

interface FilaArquetipo {
  Estilo_recomendado: string;
  Sesiones_recomendadas: string;
  Presupuesto_estimado: string;
  Frase_autor: string;
  Etapa_proceso: string;
  Respuesta_social: string;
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
    Etapa_proceso: 'Resolución',
    Respuesta_social:
      'Transmite claridad, criterio y firmeza; ordena el espacio sin estridencias.',
  },
  Alquimista: {
    Estilo_recomendado: 'Orgánico / Fluido',
    Sesiones_recomendadas: '1-2',
    Presupuesto_estimado: '$40-$70',
    Frase_autor: construirFrase(
      ['Lo que no traes', 'a la consciencia,', 'aparece en tu vida como destino.'].join(' '),
      'Jung',
    ),
    Etapa_proceso: 'Incubación',
    Respuesta_social:
      'Evoca profundidad, cambio interno y misterio sereno; invita a mirar más allá de la superficie.',
  },
  Centinela: {
    Estilo_recomendado: 'Alto contraste / Saturación',
    Sesiones_recomendadas: '2-3',
    Presupuesto_estimado: '$60-$100',
    Frase_autor: construirFrase(
      ['Entre el estímulo y la respuesta', 'hay un espacio.', 'En ese espacio está nuestro poder de elegir.'].join(' '),
      'Frankl',
    ),
    Etapa_proceso: 'Impulso / Acción',
    Respuesta_social:
      'Proyecta resguardo, determinación y frontera clara frente al exterior.',
  },
  Nómada: {
    Estilo_recomendado: 'Fluido / Espacios abiertos',
    Sesiones_recomendadas: '2-3',
    Presupuesto_estimado: '$50-$90',
    Frase_autor: construirFrase(
      ['El viaje no es un medio', 'para llegar a un destino;', 'el viaje es el destino.'].join(' '),
      'Bettelheim',
    ),
    Etapa_proceso: 'Transición',
    Respuesta_social:
      'Sugiere movimiento, apertura y tránsito vital; acompaña etapas de cambio.',
  },
  Ancla: {
    Estilo_recomendado: 'Símbolo / Línea fina',
    Sesiones_recomendadas: '1',
    Presupuesto_estimado: '$20-$50',
    Frase_autor: construirFrase(
      ['La seguridad no está', 'en la ausencia de cambio,', 'sino en la presencia de un punto fijo.'].join(' '),
      'Bowlby',
    ),
    Etapa_proceso: 'Anclaje / Mantenimiento',
    Respuesta_social:
      'Comunica arraigo, calma y estabilidad; funciona como punto de gravedad personal.',
  },
  Observador: {
    Estilo_recomendado: 'Catálogo / Flash',
    Sesiones_recomendadas: '1',
    Presupuesto_estimado: '$20-$40',
    Frase_autor: construirFrase(
      ['La vida solo puede ser', 'comprendida hacia atrás,', 'pero debe ser vivida hacia adelante.'].join(' '),
      'Kierkegaard',
    ),
    Etapa_proceso: 'Apertura / Reconocimiento',
    Respuesta_social:
      'Refleja lucidez, introspección y atención al detalle; genera una presencia contenida y consciente.',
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

export function nivelConsistenciaPorPuntaje(puntaje: number): string {
  if (puntaje >= 5) return 'Muy alta';
  if (puntaje >= 3) return 'Alta';
  if (puntaje === 2) return 'Media';
  return 'Baja';
}

export function calcularConsistenciaValidacion(input: {
  Consistencia_peso?: string;
  Consistencia_ritmo?: string;
  Consistencia_vacio?: string;
  Consistencia_puntaje?: number | null;
}): ResultadoConsistencia {
  const peso = (input.Consistencia_peso ?? '').trim();
  const ritmo = (input.Consistencia_ritmo ?? '').trim();
  const vacio = (input.Consistencia_vacio ?? '').trim();

  if (
    peso in PUNTOS_PESO &&
    ritmo in PUNTOS_RITMO &&
    vacio in PUNTOS_VACIO
  ) {
    const puntaje = PUNTOS_PESO[peso] + PUNTOS_RITMO[ritmo] + PUNTOS_VACIO[vacio];
    return {
      puntaje,
      nivel: nivelConsistenciaPorPuntaje(puntaje),
    };
  }

  if (
    typeof input.Consistencia_puntaje === 'number' &&
    Number.isInteger(input.Consistencia_puntaje) &&
    input.Consistencia_puntaje >= 0 &&
    input.Consistencia_puntaje <= 6
  ) {
    return {
      puntaje: input.Consistencia_puntaje,
      nivel: nivelConsistenciaPorPuntaje(input.Consistencia_puntaje),
    };
  }

  return {
    puntaje: null,
    nivel: '',
  };
}

function normalizarTexto(texto: string): string {
  return texto
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function detectarArquetipoEnFigura(
  nombreV: string,
  candidatos: string[],
): string | null {
  const texto = normalizarTexto(nombreV);
  if (!texto) return null;

  const reglas: { arquetipo: string; palabras: string[] }[] = [
    { arquetipo: 'Estructuralista', palabras: ['orden', 'estructura'] },
    { arquetipo: 'Ancla', palabras: ['centro', 'eje'] },
    { arquetipo: 'Alquimista', palabras: ['transformacion', 'cambio'] },
    { arquetipo: 'Nómada', palabras: ['viaje', 'camino'] },
  ];

  for (const regla of reglas) {
    if (!candidatos.includes(regla.arquetipo)) continue;
    if (regla.palabras.some((p) => texto.includes(p))) {
      return regla.arquetipo;
    }
  }
  return null;
}

function desempatarArquetipos(opts: {
  candidatos: [string, string];
  baseBloqueII: string;
  matizSiMuyAlta: string;
  nombreV: string;
  consistencia: string;
}): string {
  const porFigura = detectarArquetipoEnFigura(opts.nombreV, opts.candidatos);
  if (porFigura) {
    return porFigura;
  }
  if (opts.consistencia === 'Baja') {
    return opts.baseBloqueII;
  }
  if (opts.consistencia === 'Muy alta') {
    return opts.matizSiMuyAlta;
  }
  return opts.baseBloqueII;
}

function obtenerArquetipoPorCruce(opts: {
  l1: Letra;
  l2: Letra;
  l3: Letra;
  nombreV: string;
  consistencia: string;
}): string {
  const { l1, l2, l3, nombreV, consistencia } = opts;

  if (l2 === 'A') {
    // II.A (Umbral): base Nómada. Reforzada (I.C o III.C) > Secundaria (I.A o III.B → Observador o Estructuralista) > Base (Nómada)
    if (l1 === 'C' || l3 === 'C') {
      return 'Nómada';
    }
    if (l1 === 'A' || l3 === 'B') {
      return desempatarArquetipos({
        candidatos: ['Observador', 'Estructuralista'],
        baseBloqueII: 'Nómada',
        matizSiMuyAlta: 'Observador',
        nombreV,
        consistencia,
      });
    }
    return 'Nómada';
  }

  if (l2 === 'B') {
    // II.B (Escudo): base Centinela. Reforzada (III.A) > Secundaria (I.D o III.B → Ancla) > Base (Centinela)
    if (l3 === 'A') {
      return 'Centinela';
    }
    if (l1 === 'D' || l3 === 'B') {
      return 'Ancla';
    }
    return 'Centinela';
  }

  if (l2 === 'C') {
    // II.C (Espejo): base Observador. Reforzada (III.D) > Secundaria (I.B o I.C → Alquimista) > Base (Observador)
    if (l3 === 'D') {
      if (l1 === 'B' || l1 === 'C') {
        const porFigura = detectarArquetipoEnFigura(nombreV, ['Alquimista']);
        if (consistencia === 'Baja') {
          return 'Observador';
        }
        if (porFigura || consistencia === 'Muy alta') {
          return 'Alquimista';
        }
      }
      return 'Observador';
    }
    if (l1 === 'B' || l1 === 'C') {
      return 'Alquimista';
    }
    return 'Observador';
  }

  // II.D (Eje): base Ancla o Estructuralista. Reforzada (I.A o III.B → Estructuralista) > Secundaria (I.C o III.C → Alquimista o Nómada) > Base (Ancla o Estructuralista)
  if (l1 === 'A' || l3 === 'B') {
    return 'Estructuralista';
  }
  if (l1 === 'C' || l3 === 'C') {
    return desempatarArquetipos({
      candidatos: ['Alquimista', 'Nómada'],
      baseBloqueII: 'Ancla',
      matizSiMuyAlta: 'Alquimista',
      nombreV,
      consistencia,
    });
  }
  return desempatarArquetipos({
    candidatos: ['Ancla', 'Estructuralista'],
    baseBloqueII: 'Ancla',
    matizSiMuyAlta: 'Estructuralista',
    nombreV,
    consistencia,
  });
}

function calcularTamanoRecomendado(letraIII: Letra): string {
  if (letraIII === 'A') return '15-20 cm';
  if (letraIII === 'B') return '5-10 cm';
  if (letraIII === 'C') return '10-15 cm';
  return 'Variable';
}

export function obtenerPerfilArquetipo(
  arquetipo: string,
): PerfilProcesoSocial | null {
  const fila = TABLA_ARQUETIPOS[arquetipo];
  if (!fila) return null;
  return {
    Etapa_proceso: fila.Etapa_proceso,
    Respuesta_social: fila.Respuesta_social,
  };
}

export function calcularDiagnosticoSesion(input: {
  Bloque_I: string;
  Bloque_II: string;
  Bloque_III: string;
  Bloque_IV: string;
  Matiz_III?: string;
  Nombre_V?: string;
  Consistencia_peso?: string;
  Consistencia_ritmo?: string;
  Consistencia_vacio?: string;
  Consistencia_puntaje?: number | null;
}): DiagnosticoCalculado {
  const l1 = extraerLetra(input.Bloque_I);
  const l2 = extraerLetra(input.Bloque_II);
  const l3 = extraerLetra(input.Bloque_III);
  const l4 = extraerLetra(input.Bloque_IV);

  const consistenciaCalc = calcularConsistenciaValidacion({
    Consistencia_peso: input.Consistencia_peso,
    Consistencia_ritmo: input.Consistencia_ritmo,
    Consistencia_vacio: input.Consistencia_vacio,
    Consistencia_puntaje: input.Consistencia_puntaje,
  });

  if (!l1 || !l2 || !l3 || !l4) {
    return {
      Arquetipo: 'No definido',
      Consistencia: consistenciaCalc.nivel,
      Estilo_recomendado: '',
      Tamaño_recomendado: '',
      Sesiones_recomendadas: '',
      Presupuesto_estimado: '',
      Frase_autor: '',
    };
  }

  const arquetipo = obtenerArquetipoPorCruce({
    l1,
    l2,
    l3,
    nombreV: input.Nombre_V ?? '',
    consistencia: consistenciaCalc.nivel,
  });
  const fila = TABLA_ARQUETIPOS[arquetipo];

  if (!fila) {
    return {
      Arquetipo: 'No definido',
      Consistencia: consistenciaCalc.nivel,
      Estilo_recomendado: '',
      Tamaño_recomendado: '',
      Sesiones_recomendadas: '',
      Presupuesto_estimado: '',
      Frase_autor: '',
    };
  }

  return {
    Arquetipo: arquetipo,
    Consistencia: consistenciaCalc.nivel,
    Estilo_recomendado: fila.Estilo_recomendado,
    Tamaño_recomendado: calcularTamanoRecomendado(l3),
    Sesiones_recomendadas: fila.Sesiones_recomendadas,
    Presupuesto_estimado: fila.Presupuesto_estimado,
    Frase_autor: fila.Frase_autor,
  };
}

export function extraerCmMaxDeTamano(
  tamano: string,
  bloqueIII?: string,
): number {
  const texto = (tamano ?? '').trim();
  if (texto) {
    const matches = texto.match(/\d+(?:[.,]\d+)?/g);
    if (matches && matches.length > 0) {
      const nums = matches
        .map((n) => Number.parseFloat(n.replace(',', '.')))
        .filter((n) => Number.isFinite(n) && n > 0);
      if (nums.length > 0) {
        return Math.max(...nums);
      }
    }
  }
  const letraIII = extraerLetra(bloqueIII ?? '');
  if (letraIII === 'A') return 20;
  if (letraIII === 'B') return 10;
  if (letraIII === 'C') return 15;
  return 0;
}

export function calcularSesionesRecomendadasPorCmTotales(
  totalCm: number,
): string {
  if (!Number.isFinite(totalCm) || totalCm <= 0) return '';
  if (totalCm <= 20) return '1';
  if (totalCm <= 35) return '2';
  return '3+';
}

export interface PiezaCalculoInput {
  Bloque_I: string;
  Bloque_II: string;
  Bloque_III: string;
  Bloque_IV: string;
  Zona: string;
  Tamaño: string;
}

export interface PiezaCalculada extends PiezaCalculoInput {
  Arquetipo: string;
  Presupuesto_estimado: string;
  Sesiones_recomendadas: string;
}

export function calcularDiagnosticoPiezas(
  piezas: PiezaCalculoInput[],
  opts?: {
    Nombre_V?: string;
    Consistencia_peso?: string;
    Consistencia_ritmo?: string;
    Consistencia_vacio?: string;
    Consistencia_puntaje?: number | null;
  },
): {
  piezas: PiezaCalculada[];
  totalCm: number;
  sesionesRecomendadasTotales: string;
} {
  let totalCm = 0;
  const calculadas: PiezaCalculada[] = piezas.map((pieza) => {
    const diag = calcularDiagnosticoSesion({
      Bloque_I: pieza.Bloque_I,
      Bloque_II: pieza.Bloque_II,
      Bloque_III: pieza.Bloque_III,
      Bloque_IV: pieza.Bloque_IV,
      Nombre_V: opts?.Nombre_V,
      Consistencia_peso: opts?.Consistencia_peso,
      Consistencia_ritmo: opts?.Consistencia_ritmo,
      Consistencia_vacio: opts?.Consistencia_vacio,
      Consistencia_puntaje: opts?.Consistencia_puntaje,
    });
    const cmPieza = extraerCmMaxDeTamano(
      pieza.Tamaño || diag.Tamaño_recomendado,
      pieza.Bloque_III,
    );
    totalCm += cmPieza;
    const sesionesPieza =
      cmPieza > 0
        ? calcularSesionesRecomendadasPorCmTotales(cmPieza)
        : diag.Sesiones_recomendadas;

    return {
      Bloque_I: pieza.Bloque_I,
      Bloque_II: pieza.Bloque_II,
      Bloque_III: pieza.Bloque_III,
      Bloque_IV: pieza.Bloque_IV,
      Zona: pieza.Zona,
      Tamaño: pieza.Tamaño,
      Arquetipo: diag.Arquetipo,
      Presupuesto_estimado: diag.Presupuesto_estimado,
      Sesiones_recomendadas: sesionesPieza,
    };
  });

  return {
    piezas: calculadas,
    totalCm: Math.round(totalCm * 10) / 10,
    sesionesRecomendadasTotales:
      calcularSesionesRecomendadasPorCmTotales(totalCm),
  };
}

export function normalizarCorreo(correo: string): string {
  return correo.trim().toLowerCase();
}
