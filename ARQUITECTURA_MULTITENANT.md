# Arquitectura Multi-Tenant — Análisis de Viabilidad y Diseño Objetivo

Este documento responde con base en el estado real del repositorio (`firestore.rules`, `src/services/dinkyDb/`, `src/config/marca.ts` y `src/config/plantillaNeutra.ts`) si DINKY puede operar como sistema multi-tenant y qué se requiere para hacerlo de forma segura.

---

## 1. Diagnóstico de la arquitectura actual

**Veredicto:** **Hoy DINKY es un sistema *single-studio* con soporte *multi-artista* parcial — NO es multi-tenant real todavía.**
**Viabilidad:** **Sí es viable** evolucionarlo a multi-tenant en Firebase Firestore (incluso en plan Spark con Google Sign-In + Firestore Security Rules), pero **no debe compartirse una única base de datos entre estudios independientes** hasta completar la migración de esquema, reglas, autenticación y enrutamiento.

### Respuestas puntuales sobre el estado actual

| Pregunta | Estado actual en el código | Detalle verificado |
| :--- | :--- | :--- |
| ¿Cada estudio tiene su propia configuración de marca en Firestore? | **No** | La marca (`BRAND_CONFIG`) es estática en `src/config/marca.ts`. `perfil_estudio` solo guarda contacto/horarios/donaciones, no paleta ni textos de marca blanca. |
| ¿Cada estudio tiene sus propios clientes, sesiones, servicios e inventario? | **Parcial** | Solo `configuracion_servicios` y `categorias_servicio` usan `estudioId` (con `'principal'` por defecto). El resto de las colecciones son globales. |
| ¿Cómo se separan hoy los datos? | **Por rol interno** | `firestore.rules` separa al dueño global (`isStudioOwner()`) de artistas internos (`isActiveArtista()`) mediante `Artista_ID` y `Artistas_autorizados`. |
| ¿Las reglas de Firestore ya filtran por `estudioId`? | **Solo en 2 módulos** | `configuracion_servicios/{estudioId}` (+ subcolecciones `servicios` y `guias`) y `categorias_servicio/{estudioId}__{id}` usan `isServiciosEstudioOwner(estudioId)`. |

### Hallazgos clave de aislamiento en `firestore.rules`

1. **Dueño global codificado:** `isPrimaryOwner()` incluye el correo fijo `ibrahimgomez13@gmail.com` y la colección global `admins/{uid}`.
2. **Privilegio cruzado en servicios/categorías:** `isServiciosEstudioOwner(estudioId)` evalúa:
   ```cel
   isStudioOwner() || (isActiveArtista() && estudioId == request.auth.uid)
   ```
   Eso funciona para un único dueño supervisando a sus artistas, pero en un entorno multi-estudio daría acceso global a todos los estudios a quien tenga rol `Dueño`.
3. **Colisiones globales:**
   - `correos_unicos/{correoKey}` es global: un mismo cliente no podría registrarse en dos estudios distintos.
   - `contadores/{contadorId}` es global: los correlativos `CLI-0001` y `SES-0001` se mezclarían entre estudios.
   - `limites_publicos/{correoHash}` también es global por correo.
4. **Respaldos y consultas:** `src/services/dinkyDb/backup.ts` lee colecciones completas sin filtro por `estudioId`, y las consultas de `clientes`, `sesiones`, `items`, `recetas`, `movimientos`, `proveedores`, `errores` y `logs` no reciben `estudioId`.

### Estado de colecciones actuales frente a `estudioId`

| Colección / ruta | ¿Usa `estudioId`? | Situación actual |
| :--- | :--- | :--- |
| `configuracion_servicios/{estudioId}` | **Sí** | Público en lectura (`get`), escritura restringida al dueño/artista con `estudioId == auth.uid`. |
| `configuracion_servicios/{estudioId}/servicios/{id}` | **Sí** | Lectura pública solo si `activo == true`; edición por dueño. |
| `configuracion_servicios/{estudioId}/guias/{id}` | **Sí** | Lectura y escritura solo por dueño. |
| `categorias_servicio/{estudioId}__{id}` | **Sí** | ID compuesto validado en reglas (`docId == estudioId + '__' + id`). |
| `clientes`, `sesiones`, `citas_publicas`, `sesion_codigos` | **No** | Aislamiento solo entre artistas internos del mismo estudio. |
| `correos_unicos`, `contadores`, `limites_publicos`, `clientes_recurrentes_publico` | **No** | Claves globales (colisionarían entre estudios). |
| `perfil_estudio`, `perfiles_invitacion`, `parametros`, `seguridad_estudio` | **No** | Configuración de estudio único. |
| `artistas`, `accesos_autorizados`, `horarios_artistas`, `turnos_trabajo`, `bloqueos` | **No** | Equipo de un solo estudio. |
| `items`, `recetas`, `movimientos`, `proveedores` | **No** | Inventario único. |
| `consultas_servicios`, `capturas_invitados`, `recordatorios_respuestas`, `recordatorios_si_no`, `progreso_manual`, `manual_progreso`, `errores`, `logs` | **No** | Operación y auditoría globales. |

