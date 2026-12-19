# DINKY — Estudio de Tatuajes

Sistema web integral de **DINKY Estudio de Tatuajes** para acompañar a clientes que aún no tienen definida su pieza (mediante un ritual guiado de arquetipos) y gestionar la operación interna del estudio (clientes, sesiones, diagnósticos, Cédula de Autor, estadísticas, respaldo y registro de errores).

---

## 1. Descripción general

### ¿Qué es DINKY?
DINKY es un estudio de tatuajes de autor que trabaja el tatuaje como una pieza de identidad y proceso personal, no solo como un catálogo de imágenes.

### ¿Qué problema resuelve la aplicación?
1. **Para el cliente indeciso:** Muchas personas desean tatuarse pero no saben qué elegir ni cómo traducir una sensación en una imagen. El ritual guía al visitante en pocos pasos (cuatro cartas + verbalización progresiva) y devuelve un arquetipo, cualidades visuales y una recomendación narrativa como punto de partida.
2. **Para el tatuador:** Reemplaza formularios dispersos y notas sueltas por un panel unificado con ficha de cliente, bioseguridad, consentimiento informado (incluido tutor legal para menores), historial de sesiones, cálculo determinista de arquetipos, validación de consistencia, Cédula de Autor descargable en PNG, QR de seguimiento y respaldo manual.

### Stack técnico
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, `motion`, `lucide-react`, `qrcode`.
- **Backend (`server.ts`):** Node.js + Express (sirve Vite en desarrollo y `dist/` en producción), `firebase-admin` (verificación de ID tokens y rutas opcionales), SDK cliente de Firebase (validación pública controlada bajo `firestore.rules`).
- **Base de datos y autenticación:** Firebase Firestore (Enterprise / Starter Tier) y Firebase Auth (Google Sign-In restringido al correo del tatuador o colección `admins`).

---

## 2. Estructura del proyecto

### Raíz del proyecto
| Archivo / Carpeta | Descripción |
| --- | --- |
| `index.html` | Punto de entrada HTML de la SPA. |
| `package.json` | Dependencias y scripts de desarrollo, compilación, lint y backup. |
| `vite.config.ts` | Configuración de Vite para React y Tailwind CSS. |
| `tsconfig.json` | Configuración de compilación y chequeo estático TypeScript. |
| `server.ts` | Servidor Express en puerto `3000` (API de cálculo, validación recurrente, SendGrid, consultas y perfil). |
| `firebase-applet-config.json` | Configuración pública del proyecto Firebase y `firestoreDatabaseId`. |
| `firebase-blueprint.json` | Esquema JSON de entidades y colecciones de Firestore (incluye límites de longitud). |
| `firestore.rules` | Reglas de seguridad y validación de Firestore (desplegadas en el proyecto). |
| `firestore.rules.test.ts` | Casos de prueba de referencia para las reglas de Firestore. |
| `security_spec.md` | Especificación de invariantes de seguridad y riesgos aceptados en Starter Tier. |
| `eslint.config.mjs` | Configuración de ESLint (incluye `@firebase/eslint-plugin-security-rules`). |
| `metadata.json` | Nombre y descripción oficial de la aplicación. |
| `.env.example` | Plantilla de variables de entorno (sin secretos). |
| `README.md` | Documentación técnica y operativa general del repositorio. |
| `DOCUMENTO_MAESTRO.md` | Fuente de verdad con decisiones cerradas de producto, datos, negocio e historial. |
| `METODO_DINKY.md` | Fundamentación teórica, ética, tradiciones, validación psicométrica y casos ejemplo. |
| `scripts/` | Scripts auxiliares de respaldo local y su documentación. |
| `src/` | Código fuente de la aplicación React. |

### `src/`
| Archivo / Carpeta | Descripción |
| --- | --- |
| `src/main.tsx` | Montaje raíz de React en el DOM. |
| `src/App.tsx` | Enrutador por hash (`#tatuador` vs portal público) y estructura del `PanelTatuador`. |
| `src/firebase.ts` | Inicialización de Firebase SDK cliente, `handleFirestoreError` y `registrarErrorSilencioso`. |
| `src/index.css` | Estilos globales y directivas de Tailwind CSS. |
| `src/engine/archetypeEngine.ts` | Motor determinista puro de cruce de arquetipos, consistencia, etapas, respuesta social y cálculo multipieza. |
| `src/services/dinkyDb.ts` | Capa de acceso a Firestore, migración por sesión (MIG.1), suscripciones y exportación de backup (BK.2). |
| `src/types/dinky.ts` | Tipos TypeScript, catálogos de opciones, textos legales/abono y límites `BLUEPRINT_LIMITS`. |

