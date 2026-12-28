export interface BrandPaletteConfig {
  fondoOscuro: string;
  superficieOscura: string;
  papel: string;
  papelClaro: string;
  tinta: string;
  tintaSuave: string;
  textoClaro: string;
  textoSuave: string;
  bordeMetal: string;
  acento: string;
  acentoOscuro: string;
  cobre: string;
  dorado: string;
  tintaAcento: string;
  focoOscuro: string;
  focoClaro: string;
  error: string;
  exito: string;
  advertencia: string;
  info: string;
}

export interface BrandSocialConfig {
  instagram: string;
  autorHandle: string;
  whatsapp: string;
}

export interface BrandLegalSection {
  titulo: string;
  parrafos: string[];
  lista?: Array<{
    etiqueta: string;
    detalle: string;
  }>;
  contactoCorreo?: {
    prefijo: string;
    asunto: string;
  };
}

export interface BrandConfig {
  /** Wordmark corto que aparece en cabeceras, sellos y cédulas (ej. "DINKY"). */
  nombreCorto: string;
  /** Subtítulo caligráfico junto al nombre corto (ej. "Tatuajes de Autor"). */
  subtitulo: string;
  /** Nombre comercial completo sin guion (ej. "DINKY Estudio de Tatuajes"). */
  nombreEstudio: string;
  /** Nombre completo para <title>, cabecera legal y documentos (ej. "DINKY — Estudio de Tatuajes"). */
  nombreCompleto: string;
  /** Prefijo para archivos exportados PNG/PDF/TXT (sin espacios ni símbolos especiales). */
  prefijoArchivo: string;
  /** Slug por defecto sugerido para enlaces y códigos de invitación. */
  slugInvitacion: string;
  /** Ruta pública al manual editorial del estudio. */
  manualUrl: string;
  /** Descripción general usada en SEO / OpenGraph. */
  descripcionMeta: string;
  /** Frase breve del pie de página. */
  eslogan: string;
  /** Ruta o URL del emblema/logo oficial sin fondo. */
  logoUrl: string;
  /** Texto alternativo del logo. */
  logoAlt: string;
  /** Ciudad base del estudio. */
  ciudad: string;
  /** Correo de contacto oficial y responsable legal. */
  correoContacto: string;
  /** Redes y canales públicos de referencia. */
  redesSociales: BrandSocialConfig;
  /** Paleta base y color de acento inyectados como variables CSS en :root. */
  paleta: BrandPaletteConfig;
  /** Textos calmados de bienvenida, carga y estado. */
  bienvenida: {
    saludoInicial: string;
    saludos: readonly string[];
    mensajesCarga: readonly string[];
    tono: {
      guardado: string;
      errorGenerico: string;
      cargando: string;
      sinDatos: string;
      exito: string;
    };
  };
  /** Textos legales generados dinámicamente a partir de los datos de marca. */
  legal: {
    fechaActualizacion: string;
    privacidadSubtitulo: string;
    terminosSubtitulo: string;
    privacidadSecciones: BrandLegalSection[];
    terminosSecciones: BrandLegalSection[];
    consentimientoFormulario: string;
  };
}

// =============================================================================
// CONFIGURACIÓN CENTRALIZADA DE MARCA (MARCA BLANCA)
// Cambia los valores de este único bloque para adaptar toda la aplicación
// a cualquier otro estudio o artista.
// =============================================================================
const NOMBRE_CORTO = 'DINKY';
const SUBTITULO = 'Tatuajes de Autor';
const NOMBRE_ESTUDIO = `${NOMBRE_CORTO} Estudio de Tatuajes`;
const NOMBRE_COMPLETO = `${NOMBRE_CORTO} — Estudio de Tatuajes`;
const CORREO_CONTACTO = 'IbrahimGomez13@gmail.com';
const CIUDAD = 'Caracas';
const LOGO_URL = '/assets/dinky-emblema.png';