---

## 2. Estrategia recomendada hoy vs. futuro

- **Corto plazo (recomendado hoy):** **1 proyecto Firebase por estudio (instancia aislada)**. Clona el repo, aplica `src/config/plantillaNeutra.ts` (ver `PLANTILLAS_VERTICALES.md`) y despliega en un proyecto Firebase propio. Ventajas: aislamiento físico total, cuota gratuita independiente por estudio y cero riesgo de fuga entre clientes.
- **Mediano/largo plazo (SaaS en una sola base):** migrar al diseño multi-tenant documentado abajo.

---

## 3. Diseño objetivo multi-tenant

### 3.1 Modelo de datos en Firestore

Se recomienda crear la colección raíz **`estudios/{estudioId}`** y **aislar los datos privados como subcolecciones** (más seguro y barato en reglas que depender solo de un campo `estudioId` en colecciones raíz, porque Firestore enlaza la ruta al permiso sin ambigüedades en `list`).

#### Colección raíz `estudios/{estudioId}`

- `estudioId`: slug o ID inmutable (`^[a-z0-9_-]{3,40}$`).
- `ownerUid`: UID de Firebase Auth del dueño principal del estudio.
- `ownerEmail`: correo verificado del dueño (minúsculas).
- `estado`: `'activo' | 'suspendido' | 'prueba'`.
- `vertical`: `'tatuajes' | 'unas' | 'barberia' | 'estetica' | 'general'`.
- `slug`: identificador público para URLs (`/:slug/...`).
- `marcaPublica`: subconjunto seguro para lectura pública derivado de `BrandConfig` (`nombreCorto`, `subtitulo`, `nombreEstudio`, `nombreCompleto`, `eslogan`, `logoUrl`, `logoAlt`, `ciudad`, `redesSociales`, `paleta`, `bienvenida`, `legal`).
- `creadoEn`, `actualizadoEn`.

#### Subcolecciones por estudio (`/estudios/{estudioId}/...`)

| Subcolección | Acceso | Notas |
| :--- | :--- | :--- |
| `miembros/{uid}` | Lectura: dueño del estudio o propio `uid`. Escritura: solo dueño del estudio. | Reemplaza `artistas` global; guarda `{ uid, email, rol: 'owner' \| 'staff', estado: 'activo' \| 'inactivo' }`. |
| `clientes/{clienteId}` | Solo miembros activos del `estudioId` (y `alta pública` atómica). | Incluye `estudioId` redundante validado `== estudioId` del path. |
| `sesiones/{sesionId}` | Dueño del estudio ve todas; `staff` solo sus `Artista_ID`. | Incluye `estudioId`. |
| `correos_unicos/{correoKey}` | Transacción/batch atómico por estudio. | Permite que el mismo correo sea cliente de dos estudios distintos sin colisión. |
| `contadores/{contadorId}` | Solo miembros del estudio o batch público. | Correlativos `CLI-0001` y `SES-0001` independientes por estudio. |
| `citas_publicas/{lookupKey}` | Lectura puntual por clave (`get`), nunca `list`. | Reagendado acotado al estudio. |
| `servicios/{servicioId}` y `guias/{servicioId}` | Servicios activos: lectura pública; guías: solo miembros del estudio. | Reemplaza gradualmente `configuracion_servicios/{estudioId}`. |
| `categorias_servicio/{categoriaId}` | Activas: lectura pública; edición: dueño del estudio. | Ya no necesita ID compuesto `estudioId__id`. |
| `consultas_servicios/{consultaId}` | Creación pública acotada; gestión: miembros del estudio. | Embudo aislado por estudio. |
| `inventario_items`, `inventario_recetas`, `inventario_movimientos`, `proveedores` | Solo miembros del estudio. | Inventario completamente separado. |
| `bloqueos`, `horarios`, `turnos`, `errores`, `logs`, `parametros` | Solo miembros del estudio (o dueño). | Auditoría y agenda aisladas. |

#### Índice público de slugs (opcional)

