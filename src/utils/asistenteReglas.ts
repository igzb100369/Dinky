/**
 * Motor de reglas 100 % local para el asistente conversacional del panel.
 * Sin llamadas a APIs externas ni envío de datos fuera del servidor del estudio.
 * Compatible con Node.js 22 (--experimental-strip-types).
 */

export type IdiomaAsistente = 'es' | 'en';

export interface ItemInventarioResumen {
  id?: string;
  nombre: string;
  categoria?: string;
  unidad?: string;
  stockActual: number;
  stockMinimo: number;
}

export interface ClienteResumenAsistente {
  id: string;
  nombre: string;
  correo?: string;
  telefono?: string;
  arquetipo?: string;
  estiloPreferido?: string;
}

export interface SesionResumenAsistente {
  id: string;
  clienteId?: string;
  clienteNombre: string;
  fecha: string;
  hora?: string;
  estado: string;
  zona?: string;
  arquetipo?: string;
  estiloRecomendado?: string;
  tamanoRecomendado?: string;
  sesionesRecomendadas?: string;
  presupuestoEstimado?: string;
  consistencia?: string;
  montoAcordado?: number;
  fechaRetoque?: string;
  pendienteConsulta?: boolean;
  presupuestoCliente?: string;
  etapa?: string;
}

export interface ContextoAsistenteEstudio {
  artistaNombre: string;
  hoyIso: string;
  diasDesdeBackup: number | null;
  inventario: ItemInventarioResumen[];
  clientes: ClienteResumenAsistente[];
  sesiones: SesionResumenAsistente[];
  consultasPendientes: number;
}

export interface EstadoFlujoAsistente {
  inventarioGuiado?: boolean;
  pasoInventarioIndice?: number;
}

export type AccionClienteAsistente =
  | {
      type: 'inventory_add';
      itemNombre: string;
      cantidad: number;
      categoriaSugerida: string;
      unidadSugerida: string;
    }
  | {
      type: 'inventory_out_of_stock';
      itemNombre: string;
    }
  | {
      type: 'navigate';
      vista:
        | 'hoy'
        | 'agenda'
        | 'recordatorios'
        | 'clientes'
        | 'sesiones'
        | 'inventario'
        | 'estadisticas'
        | 'backup'
        | 'finanzas';
      sesionId?: string;
    };

export interface AlertaAsistente {
  id: string;
  tipo: 'backup' | 'cita_hoy' | 'incongruencia' | 'presupuesto' | 'incompleta' | 'retoque' | 'inventario';
  mensaje: string;
}

export interface RespuestaAsistenteLocal {
  intent: string;
  respuesta: string;
  alertas: AlertaAsistente[];
  sugerencias: string[];
  accionesCliente: AccionClienteAsistente[];
  siguienteEstadoFlujo: EstadoFlujoAsistente;
  rechazadoPorSeguridad?: boolean;
}

const GUIA_INVENTARIO_BASE: ReadonlyArray<{
  clave: string;
  es: string;
  en: string;
  categoria: string;
  unidad: string;
  preguntaEs: string;
  preguntaEn: string;
}> = [
  {
    clave: '3rl',
    es: 'Agujas 3RL',
    en: '3RL needles',
    categoria: 'Agujas',
    unidad: 'unidad',
    preguntaEs: '¿Tienes agujas 3RL para línea fina? Dime por ejemplo: "agrega 20 agujas 3RL" o "no tengo agujas 3RL".',
    preguntaEn: 'Do you have 3RL fine-line needles? Say e.g. "add 20 3RL needles" or "out of 3RL needles".',
  },
  {
    clave: '5rl',
    es: 'Agujas 5RL',
    en: '5RL needles',
    categoria: 'Agujas',
    unidad: 'unidad',
    preguntaEs: '¿Tienes agujas 5RL? Di "agrega 15 agujas 5RL" o "no tengo agujas 5RL".',
    preguntaEn: 'Do you have 5RL needles? Say "add 15 5RL needles" or "out of 5RL needles".',
  },
  {
    clave: '7rl',
    es: 'Agujas 7RL',
    en: '7RL needles',
    categoria: 'Agujas',
    unidad: 'unidad',
    preguntaEs: '¿Tienes agujas 7RL para línea media? Di "agrega 10 agujas 7RL" o "no tengo agujas 7RL".',
    preguntaEn: 'Do you have 7RL needles? Say "add 10 7RL needles" or "out of 7RL needles".',
  },
  {
    clave: 'tinta negra',
    es: 'Tinta negra',
    en: 'Black ink',
    categoria: 'Tintas',
    unidad: 'botella',
    preguntaEs: '¿Cuántas botellas de tinta negra te quedan? Di "agrega 2 tinta negra" o "no tengo tinta negra".',
    preguntaEn: 'How many bottles of black ink do you have? Say "add 2 black ink" or "out of black ink".',
  },
  {
    clave: 'guantes',
    es: 'Guantes de nitrilo',
    en: 'Nitrile gloves',
    categoria: 'Bioseguridad',
    unidad: 'caja',
    preguntaEs: '¿Tienes cajas de guantes de nitrilo? Di "agrega 2 guantes" o "no tengo guantes".',
    preguntaEn: 'Do you have nitrile glove boxes? Say "add 2 gloves" or "out of gloves".',
  },
  {
    clave: 'film',
    es: 'Film protector',
    en: 'Barrier film',
    categoria: 'Bioseguridad',
    unidad: 'rollo',
    preguntaEs: '¿Tienes rollos de film protector o barrera? Di "agrega 1 film" o "no tengo film".',
    preguntaEn: 'Do you have barrier film rolls? Say "add 1 barrier film" or "out of barrier film".',
  },
  {
    clave: 'stencil',
    es: 'Papel stencil / transfer',
    en: 'Stencil transfer paper',
    categoria: 'Diseño',
    unidad: 'paquete',
    preguntaEs: '¿Tienes papel stencil/transfer? Di "agrega 1 stencil" o "ya" para terminar.',
    preguntaEn: 'Do you have stencil transfer paper? Say "add 1 stencil" or "done" to finish.',
  },
];

interface InfoArquetipoLocal {
  nombre: string;
  estilo: string;
  tradicion: string;
  etapa: string;
  pinterestEs: string[];
  pinterestEn: string[];
  narrativaEs: string;
  narrativaEn: string;
  tamano: string;
  sesiones: string;
  presupuesto: string;
}

