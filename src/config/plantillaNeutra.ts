import {
  BRAND_CONFIG,
  aplicarTemaMarcaEnDocumento,
  type BrandConfig,
  type BrandPaletteConfig,
  type BrandSocialConfig,
} from './marca';
import type {
  CatalogoServiciosEstudio,
  CategoriaServicioConfig,
  ServicioEstudioItem,
} from '../data/serviciosEstudio';
import type { PerfilEstudio } from '../types/dinky';

export type VerticalPlantillaId = 'neutra' | 'unas' | 'barberia' | 'estetica';

export interface OpcionesPlantillaMarca {
  /** Nombre corto del nuevo negocio o estudio (por defecto: "MI ESTUDIO"). */
  nombreCorto?: string;
  /** Subtítulo breve debajo del nombre (por defecto: "Servicios Profesionales"). */
  subtitulo?: string;
  /** Ciudad base del negocio (por defecto: ""). */
  ciudad?: string;
  /** Correo oficial de contacto y responsable legal (por defecto: "contacto@ejemplo.com"). */
  correoContacto?: string;
  /** Ruta o URL del nuevo logotipo (por defecto: "" para evitar heredar el logo de DINKY). */
  logoUrl?: string;
  /** Ruta o URL del manual del negocio si existe (por defecto: ""). */
  manualUrl?: string;
  /** Frase breve para pie de página. */
  eslogan?: string;
  /** Redes sociales del nuevo estudio (por defecto vacías). */
  redesSociales?: Partial<BrandSocialConfig>;
  /** Ajustes parciales sobre la paleta neutra por defecto. */
  paleta?: Partial<BrandPaletteConfig>;
  /** Etiqueta de actualización legal (ej. "Enero de 2027"). */
  fechaActualizacionLegal?: string;
  /** Nombre de la disciplina para textos legales genéricos (ej. "tatuajes", "uñas", "barbería"). */
  disciplina?: string;
}

export interface OpcionesCatalogoNeutro {
  categorias?: readonly CategoriaServicioConfig[];
  ciudad?: string;
  redesSociales?: Partial<BrandSocialConfig>;
  notaPreciosBcv?: string;
  notaGarantia?: string;
  /** Si es true, agrega 2 servicios de ejemplo genéricos sin flyers personales. Por defecto: false. */
  incluirEjemplos?: boolean;
}

export interface OpcionesResetPlantilla extends OpcionesPlantillaMarca {
  categorias?: readonly CategoriaServicioConfig[];
  incluirEjemplosCatalogo?: boolean;
  /** Si es true y hay DOM disponible, aplica inmediatamente los tokens CSS y metadatos en document. */
  aplicarEnDocumento?: boolean;
  /** Vertical preconfigurada opcional (si no se indica, usa "neutra"). */
  vertical?: VerticalPlantillaId;
}

export interface BundlePlantillaEstudio {
  id: VerticalPlantillaId;
  marca: BrandConfig;
  categorias: CategoriaServicioConfig[];
  catalogo: CatalogoServiciosEstudio;
  perfil: PerfilEstudio;
}

/**
 * Paleta neutra por defecto compatible con todos los tokens CSS de src/index.css.
 * No incluye acentos personales de ningún estudio específico.
 */
export const PALETA_NEUTRA_DEFAULT: BrandPaletteConfig = {
  fondoOscuro: '#18181B',
  superficieOscura: '#27272A',
  papel: '#E7E5E4',
  papelClaro: '#F5F5F4',
  tinta: '#18181B',
  tintaSuave: '#52525B',
  textoClaro: '#FAFAFA',
  textoSuave: '#A1A1AA',
  bordeMetal: '#71717A',
  acento: '#52525B',
  acentoOscuro: '#3F3F46',
  cobre: '#78716C',
  dorado: '#A8A29E',
  tintaAcento: '#44403C',
  focoOscuro: '#E4E4E7',
  focoClaro: '#27272A',
  error: '#991B1B',
  exito: '#166534',
  advertencia: '#92400E',
  info: '#1D4E89',
};

/**
 * Categorías genéricas agnósticas de vertical (sin terminología de tatuaje).
 */
