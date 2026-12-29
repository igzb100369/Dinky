# Modelo de Cobro y Estrategia de Monetización

Este documento define el modelo comercial, la estructura de planes, el funcionamiento de la versión demo, la arquitectura de verificación de suscripciones y las métricas de éxito para DINKY y su expansión a otras verticales (uñas, barbería, estética/spa).

Documentos relacionados:
- `MARCA_BLANCA.md` — adaptación visual y de marca por estudio.
- `PLANTILLAS_VERTICALES.md` — presets neutros para nuevas verticales.
- `ARQUITECTURA_MULTITENANT.md` — aislamiento de datos y migración a múltiples estudios.
- `ANDROID_CAPACITOR.md` — empaquetado Android con Capacitor.

---

## 1. Análisis comparativo de modelos de cobro

| Modelo | Descripción | Ventajas | Desventajas | Encaje con DINKY y LATAM |
| :--- | :--- | :--- | :--- | :--- |
| **Suscripción mensual (SaaS)** | $29–79/mes (referencia InkFlow/TattooOS) o ajuste regional por plan | Ingresos recurrentes y predecibles (MRR); fácil de escalar en multi-tenant; alinea valor continuo (agenda, nube, recordatorios, actualizaciones) | Barrera inicial para tatuadores independientes en LATAM si el precio es alto o si no ven valor antes de pagar | **Muy alto** si se ajusta el plan de entrada para LATAM y se acompaña de una demo real |
| **Comisión por reservas (10–15%)** | Cobro porcentual por cada cita completada | Cero costo fijo para empezar; el estudio solo paga si vende | Rechazo fuerte de tatuadores (sienten que "les quitan" su trabajo); incentiva agendar por fuera (WhatsApp/DM); exige procesar pagos de clientes finales (complejidad fiscal/cambiaria en LATAM) | **Bajo** en esta etapa |
| **Tarifa única (licencia perpetua)** | Pago único por instalación/código | Atracción rápida para caja inmediata; sin compromiso mensual | No cubre costos continuos de nube (Firebase, correos, soporte, mantenimiento, nuevas funciones); difícil escalar a SaaS; alto riesgo de copia/reventa | **Bajo** como modelo principal (solo útil como setup inicial de marca blanca personalizada) |
| **Freemium + Suscripción** | Demo/plan gratis limitado + planes de pago completos | Elimina la fricción de entrada; funciona sin presupuesto de publicidad pagada; aprovecha la viralidad del ritual de arquetipos | Requiere controlar bien los límites para que la demo no sustituya al plan pago; exige evitar piratería y abusos de cuota | **Óptimo** |

---

## 2. Modelo recomendado para DINKY

### Recomendación: **Freemium (Demo interactiva sin exportación) + Suscripción Mensual SaaS escalonada**

**Por qué es el modelo más adecuado:**

1. **Competitividad en mercado y referencia LATAM:** InkFlow ($29–79/mes) y TattooOS ($39–79/mes) están fijados para mercados de mayor ticket (EE.UU./Europa). En Latinoamérica, un tatuador independiente suele evaluar con mucho cuidado gastos fijos en dólares. Ofrecer un plan de entrada accesible (**$15/mes**) reduce la barrera de adopción sin devaluar el producto, mientras los planes de estudio y marca blanca compiten de tú a tú en **$35–69/mes**.
2. **Diferenciador único (crecimiento orgánico sin publicidad):** El **ritual de arquetipos** es una herramienta viral natural. Cada vez que un cliente comparte su cédula o un estudio prueba el mazo, genera curiosidad entre otros artistas. Permitir probar el ritual y el panel en modo **demo** convierte el producto mismo en el principal canal de adquisición con costo de publicidad $0.
3. **Alineación con el objetivo inicial:** Empezar con una **demo sin datos exportables** protege la propiedad operativa del sistema, permite al tatuador experimentar toda la experiencia y genera un motivo claro para suscribirse cuando quiere guardar clientes reales, exportar respaldos o compartir cédulas limpias.
4. **Escalabilidad a otras verticales:** La misma estructura de planes (Solo / Estudio Pro / Marca Blanca) sirve sin cambios para uñas, barbería y estética/spa.

---

## 3. Planes y precios propuestos

> Todos los precios están expresados en **USD** como referencia. Descuento recomendado de **~20%** en pago anual (2 meses gratis) para mejorar retención y flujo de caja.

