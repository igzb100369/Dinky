import {
  calcularDiagnosticoSesion,
  extraerLetra,
} from '../engine/archetypeEngine';
import {
  BLUEPRINT_LIMITS,
  MarcaCalidadRitual,
  OrigenesRitual,
  OrigenRespuestaRitual,
  VerbalizacionGuiada,
} from '../types/dinky';

export const VERBALIZACION_VACIA: VerbalizacionGuiada = {
  Intento_1: '',
  Intento_2: '',
  Categoria: '',
  Intento_3: '',
  Intento_3_confirmacion: '',
  Sintesis_figura: '',
  Confirmacion_cliente: '',
  Observaciones_verbalizacion: '',
  Origenes: {},
  Calidad_resultado: '',
};

const REGEX_BLOQUE_VERBALIZACION =
  /(?:^|\r?\n)\[Verbalizacion\]([^\r\n]*)\[\/Verbalizacion\]/;

const REGEX_TAG_PAGO_FINAL =
  /(?:^|\r?\n)(\[Pago:\s*(?:Fijo|Por sesión|A convenir|Permuta|Seña \+ saldo)\](?:[ \t]*[^\r\n]*)?)$/;

function normalizar(texto: string): string {
  return (texto ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function esRespuestaIndefinida(texto: string): boolean {
  const t = normalizar(texto);
  if (!t) return true;
  if (
    /^(no\s+(lo\s+)?se|ningun[oa]?|nada|no\s+tengo\s+idea|ni\s+idea|sin\s+idea|no\s+estoy\s+segur[oa]|no\s+recuerdo)\.?$/.test(
      t,
    )
  ) {
    return true;
  }
  return t === 'no' || t.startsWith('no se ') || t.endsWith(' no se');
}

export function calcularSintesisPublica(opts: {
  intento1: string;
  intento2: string;
}): string {
  if (!esRespuestaIndefinida(opts.intento1)) {
    return opts.intento1.trim();
  }
  if (!esRespuestaIndefinida(opts.intento2)) {
    return opts.intento2.trim();
  }
  return '';
}

const ORIGENES_VALIDOS: ReadonlySet<OrigenRespuestaRitual> = new Set([
  'Original',
  'Guiada',
  'Recomendada',
  'Categoría',
  'Azar',
]);

const MARCAS_CALIDAD_VALIDAS: ReadonlySet<MarcaCalidadRitual> = new Set([
  'Resultado sólido',
  'Resultado con apoyo',
  'Resultado a validar en consulta',
]);

function limpiarOrigen(val: unknown): OrigenRespuestaRitual | '' {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim() as OrigenRespuestaRitual;
  return ORIGENES_VALIDOS.has(trimmed) ? trimmed : '';
}

function sanitizarOrigenes(raw: unknown): OrigenesRitual {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const res: OrigenesRitual = {};
  const b1 = limpiarOrigen(obj.Bloque_I ?? obj.b1);
  const b2 = limpiarOrigen(obj.Bloque_II ?? obj.b2);
  const b3 = limpiarOrigen(obj.Bloque_III ?? obj.b3);
  const b4 = limpiarOrigen(obj.Bloque_IV ?? obj.b4);
  const i1 = limpiarOrigen(obj.Intento_1 ?? obj.i1);
  const i2 = limpiarOrigen(obj.Intento_2 ?? obj.i2);
  const cat = limpiarOrigen(obj.Categoria ?? obj.cat);
  if (b1) res.Bloque_I = b1;
  if (b2) res.Bloque_II = b2;
  if (b3) res.Bloque_III = b3;
  if (b4) res.Bloque_IV = b4;
  if (i1) res.Intento_1 = i1;
  if (i2) res.Intento_2 = i2;
  if (cat) res.Categoria = cat;
  return res;
}

function limpiarCalidad(val: unknown): MarcaCalidadRitual | '' {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim() as MarcaCalidadRitual;
  return MARCAS_CALIDAD_VALIDAS.has(trimmed) ? trimmed : '';
}

export function tieneOrigenesRegistrados(orig?: OrigenesRitual | null): boolean {
  if (!orig) return false;
  return Boolean(
    orig.Bloque_I ||
      orig.Bloque_II ||
      orig.Bloque_III ||
      orig.Bloque_IV ||
      orig.Intento_1 ||
      orig.Intento_2 ||
      orig.Categoria,
  );
}

const PREFIJOS_CONECTORES_CONOCIDOS = [
  'un animal que',
  'un objeto que',
  'una planta que',
  'un simbolo de',
  'un paisaje en un dia',
  'una sensacion que',
  'en un lugar',
  'en un momento',
  'una escena donde',
  'algo en movimiento que',
  'entre luz y sombra',
];

function esGuiadoConSentido(texto: string): boolean {
  const limpio = (texto ?? '').trim();
  if (!limpio || esRespuestaIndefinida(limpio)) return false;
  const norm = normalizar(limpio);
  let resto = norm;
  for (const prefijo of PREFIJOS_CONECTORES_CONOCIDOS) {
    if (norm.startsWith(prefijo)) {
      resto = norm.slice(prefijo.length).trim();
      break;
    }
  }
  const palabrasResto = resto.split(/\s+/).filter(Boolean);
  return palabrasResto.length >= 2 && resto.length >= 6;
}

export function calcularCalidadResultadoRitual(opts: {
  origenes?: OrigenesRitual | null;
  intento1?: string;
  intento2?: string;
  categoria?: string;
}): MarcaCalidadRitual {
  const orig = opts.origenes ?? {};
  const i1Texto = (opts.intento1 ?? '').trim();
  const i2Texto = (opts.intento2 ?? '').trim();

  const listaOrigenes: (OrigenRespuestaRitual | '')[] = [
    orig.Bloque_I ?? '',
    orig.Bloque_II ?? '',
    orig.Bloque_III ?? '',
    orig.Bloque_IV ?? '',
    orig.Intento_1 ?? '',
    orig.Intento_2 ?? '',
    orig.Categoria ?? '',
  ];

  // 1. Si hay respuestas por azar o "no sé" en todo
  if (listaOrigenes.some((o) => o === 'Azar')) {
    return 'Resultado a validar en consulta';
  }
  if (
    opts.intento1 !== undefined &&
    opts.intento2 !== undefined &&
    esRespuestaIndefinida(i1Texto) &&
    esRespuestaIndefinida(i2Texto)
  ) {
    return 'Resultado a validar en consulta';
  }
  if (
    (i1Texto && esRespuestaIndefinida(i1Texto)) ||
    (i2Texto && esRespuestaIndefinida(i2Texto))
  ) {
    return 'Resultado a validar en consulta';
  }

  // 2. Si alguna respuesta fue recomendada ("Sorpréndeme") o tuvo apoyo parcial
  if (listaOrigenes.some((o) => o === 'Recomendada')) {
    return 'Resultado con apoyo';
  }

  // Si se saltó Intento 2 para ir directo a Categoría, tuvo apoyo de categoría
  if (opts.intento2 !== undefined && !i2Texto) {
    return 'Resultado con apoyo';
  }

  // Si usó conector narrativo ("Guiada"): es sólido si la continuación tiene sentido
  // (y el resto es original/guiado con sentido), o con apoyo si fue mínimo.
  const tieneGuiada =
    orig.Intento_1 === 'Guiada' || orig.Intento_2 === 'Guiada';
  if (tieneGuiada) {
    const i1Ok =
      orig.Intento_1 !== 'Guiada' || esGuiadoConSentido(i1Texto);
    const i2Ok =
      orig.Intento_2 !== 'Guiada' || esGuiadoConSentido(i2Texto);
    if (i1Ok && i2Ok) {
      return 'Resultado sólido';
    }
    return 'Resultado con apoyo';
  }

  return 'Resultado sólido';
}

function sanitizarVerbalizacion(
  datos: Partial<VerbalizacionGuiada>,
): VerbalizacionGuiada {
  const limpiarCampo = (val: unknown, max: number) =>
    typeof val === 'string' ? val.trim().slice(0, max) : '';
  return {
    Intento_1: limpiarCampo(datos.Intento_1, 300),
    Intento_2: limpiarCampo(datos.Intento_2, 300),
    Categoria: limpiarCampo(datos.Categoria, 40),
    Intento_3: limpiarCampo(datos.Intento_3, 300),
    Intento_3_confirmacion: limpiarCampo(datos.Intento_3_confirmacion, 20),
    Sintesis_figura: limpiarCampo(datos.Sintesis_figura, 200),
    Confirmacion_cliente: limpiarCampo(datos.Confirmacion_cliente, 20),
    Observaciones_verbalizacion: limpiarCampo(
      datos.Observaciones_verbalizacion,
      600,
    ),
    Origenes: sanitizarOrigenes(datos.Origenes),
    Calidad_resultado: limpiarCalidad(datos.Calidad_resultado),
  };
}

export function tieneDatosVerbalizacion(v: VerbalizacionGuiada): boolean {
  return Boolean(
    v.Intento_1 ||
      v.Intento_2 ||
      v.Categoria ||
      v.Intento_3 ||
      v.Intento_3_confirmacion ||
      v.Sintesis_figura ||
      v.Confirmacion_cliente ||
      v.Observaciones_verbalizacion ||
      v.Calidad_resultado ||
      tieneOrigenesRegistrados(v.Origenes),
  );
}

export function extraerVerbalizacion(
  notasSesion: string | undefined | null,
): VerbalizacionGuiada {
  const texto = notasSesion || '';
  const match = texto.match(REGEX_BLOQUE_VERBALIZACION);
  if (!match?.[1]) {
    return { ...VERBALIZACION_VACIA };
  }
  try {
    const raw = JSON.parse(match[1]) as Record<string, unknown>;
    return sanitizarVerbalizacion({
      Intento_1: typeof raw.i1 === 'string' ? raw.i1 : '',
      Intento_2: typeof raw.i2 === 'string' ? raw.i2 : '',
      Categoria: typeof raw.cat === 'string' ? raw.cat : '',
      Intento_3: typeof raw.i3 === 'string' ? raw.i3 : '',
      Intento_3_confirmacion: typeof raw.i3c === 'string' ? raw.i3c : '',
      Sintesis_figura: typeof raw.sin === 'string' ? raw.sin : '',
      Confirmacion_cliente: typeof raw.conf === 'string' ? raw.conf : '',
      Observaciones_verbalizacion: typeof raw.obs === 'string' ? raw.obs : '',
      Origenes: sanitizarOrigenes(raw.orig),
      Calidad_resultado: limpiarCalidad(raw.cal),
    });
  } catch {
    return { ...VERBALIZACION_VACIA };
  }
}

export function quitarBloqueVerbalizacionDeNotas(notasSesion: string): string {
  return (notasSesion || '')
    .replace(REGEX_BLOQUE_VERBALIZACION, '')
    .replace(/^\r?\n+/, '')
    .replace(/\r?\n$/, '');
}

export function actualizarVerbalizacionEnNotas(
  notasSesionActual: string,
  datos: VerbalizacionGuiada,
): string {
  const texto = notasSesionActual || '';
  const pagoMatch = texto.match(REGEX_TAG_PAGO_FINAL);
  const tagPago = pagoMatch ? pagoMatch[1] : '';
  const sinPago = pagoMatch
    ? texto.slice(0, pagoMatch.index ?? texto.length).replace(/\r?\n$/, '')
    : texto;
  const notasBase = quitarBloqueVerbalizacionDeNotas(sinPago);

  const limpio = sanitizarVerbalizacion(datos);
  let tagVerb = '';
  if (tieneDatosVerbalizacion(limpio)) {
    const payload: Record<string, unknown> = {
      i1: limpio.Intento_1,
      i2: limpio.Intento_2,
      cat: limpio.Categoria,
    };
    if (limpio.Intento_3) payload.i3 = limpio.Intento_3;
    if (limpio.Intento_3_confirmacion) payload.i3c = limpio.Intento_3_confirmacion;
    if (limpio.Sintesis_figura) payload.sin = limpio.Sintesis_figura;
    if (limpio.Confirmacion_cliente) payload.conf = limpio.Confirmacion_cliente;
    if (limpio.Observaciones_verbalizacion) {
      payload.obs = limpio.Observaciones_verbalizacion;
    }
    if (tieneOrigenesRegistrados(limpio.Origenes)) {
      const origPayload: Record<string, string> = {};
      if (limpio.Origenes?.Bloque_I) origPayload.b1 = limpio.Origenes.Bloque_I;
      if (limpio.Origenes?.Bloque_II) origPayload.b2 = limpio.Origenes.Bloque_II;
      if (limpio.Origenes?.Bloque_III) origPayload.b3 = limpio.Origenes.Bloque_III;
      if (limpio.Origenes?.Bloque_IV) origPayload.b4 = limpio.Origenes.Bloque_IV;
      if (limpio.Origenes?.Intento_1) origPayload.i1 = limpio.Origenes.Intento_1;
      if (limpio.Origenes?.Intento_2) origPayload.i2 = limpio.Origenes.Intento_2;
      if (limpio.Origenes?.Categoria) origPayload.cat = limpio.Origenes.Categoria;
      payload.orig = origPayload;
    }
    if (limpio.Calidad_resultado) {
      payload.cal = limpio.Calidad_resultado;
    }
    tagVerb = `[Verbalizacion]${JSON.stringify(payload)}[/Verbalizacion]`;
  }

  const reservaTags =
    (tagVerb ? tagVerb.length + 1 : 0) + (tagPago ? tagPago.length + 1 : 0);
  const maxNotasBase = Math.max(
    0,
    BLUEPRINT_LIMITS.sesion.Notas_sesión - reservaTags,
  );
  const partes = [notasBase.slice(0, maxNotasBase), tagVerb, tagPago].filter(
    Boolean,
  );
  return partes.join('\n').slice(0, BLUEPRINT_LIMITS.sesion.Notas_sesión);
}

const PALABRAS_ARQUETIPO: { arquetipo: string; palabras: string[] }[] = [
  {
    arquetipo: 'Estructuralista',
    palabras: [
      'orden',
      'estructura',
      'geometr',
      'triangulo',
      'cuadrado',
      'circulo',
      'hexagono',
      'poligono',
      'prisma',
      'simetria',
      'linea',
      'regla',
      'plano',
      'mapa',
      'laberinto',
      'arquitect',
      'pilar',
      'columna',
      'torre',
      'edificio',
      'engranaje',
      'reloj',
      'balanza',
      'cubo',
      'patron',
      'mandala',
    ],
  },
  {
    arquetipo: 'Alquimista',
    palabras: [
      'transformacion',
      'cambio',
      'mariposa',
      'polilla',
      'crisalida',
      'oruga',
      'fenix',
      'serpiente',
      'fuego',
      'llama',
      'ceniza',
      'humo',
      'niebla',
      'mancha',
      'gota',
      'agua',
      'rio',
      'loto',
      'flor',
      'planta',
      'semilla',
      'brote',
      'hoja',
      'rama',
      'hongo',
      'cristal',
      'cuarzo',
      'eclipse',
      'luna',
      'pocion',
      'alquimia',
      'renacer',
      'sombra',
      'calavera',
      'craneo',
    ],
  },
  {
    arquetipo: 'Centinela',
    palabras: [
      'escudo',
      'espada',
      'daga',
      'cuchillo',
      'armadura',
      'leon',
      'lobo',
      'tigre',
      'pantera',
      'aguila',
      'halcon',
      'cuervo',
      'dragon',
      'escorpion',
      'serpiente cascabel',
      'guardian',
      'muro',
      'muralla',
      'fortaleza',
      'castillo',
      'candado',
      'lanza',
      'flecha',
      'arco',
      'garra',
      'colmillo',
      'espina',
      'corona',
      'casco',
      'fiera',
      'puma',
      'tiburon',
    ],
  },
  {
    arquetipo: 'Nómada',
    palabras: [
      'viaje',
      'camino',
      'sendero',
      'ruta',
      'horizonte',
      'brujula',
      'rosa de los vientos',
      'barco',
      'velero',
      'nave',
      'avion',
      'ave',
      'pajaro',
      'golondrina',
      'colibri',
      'gaviota',
      'ala',
      'alas',
      'pluma',
      'viento',
      'nube',
      'ola',
      'mar',
      'oceano',
      'paisaje',
      'desierto',
      'bosque',
      'valle',
      'cometa',
      'huella',
      'puente',
      'tren',
      'ballena',
      'ciervo',
      'zorro',
      'umbral',
    ],
  },
  {
    arquetipo: 'Ancla',
    palabras: [
      'centro',
      'eje',
      'ancla',
      'raiz',
      'raices',
      'arbol',
      'roble',
      'tronco',
      'montana',
      'roca',
      'piedra',
      'faro',
      'casa',
      'hogar',
      'nido',
      'corazon',
      'llave',
      'nudo',
      'anillo',
      'lazo',
      'cadena',
      'sol',
      'tortuga',
      'elefante',
      'oso',
      'tierra',
      'simbolo',
      'amuleto',
      'talisman',
    ],
  },
  {
    arquetipo: 'Observador',
    palabras: [
      'ojo',
      'mirada',
      'espejo',
      'reflejo',
      'buho',
      'lechuza',
      'gato',
      'lente',
      'camara',
      'ventana',
      'lupa',
      'telescopio',
      'libro',
      'carta',
      'constelacion',
      'estrella',
      'silueta',
      'fragmento',
      'punto',
      'destello',
      'luz',
      'reloj de arena',
      'silencio',
      'abstracto',
    ],
  },
];

const ARQUETIPO_POR_CATEGORIA: Record<string, string> = {
  Animal: 'Centinela',
  Planta: 'Alquimista',
  Objeto: 'Estructuralista',
  Símbolo: 'Ancla',
  Paisaje: 'Nómada',
  Abstracto: 'Observador',
};

export interface SugerenciaVerbalizacion {
  arquetipo: string;
  fuente: 'figura' | 'categoria';
}

export function sugerirArquetipoPorVerbalizacion(opts: {
  sintesisFigura?: string;
  nombreV?: string;
  intento1?: string;
  intento2?: string;
  categoria?: string;
}): SugerenciaVerbalizacion | null {
  const textos = [
    opts.sintesisFigura ?? '',
    opts.nombreV ?? '',
    opts.intento1 ?? '',
    opts.intento2 ?? '',
  ];

  for (const bruto of textos) {
    const norm = normalizar(bruto);
    if (!norm || esRespuestaIndefinida(bruto)) continue;
    for (const grupo of PALABRAS_ARQUETIPO) {
      if (grupo.palabras.some((p) => norm.includes(p))) {
        return { arquetipo: grupo.arquetipo, fuente: 'figura' };
      }
    }
  }

  const cat = (opts.categoria ?? '').trim();
  if (cat && cat in ARQUETIPO_POR_CATEGORIA) {
    return {
      arquetipo: ARQUETIPO_POR_CATEGORIA[cat],
      fuente: 'categoria',
    };
  }

  return null;
}

function arquetipoSugeridoPorConsistencia(opts: {
  Bloque_I: string;
  Bloque_II: string;
  Bloque_III: string;
  Bloque_IV: string;
  Consistencia: string;
  arquetipoCrucePuro: string;
}): string | null {
  const cons = (opts.Consistencia ?? '').trim();
  if (!cons) return null;

  const l1 = extraerLetra(opts.Bloque_I);
  const l2 = extraerLetra(opts.Bloque_II);
  const l3 = extraerLetra(opts.Bloque_III);
  if (!l1 || !l2 || !l3) return null;

  // Evaluar si la consistencia activa un matiz o devuelve a la base del Bloque II
  const diagConConsistencia = calcularDiagnosticoSesion({
    Bloque_I: opts.Bloque_I,
    Bloque_II: opts.Bloque_II,
    Bloque_III: opts.Bloque_III,
    Bloque_IV: opts.Bloque_IV,
    Consistencia_puntaje:
      cons === 'Muy alta'
        ? 6
        : cons === 'Alta'
          ? 4
          : cons === 'Media'
            ? 2
            : 0,
  });

  if (
    diagConConsistencia.Arquetipo !== 'No definido' &&
    diagConConsistencia.Arquetipo !== opts.arquetipoCrucePuro
  ) {
    return diagConConsistencia.Arquetipo;
  }

  if (cons === 'Baja') {
    const baseII: Record<string, string> = {
      A: 'Nómada',
      B: 'Centinela',
      C: 'Observador',
      D: 'Ancla',
    };
    const base = baseII[l2];
    if (base && base !== opts.arquetipoCrucePuro) {
      return base;
    }
  }

  return null;
}

export interface EvaluacionInconsistencia {
  tipo: 'ninguna' | 'doble' | 'triple';
  mensaje: string;
  arquetipoCruce: string;
  arquetipoFigura: string | null;
  arquetipoConsistencia: string | null;
}

export function evaluarInconsistenciaVerbalizacion(opts: {
  Bloque_I: string;
  Bloque_II: string;
  Bloque_III: string;
  Bloque_IV: string;
  Arquetipo: string;
  Consistencia: string;
  Nombre_V?: string;
  verbalizacion: VerbalizacionGuiada;
}): EvaluacionInconsistencia {
  const l1 = extraerLetra(opts.Bloque_I);
  const l2 = extraerLetra(opts.Bloque_II);
  const l3 = extraerLetra(opts.Bloque_III);
  const l4 = extraerLetra(opts.Bloque_IV);

  if (!l1 || !l2 || !l3 || !l4) {
    return {
      tipo: 'ninguna',
      mensaje: '',
      arquetipoCruce: opts.Arquetipo || 'No definido',
      arquetipoFigura: null,
      arquetipoConsistencia: null,
    };
  }

  const crucePuro = calcularDiagnosticoSesion({
    Bloque_I: opts.Bloque_I,
    Bloque_II: opts.Bloque_II,
    Bloque_III: opts.Bloque_III,
    Bloque_IV: opts.Bloque_IV,
  }).Arquetipo;

  const arquetipoCruce =
    crucePuro !== 'No definido' ? crucePuro : opts.Arquetipo;

  const sugerencia = sugerirArquetipoPorVerbalizacion({
    sintesisFigura: opts.verbalizacion.Sintesis_figura,
    nombreV: opts.Nombre_V,
    intento1: opts.verbalizacion.Intento_1,
    intento2: opts.verbalizacion.Intento_2,
    categoria: opts.verbalizacion.Categoria,
  });

  if (!sugerencia || !arquetipoCruce || arquetipoCruce === 'No definido') {
    return {
      tipo: 'ninguna',
      mensaje: '',
      arquetipoCruce: arquetipoCruce || 'No definido',
      arquetipoFigura: sugerencia?.arquetipo ?? null,
      arquetipoConsistencia: null,
    };
  }

  const arquetipoFigura = sugerencia.arquetipo;
  if (arquetipoFigura === arquetipoCruce) {
    return {
      tipo: 'ninguna',
      mensaje: '',
      arquetipoCruce,
      arquetipoFigura,
      arquetipoConsistencia: null,
    };
  }

  const arquetipoConsistencia = arquetipoSugeridoPorConsistencia({
    Bloque_I: opts.Bloque_I,
    Bloque_II: opts.Bloque_II,
    Bloque_III: opts.Bloque_III,
    Bloque_IV: opts.Bloque_IV,
    Consistencia: opts.Consistencia,
    arquetipoCrucePuro: arquetipoCruce,
  });

  if (
    arquetipoConsistencia &&
    arquetipoConsistencia !== arquetipoCruce &&
    arquetipoConsistencia !== arquetipoFigura
  ) {
    return {
      tipo: 'triple',
      mensaje: `Inconsistencia triple: cruce ${arquetipoCruce}, figura ${arquetipoFigura}, consistencia ${arquetipoConsistencia}. Revisar.`,
      arquetipoCruce,
      arquetipoFigura,
      arquetipoConsistencia,
    };
  }

  return {
    tipo: 'doble',
    mensaje: `Inconsistencia detectada: el cruce sugiere ${arquetipoCruce}, pero la figura verbalizada sugiere ${arquetipoFigura}. Revisar en consulta.`,
    arquetipoCruce,
    arquetipoFigura,
    arquetipoConsistencia,
  };
}