export const CATEGORIAS_NEUTRAS_DEFAULT: readonly CategoriaServicioConfig[] = [
  { id: 'servicios', nombre: 'Servicios', orden: 0, activa: true },
  { id: 'paquetes', nombre: 'Paquetes', orden: 1, activa: true },
  { id: 'promociones', nombre: 'Promociones', orden: 2, activa: true },
  { id: 'personalizado', nombre: 'Personalizado', orden: 3, activa: true },
];

function generarPrefijoArchivo(nombreCorto: string): string {
  return (
    nombreCorto
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'Estudio'
  );
}

function generarSlugInvitacion(nombreCorto: string): string {
  return (
    nombreCorto
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'estudio'
  );
}

/**
 * Construye una configuración de marca completamente neutra y libre de textos,
 * correos, redes, logos o flyers de DINKY.
 */
export function crearConfigMarcaNeutra(
  opciones: OpcionesPlantillaMarca = {},
): BrandConfig {
  const nombreCorto = (opciones.nombreCorto ?? 'MI ESTUDIO').trim() || 'MI ESTUDIO';
  const subtitulo = (opciones.subtitulo ?? 'Servicios Profesionales').trim();
  const nombreEstudio = subtitulo ? `${nombreCorto} ${subtitulo}` : nombreCorto;
  const nombreCompleto = subtitulo ? `${nombreCorto} — ${subtitulo}` : nombreCorto;
  const correoContacto = (opciones.correoContacto ?? 'contacto@ejemplo.com').trim();
  const ciudad = (opciones.ciudad ?? '').trim();
  const disciplina = (opciones.disciplina ?? 'servicios del estudio').trim();
  const fechaActualizacion = (opciones.fechaActualizacionLegal ?? '2026').trim();

  const paleta: BrandPaletteConfig = {
    ...PALETA_NEUTRA_DEFAULT,
    ...(opciones.paleta ?? {}),
  };

  return {
    nombreCorto,
    subtitulo,
    nombreEstudio,
    nombreCompleto,
    prefijoArchivo: generarPrefijoArchivo(nombreCorto),
    slugInvitacion: generarSlugInvitacion(nombreCorto),
    manualUrl: (opciones.manualUrl ?? '').trim(),
    descripcionMeta: `Sistema de gestión y agenda de ${nombreEstudio} para clientes, servicios y seguimiento de citas.`,
    eslogan:
      opciones.eslogan?.trim() ||
      'Un espacio claro y organizado para acompañar tu próxima cita.',
    logoUrl: (opciones.logoUrl ?? '').trim(),
    logoAlt: `Logo ${nombreEstudio}`,
    ciudad,
    correoContacto,
    redesSociales: {
      instagram: (opciones.redesSociales?.instagram ?? '').trim(),
      autorHandle: (opciones.redesSociales?.autorHandle ?? '').trim(),
      whatsapp: (opciones.redesSociales?.whatsapp ?? '').trim(),
    },
    paleta,
    bienvenida: {
      saludoInicial: `Bienvenido a ${nombreCorto}.`,
      saludos: [
        'Preparando la agenda...',
        'Organizando los servicios...',
        'Listo para recibirte.',
      ],
      mensajesCarga: [
        'Cargando información...',
        'Preparando tu vista...',
        'Un momento...',
      ],
      tono: {
        guardado: 'Guardado.',
        errorGenerico: 'No se pudo completar la acción. Intenta de nuevo.',
        cargando: 'Cargando...',
        sinDatos: 'Aún no hay registros.',
        exito: 'Listo.',
      },
    },
    legal: {
      fechaActualizacion,
      privacidadSubtitulo:
        'Aquí te explicamos con claridad qué datos maneja esta aplicación, cómo se protegen y cómo ejercer control sobre ellos.',
      terminosSubtitulo: `Acuerdo sencillo sobre el uso de la herramienta digital de ${nombreCompleto}.`,
      privacidadSecciones: [
        {
          titulo: '1. Qué datos recopila la aplicación',
          parrafos: [
            'Puedes explorar el catálogo de servicios sin necesidad de crear una cuenta. Los datos que pueden registrarse según tu uso son:',
          ],
          lista: [
            {
              etiqueta: 'Preferencias locales:',
              detalle:
                'idioma, formato regional y ajustes de interfaz guardados en tu navegador.',
            },
            {
              etiqueta: 'Datos de contacto voluntarios:',
              detalle:
                'nombre, correo o teléfono únicamente si decides enviar una solicitud o agendar una cita.',
            },
            {
              etiqueta: 'Detalles del servicio:',
              detalle:
                'observaciones o preferencias que compartas voluntariamente para preparar tu cita.',
            },
          ],
        },
        {
          titulo: '2. Cómo se utilizan estos datos',
          parrafos: [
            `La información se utiliza únicamente para gestionar tus consultas, coordinar tus citas y mantener el historial de atención en ${nombreCorto}.`,
          ],
        },
        {
          titulo: '3. Privacidad frente a terceros',
          parrafos: [
            `${nombreCorto} no vende ni cede tus datos personales a terceros con fines publicitarios. Los enlaces externos solo se abren cuando tú decides pulsarlos.`,
          ],
        },
        {
          titulo: '4. Control y eliminación de datos',
          parrafos: [
            'Puedes borrar tus preferencias locales en cualquier momento desde tu navegador y solicitar la actualización o eliminación de tus registros directamente al estudio.',
          ],
        },
        {
          titulo: '5. Contacto del responsable',
          parrafos: [],
          contactoCorreo: {
            prefijo: `Para consultas sobre privacidad o eliminación de datos en ${nombreCompleto}, escribe a: `,
            asunto: `Privacidad - ${nombreCorto}`,
          },
        },
      ],
      terminosSecciones: [
        {
          titulo: '1. Propósito de la aplicación',
          parrafos: [
            `${nombreCompleto} ofrece esta plataforma para presentar su catálogo, recibir solicitudes y gestionar citas de ${disciplina}.`,
          ],
        },
        {
          titulo: '2. Uso responsable',
          parrafos: [
            'Al utilizar la aplicación y enviar solicitudes, te comprometes a proporcionar información veraz y actualizada.',
          ],
        },
        {
          titulo: '3. Información referencial',
          parrafos: [
            'Los precios, descripciones y tiempos mostrados son orientativos y quedan sujetos a confirmación final según evaluación previa.',
          ],
        },
        {
          titulo: '4. Citas y condiciones',
          parrafos: [
            `Las fechas tentativas, apartados y cambios de horario se acuerdan directamente con ${nombreCorto}.`,
          ],
        },
        {
          titulo: '5. Cambios y contacto',
          parrafos: [],
          contactoCorreo: {
            prefijo: `Para dudas sobre estos términos, puedes escribir a `,
            asunto: `Términos - ${nombreCorto}`,
          },
        },
      ],
      consentimientoFormulario: `Autorizo a ${nombreEstudio} a recopilar y tratar mis datos personales con la única finalidad de gestionar mi cita y el historial de atención. Puedo solicitar el acceso, rectificación o eliminación de mis datos escribiendo a ${correoContacto}. Al marcar esta casilla confirmo que he leído y acepto esta política.`,
    },
  };
}