### `src/components/`
| Archivo | Descripción |
| --- | --- |
| `AuthGate.tsx` | Acceso con Google y verificación de identidad del tatuador autorizado. |
| `BackupView.tsx` | Vista del panel para exportar respaldo JSON manual (`dinky-backup-YYYY-MM-DD.json`). |
| `BloqueIICarrusel.tsx` | Componente heredado del carrusel del Bloque II (conservado; los bloques I–IV usan cuadrícula 2×2). |
| `CartaCeroOverlay.tsx` | Presentación introductoria de la Carta 0 (*El Tratado del Trazo*). |
| `CedulaAutorCard.tsx` | Vista imprimible y exportación PNG de la Cédula de Autor de una sesión. |
| `CitaQrCard.tsx` | Generación, copia y descarga del código QR y enlace a **Mi cita**. |
| `ClientTopBar.tsx` | Barra superior del portal público (acceso a Mi cita, Consultas y panel). |
| `ClientesView.tsx` | Listado, creación, edición, detalle de cliente y evolución de arquetipos por sesión. |
| `ConsentimientoTutorModal.tsx` | Modal de autorización de padre/madre o tutor legal para menores de edad. |
| `ConsultaServiciosView.tsx` | Formulario público de consulta general de servicios. |
| `ConsultasServiciosPanelView.tsx` | Bandeja interna del tatuador para revisar consultas de servicios recibidas. |
| `DetalleSesionView.tsx` | Ficha completa de sesión: edición, verbalización paso a paso, consistencia, migración al abrir y Q.2. |
| `DinkyMotifs.tsx` | Elementos visuales propios (clip metálico, insignias `MetalBadge`/`EstadoMetalBadge`, botones animados). |
| `ErrorBoundary.tsx` | Captura de errores de renderizado en React y registro silencioso en `errores`. |
| `ErroresView.tsx` | Panel interno con los últimos 50 errores registrados, filtros y descarte. |
| `EstadisticasView.tsx` | Métricas de clientes, sesiones, arquetipos, estilos, zonas y presupuestos promedio. |
| `EstiloSelectField.tsx` | Selector de estilo con opción libre *Otro (especificar)*. |
| `FormularioPublicoView.tsx` | Portal público completo: portada, cliente recurrente, ritual, revelación y agendado en 6 secciones. |
| `MiCitaView.tsx` | Consulta y reagendado público de citas mediante `ID_sesion` + `Codigo_cita`. |
| `MontoAcordadoField.tsx` | Control de monto acordado, tipo de monto y utilidades de migración desde notas. |
| `PerfilEstudioView.tsx` | Edición de datos públicos del estudio (contacto, dirección, horarios). |
| `RitualBloqueVModal.tsx` | Modal guiado para capturar el Bloque V en consulta (`Detalle_V`, `Origen_V`, `Transformación_V`, `Nombre_V`). |
| `RitualEscenaLayer.tsx` | Capa atmosférica visual del ritual. |
| `SesionesView.tsx` | Listado, filtros y alta de sesiones en el panel. |
| `TamanoSelectField.tsx` | Selector de tamaño estándar con opción en centímetros. |
| `ZonaSelectField.tsx` | Selector de zona corporal con opción personalizada. |