const CATALOGO_ARQUETIPOS_LOCAL: Record<string, InfoArquetipoLocal> = {
  estructuralista: {
    nombre: 'Estructuralista',
    estilo: 'Geométrico / Blackwork de eje preciso',
    tradicion: 'Tā moko maorí (referencia cultural)',
    etapa: 'Orden y definición',
    pinterestEs: [
      'tatuaje geometrico minimalista linea fina',
      'sacred geometry blackwork tattoo',
      'simetria eje tatuaje antebrazo',
    ],
    pinterestEn: [
      'minimalist geometric fine line tattoo',
      'sacred geometry blackwork tattoo',
      'symmetrical axis forearm tattoo',
    ],
    narrativaEs:
      'Busca orden, proporción y claridad en el eje. Evita el caos decorativo y los trazos dudosos.',
    narrativaEn:
      'Values order, proportion, and a clear axis. Avoid decorative chaos or hesitant linework.',
    tamano: '10–18 cm',
    sesiones: '1–2 sesiones',
    presupuesto: '$150–$320',
  },
  alquimista: {
    nombre: 'Alquimista',
    estilo: 'Neotradicional / Acuarela por capas',
    tradicion: 'Neotradicional y Acuarela (transformación y color)',
    etapa: 'Proceso y transformación',
    pinterestEs: [
      'tatuaje acuarela transformacion orgánico',
      'neotraditional layered color tattoo',
      'abstract ink wash tattoo flow',
    ],
    pinterestEn: [
      'organic watercolor transformation tattoo',
      'neotraditional layered color tattoo',
      'abstract ink wash tattoo flow',
    ],
    narrativaEs:
      'Vive en el proceso más que en la rigidez. Prefiere veladuras, capas vivas y transiciones fluidas.',
    narrativaEn:
      'Thrives on process over rigidity. Favors layered glazing, living color, and fluid transitions.',
    tamano: '12–22 cm',
    sesiones: '2–3 sesiones',
    presupuesto: '$220–$480',
  },
  centinela: {
    nombre: 'Centinela',
    estilo: 'Blackwork / Tribal de alto contraste',
    tradicion: 'Blackwork y Tribal (protección y firmeza)',
    etapa: 'Resguardo y frontera',
    pinterestEs: [
      'tatuaje blackwork alto contraste firme',
      'bold tribal protection tattoo sleeve',
      'blackout ornamental arm tattoo',
    ],
    pinterestEn: [
      'high contrast bold blackwork tattoo',
      'bold tribal protection tattoo sleeve',
      'ornamental blackout arm tattoo',
    ],
    narrativaEs:
      'Sostiene fronteras con entereza. Le favorecen masas firmes, contraste claro y lectura contundente.',
    narrativaEn:
      'Holds strong boundaries. Works best with bold solids, clear contrast, and decisive reading.',
    tamano: '14–25 cm',
    sesiones: '2–3 sesiones',
    presupuesto: '$240–$520',
  },
  nomada: {
    nombre: 'Nómada',
    estilo: 'Irezumi contemporáneo / Composición de recorrido',
    tradicion: 'Irezumi japonés (referencia cultural)',
    etapa: 'Dirección y travesía',
    pinterestEs: [
      'tatuaje irezumi contemporaneo flujo brazo',
      'japanese wave wind flow tattoo',
      'dynamic wrap around tattoo movement',
    ],
    pinterestEn: [
      'contemporary irezumi arm flow tattoo',
      'japanese wave wind flow tattoo',
      'dynamic wrap around tattoo movement',
    ],
    narrativaEs:
      'Necesita dirección y movimiento continuo que respire alrededor del cuerpo como un recorrido.',
    narrativaEn:
      'Needs direction and continuous movement flowing around the body like a journey.',
    tamano: '15–28 cm',
    sesiones: '2–4 sesiones',
    presupuesto: '$260–$600',
  },
  ancla: {
    nombre: 'Ancla',
    estilo: 'Old School / Tradicional sólido',
    tradicion: 'Old School americano (permanencia y símbolo)',
    etapa: 'Raíz y memoria',
    pinterestEs: [
      'tatuaje old school clasico simbolico',
      'traditional bold outline anchor tattoo',
      'timeless minimal emblem tattoo',
    ],
    pinterestEn: [
      'classic symbolic old school tattoo',
      'traditional bold outline anchor tattoo',
      'timeless minimal emblem tattoo',
    ],
    narrativaEs:
      'Representa permanencia y memoria. Conviene un símbolo sobrio, perdurable y sin modas pasajeras.',
    narrativaEn:
      'Represents permanence and memory. Choose a grounded, enduring symbol free of fleeting trends.',
    tamano: '8–14 cm',
    sesiones: '1 sesión',
    presupuesto: '$120–$240',
  },
  observador: {
    nombre: 'Observador',
    estilo: 'Fine Line / Micro-ilustración / Sticker',
    tradicion: 'Fine Line y formato Sticker',
    etapa: 'Detalle y lucidez',
    pinterestEs: [
      'tatuaje fine line micro detalle intimo',
      'editorial botanical fine line tattoo',
      'subtle minimalist story tattoo',
    ],
    pinterestEn: [
      'intimate micro detail fine line tattoo',
      'editorial botanical fine line tattoo',
      'subtle minimalist story tattoo',
    ],
    narrativaEs:
      'Disfruta el detalle íntimo que se revela poco a poco. Evitar piezas obvias o recargadas sin matiz.',
    narrativaEn:
      'Appreciates intimate detail revealed over time. Avoid overly literal or cluttered compositions.',
    tamano: '5–12 cm',
    sesiones: '1 sesión',
    presupuesto: '$90–$190',
  },
};

