import {
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithPopup,
} from 'firebase/auth';
import {
  auth,
  crearGoogleCalendarProvider,
  GOOGLE_CALENDAR_SCOPES,
  registrarErrorSilencioso,
} from '../firebase';
import { obtenerNotasGenerales } from '../components/MontoAcordadoField';
import {
  type Cliente,
  type PerfilEstudio,
  type Sesion,
} from '../types/dinky';
import {
  extraerHoraDeSesion,
  parsearFechaSesionLocal,
} from '../utils/panelOperativo';

export const SCOPES = [...GOOGLE_CALENDAR_SCOPES];

export const MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO =
  'Google Calendar no está conectado. Conéctalo para crear eventos automáticos.';

export const GOOGLE_CALENDAR_EVENT_ID_REGEX = /^[a-zA-Z0-9_-]{1,256}$/;

export const HORA_DEFECTO_CALENDAR = '10:00';
export const DURACION_DEFECTO_MINUTOS = 120;

export const RECORDATORIO_PRINCIPAL_DEFECTO_MIN = 1440; // 24 horas
export const RECORDATORIO_SECUNDARIO_DEFECTO_MIN = 120; // 2 horas
export const RECORDATORIO_MIN_MINUTOS = 0;
export const RECORDATORIO_MAX_MINUTOS = 40320; // Límite de Google Calendar API (4 semanas)

const STORAGE_KEY_RECORDATORIOS = 'dinky_gcal_recordatorios_v1';

export interface ConfigRecordatoriosGoogleCalendar {
  habilitarPrincipal: boolean;
  minutosPrincipal: number;
  habilitarSecundario: boolean;
  minutosSecundario: number;
}

export const CONFIG_RECORDATORIOS_DEFECTO: ConfigRecordatoriosGoogleCalendar = {
  habilitarPrincipal: true,
  minutosPrincipal: RECORDATORIO_PRINCIPAL_DEFECTO_MIN,
  habilitarSecundario: true,
  minutosSecundario: RECORDATORIO_SECUNDARIO_DEFECTO_MIN,
};

function normalizarMinutosRecordatorio(valor: unknown, fallback: number): number {
  const num = typeof valor === 'number' ? valor : Number(valor);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(
    RECORDATORIO_MAX_MINUTOS,
    Math.max(RECORDATORIO_MIN_MINUTOS, Math.round(num)),
  );
}

export function obtenerConfigRecordatoriosGoogleCalendar(): ConfigRecordatoriosGoogleCalendar {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_RECORDATORIOS);
    if (!raw) return { ...CONFIG_RECORDATORIOS_DEFECTO };
    const parsed = JSON.parse(raw) as Partial<ConfigRecordatoriosGoogleCalendar>;
    return {
      habilitarPrincipal:
        typeof parsed.habilitarPrincipal === 'boolean'
          ? parsed.habilitarPrincipal
          : CONFIG_RECORDATORIOS_DEFECTO.habilitarPrincipal,
      minutosPrincipal: normalizarMinutosRecordatorio(
        parsed.minutosPrincipal,
        CONFIG_RECORDATORIOS_DEFECTO.minutosPrincipal,
      ),
      habilitarSecundario:
        typeof parsed.habilitarSecundario === 'boolean'
          ? parsed.habilitarSecundario
          : CONFIG_RECORDATORIOS_DEFECTO.habilitarSecundario,
      minutosSecundario: normalizarMinutosRecordatorio(
        parsed.minutosSecundario,
        CONFIG_RECORDATORIOS_DEFECTO.minutosSecundario,
      ),
    };
  } catch {
    return { ...CONFIG_RECORDATORIOS_DEFECTO };
  }
}

export function guardarConfigRecordatoriosGoogleCalendar(
  config: ConfigRecordatoriosGoogleCalendar,
): ConfigRecordatoriosGoogleCalendar {
  const limpia: ConfigRecordatoriosGoogleCalendar = {
    habilitarPrincipal: Boolean(config.habilitarPrincipal),
    minutosPrincipal: normalizarMinutosRecordatorio(
      config.minutosPrincipal,
      CONFIG_RECORDATORIOS_DEFECTO.minutosPrincipal,
    ),
    habilitarSecundario: Boolean(config.habilitarSecundario),
    minutosSecundario: normalizarMinutosRecordatorio(
      config.minutosSecundario,
      CONFIG_RECORDATORIOS_DEFECTO.minutosSecundario,
    ),
  };
  try {
    window.localStorage.setItem(
      STORAGE_KEY_RECORDATORIOS,
      JSON.stringify(limpia),
    );
  } catch {
    // Si el almacenamiento local no está disponible, se devuelve igualmente el valor normalizado.
  }
  return limpia;
}

