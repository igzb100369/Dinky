# Flujo Anti-Bot → Donación → Sesión (DINKY)

Este documento describe cómo DINKY protege el formulario público de agendado contra envíos automatizados mediante una verificación estándar de donación vía **Binance Pay** antes de crear cualquier sesión en Firestore.

## 1. Detección de actividad inusual

Al enviar la solicitud de cita (`POST /api/publico/verificar-bot` con `action: "agendar_sesion"`), el servidor evalúa tres capas además del *rate limit* por IP:

1. **Campo trampa (honeypot)** (`website`): input oculto accesible (`sr-only`, `aria-hidden="true"`, `tabIndex={-1}`). Si llega con texto, se marca como `honeypot`.
2. **Tiempo mínimo de llenado** (`formLoadedAt`): el cliente registra el momento en que se abre el paso de agendado. Si se envía en menos de **5 segundos** (o sin marca temporal válida), se marca como `fast_submit` / `missing_timing`.
3. **CAPTCHA opcional** (Turnstile o reCAPTCHA v3): si `TURNSTILE_SECRET_KEY` o `RECAPTCHA_SECRET_KEY` están configuradas en el servidor, se exige un token válido (en reCAPTCHA v3, puntuación mínima `0.5`).

## 2. Bloqueo de sesión y respuesta HTTP 403

Si cualquiera de las verificaciones falla:

- **NO se crea la sesión** ni el cliente en Firestore, ni se registra la captura final `cita_solicitada`.
- El servidor crea una solicitud de verificación pendiente con identificador `DON-XXXXXXXXXXXX` y vencimiento de **15 minutos**, y responde con **HTTP 403**:

```json
{
  "code": "BOT_DONATION_REQUIRED",
  "requestId": "DON-A1B2C3D4E5F6",
  "amountUsd": 5,
  "amounts": [5, 10, 20],
  "binanceUrl": "https://app.binance.com/uni-qr/SLEpwzHd",
  "expiresAt": "2026-12-30T00:15:00.000Z",
  "reason": "fast_submit",
  "message": "Detectamos actividad inusual. Para continuar, realiza una donación estándar de $5."
}
```

## 3. Modal de donación con Binance Pay

El frontend intercepta `BotDonationRequiredError` y abre `DonacionAntiBotModal.tsx`:

- Explicación clara: *"Para proteger el sistema de actividad automatizada, solicita una donación única. Una vez confirmada, podrás agendar tu cita."*
- Selector de monto estándar fijo: **$5**, **$10** o **$20** (`POST /api/antibot/donacion/iniciar`).
- Código QR generado localmente (`qrcode`) y botón **"Pagar con Binance Pay"** hacia `https://app.binance.com/uni-qr/SLEpwzHd`.
- Referencia visible (`DON-...`) y cuenta regresiva en vivo de 15 minutos.
- Consulta automática de estado (`GET /api/antibot/donacion/estado/:requestId`) cada 4 segundos.

## 4. Verificación del pago (Webhook o Manual)

Existen dos mecanismos soportados para confirmar una solicitud pendiente:

### a) Webhook automático firmado
- Endpoint: `POST /api/antibot/donacion/webhook`
- Requiere la variable de entorno `BINANCE_PAY_WEBHOOK_SECRET` en el servidor (si no está definida, falla cerrado con HTTP `503`).
- Verifica el encabezado `x-binance-signature` con **HMAC-SHA256** usando comparación en tiempo constante (`timingSafeEqual`).
- Cuerpo esperado: `{ "requestId": "DON-...", "status": "paid", "reference": "..." }`.

### b) Confirmación manual del dueño del estudio
- Endpoints protegidos (solo cuenta del dueño autenticada):
  - `GET /api/antibot/donacion/pendientes`
  - `POST /api/antibot/donacion/confirmar-manual`
- Disponible directamente en **Perfil del estudio → Verificaciones anti-bot (Binance Pay)** mediante el botón **"Confirmar pago recibido"**.

## 5. Expiración (15 minutos)

- Toda solicitud pendiente expira automáticamente a los **15 minutos** de su creación.
- Una solicitud expirada no puede confirmarse ni generar pase; el modal detiene las consultas, muestra el aviso de expiración y **no se crea ninguna sesión**.

## 6. Creación de la sesión tras confirmación

- Al confirmarse el pago (por webhook o manualmente), el servidor emite un **pase firmado HMAC-SHA256 de un solo uso** (`donationPassToken`).
- El frontend reintenta automáticamente `enviarFormularioPublico` enviando `donationPassToken`.
- `POST /api/publico/verificar-bot` valida firma, vigencia y estado no utilizado, **consume el pase** y responde `{ ok: true, via: "donation_pass" }`.
- Solo entonces el cliente crea la sesión en Firestore bajo las reglas de seguridad vigentes.

## Variables de entorno relacionadas

| Variable | Uso |
|---|---|
| `TURNSTILE_SECRET_KEY` / `VITE_TURNSTILE_SITE_KEY` | Verificación anti-bot opcional con Cloudflare Turnstile |
| `RECAPTCHA_SECRET_KEY` / `VITE_RECAPTCHA_SITE_KEY` | Verificación anti-bot opcional con Google reCAPTCHA v3 |
| `BINANCE_PAY_WEBHOOK_SECRET` | Secreto HMAC opcional para confirmación automática vía webhook |
