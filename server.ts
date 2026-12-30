import 'dotenv/config';
import express from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import {
  createHash,
  createHmac,
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';

const scryptAsync = promisify(scryptCb);
import {
  getApps as getClientApps,
  initializeApp as initializeClientApp,
} from 'firebase/app';
import {
  doc as clientDoc,
  getDoc as getClientDoc,
  getFirestore as getClientFirestore,
} from 'firebase/firestore';
import {
  calcularDiagnosticoPiezas,
  calcularDiagnosticoSesion,
} from './src/engine/archetypeEngine.ts';
import { BRAND_CONFIG } from './src/config/marca.ts';
import {
  contieneHtmlOPeligro,
  esCorreoValido,
  esTelefonoValidoOpcional,
  esUrlHttpsValida,
  sanitizarTextoPlano,
} from './src/utils/sanitizacion.ts';
import {
  BLOQUE_I_OPCIONES,
  BLOQUE_II_OPCIONES,
  BLOQUE_III_OPCIONES,
  BLOQUE_IV_OPCIONES,
} from './src/types/dinky.ts';
import {
  procesarComandoAsistenteLocal,
  type ContextoAsistenteEstudio,
  type EstadoFlujoAsistente,
  type IdiomaAsistente,
} from './src/utils/asistenteReglas.ts';

const PORT = Number.parseInt(process.env.PORT || '3000', 10) || 3000;
const STUDIO_OWNER_EMAIL = 'ibrahimgomez13@gmail.com';
const BINANCE_PAY_DONACION_URL = 'https://app.binance.com/uni-qr/SLEpwzHd';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as {
  projectId: string;
  appId?: string;
  apiKey?: string;
  authDomain?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  firestoreDatabaseId?: string;
};

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);
const adminDb = firebaseConfig.firestoreDatabaseId
  ? getFirestore(adminApp, firebaseConfig.firestoreDatabaseId)
  : getFirestore(adminApp);

const publicClientApp =
  getClientApps().find((a) => a.name === 'public-rules-client') ??
  initializeClientApp(firebaseConfig, 'public-rules-client');