function crearServiciosEjemploNeutros(categoriaPrincipal: string): ServicioEstudioItem[] {
  return [
    {
      id: 'servicio_base',
      categoria: categoriaPrincipal,
      codigo: 'SERV 01',
      titulo: 'Servicio principal',
      subtitulo: 'Descripción breve del servicio estándar',
      destacado: true,
      activo: true,
      precioEtiqueta: '$20',
      precioUsd: 20,
      explicacionCliente:
        'Describe aquí qué incluye este servicio, su duración aproximada y para quién está pensado.',
      incluyeCliente: [
        'Atención personalizada en cita programada',
        'Insumos profesionales incluidos',
        'Recomendaciones de cuidado posterior',
      ],
      condicionesCliente: 'Sujeto a disponibilidad de agenda. Consulta políticas de reprogramación.',
      guiaTatuador: 'Nota interna del profesional: define tiempos, materiales y criterios de cobro.',
      checklistTatuador: [
        'Confirmar disponibilidad en agenda',
        'Preparar estación e insumos',
        'Confirmar método de pago al cierre',
      ],
      mensajeWhatsApp: 'HOLA + SERVICIO PRINCIPAL + FECHA PREFERIDA',
      variables: [
        { clave: 'precioUsd', etiqueta: 'Precio referencial', valor: '$20', placeholder: '$20' },
        { clave: 'duracion', etiqueta: 'Duración estimada', valor: '60 min', placeholder: '60 min' },
      ],
    },
    {
      id: 'servicio_personalizado',
      categoria: 'personalizado',
      codigo: 'CUSTOM',
      titulo: 'Servicio personalizado',
      subtitulo: 'Evaluación previa y presupuesto a medida',
      activo: true,
      precioEtiqueta: 'Cotización según requerimiento',
      explicacionCliente:
        'Opción pensada para solicitudes especiales que requieren revisión previa antes de confirmar precio y duración.',
      incluyeCliente: [
        'Evaluación previa',
        'Presupuesto personalizado',
        'Agenda coordinada según complejidad',
      ],
      condicionesCliente: 'El valor final se confirma tras evaluar los requerimientos.',
      guiaTatuador: 'Documenta el alcance, insumos extra y abono mínimo antes de confirmar.',
      checklistTatuador: [
        'Solicitar referencias o detalle previo',
        'Confirmar precio y duración estimada',
      ],
      mensajeWhatsApp: 'CONSULTA + SERVICIO PERSONALIZADO',
      variables: [
        { clave: 'apartado', etiqueta: 'Apartado', valor: 'Según evaluación', placeholder: 'Según evaluación' },
      ],
    },
  ];
}

