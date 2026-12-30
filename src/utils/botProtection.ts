/**
 * Integración cliente con Cloudflare Turnstile / Google reCAPTCHA v3 y
 * flujo anti-bot con donación estándar vía Binance Pay.
 * Si no hay site key configurada en VITE_*, el servidor igual valida
 * rate limiting, honeypot, tiempo mínimo de llenado (>= 5 s) y pases firmados.
 */

export const BINANCE_PAY_DONACION_URL = 'https://app.binance.com/uni-qr/SLEpwzHd';

const TURNSTILE_SITE_KEY = (
  import.meta.env.VITE_TURNSTILE_SITE_KEY ?? ''
).trim();
const RECAPTCHA_SITE_KEY = (
  import.meta.env.VITE_RECAPTCHA_SITE_KEY ?? ''
).trim();

type ProveedorCaptcha = 'turnstile' | 'recaptcha' | 'ninguno';

export function obtenerProveedorCaptcha(): ProveedorCaptcha {
  if (TURNSTILE_SITE_KEY) return 'turnstile';
  if (RECAPTCHA_SITE_KEY) return 'recaptcha';
  return 'ninguno';
}

export interface BotDonationRequiredInfo {
  requestId: string;
  amountUsd: number;
  amounts: number[];
  binanceUrl: string;
  expiresAt: string;
  message: string;
  reason?: string;
}

export class BotDonationRequiredError extends Error {
  readonly code = 'BOT_DONATION_REQUIRED';
  readonly info: BotDonationRequiredInfo;

  constructor(info: BotDonationRequiredInfo) {
    super(info.message);
    this.name = 'BotDonationRequiredError';
    this.info = info;
  }
}

export interface EstadoDonacionAntiBot {
  ok: boolean;
  requestId: string;
  status: 'pending' | 'confirmed' | 'expired';
  amountUsd: number;
  amounts: number[];
  binanceUrl: string;
  expiresAt: string;
  donationPassToken?: string;
  confirmadoPor?: string;
}

export interface SolicitudDonacionPendiente {
  requestId: string;
  status: 'pending' | 'confirmed' | 'expired';
  amountUsd: number;
  reason: string;
  createdAt: string;
  expiresAt: string;
  confirmedAt?: string;
  confirmedBy?: string;
  note?: string;
}

interface GrecaptchaLike {
  ready: (cb: () => void) => void;
  execute: (siteKey: string, opts: { action: string }) => Promise<string>;
}

interface TurnstileLike {
  render: (
    container: HTMLElement | string,
    opts: {
      sitekey: string;
      action?: string;
      size?: 'invisible' | 'normal' | 'compact';
      callback?: (token: string) => void;
      'error-callback'?: () => void;
      'timeout-callback'?: () => void;
    },
  ) => string;
  remove?: (widgetId: string) => void;
}

const cargadoresScript = new Map<string, Promise<void>>();

function cargarScriptExterno(src: string): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  const previo = cargadoresScript.get(src);
  if (previo) return previo;
  const promesa = new Promise<void>((resolve, reject) => {
    const existente = document.querySelector<HTMLScriptElement>(
      `script[src="${src}"]`,
    );
    if (existente) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error('No se pudo cargar la verificación de seguridad.'));
    document.head.appendChild(script);
  });
  cargadoresScript.set(src, promesa);
  return promesa;
}

async function ejecutarTurnstile(action: string): Promise<string> {
  await cargarScriptExterno(
    'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',
  );
  const turnstile = (
    window as unknown as { turnstile?: TurnstileLike }
  ).turnstile;
  if (!turnstile || typeof document === 'undefined') return '';

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.width = '0';
  container.style.height = '0';
  container.style.overflow = 'hidden';
  container.setAttribute('aria-hidden', 'true');
  document.body.appendChild(container);

  return new Promise<string>((resolve) => {
    let widgetId = '';
    let finalizado = false;
    const limpiar = (token: string) => {
      if (finalizado) return;
      finalizado = true;
      window.clearTimeout(timer);
      try {
        if (widgetId && turnstile.remove) turnstile.remove(widgetId);
      } catch {
        // noop
      }
      container.remove();
      resolve(token);
    };
    const timer = window.setTimeout(() => limpiar(''), 10_000);
    try {
      widgetId = turnstile.render(container, {
        sitekey: TURNSTILE_SITE_KEY,
        action,
        size: 'invisible',
        callback: (token) => limpiar(token),
        'error-callback': () => limpiar(''),
        'timeout-callback': () => limpiar(''),
      });
    } catch {
      limpiar('');
    }
  });
}