### `src/utils/` y `scripts/`
| Archivo | Descripción |
| --- | --- |
| `src/utils/cartasVisuales.tsx` | Ilustraciones/iconografía SVG y metadatos visuales de las cartas del ritual. |
| `src/utils/diagnosticoSesionRegla.ts` | Regla Q.2 para recomendar sesión diagnóstica adicional (`> 30 cm` o Realismo/Blackwork con detalle alto). |
| `src/utils/narrativaRitual.ts` | Textos del ritual, cualidades SÍ/NO, mapeo de tradiciones y recomendación narrativa (REC.2). |
| `src/utils/perfilEstudioHelpers.ts` | Utilidades de formato para el perfil del estudio. |
| `src/utils/presupuestoAnalisis.ts` | Comparación entre presupuesto del cliente y rango del arquetipo (`Alineado`, `Bajo`, `Alto`, `Atípico`). |
| `src/utils/verbalizacion.ts` | Serialización `[Verbalizacion]...[/Verbalizacion]` en `Notas_sesión`, cálculo de calidad (V.7) e inconsistencias. |
| `scripts/backup-firestore-sqlite.mjs` | Script Node.js incremental (Firestore → SQLite local) con `firebase-admin` y `node:sqlite`. |
| `scripts/BACKUP_SQLITE.md` | Guía de uso, programación semanal y restauración para el script SQLite (BK.1). |

---

## 3. Cómo ejecutar el proyecto en local

### Requisitos
- **Node.js 22+** (necesario para `--experimental-strip-types` y `node:sqlite`).
- **npm** (o **bun** si deseas usar el lockfile existente; los scripts estándar usan `npm`).
- Archivo `firebase-applet-config.json` configurado (ya incluido con `projectId` y `firestoreDatabaseId`).

### Instalación y arranque
```bash
# 1. Instalar dependencias
npm install

# 2. Crear archivo de entorno a partir de la plantilla
cp .env.example .env

# 3. Iniciar servidor de desarrollo (Express + Vite en http://localhost:3000)
npm run dev
```

### Variables de entorno (`.env`)
| Variable | Obligatoria | Uso |
| --- | --- | --- |
| `SENDGRID_API_KEY` | No (opcional) | Clave de SendGrid para correos de confirmación de sesión y consultas de servicios. |
| `SENDGRID_FROM_EMAIL` | No (opcional) | Correo remitente verificado en SendGrid. |
| `APP_URL` | No | URL pública donde corre la app (útil para enlaces y producción). |
| `GEMINI_API_KEY` | No | Inyectada por el entorno de plantilla; no se usa en llamadas activas del ritual. |

Para el script opcional de respaldo SQLite (`scripts/backup-firestore-sqlite.mjs`): `FIREBASE_SERVICE_ACCOUNT_PATH`, `FIREBASE_SERVICE_ACCOUNT_JSON` o `GOOGLE_APPLICATION_CREDENTIALS`, además de `BACKUP_SQLITE_PATH` y `BACKUP_LOG_PATH`.

### Compilación y verificación
```bash
npm run lint    # Chequeo TypeScript (tsc --noEmit)
npm run build   # Compila el frontend en dist/
npm start       # Sirve server.ts + dist/ en el puerto 3000
```

---

## 4. Cómo desplegar

### A. Reglas de Firestore
Antes de desplegar cambios en `firestore.rules`, valida con ESLint:
```bash
npx eslint firestore.rules
firebase deploy --only firestore:rules
```
> Nota: El proyecto usa una base de datos con ID nombrado (`ai-studio-04731595-a550-419a-ab48-4a9f6b3bd2bb`). Si despliegas desde Firebase CLI, asegúrate de apuntar ese ID en tu `firebase.json` (sección `firestore.database`). En AI Studio también se despliegan directamente mediante la integración de Firebase.

### B. Aplicación web (Frontend + Backend Express)
Esta app **no es solo estática**: incluye rutas `/api/*` en `server.ts` (`/api/sesiones/calcular`, `/api/sesiones/calcular-publico`, `/api/clientes/validar-recurrente`, `/api/notificaciones/sesion-confirmada`, `/api/consultas-servicios`, `/api/perfil-estudio`).

- **Opción recomendada (AI Studio / Cloud Run / VPS Node):**
  1. Ejecutar `npm run build`.
  2. Configurar las variables de entorno (`SENDGRID_API_KEY`, `SENDGRID_FROM_EMAIL`, `APP_URL`).
  3. Iniciar con `npm start` (puerto `3000`).