export function obtenerMinutosRecordatoriosActivos(
  config: ConfigRecordatoriosGoogleCalendar,
): number[] {
  const lista: number[] = [];
  if (config.habilitarPrincipal) {
    lista.push(
      normalizarMinutosRecordatorio(
        config.minutosPrincipal,
        RECORDATORIO_PRINCIPAL_DEFECTO_MIN,
      ),
    );
  }
  if (config.habilitarSecundario) {
    const sec = normalizarMinutosRecordatorio(
      config.minutosSecundario,
      RECORDATORIO_SECUNDARIO_DEFECTO_MIN,
    );
    if (!lista.includes(sec)) {
      lista.push(sec);
    }
  }
  return lista.sort((a, b) => b - a);
}

export function formatearAntelacionRecordatorio(minutos: number): string {
  const min = Math.max(0, Math.round(minutos));
  if (min === 0) return 'al inicio de la cita';
  const dias = Math.floor(min / 1440);
  const restoTrasDias = min % 1440;
  const horas = Math.floor(restoTrasDias / 60);
  const mins = restoTrasDias % 60;
  const partes: string[] = [];
  if (dias > 0) partes.push(`${dias} ${dias === 1 ? 'día' : 'días'}`);
  if (horas > 0) partes.push(`${horas} h`);
  if (mins > 0) partes.push(`${mins} min`);
  return `${partes.join(' ')} antes`;
}

const STORAGE_KEY_SYNC_SNAPSHOTS = 'dinky_gcal_sync_snapshots_v1';

export interface SnapshotSyncGoogleCalendar {
  eventId: string;
  sesionId: string;
  fechaYmd: string;
  horaInicio: string;
  duracionMinutos: number | null;
  titulo: string;
  notasGenerales: string;
  sincronizadoEn: string;
}

function leerMapaSnapshotsSync(): Record<string, SnapshotSyncGoogleCalendar> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SYNC_SNAPSHOTS);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, SnapshotSyncGoogleCalendar>;
  } catch {
    return {};
  }
}

function escribirMapaSnapshotsSync(
  mapa: Record<string, SnapshotSyncGoogleCalendar>,
): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY_SYNC_SNAPSHOTS,
      JSON.stringify(mapa),
    );
  } catch {
    // Ignorar errores de cuota o acceso a localStorage.
  }
}

export function obtenerSnapshotSyncGoogleCalendar(
  eventId: string,
): SnapshotSyncGoogleCalendar | null {
  const id = eventId.trim();
  if (!id) return null;
  const mapa = leerMapaSnapshotsSync();
  return mapa[id] ?? null;
}

export function guardarSnapshotSyncGoogleCalendar(
  snapshot: SnapshotSyncGoogleCalendar,
): void {
  const id = snapshot.eventId.trim();
  if (!id) return;
  const mapa = leerMapaSnapshotsSync();
  mapa[id] = {
    ...snapshot,
    eventId: id,
    sincronizadoEn: snapshot.sincronizadoEn || new Date().toISOString(),
  };
  escribirMapaSnapshotsSync(mapa);
}

export function eliminarSnapshotSyncGoogleCalendar(eventId: string): void {
  const id = eventId.trim();
  if (!id) return;
  const mapa = leerMapaSnapshotsSync();
  if (id in mapa) {
    delete mapa[id];
    escribirMapaSnapshotsSync(mapa);
  }
}

const CALENDAR_EVENTS_BASE_URL =
  'https://www.googleapis.com/calendar/v3/calendars/primary/events';

export interface EstadoGoogleCalendar {
  conectado: boolean;
  uid: string | null;
  correo: string | null;
  conectadoEn: string | null;
}

export type CodigoErrorGoogleCalendar =
  | 'NO_AUTENTICADO'
  | 'NO_CONECTADO'
  | 'SESION_EXPIRADA'
  | 'SIN_PERMISOS'
  | 'NO_ENCONTRADO'
  | 'POPUP_CANCELADO'
  | 'POPUP_BLOQUEADO'
  | 'CUENTA_DISTINTA'
  | 'ERROR_API'
  | 'ERROR_RED';