async function ejecutarRecaptcha(action: string): Promise<string> {
  await cargarScriptExterno(
    `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(RECAPTCHA_SITE_KEY)}`,
  );
  const grecaptcha = (
    window as unknown as { grecaptcha?: GrecaptchaLike }
  ).grecaptcha;
  if (!grecaptcha) return '';

  return new Promise<string>((resolve) => {
    const timer = window.setTimeout(() => resolve(''), 8_000);
    try {
      grecaptcha.ready(() => {
        grecaptcha
          .execute(RECAPTCHA_SITE_KEY, { action })
          .then((token) => {
            window.clearTimeout(timer);
            resolve(token || '');
          })
          .catch(() => {
            window.clearTimeout(timer);
            resolve('');
          });
      });
    } catch {
      window.clearTimeout(timer);
      resolve('');
    }
  });
}

export async function obtenerTokenCaptcha(action: string): Promise<string> {
  const proveedor = obtenerProveedorCaptcha();
  if (proveedor === 'ninguno') return '';
  try {
    if (proveedor === 'turnstile') return await ejecutarTurnstile(action);
    return await ejecutarRecaptcha(action);
  } catch {
    return '';
  }
}

/**
 * Solicita al servidor verificar rate limit, honeypot, captcha, tiempo mínimo
 * de llenado (>= 5 s en agendado) o un pase firmado de donación confirmada.
 * Si el servidor detecta actividad inusual y exige donación estándar, lanza
 * `BotDonationRequiredError` para mostrar el modal de Binance Pay sin crear la sesión.
 */
export async function verificarEnvioPublicoServidor(opciones: {
  action: string;
  honeypot?: string;
  correo?: string;
  formLoadedAt?: number;
  donationPassToken?: string;
}): Promise<void> {
  const honeypot = (opciones.honeypot ?? '').trim();
  const donationPassToken = (opciones.donationPassToken ?? '').trim();
  const captchaToken = donationPassToken
    ? ''
    : await obtenerTokenCaptcha(opciones.action);
  const proveedor = obtenerProveedorCaptcha();

  let response: Response;
  try {
    response = await fetch('/api/publico/verificar-bot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: opciones.action,
        captchaToken,
        website: honeypot,
        ...(typeof opciones.formLoadedAt === 'number'
          ? { formLoadedAt: opciones.formLoadedAt }
          : {}),
        ...(donationPassToken ? { donationPassToken } : {}),
      }),
    });
  } catch {
    // En entornos offline/Capacitor sin servidor propio, continuar solo si no hay captcha/pase requerido
    if (donationPassToken) {
      throw new Error(
        'No pudimos confirmar tu comprobante de donación en este momento. Verifica tu conexión.',
      );
    }
    if (proveedor !== 'ninguno' && !captchaToken) {
      throw new Error(
        'No pudimos completar la verificación anti-bot. Revisa tu conexión e intenta nuevamente.',
      );
    }
    if (honeypot) {
      throw new Error('Solicitud rechazada por validación de seguridad.');
    }
    return;
  }

  if (response.ok) return;

  const data = (await response.json().catch(() => ({}))) as {
    code?: string;
    requestId?: string;
    amountUsd?: number;
    amounts?: number[];
    binanceUrl?: string;
    expiresAt?: string;
    message?: string;
    error?: string;
    reason?: string;
  };

  if (
    response.status === 403 &&
    data.code === 'BOT_DONATION_REQUIRED' &&
    typeof data.requestId === 'string' &&
    data.requestId
  ) {
    throw new BotDonationRequiredError({
      requestId: data.requestId,
      amountUsd: typeof data.amountUsd === 'number' ? data.amountUsd : 5,
      amounts:
        Array.isArray(data.amounts) && data.amounts.length > 0
          ? data.amounts.filter((n): n is number => typeof n === 'number')
          : [5, 10, 20],
      binanceUrl:
        typeof data.binanceUrl === 'string' &&
        data.binanceUrl.startsWith('https://')
          ? data.binanceUrl
          : BINANCE_PAY_DONACION_URL,
      expiresAt:
        typeof data.expiresAt === 'string' && data.expiresAt
          ? data.expiresAt
          : new Date(Date.now() + 15 * 60_000).toISOString(),
      message:
        data.message ||
        data.error ||
        'Detectamos actividad inusual. Para continuar, realiza una donación estándar de $5.',
      reason: data.reason,
    });
  }

  throw new Error(
    data.error ||
      data.message ||
      'No pudimos validar tu solicitud por motivos de seguridad. Intenta en unos minutos.',
  );
}