- **Opción Firebase Hosting (si deseas servir el frontend desde Hosting):**
  1. Compilar `dist/` con `npm run build`.
  2. Configurar `firebase.json` con `"public": "dist"` y un `rewrite` de `/api/**` hacia el servicio Node/Cloud Run que ejecute `server.ts`, además de un rewrite final `** -> /index.html` para la SPA.
  3. Ejecutar `firebase deploy --only hosting`.

---

## 5. Cómo funciona el motor de arquetipos

El motor reside en `src/engine/archetypeEngine.ts` (y se valida también en `firestore.rules` y `server.ts`). Es **100% determinista**:

- **Cruce de bloques (Bloque II como eje):** El **Bloque II** (`Umbral`, `Escudo`, `Espejo`, `Eje`) define el arquetipo base; los **Bloques I** y **III** aplican reglas reforzadas o secundarias. El **Bloque IV** es requerido para cerrar el ritual y aporta dimensión reflexiva (no altera el cruce de arquetipo).
- **Prioridad:** `Regla reforzada > Regla secundaria > Base del Bloque II`.
- **Desempates:** Cuando existen dos candidatos, se evalúa primero palabras clave en `Nombre_V` (`orden/estructura`, `centro/eje`, `transformacion/cambio`, `viaje/camino`) y luego la **consistencia** (`Muy alta` activa el matiz; `Baja` o vacía vuelve a la base del Bloque II).
- **Validación de consistencia (0–6):** Evaluada por el tatuador en consulta con tres ítems (0–2 puntos cada uno): *El Peso*, *El Ritmo* y *El Vacío*.
  - `5–6`: **Muy alta** | `3–4`: **Alta** | `2`: **Media** | `0–1`: **Baja**.
- **Salida por arquetipo:** Cada uno de los 6 arquetipos (`Estructuralista`, `Alquimista`, `Centinela`, `Nómada`, `Ancla`, `Observador`) mapea a:
  - Estilo recomendado, sesiones recomendadas, presupuesto estimado (referencia interna), frase de autor, **etapa del proceso** y **respuesta social**.
  - Tamaño recomendado según Bloque III: `III.A` → `15-20 cm`, `III.B` → `5-10 cm`, `III.C` → `10-15 cm`, `III.D` → `Variable`.

> El detalle completo de la tabla de cruce y fundamentos está en `DOCUMENTO_MAESTRO.md` y `METODO_DINKY.md`.

---

## 6. Cómo funciona el flujo del cliente

El portal público vive en `src/components/FormularioPublicoView.tsx` (URL raíz) e incluye acceso superior a **Mi cita** (`?vista=mi_cita&sesion=...&codigo=...`) y **Consultas de servicios**:

1. **Portada:** Invita a iniciar el ritual o agendar directamente. Permite ingresar un correo para detectar si es **cliente recurrente** y verificar identidad mediante doble validación (cédula + teléfono).
2. **Carta 0 (`El Tratado del Trazo`):** Pantalla de bienvenida e intención (*"Comenzar el ritual"*).
3. **Bloques I–IV (cuadrícula 2×2):** Cuatro pantallas consecutivas con 4 cartas por bloque en grilla 2×2. Se registra el origen de cada selección (`Original`, `Azar`, etc.).
4. **Verbalización paso a paso:**
   - Introducción (*"Una imagen que te represente"*).
   - Pantalla 1 (Intento 1): pregunta base con conectores narrativos y botón **"Sorpréndeme"**.
   - Pantalla 2 (Intento 2): primer apoyo combinando las cartas elegidas, conectores de escena y **"Sorpréndeme"**.
   - Pantalla 3 (Categoría): selección de categoría (`Animal`, `Planta`, `Objeto`, `Símbolo`, `Paisaje`, `Abstracto`) cuando aún no hay figura concreta.
5. **Datos del ritual:** Nombre completo y número de WhatsApp antes de revelar el resultado.
6. **Revelación:** Muestra el arquetipo, frase de autor, estilo/tamaño, aviso si el ritual fue repetido, marca de calidad (**V.7**), alerta de sesión diagnóstica (**Q.2** si aplica), sección cualitativa **"¿Qué significa esto para tu tatuaje?"** y recomendación narrativa **"Lo que te recomendamos"** (REC.2). Permite agendar cita o guardar el arquetipo con correo sin agendar.
7. **Agendado en 6 secciones:**
   1. Datos personales (incluye flujo de tutor legal para menores).
   2. Bioseguridad.
   3. Consentimiento informado.
   4. Pre-cita y piezas (soporta 1 a 8 piezas).
   5. Presupuesto (rango del cliente).
   6. Observaciones y resumen (condiciones de abono y envío).
   Al finalizar genera `ID_sesion`, `Codigo_cita` de 6 caracteres y **código QR** para consultar o reagendar.