- `estudios_slugs/{slug}` → `{ estudioId, estado }` con `allow get: if true;` y `allow list: if false;` para resolver la URL pública `/:slug` sin exponer la lista completa de estudios.

> **Alternativa con colecciones raíz + campo `estudioId`:** exige agregar `estudioId` a **cada documento**, actualizar **todas** las consultas con `where('estudioId', '==', activeEstudioId)`, crear índices compuestos en Firestore y asegurar que cada regla `allow list` verifique `resource.data.estudioId == ...`. Es más propensa a errores de configuración y fugas si una consulta olvida el filtro; por eso se prefieren **subcolecciones bajo `/estudios/{estudioId}/`**.

---

### 3.2 Reglas de Firestore multi-tenant (esquema de referencia)

```cel
// Helpers multi-tenant estrictos (sin super-owner leyendo datos de otros estudios)
function isMemberOfStudio(estudioId) {
  return isVerifiedEmail() &&
    isValidId(estudioId) &&
    exists(/databases/$(database)/documents/estudios/$(estudioId)/miembros/$(request.auth.uid)) &&
    get(/databases/$(database)/documents/estudios/$(estudioId)/miembros/$(request.auth.uid)).data.estado == 'activo';
}

function isOwnerOfStudio(estudioId) {
  return isVerifiedEmail() &&
    isValidId(estudioId) && (
      (exists(/databases/$(database)/documents/estudios/$(estudioId)) &&
        get(/databases/$(database)/documents/estudios/$(estudioId)).data.ownerUid == request.auth.uid) ||
      (isMemberOfStudio(estudioId) &&
        get(/databases/$(database)/documents/estudios/$(estudioId)/miembros/$(request.auth.uid)).data.rol == 'owner')
    );
}

match /estudios/{estudioId} {
  // Solo configuración pública mínima del estudio; nunca PII de clientes
  allow get: if isValidId(estudioId) && (
    resource.data.estado == 'activo' || isMemberOfStudio(estudioId)
  );
  allow list: if false; // Evita enumerar todos los estudios registrados
  allow create: if isVerifiedEmail() &&
    isValidId(estudioId) &&
    incoming().ownerUid == request.auth.uid &&
    incoming().ownerEmail == request.auth.token.email.lower() &&
    incoming().estudioId == estudioId;
  allow update: if isOwnerOfStudio(estudioId) &&
    incoming().estudioId == existing().estudioId &&
    incoming().ownerUid == existing().ownerUid;
  allow delete: if false; // Baja lógica vía estado = 'suspendido'

  match /clientes/{clienteId} {
    allow get, list: if isMemberOfStudio(estudioId);
    allow create: if isValidId(clienteId) &&
      incoming().estudioId == estudioId &&
      (isMemberOfStudio(estudioId) || isValidPublicIntakeCliente(incoming(), clienteId));
    allow update: if isMemberOfStudio(estudioId) &&
      incoming().estudioId == existing().estudioId;
    allow delete: if isOwnerOfStudio(estudioId);
  }
}
```

**Puntos críticos de seguridad:**
- Eliminar la dependencia de `ibrahimgomez13@gmail.com` dentro de `isOwnerOfStudio()`; si hace falta un panel de plataforma/soporte, manejarlo en una colección separada de métricas agregadas sin dar lectura a PII de otros estudios.
- Mantener `email_verified == true` en toda operación privilegiada.
- Nunca permitir cambiar `estudioId` ni `ownerUid` en un `update`.
- `allow list` siempre acotado a un único `estudioId` (nunca `collectionGroup` abierto).
- Reemplazar o revisar `isServiciosEstudioOwner` para que un dueño solo edite **su** `estudioId`.

---

### 3.3 Autenticación y onboarding por estudio

Con **Firebase Auth + Google Sign-In (`signInWithPopup`)** (compatible con Spark Tier, sin `firebase-admin`):

1. **Inicio de sesión:** el usuario entra con su cuenta Google verificada (`email_verified == true`).
2. **Resolución del estudio activo:**
   - Leer `usuarios_estudios/{uid}` (mapa de estudios donde participa ese `uid`: `{ estudioIds: [...], estudioActivoId }`), o buscar su membresía asignada.
   - Si no pertenece a ningún estudio → mostrar pantalla **Crear mi estudio** usando `resetearAPlantillaNeutra()` (`src/config/plantillaNeutra.ts`).
3. **Alta atómica de nuevo estudio (`writeBatch`):**
   - Crea `estudios/{estudioId}` con `ownerUid: auth.uid` y `ownerEmail: auth.token.email.toLowerCase()`.
   - Crea `estudios/{estudioId}/miembros/{auth.uid}` con `rol: 'owner'`, `estado: 'activo'`.
   - Crea `estudios_slugs/{slug}` (evita slugs duplicados).
   - Inicializa `categorias_servicio` desde la plantilla de la vertical seleccionada.
