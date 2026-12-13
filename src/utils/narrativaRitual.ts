export const CARTA_0_NARRATIVA = {
  etiqueta: 'Carta 0 · El Tratado del Trazo',
  texto:
    'Trazo, s. m. Impresión indeleble que la voluntad fija sobre la materia. Advertencia para los valientes: Lo que se escribe aquí ya no se desanda.',
  boton: 'Comenzar el ritual',
} as const;

export const PORTADA_NARRATIVA = {
  titulo: 'Tu tatuaje empieza antes de la tinta.',
  subtitulo:
    'Si aún no tienes clara tu pieza, cuatro cartas te devuelven tu arquetipo. No es un test. Es un espejo.',
  boton: 'Descubre tu arquetipo',
  bajoBoton: 'Cuatro cartas. Un silencio. El tiempo que necesites.',
  enlaceSecundario:
    'Si ya tienes tu idea clara, puedes ir directo a agendar. El umbral estará aquí cuando lo necesites.',
} as const;

export const BLOQUE_INTRODUCCIONES: Record<number, string> = {
  1: '¿Desde dónde miras el mundo?',
  2: '¿Cómo te relacionas con lo que te rodea?',
  3: '¿Cómo construyes lo que construyes?',
  4: '¿Qué te mueve y qué te sostiene?',
};

export const CARTAS_PERSONALIDAD: Record<string, string> = {
  'I.A Línea Recta':
    'El que necesita claridad para avanzar. No tolera el ruido; busca la línea que ordena el caos.',
  'I.B Mancha':
    'El que se deja llevar. No necesita forma para sentirse completo; la forma llega después.',
  'I.C Núcleo Orgánico':
    'El que crece desde dentro. No sigue reglas externas; sigue su propio pulso.',
  'I.D Vacío':
    'El que encuentra poder en lo que no está. No necesita llenar el espacio para sentirlo lleno.',
  'II.A Umbral':
    'El que vive en el cruce. No está en un lado ni en el otro; está en el paso.',
  'II.B Escudo':
    'El que protege lo que importa. No se cierra por miedo; se cierra por cuidado.',
  'II.C Espejo':
    'El que se mira para entenderse. No le teme a lo que ve, aunque no siempre le guste.',
  'II.D Eje':
    'El que sostiene sin moverse. No necesita girar; es el punto alrededor del cual todo gira.',
  'III.A La Escala - Grande':
    'El que mide el impacto. Sabe que el tamaño no es solo físico; es presencia.',
  'III.B La Escala - Pequeño':
    'El que encuentra precisión en lo contenido. No necesita grandeza para ser intenso.',
  'III.C El Camino':
    'El que construye paso a paso. No le importa llegar tarde si llega bien.',
  'III.D Fragmentado':
    'El que encuentra belleza en las grietas. No busca la perfección; busca la verdad.',
  'IV.A El Peso':
    'El que carga con lo que elige. No toma decisiones a la ligera.',
  'IV.B El Ritmo':
    'El que encuentra armonía en el movimiento. No necesita quietud para estar en paz.',
  'IV.C La Ausencia':
    'El que vive con lo que falta. No lo llena; lo reconoce como parte de sí.',
  'IV.D El Espacio':
    'El que deja espacio para lo que viene. No necesita controlarlo todo.',
};

export function obtenerPersonalidadCarta(opcion: string): string {
  const limpio = (opcion ?? '').trim();
  if (!limpio) return '';
  if (limpio in CARTAS_PERSONALIDAD) {
    return CARTAS_PERSONALIDAD[limpio];
  }
  const codigo = limpio.split(/\s+/)[0];
  if (codigo) {
    const entrada = Object.entries(CARTAS_PERSONALIDAD).find(([clave]) =>
      clave.startsWith(`${codigo} `),
    );
    if (entrada) return entrada[1];
  }
  return '';
}

export const FRASES_SECUNDARIAS_ARQUETIPO: Record<string, string> = {
  Estructuralista:
    '"La casa nos permite soñar en paz. La estructura nos permite ser." — Bachelard (adaptada).',
  Alquimista:
    '"Lo que no se reconoce, se transforma. Lo que se transforma, se reconoce." — Jung (adaptada).',
  Centinela:
    '"Más allá de los límites está la oscuridad. El guardián no la niega: la sostiene." — Campbell (adaptada).',
  Nómada:
    '"El viaje no es un medio para llegar a un destino. El viaje es el paso más allá del velo." — Campbell (adaptada).',
  Ancla:
    '"El centro no se mueve para que todo lo demás pueda hacerlo." — Eliade (adaptada).',
  Observador:
    '"La vida se comprende hacia atrás, pero se vive hacia adelante. El observador habita ese instante." — Bachelard (adaptada).',
};

export function obtenerFraseSecundariaArquetipo(arquetipo: string): string {
  const limpio = (arquetipo ?? '').trim();
  return FRASES_SECUNDARIAS_ARQUETIPO[limpio] ?? '';
}

export interface SugerenciaConector {
  id: string;
  label: string;
  conector: string;
  prefijoGuardado: string;
}

export const SUGERENCIAS_VERBALIZACION_1: readonly SugerenciaConector[] = [
  {
    id: 'animal',
    label: 'Un animal',
    conector: 'Un animal que...',
    prefijoGuardado: 'Un animal que',
  },
  {
    id: 'objeto',
    label: 'Un objeto cotidiano',
    conector: 'Un objeto que...',
    prefijoGuardado: 'Un objeto que',
  },
  {
    id: 'simbolo',
    label: 'Un símbolo',
    conector: 'Un símbolo de...',
    prefijoGuardado: 'Un símbolo de',
  },
  {
    id: 'paisaje',
    label: 'Un paisaje',
    conector: 'Un paisaje en un día...',
    prefijoGuardado: 'Un paisaje en un día',
  },
  {
    id: 'sensacion',
    label: 'Una sensación',
    conector: 'Una sensación que...',
    prefijoGuardado: 'Una sensación que',
  },
] as const;

export const IDEAS_SEGURAS_VERBALIZACION: readonly string[] = [
  'Un faro en la niebla',
  'Una raíz que se bifurca',
  'Un reloj sin agujas',
  'Una puerta entreabierta',
  'Un río que cambia de cauce',
  'Una semilla en reposo',
  'Un espejo roto que refleja',
  'Un pájaro que no canta',
  'Una montaña que respira',
  'Un hilo que se anuda',
  'Una llave sin cerradura',
  'Un árbol sin hojas',
  'Una ola que no rompe',
  'Un camino que se bifurca',
  'Una vela que se apaga',
  'Un ojo que mira hacia adentro',
  'Una mano abierta',
  'Un círculo que no cierra',
  'Una escalera sin fin',
  'Un pozo sin fondo',
  'Una estrella que no brilla',
  'Un fuego que no quema',
  'Una sombra que camina',
  'Un silencio que habla',
  'Una herida que cicatriza',
  'Un puente suspendido en la bruma',
  'Una brújula sin norte',
  'Un nido vacío en una rama alta',
  'Una grieta por donde entra luz',
  'Una piedra pulida por el agua',
] as const;

export function elegirIdeaAleatoriaSegura(actual?: string | null): string {
  const candidatas = actual
    ? IDEAS_SEGURAS_VERBALIZACION.filter((idea) => idea !== actual)
    : IDEAS_SEGURAS_VERBALIZACION;
  const pool = candidatas.length > 0 ? candidatas : IDEAS_SEGURAS_VERBALIZACION;
  const indice = Math.floor(Math.random() * pool.length);
  return pool[indice] ?? IDEAS_SEGURAS_VERBALIZACION[0];
}

