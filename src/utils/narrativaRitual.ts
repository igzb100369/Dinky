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
  'III.A La Expansión':
    'El que mide el impacto. Sabe que el tamaño no es solo físico; es presencia.',
  'III.B La Contracción':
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

export const PREGUNTA_BASE_VERBALIZACION_GUIA =
  'Piensa en algo que puedas dibujar o describir en una frase. Puede ser un animal (un colibrí, un lobo), un objeto (una brújula, una llave), una planta (un roble, una raíz) o un símbolo (un círculo, una espiral).' as const;

export const SUGERENCIAS_VERBALIZACION_1: readonly SugerenciaConector[] = [
  {
    id: 'animal',
    label: 'Un animal',
    conector: 'Un animal que...',
    prefijoGuardado: 'Un animal que',
  },
  {
    id: 'objeto',
    label: 'Un objeto',
    conector: 'Un objeto que...',
    prefijoGuardado: 'Un objeto que',
  },
  {
    id: 'planta',
    label: 'Una planta',
    conector: 'Una planta que...',
    prefijoGuardado: 'Una planta que',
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

export interface GuiaTatuajeArquetipo {
  cualidadesSi: readonly string[];
  cualidadesNo: readonly string[];
  porQue: string;
}

export const GUIA_TATUAJE_ARQUETIPO: Record<string, GuiaTatuajeArquetipo> = {
  Estructuralista: {
    cualidadesSi: [
      'Orden',
      'Claridad',
      'Geometría que respira',
      'Precisión en el detalle',
      'Sensación de que nada sobra y nada falta',
    ],
    cualidadesNo: [
      'Caos decorativo',
      'Ambigüedad que no se resuelve',
      'Densidad sin jerarquía',
      'Líneas tímidas que no se afirman',
    ],
    porQue:
      'Necesitas orden para crear. No eres rígido; eres claro. Decides cuando tienes un marco, y te sientes perdido cuando no lo hay. Buscas la simetría no por estética, sino porque te da paz.',
  },
  Alquimista: {
    cualidadesSi: [
      'Transformación',
      'Capas',
      'Color que no es plano',
      'Movimiento que fluye',
      'Sensación de que la pieza está viva',
    ],
    cualidadesNo: [
      'Rigidez plana',
      'Densidad sin capas',
      'Color plano sin transición',
      'Sensación de que la pieza está terminada',
    ],
    porQue:
      'Vives en el proceso, no en el resultado. Te atraen las transformaciones, lo que no se ve, lo que se intuye. No necesitas tener todo claro para empezar; confías en que el camino te mostrará la forma.',
  },
  Centinela: {
    cualidadesSi: [
      'Peso',
      'Contraste que afirma',
      'Firmeza que no grita',
      'Frontera clara',
      'Sensación de que la pieza te protege',
    ],
    cualidadesNo: [
      'Líneas tímidas',
      'Difusión sin intención',
      'Pieza que se disculpa',
      'Falta de contraste',
      'Pieza que se pierde en la piel',
    ],
    porQue:
      'Proteges. No eres el que ataca; eres el que sostiene la frontera. Tienes un fuerte sentido de lo que está bien y lo que no, y no lo negocias. Tu tatuaje debería tener la misma firmeza.',
  },
  Nómada: {
    cualidadesSi: [
      'Dirección',
      'Movimiento que invita a viajar',
      'Apertura',
      'Narrativa',
      'Sensación de que la pieza está en camino',
    ],
    cualidadesNo: [
      'Estática',
      'Cerrazón',
      'Falta de dirección',
      'Pieza que se entiende de un solo golpe',
      'Sensación de que la pieza ya terminó',
    ],
    porQue:
      'Te mueves. No necesitas un destino fijo; necesitas dirección. Te atraen las piezas que cuentan un viaje, que tienen movimiento, que se pueden leer como un recorrido. No le temes al cambio; lo buscas.',
  },
  Ancla: {
    cualidadesSi: [
      'Permanencia',
      'Símbolo que concentra',
      'Simplicidad contundente',
      'Memoria',
      'Sensación de que la pieza te ancla',
    ],
    cualidadesNo: [
      'Lo efímero',
      'Lo que cambia',
      'Falta de símbolo',
      'Lo que se dispersa',
      'Sensación de que la pieza no te sostiene',
    ],
    porQue:
      'Permaneces. No necesitas expandirte; necesitas sostener. Eres el punto fijo alrededor del cual los demás giran. Te atraen las piezas con símbolo, con significado, con peso emocional.',
  },
  Observador: {
    cualidadesSi: [
      'Detalle que se descubre con el tiempo',
      'Colección',
      'Lucidez',
      'Sensación de que la pieza te muestra algo nuevo cada vez',
    ],
    cualidadesNo: [
      'Lo obvio',
      'Falta de detalle',
      'Pieza aislada',
      'Exceso sin propósito',
      'Sensación de que la pieza ya lo dijo todo',
    ],
    porQue:
      'Miras. No intervienes; registras. Te atraen las piezas que se descubren con el tiempo, que tienen detalle, que no se agotan en la primera mirada. Eres el que comprende hacia atrás pero vive hacia adelante.',
  },
};

const GUIA_TATUAJE_FALLBACK: GuiaTatuajeArquetipo = {
  cualidadesSi: [
    'Intención clara',
    'Presencia que acompaña tu momento',
    'Equilibrio entre forma y aire',
    'Sensación de verdad personal',
  ],
  cualidadesNo: [
    'Ruido visual sin sentido',
    'Saturación innecesaria',
    'Copia genérica sin intención',
  ],
  porQue:
    'Tu elección combina contraste, ritmo y búsqueda personal. Tu tatuaje debería dialogar contigo y respetar el tiempo de tu propio proceso.',
};

export function obtenerGuiaTatuajeArquetipo(
  arquetipo: string,
): GuiaTatuajeArquetipo {
  const limpio = (arquetipo ?? '').trim();
  return GUIA_TATUAJE_ARQUETIPO[limpio] ?? GUIA_TATUAJE_FALLBACK;
}

export interface RecomendacionNarrativa {
  parrafo1: string;
  parrafo2: string;
  parrafo3: string;
  parrafo4: string;
}

export interface RecomendacionNarrativaBreve {
  parrafo1: string;
  parrafo2: string;
  parrafo4: string;
}

export interface RecomendacionTatuajeArquetipo {
  tradicion: string;
  estilo: string;
  tamano: string;
  zona: string;
  etapaEmocional: string;
  enfoqueConsulta: string;
  recomendacionDiseno: string;
  siguientePaso: string;
  narrativa: RecomendacionNarrativa;
  narrativaBreveCedula: RecomendacionNarrativaBreve;
}

interface FilaRecomendacionArquetipo {
  tradicion: string;
  tradicionNombre: string;
  cualidadPrincipal: string;
  razonTradicion: string;
  razonConexion: string;
  estiloPorDefecto: string;
  tamanoPorDefecto: string;
  zona: string;
  etapaEmocional: string;
  enfoqueConsulta: string;
  disenoConFigura: (figura: string) => string;
  disenoSinFigura: string;
}

export const AVISO_REFERENCIA_CULTURAL =
  'Estas tradiciones se citan como referencia cultural, no como apropiación. Cada tradición tiene su propio contexto y significado.';

const RECOMENDACIONES_ARQUETIPO_MAPA: Record<string, FilaRecomendacionArquetipo> = {
  Estructuralista: {
    tradicion:
      'Referencia cultural: Tā moko maorí (estructura, jerarquía, identidad).',
    tradicionNombre: 'el Tā moko maorí',
    cualidadPrincipal:
      'buscas claridad, orden visual y formas que tengan sentido por sí mismas',
    razonTradicion:
      'ordena la identidad en ejes limpios, jerarquía y proporción sobre el cuerpo',
    razonConexion:
      'permite traducir esa idea en una estructura clara y espacios equilibrados que dialogan con tu anatomía',
    estiloPorDefecto: 'Línea fina / Geométrico',
    tamanoPorDefecto: '10-15 cm',
    zona: 'antebrazo interior, clavícula o columna vertebral',
    etapaEmocional: 'Resolución',
    enfoqueConsulta:
      'Explorar qué marco o estructura ordena la pieza y validar la jerarquía visual y simetría sobre el eje corporal.',
    disenoConFigura: (figura) =>
      `Construir "${figura}" desde la lógica del Tā moko maorí: ejes limpios, jerarquía clara y espacios que respiren para ordenar la identidad de la pieza.`,
    disenoSinFigura:
      'Plantear una composición de ejes limpios, simetría consciente y jerarquía visual inspirada en el Tā moko maorí.',
  },
  Alquimista: {
    tradicion:
      'Referencia cultural: Neotradicional / Acuarela (transformación, color, proceso).',
    tradicionNombre: 'el Neotradicional y la Acuarela',
    cualidadPrincipal:
      'atraviesas procesos de cambio y te mueves por la transformación más que por las formas rígidas',
    razonTradicion:
      'trabajan por capas, transiciones vivas y fluidez orgánica que acompañan un proceso en evolución',
    razonConexion:
      'se adapta muy bien a una lectura sensible y en movimiento, sin encerrar la pieza en un trazo estático',
    estiloPorDefecto: 'Orgánico / Fluido',
    tamanoPorDefecto: '10-15 cm',
    zona: 'costillas, antebrazo externo, omóplato o muslo',
    etapaEmocional: 'Incubación',
    enfoqueConsulta:
      'Indagar en qué momento de transformación se encuentra el cliente y definir capas, transiciones de color y fluidez orgánica.',
    disenoConFigura: (figura) =>
      `Trabajar "${figura}" con la sensibilidad del Neotradicional / Acuarela: capas vivas, transiciones sutiles y movimiento fluido que reflejen un proceso abierto.`,
    disenoSinFigura:
      'Diseñar una pieza por capas, con transiciones orgánicas y movimiento vivo inspirada en el Neotradicional / Acuarela.',
  },
  Centinela: {
    tradicion:
      'Referencia cultural: Blackwork / Tribal (frontera, protección, contraste).',
    tradicionNombre: 'el Blackwork y el Tribal',
    cualidadPrincipal:
      'necesitas presencia firme, límites claros y una pieza que sostenga tu postura',
    razonTradicion:
      'construyen frontera, protección y contraste rotundo mediante el peso del negro',
    razonConexion:
      'le da fuerza y resguardo visual, haciendo que la pieza se sienta sólida y decidida en la piel',
    estiloPorDefecto: 'Alto contraste / Saturación',
    tamanoPorDefecto: '15-20 cm',
    zona: 'hombro, pecho, espalda alta o pantorrilla',
    etapaEmocional: 'Impulso / Acción',
    enfoqueConsulta:
      'Definir el límite visual, el peso del negro y qué frontera o resguardo personal busca afirmar el cliente en la piel.',
    disenoConFigura: (figura) =>
      `Darle presencia firme a "${figura}" desde la raíz del Blackwork / Tribal: contraste rotundo, silueta definida y trazo con peso protector.`,
    disenoSinFigura:
      'Construir una pieza de alto contraste, frontera clara y presencia firme inspirada en el Blackwork / Tribal.',
  },
  Nómada: {
    tradicion:
      'Referencia cultural: Irezumi japonés (narrativa, dirección, recorrido).',
    tradicionNombre: 'el Irezumi japonés',
    cualidadPrincipal:
      'te atrae el movimiento, la apertura y las piezas que cuentan un recorrido',
    razonTradicion:
      'piensa el tatuaje como una narrativa continua que respira y sigue la dirección del cuerpo',
    razonConexion:
      'permite desplegarla con fluidez y aire alrededor, como parte de un trayecto y no como un punto aislado',
    estiloPorDefecto: 'Fluido / Espacios abiertos',
    tamanoPorDefecto: '15-20 cm',
    zona: 'costado, pierna, espalda o recorrido de brazo a hombro',
    etapaEmocional: 'Transición',
    enfoqueConsulta:
      'Mapear la dirección anatómica y el flujo narrativo para que la pieza acompañe el movimiento y sugiera un recorrido.',
    disenoConFigura: (figura) =>
      `Desarrollar "${figura}" como un recorrido inspirado en el Irezumi japonés: dirección fluida, lectura en movimiento y aire alrededor de la composición.`,
    disenoSinFigura:
      'Trazar una narrativa visual con dirección, apertura y lectura continua sobre la anatomía, inspirada en el Irezumi japonés.',
  },
  Ancla: {
    tradicion:
      'Referencia cultural: Old School americano (memoria, símbolo, simpleza).',
    tradicionNombre: 'el Old School americano',
    cualidadPrincipal:
      'valoras la memoria, la honestidad visual y los símbolos que permanecen como un punto fijo',
    razonTradicion:
      'condensa significado emocional en símbolos directos, claros y hechos para durar toda la vida',
    razonConexion:
      'funciona mejor cuando se sintetiza con contundencia y simpleza, sin adornos que distraigan de lo esencial',
    estiloPorDefecto: 'Símbolo / Línea fina',
    tamanoPorDefecto: '5-10 cm',
    zona: 'muñeca, tobillo, antebrazo o nuca',
    etapaEmocional: 'Anclaje / Mantenimiento',
    enfoqueConsulta:
      'Concentrar la memoria o vínculo emocional en un símbolo simple, directo y perdurable que funcione como punto fijo.',
    disenoConFigura: (figura) =>
      `Sintetizar "${figura}" con la contundencia del Old School americano: símbolo claro, memoria concentrada y trazo honesto pensado para permanecer.`,
    disenoSinFigura:
      'Elegir un símbolo contundente y simple cargado de memoria personal, respaldado por la claridad del Old School americano.',
  },
  Observador: {
    tradicion:
      'Referencia cultural: Fine Line / Sticker (detalle, catálogo, mirada).',
    tradicionNombre: 'el Fine Line y el formato Sticker',
    cualidadPrincipal:
      'prefieres el detalle contenido, la distancia justa y descubrir sentido poco a poco',
    razonTradicion:
      'privilegian la precisión del trazo fino, la lectura íntima y el diálogo entre piezas pequeñas',
    razonConexion:
      'invita a mirarla de cerca y admite matices sutiles o futuras piezas que conversen entre sí',
    estiloPorDefecto: 'Catálogo / Flash',
    tamanoPorDefecto: '5-10 cm',
    zona: 'antebrazo, brazo superior, tobillo o detrás del hombro',
    etapaEmocional: 'Apertura / Reconocimiento',
    enfoqueConsulta:
      'Revisar el nivel de micro-detalle, la lectura íntima y si la pieza dialogará como parte de una colección o serie personal.',
    disenoConFigura: (figura) =>
      `Detallar "${figura}" bajo el enfoque Fine Line / Sticker: trazo preciso y matices sutiles para descubrir algo nuevo en cada mirada.`,
    disenoSinFigura:
      'Trabajar una pieza de detalle fino y lectura pausada desde la lógica Fine Line / Sticker, abierta a dialogar con una colección.',
  },
};

function limpiarFiguraParaRecomendacion(texto?: string | null): string {
  const limpio = (texto ?? '').trim();
  if (!limpio) return '';
  const norm = limpio
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (
    /^(no\s+(lo\s+)?se|ningun[oa]?|nada|no\s+tengo\s+idea|ni\s+idea|sin\s+idea|no\s+estoy\s+segur[oa]|no\s+recuerdo)\.?$/.test(
      norm,
    ) ||
    norm === 'no' ||
    norm.startsWith('no se ') ||
    norm.endsWith(' no se')
  ) {
    return '';
  }
  return limpio;
}

const PARRAFO_1_INCERTIDUMBRE =
  'No sabes qué quieres. Eso está bien. La mayoría de la gente llega aquí sin saberlo. El ritual no te dice qué hacer; te da una dirección para empezar.';

const PARRAFO_4_PASO_CONCRETO =
  'Si quieres, agenda una sesión diagnóstica. Ahí vemos tu idea, la zona, y definimos el diseño. No es un compromiso; es una conversación.';

export function obtenerRecomendacionesArquetipo(opts: {
  arquetipo: string;
  estilo?: string | null;
  tamano?: string | null;
  zona?: string | null;
  etapaEmocional?: string | null;
  figuraVerbalizada?: string | null;
}): RecomendacionTatuajeArquetipo | null {
  const clave = (opts.arquetipo ?? '').trim();
  const fila = RECOMENDACIONES_ARQUETIPO_MAPA[clave];
  if (!fila) return null;

  const estilo = (opts.estilo ?? '').trim() || fila.estiloPorDefecto;
  const tamanoBruto = (opts.tamano ?? '').trim();
  const tamano =
    tamanoBruto && tamanoBruto !== 'Variable'
      ? tamanoBruto
      : fila.tamanoPorDefecto;
  const zona = (opts.zona ?? '').trim() || fila.zona;
  const etapaEmocional =
    (opts.etapaEmocional ?? '').trim() || fila.etapaEmocional;
  const figuraLimpia = limpiarFiguraParaRecomendacion(opts.figuraVerbalizada);

  const parrafo2 = `Tu arquetipo es ${clave}. Eso significa que ${fila.cualidadPrincipal}. Te recomendamos empezar por ${fila.tradicionNombre} porque ${fila.razonTradicion}. No es una regla; es un punto de partida.`;

  const parrafo3 = figuraLimpia
    ? `Elegiste "${figuraLimpia}" como figura. Eso conecta con ${fila.tradicionNombre} porque ${fila.razonConexion}. Si te resuena, podemos trabajarlo en ${estilo}, ${tamano}, ${zona}.`
    : `Todavía no cerraste una figura definitiva, y eso también funciona aquí. Lo que emergió en tu ritual conecta con ${fila.tradicionNombre} porque ${fila.razonConexion}. Si te resuena, podemos trabajarlo en ${estilo}, ${tamano}, ${zona}.`;

  return {
    tradicion: fila.tradicion,
    estilo,
    tamano,
    zona,
    etapaEmocional,
    enfoqueConsulta: fila.enfoqueConsulta,
    recomendacionDiseno: figuraLimpia
      ? fila.disenoConFigura(figuraLimpia)
      : fila.disenoSinFigura,
    siguientePaso: 'Agenda una sesión diagnóstica para conversar sobre tu diseño.',
    narrativa: {
      parrafo1: PARRAFO_1_INCERTIDUMBRE,
      parrafo2,
      parrafo3,
      parrafo4: PARRAFO_4_PASO_CONCRETO,
    },
    narrativaBreveCedula: {
      parrafo1:
        'No sabes qué quieres y eso está bien: el ritual no te dicta qué hacer, te da una dirección para empezar.',
      parrafo2: `Al ser ${clave}, ${fila.cualidadPrincipal}. Empezar por ${fila.tradicionNombre} te da un punto de partida porque ${fila.razonTradicion}.`,
      parrafo4:
        'Si te resuena, agenda una sesión diagnóstica para conversar sobre tu idea y definir el diseño sin compromiso.',
    },
  };
}