4. **Invitar colaboradores:** el dueño crea un documento en `estudios/{estudioId}/invitaciones/{correoNormalizado}`; al iniciar sesión con ese correo verificado, el colaborador crea su documento en `miembros/{uid}` validado en reglas contra esa invitación.

---

### 3.4 Cambios necesarios en el código cliente

1. **Contexto `StudioProvider` (`src/context/StudioContext.tsx`):**
   - Resuelve `estudioId` activo (desde la URL pública `/:slug` en el portal de clientes, o desde la sesión autenticada en el panel).
   - Carga `estudios/{estudioId}.marcaPublica` y ejecuta `aplicarTemaMarcaEnDocumento(marca)` para aplicar paleta, título y metadatos en vivo.
   - Si no hay estudio cargado (por ejemplo, en desarrollo inicial), cae de forma segura a `BRAND_CONFIG`.
2. **Servicios de datos (`src/services/dinkyDb/*.ts`):**
   - Reemplazar referencias raíz (`collection(db, CLIENTES_COL)`) por helpers de ruta (`studioCollection(estudioId, 'clientes')` → `collection(db, 'estudios', estudioId, 'clientes')`).
   - Propagar `estudioId` obligatorio en `clientes.ts`, `sesiones.ts`, `servicios.ts`, `consultas.ts`, `perfil.ts`, `inventario.ts`, `backup.ts` y `errores.ts`.
   - Hacer que `exportarBackupCompletoFirestore(estudioId)` exporte únicamente los datos del estudio autenticado.
3. **Enrutamiento (`src/App/Router.tsx`):**
   - Soportar prefijo `/:estudioSlug` (ej. `/dinky/servicios`, `/luna-nails/servicios`, `/corte-clasico/ritual`) o mapeo por subdominio.
4. **Persistencia local (`localStorage`):**
   - Prefijar claves locales por `estudioId` (ej. `dinky:${estudioId}:ultimoBackup`, idioma/borrador del ritual) para que un usuario que visite dos estudios no mezcle borradores.
5. **Pruebas y validación de reglas:**
   - Actualizar `firebase-blueprint.json`, `security_spec.md` y `firestore.rules.test.ts` con pruebas cruzadas: *el dueño del Estudio A no puede leer, listar ni modificar ningún documento del Estudio B*.
   - Ejecutar `eslint firestore.rules` y pruebas en emulador antes de desplegar.

---

## 4. Plan de migración por fases (cuando se decida activar)

1. **Fase 1 — Fundaciones (sin romper DINKY):** crear `estudios/principal` con la marca actual, `StudioContext` con fallback a `BRAND_CONFIG`, y `estudios/principal/miembros/{uid}`.
2. **Fase 2 — Reglas y rutas con compatibilidad temporal:** agregar reglas para `/estudios/{estudioId}/...`, validar con `eslint firestore.rules` y pruebas cruzadas A/B.
3. **Fase 3 — Migrar módulos de `dinkyDb/`:** mover un dominio a la vez (`servicios` y `categorias` → `perfil` → `clientes` y `sesiones` → `inventario` → `consultas` → `backup` y `errores`).
4. **Fase 4 — Script único de copia de datos:** copiar documentos existentes de DINKY hacia `/estudios/principal/...` verificando conteos e integridad.
5. **Fase 5 — Onboarding y cierre:** habilitar creación de nuevos estudios desde la plantilla neutra (`src/config/plantillaNeutra.ts`), retirar las reglas de colecciones raíz heredadas y quitar el correo fijo `isPrimaryOwner()`.

### Riesgos operativos a tener en cuenta

- **Cuota compartida en plan Spark:** todos los estudios compartirían el límite diario del proyecto Firebase (50k lecturas / 40k escrituras / 50k updates en Enterprise free tier). Para múltiples estudios activos en producción será necesario plan Blaze o proyectos separados.
- **Límite de `get()` en Firestore Rules:** mantener `miembros/{uid}` y `estudios/{estudioId}` compactos para que las reglas no excedan el máximo de lecturas por evaluación (y evitar `get()` innecesarios en `allow list`).
- **Imágenes y flyers:** continuar evitando archivos grandes en Firestore (límite de 1 MiB/doc); considerar Firebase Storage con ruta `/estudios/{estudioId}/...` al escalar.
- **Revisión continua:** revisar y auditar `firestore.rules` antes de abrir el registro público a terceros.