/**
 * Construye un catálogo neutro sin flyers personales ni textos de DINKY.
 * Por defecto devuelve `servicios: []` para iniciar desde cero.
 */
export function crearCatalogoServiciosNeutro(
  opciones: OpcionesCatalogoNeutro = {},
): CatalogoServiciosEstudio {
  const categoriasBase =
    opciones.categorias && opciones.categorias.length > 0
      ? opciones.categorias
      : CATEGORIAS_NEUTRAS_DEFAULT;
  const categorias = categoriasBase.map((c, idx) => ({
    ...c,
    orden: c.orden ?? idx,
    activa: c.activa !== false,
  }));
  const categoriaPrincipal = categorias[0]?.id ?? 'servicios';

  return {
    actualizadoEn: '',
    tasaBcvPublica: 0,
    categorias,
    condicionesGenerales: {
      notaPreciosBcv:
        opciones.notaPreciosBcv ??
        'Precios referenciales sujetos a confirmación según disponibilidad.',
      notaGarantia:
        opciones.notaGarantia ??
        'Consulta métodos de pago, apartado de cita y condiciones por nuestros canales oficiales.',
      whatsappPublico: (opciones.redesSociales?.whatsapp ?? '').trim(),
      instagramPublico: (opciones.redesSociales?.instagram ?? '').trim(),
      autorHandle: (opciones.redesSociales?.autorHandle ?? '').trim(),
      ciudad: (opciones.ciudad ?? '').trim(),
    },
    servicios: opciones.incluirEjemplos
      ? crearServiciosEjemploNeutros(categoriaPrincipal)
      : [],
  };
}

/**
 * Construye un perfil de estudio limpio sin datos personales de DINKY.
 */
export function crearPerfilEstudioNeutro(
  opciones: Partial<PerfilEstudio> = {},
): PerfilEstudio {
  return {
    nombreTatuador: opciones.nombreTatuador ?? '',
    telefono: opciones.telefono ?? '',
    correo: opciones.correo ?? '',
    instagram: opciones.instagram ?? '',
    whatsapp: opciones.whatsapp ?? '',
    direccion: opciones.direccion ?? '',
    horarios: opciones.horarios ?? '',
    donacionesActivas: opciones.donacionesActivas ?? false,
    paypalUrl: opciones.paypalUrl ?? '',
    binanceUrl: opciones.binanceUrl ?? '',
    donacionesNota: opciones.donacionesNota ?? '',
    actualizadoEn: '',
  };
}

/**
 * Plantilla neutra lista para usar como base de marca blanca en src/config/marca.ts.
 */
export const PLANTILLA_MARCA_NEUTRA: BrandConfig = crearConfigMarcaNeutra();

/**
 * Presets base de ejemplo para clonar la app hacia otras verticales.
 * Todos parten de la plantilla neutra (sin flyers, sin textos de DINKY, con paleta configurable).
 */
export const PLANTILLA_VERTICAL_EJEMPLOS: Record<
  VerticalPlantillaId,
  () => BundlePlantillaEstudio