const publicDb = firebaseConfig.firestoreDatabaseId
  ? getClientFirestore(publicClientApp, firebaseConfig.firestoreDatabaseId)
  : getClientFirestore(publicClientApp);

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Headers de seguridad y CSP (en desarrollo permite el iframe de vista previa)
  const cspFrameAncestors = IS_PRODUCTION
    ? "frame-ancestors 'none'"
    : "frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.run.app";
  const cspHeader = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
    cspFrameAncestors,
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.google.com https://www.gstatic.com https://challenges.cloudflare.com https://apis.google.com https://pagead2.googlesyndication.com https://adservice.google.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://*.gstatic.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://challenges.cloudflare.com https://www.google.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net wss://*.firebaseio.com",
    "frame-src 'self' https://challenges.cloudflare.com https://www.google.com https://*.firebaseapp.com https://accounts.google.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com",
  ].join('; ');

  app.use((_req, res, next) => {
    res.setHeader('Content-Security-Policy', cspHeader);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains',
    );
    res.setHeader(
      'Permissions-Policy',
      'camera=(self), microphone=(self), geolocation=(), payment=()',
    );
    if (IS_PRODUCTION) {
      res.setHeader('X-Frame-Options', 'DENY');
    }
    next();
  });

  app.use(express.json({ limit: '4mb' }));

  const OPCIONES_VALIDAS_BLOQUE_I = new Set<string>([
    'I.A',
    'I.B',
    'I.C',
    'I.D',
    ...BLOQUE_I_OPCIONES,
  ]);
  const OPCIONES_VALIDAS_BLOQUE_II = new Set<string>([
    'II.A',
    'II.B',
    'II.C',
    'II.D',
    ...BLOQUE_II_OPCIONES,
  ]);
  const OPCIONES_VALIDAS_BLOQUE_III = new Set<string>([
    'III.A',
    'III.B',
    'III.C',
    'III.D',
    'III.A La Escala - Grande',
    'III.B La Escala - Pequeño',
    ...BLOQUE_III_OPCIONES,
  ]);
  const OPCIONES_VALIDAS_BLOQUE_IV = new Set<string>([
    'IV.A',
    'IV.B',
    'IV.C',
    'IV.D',
    ...BLOQUE_IV_OPCIONES,
  ]);

  const RATE_LIMIT_WINDOW_MS = 60_000;
  const PUBLIC_WRITE_MAX = 15;
  const PUBLIC_READ_MAX = 60;
  const PUBLIC_WRITE_BAN_MS = 10 * 60_000;
  const PUBLIC_READ_BAN_MS = 5 * 60_000;
  const rateHitsWrite = new Map<string, number[]>();
  const rateHitsRead = new Map<string, number[]>();
  const blockedIps = new Map<string, number>();

  const podarMapaRateLimit = (mapa: Map<string, number[]>, ahora: number) => {
    if (mapa.size <= 1000) return;
    for (const [clave, marcas] of mapa.entries()) {
      const vigentes = marcas.filter((ts) => ahora - ts < RATE_LIMIT_WINDOW_MS);
      if (vigentes.length === 0) {
        mapa.delete(clave);
      } else {
        mapa.set(clave, vigentes);
      }
    }
  };

  const verificarRateLimit = (
    ip: string,
    tipo: 'write' | 'read',
  ): { permitido: boolean; retryAfterSec: number; bloqueado?: boolean } => {
    const ahora = Date.now();
    const banUntil = blockedIps.get(ip);
    if (banUntil && ahora < banUntil) {
      return {
        permitido: false,
        bloqueado: true,
        retryAfterSec: Math.ceil((banUntil - ahora) / 1000),
      };
    }
    if (banUntil && ahora >= banUntil) {
      blockedIps.delete(ip);
    }

    const mapa = tipo === 'write' ? rateHitsWrite : rateHitsRead;
    const limite = tipo === 'write' ? PUBLIC_WRITE_MAX : PUBLIC_READ_MAX;
    const banMs = tipo === 'write' ? PUBLIC_WRITE_BAN_MS : PUBLIC_READ_BAN_MS;

    podarMapaRateLimit(mapa, ahora);
    if (blockedIps.size > 2000) {
      for (const [k, exp] of blockedIps.entries()) {
        if (ahora >= exp) blockedIps.delete(k);
      }
    }

    const previos = mapa.get(ip) ?? [];
    const recientes = previos.filter((ts) => ahora - ts < RATE_LIMIT_WINDOW_MS);

    if (recientes.length >= limite * 2) {
      blockedIps.set(ip, ahora + banMs);
      mapa.delete(ip);
      return {
        permitido: false,
        bloqueado: true,
        retryAfterSec: Math.ceil(banMs / 1000),
      };
    }

    recientes.push(ahora);
    mapa.set(ip, recientes);

    if (recientes.length > limite) {
      const msRestantes = Math.max(
        1000,
        RATE_LIMIT_WINDOW_MS - (ahora - recientes[0]),
      );
      return {
        permitido: false,
        retryAfterSec: Math.ceil(msRestantes / 1000),
      };
    }

    return { permitido: true, retryAfterSec: 0 };
  };

  const verificarRateLimitPublico = (ip: string) =>
    verificarRateLimit(ip, 'write');

  const TURNSTILE_SECRET = (process.env.TURNSTILE_SECRET_KEY || '').trim();
  const RECAPTCHA_SECRET = (process.env.RECAPTCHA_SECRET_KEY || '').trim();

  const DONATION_REQUEST_TTL_MS = 15 * 60_000;
  const MIN_BOOKING_ELAPSED_MS = 5_000;
  const DONATION_FIXED_AMOUNTS = [5, 10, 20] as const;
  const BINANCE_PAY_WEBHOOK_SECRET = (
    process.env.BINANCE_PAY_WEBHOOK_SECRET || ''
  ).trim();
  const ANTIBOT_TOKEN_SECRET =
    (process.env.STUDIO_SECURITY_SECRET || '').trim() ||
    randomBytes(32).toString('hex');

  type EstadoDonacionBot = 'pending' | 'confirmed' | 'expired';

  interface SolicitudDonacionBot {
    requestId: string;
    status: EstadoDonacionBot;
    amountUsd: number;
    reason: 'fast_submit' | 'honeypot' | 'captcha' | 'missing_timing';
    createdAtMs: number;
    expiresAtMs: number;
    confirmedAtMs?: number;
    confirmedBy?: string;
    note?: string;
    passToken?: string;
    consumed?: boolean;
  }

  const solicitudesDonacionBot = new Map<string, SolicitudDonacionBot>();
  const tokensDonacionConsumidos = new Map<string, number>();

  const podarSolicitudesDonacionBot = (ahora: number) => {
    for (const [id, item] of solicitudesDonacionBot.entries()) {
      if (item.status === 'pending' && ahora > item.expiresAtMs) {
        item.status = 'expired';
        item.passToken = undefined;
      }
      // Mantener registros expirados/confirmados hasta 2 horas para auditoría corta en memoria
      if (ahora - item.createdAtMs > 2 * 60 * 60_000) {
        solicitudesDonacionBot.delete(id);
      }
    }
    if (solicitudesDonacionBot.size > 1000) {
      const oldestKey = solicitudesDonacionBot.keys().next().value;
      if (oldestKey) solicitudesDonacionBot.delete(oldestKey);
    }
    for (const [hash, exp] of tokensDonacionConsumidos.entries()) {
      if (ahora > exp) tokensDonacionConsumidos.delete(hash);
    }
  };

  const emitirPaseDonacionFirmado = (
    requestId: string,
    expiresAtMs: number,
  ): string => {
    const nonce = randomBytes(8).toString('hex');
    const payload = `${requestId}.${expiresAtMs}.${nonce}`;
    const sig = createHmac('sha256', ANTIBOT_TOKEN_SECRET)
      .update(payload)
      .digest('hex');
    return `${payload}.${sig}`;
  };

  const verificarYConsumirPaseDonacion = (tokenRaw: unknown): boolean => {
    if (typeof tokenRaw !== 'string' || !tokenRaw || tokenRaw.length > 512) {
      return false;
    }
    const parts = tokenRaw.split('.');
    if (parts.length !== 4) return false;
    const [requestId, expStr, nonce, sig] = parts;
    if (!/^DON-[A-Z0-9]{8,24}$/.test(requestId) || !/^[a-f0-9]{16}$/.test(nonce)) {
      return false;
    }
    const expMs = Number(expStr);
    const ahora = Date.now();
    if (!Number.isFinite(expMs) || ahora > expMs) return false;

    const esperado = createHmac('sha256', ANTIBOT_TOKEN_SECRET)
      .update(`${requestId}.${expStr}.${nonce}`)
      .digest('hex');
    const a = Buffer.from(sig, 'hex');
    const b = Buffer.from(esperado, 'hex');
    if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

    const tokenHash = createHash('sha256').update(tokenRaw, 'utf8').digest('hex');
    if (tokensDonacionConsumidos.has(tokenHash)) return false;

    const sol = solicitudesDonacionBot.get(requestId);
    if (!sol || sol.status !== 'confirmed' || sol.consumed) return false;

    sol.consumed = true;
    tokensDonacionConsumidos.set(tokenHash, expMs);
    return true;
  };

  const crearSolicitudDonacionBot = (
    reason: SolicitudDonacionBot['reason'],
  ): SolicitudDonacionBot => {
    const ahora = Date.now();
    podarSolicitudesDonacionBot(ahora);
    const requestId = `DON-${randomBytes(6).toString('hex').toUpperCase()}`;
    const registro: SolicitudDonacionBot = {
      requestId,
      status: 'pending',
      amountUsd: 5,
      reason,
      createdAtMs: ahora,
      expiresAtMs: ahora + DONATION_REQUEST_TTL_MS,
    };
    solicitudesDonacionBot.set(requestId, registro);

    // Persistencia opcional best-effort si Admin SDK tiene credenciales IAM
    void adminDb
      .collection('antibot_donaciones')
      .doc(requestId)
      .set({
        requestId,
        status: registro.status,
        amountUsd: registro.amountUsd,
        reason: registro.reason,
        createdAt: new Date(registro.createdAtMs).toISOString(),
        expiresAt: new Date(registro.expiresAtMs).toISOString(),
      })
      .catch(() => {});

    return registro;
  };

  const confirmarSolicitudDonacionBot = (
    requestId: string,
    confirmedBy: string,
    note?: string,
  ): { ok: true; item: SolicitudDonacionBot } | { ok: false; status: 404 | 410; error: string } => {
    const ahora = Date.now();
    podarSolicitudesDonacionBot(ahora);
    const item = solicitudesDonacionBot.get(requestId);
    if (!item) {
      return {
        ok: false,
        status: 404,
        error: 'Solicitud de verificación no encontrada o ya expiró.',
      };
    }
    if (item.status === 'expired' || ahora > item.expiresAtMs) {
      item.status = 'expired';
      item.passToken = undefined;
      return {
        ok: false,
        status: 410,
        error: 'La solicitud de donación expiró (límite de 15 minutos).',
      };
    }
    if (item.status !== 'confirmed') {
      item.status = 'confirmed';
      item.confirmedAtMs = ahora;
      item.confirmedBy = confirmedBy.slice(0, 120);
      item.note = sanitizarTextoPlano(note ?? '', 200);
      // Pase de un solo uso válido por 20 minutos para finalizar el agendado
      item.passToken = emitirPaseDonacionFirmado(
        item.requestId,
        ahora + 20 * 60_000,
      );
      void adminDb
        .collection('antibot_donaciones')
        .doc(requestId)
        .set(
          {
            status: 'confirmed',
            confirmedAt: new Date(ahora).toISOString(),
            confirmedBy: item.confirmedBy,
            note: item.note,
          },
          { merge: true },
        )
        .catch(() => {});
    }
    return { ok: true, item };
  };

  const verificarCaptchaDetallado = async (
    req: express.Request,
    remoteIp: string,
  ): Promise<{
    ok: boolean;
    reason?: 'honeypot' | 'captcha' | 'fast_submit' | 'missing_timing';
    error?: string;
  }> => {
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const honeypot =
      typeof body.website === 'string'
        ? body.website.trim()
        : typeof body._hp === 'string'
          ? body._hp.trim()
          : '';
    if (honeypot) {
      return {
        ok: false,
        reason: 'honeypot',
        error: 'Solicitud rechazada por protección anti-bots.',
      };
    }

    const action = typeof body.action === 'string' ? body.action.trim() : '';
    if (action === 'agendar_sesion') {
      const formLoadedAt =
        typeof body.formLoadedAt === 'number' && Number.isFinite(body.formLoadedAt)
          ? body.formLoadedAt
          : null;
      if (formLoadedAt === null) {
        return {
          ok: false,
          reason: 'missing_timing',
          error: 'No pudimos validar el tiempo de llenado del formulario.',
        };
      }
      const elapsedMs = Date.now() - formLoadedAt;
      if (elapsedMs < MIN_BOOKING_ELAPSED_MS || elapsedMs > 24 * 60 * 60_000) {
        return {
          ok: false,
          reason: 'fast_submit',
          error: 'El formulario se envió demasiado rápido.',
        };
      }
    }

    if (!TURNSTILE_SECRET && !RECAPTCHA_SECRET) {
      return { ok: true };
    }

    const tokenBody =
      typeof body.captchaToken === 'string' ? body.captchaToken.trim() : '';
    const tokenHeader =
      typeof req.headers['x-captcha-token'] === 'string'
        ? req.headers['x-captcha-token'].trim()
        : '';
    const token = tokenBody || tokenHeader;
    if (!token || token.length > 4096) {
      return {
        ok: false,
        reason: 'captcha',
        error: 'Verificación anti-bot requerida. Recarga la página e intenta de nuevo.',
      };
    }

    try {
      const params = new URLSearchParams();
      if (TURNSTILE_SECRET) {
        params.set('secret', TURNSTILE_SECRET);
        params.set('response', token);
        if (remoteIp && remoteIp !== 'unknown') params.set('remoteip', remoteIp);
        const resp = await fetch(
          'https://challenges.cloudflare.com/turnstile/v0/siteverify',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: params.toString(),
          },
        );
        const data = (await resp.json().catch(() => ({}))) as {
          success?: boolean;
        };
        return data.success
          ? { ok: true }
          : {
              ok: false,
              reason: 'captcha',
              error: 'La verificación de seguridad falló.',
            };
      }

      params.set('secret', RECAPTCHA_SECRET);
      params.set('response', token);
      if (remoteIp && remoteIp !== 'unknown') params.set('remoteip', remoteIp);
      const resp = await fetch(
        'https://www.google.com/recaptcha/api/siteverify',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: params.toString(),
        },
      );
      const data = (await resp.json().catch(() => ({}))) as {
        success?: boolean;
        score?: number;
      };
      const scoreValido = typeof data.score === 'number' ? data.score >= 0.5 : true;
      return data.success && scoreValido
        ? { ok: true }
        : {
            ok: false,
            reason: 'captcha',
            error: 'Actividad sospechosa detectada. Intenta más tarde.',
          };
    } catch {
      return {
        ok: false,
        reason: 'captcha',
        error: 'No pudimos verificar la protección anti-bot en este momento.',
      };
    }
  };

  const verificarCaptchaServidor = async (
    req: express.Request,
    remoteIp: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await verificarCaptchaDetallado(req, remoteIp);
    return { ok: res.ok, error: res.error };
  };

  if (!TURNSTILE_SECRET && !RECAPTCHA_SECRET) {
    console.warn(
      'Aviso de seguridad: TURNSTILE_SECRET_KEY/RECAPTCHA_SECRET_KEY no configuradas; protección activa por rate limit, honeypot, tiempo mínimo y donación anti-bot.',
    );
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Verificación anti-bot previa al alta pública directa en Firestore (clientes / sesiones)
  app.post('/api/publico/verificar-bot', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = verificarRateLimit(clientIp, 'write');
    if (!rate.permitido) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: rate.bloqueado
          ? 'Acceso temporalmente bloqueado por exceso de solicitudes.'
          : 'Demasiadas peticiones. Espera un minuto e inténtalo de nuevo.',
      });
      return;
    }

    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};

    // Si trae un pase firmado de donación confirmada, validarlo y consumirlo (un solo uso)
    if (typeof body.donationPassToken === 'string' && body.donationPassToken.trim()) {
      const okPase = verificarYConsumirPaseDonacion(body.donationPassToken.trim());
      if (okPase) {
        res.json({ ok: true, via: 'donation_pass' });
        return;
      }
      res.status(403).json({
        error:
          'El pase de donación no es válido, ya fue utilizado o expiró. Realiza una nueva verificación.',
      });
      return;
    }

    const captcha = await verificarCaptchaDetallado(req, clientIp);
    if (!captcha.ok) {
      const action = typeof body.action === 'string' ? body.action.trim() : '';
      if (action === 'agendar_sesion') {
        const solicitud = crearSolicitudDonacionBot(captcha.reason || 'captcha');
        const msg = `Detectamos actividad inusual. Para continuar, realiza una donación estándar de $${solicitud.amountUsd}.`;
        res.status(403).json({
          code: 'BOT_DONATION_REQUIRED',
          requestId: solicitud.requestId,
          amountUsd: solicitud.amountUsd,
          amounts: [...DONATION_FIXED_AMOUNTS],
          binanceUrl: BINANCE_PAY_DONACION_URL,
          expiresAt: new Date(solicitud.expiresAtMs).toISOString(),
          reason: solicitud.reason,
          message: msg,
          error: msg,
        });
        return;
      }
      res.status(403).json({ error: captcha.error || 'Solicitud bloqueada.' });
      return;
    }
    res.json({ ok: true });
  });

  // Actualizar monto estándar elegido ($5, $10 o $20) en una solicitud anti-bot activa
  app.post('/api/antibot/donacion/iniciar', (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = verificarRateLimit(clientIp, 'write');
    if (!rate.permitido) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({ error: 'Demasiadas peticiones. Espera un momento.' });
      return;
    }

    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const requestId = typeof body.requestId === 'string' ? body.requestId.trim() : '';
    const amountRaw = typeof body.amountUsd === 'number' ? body.amountUsd : 0;
    if (!/^DON-[A-Z0-9]{8,24}$/.test(requestId)) {
      res.status(400).json({ error: 'Referencia de solicitud inválida.' });
      return;
    }
    if (!(DONATION_FIXED_AMOUNTS as readonly number[]).includes(amountRaw)) {
      res.status(400).json({ error: 'Monto inválido. Elige $5, $10 o $20.' });
      return;
    }

    const ahora = Date.now();
    podarSolicitudesDonacionBot(ahora);
    const sol = solicitudesDonacionBot.get(requestId);
    if (!sol) {
      res.status(404).json({ error: 'Solicitud no encontrada o expirada.' });
      return;
    }
    if (sol.status === 'expired' || ahora > sol.expiresAtMs) {
      sol.status = 'expired';
      res.status(410).json({
        error: 'La solicitud de verificación expiró. Vuelve a intentar el agendado.',
      });
      return;
    }
    if (sol.status === 'pending') {
      sol.amountUsd = amountRaw;
    }
    res.json({
      ok: true,
      requestId: sol.requestId,
      status: sol.status,
      amountUsd: sol.amountUsd,
      amounts: [...DONATION_FIXED_AMOUNTS],
      binanceUrl: BINANCE_PAY_DONACION_URL,
      expiresAt: new Date(sol.expiresAtMs).toISOString(),
      ...(sol.status === 'confirmed' && !sol.consumed && sol.passToken
        ? { donationPassToken: sol.passToken }
        : {}),
    });
  });

  // Consultar estado de la solicitud anti-bot (el frontend hace polling cada pocos segundos)
  app.get('/api/antibot/donacion/estado/:requestId', (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = verificarRateLimit(clientIp, 'read');
    if (!rate.permitido) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({ error: 'Demasiadas consultas.' });
      return;
    }

    const requestId = (req.params.requestId || '').trim();
    if (!/^DON-[A-Z0-9]{8,24}$/.test(requestId)) {
      res.status(400).json({ error: 'Referencia inválida.' });
      return;
    }

    const ahora = Date.now();
    podarSolicitudesDonacionBot(ahora);
    const sol = solicitudesDonacionBot.get(requestId);
    if (!sol) {
      res.status(404).json({
        ok: false,
        status: 'expired',
        error: 'Solicitud expirada o no encontrada.',
      });
      return;
    }
    if (sol.status === 'pending' && ahora > sol.expiresAtMs) {
      sol.status = 'expired';
      sol.passToken = undefined;
    }

    res.json({
      ok: true,
      requestId: sol.requestId,
      status: sol.status,
      amountUsd: sol.amountUsd,
      amounts: [...DONATION_FIXED_AMOUNTS],
      binanceUrl: BINANCE_PAY_DONACION_URL,
      expiresAt: new Date(sol.expiresAtMs).toISOString(),
      ...(sol.status === 'confirmed' && !sol.consumed && sol.passToken
        ? { donationPassToken: sol.passToken, confirmadoPor: sol.confirmedBy }
        : {}),
    });
  });

  // Webhook firmado para confirmación automática de pago Binance Pay (falla cerrado si no hay secreto)
  app.post('/api/antibot/donacion/webhook', (req, res) => {
    if (!BINANCE_PAY_WEBHOOK_SECRET) {
      res.status(503).json({
        error:
          'Webhook de Binance Pay no configurado. Define BINANCE_PAY_WEBHOOK_SECRET o confirma manualmente desde el panel del estudio.',
      });
      return;
    }

    const sigHeader =
      typeof req.headers['x-binance-signature'] === 'string'
        ? req.headers['x-binance-signature'].trim().toLowerCase()
        : '';
    if (!sigHeader || !/^[a-f0-9]{64}$/.test(sigHeader)) {
      res.status(401).json({ error: 'Firma de webhook ausente o inválida.' });
      return;
    }

    const bodyObj =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const canonical = JSON.stringify(bodyObj);
    const esperadoHex = createHmac('sha256', BINANCE_PAY_WEBHOOK_SECRET)
      .update(canonical, 'utf8')
      .digest('hex');
    const a = Buffer.from(sigHeader, 'hex');
    const b = Buffer.from(esperadoHex, 'hex');
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      res.status(401).json({ error: 'Firma HMAC inválida.' });
      return;
    }

    const requestId =
      typeof bodyObj.requestId === 'string' ? bodyObj.requestId.trim() : '';
    const statusPago =
      typeof bodyObj.status === 'string' ? bodyObj.status.trim().toLowerCase() : '';
    if (!/^DON-[A-Z0-9]{8,24}$/.test(requestId)) {
      res.status(400).json({ error: 'requestId inválido.' });
      return;
    }
    if (statusPago !== 'paid' && statusPago !== 'confirmed') {
      res.json({ ok: true, ignored: true });
      return;
    }

    const resultado = confirmarSolicitudDonacionBot(
      requestId,
      'binance_webhook',
      sanitizarTextoPlano(bodyObj.reference ?? '', 120),
    );
    if (!resultado.ok) {
      res.status(resultado.status).json({ error: resultado.error });
      return;
    }
    res.json({ ok: true, requestId: resultado.item.requestId, status: 'confirmed' });
  });

  type AuthPanelResultado =
    | { ok: true; uid: string; email: string; esDueno: boolean; rol: string }
    | { ok: false; status: 401 | 403; error: string };

  const firestoreDbId = firebaseConfig.firestoreDatabaseId || '(default)';
  const leerDocFirestoreConToken = async (
    coleccion: string,
    docId: string,
    idToken: string,
  ): Promise<Record<string, { stringValue?: string }> | null> => {
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(docId)) return null;
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseConfig.projectId,
    )}/databases/${encodeURIComponent(firestoreDbId)}/documents/${encodeURIComponent(
      coleccion,
    )}/${encodeURIComponent(docId)}`;
    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!resp.ok) return null;
    const data = (await resp.json().catch(() => null)) as {
      fields?: Record<string, { stringValue?: string }>;
    } | null;
    return data?.fields ?? null;
  };

  const verificarUsuarioPanelServer = async (
    req: express.Request,
  ): Promise<AuthPanelResultado> => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';
    if (!token) {
      return { ok: false, status: 401, error: 'Token de autenticación requerido.' };
    }
    let decoded;
    try {
      decoded = await adminAuth.verifyIdToken(token);
    } catch {
      return { ok: false, status: 401, error: 'Sesión inválida o expirada.' };
    }
    const email = (decoded.email || '').trim().toLowerCase();
    if (!decoded.email_verified) {
      return { ok: false, status: 403, error: 'Acceso restringido a cuentas verificadas.' };
    }
    if (email === STUDIO_OWNER_EMAIL) {
      return { ok: true, uid: decoded.uid, email, esDueno: true, rol: 'Dueño' };
    }
    try {
      const artistaFields = await leerDocFirestoreConToken(
        'artistas',
        decoded.uid,
        token,
      );
      if (artistaFields && artistaFields.Estado?.stringValue === 'Activo') {
        const rol = artistaFields.Rol?.stringValue || 'Artista';
        return {
          ok: true,
          uid: decoded.uid,
          email,
          esDueno: rol === 'Dueño',
          rol,
        };
      }
      const adminFields = await leerDocFirestoreConToken('admins', decoded.uid, token);
      if (adminFields !== null) {
        return { ok: true, uid: decoded.uid, email, esDueno: true, rol: 'Dueño' };
      }
    } catch (err) {
      console.error('Error consultando rol del artista en Firestore REST:', err);
    }
    return {
      ok: false,
      status: 403,
      error: 'Acceso restringido al equipo autorizado del estudio.',
    };
  };

  // Cálculo determinista en el backend al guardar una sesión (nivel tatuador)
  app.post('/api/sesiones/calcular', async (req, res) => {
    try {
      const authRes = await verificarUsuarioPanelServer(req);
      if (!authRes.ok) {
        res.status(authRes.status).json({ error: authRes.error });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const str = (key: string) => (typeof body[key] === 'string' ? body[key] : '');
      const numOrNull = (key: string): number | null =>
        typeof body[key] === 'number' && Number.isInteger(body[key])
          ? body[key]
          : null;

      const diagnostico = calcularDiagnosticoSesion({
        Bloque_I: str('Bloque_I'),
        Bloque_II: str('Bloque_II'),
        Bloque_III: str('Bloque_III'),
        Bloque_IV: str('Bloque_IV'),
        Matiz_III: str('Matiz_III'),
        Nombre_V: str('Nombre_V'),
        Consistencia_peso: str('Consistencia_peso'),
        Consistencia_ritmo: str('Consistencia_ritmo'),
        Consistencia_vacio: str('Consistencia_vacio'),
        Consistencia_puntaje: numOrNull('Consistencia_puntaje'),
      });

      const rawPiezas = Array.isArray(body.Piezas) ? body.Piezas.slice(0, 8) : [];
      if (rawPiezas.length > 0) {
        const piezasInput = rawPiezas.map((item) => {
          const p =
            item && typeof item === 'object'
              ? (item as Record<string, unknown>)
              : {};
          const leerCampo = (k: string) =>
            typeof p[k] === 'string' ? p[k] : '';
          return {
            Bloque_I: leerCampo('Bloque_I'),
            Bloque_II: leerCampo('Bloque_II'),
            Bloque_III: leerCampo('Bloque_III'),
            Bloque_IV: leerCampo('Bloque_IV'),
            Zona: leerCampo('Zona'),
            Tamaño: leerCampo('Tamaño'),
          };
        });
        const calculoPiezas = calcularDiagnosticoPiezas(piezasInput, {
          Nombre_V: str('Nombre_V'),
          Consistencia_peso: str('Consistencia_peso'),
          Consistencia_ritmo: str('Consistencia_ritmo'),
          Consistencia_vacio: str('Consistencia_vacio'),
          Consistencia_puntaje: numOrNull('Consistencia_puntaje'),
        });
        if (
          piezasInput.length > 1 &&
          calculoPiezas.sesionesRecomendadasTotales
        ) {
          diagnostico.Sesiones_recomendadas =
            calculoPiezas.sesionesRecomendadasTotales;
        }
        res.json({
          diagnostico,
          piezas: calculoPiezas.piezas,
          totalCm: calculoPiezas.totalCm,
        });
        return;
      }

      res.json({ diagnostico });
    } catch (err) {
      console.error('Error verificando token o calculando diagnóstico:', err);
      res.status(401).json({ error: 'Sesión inválida o expirada.' });
    }
  });

  // Cálculo determinista público para flujo de descubrimiento (sin autenticación, sin escritura en BD)
  app.post('/api/sesiones/calcular-publico', (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = verificarRateLimitPublico(clientIp);
    if (!rate.permitido) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Demasiadas peticiones. Espera un minuto e inténtalo de nuevo.',
      });
      return;
    }

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ error: 'Cuerpo de petición inválido.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const leerBloque = (key: string): string | null =>
      typeof body[key] === 'string' ? body[key].trim() : null;

    const bloqueI = leerBloque('Bloque_I');
    const bloqueII = leerBloque('Bloque_II');
    const bloqueIII = leerBloque('Bloque_III');
    const bloqueIV = leerBloque('Bloque_IV');

    if (
      !bloqueI ||
      !OPCIONES_VALIDAS_BLOQUE_I.has(bloqueI) ||
      !bloqueII ||
      !OPCIONES_VALIDAS_BLOQUE_II.has(bloqueII) ||
      !bloqueIII ||
      !OPCIONES_VALIDAS_BLOQUE_III.has(bloqueIII) ||
      !bloqueIV ||
      !OPCIONES_VALIDAS_BLOQUE_IV.has(bloqueIV)
    ) {
      res.status(400).json({
        error:
          'Los bloques I, II, III y IV deben ser opciones válidas (I.A–I.D, II.A–II.D, III.A–III.D, IV.A–IV.D).',
      });
      return;
    }

    if (
      body.Matiz_III !== undefined &&
      (typeof body.Matiz_III !== 'string' || body.Matiz_III.trim().length > 40)
    ) {
      res.status(400).json({ error: 'Matiz_III inválido.' });
      return;
    }

    const matizIII =
      typeof body.Matiz_III === 'string' ? body.Matiz_III.trim() : '';

    const diagnostico = calcularDiagnosticoSesion({
      Bloque_I: bloqueI,
      Bloque_II: bloqueII,
      Bloque_III: bloqueIII,
      Bloque_IV: bloqueIV,
      Matiz_III: matizIII,
    });

    res.json({
      Arquetipo: diagnostico.Arquetipo,
      Consistencia: diagnostico.Consistencia,
      Estilo_recomendado: diagnostico.Estilo_recomendado,
      Tamaño_recomendado: diagnostico.Tamaño_recomendado,
      Sesiones_recomendadas: diagnostico.Sesiones_recomendadas,
      Presupuesto_estimado: diagnostico.Presupuesto_estimado,
      Frase_autor: diagnostico.Frase_autor,
    });
  });

  // Validación pública controlada para clientes recurrentes (sin privilegios Admin; obedece firestore.rules)
  const normalizarCorreoRecurrente = (valor: string): string =>
    (valor ?? '').trim().toLowerCase();
  const normalizarCedulaRecurrente = (valor: string): string =>
    (valor ?? '').trim().replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const normalizarTelefonoClaveRecurrente = (valor: string): string => {
    const digits = (valor ?? '').replace(/\D/g, '');
    return digits.length >= 10 ? digits.slice(-10) : digits;
  };
  const calcularHashRecurrente = (
    correo: string,
    cedula: string,
    telefono: string,
  ): string => {
    const clave = `${normalizarCorreoRecurrente(correo)}|${normalizarCedulaRecurrente(cedula)}|${normalizarTelefonoClaveRecurrente(telefono)}`;
    return createHash('sha256').update(clave, 'utf8').digest('hex');
  };

  app.post('/api/clientes/validar-recurrente', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = verificarRateLimitPublico(clientIp);
    if (!rate.permitido) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Demasiadas peticiones. Espera un minuto e inténtalo de nuevo.',
      });
      return;
    }

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ error: 'Cuerpo de petición inválido.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const correoRaw = typeof body.correo === 'string' ? body.correo : '';
    const cedulaRaw = typeof body.cedula === 'string' ? body.cedula : '';
    const telefonoRaw = typeof body.telefono === 'string' ? body.telefono : '';

    const correoNorm = normalizarCorreoRecurrente(correoRaw).slice(0, 180);
    const cedulaNorm = normalizarCedulaRecurrente(cedulaRaw);
    const telDigits = normalizarTelefonoClaveRecurrente(telefonoRaw);

    const MENSAJE_INVALIDO =
      'No pudimos verificar tu identidad. Si crees que es un error, contacta al estudio.';

    if (
      !correoNorm ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoNorm) ||
      cedulaNorm.length < 4 ||
      cedulaNorm.length > 40 ||
      telDigits.length < 6 ||
      telDigits.length > 20
    ) {
      res.status(401).json({ error: MENSAJE_INVALIDO });
      return;
    }

    const lookupHash = calcularHashRecurrente(correoNorm, cedulaRaw, telefonoRaw);

    try {
      const snap = await getClientDoc(
        clientDoc(publicDb, 'clientes_recurrentes_publico', lookupHash),
      );
      if (!snap.exists()) {
        res.status(401).json({ error: MENSAJE_INVALIDO });
        return;
      }

      const raw = snap.data() as Record<string, unknown>;
      const correoDoc =
        typeof raw.Correo === 'string'
          ? normalizarCorreoRecurrente(raw.Correo)
          : '';
      if (correoDoc !== correoNorm) {
        res.status(401).json({ error: MENSAJE_INVALIDO });
        return;
      }

      const citasRaw = Array.isArray(raw.Citas_pendientes)
        ? raw.Citas_pendientes.slice(0, 10)
        : [];
      const citasPendientes = citasRaw
        .filter((item): item is Record<string, unknown> =>
          Boolean(item && typeof item === 'object' && !Array.isArray(item)),
        )
        .map((c) => ({
          ID_sesion: typeof c.ID_sesion === 'string' ? c.ID_sesion : '',
          Fecha_sesión:
            typeof c['Fecha_sesión'] === 'string' ? c['Fecha_sesión'] : '',
          Zona: typeof c.Zona === 'string' ? c.Zona : 'Por definir',
          Arquetipo: typeof c.Arquetipo === 'string' ? c.Arquetipo : 'No definido',
          Estado: typeof c.Estado === 'string' ? c.Estado : 'Pendiente',
        }))
        .filter((c) => c.ID_sesion);

      res.json({
        Cliente_ID: typeof raw.Cliente_ID === 'string' ? raw.Cliente_ID : '',
        Nombre: typeof raw.Nombre === 'string' ? raw.Nombre : '',
        Correo: correoDoc,
        Ultimo_arquetipo:
          typeof raw.Ultimo_arquetipo === 'string' && raw.Ultimo_arquetipo
            ? raw.Ultimo_arquetipo
            : 'Por definir',
        Fecha_ultima_sesion:
          typeof raw.Fecha_ultima_sesion === 'string'
            ? raw.Fecha_ultima_sesion
            : '',
        Citas_pendientes: citasPendientes,
      });
    } catch (err) {
      console.error('Error en validación controlada de cliente recurrente:', err);
      res.status(401).json({ error: MENSAJE_INVALIDO });
    }
  });

  const escapeHtml = (valor: string): string =>
    valor
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const construirPlantillaConfirmacionHtml = (datos: {
    nombreCliente: string;
    fechaSesion: string;
    zona: string;
    arquetipo: string;
    fraseAutor: string;
  }): string => {
    const nombre = escapeHtml(datos.nombreCliente || 'Cliente');
    const fecha = escapeHtml(datos.fechaSesion || 'Por coordinar');
    const zona = escapeHtml(datos.zona || 'Por definir');
    const tieneArquetipo =
      Boolean(datos.arquetipo) && datos.arquetipo !== 'No definido';
    const arquetipoHtml = tieneArquetipo
      ? `
              <tr>
                <td style="padding: 20px 28px 0 28px;">
                  <div style="background-color: #FAF9F6; border: 1px solid #E5E3DD; border-radius: 10px; padding: 18px 20px;">
                    <div style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #5C5B57; margin-bottom: 6px;">
                      Tu Arquetipo
                    </div>
                    <div style="font-size: 24px; font-weight: 700; color: #9E2A2B; margin-bottom: 10px;">
                      ${escapeHtml(datos.arquetipo)}
                    </div>
                    ${
                      datos.fraseAutor
                        ? `<div style="font-family: Georgia, serif; font-style: italic; font-size: 15px; line-height: 1.6; color: #141413; border-top: 1px solid #E5E3DD; padding-top: 10px;">
                      ${escapeHtml(datos.fraseAutor)}
                    </div>`
                        : ''
                    }
                  </div>
                </td>
              </tr>`
      : '';

    return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Sesión confirmada — ${escapeHtml(BRAND_CONFIG.nombreCorto)}</title>
  </head>
  <body style="margin: 0; padding: 0; background-color: #F7F6F3; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #141413;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #F7F6F3; padding: 32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 580px; background-color: #FFFFFF; border: 1px solid #141413; border-radius: 12px; overflow: hidden;">
            <tr>
              <td style="padding: 24px 28px; border-bottom: 1px solid #E5E3DD;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td>
                      <div style="font-size: 24px; font-weight: 700; letter-spacing: -0.02em; color: #141413;">${escapeHtml(BRAND_CONFIG.nombreCorto)}</div>
                      <div style="font-size: 12px; color: #5C5B57; margin-top: 2px;">Estudio de Tatuajes</div>
                    </td>
                    <td align="right" valign="middle">
                      <span style="display: inline-block; padding: 5px 10px; background-color: #9E2A2B; color: #FFFFFF; font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; border-radius: 6px;">
                        Confirmada
                      </span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding: 28px 28px 8px 28px;">
                <p style="margin: 0 0 10px 0; font-size: 15px; color: #5C5B57;">Hola, <strong style="color: #141413;">${nombre}</strong></p>
                <h1 style="margin: 0; font-size: 22px; line-height: 1.35; font-weight: 700; color: #141413;">
                  Tu ritual está confirmado. Te esperamos en ${escapeHtml(BRAND_CONFIG.nombreCorto)}.
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding: 16px 28px 0 28px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top: 1px solid #E5E3DD; border-bottom: 1px solid #E5E3DD;">
                  <tr>
                    <td width="50%" style="padding: 14px 12px 14px 0; vertical-align: top;">
                      <div style="font-size: 11px; color: #5C5B57; text-transform: uppercase; letter-spacing: 0.05em;">Fecha de la sesión</div>
                      <div style="font-size: 15px; font-weight: 600; color: #141413; margin-top: 4px;">${fecha}</div>
                    </td>
                    <td width="50%" style="padding: 14px 0 14px 12px; vertical-align: top; border-left: 1px solid #E5E3DD;">
                      <div style="font-size: 11px; color: #5C5B57; text-transform: uppercase; letter-spacing: 0.05em;">Zona del cuerpo</div>
                      <div style="font-size: 15px; font-weight: 600; color: #141413; margin-top: 4px;">${zona}</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            ${arquetipoHtml}
            <tr>
              <td style="padding: 24px 28px 28px 28px; font-size: 12px; line-height: 1.6; color: #5C5B57;">
                Si necesitas reprogramar o tienes alguna duda antes de tu cita, responde directamente a este correo.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
  };

  const construirPlantillaRecordatorio48hHtml = (datos: {
    nombreCliente: string;
    fechaSesion: string;
    horaSesion: string;
    zona: string;
    arquetipo: string;
  }): string => {
    const nombre = escapeHtml(datos.nombreCliente || 'Cliente');
    const fecha = escapeHtml(datos.fechaSesion || 'Por confirmar');
    const hora = datos.horaSesion ? ` · ${escapeHtml(datos.horaSesion)}` : '';
    const zona = escapeHtml(datos.zona || 'Por definir');
    const tieneArquetipo =
      Boolean(datos.arquetipo) && datos.arquetipo !== 'No definido';
    const bloqueArquetipo = tieneArquetipo
      ? `<tr><td style="padding: 16px 28px 0 28px;"><div style="background-color: #FAF9F6; border: 1px solid #E5E3DD; border-radius: 8px; padding: 14px 18px;"><div style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #5C5B57;">Tu Arquetipo</div><div style="font-size: 20px; font-weight: 700; color: #9E2A2B; margin-top: 4px;">${escapeHtml(datos.arquetipo)}</div></div></td></tr>`
      : '';

    return `<!doctype html>
<html lang="es">
  <head><meta charset="UTF-8" /><title>Recordatorio de tu cita — ${escapeHtml(BRAND_CONFIG.nombreCorto)}</title></head>
  <body style="margin: 0; padding: 0; background-color: #F7F6F3; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #141413;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding: 32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 580px; background-color: #FFFFFF; border: 1px solid #141413; border-radius: 12px; overflow: hidden;">
          <tr><td style="padding: 22px 28px; border-bottom: 1px solid #E5E3DD;">
            <div style="font-size: 22px; font-weight: 700; color: #141413;">${escapeHtml(BRAND_CONFIG.nombreCorto)}</div>
            <div style="font-size: 12px; color: #5C5B57;">Estudio de Tatuajes · Recordatorio de cita</div>
          </td></tr>
          <tr><td style="padding: 26px 28px 8px 28px;">
            <p style="margin: 0 0 10px 0; font-size: 15px; color: #5C5B57;">Hola, <strong style="color: #141413;">${nombre}</strong></p>
            <h1 style="margin: 0 0 10px 0; font-size: 21px; line-height: 1.35; color: #141413;">Falta muy poco para tu sesión en ${escapeHtml(BRAND_CONFIG.nombreCorto)}.</h1>
            <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #5C5B57;">Nos da mucha ilusión recibirte pronto. Aquí tienes el resumen de tu cita para que vengas con calma, descansado/a y bien hidratado/a.</p>
          </td></tr>
          <tr><td style="padding: 18px 28px 0 28px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top: 1px solid #E5E3DD; border-bottom: 1px solid #E5E3DD;">
              <tr>
                <td width="50%" style="padding: 14px 12px 14px 0;"><div style="font-size: 11px; color: #5C5B57; text-transform: uppercase;">Fecha</div><div style="font-size: 15px; font-weight: 600; color: #141413; margin-top: 4px;">${fecha}${hora}</div></td>
                <td width="50%" style="padding: 14px 0 14px 12px; border-left: 1px solid #E5E3DD;"><div style="font-size: 11px; color: #5C5B57; text-transform: uppercase;">Zona</div><div style="font-size: 15px; font-weight: 600; color: #141413; margin-top: 4px;">${zona}</div></td>
              </tr>
            </table>
          </td></tr>
          ${bloqueArquetipo}
          <tr><td style="padding: 22px 28px 28px 28px; font-size: 12px; line-height: 1.6; color: #5C5B57;">Te esperamos en ${escapeHtml(BRAND_CONFIG.nombreCorto)}. Si surge cualquier imprevisto o tienes dudas antes de venir, responde a este correo.</td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
  };

  app.get('/api/notificaciones/estado', async (req, res) => {
    const authRes = await verificarUsuarioPanelServer(req);
    if (!authRes.ok) {
      res.status(authRes.status).json({ error: authRes.error });
      return;
    }
    const sendgridConfigurado = Boolean(
      (process.env.SENDGRID_API_KEY || '').trim() &&
        (process.env.SENDGRID_FROM_EMAIL || '').trim(),
    );
    const whatsappConfigurado = Boolean(
      (process.env.WHATSAPP_API_URL || '').trim() &&
        (process.env.WHATSAPP_API_TOKEN || '').trim(),
    );
    res.json({ sendgridConfigurado, whatsappConfigurado });
  });

  app.post('/api/notificaciones/recordatorio-48h', async (req, res) => {
    try {
      const authRes = await verificarUsuarioPanelServer(req);
      if (!authRes.ok) {
        res.status(authRes.status).json({ error: authRes.error });
        return;
      }

      const apiKey = (process.env.SENDGRID_API_KEY || '').trim();
      const fromEmail = (process.env.SENDGRID_FROM_EMAIL || '').trim();
      if (!apiKey || !fromEmail) {
        res.status(503).json({
          enviado: false,
          programado: false,
          motivo: 'SENDGRID_NOT_CONFIGURED',
          error:
            'SendGrid no está configurado. Los recordatorios automáticos no se enviarán.',
        });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const str = (key: string, max: number) =>
        typeof body[key] === 'string'
          ? body[key].replace(/[\r\n]+/g, ' ').trim().slice(0, max)
          : '';

      const toEmail = str('toEmail', 180).toLowerCase();
      if (!toEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail)) {
        res.status(400).json({ error: 'Correo de cliente inválido.' });
        return;
      }

      const nombreCliente = str('nombreCliente', 160) || 'Cliente';
      const fechaSesion = str('fechaSesion', 64) || 'Por confirmar';
      const horaSesion = str('horaSesion', 10);
      const zona = str('zona', 160) || 'Por definir';
      const arquetipo = str('arquetipo', 60);
      const enviarAhora = body.enviarAhora === true;
      const sendAtRaw = body.sendAtUnix;
      const sendAtUnix =
        typeof sendAtRaw === 'number' && Number.isFinite(sendAtRaw)
          ? Math.floor(sendAtRaw)
          : null;

      const ahoraSeg = Math.floor(Date.now() / 1000);
      const maxSendAtSeg = ahoraSeg + 72 * 3600 - 60;
      let sendAtFinal: number | undefined;

      if (!enviarAhora && sendAtUnix !== null) {
        if (sendAtUnix > maxSendAtSeg) {
          res.json({
            enviado: false,
            programado: false,
            motivo: 'FUERA_VENTANA_72H',
            error:
              'La fecha de recordatorio supera la ventana máxima de 72 horas de SendGrid.',
          });
          return;
        }
        if (sendAtUnix > ahoraSeg + 60) {
          sendAtFinal = sendAtUnix;
        }
      }

      const html = construirPlantillaRecordatorio48hHtml({
        nombreCliente,
        fechaSesion,
        horaSesion,
        zona,
        arquetipo,
      });

      const tieneArquetipo = Boolean(arquetipo) && arquetipo !== 'No definido';
      const textoPlano = [
        `Hola, ${nombreCliente}.`,
        '',
        `Falta muy poco para tu sesión en ${BRAND_CONFIG.nombreCorto}. Nos da mucha ilusión recibirte pronto.`,
        '',
        `Fecha: ${fechaSesion}${horaSesion ? ` · ${horaSesion}` : ''}`,
        `Zona: ${zona}`,
        ...(tieneArquetipo ? [`Arquetipo: ${arquetipo}`] : []),
        '',
        `Te esperamos en ${BRAND_CONFIG.nombreCorto}. Si tienes alguna duda, responde a este correo.`,
      ].join('\n');

      const sgPayload: Record<string, unknown> = {
        personalizations: [
          {
            to: [{ email: toEmail, name: nombreCliente }],
            subject: `Recordatorio de tu sesión en ${BRAND_CONFIG.nombreCorto}`,
            ...(sendAtFinal ? { send_at: sendAtFinal } : {}),
          },
        ],
        from: { email: fromEmail, name: BRAND_CONFIG.nombreEstudio },
        content: [
          { type: 'text/plain', value: textoPlano },
          { type: 'text/html', value: html },
        ],
      };

      const sgResponse = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(sgPayload),
      });

      if (!sgResponse.ok) {
        console.error('SendGrid recordatorio devolvió estado:', sgResponse.status);
        res.status(502).json({
          enviado: false,
          programado: false,
          motivo: 'SENDGRID_ERROR',
          error: 'No se pudo enviar o programar el recordatorio mediante SendGrid.',
        });
        return;
      }

      res.json({
        enviado: !sendAtFinal,
        programado: Boolean(sendAtFinal),
        sendAtUnix: sendAtFinal ?? null,
      });
    } catch (err) {
      console.error('Error procesando recordatorio 48h:', err);
      res.status(500).json({
        enviado: false,
        programado: false,
        motivo: 'INTERNAL_ERROR',
        error: 'Error procesando el recordatorio por correo.',
      });
    }
  });

  // Envío de correo de confirmación vía SendGrid cuando una sesión cambia a "Confirmada"
  app.post('/api/notificaciones/sesion-confirmada', async (req, res) => {
    try {
      const authRes = await verificarUsuarioPanelServer(req);
      if (!authRes.ok) {
        res.status(authRes.status).json({ error: authRes.error });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const str = (key: string, max: number) =>
        typeof body[key] === 'string'
          ? body[key].replace(/[\r\n]+/g, ' ').trim().slice(0, max)
          : '';

      const toEmail = str('toEmail', 180).toLowerCase();
      if (!toEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail)) {
        res.status(400).json({ error: 'Correo de cliente inválido.' });
        return;
      }

      const nombreCliente = str('nombreCliente', 160) || 'Cliente';
      const fechaSesion = str('fechaSesion', 64) || 'Por coordinar';
      const zona = str('zona', 160) || 'Por definir';
      const arquetipo = str('arquetipo', 60);
      const fraseAutor = str('fraseAutor', 500);

      const apiKey = (process.env.SENDGRID_API_KEY || '').trim();
      const fromEmail = (process.env.SENDGRID_FROM_EMAIL || '').trim();
      if (!apiKey || !fromEmail) {
        res.status(503).json({
          enviado: false,
          motivo: 'SENDGRID_NOT_CONFIGURED',
          error:
            'Faltan SENDGRID_API_KEY o SENDGRID_FROM_EMAIL en las variables del servidor.',
        });
        return;
      }

      const html = construirPlantillaConfirmacionHtml({
        nombreCliente,
        fechaSesion,
        zona,
        arquetipo,
        fraseAutor,
      });

      const tieneArquetipo = Boolean(arquetipo) && arquetipo !== 'No definido';
      const textoPlano = [
        `Hola, ${nombreCliente}.`,
        '',
        `Tu ritual está confirmado. Te esperamos en ${BRAND_CONFIG.nombreCorto}.`,
        '',
        `Fecha de la sesión: ${fechaSesion}`,
        `Zona del cuerpo: ${zona}`,
        ...(tieneArquetipo
          ? [
              `Arquetipo: ${arquetipo}`,
              ...(fraseAutor ? [`Frase de autor: ${fraseAutor}`] : []),
            ]
          : []),
      ].join('\n');

      const sgResponse = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [
            {
              to: [{ email: toEmail, name: nombreCliente }],
              subject: `Tu ritual en ${BRAND_CONFIG.nombreCorto} está confirmado`,
            },
          ],
          from: { email: fromEmail, name: BRAND_CONFIG.nombreEstudio },
          content: [
            { type: 'text/plain', value: textoPlano },
            { type: 'text/html', value: html },
          ],
        }),
      });

      if (!sgResponse.ok) {
        console.error('SendGrid devolvió estado:', sgResponse.status);
        res.status(502).json({
          enviado: false,
          motivo: 'SENDGRID_ERROR',
          error: 'No se pudo enviar el correo mediante SendGrid.',
        });
        return;
      }

      res.json({ enviado: true });
    } catch (err) {
      console.error('Error al procesar notificación de sesión confirmada:', err);
      res.status(500).json({
        enviado: false,
        motivo: 'INTERNAL_ERROR',
        error: 'Error procesando la notificación por correo.',
      });
    }
  });

  // Consultas de servicios (Lienzo / Programa de referido)
  type EstadoConsultaServicio =
    | 'nueva'
    | 'en_conversacion'
    | 'agendada'
    | 'archivada';

  const ESTADOS_CONSULTA_VALIDOS = new Set<EstadoConsultaServicio>([
    'nueva',
    'en_conversacion',
    'agendada',
    'archivada',
  ]);

  interface ConsultaServicioRegistro {
    id: string;
    nombre: string;
    correo: string;
    telefono?: string;
    interes: string;
    servicioInteresId?: string;
    servicioInteresTitulo?: string;
    estado: EstadoConsultaServicio;
    notasPrivadas: string;
    fechaUltimoContacto?: string;
    clienteId?: string;
    sesionId?: string;
    convertidaEn?: string;
    actualizadaEn?: string;
    creadaEn: string;
    correoEnviado: boolean;
  }

  const serializarFechaOpcional = (val: unknown): string | undefined => {
    if (!val) return undefined;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed ? trimmed.slice(0, 64) : undefined;
    }
    if (val instanceof Date && !Number.isNaN(val.getTime())) {
      return val.toISOString();
    }
    if (typeof val === 'object' && val !== null) {
      const obj = val as {
        toDate?: () => Date;
        seconds?: number;
        _seconds?: number;
      };
      if (typeof obj.toDate === 'function') {
        try {
          const d = obj.toDate();
          if (d instanceof Date && !Number.isNaN(d.getTime())) {
            return d.toISOString();
          }
        } catch {
          return undefined;
        }
      }
      const secs =
        typeof obj.seconds === 'number'
          ? obj.seconds
          : typeof obj._seconds === 'number'
            ? obj._seconds
            : null;
      if (secs !== null && Number.isFinite(secs)) {
        const d = new Date(secs * 1000);
        if (!Number.isNaN(d.getTime())) return d.toISOString();
      }
    }
    return undefined;
  };

  const normalizarConsultaRegistro = (
    raw: Partial<Record<keyof ConsultaServicioRegistro, unknown>> & { id: string },
  ): ConsultaServicioRegistro => {
    const estadoRaw = typeof raw.estado === 'string' ? raw.estado : 'nueva';
    const estado: EstadoConsultaServicio = ESTADOS_CONSULTA_VALIDOS.has(
      estadoRaw as EstadoConsultaServicio,
    )
      ? (estadoRaw as EstadoConsultaServicio)
      : 'nueva';
    const fechaUltimoContactoIso = serializarFechaOpcional(
      raw.fechaUltimoContacto,
    );
    return {
      id: raw.id,
      nombre: typeof raw.nombre === 'string' ? raw.nombre : '',
      correo: typeof raw.correo === 'string' ? raw.correo : '',
      ...(typeof raw.telefono === 'string' && raw.telefono.trim()
        ? { telefono: raw.telefono.trim().slice(0, 40) }
        : {}),
      interes: typeof raw.interes === 'string' ? raw.interes : '',
      ...(typeof raw.servicioInteresId === 'string' && raw.servicioInteresId.trim()
        ? { servicioInteresId: raw.servicioInteresId.trim().slice(0, 64) }
        : {}),
      ...(typeof raw.servicioInteresTitulo === 'string' &&
      raw.servicioInteresTitulo.trim()
        ? { servicioInteresTitulo: raw.servicioInteresTitulo.trim().slice(0, 120) }
        : {}),
      estado,
      notasPrivadas:
        typeof raw.notasPrivadas === 'string' ? raw.notasPrivadas.slice(0, 1500) : '',
      ...(fechaUltimoContactoIso
        ? { fechaUltimoContacto: fechaUltimoContactoIso }
        : {}),
      ...(typeof raw.clienteId === 'string' && raw.clienteId.trim()
        ? { clienteId: raw.clienteId.trim().slice(0, 64) }
        : {}),
      ...(typeof raw.sesionId === 'string' && raw.sesionId.trim()
        ? { sesionId: raw.sesionId.trim().slice(0, 64) }
        : {}),
      ...(typeof raw.convertidaEn === 'string' && raw.convertidaEn.trim()
        ? { convertidaEn: raw.convertidaEn.trim().slice(0, 64) }
        : {}),
      ...(typeof raw.actualizadaEn === 'string' && raw.actualizadaEn.trim()
        ? { actualizadaEn: raw.actualizadaEn.trim().slice(0, 64) }
        : {}),
      creadaEn: typeof raw.creadaEn === 'string' ? raw.creadaEn : '',
      correoEnviado: Boolean(raw.correoEnviado),
    };
  };

  const CONSULTAS_TMP_PATH = '/tmp/dinky-consultas-servicios.json';
  const leerConsultasLocal = (): ConsultaServicioRegistro[] => {
    try {
      if (!fs.existsSync(CONSULTAS_TMP_PATH)) return [];
      const raw = fs.readFileSync(CONSULTAS_TMP_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as ConsultaServicioRegistro[]) : [];
    } catch {
      return [];
    }
  };
  const guardarConsultaLocal = (registro: ConsultaServicioRegistro): void => {
    try {
      const actuales = leerConsultasLocal();
      const siguientes = [registro, ...actuales].slice(0, 200);
      fs.writeFileSync(
        CONSULTAS_TMP_PATH,
        JSON.stringify(siguientes, null, 2),
        'utf-8',
      );
    } catch (err) {
      console.error('No se pudo guardar consulta local en /tmp:', err);
    }
  };

  app.post('/api/consultas-servicios', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = verificarRateLimitPublico(clientIp);
    if (!rate.permitido) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Demasiadas peticiones. Espera un minuto e inténtalo de nuevo.',
      });
      return;
    }

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ error: 'Cuerpo de petición inválido.' });
      return;
    }

    const captcha = await verificarCaptchaServidor(req, clientIp);
    if (!captcha.ok) {
      res.status(403).json({ error: captcha.error || 'Solicitud bloqueada.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const limpiar = (key: string, max: number) =>
      sanitizarTextoPlano(body[key], max);

    const nombre = limpiar('nombre', 160);
    const correo = limpiar('correo', 180).toLowerCase();
    const telefono = limpiar('telefono', 40);
    const interes = limpiar('interes', 1500);
    const servicioInteresId = limpiar('servicioInteresId', 64).replace(
      /[^a-zA-Z0-9_-]/g,
      '',
    );
    const servicioInteresTitulo = limpiar('servicioInteresTitulo', 120);

    if (
      contieneHtmlOPeligro(nombre) ||
      contieneHtmlOPeligro(correo) ||
      contieneHtmlOPeligro(telefono) ||
      contieneHtmlOPeligro(interes) ||
      contieneHtmlOPeligro(servicioInteresTitulo)
    ) {
      res.status(400).json({
        error: 'Los campos no pueden contener código HTML ni scripts.',
      });
      return;
    }

    if (!nombre) {
      res.status(400).json({ error: 'El nombre es obligatorio.' });
      return;
    }
    if (!esCorreoValido(correo)) {
      res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
      return;
    }
    if (!esTelefonoValidoOpcional(telefono)) {
      res.status(400).json({ error: 'Ingresa un número de teléfono válido.' });
      return;
    }
    if (!interes) {
      res
        .status(400)
        .json({ error: 'Cuéntanos qué te interesa para poder contactarte.' });
      return;
    }

    const ahoraIso = new Date().toISOString();
    const registro: ConsultaServicioRegistro = normalizarConsultaRegistro({
      id: `CON-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      nombre,
      correo,
      ...(telefono ? { telefono } : {}),
      interes,
      ...(servicioInteresId ? { servicioInteresId } : {}),
      ...(servicioInteresTitulo ? { servicioInteresTitulo } : {}),
      estado: 'nueva',
      notasPrivadas: '',
      creadaEn: ahoraIso,
      actualizadaEn: ahoraIso,
      correoEnviado: false,
    });

    const apiKey = (process.env.SENDGRID_API_KEY || '').trim();
    const fromEmail = (process.env.SENDGRID_FROM_EMAIL || '').trim();
    if (apiKey && fromEmail) {
      try {
        const sgResponse = await fetch('https://api.sendgrid.com/v3/mail/send', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            personalizations: [
              {
                to: [{ email: STUDIO_OWNER_EMAIL, name: BRAND_CONFIG.nombreEstudio }],
                subject: `Nueva consulta de servicios — ${nombre}`,
              },
            ],
            from: { email: fromEmail, name: BRAND_CONFIG.nombreEstudio },
            reply_to: { email: correo, name: nombre },
            content: [
              {
                type: 'text/plain',
                value: [
                  'Nueva consulta desde Consulta de servicios:',
                  '',
                  `Nombre: ${nombre}`,
                  `Correo: ${correo}`,
                  '',
                  '¿Qué te interesa?:',
                  interes,
                ].join('\n'),
              },
              {
                type: 'text/html',
                value: `<div style="font-family: sans-serif; color: #141413; line-height: 1.6;">
                  <h2 style="margin-bottom: 12px;">Nueva consulta de servicios — ${escapeHtml(BRAND_CONFIG.nombreCorto)}</h2>
                  <p><strong>Nombre:</strong> ${escapeHtml(nombre)}</p>
                  <p><strong>Correo:</strong> ${escapeHtml(correo)}</p>
                  <p><strong>¿Qué te interesa?:</strong></p>
                  <p style="white-space: pre-line; background: #FAF9F6; padding: 12px; border: 1px solid #E5E3DD; border-radius: 8px;">${escapeHtml(interes)}</p>
                </div>`,
              },
            ],
          }),
        });
        registro.correoEnviado = sgResponse.ok;
      } catch (err) {
        console.error('Error enviando correo de consulta de servicios:', err);
      }
    }

    let persistidoRemoto = false;
    try {
      await adminDb.collection('consultas_servicios').doc(registro.id).set(registro);
      persistidoRemoto = true;
    } catch {
      // Si no hay credenciales de administrador de Firestore en el entorno, se respalda en almacenamiento local del servidor
    }

    guardarConsultaLocal(registro);

    res.status(201).json({
      ok: true,
      id: registro.id,
      correoEnviado: registro.correoEnviado,
      persistidoRemoto,
    });
  });

  app.get('/api/consultas-servicios', async (req, res) => {
    try {
      const authRes = await verificarUsuarioPanelServer(req);
      if (!authRes.ok) {
        res.status(authRes.status).json({ error: authRes.error });
        return;
      }
      if (!authRes.esDueno) {
        res.status(403).json({ error: 'Acceso restringido al dueño del estudio.' });
        return;
      }

      const mapa = new Map<string, ConsultaServicioRegistro>();
      for (const localItem of leerConsultasLocal()) {
        if (localItem?.id) {
          mapa.set(localItem.id, normalizarConsultaRegistro(localItem));
        }
      }
      try {
        const snap = await adminDb
          .collection('consultas_servicios')
          .orderBy('creadaEn', 'desc')
          .limit(100)
          .get();
        snap.forEach((docSnap) => {
          const item = docSnap.data() as Partial<ConsultaServicioRegistro>;
          const id = item?.id || docSnap.id;
          if (id) {
            mapa.set(id, normalizarConsultaRegistro({ ...item, id }));
          }
        });
      } catch {
        // Fallback silencioso a las consultas guardadas localmente en el servidor
      }

      const lista = Array.from(mapa.values()).sort((a, b) =>
        b.creadaEn.localeCompare(a.creadaEn),
      );
      res.json({ consultas: lista });
    } catch (err) {
      console.error('Error listando consultas de servicios:', err);
      res.status(401).json({ error: 'Sesión inválida o expirada.' });
    }
  });

  app.patch('/api/consultas-servicios/:id', async (req, res) => {
    try {
      const authRes = await verificarUsuarioPanelServer(req);
      if (!authRes.ok) {
        res.status(authRes.status).json({ error: authRes.error });
        return;
      }
      if (!authRes.esDueno) {
        res.status(403).json({ error: 'Acceso restringido al dueño del estudio.' });
        return;
      }

      const id = String(req.params.id || '').trim();
      if (!/^CON-[A-Za-z0-9_-]{4,60}$/.test(id)) {
        res.status(400).json({ error: 'ID de consulta inválido.' });
        return;
      }
      if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        res.status(400).json({ error: 'Cuerpo de petición inválido.' });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const patch: Partial<ConsultaServicioRegistro> = {
        actualizadaEn: new Date().toISOString(),
      };

      if (body.estado !== undefined) {
        if (
          typeof body.estado !== 'string' ||
          !ESTADOS_CONSULTA_VALIDOS.has(body.estado as EstadoConsultaServicio)
        ) {
          res.status(400).json({ error: 'Estado de consulta inválido.' });
          return;
        }
        patch.estado = body.estado as EstadoConsultaServicio;
      }
      if (body.notasPrivadas !== undefined) {
        if (typeof body.notasPrivadas !== 'string') {
          res.status(400).json({ error: 'Notas privadas inválidas.' });
          return;
        }
        patch.notasPrivadas = body.notasPrivadas.trim().slice(0, 1500);
      }
      if (body.telefono !== undefined) {
        if (typeof body.telefono !== 'string') {
          res.status(400).json({ error: 'Teléfono inválido.' });
          return;
        }
        patch.telefono = body.telefono.trim().slice(0, 40);
      }
      if (typeof body.clienteId === 'string') {
        const cli = body.clienteId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
        if (cli) patch.clienteId = cli;
      }
      if (typeof body.sesionId === 'string') {
        const ses = body.sesionId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
        if (ses) patch.sesionId = ses;
      }
      if (typeof body.convertidaEn === 'string' && body.convertidaEn.trim()) {
        patch.convertidaEn = body.convertidaEn.trim().slice(0, 64);
      }

      let fechaContactoDate: Date | null = null;
      if (body.marcarUltimoContacto === true) {
        fechaContactoDate = new Date();
      } else if (body.fechaUltimoContacto !== undefined && body.fechaUltimoContacto !== null && body.fechaUltimoContacto !== '') {
        if (typeof body.fechaUltimoContacto !== 'string') {
          res.status(400).json({ error: 'Fecha de último contacto inválida.' });
          return;
        }
        const parsedDate = new Date(body.fechaUltimoContacto.trim());
        if (Number.isNaN(parsedDate.getTime())) {
          res.status(400).json({ error: 'Fecha de último contacto inválida.' });
          return;
        }
        fechaContactoDate = parsedDate;
      }
      if (fechaContactoDate) {
        patch.fechaUltimoContacto = fechaContactoDate.toISOString();
      }

      // Actualizar respaldo local en servidor
      let existenteLocal: ConsultaServicioRegistro | undefined;
      try {
        const locales = leerConsultasLocal();
        const idx = locales.findIndex((c) => c.id === id);
        if (idx >= 0) {
          existenteLocal = normalizarConsultaRegistro({
            ...locales[idx],
            ...patch,
            id,
          });
          locales[idx] = existenteLocal;
          fs.writeFileSync(
            CONSULTAS_TMP_PATH,
            JSON.stringify(locales, null, 2),
            'utf-8',
          );
        }
      } catch {
        // Ignorar error de respaldo local
      }

      const firestorePatch: Record<string, unknown> = { ...patch };
      if (fechaContactoDate) {
        firestorePatch.fechaUltimoContacto = Timestamp.fromDate(fechaContactoDate);
      }

      let actualizado: ConsultaServicioRegistro | null = existenteLocal ?? null;
      try {
        const docRef = adminDb.collection('consultas_servicios').doc(id);
        await docRef.set(firestorePatch, { merge: true });
        const snap = await docRef.get();
        if (snap.exists) {
          actualizado = normalizarConsultaRegistro({
            ...(snap.data() as Record<string, unknown>),
            id,
          });
        }
      } catch {
        // Si adminDb no está disponible, se usa la actualización local
      }

      if (!actualizado) {
        actualizado = normalizarConsultaRegistro({ id, ...patch });
      }

      res.json({ ok: true, consulta: actualizado });
    } catch (err) {
      console.error('Error actualizando consulta de servicios:', err);
      res.status(500).json({ error: 'No se pudo actualizar la consulta.' });
    }
  });

  // Perfil del estudio (F.4): colección `perfil_estudio` en Firestore con respaldo local
  interface PerfilEstudioPayload {
    nombreTatuador: string;
    telefono: string;
    correo: string;
    instagram: string;
    whatsapp: string;
    direccion: string;
    horarios: string;
    donacionesActivas: boolean;
    binanceUrl: string;
    donacionesNota: string;
    actualizadoEn: string;
  }

  const PERFIL_ESTUDIO_DEFAULT: PerfilEstudioPayload = {
    nombreTatuador: BRAND_CONFIG.nombreCorto,
    telefono: '',
    correo: 'IbrahimGomez13@gmail.com',
    instagram: '',
    whatsapp: '',
    direccion: '',
    horarios: '',
    donacionesActivas: true,
    binanceUrl: BINANCE_PAY_DONACION_URL,
    donacionesNota:
      'Escanea el código QR con tu app de Binance, o haz clic en el botón para donar. El monto es flexible.',
    actualizadoEn: '',
  };

  const PERFIL_TMP_PATH = '/tmp/dinky-perfil-estudio.json';

  const sanitizarHttpOpcional = (val: unknown, max: number): string => {
    if (typeof val !== 'string') return '';
    const limpio = val.trim().slice(0, max);
    if (!limpio) return '';
    return esUrlHttpsValida(limpio, max) ? limpio : '';
  };

  const sanitizarPerfilPayload = (
    raw: Record<string, unknown>,
  ): PerfilEstudioPayload => {
    const leer = (key: string, max: number) =>
      sanitizarTextoPlano(raw[key], max);
    return {
      nombreTatuador: leer('nombreTatuador', 120) || BRAND_CONFIG.nombreCorto,
      telefono: leer('telefono', 40),
      correo: leer('correo', 180),
      instagram: leer('instagram', 80),
      whatsapp: leer('whatsapp', 40),
      direccion: leer('direccion', 260),
      horarios: leer('horarios', 220),
      donacionesActivas: raw.donacionesActivas !== false,
      binanceUrl:
        typeof raw.binanceUrl === 'string'
          ? sanitizarHttpOpcional(raw.binanceUrl, 300)
          : BINANCE_PAY_DONACION_URL,
      donacionesNota:
        leer('donacionesNota', 260) || PERFIL_ESTUDIO_DEFAULT.donacionesNota,
      actualizadoEn:
        leer('actualizadoEn', 64) || new Date().toISOString(),
    };
  };

  const leerPerfilLocal = (): PerfilEstudioPayload | null => {
    try {
      if (!fs.existsSync(PERFIL_TMP_PATH)) return null;
      const raw = JSON.parse(fs.readFileSync(PERFIL_TMP_PATH, 'utf-8')) as Record<
        string,
        unknown
      >;
      return sanitizarPerfilPayload(raw);
    } catch {
      return null;
    }
  };

  const guardarPerfilLocal = (perfil: PerfilEstudioPayload): void => {
    try {
      fs.writeFileSync(PERFIL_TMP_PATH, JSON.stringify(perfil, null, 2), 'utf-8');
    } catch (err) {
      console.error('No se pudo respaldar perfil del estudio localmente:', err);
    }
  };

  app.get('/api/perfil-estudio', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = verificarRateLimit(clientIp, 'read');
    if (!rate.permitido) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Demasiadas consultas. Espera un momento e inténtalo de nuevo.',
      });
      return;
    }

    let perfilRemoto: PerfilEstudioPayload | null = null;
    try {
      const snap = await adminDb
        .collection('perfil_estudio')
        .doc('principal')
        .get();
      if (snap.exists) {
        const data = snap.data() as Record<string, unknown> | undefined;
        if (data) {
          perfilRemoto = sanitizarPerfilPayload(data);
        }
      }
    } catch {
      // Fallback silencioso al respaldo local si no hay credenciales Admin SDK de Firestore
    }

    const perfil = perfilRemoto ?? leerPerfilLocal() ?? PERFIL_ESTUDIO_DEFAULT;
    res.json({ perfil });
  });

  app.put('/api/perfil-estudio', async (req, res) => {
    try {
      const authRes = await verificarUsuarioPanelServer(req);
      if (!authRes.ok) {
        res.status(authRes.status).json({ error: authRes.error });
        return;
      }
      if (!authRes.esDueno) {
        res.status(403).json({ error: 'Acceso restringido al dueño del estudio.' });
        return;
      }

      if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        res.status(400).json({ error: 'Datos de perfil inválidos.' });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const perfil = sanitizarPerfilPayload({
        ...body,
        actualizadoEn: new Date().toISOString(),
      });

      let persistidoFirestore = false;
      try {
        await adminDb
          .collection('perfil_estudio')
          .doc('principal')
          .set(perfil, { merge: true });
        persistidoFirestore = true;
      } catch {
        // Sin credenciales Admin SDK en este entorno; se guarda respaldo local del servidor
      }

      guardarPerfilLocal(perfil);
      res.json({ ok: true, perfil, persistidoFirestore });
    } catch (err) {
      console.error('Error guardando perfil del estudio:', err);
      res.status(401).json({ error: 'Sesión inválida o expirada.' });
    }
  });

  // Catálogo de promociones, Se Busca Lienzo y servicios (persistido directamente en Firestore)
  app.get('/api/servicios-estudio', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = verificarRateLimit(clientIp, 'read');
    if (!rate.permitido) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Demasiadas consultas. Espera un momento e inténtalo de nuevo.',
      });
      return;
    }

    try {
      const estudioId = 'principal';
      const headerSnap = await adminDb
        .collection('configuracion_servicios')
        .doc(estudioId)
        .get();
      if (!headerSnap.exists) {
        res.json({ catalogo: null });
        return;
      }
      const headerData = (headerSnap.data() ?? {}) as Record<string, unknown>;
      const [itemsSnap, catsSnap] = await Promise.all([
        adminDb
          .collection('configuracion_servicios')
          .doc(estudioId)
          .collection('servicios')
          .where('activo', '==', true)
          .limit(30)
          .get(),
        adminDb
          .collection('categorias_servicio')
          .where('estudioId', '==', estudioId)
          .where('activa', '==', true)
          .limit(50)
          .get()
          .catch(() => null),
      ]);
      const servicios = itemsSnap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const fv = data.fechaVencimiento as
            | { toDate?: () => Date; seconds?: number; _seconds?: number }
            | string
            | undefined;
          let fechaVencIso: string | undefined;
          if (typeof fv === 'string' && /^\d{4}-\d{2}-\d{2}/.test(fv.trim())) {
            fechaVencIso = fv.trim().slice(0, 10);
          } else if (fv && typeof fv === 'object') {
            if (typeof fv.toDate === 'function') {
              fechaVencIso = fv.toDate().toISOString().slice(0, 10);
            } else if (typeof fv.seconds === 'number') {
              fechaVencIso = new Date(fv.seconds * 1000).toISOString().slice(0, 10);
            } else if (typeof fv._seconds === 'number') {
              fechaVencIso = new Date(fv._seconds * 1000).toISOString().slice(0, 10);
            }
          }
          const cupoDisponible =
            typeof data.cupoDisponible === 'number'
              ? data.cupoDisponible
              : typeof data.cuposDisponibles === 'number'
                ? data.cuposDisponibles
                : undefined;
          // Exponer únicamente campos públicos (nunca notas internas ni metadatos de propietario)
          return {
            id: d.id,
            orden: Number(data.orden ?? 0),
            categoria: data.categoria,
            codigo: data.codigo,
            ...(typeof data.slug === 'string' ? { slug: data.slug } : {}),
            titulo: data.titulo,
            subtitulo: data.subtitulo,
            destacado: Boolean(data.destacado),
            activo: Boolean(data.activo),
            ...(typeof data.imagenUrl === 'string' ? { imagenUrl: data.imagenUrl } : {}),
            precioEtiqueta: data.precioEtiqueta,
            ...(typeof data.precioUsd === 'number' ? { precioUsd: data.precioUsd } : {}),
            ...(fechaVencIso ? { fechaVencimiento: fechaVencIso } : {}),
            ...(cupoDisponible !== undefined ? { cupoDisponible } : {}),
            ...(typeof data.cupoTotal === 'number' ? { cupoTotal: data.cupoTotal } : {}),
            explicacionCliente: data.explicacionCliente,
            incluyeCliente: data.incluyeCliente,
            condicionesCliente: data.condicionesCliente,
            mensajeWhatsApp: data.mensajeWhatsApp,
            variables: data.variables,
          } as Record<string, unknown>;
        })
        .sort((a, b) => Number(a.orden ?? 0) - Number(b.orden ?? 0));
      const categoriasDb =
        catsSnap && !catsSnap.empty
          ? catsSnap.docs
              .map((d) => d.data() as Record<string, unknown>)
              .sort((a, b) => Number(a.orden ?? 0) - Number(b.orden ?? 0))
          : Array.isArray(headerData.categorias)
            ? headerData.categorias
            : undefined;
      res.json({
        catalogo: {
          actualizadoEn:
            typeof headerData.actualizadoEn === 'string'
              ? headerData.actualizadoEn
              : '',
          tasaBcvPublica:
            typeof headerData.tasaBcvPublica === 'number'
              ? headerData.tasaBcvPublica
              : 0,
          categorias: categoriasDb,
          condicionesGenerales: headerData.condicionesGenerales ?? {},
          servicios,
        },
      });
    } catch {
      // Sin Admin SDK: el cliente lee directamente desde Firestore con las reglas de seguridad
      res.json({ catalogo: null });
    }
  });

  app.put('/api/servicios-estudio', async (_req, res) => {
    res.status(410).json({
      error:
        'El catálogo de servicios y flyers ahora se guarda directamente en Firestore.',
    });
  });

  // --- Verificación de 2º paso para la cuenta del estudio (Dueño) ---
  const SEGURIDAD_SESSION_SECRET =
    (process.env.STUDIO_SECURITY_SECRET || '').trim() ||
    randomBytes(32).toString('hex');
  const SEGURIDAD_MAX_INTENTOS = 5;
  const SEGURIDAD_VENTANA_MS = 5 * 60_000;
  const intentosPinPorUid = new Map<string, number[]>();

  interface SeguridadEstudioDoc {
    saltHex: string;
    hashHex: string;
    pinRequeridoEnAcceso: boolean;
    actualizadoPor: string;
    actualizadoEn: string;
  }

  let seguridadMemoriaFallback: SeguridadEstudioDoc | null = null;

  const hashearPin = async (
    pin: string,
    saltHexExistente?: string,
  ): Promise<{ saltHex: string; hashHex: string }> => {
    const saltHex = saltHexExistente || randomBytes(16).toString('hex');
    const derived = (await scryptAsync(pin, Buffer.from(saltHex, 'hex'), 32)) as Buffer;
    return { saltHex, hashHex: derived.toString('hex') };
  };

  const verificarPinContraHash = async (
    pin: string,
    saltHex: string,
    hashHexEsperado: string,
  ): Promise<boolean> => {
    try {
      const { hashHex } = await hashearPin(pin, saltHex);
      const a = Buffer.from(hashHex, 'hex');
      const b = Buffer.from(hashHexEsperado, 'hex');
      if (a.length !== b.length) return false;
      return timingSafeEqual(a, b);
    } catch {
      return false;
    }
  };

  const verificarPinContraEnv = (pin: string, pinEnv: string): boolean => {
    const a = createHash('sha256').update(pin, 'utf8').digest();
    const b = createHash('sha256').update(pinEnv, 'utf8').digest();
    return timingSafeEqual(a, b);
  };

  const leerSeguridadEstudio = async (): Promise<SeguridadEstudioDoc | null> => {
    try {
      const snap = await adminDb
        .collection('seguridad_estudio')
        .doc('principal')
        .get();
      if (snap.exists) {
        const d = snap.data() as Partial<SeguridadEstudioDoc> | undefined;
        if (d?.saltHex && d?.hashHex) {
          return {
            saltHex: String(d.saltHex),
            hashHex: String(d.hashHex),
            pinRequeridoEnAcceso: Boolean(d.pinRequeridoEnAcceso),
            actualizadoPor: String(d.actualizadoPor || ''),
            actualizadoEn: String(d.actualizadoEn || ''),
          };
        }
      }
    } catch {
      // Fallback en memoria si no hay credenciales Admin SDK en este entorno
    }
    return seguridadMemoriaFallback;
  };

  const emitirTokenSegundoPaso = (uid: string): string => {
    const exp = Date.now() + 12 * 60 * 60_000;
    const payload = `${uid}.${exp}`;
    const sig = createHmac('sha256', SEGURIDAD_SESSION_SECRET)
      .update(payload)
      .digest('hex');
    return `${payload}.${sig}`;
  };

  const validarTokenSegundoPaso = (uid: string, tokenRaw: unknown): boolean => {
    if (typeof tokenRaw !== 'string' || !tokenRaw) return false;
    const parts = tokenRaw.split('.');
    if (parts.length !== 3) return false;
    const [tUid, tExpStr, tSig] = parts;
    if (tUid !== uid) return false;
    const tExp = Number(tExpStr);
    if (!Number.isFinite(tExp) || Date.now() > tExp) return false;
    const esperado = createHmac('sha256', SEGURIDAD_SESSION_SECRET)
      .update(`${tUid}.${tExpStr}`)
      .digest('hex');
    const a = Buffer.from(tSig, 'hex');
    const b = Buffer.from(esperado, 'hex');
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  };

  const verificarRateLimitPin = (uid: string): boolean => {
    const ahora = Date.now();
    const previos = intentosPinPorUid.get(uid) ?? [];
    const vigentes = previos.filter((ts) => ahora - ts < SEGURIDAD_VENTANA_MS);
    if (vigentes.length >= SEGURIDAD_MAX_INTENTOS) {
      intentosPinPorUid.set(uid, vigentes);
      return false;
    }
    return true;
  };

  const registrarIntentoFallidoPin = (uid: string): void => {
    const ahora = Date.now();
    const previos = intentosPinPorUid.get(uid) ?? [];
    const vigentes = previos.filter((ts) => ahora - ts < SEGURIDAD_VENTANA_MS);
    vigentes.push(ahora);
    intentosPinPorUid.set(uid, vigentes);
  };

  app.get('/api/seguridad/estado', async (req, res) => {
    try {
      const authRes = await verificarUsuarioPanelServer(req);
      if (!authRes.ok) {
        res.status(authRes.status).json({ error: authRes.error });
        return;
      }
      if (!authRes.esDueno) {
        res.json({
          configurado: false,
          origen: 'ninguno',
          pinRequeridoEnAcceso: false,
          verificadoSesion: true,
        });
        return;
      }

      const pinEnv = (process.env.STUDIO_SECURITY_PIN || '').trim();
      const docSeg = pinEnv ? null : await leerSeguridadEstudio();
      const configurado = Boolean(pinEnv || docSeg);
      const pinRequeridoEnAcceso = pinEnv
        ? true
        : Boolean(docSeg?.pinRequeridoEnAcceso);
      const tokenSegundoPaso = req.headers['x-studio-2fa-token'];
      const verificadoSesion =
        !configurado ||
        !pinRequeridoEnAcceso ||
        validarTokenSegundoPaso(authRes.uid, tokenSegundoPaso);

      res.json({
        configurado,
        origen: pinEnv ? 'env' : docSeg ? 'db' : 'ninguno',
        pinRequeridoEnAcceso,
        verificadoSesion,
        actualizadoEn: docSeg?.actualizadoEn || null,
      });
    } catch {
      res.status(500).json({ error: 'No se pudo consultar el estado de seguridad.' });
    }
  });

  app.post('/api/seguridad/configurar', async (req, res) => {
    try {
      const authRes = await verificarUsuarioPanelServer(req);
      if (!authRes.ok) {
        res.status(authRes.status).json({ error: authRes.error });
        return;
      }
      if (!authRes.esDueno) {
        res.status(403).json({
          error: 'Solo la cuenta del estudio (dueño) puede configurar la clave de seguridad.',
        });
        return;
      }
      const pinEnv = (process.env.STUDIO_SECURITY_PIN || '').trim();
      if (pinEnv) {
        res.status(409).json({
          error:
            'La clave está definida en los secretos del servidor (STUDIO_SECURITY_PIN). Actualízala desde Configuración -> Secretos.',
        });
        return;
      }

      const body =
        req.body && typeof req.body === 'object'
          ? (req.body as Record<string, unknown>)
          : {};
      const pinNuevo = typeof body.clave === 'string' ? body.clave.trim() : '';
      const pinActual =
        typeof body.claveActual === 'string' ? body.claveActual.trim() : '';
      const requerir =
        typeof body.pinRequeridoEnAcceso === 'boolean'
          ? body.pinRequeridoEnAcceso
          : true;

      if (pinNuevo.length < 6 || pinNuevo.length > 64) {
        res.status(400).json({
          error: 'La clave de seguridad debe tener entre 6 y 64 caracteres.',
        });
        return;
      }

      const docExistente = await leerSeguridadEstudio();
      if (docExistente) {
        if (!verificarRateLimitPin(authRes.uid)) {
          res.status(429).json({
            error: 'Demasiados intentos. Espera 5 minutos e intenta de nuevo.',
          });
          return;
        }
        const okActual = await verificarPinContraHash(
          pinActual,
          docExistente.saltHex,
          docExistente.hashHex,
        );
        if (!okActual) {
          registrarIntentoFallidoPin(authRes.uid);
          res.status(403).json({
            error: 'La clave actual no coincide.',
          });
          return;
        }
        intentosPinPorUid.delete(authRes.uid);
      }

      const { saltHex, hashHex } = await hashearPin(pinNuevo);
      const registro: SeguridadEstudioDoc = {
        saltHex,
        hashHex,
        pinRequeridoEnAcceso: requerir,
        actualizadoPor: authRes.email,
        actualizadoEn: new Date().toISOString(),
      };

      let persistidoFirestore = false;
      try {
        await adminDb
          .collection('seguridad_estudio')
          .doc('principal')
          .set(registro);
        persistidoFirestore = true;
      } catch {
        seguridadMemoriaFallback = registro;
      }

      const tokenSegundoPaso = emitirTokenSegundoPaso(authRes.uid);
      res.json({
        ok: true,
        configurado: true,
        origen: 'db',
        pinRequeridoEnAcceso: requerir,
        persistidoFirestore,
        tokenSegundoPaso,
        actualizadoEn: registro.actualizadoEn,
      });
    } catch {
      res.status(500).json({ error: 'No se pudo guardar la clave de seguridad.' });
    }
  });

  app.post('/api/seguridad/verificar', async (req, res) => {
    try {
      const authRes = await verificarUsuarioPanelServer(req);
      if (!authRes.ok) {
        res.status(authRes.status).json({ error: authRes.error });
        return;
      }
      if (!authRes.esDueno) {
        res.json({ ok: true, tokenSegundoPaso: emitirTokenSegundoPaso(authRes.uid) });
        return;
      }

      if (!verificarRateLimitPin(authRes.uid)) {
        res.status(429).json({
          error: 'Demasiados intentos fallidos. Espera 5 minutos e intenta de nuevo.',
        });
        return;
      }

      const body =
        req.body && typeof req.body === 'object'
          ? (req.body as Record<string, unknown>)
          : {};
      const clave = typeof body.clave === 'string' ? body.clave.trim() : '';
      if (!clave) {
        res.status(400).json({ error: 'Ingresa la clave de seguridad del estudio.' });
        return;
      }

      const pinEnv = (process.env.STUDIO_SECURITY_PIN || '').trim();
      let valido = false;
      if (pinEnv) {
        valido = verificarPinContraEnv(clave, pinEnv);
      } else {
        const docSeg = await leerSeguridadEstudio();
        if (!docSeg || !docSeg.pinRequeridoEnAcceso) {
          res.json({ ok: true, tokenSegundoPaso: emitirTokenSegundoPaso(authRes.uid) });
          return;
        }
        valido = await verificarPinContraHash(clave, docSeg.saltHex, docSeg.hashHex);
      }

      if (!valido) {
        registrarIntentoFallidoPin(authRes.uid);
        res.status(403).json({ error: 'Clave de seguridad incorrecta.' });
        return;
      }

      intentosPinPorUid.delete(authRes.uid);
      res.json({
        ok: true,
        tokenSegundoPaso: emitirTokenSegundoPaso(authRes.uid),
      });
    } catch {
      res.status(500).json({ error: 'No se pudo verificar la clave de seguridad.' });
    }
  });

  app.post('/api/seguridad/desactivar', async (req, res) => {
    try {
      const authRes = await verificarUsuarioPanelServer(req);
      if (!authRes.ok) {
        res.status(authRes.status).json({ error: authRes.error });
        return;
      }
      if (!authRes.esDueno) {
        res.status(403).json({ error: 'Solo el dueño puede modificar esta protección.' });
        return;
      }
      const pinEnv = (process.env.STUDIO_SECURITY_PIN || '').trim();
      if (pinEnv) {
        res.status(409).json({
          error:
            'Esta clave proviene del servidor (STUDIO_SECURITY_PIN). Elimínala en Configuración -> Secretos para desactivarla.',
        });
        return;
      }
      const body =
        req.body && typeof req.body === 'object'
          ? (req.body as Record<string, unknown>)
          : {};
      const claveActual =
        typeof body.claveActual === 'string' ? body.claveActual.trim() : '';

      const docSeg = await leerSeguridadEstudio();
      if (!docSeg) {
        res.json({ ok: true, configurado: false, pinRequeridoEnAcceso: false });
        return;
      }
      if (!verificarRateLimitPin(authRes.uid)) {
        res.status(429).json({
          error: 'Demasiados intentos. Espera 5 minutos e intenta de nuevo.',
        });
        return;
      }
      const okActual = await verificarPinContraHash(
        claveActual,
        docSeg.saltHex,
        docSeg.hashHex,
      );
      if (!okActual) {
        registrarIntentoFallidoPin(authRes.uid);
        res.status(403).json({ error: 'La clave actual no coincide.' });
        return;
      }
      intentosPinPorUid.delete(authRes.uid);

      const actualizado: SeguridadEstudioDoc = {
        ...docSeg,
        pinRequeridoEnAcceso: false,
        actualizadoPor: authRes.email,
        actualizadoEn: new Date().toISOString(),
      };
      try {
        await adminDb
          .collection('seguridad_estudio')
          .doc('principal')
          .set(actualizado);
      } catch {
        seguridadMemoriaFallback = actualizado;
      }

      res.json({
        ok: true,
        configurado: true,
        pinRequeridoEnAcceso: false,
        actualizadoEn: actualizado.actualizadoEn,
      });
    } catch {
      res.status(500).json({ error: 'No se pudo desactivar el segundo paso.' });
    }
  });

  // --- Verificación manual (solo dueño) de donaciones anti-bot Binance Pay ---
  app.get('/api/antibot/donacion/pendientes', async (req, res) => {
    try {
      const authRes = await verificarUsuarioPanelServer(req);
      if (!authRes.ok) {
        res.status(authRes.status).json({ error: authRes.error });
        return;
      }
      if (!authRes.esDueno) {
        res.status(403).json({ error: 'Acceso restringido al dueño del estudio.' });
        return;
      }
      const ahora = Date.now();
      podarSolicitudesDonacionBot(ahora);
      const items = Array.from(solicitudesDonacionBot.values())
        .sort((a, b) => b.createdAtMs - a.createdAtMs)
        .slice(0, 30)
        .map((s) => ({
          requestId: s.requestId,
          status: s.status,
          amountUsd: s.amountUsd,
          reason: s.reason,
          createdAt: new Date(s.createdAtMs).toISOString(),
          expiresAt: new Date(s.expiresAtMs).toISOString(),
          ...(s.confirmedAtMs
            ? { confirmedAt: new Date(s.confirmedAtMs).toISOString() }
            : {}),
          ...(s.confirmedBy ? { confirmedBy: s.confirmedBy } : {}),
          ...(s.note ? { note: s.note } : {}),
        }));
      res.json({ items });
    } catch {
      res.status(500).json({ error: 'No se pudieron consultar las solicitudes.' });
    }
  });

  app.post('/api/antibot/donacion/confirmar-manual', async (req, res) => {
    try {
      const authRes = await verificarUsuarioPanelServer(req);
      if (!authRes.ok) {
        res.status(authRes.status).json({ error: authRes.error });
        return;
      }
      if (!authRes.esDueno) {
        res.status(403).json({ error: 'Solo el dueño del estudio puede confirmar pagos.' });
        return;
      }
      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};
      const requestId =
        typeof body.requestId === 'string' ? body.requestId.trim() : '';
      if (!/^DON-[A-Z0-9]{8,24}$/.test(requestId)) {
        res.status(400).json({ error: 'Referencia inválida.' });
        return;
      }
      const nota = sanitizarTextoPlano(body.nota ?? '', 200);
      const resultado = confirmarSolicitudDonacionBot(
        requestId,
        authRes.email,
        nota,
      );
      if (!resultado.ok) {
        res.status(resultado.status).json({ error: resultado.error });
        return;
      }
      res.json({
        ok: true,
        requestId: resultado.item.requestId,
        status: resultado.item.status,
      });
    } catch {
      res.status(500).json({ error: 'No se pudo confirmar la donación.' });
    }
  });

  // --- Asistente conversacional 100 % local (cero IA externa, límite 30 cmd/min/usuario) ---
  const ASISTENTE_MAX_POR_MINUTO = 30;
  const asistenteRatePorUid = new Map<string, number[]>();

  const verificarRateLimitAsistente = (
    uid: string,
  ): { permitido: boolean; restantes: number; retryAfterSec: number } => {
    const ahora = Date.now();
    if (asistenteRatePorUid.size > 500) {
      for (const [k, marcas] of asistenteRatePorUid.entries()) {
        const vig = marcas.filter((ts) => ahora - ts < RATE_LIMIT_WINDOW_MS);
        if (vig.length === 0) asistenteRatePorUid.delete(k);
        else asistenteRatePorUid.set(k, vig);
      }
    }
    const previos = asistenteRatePorUid.get(uid) ?? [];
    const recientes = previos.filter((ts) => ahora - ts < RATE_LIMIT_WINDOW_MS);
    if (recientes.length >= ASISTENTE_MAX_POR_MINUTO) {
      asistenteRatePorUid.set(uid, recientes);
      const retryAfterSec = Math.max(
        1,
        Math.ceil((RATE_LIMIT_WINDOW_MS - (ahora - recientes[0])) / 1000),
      );
      return { permitido: false, restantes: 0, retryAfterSec };
    }
    recientes.push(ahora);
    asistenteRatePorUid.set(uid, recientes);
    return {
      permitido: true,
      restantes: ASISTENTE_MAX_POR_MINUTO - recientes.length,
      retryAfterSec: 0,
    };
  };

  app.post('/api/asistente/comando', async (req, res) => {
    try {
      const authRes = await verificarUsuarioPanelServer(req);
      if (!authRes.ok) {
        res.status(authRes.status).json({ error: authRes.error });
        return;
      }

      const rate = verificarRateLimitAsistente(authRes.uid);
      if (!rate.permitido) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        res.status(429).json({
          error: `Límite alcanzado (${ASISTENTE_MAX_POR_MINUTO} comandos/min). Espera ${rate.retryAfterSec}s.`,
        });
        return;
      }

      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};
      const textoRaw = typeof body.texto === 'string' ? body.texto.trim() : '';
      if (!textoRaw || textoRaw.length > 500) {
        res.status(400).json({ error: 'Escribe un comando de 1 a 500 caracteres.' });
        return;
      }
      if (contieneHtmlOPeligro(textoRaw)) {
        res.status(400).json({ error: 'El comando no puede contener código HTML ni scripts.' });
        return;
      }

      const idioma: IdiomaAsistente = body.idioma === 'en' ? 'en' : 'es';
      const ctxRaw =
        body.contexto && typeof body.contexto === 'object' && !Array.isArray(body.contexto)
          ? (body.contexto as Record<string, unknown>)
          : {};
      const numSeguro = (v: unknown, fallback = 0): number =>
        typeof v === 'number' && Number.isFinite(v) ? v : fallback;
      const strSegura = (v: unknown, max = 120): string =>
        sanitizarTextoPlano(v, max);

      const invRaw = Array.isArray(ctxRaw.inventario) ? ctxRaw.inventario.slice(0, 150) : [];
      const cliRaw = Array.isArray(ctxRaw.clientes) ? ctxRaw.clientes.slice(0, 150) : [];
      const sesRaw = Array.isArray(ctxRaw.sesiones) ? ctxRaw.sesiones.slice(0, 150) : [];

      const contexto: ContextoAsistenteEstudio = {
        artistaNombre: strSegura(ctxRaw.artistaNombre, 80) || authRes.email.split('@')[0],
        hoyIso:
          typeof ctxRaw.hoyIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ctxRaw.hoyIso)
            ? ctxRaw.hoyIso
            : new Date().toISOString().slice(0, 10),
        diasDesdeBackup:
          typeof ctxRaw.diasDesdeBackup === 'number' && Number.isFinite(ctxRaw.diasDesdeBackup)
            ? Math.max(0, Math.floor(ctxRaw.diasDesdeBackup))
            : null,
        consultasPendientes: Math.max(0, Math.floor(numSeguro(ctxRaw.consultasPendientes))),
        inventario: invRaw
          .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === 'object'))
          .map((i) => ({
            id: strSegura(i.id, 64),
            nombre: strSegura(i.nombre, 80),
            categoria: strSegura(i.categoria, 40),
            unidad: strSegura(i.unidad, 24),
            stockActual: Math.max(0, numSeguro(i.stockActual)),
            stockMinimo: Math.max(0, numSeguro(i.stockMinimo)),
          }))
          .filter((i) => Boolean(i.nombre)),
        clientes: cliRaw
          .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
          .map((c) => ({
            id: strSegura(c.id, 64),
            nombre: strSegura(c.nombre, 80),
            arquetipo: strSegura(c.arquetipo, 40),
            estiloPreferido: strSegura(c.estiloPreferido, 80),
          }))
          .filter((c) => Boolean(c.id && c.nombre)),
        sesiones: sesRaw
          .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
          .map((s) => ({
            id: strSegura(s.id, 64),
            clienteId: strSegura(s.clienteId, 64),
            clienteNombre: strSegura(s.clienteNombre, 80) || 'Cliente',
            fecha: strSegura(s.fecha, 20),
            hora: strSegura(s.hora, 16),
            estado: strSegura(s.estado, 32) || 'Pendiente',
            zona: strSegura(s.zona, 60),
            arquetipo: strSegura(s.arquetipo, 40),
            estiloRecomendado: strSegura(s.estiloRecomendado, 80),
            tamanoRecomendado: strSegura(s.tamanoRecomendado, 40),
            sesionesRecomendadas: strSegura(s.sesionesRecomendadas, 40),
            presupuestoEstimado: strSegura(s.presupuestoEstimado, 40),
            consistencia: strSegura(s.consistencia, 60),
            montoAcordado: Math.max(0, numSeguro(s.montoAcordado)),
            fechaRetoque: strSegura(s.fechaRetoque, 20),
            pendienteConsulta: Boolean(s.pendienteConsulta),
            presupuestoCliente: strSegura(s.presupuestoCliente, 60),
            etapa: strSegura(s.etapa, 60),
          }))
          .filter((s) => Boolean(s.id)),
      };

      const efRaw =
        body.estadoFlujo && typeof body.estadoFlujo === 'object' && !Array.isArray(body.estadoFlujo)
          ? (body.estadoFlujo as Record<string, unknown>)
          : {};
      const estadoFlujo: EstadoFlujoAsistente = {
        inventarioGuiado: efRaw.inventarioGuiado === true,
        pasoInventarioIndice:
          typeof efRaw.pasoInventarioIndice === 'number' &&
          Number.isInteger(efRaw.pasoInventarioIndice) &&
          efRaw.pasoInventarioIndice >= 0 &&
          efRaw.pasoInventarioIndice < 20
            ? efRaw.pasoInventarioIndice
            : 0,
      };

      const resultado = procesarComandoAsistenteLocal({
        texto: sanitizarTextoPlano(textoRaw, 500),
        idioma,
        contexto,
        estadoFlujo,
      });

      res.json({
        ok: true,
        ...resultado,
        limitePorMinuto: ASISTENTE_MAX_POR_MINUTO,
        restantes: rate.restantes,
      });
    } catch (err) {
      console.error('Error en asistente local:', err);
      res.status(500).json({ error: 'No se pudo procesar el comando local.' });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    if (fs.existsSync(indexHtml)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(indexHtml);
      });
    } else {
      console.warn(
        `Aviso: no se encontró ${indexHtml}. Ejecuta "npm run build" antes de "npm start".`,
      );
      app.get('*', (_req, res) => {
        res.status(503).send('Aplicación no compilada. Ejecuta npm run build.');
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `${BRAND_CONFIG.nombreCorto} servidor activo en http://0.0.0.0:${PORT} (${IS_PRODUCTION ? 'production' : 'development'})`,
    );
  });
}

startServer().catch((err) => {
  console.error('Error fatal al iniciar el servidor:', err);
  process.exit(1);
});
