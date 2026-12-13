import 'dotenv/config';
import express from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { calcularDiagnosticoSesion } from './src/engine/archetypeEngine.ts';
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
};

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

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

  // Cálculo determinista en el backend al guardar una sesión (nivel tatuador)
  app.post('/api/sesiones/calcular', async (req, res) => {
    try {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';

      if (!token) {
        res.status(401).json({ error: 'Token de autenticación requerido.' });
        return;
      }

      const decoded = await adminAuth.verifyIdToken(token);
      const email = (decoded.email || '').trim().toLowerCase();
      if (!decoded.email_verified || email !== STUDIO_OWNER_EMAIL) {
        res.status(403).json({ error: 'Acceso restringido al tatuador autorizado.' });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const str = (key: string) => (typeof body[key] === 'string' ? body[key] : '');

      const diagnostico = calcularDiagnosticoSesion({
        Bloque_I: str('Bloque_I'),
        Bloque_II: str('Bloque_II'),
        Bloque_III: str('Bloque_III'),
        Bloque_IV: str('Bloque_IV'),
        Matiz_III: str('Matiz_III'),
      });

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
    <title>Sesión confirmada — DINKY</title>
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
                      <div style="font-size: 24px; font-weight: 700; letter-spacing: -0.02em; color: #141413;">DINKY</div>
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
                  Tu ritual está confirmado. Te esperamos en DINKY.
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

  // Envío de correo de confirmación vía SendGrid cuando una sesión cambia a "Confirmada"
  app.post('/api/notificaciones/sesion-confirmada', async (req, res) => {
    try {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';

      if (!token) {
        res.status(401).json({ error: 'Token de autenticación requerido.' });
        return;
      }

      let decoded;
      try {
        decoded = await adminAuth.verifyIdToken(token);
      } catch {
        res.status(401).json({ error: 'Sesión inválida o expirada.' });
        return;
      }

      const email = (decoded.email || '').trim().toLowerCase();
      if (!decoded.email_verified || email !== STUDIO_OWNER_EMAIL) {
        res.status(403).json({ error: 'Acceso restringido al tatuador autorizado.' });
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
        'Tu ritual está confirmado. Te esperamos en DINKY.',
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
              subject: 'Tu ritual en DINKY está confirmado',
            },
          ],
          from: { email: fromEmail, name: 'DINKY Estudio de Tatuajes' },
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
    console.log(`DINKY servidor activo en http://0.0.0.0:${PORT}`);
  });
}

void startServer();