| Plan | Precio mensual | Precio anual (~20% off) | Perfil objetivo | Límites clave |
| :--- | :---: | :---: | :--- | :--- |
| **Demo (Gratis)** | **$0** | **$0** | Curiosos, prospectos y evaluación del ritual | Sin exportación, datos efímeros/ficticios, marca de agua `DEMO`, sin automatizaciones externas |
| **Solo** | **$15 / mes** | **$144 / año** ($12/mes) | Tatuador o profesional independiente (entrada LATAM) | 1 profesional, clientes y sesiones ilimitados, ritual completo, catálogo básico, respaldo manual |
| **Estudio Pro** | **$35 / mes** | **$336 / año** ($28/mes) | Estudios activos y equipos pequeños | Hasta 5 profesionales/artistas, categorías personalizadas, flyers ilimitados, inventario y recetas, estadísticas/finanzas, Google Calendar, recordatorios |
| **Marca Blanca / Multi-Sede** | **$69 / mes** | **$660 / año** ($55/mes) | Estudios consolidados, cadenas o franquicias (uñas, barbería, estética) | Artistas extendidos (hasta 15), paleta/logo/dominio propios sin mención a DINKY, soporte prioritario, onboarding guiado |

*(Referencia para expansión internacional en EE.UU./España: mantener **Solo $29 / Estudio Pro $49 / Marca Blanca $79**, en paridad directa con InkFlow y TattooOS.)*

---

## 4. Funciones gratuitas (Demo) vs. funciones de pago

| Función | Demo ($0) | Solo ($15) | Estudio Pro ($35) | Marca Blanca ($69) |
| :--- | :---: | :---: | :---: | :---: |
| Ritual de arquetipos (4 bloques + verbalización + revelación) | ✅ (prueba) | ✅ | ✅ | ✅ |
| Vista previa del panel y flujos principales | ✅ (datos de muestra) | ✅ | ✅ | ✅ |
| Guardar clientes y sesiones reales persistentes | ❌ (solo sesión demo) | ✅ | ✅ | ✅ |
| Cédula de autor descargable sin marca de agua | ❌ (sello `DEMO`) | ✅ | ✅ | ✅ |
| Exportar respaldos (`BackupView` JSON/PDF/CSV) | ❌ | ✅ | ✅ | ✅ |
| Catálogo público de servicios y promociones | Vista de ejemplo | ✅ (hasta 6 ofertas) | ✅ (ilimitado + categorías + flyers) | ✅ (ilimitado) |
| Embudo de consultas de servicios | Solo lectura demo | ✅ | ✅ | ✅ |
| Multi-artista / roles (`Dueño` vs. `Artista`) | ❌ | ❌ (1 cuenta) | ✅ (hasta 5) | ✅ (hasta 15) |
| Inventario, recetas y costeo por sesión | Vista previa | Básico | Completo | Completo |
| Finanzas, estadísticas y métricas avanzadas | Vista previa | Básico | Completo | Completo |
| Integración Google Calendar y recordatorios 48h | ❌ | Manual | Automático | Automático |
| Multi-idioma (ES/EN) y formato regional | ✅ | ✅ | ✅ | ✅ |
| Personalización de marca (`paleta`, logo, sin DINKY) | ❌ | Parcial (datos) | Parcial (datos + logo) | Completa (marca blanca + dominio) |

---

## 5. Cómo implementar la versión Demo (sin datos exportables)

La demo debe sentirse real, fluida y memorable, pero impedir extraer valor productivo sin suscripción:

1. **Aislamiento de datos:**
   - Cargar un dataset ficticio predefinido (ej. 5 clientes y 6 sesiones de ejemplo) en memoria o `localStorage` con prefijo `demo:`.
   - No escribir datos de usuarios demo en las colecciones productivas de Firestore (evita costos de cuota Spark/Blaze y riesgos de privacidad).
2. **Bloqueo real de exportación (sin datos exportables):**
   - Deshabilitar descarga de JSON en `BackupView`, exportación de CSV/PDF e importación/exportación de paquetes `[DINKY-DATA:...]`.
   - En las imágenes de cédula generadas en `<canvas>`, estampar una marca de agua diagonal sutil (`DEMO — VISTA PREVIA`) y reducir resolución.
   - Bloquear envío real de correos (SendGrid), creación de eventos en Google Calendar y generación de enlaces públicos indexables.
3. **Banner discreto y CTA contextual:**
   - Mostrar un aviso limpio en la parte superior del panel: *"Estás en modo demo con datos de ejemplo. Activa un plan para guardar tus clientes y exportar respaldos."*
   - Cuando el usuario pulse una acción bloqueada (ej. **Exportar respaldo** o **Descargar cédula sin marca**), abrir un modal directo de actualización de plan (sin usar `window.alert`).