export async function seleccionarMontoDonacionAntiBot(
  requestId: string,
  amountUsd: number,
): Promise<EstadoDonacionAntiBot> {
  const response = await fetch('/api/antibot/donacion/iniciar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requestId, amountUsd }),
  });
  const data = (await response.json().catch(() => ({}))) as Partial<EstadoDonacionAntiBot> & {
    error?: string;
  };
  if (!response.ok || !data.requestId) {
    throw new Error(
      data.error || 'No pudimos actualizar el monto de donación.',
    );
  }
  return {
    ok: true,
    requestId: data.requestId,
    status: data.status ?? 'pending',
    amountUsd: typeof data.amountUsd === 'number' ? data.amountUsd : amountUsd,
    amounts: Array.isArray(data.amounts) ? data.amounts : [5, 10, 20],
    binanceUrl: data.binanceUrl || BINANCE_PAY_DONACION_URL,
    expiresAt: data.expiresAt || new Date(Date.now() + 15 * 60_000).toISOString(),
    ...(data.donationPassToken ? { donationPassToken: data.donationPassToken } : {}),
  };
}

export async function consultarEstadoDonacionAntiBot(
  requestId: string,
): Promise<EstadoDonacionAntiBot> {
  const response = await fetch(
    `/api/antibot/donacion/estado/${encodeURIComponent(requestId)}`,
    { method: 'GET' },
  );
  const data = (await response.json().catch(() => ({}))) as Partial<EstadoDonacionAntiBot> & {
    error?: string;
  };
  if (!response.ok || !data.requestId) {
    throw new Error(data.error || 'La solicitud de verificación expiró o no existe.');
  }
  return {
    ok: true,
    requestId: data.requestId,
    status: data.status ?? 'expired',
    amountUsd: typeof data.amountUsd === 'number' ? data.amountUsd : 5,
    amounts: Array.isArray(data.amounts) ? data.amounts : [5, 10, 20],
    binanceUrl: data.binanceUrl || BINANCE_PAY_DONACION_URL,
    expiresAt: data.expiresAt || new Date().toISOString(),
    ...(data.donationPassToken ? { donationPassToken: data.donationPassToken } : {}),
    ...(data.confirmadoPor ? { confirmadoPor: data.confirmadoPor } : {}),
  };
}

export async function listarDonacionesAntiBotPendientes(
  idToken: string,
): Promise<SolicitudDonacionPendiente[]> {
  const response = await fetch('/api/antibot/donacion/pendientes', {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  const data = (await response.json().catch(() => ({}))) as {
    items?: SolicitudDonacionPendiente[];
    error?: string;
  };
  if (!response.ok) {
    throw new Error(data.error || 'No se pudieron cargar las verificaciones.');
  }
  return Array.isArray(data.items) ? data.items : [];
}

export async function confirmarDonacionAntiBotManual(
  idToken: string,
  requestId: string,
  nota?: string,
): Promise<void> {
  const response = await fetch('/api/antibot/donacion/confirmar-manual', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ requestId, nota: nota ?? '' }),
  });
  const data = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo confirmar la donación.');
  }
}