> = {
  neutra: () => {
    const marca = crearConfigMarcaNeutra();
    const categorias = CATEGORIAS_NEUTRAS_DEFAULT.map((c) => ({ ...c }));
    return {
      id: 'neutra',
      marca,
      categorias,
      catalogo: crearCatalogoServiciosNeutro({ categorias, incluirEjemplos: false }),
      perfil: crearPerfilEstudioNeutro({ nombreTatuador: marca.nombreCorto }),
    };
  },
  unas: () => {
    const marca = crearConfigMarcaNeutra({
      nombreCorto: 'ESTUDIO UÑAS',
      subtitulo: 'Manicura y Nail Art',
      disciplina: 'manicura y cuidado de uñas',
      eslogan: 'Diseño, cuidado y detalle para tus manos y pies.',
      paleta: {
        fondoOscuro: '#24181E',
        superficieOscura: '#35242D',
        papel: '#F2E8EC',
        papelClaro: '#FCF8FA',
        tinta: '#24181E',
        tintaSuave: '#6D5460',
        textoClaro: '#FDF9FB',
        textoSuave: '#D4BFC9',
        bordeMetal: '#8E7380',
        acento: '#B45B7A',
        acentoOscuro: '#8C3E5A',
        cobre: '#C98A7A',
        dorado: '#E0A4B8',
        tintaAcento: '#6F3B50',
        focoOscuro: '#E0A4B8',
        focoClaro: '#B45B7A',
      },
    });
    const categorias: CategoriaServicioConfig[] = [
      { id: 'manicura', nombre: 'Manicura', orden: 0, activa: true },
      { id: 'pedicura', nombre: 'Pedicura', orden: 1, activa: true },
      { id: 'nail_art', nombre: 'Nail Art / Sistemas', orden: 2, activa: true },
      { id: 'personalizado', nombre: 'Mantenimiento / Retiro', orden: 3, activa: true },
    ];
    return {
      id: 'unas',
      marca,
      categorias,
      catalogo: crearCatalogoServiciosNeutro({ categorias, incluirEjemplos: true }),
      perfil: crearPerfilEstudioNeutro({ nombreTatuador: marca.nombreCorto }),
    };
  },
  barberia: () => {
    const marca = crearConfigMarcaNeutra({
      nombreCorto: 'BARBERÍA',
      subtitulo: 'Cortes y Afeitado Clásico',
      disciplina: 'barbería y cuidado masculino',
      eslogan: 'Precisión, oficio y tiempo dedicado en cada cita.',
      paleta: {
        fondoOscuro: '#121518',
        superficieOscura: '#1E242B',
        papel: '#E3DFD7',
        papelClaro: '#F3F1EC',
        tinta: '#14171A',
        tintaSuave: '#4F565E',
        textoClaro: '#F4F5F6',
        textoSuave: '#B0B8C2',
        bordeMetal: '#67717C',
        acento: '#8A5A2B',
        acentoOscuro: '#65401C',
        cobre: '#B07D4F',
        dorado: '#C99B63',
        tintaAcento: '#5A3E22',
        focoOscuro: '#C99B63',
        focoClaro: '#8A5A2B',
      },
    });
    const categorias: CategoriaServicioConfig[] = [
      { id: 'cortes', nombre: 'Cortes', orden: 0, activa: true },
      { id: 'barba', nombre: 'Barba y Afeitado', orden: 1, activa: true },
      { id: 'combos', nombre: 'Combos', orden: 2, activa: true },
      { id: 'personalizado', nombre: 'Servicios Extra', orden: 3, activa: true },
    ];
    return {
      id: 'barberia',
      marca,
      categorias,
      catalogo: crearCatalogoServiciosNeutro({ categorias, incluirEjemplos: true }),
      perfil: crearPerfilEstudioNeutro({ nombreTatuador: marca.nombreCorto }),
    };
  },
  estetica: () => {
    const marca = crearConfigMarcaNeutra({
      nombreCorto: 'ESPACIO ESTÉTICA',
      subtitulo: 'Cuidado Facial y Bienestar',
      disciplina: 'estética y bienestar',
      eslogan: 'Tratamientos pensados con calma para tu cuidado diario.',
      paleta: {
        fondoOscuro: '#16201D',
        superficieOscura: '#22312C',
        papel: '#E6ECE8',
        papelClaro: '#F4F8F6',
        tinta: '#16201D',
        tintaSuave: '#4E625B',
        textoClaro: '#F4F8F6',
        textoSuave: '#B6C7C0',
        bordeMetal: '#6E857C',
        acento: '#3B7A67',
        acentoOscuro: '#2A594B',
        cobre: '#9B8063',
        dorado: '#8CB8A8',
        tintaAcento: '#2D594B',
        focoOscuro: '#8CB8A8',
        focoClaro: '#3B7A67',
      },
    });
    const categorias: CategoriaServicioConfig[] = [
      { id: 'facial', nombre: 'Facial', orden: 0, activa: true },
      { id: 'corporal', nombre: 'Corporal', orden: 1, activa: true },
      { id: 'paquetes', nombre: 'Paquetes', orden: 2, activa: true },
      { id: 'personalizado', nombre: 'Evaluación Previa', orden: 3, activa: true },
    ];
    return {
      id: 'estetica',
      marca,
      categorias,
      catalogo: crearCatalogoServiciosNeutro({ categorias, incluirEjemplos: true }),
      perfil: crearPerfilEstudioNeutro({ nombreTatuador: marca.nombreCorto }),
    };
  },
};