export class GoogleCalendarError extends Error {
  readonly codigo: CodigoErrorGoogleCalendar;

  constructor(codigo: CodigoErrorGoogleCalendar, message: string) {
    super(message);
    this.name = 'GoogleCalendarError';
    this.codigo = codigo;
  }
}

export interface RecordatorioGoogleCalendarOverride {
  method: 'popup';
  minutes: number;
}

export interface EventoGoogleCalendarPayload {
  summary: string;
  description: string;
  location?: string;
  start: {
    dateTime: string;
    timeZone?: string;
  };
  end: {
    dateTime: string;
    timeZone?: string;
  };
  reminders?: {
    useDefault: boolean;
    overrides?: RecordatorioGoogleCalendarOverride[];
  };
}

export interface ResultadoConstruccionEventoCalendar {
  ok: true;
  payload: EventoGoogleCalendarPayload;
  resumenLegible: {
    titulo: string;
    fechaYmd: string;
    horaInicio: string;
    horaFin: string;
    duracionMinutos: number;
    ubicacion: string;
    usoHoraPorDefecto: boolean;
    usoDuracionPorDefecto: boolean;
    recordatoriosMinutos?: number[];
  };
}

export interface ErrorConstruccionEventoCalendar {
  ok: false;
  motivo: string;
}

export type ConstruccionEventoCalendar =
  | ResultadoConstruccionEventoCalendar
  | ErrorConstruccionEventoCalendar;

// Caché estrictamente en memoria (nunca en localStorage ni sessionStorage).
let cachedAccessToken: string | null = null;
let cachedUid: string | null = null;
let cachedEmail: string | null = null;
let cachedConnectedAt: string | null = null;
let authListenerRegistrado = false;

const listeners = new Set<(estado: EstadoGoogleCalendar) => void>();

function construirEstadoActual(): EstadoGoogleCalendar {
  const usuarioActual = auth.currentUser;
  const vigente = Boolean(
    cachedAccessToken &&
      cachedUid &&
      usuarioActual &&
      usuarioActual.uid === cachedUid,
  );
  return {
    conectado: vigente,
    uid: vigente ? cachedUid : null,
    correo: vigente ? cachedEmail : null,
    conectadoEn: vigente ? cachedConnectedAt : null,
  };
}

function notificarListeners(): void {
  const snapshot = construirEstadoActual();
  for (const listener of listeners) {
    try {
      listener(snapshot);
    } catch {
      // Ignorar errores de suscriptores para mantener consistencia del estado.
    }
  }
}

export function limpiarTokenGoogleCalendar(): void {
  const habiaToken = cachedAccessToken !== null || cachedUid !== null;
  cachedAccessToken = null;
  cachedUid = null;
  cachedEmail = null;
  cachedConnectedAt = null;
  if (habiaToken) {
    notificarListeners();
  }
}

export function asegurarListenerAuthGoogleCalendar(): void {
  if (authListenerRegistrado) return;
  authListenerRegistrado = true;
  onAuthStateChanged(auth, (user) => {
    if (!user || (cachedUid && user.uid !== cachedUid)) {
      limpiarTokenGoogleCalendar();
      return;
    }
    notificarListeners();
  });
}

export function obtenerEstadoGoogleCalendar(): EstadoGoogleCalendar {
  asegurarListenerAuthGoogleCalendar();
  return construirEstadoActual();
}

export function estaGoogleCalendarConectado(): boolean {
  return obtenerEstadoGoogleCalendar().conectado;
}

export function suscribirEstadoGoogleCalendar(
  listener: (estado: EstadoGoogleCalendar) => void,
): () => void {
  asegurarListenerAuthGoogleCalendar();
  listeners.add(listener);
  listener(construirEstadoActual());
  return () => {
    listeners.delete(listener);
  };
}

function obtenerAccessTokenVigente(): string | null {
  const estado = obtenerEstadoGoogleCalendar();
  if (!estado.conectado) return null;
  return cachedAccessToken;
}

function extraerCodigoFirebaseAuth(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return String((error as { code?: unknown }).code ?? '');
  }
  return '';
}

