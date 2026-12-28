import { BRAND_CONFIG } from '../config/marca';
import { translateNow } from '../i18n';
import {
  Artista,
  Cliente,
  PERFIL_ESTUDIO_INICIAL,
  PerfilEstudio,
  Sesion,
} from '../types/dinky';
import { obtenerFraseSecundariaArquetipo } from './narrativaRitual';
import { extraerHoraDeSesion } from './panelOperativo';

export const MENSAJE_SIN_TELEFONO_WHATSAPP =
  'Este cliente no tiene teléfono registrado.';

export type TipoMensajeWhatsApp =
  | 'confirmacion'
  | 'recordatorio_24h'
  | 'cambio_estado'
  | 'cedula';

export function formatearInstagramUsuario(raw: string): string {
  const limpio = (raw ?? '').trim().replace(/^@+/, '');
  return limpio ? `@${limpio}` : '';
}

export function normalizarNumeroWhatsApp(raw: string): string {
  return (raw ?? '').replace(/[^\d]/g, '');
}

export function construirEnlaceWhatsApp(
  telefonoRaw: string,
  mensaje: string,
): string | null {
  const digitos = normalizarNumeroWhatsApp(telefonoRaw);
  if (!digitos) return null;
  return `https://wa.me/${digitos}?text=${encodeURIComponent(mensaje)}`;
}

export function construirLineasSelloEstudio(
  perfil?: PerfilEstudio | null,
): { titulo: string; contacto: string; ubicacion: string } {
  const p = perfil ?? PERFIL_ESTUDIO_INICIAL;
  const nombreTatuador = (p.nombreTatuador ?? '').trim();
  const titulo =
    nombreTatuador &&
    nombreTatuador.toUpperCase() !== BRAND_CONFIG.nombreCorto.toUpperCase()
      ? `${BRAND_CONFIG.nombreEstudio} · ${nombreTatuador}`
      : BRAND_CONFIG.nombreEstudio;

  const ig = formatearInstagramUsuario(p.instagram);
  const wa = (p.whatsapp ?? '').trim();
  const tel = (p.telefono ?? '').trim();
  const correo = (p.correo ?? '').trim();

  const partesContacto: string[] = [];
  if (ig) partesContacto.push(`IG: ${ig}`);
  if (wa) partesContacto.push(`WhatsApp: ${wa}`);
  if (tel && tel !== wa) partesContacto.push(`Tel: ${tel}`);
  if (correo) partesContacto.push(correo);

  const dir = (p.direccion ?? '').trim();
  const hor = (p.horarios ?? '').trim();
  const partesUbicacion: string[] = [];
  if (dir) partesUbicacion.push(dir);
  if (hor) partesUbicacion.push(translateNow('email.schedulePrefix', { hours: hor }));

  return {
    titulo,
    contacto: partesContacto.join(' · '),
    ubicacion: partesUbicacion.join(' · '),
  };
}

export function construirMensajeEnvioArquetipo(opts: {
  sesion: Sesion;
  cliente: Cliente | null;
  perfil?: PerfilEstudio | null;
}): { asunto: string; cuerpo: string; whatsappUrl: string | null; mailtoUrl: string } {
  const { sesion, cliente, perfil } = opts;
  const nombreCliente = (cliente?.Nombre || sesion.Correo_cliente || translateNow('email.clientFallback')).trim();
  const fraseSecundaria = obtenerFraseSecundariaArquetipo(sesion.Arquetipo);
  const sello = construirLineasSelloEstudio(perfil);

  const lineas = [
    translateNow('email.archetypeGreeting', { name: nombreCliente }),
    '',
    translateNow('email.archetypeIntro', { studio: sello.titulo }),
    '',
    translateNow('email.archetypeLabel', { value: sesion.Arquetipo || translateNow('email.notDefined') }),
    ...(sesion.Estilo_recomendado
      ? [translateNow('email.styleLabel', { value: sesion.Estilo_recomendado })]
      : []),
    ...(sesion.Tamaño_recomendado
      ? [translateNow('email.sizeLabel', { value: sesion.Tamaño_recomendado })]
      : []),
    ...(sesion.Frase_autor ? ['', sesion.Frase_autor] : []),
    ...(fraseSecundaria ? [fraseSecundaria] : []),
    '',
    translateNow('email.archetypeClosing'),
    sello.titulo,
    ...(sello.contacto ? [sello.contacto] : []),
    ...(sello.ubicacion ? [sello.ubicacion] : []),
  ];

  const cuerpo = lineas.join('\n');
  const asunto = translateNow('email.archetypeSubject', {
    brand: BRAND_CONFIG.nombreCorto,
    archetype: sesion.Arquetipo || translateNow('email.ritualResult'),
  });
  const mailtoUrl = `mailto:${encodeURIComponent(sesion.Correo_cliente)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;

  const telCliente = normalizarNumeroWhatsApp(cliente?.Teléfono || '');
  const whatsappUrl = telCliente
    ? `https://wa.me/${telCliente}?text=${encodeURIComponent(cuerpo)}`
    : null;

  return { asunto, cuerpo, whatsappUrl, mailtoUrl };
}