export const BRAND_CONFIG: BrandConfig = {
  nombreCorto: NOMBRE_CORTO,
  subtitulo: SUBTITULO,
  nombreEstudio: NOMBRE_ESTUDIO,
  nombreCompleto: NOMBRE_COMPLETO,
  prefijoArchivo:
    NOMBRE_CORTO.trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'Estudio',
  slugInvitacion:
    NOMBRE_CORTO.trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'estudio',
  manualUrl: '/manual-dinky-edicion-autor.html',
  descripcionMeta: `Sistema interno de ${NOMBRE_ESTUDIO} para gestión de clientes, formulario de ingreso, sesiones y motor de arquetipos.`,
  eslogan:
    'Sin prisas. Un espacio informativo para acompañar tu próximo trazo.',
  logoUrl: LOGO_URL,
  logoAlt: `Logo ${NOMBRE_CORTO} ${SUBTITULO}`,
  ciudad: CIUDAD,
  correoContacto: CORREO_CONTACTO,
  redesSociales: {
    instagram: '@dinky.piercing',
    autorHandle: '@ibrahimgzb',
    whatsapp: '+58 422 044 7472',
  },
  paleta: {
    fondoOscuro: '#141517',
    superficieOscura: '#232629',
    papel: '#E6DEC8',
    papelClaro: '#F4F1EA',
    tinta: '#181818',
    tintaSuave: '#55534D',
    textoClaro: '#F5F5F3',
    textoSuave: '#B8BCC2',
    bordeMetal: '#6E7378',
    acento: '#9E2A2B',
    acentoOscuro: '#7F1D1D',
    cobre: '#C87D55',
    dorado: '#D4A373',
    tintaAcento: '#6B4E2A',
    focoOscuro: '#D4A373',
    focoClaro: '#9E2A2B',
    error: '#991B1B',
    exito: '#166534',
    advertencia: '#92400E',
    info: '#1D4E89',
  },
  bienvenida: {
    saludoInicial: `Bienvenido a ${NOMBRE_CORTO}. Tu estudio de tatuajes de autor.`,
    saludos: [
      'Preparando el transfer...',
      'Mezclando tintas...',
      'Alineando las agujas...',
      'Limpiando la mesa...',
      'El estudio está listo.',
    ],
    mensajesCarga: [
      'Preparando el transfer...',
      'Mezclando tintas...',
      'Alineando las agujas...',
      'Limpiando la mesa...',
      'Secando la piel...',
      'El mazo está listo.',
    ],
    tono: {
      guardado: 'Sellado.',
      errorGenerico: 'Algo no salió. Intenta de nuevo.',
      cargando: 'Preparando el transfer...',
      sinDatos: 'El mazo está vacío.',
      exito: 'Listo.',
    },
  },
  legal: {
    fechaActualizacion: 'Diciembre de 2026',
    privacidadSubtitulo:
      'Sin prisas y con total claridad: aquí te explicamos qué datos maneja esta aplicación, cómo se resguardan y cómo ejercer control sobre ellos.',
    terminosSubtitulo: `Un acuerdo sencillo y transparente sobre el uso de esta herramienta informativa del estudio ${NOMBRE_COMPLETO}.`,
    privacidadSecciones: [
      {
        titulo: '1. Qué datos recopila la aplicación',
        parrafos: [
          'Puedes explorar la lectura de las cuatro cartas y consultar tu arquetipo sin necesidad de crear una cuenta ni iniciar sesión. Según el uso que le des a la aplicación, los únicos datos que pueden registrarse son:',
        ],
        lista: [
          {
            etiqueta: 'Historial y preferencias locales:',
            detalle:
              'avance del recorrido, resultado de las cuatro cartas y ajustes de interfaz guardados únicamente en tu navegador mediante almacenamiento local (localStorage).',
          },
          {
            etiqueta: 'Correo electrónico o contacto voluntario:',
            detalle:
              'solo si decides ingresarlo al validar una solicitud o coordinar una cita con el estudio.',
          },
          {
            etiqueta: 'Datos de tu consulta o pieza:',
            detalle:
              'zona corporal, idea aproximada o fecha tentativa que compartas de manera voluntaria para preparar tu sesión.',
          },
        ],
      },
      {
        titulo: '2. Cómo se utilizan estos datos',
        parrafos: [
          `La información se usa exclusivamente para que la experiencia funcione con calma y continuidad: mostrarte tu resultado arquetípico, permitirte descargar tu cédula en imagen, recordar tu progreso en tu propio dispositivo y, cuando lo solicitas expresamente, ayudarte a coordinar tu cita con el estudio ${NOMBRE_CORTO}.`,
        ],
      },
      {
        titulo: '3. No compartimos tus datos con terceros',
        parrafos: [
          `${NOMBRE_CORTO} no vende, alquila ni cede tu correo electrónico, tu historial local ni los datos de tu consulta a terceros con fines comerciales, de perfilamiento o publicidad externa. Los enlaces hacia redes sociales o mensajería (como WhatsApp o Instagram) solo se abren cuando tú decides pulsarlos.`,
        ],
      },
      {
        titulo: '4. Control y eliminación de tus datos',
        parrafos: [
          'Puedes borrar tu historial y tus preferencias locales en cualquier momento eliminando los datos del sitio desde la configuración de tu navegador. Si alguna vez ingresaste tu correo para gestionar una solicitud y deseas que sea actualizado o eliminado, puedes pedirlo directamente al responsable del estudio.',
        ],
      },
      {
        titulo: '5. Contacto del responsable',
        parrafos: [],
        contactoCorreo: {
          prefijo: `Para consultas sobre privacidad, manejo de información o solicitudes de eliminación de datos, puedes escribir al responsable de ${NOMBRE_COMPLETO} en: `,
          asunto: `Privacidad - ${NOMBRE_CORTO} Estudio`,
        },
      },
    ],
    terminosSecciones: [
      {
        titulo: '1. Propósito de la aplicación',
        parrafos: [
          `${NOMBRE_COMPLETO} ofrece esta aplicación web como una herramienta de gestión, acompañamiento creativo y orientación previa para personas interesadas en tatuarse. No constituye una red social y puede utilizarse en su experiencia principal sin crear una cuenta.`,
        ],
      },
      {
        titulo: '2. Uso bajo tu responsabilidad',
        parrafos: [
          'Al navegar por la aplicación, completar la lectura de las cuatro cartas, descargar láminas o enviar una solicitud de contacto, aceptas hacerlo bajo tu propia responsabilidad y suministrar información veraz cuando decidas compartirla voluntariamente.',
        ],
      },
      {
        titulo: '3. Contenido exclusivamente informativo',
        parrafos: [
          'Todo el contenido mostrado en la plataforma —incluidos los resultados arquetípicos, estilos sugeridos, rangos estimados de tamaño o sesiones, citas literarias y referencias culturales— tiene un carácter únicamente informativo y orientativo. No constituye diagnóstico psicológico, asesoramiento médico ni dermatológico, ni un presupuesto definitivo.',
        ],
      },
      {
        titulo: '4. Coordinación de citas y condiciones',
        parrafos: [
          `Las fechas tentativas, ideas y estimaciones registradas en la aplicación quedan siempre sujetas a confirmación directa con el artista o estudio ${NOMBRE_CORTO}. Las condiciones finales de diseño, bioseguridad, abono y reagendado se acuerdan directamente entre las partes antes de realizar el tatuaje.`,
        ],
      },
      {
        titulo: '5. Identidad y propiedad intelectual',
        parrafos: [
          `El nombre ${NOMBRE_CORTO}, su emblema, el mazo de cuatro cartas, las ilustraciones y la redacción de la plataforma pertenecen al estudio. Puedes guardar y compartir libremente tu cédula personal de arquetipo citando al estudio, pero no está permitido reproducir ni revender el sistema con fines comerciales sin autorización.`,
        ],
      },
      {
        titulo: '6. Cambios y contacto',
        parrafos: [],
        contactoCorreo: {
          prefijo:
            'Estos términos pueden actualizarse con el tiempo para reflejar mejoras en el servicio. Si tienes cualquier duda sobre su alcance, puedes escribir a ',
          asunto: `Terminos - ${NOMBRE_CORTO} Estudio`,
        },
      },
    ],
    consentimientoFormulario: `Autorizo a ${NOMBRE_ESTUDIO} a recopilar y tratar mis datos personales (nombre, correo, teléfono, cédula, edad, género, información de bioseguridad y referencias del tatuaje) con la única finalidad de gestionar mi cita, realizar el seguimiento del proyecto y mantener un registro histórico de las sesiones. Los datos se almacenan en una base de datos segura con acceso restringido al personal del estudio y no se comparten con terceros sin mi consentimiento expreso. Puedo solicitar el acceso, rectificación o eliminación de mis datos en cualquier momento escribiendo a ${CORREO_CONTACTO}. Al marcar esta casilla, confirmo que he leído y acepto esta política.`,
  },
};