4. **Reseteo limpio:**
   - Permitir reiniciar los datos de ejemplo en cualquier momento sin afectar datos reales de ningún estudio.

---

## 6. Flujo de conversión: Demo → Suscripción

```text
[1. Visitante conoce DINKY por una cédula compartida o enlace orgánico]
        ↓
[2. Entra al Modo Demo (0 fricción, sin tarjeta de crédito)]
        ↓
[3. Completa el ritual de arquetipos y recorre el panel de muestra]
        ↓
[4. Intenta una acción de valor real:
    - Guardar su primer cliente real
    - Descargar cédula limpia / publicar su catálogo
    - Exportar respaldo]
        ↓
[5. Modal de planes (Solo $15 / Estudio Pro $35 / Marca Blanca $69)]
    - Selector Mensual / Anual (-20%)
    - Selector de método de pago según país
        ↓
[6. Autenticación con Google Sign-In (email verificado)]
        ↓
[7. Pago confirmado por webhook en servidor]
        ↓
[8. Servidor activa suscripciones/{estudioId}.estado = 'active']
        ↓
[9. Onboarding limpio usando plantillaNeutra.ts (sin datos de muestra)]
```

---

## 7. Pasarelas de pago, cobro y facturación

No existe una única pasarela perfecta para toda Latinoamérica. La recomendación es usar una **arquitectura de proveedor desacoplado**:

| Pasarela | Mejor cobertura | Uso recomendado en DINKY | Consideraciones |
| :--- | :--- | :--- | :--- |
| **Stripe** | EE.UU., Europa, MX, BR, CO, CL (o empresas con LLC) | **Principal global**: suscripciones automáticas, Stripe Checkout, Customer Portal y webhooks firmados | Comisiones ~2.9% + $0.30 (varía por país). No disponible directamente en Venezuela sin entidad extranjera |
| **Mercado Pago** | AR, MX, CL, CO, PE, BR, UY | **Principal LATAM local**: tarjetas locales, débito y moneda local con menos rechazo bancario | Ideal para reducir fricción en países donde las tarjetas internacionales fallan |
| **PayPal** | Cobertura internacional amplia | **Respaldo**: clientes sin tarjeta aceptada por Stripe o fuera de la región de Mercado Pago | Comisiones más altas y mayor tasa de disputas; útil como opción secundaria |
| **Pago manual verificado** *(solo fase inicial)* | Venezuela y mercados con fricción bancaria | **Etapa temprana (MVP)**: Pago Móvil / Zelle / Binance Pay con comprobante y activación por admin | No escala a cientos de clientes; migrar a cobro automático apenas crezca la base |

**Facturación:**
- Emitir recibos/facturas automáticos desde Stripe/Mercado Pago en cada renovación.
- Guardar historial mínimo en `suscripciones/{estudioId}/facturas/{facturaId}` (ID externo de pasarela, monto, moneda, fecha, estado, enlace al comprobante).
- **Nunca** almacenar números de tarjeta ni CVV en Firestore ni en `server.ts`.

---

## 8. Gestión del ciclo de vida de la suscripción

Estados recomendados para `suscripciones/{estudioId}.estado`:

| Estado | Acceso al panel | Exportación | Acción del sistema |
| :--- | :---: | :---: | :--- |
| `demo` | Vista demo con datos ficticios | ❌ | Mostrar CTAs de activación |
| `trialing` *(opcional 7 días)* | Completo (con límites del plan) | Limitada | Recordatorio 2 días antes del cobro |
| `active` | Completo según `planId` | ✅ | Renovar automáticamente vía pasarela |
| `past_due` / `grace_period` (5–7 días) | Completo con aviso discreto | ✅ | Reintentar cobro y enviar aviso por correo |
| `canceled` (fin de ciclo pendiente) | Completo hasta `currentPeriodEnd` | ✅ | Mantener acceso ya pagado; permitir reactivar |
| `expired` / `suspended` | **Solo lectura** por 30–90 días | Solo respaldo final si aplica | Bloquear nuevas altas/ediciones; ofrecer reactivación sin perder historial |

---

## 9. Verificación de suscripción en el servidor (anti-piratería)

**Regla de oro:** El frontend **nunca** es la fuente de verdad de si un estudio pagó. Un estado en `localStorage` o un botón oculto puede alterarse fácilmente desde DevTools.

### 9.1 Modelo de seguridad en Firestore