---

## 7. Cómo funciona el panel del tatuador

Se accede agregando `#tatuador` a la URL (o desde el enlace discreto de acceso) y autenticando con Google (`AuthGate.tsx`). Incluye 8 secciones en `src/App.tsx`:

- **Clientes (`ClientesView`):** Directorio, búsqueda, alta/edición, ficha completa y línea de **evolución de arquetipos** entre sesiones.
- **Sesiones (`SesionesView`):** Tabla/lista de sesiones, filtros por estado y creación manual.
- **Detalle de Sesión (`DetalleSesionView`):** Edición integral, flujo de verbalización en 5 pasos para el tatuador, Bloque V modal, validación de consistencia (0–6), detección de inconsistencias (doble/triple), marca de calidad (V.7), recomendación de consulta, regla Q.2 (con agenda rápida de sesión diagnóstica), QR/código, aviso automático de migración por sesión al leer (MIG.1) y borrado.
- **Cédula de Autor (`CedulaAutorCard`):** Ficha visual del diagnóstico lista para imprimir o descargar como PNG.
- **Estadísticas (`EstadisticasView`):** Totales de clientes/sesiones, distribución de arquetipos, estilos más pedidos, zonas más tatuadas y presupuesto promedio vs. monto acordado.
- **Consultas (`ConsultasServiciosPanelView`):** Revisión de consultas enviadas desde el formulario de servicios.
- **Perfil del estudio (`PerfilEstudioView`):** Edición de nombre del tatuador, teléfono, correo, Instagram, WhatsApp, dirección y horarios.
- **Backup (`BackupView`):** Exportación manual a JSON (`dinky-backup-YYYY-MM-DD.json`) usando el SDK cliente autenticado, compatible con plan Starter Tier (Spark).
- **Errores (`ErroresView`):** Últimos 50 fallos técnicos registrados silenciosamente, con búsqueda, filtro por origen (`Público` / `Estudio`), traza técnica desplegable y descarte.

---

## 8. Reglas de Firestore (`firestore.rules`)

Principio base: **denegar todo por defecto** (`match /{document=**} { allow read, write: if false; }`). La identidad de administrador (`isStudioOwner()`) exige Google verificado con `IbrahimGomez13@gmail.com` o existencia de `/admins/{uid}`.

| Colección | Lectura (`get`) | Listado (`list`) | Creación (`create`) | Edición (`update`) | Borrado (`delete`) |
| --- | --- | --- | --- | --- | --- |
| `clientes` | Solo tatuador | Solo tatuador | Tatuador o alta pública válida (18 campos exactos + consentimiento) | Solo tatuador | Solo tatuador |
| `sesiones` | Solo tatuador | Solo tatuador | Tatuador o alta pública válida (con cruce de arquetipo verificado + batch con `citas_publicas` y `sesion_codigos`) | Tatuador, o público **solo `Fecha_sesión`** con ≥48h, código válido y batch con `citas_publicas` | Solo tatuador |
| `correos_unicos` | Tatuador o clave exacta válida | Bloqueado (`false`) | Público/tatuador si no existe y crea `clientes` en el mismo batch | Solo tatuador | Solo tatuador |
| `contadores` | Solo doc `dinky` | Bloqueado (`false`) | Solo `dinky` con enteros ≥ 1 | Solo `dinky` sin decrementar | Bloqueado (`false`) |
| `citas_publicas` | Tatuador o clave exacta `{ID_sesion}_{Codigo_cita}` (sin PII) | Solo tatuador | Tatuador o alta pública atómica | Tatuador o público solo `Fecha_sesión` + `Actualizado_cliente_at` (≥48h) | Solo tatuador |
| `sesion_codigos` | Solo tatuador | Solo tatuador | Tatuador o alta pública atómica | Solo tatuador | Solo tatuador |
| `perfil_estudio` | Público (por ID válido) | Solo tatuador | Solo tatuador | Solo tatuador | Solo tatuador |
| `clientes_recurrentes_publico` | Tatuador o hash SHA-256 de 64 hex | Solo tatuador | Tatuador o alta pública atómica (sin modificar existentes) | Solo tatuador | Solo tatuador |
| `errores` | Solo tatuador | Solo tatuador | Público/tatuador con esquema válido y `Timestamp == request.time` | Bloqueado (`false`) | Solo tatuador |
| `admins` | Solo tatuador (su UID) | Bloqueado (`false`) | Bloqueado | Bloqueado | Bloqueado |