async function verificarPermisoCalendarConToken(
  accessToken: string,
): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${CALENDAR_EVENTS_BASE_URL}?maxResults=1`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
  } catch {
    throw new GoogleCalendarError(
      'ERROR_RED',
      'No pudimos comprobar la conexión con Google Calendar. Verifica tu conexión a internet e inténtalo de nuevo.',
    );
  }

  if (response.ok) return;

  const detalle = await leerErrorGoogleApi(response);
  if (response.status === 401) {
    throw new GoogleCalendarError(
      'SESION_EXPIRADA',
      'La autorización con Google Calendar expiró o no es válida. Vuelve a intentarlo.',
    );
  }
  if (response.status === 403) {
    throw new GoogleCalendarError(
      'SIN_PERMISOS',
      'Google no otorgó acceso a tu calendario propio. Vuelve a conectar y marca el permiso de Google Calendar en la ventana de Google.',
    );
  }
  throw new GoogleCalendarError(
    'ERROR_API',
    detalle || 'Google Calendar devolvió un error al verificar la conexión.',
  );
}

export async function conectarGoogleCalendar(): Promise<EstadoGoogleCalendar> {
  asegurarListenerAuthGoogleCalendar();
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    throw new GoogleCalendarError(
      'NO_AUTENTICADO',
      'Debes iniciar sesión con una cuenta autorizada del estudio antes de conectar Google Calendar.',
    );
  }

  const provider = crearGoogleCalendarProvider(currentUser.email);

  let accessToken: string | undefined;
  let correoAutorizado = (currentUser.email ?? '').trim();

  try {
    const result = await reauthenticateWithPopup(currentUser, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    accessToken = credential?.accessToken;
    correoAutorizado = (result.user.email ?? currentUser.email ?? '').trim();
  } catch (error) {
    const code = extraerCodigoFirebaseAuth(error);
    if (
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request'
    ) {
      throw new GoogleCalendarError(
        'POPUP_CANCELADO',
        'La ventana de conexión fue cerrada antes de completar el permiso.',
      );
    }
    if (code === 'auth/popup-blocked') {
      throw new GoogleCalendarError(
        'POPUP_BLOQUEADO',
        'El navegador bloqueó la ventana emergente de Google. Permite las ventanas emergentes para este sitio e inténtalo de nuevo.',
      );
    }
    if (code === 'auth/user-mismatch') {
      throw new GoogleCalendarError(
        'CUENTA_DISTINTA',
        'Debes conectar Google Calendar usando la misma cuenta de Google con la que iniciaste sesión en el panel.',
      );
    }
    void registrarErrorSilencioso({
      error,
      contexto: 'GoogleCalendar conectar',
      usuario: currentUser.email ?? 'tatuador',
    });
    throw new GoogleCalendarError(
      'ERROR_API',
      'No pudimos completar la conexión con Google Calendar. Inténtalo de nuevo.',
    );
  }

  if (!accessToken) {
    throw new GoogleCalendarError(
      'SIN_PERMISOS',
      'No se recibió el acceso necesario para Google Calendar. Vuelve a intentarlo.',
    );
  }

  await verificarPermisoCalendarConToken(accessToken);

  cachedAccessToken = accessToken;
  cachedUid = currentUser.uid;
  cachedEmail = correoAutorizado || 'Cuenta conectada';
  cachedConnectedAt = new Date().toISOString();
  notificarListeners();
  return construirEstadoActual();
}

export function desconectarGoogleCalendar(): void {
  limpiarTokenGoogleCalendar();
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatearIsoLocalConOffset(fecha: Date): string {
  const y = fecha.getFullYear();
  const m = pad2(fecha.getMonth() + 1);
  const d = pad2(fecha.getDate());
  const hh = pad2(fecha.getHours());
  const mm = pad2(fecha.getMinutes());
  const ss = pad2(fecha.getSeconds());
  const offsetMin = -fecha.getTimezoneOffset();
  const signo = offsetMin >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMin);
  const oh = pad2(Math.floor(abs / 60));
  const om = pad2(abs % 60);
  return `${y}-${m}-${d}T${hh}:${mm}:${ss}${signo}${oh}:${om}`;
}

function obtenerZonaHorariaNavegador(): string | undefined {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz && tz.trim() ? tz.trim() : undefined;
  } catch {
    return undefined;
  }
}

export function construirTituloEventoGoogleCalendar(
  sesion: Pick<Sesion, 'Zona' | 'Correo_cliente'>,
  cliente?: Pick<Cliente, 'Nombre'> | null,
): string {
  const nombre =
    (cliente?.Nombre ?? '').trim() ||
    (sesion.Correo_cliente ?? '').trim() ||
    'Cliente';
  const zona = (sesion.Zona ?? '').trim() || 'Zona por definir';
  return `Tatuaje — ${nombre} — ${zona}`;
}

export function construirPayloadEventoGoogleCalendar(params: {
  sesion: Sesion;
  cliente?: Cliente | null;
  perfilEstudio?: PerfilEstudio | null;
  horasEstandar?: number | null;
  incluirRecordatorios?: boolean;
  recordatoriosConfig?: ConfigRecordatoriosGoogleCalendar;
}): ConstruccionEventoCalendar {
  const {
    sesion,
    cliente,
    perfilEstudio,
    horasEstandar,
    incluirRecordatorios = true,
    recordatoriosConfig,
  } = params;
  const parsedFecha = parsearFechaSesionLocal(sesion.Fecha_sesión);
  if (!parsedFecha) {
    return {
      ok: false,
      motivo:
        'La sesión no tiene una fecha válida asignada. Asigna una fecha para sincronizarla con Google Calendar.',
    };
  }

  const horaExtraida = extraerHoraDeSesion(sesion);
  const usoHoraPorDefecto = horaExtraida === 'Sin hora';
  const horaInicio = usoHoraPorDefecto ? HORA_DEFECTO_CALENDAR : horaExtraida;
  const [hh, mm] = horaInicio.split(':').map(Number);

  let duracionMinutos = DURACION_DEFECTO_MINUTOS;
  let usoDuracionPorDefecto = false;
  if (
    typeof sesion.Duracion_estimada === 'number' &&
    Number.isFinite(sesion.Duracion_estimada) &&
    sesion.Duracion_estimada > 0
  ) {
    duracionMinutos = Math.min(1440, Math.round(sesion.Duracion_estimada));
  } else if (
    typeof sesion.Horas_estimadas === 'number' &&
    Number.isFinite(sesion.Horas_estimadas) &&
    sesion.Horas_estimadas > 0
  ) {
    duracionMinutos = Math.min(
      1440,
      Math.max(15, Math.round(sesion.Horas_estimadas * 60)),
    );
  } else if (
    typeof horasEstandar === 'number' &&
    Number.isFinite(horasEstandar) &&
    horasEstandar > 0
  ) {
    duracionMinutos = Math.min(
      1440,
      Math.max(15, Math.round(horasEstandar * 60)),
    );
    usoDuracionPorDefecto = true;
  } else {
    usoDuracionPorDefecto = true;
  }

  const inicio = new Date(
    parsedFecha.fecha.getFullYear(),
    parsedFecha.fecha.getMonth(),
    parsedFecha.fecha.getDate(),
    hh || 0,
    mm || 0,
    0,
    0,
  );
  const fin = new Date(inicio.getTime() + duracionMinutos * 60_000);
  const timeZone = obtenerZonaHorariaNavegador();

  const titulo = construirTituloEventoGoogleCalendar(sesion, cliente);
  const arquetipo = (sesion.Arquetipo ?? '').trim() || 'No definido';
  const estiloRecomendado =
    (sesion.Estilo_recomendado ?? '').trim() || 'No definido';
  const estiloElegido = (sesion.Estilo ?? '').trim();
  const notasLimpias = obtenerNotasGenerales(sesion.Notas_sesión ?? '').trim();
  const ubicacion = (perfilEstudio?.direccion ?? '').trim();

  const lineasDescripcion = [
    `Sesión: ${(sesion.ID_sesion ?? '').trim() || 'Sin ID'}`,
    `Arquetipo: ${arquetipo}`,
    `Estilo recomendado: ${estiloRecomendado}`,
    ...(estiloElegido && estiloElegido !== estiloRecomendado
      ? [`Estilo de la sesión: ${estiloElegido}`]
      : []),
    `Notas de la sesión: ${notasLimpias || 'Sin notas registradas.'}`,
  ];

  const recordatoriosMinutos = incluirRecordatorios
    ? obtenerMinutosRecordatoriosActivos(
        recordatoriosConfig ?? obtenerConfigRecordatoriosGoogleCalendar(),
      )
    : undefined;

  const payload: EventoGoogleCalendarPayload = {
    summary: titulo,
    description: lineasDescripcion.join('\n'),
    ...(ubicacion ? { location: ubicacion } : {}),
    start: {
      dateTime: formatearIsoLocalConOffset(inicio),
      ...(timeZone ? { timeZone } : {}),
    },
    end: {
      dateTime: formatearIsoLocalConOffset(fin),
      ...(timeZone ? { timeZone } : {}),
    },
    ...(incluirRecordatorios && recordatoriosMinutos
      ? {
          reminders: {
            useDefault: false,
            ...(recordatoriosMinutos.length > 0
              ? {
                  overrides: recordatoriosMinutos.map((minutes) => ({
                    method: 'popup' as const,
                    minutes,
                  })),
                }
              : { overrides: [] }),
          },
        }
      : {}),
  };

  return {
    ok: true,
    payload,
    resumenLegible: {
      titulo,
      fechaYmd: parsedFecha.fechaYmd,
      horaInicio,
      horaFin: `${pad2(fin.getHours())}:${pad2(fin.getMinutes())}`,
      duracionMinutos,
      ubicacion,
      usoHoraPorDefecto,
      usoDuracionPorDefecto,
      ...(incluirRecordatorios ? { recordatoriosMinutos } : {}),
    },
  };
}

async function leerErrorGoogleApi(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as {
      error?: { message?: string; errors?: Array<{ reason?: string }> };
    };
    return data?.error?.message?.trim() ?? '';
  } catch {
    return '';
  }
}

async function manejarRespuestaErrorCalendar(
  response: Response,
  operacion: string,
): Promise<never> {
  let rawMessage = '';
  let reasons: string[] = [];
  let statusText = '';
  try {
    const data = (await response.json()) as {
      error?: {
        message?: string;
        status?: string;
        errors?: Array<{ reason?: string }>;
      };
    };
    rawMessage = data?.error?.message?.trim() ?? '';
    statusText = data?.error?.status?.trim() ?? '';
    reasons = Array.isArray(data?.error?.errors)
      ? data.error.errors.map((e) => e.reason ?? '').filter(Boolean)
      : [];
  } catch {
    // Respuesta sin JSON
  }

  if (response.status === 401) {
    limpiarTokenGoogleCalendar();
    throw new GoogleCalendarError(
      'SESION_EXPIRADA',
      'Tu sesión de Google Calendar expiró. Ve a Integraciones para volver a conectarlo.',
    );
  }

  if (
    response.status === 403 &&
    (reasons.includes('insufficientPermissions') ||
      statusText === 'PERMISSION_DENIED' ||
      rawMessage.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT'))
  ) {
    limpiarTokenGoogleCalendar();
    throw new GoogleCalendarError(
      'SIN_PERMISOS',
      'Faltan permisos para gestionar eventos en Google Calendar. Vuelve a conectarlo desde Integraciones.',
    );
  }

  if (response.status === 404 || response.status === 410) {
    throw new GoogleCalendarError(
      'NO_ENCONTRADO',
      'El evento ya no existe en tu Google Calendar (puede haber sido eliminado manualmente o pertenecer a otra cuenta).',
    );
  }

  void registrarErrorSilencioso({
    error: new Error(rawMessage || `HTTP ${response.status}`),
    contexto: `GoogleCalendar ${operacion} (HTTP ${response.status})`,
    usuario: auth.currentUser?.email ?? 'tatuador',
  });

  throw new GoogleCalendarError(
    'ERROR_API',
    rawMessage || `Google Calendar rechazó la operación (código ${response.status}).`,
  );
}

export async function crearEventoGoogleCalendar(
  payload: EventoGoogleCalendarPayload,
): Promise<{ eventId: string }> {
  const token = obtenerAccessTokenVigente();
  if (!token) {
    throw new GoogleCalendarError(
      'NO_CONECTADO',
      MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO,
    );
  }

  let response: Response;
  try {
    response = await fetch(CALENDAR_EVENTS_BASE_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    void registrarErrorSilencioso({
      error,
      contexto: 'GoogleCalendar crear (red)',
      usuario: auth.currentUser?.email ?? 'tatuador',
    });
    throw new GoogleCalendarError(
      'ERROR_RED',
      'No pudimos conectar con Google Calendar. Revisa tu conexión a internet.',
    );
  }

  if (!response.ok) {
    await manejarRespuestaErrorCalendar(response, 'crear');
  }

  const data = (await response.json()) as { id?: string };
  const eventId = typeof data.id === 'string' ? data.id.trim() : '';
  if (!eventId || !GOOGLE_CALENDAR_EVENT_ID_REGEX.test(eventId)) {
    throw new GoogleCalendarError(
      'ERROR_API',
      'Google Calendar creó el evento, pero no devolvió un identificador válido.',
    );
  }

  return { eventId };
}

export async function actualizarEventoGoogleCalendar(
  eventId: string,
  payload: EventoGoogleCalendarPayload,
): Promise<{ eventId: string }> {
  const token = obtenerAccessTokenVigente();
  if (!token) {
    throw new GoogleCalendarError(
      'NO_CONECTADO',
      MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO,
    );
  }

  const idLimpio = eventId.trim();
  if (!idLimpio || !GOOGLE_CALENDAR_EVENT_ID_REGEX.test(idLimpio)) {
    throw new GoogleCalendarError(
      'NO_ENCONTRADO',
      'El identificador del evento de Google Calendar no es válido.',
    );
  }

  let response: Response;
  try {
    response = await fetch(
      `${CALENDAR_EVENTS_BASE_URL}/${encodeURIComponent(idLimpio)}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      },
    );
  } catch (error) {
    void registrarErrorSilencioso({
      error,
      contexto: 'GoogleCalendar actualizar (red)',
      usuario: auth.currentUser?.email ?? 'tatuador',
    });
    throw new GoogleCalendarError(
      'ERROR_RED',
      'No pudimos conectar con Google Calendar para actualizar el evento.',
    );
  }

  if (!response.ok) {
    await manejarRespuestaErrorCalendar(response, 'actualizar');
  }

  const data = (await response.json().catch(() => ({}))) as { id?: string };
  const finalId =
    typeof data.id === 'string' && GOOGLE_CALENDAR_EVENT_ID_REGEX.test(data.id.trim())
      ? data.id.trim()
      : idLimpio;
  return { eventId: finalId };
}