Colección `suscripciones/{estudioId}`:
```json
{
  "estudioId": "estudio_abc",
  "ownerUid": "uid_firebase",
  "planId": "solo | pro | marca_blanca",
  "estado": "active | past_due | canceled | expired",
  "proveedor": "stripe | mercadopago | paypal | manual",
  "externalSubscriptionId": "sub_xxx",
  "maxArtistas": 5,
  "maxServicios": -1,
  "exportacionHabilitada": true,
  "currentPeriodEnd": "2027-01-28T00:00:00Z",
  "updatedAt": "serverTimestamp"
}
```

En `firestore.rules`:
- **`allow get`**: solo `ownerUid` / miembro autorizado del `estudioId`.
- **`allow list`**: `false` (evita enumerar clientes pagos).
- **`allow create, update, delete`**: **`false`** para todo cliente (escritura **exclusiva del servidor**).
- En las colecciones operativas de pago (`clientes`, `sesiones`, etc.), las reglas pueden verificar:
  ```cel
  function tieneSuscripcionActiva(estudioId) {
    let sub = get(/databases/$(database)/documents/suscripciones/$(estudioId)).data;
    return sub.estado in ['active', 'trialing', 'past_due', 'canceled'] &&
      sub.currentPeriodEnd > request.time;
  }
  ```

### 9.2 Endpoints recomendados en backend (`server.ts` / Cloud Run / Functions)

Complementando las rutas existentes en `server.ts` (`/api/sesiones/calcular`, `/api/notificaciones/...`, etc.):
- `GET /api/suscripcion/estado` — verifica Firebase ID Token (`verifyIdToken`) y devuelve el plan/estado real del estudio.
- `POST /api/suscripcion/checkout` — crea sesión de pago en Stripe / Mercado Pago con `estudioId` y `planId` validados en servidor (nunca aceptar el precio desde el frontend).
- `POST /api/suscripcion/portal` — genera enlace seguro al portal de gestión/cancelación de la pasarela.
- `POST /api/webhooks/stripe` y `POST /api/webhooks/mercadopago` — verifican la firma criptográfica del webhook (`stripe-signature` / `x-signature`), procesan de forma **idempotente** (registrando `eventId`) y actualizan `suscripciones/{estudioId}`.

### 9.3 Restricción importante del entorno actual (Starter Tier / Spark)

El entorno alojado de AI Studio (plan Spark/Starter Tier) **no permite escritura server-side en Firestore con `firebase-admin` / IAM Service Account**.
- Mientras estés en **Spark / MVP**, `verifyIdToken` sí funciona en servidor, pero no podrás actualizar `suscripciones/{estudioId}` automáticamente vía webhook desde `server.ts`.
- Para operar **cobros automáticos en producción**, será necesario migrar el proyecto Firebase a **Blaze** (o desplegar `server.ts` en Cloud Run / Cloud Functions con una Service Account dedicada y permisos mínimos sobre `suscripciones`).

---

## 10. Integración de Play Integrity API (Android / Capacitor)

Dado que DINKY ya está empaquetado para Android con **Capacitor 8**, la **Play Integrity API** protege contra APKs clonados, apps reempaquetadas sin licencia, emuladores manipulados y bots contra los endpoints de la API.

### Flujo de verificación

```text
[App Android (Capacitor)]
   1. Pide un nonce único al backend (POST /api/integrity/nonce)
   2. Invoca plugin nativo de Play Integrity API con ese nonce
   3. Recibe integrityToken firmado por Google
   4. Envía integrityToken + petición sensible al backend
          ↓
[Backend (server.ts / Cloud Run)]
   5. Verifica el token usando Google Play Integrity API
      (playintegrity.googleapis.com -> decodeIntegrityToken)
   6. Valida 3 veredictos:
      - requestDetails.nonce coincide y no fue reutilizado
      - appIntegrity.appRecognitionVerdict == 'PLAY_RECOGNIZED'
      - deviceIntegrity.deviceRecognitionVerdict incluye 'MEETS_DEVICE_INTEGRITY'
      - accountDetails.appLicensingVerdict == 'LICENSED'
   7. Si es válido -> procesa acción (activar demo, emitir exportación, validar plan)
   8. Si falla -> rechaza o degrada a modo solo lectura (sin exponer detalles internos)
```

### Consideraciones prácticas