function setMetaAttr(
  selector: string,
  attr: 'content' | 'href',
  value: string,
): void {
  const el = document.querySelector(selector);
  if (el) {
    el.setAttribute(attr, value);
  }
}

/**
 * Sincroniza <title>, metadatos OpenGraph/Twitter, favicon y variables CSS
 * de paleta base directamente desde BRAND_CONFIG al iniciar la aplicación.
 */
export function aplicarTemaMarcaEnDocumento(
  config: BrandConfig = BRAND_CONFIG,
): void {
  if (typeof document === 'undefined') return;

  document.title = config.nombreCompleto;
  setMetaAttr('meta[name="description"]', 'content', config.descripcionMeta);
  setMetaAttr('meta[property="og:title"]', 'content', config.nombreCompleto);
  setMetaAttr('meta[property="og:description"]', 'content', config.descripcionMeta);
  setMetaAttr('meta[property="og:image"]', 'content', config.logoUrl);
  setMetaAttr('meta[name="twitter:image"]', 'content', config.logoUrl);
  setMetaAttr('link[rel="icon"]', 'href', config.logoUrl);
  setMetaAttr('link[rel="apple-touch-icon"]', 'href', config.logoUrl);

  const root = document.documentElement.style;
  // Tokens canónicos en español (se derivan el resto de matices vía color-mix en index.css)
  root.setProperty('--color-fondo-oscuro', config.paleta.fondoOscuro);
  root.setProperty('--color-superficie-oscura', config.paleta.superficieOscura);
  root.setProperty('--color-papel', config.paleta.papel);
  root.setProperty('--color-papel-claro', config.paleta.papelClaro);
  root.setProperty('--color-texto-oscuro', config.paleta.tinta);
  root.setProperty('--color-texto-oscuro-suave', config.paleta.tintaSuave);
  root.setProperty('--color-texto-claro', config.paleta.textoClaro);
  root.setProperty('--color-texto-claro-suave', config.paleta.textoSuave);
  root.setProperty('--color-borde', config.paleta.bordeMetal);
  root.setProperty('--color-acento', config.paleta.dorado);
  root.setProperty('--color-acento-secundario', config.paleta.acento);
  root.setProperty('--color-acento-secundario-oscuro', config.paleta.acentoOscuro);
  root.setProperty('--color-cobre', config.paleta.cobre);
  root.setProperty('--color-tinta-acento', config.paleta.tintaAcento);
  root.setProperty('--color-foco-oscuro', config.paleta.focoOscuro);
  root.setProperty('--color-foco-claro', config.paleta.focoClaro);
  root.setProperty('--color-error', config.paleta.error);
  root.setProperty('--color-exito', config.paleta.exito);
  root.setProperty('--color-advertencia', config.paleta.advertencia);
  root.setProperty('--color-info', config.paleta.info);

  // Alias heredados para compatibilidad
  root.setProperty('--dinky-bg-dark', config.paleta.fondoOscuro);
  root.setProperty('--dinky-surface', config.paleta.superficieOscura);
  root.setProperty('--dinky-paper', config.paleta.papel);
  root.setProperty('--dinky-paper-bright', config.paleta.papelClaro);
  root.setProperty('--dinky-ink', config.paleta.tinta);
  root.setProperty('--dinky-ink-muted', config.paleta.tintaSuave);
  root.setProperty('--dinky-text-light', config.paleta.textoClaro);
  root.setProperty('--dinky-text-muted', config.paleta.textoSuave);
  root.setProperty('--dinky-metal-border', config.paleta.bordeMetal);
  root.setProperty('--dinky-crimson', config.paleta.acento);
  root.setProperty('--dinky-copper', config.paleta.cobre);
  root.setProperty('--dinky-gold', config.paleta.dorado);
  root.setProperty('--dinky-ink-accent', config.paleta.tintaAcento);
  root.setProperty('--dinky-focus-dark', config.paleta.focoOscuro);
  root.setProperty('--dinky-focus-light', config.paleta.focoClaro);
  root.setProperty('--brand-accent', config.paleta.acento);
  root.setProperty('--brand-accent-dark', config.paleta.acentoOscuro);
}
