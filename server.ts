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
import { createServer as createViteServer } from 'vite';
import {
  calcularDiagnosticoPiezas,
  calcularDiagnosticoSesion,
} from './src/engine/archetypeEngine.ts';
import { BRAND_CONFIG } from './src/config/marca.ts';
import {
  BLOQUE_I_OPCIONES,
  BLOQUE_II_OPCIONES,
  BLOQUE_III_OPCIONES,
  BLOQUE_IV_OPCIONES,
} from './src/types/dinky.ts';

const PORT = 3000;
const STUDIO_OWNER_EMAIL = 'ibrahimgomez13@gmail.com';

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
  app.set('trust proxy', 1);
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

  const PUBLIC_CALC_RATE_LIMIT_MAX = 20;
  const PUBLIC_CALC_RATE_LIMIT_WINDOW_MS = 60_000;
  const publicCalcHitsByIp = new Map<string, number[]>();

  const verificarRateLimitPublico = (
    ip: string,
  ): { permitido: boolean; retryAfterSec: number } => {
    const ahora = Date.now();
    if (publicCalcHitsByIp.size > 1000) {
      for (const [clave, marcas] of publicCalcHitsByIp.entries()) {
        const vigentes = marcas.filter(
          (ts) => ahora - ts < PUBLIC_CALC_RATE_LIMIT_WINDOW_MS,
        );
        if (vigentes.length === 0) {
          publicCalcHitsByIp.delete(clave);
        } else {
          publicCalcHitsByIp.set(clave, vigentes);
        }
      }
    }

    const previos = publicCalcHitsByIp.get(ip) ?? [];
    const recientes = previos.filter(
      (ts) => ahora - ts < PUBLIC_CALC_RATE_LIMIT_WINDOW_MS,
    );

    if (recientes.length >= PUBLIC_CALC_RATE_LIMIT_MAX) {
      publicCalcHitsByIp.set(ip, recientes);
      const msRestantes = Math.max(
        1000,
        PUBLIC_CALC_RATE_LIMIT_WINDOW_MS - (ahora - recientes[0]),
      );
      return {
        permitido: false,
        retryAfterSec: Math.ceil(msRestantes / 1000),
      };
    }

    recientes.push(ahora);
    publicCalcHitsByIp.set(ip, recientes);
    return { permitido: true, retryAfterSec: 0 };
  };

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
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

    const body = req.body as Record<string, unknown>;
    const limpiar = (key: string, max: number) =>
      typeof body[key] === 'string' ? body[key].trim().slice(0, max) : '';

    const nombre = limpiar('nombre', 160);
    const correo = limpiar('correo', 180).toLowerCase();
    const telefono = limpiar('telefono', 40);
    const interes = limpiar('interes', 1500);
    const servicioInteresId = limpiar('servicioInteresId', 64).replace(
      /[^a-zA-Z0-9_-]/g,
      '',
    );
    const servicioInteresTitulo = limpiar('servicioInteresTitulo', 120);

    if (!nombre) {
      res.status(400).json({ error: 'El nombre es obligatorio.' });
      return;
    }
    if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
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
    paypalUrl: string;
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
    paypalUrl: '',
    binanceUrl: '',
    donacionesNota:
      'Aporte voluntario de agradecimiento; no otorga funciones ni beneficios dentro de la app.',
    actualizadoEn: '',
  };

  const PERFIL_TMP_PATH = '/tmp/dinky-perfil-estudio.json';

  const sanitizarHttpOpcional = (val: unknown, max: number): string => {
    if (typeof val !== 'string') return '';
    const limpio = val.trim().slice(0, max);
    if (!limpio) return '';
    return /^https?:\/\/[^\s]+$/i.test(limpio) ? limpio : '';
  };

  const sanitizarPerfilPayload = (
    raw: Record<string, unknown>,
  ): PerfilEstudioPayload => {
    const leer = (key: string, max: number) =>
      typeof raw[key] === 'string' ? raw[key].trim().slice(0, max) : '';
    return {
      nombreTatuador: leer('nombreTatuador', 120) || BRAND_CONFIG.nombreCorto,
      telefono: leer('telefono', 40),
      correo: leer('correo', 180),
      instagram: leer('instagram', 80),
      whatsapp: leer('whatsapp', 40),
      direccion: leer('direccion', 260),
      horarios: leer('horarios', 220),
      donacionesActivas: raw.donacionesActivas !== false,
      paypalUrl: sanitizarHttpOpcional(raw.paypalUrl, 300),
      binanceUrl: sanitizarHttpOpcional(raw.binanceUrl, 300),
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

  app.get('/api/perfil-estudio', async (_req, res) => {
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
  app.get('/api/servicios-estudio', async (_req, res) => {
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
          return {
            id: d.id,
            ...data,
            ...(fechaVencIso ? { fechaVencimiento: fechaVencIso } : {}),
            ...(cupoDisponible !== undefined ? { cupoDisponible } : {}),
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

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`${BRAND_CONFIG.nombreCorto} servidor activo en http://0.0.0.0:${PORT}`);
  });
}

void startServer();