1. **Nunca validar el token en el cliente:** toda verificación ocurre en el backend con credenciales de Google Cloud.
2. **No bloquear en exceso al principio:** usar modo **observación/log** durante el lanzamiento inicial para detectar falsos positivos en dispositivos Android económicos o con ROMs modificadas.
3. **Políticas de Google Play Store:** si la app Android permite contratar suscripciones digitales **dentro de la app**, Google Play exige usar **Google Play Billing** (o programas alternativos elegibles por país). Si las suscripciones se contratan únicamente en la web (modelo "reader/B2B multiplataforma"), revisa las políticas vigentes de Google Play antes de enlazar páginas externas de pago dentro del APK.
4. **Complemento con Firebase App Check:** para web y APIs públicas (como el ritual y consultas de servicios), combinar Play Integrity en Android con reCAPTCHA Enterprise / App Check en web refuerza la protección contra abuso de cuota.

---

## 11. Reembolsos y cancelaciones

Política clara, justa y sin letras pequeñas para generar confianza en estudios independientes:

- **Cancelación en 1 clic:** el usuario puede cancelar desde su panel (portal de pasarela) en cualquier momento, sin llamadas ni trabas.
- **Acceso tras cancelar:** mantiene acceso completo hasta el final del período ya pagado (`currentPeriodEnd`).
- **Garantía de reembolso inicial:** reembolso del **100%** durante los primeros **7 días** de la primera suscripción si el producto no cubrió las expectativas del estudio.
- **Renovaciones mensuales:** no se reembolsan meses ya iniciados salvo cobros duplicados o fallas técnicas comprobables del servicio (prorrateo o reembolso total del cargo afectado).
- **Planes anuales:** reembolso proporcional dentro de los primeros **14 días**; luego se cancela la renovación futura manteniendo el año activo.
- **Pagos fallidos:** período de gracia de **7 días** con 3 intentos automáticos y aviso por correo antes de pasar a modo solo lectura.
- **Conservación de datos:** tras expirar, los datos del estudio se conservan en solo lectura por **60 días** para facilitar reactivación o exportación; después se pueden eliminar definitivamente previa notificación por correo.

---

## 12. Métricas de éxito (KPIs)

| Categoría | Métrica | Fórmula / Definición | Meta inicial orientativa (primeros 6 meses) |
| :--- | :--- | :--- | :---: |
| **Adquisición orgánica** | K-Factor del ritual | Nuevos visitantes por cada cédula compartida | ≥ 0.4–0.8 |
| **Activación** | Tasa de finalización del ritual demo | Usuarios que terminan los 4 bloques / visitantes demo | ≥ 35% |
| **Conversión** | **Conversión Demo → Pago** | Estudios que pagan / estudios que prueban la demo | **3% – 6%** (mensual) |
| **Ingresos** | **MRR / ARR** | Ingresos recurrentes mensuales / MRR × 12 | Crecimiento ≥ 15% mensual al inicio |
| **Ingresos** | **ARPU** | MRR / total de estudios pagos | **$22 – $30** (mezcla Solo + Pro) |
| **Retención** | **Retención M1 / M3 / M6** | % de estudios pagos activos tras 1, 3 y 6 meses | M1 ≥ 85% · M3 ≥ 70% · M6 ≥ 60% |
| **Retención** | **Churn mensual** | Estudios cancelados en el mes / activos al inicio | **≤ 5% – 7%** |
| **Eficiencia** | Payback / LTV | ARPU ÷ churn mensual (con pauta = $0 inicial) | LTV ≥ $300–$450 |
| **Producto** | Uso de exportación y catálogo | % de estudios pagos que usan Backup o Catálogo cada mes | ≥ 60% |

---

## 13. Hoja de ruta de implementación por fases

1. **Fase 1 — Demo y validación comercial (sin backend de cobro aún):**
   - Activar modo `demo` con dataset ficticio, marca de agua `DEMO` en cédulas y bloqueo de exportación.
   - Cobrar los primeros 5–10 estudios con **activación manual** (Pago Móvil/Zelle/PayPal/Binance) para validar precio real y disposición a pagar antes de invertir en integración completa.
2. **Fase 2 — Suscripciones automáticas web (Blaze + multi-tenant):**
   - Migrar a Blaze (o backend Cloud Run con IAM) según `ARQUITECTURA_MULTITENANT.md`.
   - Crear colección `suscripciones/{estudioId}` con reglas de solo lectura para el dueño.
   - Integrar **Stripe Checkout + Portal** y, según países objetivo, **Mercado Pago**.
3. **Fase 3 — Integridad Android y expansión vertical:**
   - Integrar **Play Integrity API** (modo observación → modo enforcement) y revisar cumplimiento con Google Play Billing si se cobra dentro del APK.
   - Lanzar verticales (uñas, barbería, estética) usando `src/config/plantillaNeutra.ts` con la misma estructura de planes **Solo / Estudio Pro / Marca Blanca**.