export async function eliminarEventoGoogleCalendar(
  eventId: string,
): Promise<{ yaNoExistia: boolean }> {
  const token = obtenerAccessTokenVigente();
  if (!token) {
    throw new GoogleCalendarError(
      'NO_CONECTADO',
      MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO,
    );
  }

  const idLimpio = eventId.trim();
  if (!idLimpio || !GOOGLE_CALENDAR_EVENT_ID_REGEX.test(idLimpio)) {
    return { yaNoExistia: true };
  }

  let response: Response;
  try {
    response = await fetch(
      `${CALENDAR_EVENTS_BASE_URL}/${encodeURIComponent(idLimpio)}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
  } catch (error) {
    void registrarErrorSilencioso({
      error,
      contexto: 'GoogleCalendar eliminar (red)',
      usuario: auth.currentUser?.email ?? 'tatuador',
    });
    throw new GoogleCalendarError(
      'ERROR_RED',
      'No pudimos conectar con Google Calendar para eliminar el evento.',
    );
  }

  if (response.status === 404 || response.status === 410) {
    return { yaNoExistia: true };
  }

  if (!response.ok) {
    await manejarRespuestaErrorCalendar(response, 'eliminar');
  }

  return { yaNoExistia: false };
}

export interface EventoGoogleCalendarLeido {
  id: string;
  status?: string;
  summary?: string;
  description?: string;
  updated?: string;
  start?: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  end?: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
}

export type ResultadoLecturaEventoCalendar =
  | { estado: 'ok'; evento: EventoGoogleCalendarLeido }
  | { estado: 'eliminado' };

export async function obtenerEventoGoogleCalendar(
  eventId: string,
): Promise<ResultadoLecturaEventoCalendar> {
  const token = obtenerAccessTokenVigente();
  if (!token) {
    throw new GoogleCalendarError(
      'NO_CONECTADO',
      MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO,
    );
  }

  const idLimpio = eventId.trim();
  if (!idLimpio || !GOOGLE_CALENDAR_EVENT_ID_REGEX.test(idLimpio)) {
    return { estado: 'eliminado' };
  }

  let response: Response;
  try {
    response = await fetch(
      `${CALENDAR_EVENTS_BASE_URL}/${encodeURIComponent(idLimpio)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
  } catch (error) {
    void registrarErrorSilencioso({
      error,
      contexto: 'GoogleCalendar obtener (red)',
      usuario: auth.currentUser?.email ?? 'tatuador',
    });
    throw new GoogleCalendarError(
      'ERROR_RED',
      'No pudimos conectar con Google Calendar para leer los eventos.',
    );
  }

  if (response.status === 404 || response.status === 410) {
    return { estado: 'eliminado' };
  }

  if (!response.ok) {
    await manejarRespuestaErrorCalendar(response, 'obtener');
  }

  const data = (await response.json()) as EventoGoogleCalendarLeido;
  if (data.status === 'cancelled') {
    return { estado: 'eliminado' };
  }

  return { estado: 'ok', evento: data };
}

export interface DatosExtraidosEventoCalendar {
  fechaYmd: string;
  horaInicio: string;
  esTodoElDia: boolean;
  duracionMinutos: number | null;
  titulo: string;
  zonaDeTitulo: string | null;
  tituloPersonalizado: boolean;
  notasDeDescripcion: string | null;
  updatedIso: string;
}

const REGEX_TITULO_DINKY = /^Tatuaje\s*[—–-]\s*.+?\s*[—–-]\s*(.+)$/i;

export function extraerDatosEventoGoogleCalendar(
  evento: EventoGoogleCalendarLeido,
): DatosExtraidosEventoCalendar {
  let fechaYmd = '';
  let horaInicio = '';
  let esTodoElDia = false;
  let duracionMinutos: number | null = null;

  if (evento.start?.dateTime) {
    const startDate = new Date(evento.start.dateTime);
    if (!Number.isNaN(startDate.getTime())) {
      fechaYmd = `${startDate.getFullYear()}-${pad2(startDate.getMonth() + 1)}-${pad2(startDate.getDate())}`;
      horaInicio = `${pad2(startDate.getHours())}:${pad2(startDate.getMinutes())}`;
      if (evento.end?.dateTime) {
        const endDate = new Date(evento.end.dateTime);
        if (!Number.isNaN(endDate.getTime())) {
          const diffMin = Math.round(
            (endDate.getTime() - startDate.getTime()) / 60_000,
          );
          if (diffMin >= 15 && diffMin <= 1440) {
            duracionMinutos = diffMin;
          }
        }
      }
    }
  } else if (evento.start?.date && /^\d{4}-\d{2}-\d{2}$/.test(evento.start.date)) {
    fechaYmd = evento.start.date;
    esTodoElDia = true;
  }

  const titulo = (evento.summary ?? '').trim();
  const matchTitulo = REGEX_TITULO_DINKY.exec(titulo);
  const zonaDeTitulo = matchTitulo
    ? matchTitulo[1].trim().slice(0, 160) || null
    : null;
  const tituloPersonalizado = Boolean(titulo && !matchTitulo);

  let notasDeDescripcion: string | null = null;
  if (typeof evento.description === 'string') {
    const descNorm = evento.description.replace(/\r\n/g, '\n');
    const marker = 'Notas de la sesión:';
    const idx = descNorm.indexOf(marker);
    if (idx !== -1) {
      const extraido = descNorm.slice(idx + marker.length).trim();
      notasDeDescripcion =
        extraido === 'Sin notas registradas.' ? '' : extraido;
    } else {
      notasDeDescripcion = descNorm.trim();
    }
  }

  return {
    fechaYmd,
    horaInicio,
    esTodoElDia,
    duracionMinutos,
    titulo,
    zonaDeTitulo,
    tituloPersonalizado,
    notasDeDescripcion,
    updatedIso: typeof evento.updated === 'string' ? evento.updated : '',
  };
}

export function extraerNotasGeneralesDesdeDescripcionPayload(
  description?: string,
): string {
  if (!description) return '';
  const descNorm = description.replace(/\r\n/g, '\n');
  const marker = 'Notas de la sesión:';
  const idx = descNorm.indexOf(marker);
  if (idx !== -1) {
    const extraido = descNorm.slice(idx + marker.length).trim();
    return extraido === 'Sin notas registradas.' ? '' : extraido;
  }
  return descNorm.trim();
}