> **Recomendación de seguridad:** Revisa y endurece `firestore.rules` periódicamente antes de compartir la app masivamente. Si en el futuro el proyecto migra a un plan con IAM/facturación propia (Blaze), traslada las altas públicas al backend y restringe las colecciones al tatuador.

---

## 9. Scripts disponibles

| Comando / Archivo | Descripción |
| --- | --- |
| `npm run dev` | Levanta el servidor Express + Vite en modo desarrollo (`tsx server.ts`, puerto `3000`). |
| `npm run build` | Genera el bundle de producción del frontend en `dist/`. |
| `npm start` | Ejecuta el servidor en modo producción (`node --experimental-strip-types server.ts`). |
| `npm run preview` | Vista previa estática de Vite (no incluye rutas `/api/*` de Express). |
| `npm run lint` | Ejecuta el verificador de tipos TypeScript (`tsc --noEmit`). |
| `npm run clean` | Elimina `dist/` y `server.js`. |
| `npm run backup:sqlite` | Ejecuta `scripts/backup-firestore-sqlite.mjs` (respaldo incremental a SQLite; admite `--full`, `--stats`, `--db=`, `--service-account=`). Ver `scripts/BACKUP_SQLITE.md`. |

---

## 10. Limitaciones conocidas y decisiones de diseño

1. **Plan Starter Tier (Spark) sin IAM para `firebase-admin`:** No se puede descargar una llave de Service Account ni leer Firestore desde el servidor con Admin SDK sin actualizar a un proyecto con Cloud Billing/IAM (Blaze). Por eso:
   - El respaldo funcional en Spark es **BK.2** (exportación JSON manual desde el navegador). El script SQLite (**BK.1**) queda listo para entornos Blaze.
   - Las altas públicas, consultas de cita y validación de recurrentes usan proyecciones controladas y reglas estrictas en lugar de mutaciones con Admin SDK.
   - Las consultas de servicios (`/api/consultas-servicios`) intentan escribir en Firestore con Admin SDK y, si falla, guardan respaldo en `/tmp` del contenedor (efímero tras reinicios) además de enviar correo si SendGrid está configurado.
2. **Sesiones antiguas sin migrar en "Mi cita" (MIG.1):** Un cliente no autenticado no puede leer ni migrar `/sesiones/{id}`. Si intenta reagendar una sesión anterior al Prompt Maestro 5, la app captura el rechazo y pide contactar al estudio hasta que el tatuador la abra en el panel.
3. **Verbalización y calidad dentro de `Notas_sesión`:** Para no modificar el esquema cerrado ni las reglas de `sesiones`, los campos de verbalización, orígenes y calidad (V.7) se almacenan en la etiqueta `[Verbalizacion]{...}[/Verbalizacion]` dentro de `Notas_sesión` (límite total: 4000 caracteres).
4. **Backup manual (BK.2):** No es automático ni tiene restauración desde la UI. Como `correos_unicos` y `contadores` bloquean `list`, el backup exporta `contadores/dinky` y los correos vinculados a `clientes` y `sesiones` (posibles documentos huérfanos en `correos_unicos` no pueden listarse desde el cliente).
5. **Colección `errores`:** Es de solo escritura pública para capturar fallos de visitantes; está acotada por validación de esquema/tamaño, pero la vista muestra solo los 50 más recientes.
6. **Presupuesto estimado oculto al cliente:** El rango `Presupuesto_estimado` del arquetipo se conserva en el panel interno del tatuador y se omitió de la vista pública por decisión comercial; el cliente solo elige su propio rango.