function normalizar(texto: string): string {
  return (texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const PATRONES_BLOQUEO_DESARROLLO = [
  /como esta hech[oa]/,
  /como funciona por dentro/,
  /codigo fuente/,
  /\bcodigo\b/,
  /\bsource code\b/,
  /\bhow is it built\b/,
  /\bhow it'?s built\b/,
  /\bapi\b/,
  /\bendpoint/,
  /\bdesarrollo\b/,
  /\bdevelopment\b/,
  /\barquitectura\b/,
  /\barchitecture\b/,
  /\breact\b/,
  /\btypescript\b/,
  /\bfirestore\b/,
  /\bfirebase\b/,
  /\bexpress\b/,
  /\bserver\.ts\b/,
  /\bvite\b/,
  /\btailwind\b/,
  /\bprompt\b/,
  /\bmodelo de ia\b/,
  /\bgemini\b/,
  /\bopenai\b/,
  /\bclaude\b/,
  /\bstack\b/,
  /\brepositorio\b/,
  /\bgithub\b/,
];

function inferirCategoriaYUnidad(nombre: string): { categoria: string; unidad: string } {
  const n = normalizar(nombre);
  if (n.includes('aguja') || n.includes('needle') || /\b\d+rl\b|\b\d+rs\b|\b\d+rm\b|\b\d+m1\b/.test(n)) {
    return { categoria: 'Agujas', unidad: 'unidad' };
  }
  if (n.includes('tinta') || n.includes('ink')) {
    return { categoria: 'Tintas', unidad: 'botella' };
  }
  if (n.includes('guante') || n.includes('glove')) {
    return { categoria: 'Bioseguridad', unidad: 'caja' };
  }
  if (n.includes('film') || n.includes('barrera') || n.includes('wrap')) {
    return { categoria: 'Bioseguridad', unidad: 'rollo' };
  }
  if (n.includes('stencil') || n.includes('transfer') || n.includes('papel')) {
    return { categoria: 'Diseño', unidad: 'paquete' };
  }
  return { categoria: 'Otros', unidad: 'unidad' };
}

function esIncongruencia(s: SesionResumenAsistente): boolean {
  const c = normalizar(s.consistencia ?? '');
  return c.includes('incongruen') || c.includes('baja') || c.includes('revisar') || c.includes('diagnostic');
}

function esFinalizada(s: SesionResumenAsistente): boolean {
  const e = normalizar(s.estado);
  return e === 'finalizada' || e === 'completada';
}

function esCancelada(s: SesionResumenAsistente): boolean {
  return normalizar(s.estado) === 'cancelada';
}

export function construirAlertasEstudio(
  ctx: ContextoAsistenteEstudio,
  idioma: IdiomaAsistente,
): AlertaAsistente[] {
  const es = idioma !== 'en';
  const alertas: AlertaAsistente[] = [];

  if (ctx.diasDesdeBackup === null || ctx.diasDesdeBackup > 7) {
    alertas.push({
      id: 'backup',
      tipo: 'backup',
      mensaje: es
        ? ctx.diasDesdeBackup === null
          ? 'Aún no registras un respaldo manual reciente.'
          : `Han pasado ${ctx.diasDesdeBackup} días desde tu último backup.`
        : ctx.diasDesdeBackup === null
          ? 'No recent manual backup recorded yet.'
          : `It has been ${ctx.diasDesdeBackup} days since your last backup.`,
    });
  }

  const citasHoy = ctx.sesiones.filter(
    (s) => s.fecha === ctx.hoyIso && !esCancelada(s) && !esFinalizada(s),
  );
  if (citasHoy.length > 0) {
    alertas.push({
      id: 'citas_hoy',
      tipo: 'cita_hoy',
      mensaje: es
        ? `Tienes ${citasHoy.length} ${citasHoy.length === 1 ? 'cita' : 'citas'} para hoy.`
        : `You have ${citasHoy.length} ${citasHoy.length === 1 ? 'appointment' : 'appointments'} today.`,
    });
  }

  const incongruentes = ctx.sesiones.filter((s) => !esCancelada(s) && esIncongruencia(s));
  if (incongruentes.length > 0) {
    alertas.push({
      id: 'incongruencias',
      tipo: 'incongruencia',
      mensaje: es
        ? `${incongruentes.length} ${incongruentes.length === 1 ? 'sesión presenta' : 'sesiones presentan'} incongruencias para revisar.`
        : `${incongruentes.length} ${incongruentes.length === 1 ? 'session has' : 'sessions have'} incongruences to review.`,
    });
  }

  const sinPresupuesto = ctx.sesiones.filter(
    (s) => !esCancelada(s) && !esFinalizada(s) && (!s.montoAcordado || s.montoAcordado <= 0),
  );
  if (sinPresupuesto.length > 0) {
    alertas.push({
      id: 'presupuestos',
      tipo: 'presupuesto',
      mensaje: es
        ? `${sinPresupuesto.length} ${sinPresupuesto.length === 1 ? 'sesión sin' : 'sesiones sin'} presupuesto acordado.`
        : `${sinPresupuesto.length} ${sinPresupuesto.length === 1 ? 'session without' : 'sessions without'} an agreed budget.`,
    });
  }

  const incompletas = ctx.sesiones.filter(
    (s) => !esCancelada(s) && !esFinalizada(s) && s.pendienteConsulta,
  );
  if (incompletas.length > 0) {
    alertas.push({
      id: 'incompletas',
      tipo: 'incompleta',
      mensaje: es
        ? `${incompletas.length} ${incompletas.length === 1 ? 'sesión pendiente' : 'sesiones pendientes'} de completar consulta/firma.`
        : `${incompletas.length} ${incompletas.length === 1 ? 'session needs' : 'sessions need'} consultation/signature.`,
    });
  }

  const retoques = ctx.sesiones.filter(
    (s) => !esCancelada(s) && Boolean(s.fechaRetoque && s.fechaRetoque >= ctx.hoyIso),
  );
  if (retoques.length > 0) {
    alertas.push({
      id: 'retoques',
      tipo: 'retoque',
      mensaje: es
        ? `${retoques.length} ${retoques.length === 1 ? 'retoque programado' : 'retoques programados'}.`
        : `${retoques.length} scheduled ${retoques.length === 1 ? 'touch-up' : 'touch-ups'}.`,
    });
  }

  const bajoStock = ctx.inventario.filter((i) => i.stockActual <= i.stockMinimo);
  if (bajoStock.length > 0) {
    alertas.push({
      id: 'inventario_bajo',
      tipo: 'inventario',
      mensaje: es
        ? `${bajoStock.length} ${bajoStock.length === 1 ? 'insumo' : 'insumos'} con stock bajo o agotado.`
        : `${bajoStock.length} low or out-of-stock ${bajoStock.length === 1 ? 'item' : 'items'}.`,
    });
  }

  return alertas;
}

function sugerenciasBase(idioma: IdiomaAsistente): string[] {
  return idioma === 'en'
    ? [
        'Reminders',
        'Today’s appointments',
        'Inventory',
        'Shopping list',
        'Incongruences',
        'How much did I earn?',
        'Next step',
      ]
    : [
        'Recordatorios',
        'Citas hoy',
        'Inventario',
        'Lista de compras',
        'Incongruencias',
        '¿Cuánto gané?',
        'Siguiente paso',
      ];
}

function buscarArquetipoPorTexto(norm: string): InfoArquetipoLocal | null {
  for (const [clave, info] of Object.entries(CATALOGO_ARQUETIPOS_LOCAL)) {
    if (norm.includes(clave)) return info;
  }
  return null;
}

export function procesarComandoAsistenteLocal(params: {
  texto: string;
  idioma?: IdiomaAsistente;
  contexto: ContextoAsistenteEstudio;
  estadoFlujo?: EstadoFlujoAsistente;
}): RespuestaAsistenteLocal {
  const idioma: IdiomaAsistente = params.idioma === 'en' ? 'en' : 'es';
  const es = idioma === 'es';
  const textoRaw = (params.texto ?? '').trim();
  const norm = normalizar(textoRaw);
  const ctx = params.contexto;
  const estadoActual = params.estadoFlujo ?? {};
  const alertas = construirAlertasEstudio(ctx, idioma);

  // 1) Bloqueo estricto de preguntas sobre código/arquitectura/desarrollo
  if (PATRONES_BLOQUEO_DESARROLLO.some((re) => re.test(norm))) {
    return {
      intent: 'rechazado_desarrollo',
      respuesta: es
        ? 'No puedo responder preguntas sobre el desarrollo de la aplicación. Solo puedo ayudarte con datos de tu estudio.'
        : 'I cannot answer questions about how the application is built. I can only help you with your studio data.',
      alertas: [],
      sugerencias: sugerenciasBase(idioma).slice(0, 4),
      accionesCliente: [],
      siguienteEstadoFlujo: {},
      rechazadoPorSeguridad: true,
    };
  }

  // 2) Salida del flujo guiado de inventario
  if (
    estadoActual.inventarioGuiado &&
    /\b(ya|suficiente|listo|terminar|basta|stop|done|enough)\b/.test(norm)
  ) {
    return {
      intent: 'inventario_guia_fin',
      respuesta: es
        ? 'Perfecto, cerramos la revisión guiada de inventario. Puedes pedirme "lista de compras" cuando quieras ver qué reponer.'
        : 'Great, guided inventory review closed. Ask for "shopping list" anytime to see what to restock.',
      alertas,
      sugerencias: es ? ['Lista de compras', 'Inventario', 'Recordatorios'] : ['Shopping list', 'Inventory', 'Reminders'],
      accionesCliente: [],
      siguienteEstadoFlujo: {},
    };
  }

  // 3) Agregar insumo al inventario: "agrega 20 agujas 3RL" o "agrega agujas 3RL 20"
  const mAdd1 = norm.match(/\b(?:agrega|agregar|anade|añade|suma|add)\s+(\d+(?:[.,]\d+)?)\s+(.+)/);
  const mAdd2 = norm.match(/\b(?:agrega|agregar|anade|añade|suma|add)\s+(.+?)\s+(\d+(?:[.,]\d+)?)$/);
  if (mAdd1 || mAdd2) {
    const qtyRaw = (mAdd1 ? mAdd1[1] : mAdd2![2]).replace(',', '.');
    const cantidad = Math.max(1, Math.min(10000, Math.round(Number(qtyRaw))));
    const itemNombre = (mAdd1 ? mAdd1[2] : mAdd2![1])
      .replace(/\b(de|unidades?|cajas?|botellas?|rollos?|paquetes?|units?|boxes?|bottles?)\b/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60);
    if (itemNombre && Number.isFinite(cantidad)) {
      const { categoria, unidad } = inferirCategoriaYUnidad(itemNombre);
      const siguienteIndice = estadoActual.inventarioGuiado
        ? (estadoActual.pasoInventarioIndice ?? 0) + 1
        : undefined;
      const siguientePregunta =
        siguienteIndice !== undefined && siguienteIndice < GUIA_INVENTARIO_BASE.length
          ? ` ${es ? GUIA_INVENTARIO_BASE[siguienteIndice].preguntaEs : GUIA_INVENTARIO_BASE[siguienteIndice].preguntaEn}`
          : siguienteIndice !== undefined
            ? es
              ? ' Listo, terminamos los insumos básicos. Di "lista de compras" para revisar faltantes.'
              : ' All basic supplies checked. Say "shopping list" to review shortages.'
            : '';
      return {
        intent: 'inventario_agregar',
        respuesta:
          (es
            ? `Voy a agregar ${cantidad} de "${itemNombre}" a tu inventario.`
            : `Adding ${cantidad} of "${itemNombre}" to your inventory.`) +
          siguientePregunta,
        alertas,
        sugerencias: estadoActual.inventarioGuiado
          ? es
            ? ['Ya', 'Lista de compras', 'No tengo tinta negra']
            : ['Done', 'Shopping list', 'Out of black ink']
          : sugerenciasBase(idioma).slice(0, 4),
        accionesCliente: [
          {
            type: 'inventory_add',
            itemNombre,
            cantidad,
            categoriaSugerida: categoria,
            unidadSugerida: unidad,
          },
        ],
        siguienteEstadoFlujo:
          siguienteIndice !== undefined && siguienteIndice < GUIA_INVENTARIO_BASE.length
            ? { inventarioGuiado: true, pasoInventarioIndice: siguienteIndice }
            : {},
      };
    }
  }

  // 4) Marcar insumo agotado: "no tengo X" / "se acabó X"
  const mOut = norm.match(
    /\b(?:no tengo|se acabo|agotado|sin stock de|out of|no more)\s+(.+)/,
  );
  if (mOut) {
    const itemNombre = mOut[1].replace(/[.?]+$/g, '').trim().slice(0, 60);
    if (itemNombre) {
      const siguienteIndice = estadoActual.inventarioGuiado
        ? (estadoActual.pasoInventarioIndice ?? 0) + 1
        : undefined;
      const siguientePregunta =
        siguienteIndice !== undefined && siguienteIndice < GUIA_INVENTARIO_BASE.length
          ? ` ${es ? GUIA_INVENTARIO_BASE[siguienteIndice].preguntaEs : GUIA_INVENTARIO_BASE[siguienteIndice].preguntaEn}`
          : '';
      return {
        intent: 'inventario_agotado',
        respuesta:
          (es
            ? `Marqué "${itemNombre}" como agotado (0 en stock) y te sugiero añadirlo a tu lista de compras.`
            : `Marked "${itemNombre}" as out of stock (0) and suggest adding it to your shopping list.`) +
          siguientePregunta,
        alertas,
        sugerencias: es
          ? ['Lista de compras', 'Inventario', 'Ya']
          : ['Shopping list', 'Inventory', 'Done'],
        accionesCliente: [{ type: 'inventory_out_of_stock', itemNombre }],
        siguienteEstadoFlujo:
          siguienteIndice !== undefined && siguienteIndice < GUIA_INVENTARIO_BASE.length
            ? { inventarioGuiado: true, pasoInventarioIndice: siguienteIndice }
            : {},
      };
    }
  }

  // 5) Lista de compras
  if (/\b(lista de compras|que comprar|shopping list|restock|reponer)\b/.test(norm)) {
    const bajos = ctx.inventario.filter((i) => i.stockActual <= i.stockMinimo);
    if (bajos.length === 0 && ctx.inventario.length === 0) {
      const primera = GUIA_INVENTARIO_BASE[0];
      return {
        intent: 'lista_compras_vacia',
        respuesta: es
          ? `Tu inventario aún está vacío, así que no tengo faltantes registrados. Empecemos: ${primera.preguntaEs}`
          : `Your inventory is still empty. Let’s start: ${primera.preguntaEn}`,
        alertas,
        sugerencias: es ? ['Agrega 20 agujas 3RL', 'Ya'] : ['Add 20 3RL needles', 'Done'],
        accionesCliente: [],
        siguienteEstadoFlujo: { inventarioGuiado: true, pasoInventarioIndice: 0 },
      };
    }
    if (bajos.length === 0) {
      return {
        intent: 'lista_compras_ok',
        respuesta: es
          ? 'Tu inventario está completo por encima del mínimo. No necesitas comprar insumos por ahora.'
          : 'All inventory items are above minimum stock. Nothing to buy right now.',
        alertas,
        sugerencias: sugerenciasBase(idioma).slice(0, 4),
        accionesCliente: [],
        siguienteEstadoFlujo: {},
      };
    }
    const detalle = bajos
      .slice(0, 8)
      .map((i) => {
        const sugerido = Math.max(1, i.stockMinimo * 2 - i.stockActual);
        return `• ${i.nombre} (${i.stockActual}/${i.stockMinimo} ${i.unidad || ''} → ${es ? 'pedir' : 'order'} ${sugerido})`;
      })
      .join('\n');
    return {
      intent: 'lista_compras',
      respuesta: es
        ? `Lista de compras sugerida (${bajos.length}):\n${detalle}`
        : `Suggested shopping list (${bajos.length}):\n${detalle}`,
      alertas,
      sugerencias: es ? ['Inventario', 'Recordatorios'] : ['Inventory', 'Reminders'],
      accionesCliente: [{ type: 'navigate', vista: 'inventario' }],
      siguienteEstadoFlujo: {},
    };
  }

  // 6) Consulta general de inventario (incluye inicio de flujo guiado si está vacío/incompleto)
  if (/\b(inventario|que tengo|inventory|stock|supplies)\b/.test(norm)) {
    const bajos = ctx.inventario.filter((i) => i.stockActual <= i.stockMinimo);
    if (ctx.inventario.length < 3) {
      const idxFaltante = GUIA_INVENTARIO_BASE.findIndex(
        (g) => !ctx.inventario.some((i) => normalizar(i.nombre).includes(g.clave)),
      );
      const idx = idxFaltante >= 0 ? idxFaltante : 0;
      const g = GUIA_INVENTARIO_BASE[idx];
      return {
        intent: 'inventario_guia_inicio',
        respuesta: es
          ? `Tienes ${ctx.inventario.length} insumos registrados. Hagamos un chequeo rápido (di "ya" cuando quieras parar). ${g.preguntaEs}`
          : `You have ${ctx.inventario.length} items recorded. Let’s do a quick check (say "done" anytime). ${g.preguntaEn}`,
        alertas,
        sugerencias: es
          ? ['Agrega 20 agujas 3RL', 'No tengo agujas 3RL', 'Ya']
          : ['Add 20 3RL needles', 'Out of 3RL needles', 'Done'],
        accionesCliente: [],
        siguienteEstadoFlujo: { inventarioGuiado: true, pasoInventarioIndice: idx },
      };
    }
    const muestra = ctx.inventario
      .slice(0, 6)
      .map((i) => `• ${i.nombre}: ${i.stockActual} ${i.unidad || ''}`)
      .join('\n');
    const aviso =
      bajos.length > 0
        ? es
          ? `\n\n⚠️ ${bajos.length} con stock bajo. Di "lista de compras" para ver sugerencias.`
          : `\n\n⚠️ ${bajos.length} low-stock items. Say "shopping list" for suggestions.`
        : es
          ? '\n\nTodo está por encima del stock mínimo.'
          : '\n\nEverything is above minimum stock.';
    return {
      intent: 'inventario_resumen',
      respuesta:
        (es
          ? `Tienes ${ctx.inventario.length} insumos en inventario:\n${muestra}`
          : `You have ${ctx.inventario.length} inventory items:\n${muestra}`) + aviso,
      alertas,
      sugerencias: es ? ['Lista de compras', 'Agrega 10 agujas 5RL'] : ['Shopping list', 'Add 10 5RL needles'],
      accionesCliente: [],
      siguienteEstadoFlujo: {},
    };
  }

  // 7) Backup
  if (/\b(backup|respaldo|copia de seguridad)\b/.test(norm)) {
    const dias = ctx.diasDesdeBackup;
    const msg =
      dias === null
        ? es
          ? 'No encuentro registro de un backup manual aún. Te abro la sección Backup para descargarlo.'
          : 'No manual backup recorded yet. Opening Backup so you can export it.'
        : dias > 7
          ? es
            ? `Tu último backup fue hace ${dias} días (recomendado cada 7). Te llevo a Backup.`
            : `Your last backup was ${dias} days ago (recommended every 7). Opening Backup.`
          : es
            ? `Tu último backup fue hace ${dias} ${dias === 1 ? 'día' : 'días'}. Estás al día.`
            : `Your last backup was ${dias} ${dias === 1 ? 'day' : 'days'} ago. You are up to date.`;
    return {
      intent: 'backup',
      respuesta: msg,
      alertas,
      sugerencias: sugerenciasBase(idioma).slice(0, 4),
      accionesCliente: dias === null || dias > 7 ? [{ type: 'navigate', vista: 'backup' }] : [],
      siguienteEstadoFlujo: {},
    };
  }

  // 8) Citas / sesiones de hoy
  if (/\b(citas?|sesiones?|agenda|appointments?|sessions?)\b/.test(norm) && /\b(hoy|today)\b/.test(norm)) {
    const hoy = ctx.sesiones.filter(
      (s) => s.fecha === ctx.hoyIso && !esCancelada(s),
    );
    if (hoy.length === 0) {
      return {
        intent: 'citas_hoy_vacio',
        respuesta: es
          ? 'No tienes citas agendadas para hoy. Puedes revisar "recordatorios" o "siguiente paso".'
          : 'You have no appointments scheduled for today. Check "reminders" or "next step".',
        alertas,
        sugerencias: es ? ['Recordatorios', 'Siguiente paso', 'Inventario'] : ['Reminders', 'Next step', 'Inventory'],
        accionesCliente: [],
        siguienteEstadoFlujo: {},
      };
    }
    const lista = hoy
      .slice(0, 6)
      .map(
        (s) =>
          `• ${s.hora ? `${s.hora} · ` : ''}${s.clienteNombre} — ${s.zona || (es ? 'zona por definir' : 'area TBD')} (${s.estado})`,
      )
      .join('\n');
    return {
      intent: 'citas_hoy',
      respuesta: es
        ? `Citas de hoy (${hoy.length}):\n${lista}`
        : `Today’s appointments (${hoy.length}):\n${lista}`,
      alertas,
      sugerencias: es ? ['Modo sesión', 'Incongruencias', 'Recordatorios'] : ['Session mode', 'Incongruences', 'Reminders'],
      accionesCliente: [{ type: 'navigate', vista: 'agenda' }],
      siguienteEstadoFlujo: {},
    };
  }

  // 9) Presupuestos pendientes
  if (/\b(presupuestos?|cotizacion(?:es)?|quotes?|budgets?)\b/.test(norm)) {
    const pend = ctx.sesiones.filter(
      (s) => !esCancelada(s) && !esFinalizada(s) && (!s.montoAcordado || s.montoAcordado <= 0),
    );
    if (pend.length === 0) {
      return {
        intent: 'presupuestos_ok',
        respuesta: es
          ? 'Todas tus sesiones activas tienen un presupuesto acordado.'
          : 'All active sessions have an agreed budget.',
        alertas,
        sugerencias: sugerenciasBase(idioma).slice(0, 4),
        accionesCliente: [],
        siguienteEstadoFlujo: {},
      };
    }
    const lista = pend
      .slice(0, 6)
      .map(
        (s) =>
          `• ${s.clienteNombre} (${s.fecha || s.id})${s.presupuestoEstimado ? ` · est. ${s.presupuestoEstimado}` : ''}`,
      )
      .join('\n');
    return {
      intent: 'presupuestos_pendientes',
      respuesta: es
        ? `Sesiones sin presupuesto acordado (${pend.length}):\n${lista}`
        : `Sessions pending budget (${pend.length}):\n${lista}`,
      alertas,
      sugerencias: es ? ['Sesiones', 'Recordatorios'] : ['Sessions', 'Reminders'],
      accionesCliente: [{ type: 'navigate', vista: 'sesiones' }],
      siguienteEstadoFlujo: {},
    };
  }

  // 10) Retoques
  if (/\b(retoques?|touch-?ups?)\b/.test(norm)) {
    const ret = ctx.sesiones.filter((s) => !esCancelada(s) && Boolean(s.fechaRetoque));
    if (ret.length === 0) {
      return {
        intent: 'retoques_vacio',
        respuesta: es
          ? 'No tienes retoques registrados actualmente.'
          : 'You have no touch-ups scheduled right now.',
        alertas,
        sugerencias: sugerenciasBase(idioma).slice(0, 4),
        accionesCliente: [],
        siguienteEstadoFlujo: {},
      };
    }
    const lista = ret
      .slice(0, 6)
      .map((s) => `• ${s.clienteNombre} — ${s.fechaRetoque}`)
      .join('\n');
    return {
      intent: 'retoques',
      respuesta: es
        ? `Retoques registrados (${ret.length}):\n${lista}`
        : `Scheduled touch-ups (${ret.length}):\n${lista}`,
      alertas,
      sugerencias: sugerenciasBase(idioma).slice(0, 4),
      accionesCliente: [{ type: 'navigate', vista: 'agenda' }],
      siguienteEstadoFlujo: {},
    };
  }

  // 11) Incongruencias / sesión diagnóstica
  if (/\b(incongruencias?|consistencia|sesion diagnostica|diagnostic session|incongruences?)\b/.test(norm)) {
    const inc = ctx.sesiones.filter((s) => !esCancelada(s) && esIncongruencia(s));
    if (inc.length === 0) {
      return {
        intent: 'incongruencias_ok',
        respuesta: es
          ? 'No hay sesiones activas con incongruencias registradas.'
          : 'There are no active sessions flagged with incongruences.',
        alertas,
        sugerencias: sugerenciasBase(idioma).slice(0, 4),
        accionesCliente: [],
        siguienteEstadoFlujo: {},
      };
    }
    const lista = inc
      .slice(0, 6)
      .map(
        (s) =>
          `• ${s.clienteNombre} (${s.consistencia || (es ? 'revisar' : 'review')}) — ${es ? 'considerar sesión diagnóstica breve' : 'consider a short diagnostic session'}`,
      )
      .join('\n');
    return {
      intent: 'incongruencias',
      respuesta: es
        ? `Detecté ${inc.length} ${inc.length === 1 ? 'caso' : 'casos'} con incongruencia:\n${lista}`
        : `Found ${inc.length} incongruence ${inc.length === 1 ? 'case' : 'cases'}:\n${lista}`,
      alertas,
      sugerencias: es ? ['Siguiente paso', 'Recordatorios'] : ['Next step', 'Reminders'],
      accionesCliente: [{ type: 'navigate', vista: 'sesiones', sesionId: inc[0].id }],
      siguienteEstadoFlujo: {},
    };
  }

  // 12) Arquetipo de [nombre] o Pinterest
  const mArq = norm.match(/\b(?:arquetipo de|archetype of|pinterest de|pinterest)\s*(.*)$/);
  if (mArq || norm.includes('arquetipo') || norm.includes('archetype')) {
    const busqueda = (mArq?.[1] ?? '')
      .replace(/\b(el|la|de|del|the|of)\b/g, '')
      .trim();

    let sesionMatch: SesionResumenAsistente | undefined;
    if (busqueda) {
      sesionMatch = ctx.sesiones.find(
        (s) =>
          normalizar(s.clienteNombre).includes(busqueda) &&
          s.arquetipo &&
          s.arquetipo !== 'No definido',
      );
      if (!sesionMatch) {
        sesionMatch = ctx.sesiones.find((s) =>
          normalizar(s.clienteNombre).includes(busqueda),
        );
      }
    } else {
      sesionMatch = ctx.sesiones.find(
        (s) => s.arquetipo && s.arquetipo !== 'No definido' && !esCancelada(s),
      );
    }

    const arqDirecto =
      buscarArquetipoPorTexto(norm) ??
      (sesionMatch?.arquetipo
        ? buscarArquetipoPorTexto(normalizar(sesionMatch.arquetipo))
        : null);

    if (arqDirecto) {
      const kw = (es ? arqDirecto.pinterestEs : arqDirecto.pinterestEn).join(' · ');
      const header = sesionMatch
        ? es
          ? `${sesionMatch.clienteNombre} → Arquetipo: ${arqDirecto.nombre}`
          : `${sesionMatch.clienteNombre} → Archetype: ${arqDirecto.nombre}`
        : es
          ? `Arquetipo: ${arqDirecto.nombre}`
          : `Archetype: ${arqDirecto.nombre}`;
      const estilo = sesionMatch?.estiloRecomendado || arqDirecto.estilo;
      const tamano = sesionMatch?.tamanoRecomendado || arqDirecto.tamano;
      const sesionesRec = sesionMatch?.sesionesRecomendadas || arqDirecto.sesiones;
      const presupuesto = sesionMatch?.presupuestoEstimado || arqDirecto.presupuesto;
      return {
        intent: 'arquetipo_detalle',
        respuesta: es
          ? `${header}\n• Estilo: ${estilo}\n• Referencia: ${arqDirecto.tradicion}\n• Etapa: ${arqDirecto.etapa}\n• Guía: ${arqDirecto.narrativaEs}\n• Tamaño / sesiones / est.: ${tamano} · ${sesionesRec} · ${presupuesto}\n• Pinterest: ${kw}`
          : `${header}\n• Style: ${estilo}\n• Reference: ${arqDirecto.tradicion}\n• Stage: ${arqDirecto.etapa}\n• Guide: ${arqDirecto.narrativaEn}\n• Size / sessions / est.: ${tamano} · ${sesionesRec} · ${presupuesto}\n• Pinterest: ${kw}`,
        alertas,
        sugerencias: es ? ['Incongruencias', 'Citas hoy'] : ['Incongruences', 'Today’s appointments'],
        accionesCliente: sesionMatch
          ? [{ type: 'navigate', vista: 'sesiones', sesionId: sesionMatch.id }]
          : [],
        siguienteEstadoFlujo: {},
      };
    }

    return {
      intent: 'arquetipo_no_encontrado',
      respuesta: es
        ? 'No encontré ese cliente o arquetipo con ritual completado. Prueba con: "arquetipo de [nombre]" o pregunta por Estructuralista, Alquimista, Centinela, Nómada, Ancla u Observador.'
        : 'I couldn’t find that client or archetype. Try "archetype of [name]" or ask for Estructuralista, Alquimista, Centinela, Nómada, Ancla, or Observador.',
      alertas,
      sugerencias: es
        ? ['Pinterest Alquimista', 'Pinterest Estructuralista', 'Incongruencias']
        : ['Pinterest Alquimista', 'Pinterest Estructuralista', 'Incongruences'],
      accionesCliente: [],
      siguienteEstadoFlujo: {},
    };
  }

  // 13) Estadísticas / cuánto gané
  if (/\b(cuanto gane|ganancias?|ingresos?|estadisticas?|revenue|earnings?|stats?)\b/.test(norm)) {
    const finalizadas = ctx.sesiones.filter(esFinalizada);
    const total = finalizadas.reduce(
      (acc, s) => acc + (typeof s.montoAcordado === 'number' && Number.isFinite(s.montoAcordado) ? s.montoAcordado : 0),
      0,
    );
    const activas = ctx.sesiones.filter((s) => !esCancelada(s) && !esFinalizada(s)).length;
    const promedio = finalizadas.length > 0 ? Math.round(total / finalizadas.length) : 0;
    return {
      intent: 'estadisticas',
      respuesta: es
        ? `Resumen rápido del estudio:\n• Ingresos registrados (finalizadas): $${total.toFixed(0)}\n• Sesiones finalizadas: ${finalizadas.length} (promedio $${promedio})\n• Sesiones activas/pendientes: ${activas}\n• Clientes registrados: ${ctx.clientes.length}`
        : `Studio quick summary:\n• Recorded revenue (completed): $${total.toFixed(0)}\n• Completed sessions: ${finalizadas.length} (avg $${promedio})\n• Active/pending sessions: ${activas}\n• Registered clients: ${ctx.clientes.length}`,
      alertas,
      sugerencias: es ? ['Finanzas', 'Recordatorios', 'Siguiente paso'] : ['Finance', 'Reminders', 'Next step'],
      accionesCliente: [{ type: 'navigate', vista: 'finanzas' }],
      siguienteEstadoFlujo: {},
    };
  }

  // 14) Modo sesión
  if (/\b(modo sesion|session mode)\b/.test(norm)) {
    const hoy = ctx.sesiones.find(
      (s) => s.fecha === ctx.hoyIso && !esCancelada(s) && !esFinalizada(s),
    );
    const proxima =
      hoy ??
      ctx.sesiones.find((s) => !esCancelada(s) && !esFinalizada(s));
    return {
      intent: 'modo_sesion',
      respuesta: proxima
        ? es
          ? `Abriendo la sesión de ${proxima.clienteNombre} (${proxima.fecha || proxima.id}) para que puedas iniciar o revisar sus pasos.`
          : `Opening ${proxima.clienteNombre}’s session (${proxima.fecha || proxima.id}) so you can start or review its steps.`
        : es
          ? 'No tienes sesiones activas por abrir ahora. Te llevo a Sesiones.'
          : 'No active sessions to open right now. Taking you to Sessions.',
      alertas,
      sugerencias: es ? ['Citas hoy', 'Inventario'] : ['Today’s appointments', 'Inventory'],
      accionesCliente: [
        {
          type: 'navigate',
          vista: 'sesiones',
          ...(proxima ? { sesionId: proxima.id } : {}),
        },
      ],
      siguienteEstadoFlujo: {},
    };
  }

  // 15) Siguiente paso
  if (/\b(siguiente paso|que sigue|que hago|next step|what now)\b/.test(norm)) {
    if (alertas.length === 0) {
      return {
        intent: 'siguiente_paso_libre',
        respuesta: es
          ? 'Todo está en orden hoy. Puedes revisar tu agenda o actualizar el inventario si hace falta.'
          : 'Everything looks clear today. You can review your calendar or update inventory if needed.',
        alertas: [],
        sugerencias: sugerenciasBase(idioma).slice(0, 4),
        accionesCliente: [],
        siguienteEstadoFlujo: {},
      };
    }
    const primera = alertas[0];
    const vistaMap: Record<AlertaAsistente['tipo'], AccionClienteAsistente> = {
      backup: { type: 'navigate', vista: 'backup' },
      cita_hoy: { type: 'navigate', vista: 'agenda' },
      incongruencia: { type: 'navigate', vista: 'sesiones' },
      presupuesto: { type: 'navigate', vista: 'sesiones' },
      incompleta: { type: 'navigate', vista: 'sesiones' },
      retoque: { type: 'navigate', vista: 'agenda' },
      inventario: { type: 'navigate', vista: 'inventario' },
    };
    return {
      intent: 'siguiente_paso',
      respuesta: es
        ? `Tu prioridad sugerida: ${primera.mensaje} (${alertas.length} alerta${alertas.length === 1 ? '' : 's'} en total).`
        : `Suggested priority: ${primera.mensaje} (${alertas.length} total alert${alertas.length === 1 ? '' : 's'}).`,
      alertas,
      sugerencias: es ? ['Recordatorios', 'Modo sesión', 'Lista de compras'] : ['Reminders', 'Session mode', 'Shopping list'],
      accionesCliente: [vistaMap[primera.tipo]],
      siguienteEstadoFlujo: {},
    };
  }

  // 16) Recordatorios / pendientes / alertas
  if (/\b(recordatorios?|pendientes?|alertas?|reminders?|alerts?)\b/.test(norm)) {
    if (alertas.length === 0) {
      return {
        intent: 'recordatorios_ok',
        respuesta: es
          ? 'No tienes alertas pendientes: backup al día, sin incongruencias ni insumos agotados.'
          : 'No pending alerts: backups are current, no incongruences, and no low stock.',
        alertas: [],
        sugerencias: sugerenciasBase(idioma).slice(0, 4),
        accionesCliente: [],
        siguienteEstadoFlujo: {},
      };
    }
    const lista = alertas.map((a) => `• ${a.mensaje}`).join('\n');
    return {
      intent: 'recordatorios',
      respuesta: es
        ? `Pendientes del estudio (${alertas.length}):\n${lista}`
        : `Studio alerts (${alertas.length}):\n${lista}`,
      alertas,
      sugerencias: es ? ['Siguiente paso', 'Lista de compras', 'Citas hoy'] : ['Next step', 'Shopping list', 'Today’s appointments'],
      accionesCliente: [],
      siguienteEstadoFlujo: {},
    };
  }

  // 17) Saludo contextual
  if (/^(hola|buenos dias|buenas tardes|buenas noches|hello|hi|good morning|good afternoon)\b/.test(norm)) {
    const nombre = ctx.artistaNombre || (es ? 'tatuador' : 'artist');
    const resumen =
      alertas.length > 0
        ? es
          ? `Tienes ${alertas.length} ${alertas.length === 1 ? 'recordatorio' : 'recordatorios'}:\n${alertas.slice(0, 4).map((a) => `• ${a.mensaje}`).join('\n')}`
          : `You have ${alertas.length} ${alertas.length === 1 ? 'reminder' : 'reminders'}:\n${alertas.slice(0, 4).map((a) => `• ${a.mensaje}`).join('\n')}`
        : es
          ? 'Todo luce al día hoy. ¿Con qué empezamos?'
          : 'Everything looks up to date today. Where shall we start?';
    return {
      intent: 'saludo',
      respuesta: es
        ? `Buenos días, ${nombre}. ${resumen}`
        : `Good day, ${nombre}. ${resumen}`,
      alertas,
      sugerencias: sugerenciasBase(idioma).slice(0, 5),
      accionesCliente: [],
      siguienteEstadoFlujo: {},
    };
  }

  // 18) Ayuda / comando desconocido
  return {
    intent: 'ayuda',
    respuesta: es
      ? `No entendí "${textoRaw.slice(0, 60)}". Comandos disponibles:\n• Inventario: "inventario", "agrega 20 agujas 3RL", "no tengo tinta negra", "lista de compras"\n• Agenda y alertas: "recordatorios", "citas hoy", "backup", "presupuestos", "retoques"\n• Arquetipos: "arquetipo de [nombre]", "pinterest [arquetipo]"\n• Flujo: "incongruencias", "modo sesión", "siguiente paso"\n• Finanzas: "¿cuánto gané?"`
      : `I didn’t understand "${textoRaw.slice(0, 60)}". Available commands:\n• Inventory: "inventory", "add 20 3RL needles", "out of black ink", "shopping list"\n• Schedule & alerts: "reminders", "today’s appointments", "backup", "budgets", "touch-ups"\n• Archetypes: "archetype of [name]", "pinterest [archetype]"\n• Workflow: "incongruences", "session mode", "next step"\n• Finance: "how much did I earn?"`,
    alertas,
    sugerencias: sugerenciasBase(idioma),
    accionesCliente: [],
    siguienteEstadoFlujo: {},
  };
}