export function construirCorreoEnvioCedula(opts: {
  sesion: Sesion;
  cliente: Cliente | null;
  perfil?: PerfilEstudio | null;
  codigoCita?: string;
  enlaceCita?: string;
}): {
  destinatario: string;
  asunto: string;
  cuerpo: string;
  mailtoUrl: string;
} {
  const { sesion, cliente, perfil, codigoCita, enlaceCita } = opts;
  const destinatario = (
    (cliente?.Correo ?? '').trim() || (sesion.Correo_cliente ?? '').trim()
  ).replace(/[\r\n]+/g, '');
  const nombreCliente = (cliente?.Nombre || '').trim();
  const arquetipo = (sesion.Arquetipo || translateNow('email.notDefined')).trim();
  const sello = construirLineasSelloEstudio(perfil);
  const codigoLimpio = (codigoCita ?? '').trim();
  const enlaceLimpio = (enlaceCita ?? '').trim();

  const lineas = [
    nombreCliente
      ? translateNow('email.cedulaGreeting', { name: nombreCliente })
      : translateNow('email.cedulaGreetingAnon'),
    '',
    translateNow('email.cedulaIntro', { studio: BRAND_CONFIG.nombreEstudio }),
    '',
    translateNow('email.sessionLabel', { value: sesion.ID_sesion }),
    translateNow('email.archetypeLabel', { value: arquetipo }),
    ...(sesion.Fecha_sesión ? [translateNow('email.dateLabel', { value: sesion.Fecha_sesión })] : []),
    ...(sesion.Estilo_recomendado
      ? [translateNow('email.styleLabel', { value: sesion.Estilo_recomendado })]
      : []),
    ...(enlaceLimpio
      ? [
          '',
          translateNow('email.appointmentLink', { url: enlaceLimpio }),
          ...(codigoLimpio ? [translateNow('email.appointmentCode', { code: codigoLimpio })] : []),
        ]
      : []),
    '',
    translateNow('email.cedulaClosing'),
    '',
    sello.titulo,
    ...(sello.contacto ? [sello.contacto] : []),
    ...(sello.ubicacion ? [sello.ubicacion] : []),
  ];

  const asunto = translateNow('email.cedulaSubject', { studio: BRAND_CONFIG.nombreEstudio });
  const cuerpo = lineas.join('\n');
  const mailtoUrl = `mailto:${encodeURIComponent(destinatario)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;

  return { destinatario, asunto, cuerpo, mailtoUrl };
}

export const STORAGE_KEY_PLANTILLAS_WHATSAPP = 'dinky_whatsapp_plantillas_v1';

export type PlantillasWhatsApp = Record<TipoMensajeWhatsApp, string>;

export const VARIABLES_PLANTILLA_WHATSAPP: ReadonlyArray<{
  token: string;
  etiqueta: string;
}> = [
  { token: '[Nombre]', etiqueta: 'Nombre del cliente' },
  { token: '[Fecha]', etiqueta: 'Fecha de la sesión' },
  { token: '[Hora]', etiqueta: 'Hora de la sesión' },
  { token: '[Zona]', etiqueta: 'Zona del tatuaje' },
  { token: '[Tatuador]', etiqueta: 'Nombre del tatuador' },
  { token: '[Estudio]', etiqueta: 'Nombre del estudio' },
  { token: '[Codigo_cita]', etiqueta: 'Código de cita' },
  { token: '[Enlace_mi_cita]', etiqueta: 'Enlace a "Mi cita"' },
];

export const PLANTILLAS_WHATSAPP_DEFECTO: PlantillasWhatsApp = {
  confirmacion:
    'Hola [Nombre], soy [Tatuador] de [Estudio]. Te escribo para confirmar tu cita del [Fecha] a las [Hora]. ¿Me confirmas que puedes asistir? Gracias.',
  recordatorio_24h:
    'Hola [Nombre], soy [Tatuador] de [Estudio]. Te recuerdo que tu cita en [Zona] es en las próximas 24 horas: el [Fecha] a las [Hora]. Si necesitas ajustar algún detalle, escríbeme por aquí. ¡Te esperamos!',
  cambio_estado:
    'Hola [Nombre], soy [Tatuador] de [Estudio]. Te aviso que el estado de tu cita del [Fecha] a las [Hora] ([Zona]) cambió a: [Estado]. Si tienes alguna duda, escríbeme por aquí. Gracias.',
  cedula:
    'Hola [Nombre], soy [Tatuador] de [Estudio]. Te comparto tu Cédula de Autor y el enlace a "Mi cita": [Enlace_mi_cita] · Código de cita: [Codigo_cita]. Allí podrás revisar los detalles de tu sesión. Gracias.',
};

const MAX_LONGITUD_PLANTILLA_WA = 1200;

function sanitizarPlantilla(valor: unknown, fallback: string): string {
  if (typeof valor !== 'string') return fallback;
  const limpio = valor.trim().slice(0, MAX_LONGITUD_PLANTILLA_WA);
  return limpio || fallback;
}

export function obtenerPlantillasWhatsApp(): PlantillasWhatsApp {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...PLANTILLAS_WHATSAPP_DEFECTO };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PLANTILLAS_WHATSAPP);
    if (!raw) return { ...PLANTILLAS_WHATSAPP_DEFECTO };
    const parsed = JSON.parse(raw) as Partial<Record<string, unknown>>;
    return {
      confirmacion: sanitizarPlantilla(
        parsed?.confirmacion,
        PLANTILLAS_WHATSAPP_DEFECTO.confirmacion,
      ),
      recordatorio_24h: sanitizarPlantilla(
        parsed?.recordatorio_24h,
        PLANTILLAS_WHATSAPP_DEFECTO.recordatorio_24h,
      ),
      cambio_estado: sanitizarPlantilla(
        parsed?.cambio_estado,
        PLANTILLAS_WHATSAPP_DEFECTO.cambio_estado,
      ),
      cedula: sanitizarPlantilla(
        parsed?.cedula,
        PLANTILLAS_WHATSAPP_DEFECTO.cedula,
      ),
    };
  } catch {
    return { ...PLANTILLAS_WHATSAPP_DEFECTO };
  }
}

export function guardarPlantillasWhatsApp(
  plantillas: Partial<PlantillasWhatsApp>,
): PlantillasWhatsApp {
  const normalizadas: PlantillasWhatsApp = {
    confirmacion: sanitizarPlantilla(
      plantillas.confirmacion,
      PLANTILLAS_WHATSAPP_DEFECTO.confirmacion,
    ),
    recordatorio_24h: sanitizarPlantilla(
      plantillas.recordatorio_24h,
      PLANTILLAS_WHATSAPP_DEFECTO.recordatorio_24h,
    ),
    cambio_estado: sanitizarPlantilla(
      plantillas.cambio_estado,
      PLANTILLAS_WHATSAPP_DEFECTO.cambio_estado,
    ),
    cedula: sanitizarPlantilla(
      plantillas.cedula,
      PLANTILLAS_WHATSAPP_DEFECTO.cedula,
    ),
  };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(
        STORAGE_KEY_PLANTILLAS_WHATSAPP,
        JSON.stringify(normalizadas),
      );
    }
  } catch {
    // Si localStorage no está disponible, se mantienen las plantillas devueltas en memoria.
  }
  return normalizadas;
}

export function restaurarPlantillasWhatsApp(): PlantillasWhatsApp {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(STORAGE_KEY_PLANTILLAS_WHATSAPP);
    }
  } catch {
    // Ignorar errores de acceso a localStorage.
  }
  return { ...PLANTILLAS_WHATSAPP_DEFECTO };
}

export function aplicarVariablesPlantillaWhatsApp(
  plantilla: string,
  variables: Record<string, string>,
): string {
  let resultado = plantilla;
  for (const [token, valor] of Object.entries(variables)) {
    resultado = resultado.split(token).join(valor);
  }
  return resultado.trim();
}

export function resolverNombreTatuador(
  sesion: Sesion,
  artistas: Artista[] = [],
  perfil?: PerfilEstudio | null,
): string {
  const artistaId = (sesion.Artista_ID ?? '').trim();
  if (artistaId) {
    const encontrado = artistas.find((a) => a.UID === artistaId);
    const nombreArtista = (encontrado?.Nombre ?? '').trim();
    if (nombreArtista) return nombreArtista;
  }
  const nombrePerfil = (perfil?.nombreTatuador ?? '').trim();
  if (nombrePerfil) return nombrePerfil;
  return 'el equipo';
}

export function construirMensajeWhatsAppSesion(opts: {
  tipo: TipoMensajeWhatsApp;
  sesion: Sesion;
  cliente: Cliente | null;
  perfil?: PerfilEstudio | null;
  artistas?: Artista[];
  estadoNuevo?: string;
  enlaceCita?: string;
  codigoCita?: string;
  plantillasOverride?: Partial<PlantillasWhatsApp>;
}): {
  mensaje: string;
  whatsappUrl: string | null;
  telefonoNormalizado: string;
} {
  const {
    tipo,
    sesion,
    cliente,
    perfil,
    artistas = [],
    estadoNuevo,
    enlaceCita,
    codigoCita,
    plantillasOverride,
  } = opts;

  const nombreCliente = (cliente?.Nombre || '').trim() || 'cliente';
  const nombreTatuador = resolverNombreTatuador(sesion, artistas, perfil);
  const fechaTexto = (sesion.Fecha_sesión || '').trim() || 'por confirmar';
  const horaExtraida = extraerHoraDeSesion(sesion);
  const horaTexto =
    horaExtraida && horaExtraida !== 'Sin hora'
      ? horaExtraida
      : 'hora por confirmar';
  const zonaTexto = (sesion.Zona || '').trim() || 'por definir';
  const estadoTexto = (estadoNuevo || sesion.Estado || 'Pendiente').trim();
  const enlaceLimpio = (enlaceCita ?? '').trim() || 'enlace pendiente';
  const codigoLimpio = (codigoCita ?? '').trim() || 'sin código';
  const nombreEstudio = BRAND_CONFIG.nombreEstudio;

  const plantillasGuardadas = obtenerPlantillasWhatsApp();
  const plantillaActiva = sanitizarPlantilla(
    plantillasOverride?.[tipo] ?? plantillasGuardadas[tipo],
    PLANTILLAS_WHATSAPP_DEFECTO[tipo],
  );

  const mensaje = aplicarVariablesPlantillaWhatsApp(plantillaActiva, {
    '[Nombre]': nombreCliente,
    '[Fecha]': fechaTexto,
    '[Hora]': horaTexto,
    '[Zona]': zonaTexto,
    '[Tatuador]': nombreTatuador,
    '[Estudio]': nombreEstudio,
    '[Codigo_cita]': codigoLimpio,
    '[Enlace_mi_cita]': enlaceLimpio,
    '[Estado]': estadoTexto,
    '[ID_sesion]': sesion.ID_sesion || '',
  });

  const telefonoNormalizado = normalizarNumeroWhatsApp(cliente?.Teléfono || '');
  const whatsappUrl = telefonoNormalizado
    ? `https://wa.me/${telefonoNormalizado}?text=${encodeURIComponent(mensaje)}`
    : null;

  return { mensaje, whatsappUrl, telefonoNormalizado };
}