/**
 * Genera el paquete completo neutro (o de una vertical preconfigurada) listo para
 * reemplazar configuraciones al clonar la aplicación.
 *
 * Es seguro y no destructivo sobre Firestore: si se pasa `aplicarEnDocumento: true`,
 * actualiza únicamente los tokens CSS, título y metadatos del documento en el navegador.
 */
export function resetearAPlantillaNeutra(
  opciones: OpcionesResetPlantilla = {},
): BundlePlantillaEstudio {
  const vertical = opciones.vertical ?? 'neutra';
  const base = PLANTILLA_VERTICAL_EJEMPLOS[vertical]();

  const tieneOverridesMarca =
    opciones.nombreCorto !== undefined ||
    opciones.subtitulo !== undefined ||
    opciones.ciudad !== undefined ||
    opciones.correoContacto !== undefined ||
    opciones.logoUrl !== undefined ||
    opciones.manualUrl !== undefined ||
    opciones.eslogan !== undefined ||
    opciones.redesSociales !== undefined ||
    opciones.paleta !== undefined ||
    opciones.fechaActualizacionLegal !== undefined ||
    opciones.disciplina !== undefined;

  const marca = tieneOverridesMarca
    ? crearConfigMarcaNeutra({
        nombreCorto: opciones.nombreCorto ?? base.marca.nombreCorto,
        subtitulo: opciones.subtitulo ?? base.marca.subtitulo,
        ciudad: opciones.ciudad ?? base.marca.ciudad,
        correoContacto: opciones.correoContacto ?? base.marca.correoContacto,
        logoUrl: opciones.logoUrl ?? base.marca.logoUrl,
        manualUrl: opciones.manualUrl ?? base.marca.manualUrl,
        eslogan: opciones.eslogan ?? base.marca.eslogan,
        redesSociales: opciones.redesSociales ?? base.marca.redesSociales,
        paleta: { ...base.marca.paleta, ...(opciones.paleta ?? {}) },
        fechaActualizacionLegal:
          opciones.fechaActualizacionLegal ?? base.marca.legal.fechaActualizacion,
        disciplina: opciones.disciplina,
      })
    : base.marca;

  const categorias = (opciones.categorias ?? base.categorias).map((c, idx) => ({
    ...c,
    orden: c.orden ?? idx,
    activa: c.activa !== false,
  }));

  const catalogo = crearCatalogoServiciosNeutro({
    categorias,
    ciudad: marca.ciudad,
    redesSociales: marca.redesSociales,
    incluirEjemplos:
      opciones.incluirEjemplosCatalogo ?? (base.catalogo.servicios.length > 0),
  });

  const perfil = crearPerfilEstudioNeutro({
    nombreTatuador: marca.nombreCorto,
    correo: marca.correoContacto,
    instagram: marca.redesSociales.instagram,
    whatsapp: marca.redesSociales.whatsapp,
  });

  if (opciones.aplicarEnDocumento && typeof document !== 'undefined') {
    aplicarTemaMarcaEnDocumento(marca);
  }

  return { id: vertical, marca, categorias, catalogo, perfil };
}

/**
 * Restaura en el documento los tokens CSS y metadatos de BRAND_CONFIG activo.
 */
export function restaurarMarcaActivaEnDocumento(): void {
  aplicarTemaMarcaEnDocumento(BRAND_CONFIG);
}
