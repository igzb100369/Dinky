# Guía de Marca Blanca

Esta guía documenta cómo adaptar la aplicación a cualquier otro estudio o vertical (uñas, barbería, estética/spa, etc.) de forma segura y ordenada.

Documentos relacionados:
- `src/config/marca.ts` — fuente central de marca blanca (`BRAND_CONFIG`).
- `src/config/plantillaNeutra.ts` — generador de plantilla neutra y presets por vertical.
- `PLANTILLAS_VERTICALES.md` — referencia de presets (`neutra`, `unas`, `barberia`, `estetica`).
- `ARQUITECTURA_MULTITENANT.md` — diagnóstico y diseño futuro de multi-tenant.

---

## 1. Qué cambiar y cómo hacerlo

### 1.1 Nombre de la marca (`NOMBRE_CORTO` y derivados)

En `src/config/marca.ts`, edita el bloque superior:

```ts
const NOMBRE_CORTO = 'TU MARCA';
const SUBTITULO = 'Servicios de Autor';
const NOMBRE_ESTUDIO = `${NOMBRE_CORTO} Studio`;
const NOMBRE_COMPLETO = `${NOMBRE_CORTO} — Studio`;
```

Al cambiar `NOMBRE_CORTO` se recalculan automáticamente:
- `prefijoArchivo` (nombres de respaldos, PNG, PDF y exportaciones).
- `slugInvitacion` (código sugerido para invitaciones y nombre de backup de ejemplo).
- `logoAlt`, `descripcionMeta`, saludos iniciales y textos legales base.
- `<title>`, `meta[name="description"]`, `og:title` y `og:description` en tiempo de ejecución (mediante `aplicarTemaMarcaEnDocumento()` en `src/main.tsx`).
- `appName` y `appId` por defecto en `capacitor.config.ts` (también puedes sobrescribirlos con `CAP_APP_NAME` y `CAP_APP_ID`).

> **Nota para SEO / compartir enlace antes de cargar JS:** actualiza también los valores estáticos iniciales de `index.html` y `metadata.json`.

### 1.2 Logotipo y manual

1. Coloca el nuevo logo en `public/assets/` (por ejemplo `public/assets/logo-marca.png`, fondo transparente recomendado).
2. En `src/config/marca.ts`, actualiza:
   ```ts
   const LOGO_URL = '/assets/logo-marca.png';
   // Dentro de BRAND_CONFIG:
   manualUrl: '', // o la ruta del manual propio en /public/
   ```
3. `aplicarTemaMarcaEnDocumento()` actualiza automáticamente `og:image`, `twitter:image`, `favicon` y `apple-touch-icon`.
4. Si la app se empaqueta para Android, regenera los íconos nativos en `android/app/src/main/res/`.

### 1.3 Paleta de colores (`BRAND_CONFIG.paleta`)

Toda la interfaz React/Tailwind usa tokens CSS (`var(--color-...)`) definidos en `src/index.css` y actualizados en vivo por `aplicarTemaMarcaEnDocumento()`.

En `src/config/marca.ts`, ajusta `BRAND_CONFIG.paleta` (20 claves):
- **Fondos y superficies:** `fondoOscuro`, `superficieOscura`, `papel`, `papelClaro`.
- **Textos y bordes:** `tinta`, `tintaSuave`, `textoClaro`, `textoSuave`, `bordeMetal`.
- **Acentos y foco:** `dorado` (alimenta `--color-acento`), `acento` (alimenta `--color-acento-secundario`), `acentoOscuro`, `cobre`, `tintaAcento`, `focoOscuro`, `focoClaro`.
- **Estados semánticos:** `error`, `exito`, `advertencia`, `info`.

Al cambiar cualquier color base, **los matices derivados** (bordes suaves, hover, fondos de alerta y opacidades con `color-mix()` en `src/index.css`) se recalculan solos sin editar los 76 componentes. Asegúrate de conservar contraste accesible WCAG 2.2 (mínimo 4.5:1 para texto normal y 3:1 para bordes de foco).

### 1.4 Textos de bienvenida, carga y tono

En `src/config/marca.ts`, edita `BRAND_CONFIG.bienvenida`:
- `saludoInicial`: saludo de apertura.
- `saludos`: lista de frases de bienvenida del panel.
- `mensajesCarga`: mensajes mostrados en pantallas de carga.
- `tono`: `guardado`, `errorGenerico`, `cargando`, `sinDatos`, `exito`.

Para textos de interfaz multilingües (ES/EN), revisa también `src/i18n/translations.ts`, especialmente las cadenas con mención a la vertical (ej. `'public.studioEyebrow': 'Estudio de tatuajes'` y el subtítulo de portada).

### 1.5 Categorías por defecto

- Para la app actual, las categorías base están en `src/data/serviciosEstudio.ts` (`CATEGORIAS_SERVICIO_DEFAULT`).
- Para nuevas verticales o instalaciones limpias, usa `CATEGORIAS_NEUTRAS_DEFAULT` o los presets en `src/config/plantillaNeutra.ts`.
- En operación diaria, el dueño puede crear, renombrar, reordenar, activar/desactivar o eliminar categorías desde **Servicios → Categorías** (persistidas en Firestore en `categorias_servicio`).

### 1.6 Textos legales

En `src/config/marca.ts`, edita `BRAND_CONFIG.legal`:
- `fechaActualizacion`
- `privacidadSubtitulo` y `privacidadSecciones`
- `terminosSubtitulo` y `terminosSecciones`
- `consentimientoFormulario`

Todos interpolan automáticamente `NOMBRE_CORTO`, `NOMBRE_ESTUDIO`, `NOMBRE_COMPLETO` y `CORREO_CONTACTO`. Revisa el contenido legal con criterio propio antes de publicar en cada país o vertical.

### 1.7 Ciudad, redes sociales y correo de contacto

En `src/config/marca.ts`:
```ts
const CORREO_CONTACTO = 'hola@tunuevoestudio.com';
const CIUDAD = 'Caracas';

redesSociales: {
  instagram: '@tunuevoestudio',
  autorHandle: '@tuautor',
  whatsapp: '+58 000 000 0000',
},
```
`STUDIO_OWNER_EMAIL` en `src/types/dinky.ts` ya toma su valor de `BRAND_CONFIG.correoContacto`. Si cambias de propietario en Firebase, actualiza también el correo autorizado en `firestore.rules` y en la colección `admins`.

### 1.8 Cómo usar la plantilla neutra (`src/config/plantillaNeutra.ts`)

El módulo `src/config/plantillaNeutra.ts` elimina textos de DINKY, flyers personales, logo y manual:

```ts
import {
  resetearAPlantillaNeutra,
  restaurarMarcaActivaEnDocumento,
} from './config/plantillaNeutra';

// Paquete neutro en blanco (sin flyers ni servicios):
const neutra = resetearAPlantillaNeutra();

// Preset de vertical con ejemplos genéricos y vista previa en vivo:
const unas = resetearAPlantillaNeutra({
  vertical: 'unas', // 'neutra' | 'unas' | 'barberia' | 'estetica'
  nombreCorto: 'LUNA NAILS',
  ciudad: 'Caracas',
  correoContacto: 'hola@lunanails.com',
  aplicarEnDocumento: true,
});

// Restaurar la marca configurada en BRAND_CONFIG:
restaurarMarcaActivaEnDocumento();
```

### 1.9 Crear una nueva vertical paso a paso

1. Clona el repositorio y crea un **proyecto Firebase independiente** para el nuevo negocio.
2. Genera la base limpia con `resetearAPlantillaNeutra({ vertical: '...', ... })` (ver `PLANTILLAS_VERTICALES.md`).
3. Traslada los valores generados a `BRAND_CONFIG` en `src/config/marca.ts` (`NOMBRE_CORTO`, `paleta`, `redesSociales`, `correoContacto`, `bienvenida`, `legal`).
4. Ajusta `CATEGORIAS_SERVICIO_DEFAULT` en `src/data/serviciosEstudio.ts` y limpia o sustituye los servicios/flyers iniciales (sin imágenes personales de DINKY).
5. Reemplaza los archivos estáticos en `public/` (`logo`, manual si aplica y flyers en `public/assets/aistudio/`).
6. Actualiza `metadata.json`, los valores estáticos iniciales de `index.html` y las traducciones específicas de vertical en `src/i18n/translations.ts`.
7. Actualiza el correo propietario en `firestore.rules` (si aplica) y despliega las reglas en el nuevo proyecto Firebase.
8. Si compilas para Android, ejecuta `npm run cap:sync` (o define `CAP_APP_NAME` / `CAP_APP_ID`).
9. Verifica antes de publicar: `npm run lint` (`tsc --noEmit`), `npm run build` y `npx eslint firestore.rules`.

---

## 2. Qué archivos modificar por tipo de cambio

| Cambio | Archivo(s) principal(es) | ¿Se actualiza solo en el resto de la app? |
| :--- | :--- | :--- |
| Nombre de marca, eslogan, slug, prefijo | `src/config/marca.ts` (`metadata.json` e `index.html` para SEO estático inicial) | **Sí** (cabeceras, legales, archivos, `<title>`, meta tags, `capacitor.config.ts`) |
| Logotipo / favicon | `public/assets/...` + `src/config/marca.ts` (`LOGO_URL`) | **Sí** (web + OG + favicon; regenerar íconos Android si aplica) |
| Paleta de colores | `src/config/marca.ts` (`paleta`) | **Sí** (tokens `--color-*` y 599+ matices/opacidades `color-mix()` en vivo) |
| Bienvenida, carga y tono | `src/config/marca.ts` (`bienvenida`) | **Sí** |
| Textos legales | `src/config/marca.ts` (`legal`) | **Sí** |
| Ciudad, redes, correo | `src/config/marca.ts` (+ `firestore.rules` si cambia el dueño) | **Sí** en la UI y en `STUDIO_OWNER_EMAIL` |
| Categorías por defecto | `src/data/serviciosEstudio.ts` o `src/config/plantillaNeutra.ts` | **Sí** al inicializar un estudio nuevo |
| Textos ES/EN de vertical | `src/i18n/translations.ts` | **Sí** |
| Manual editorial | `public/...` + `src/config/marca.ts` (`manualUrl`) | **Sí** |
| Empaquetado Android | `capacitor.config.ts` / env `CAP_APP_NAME`, `CAP_APP_ID` | Lee `NOMBRE_CORTO` y `fondoOscuro` por defecto |

---

## 3. Qué NO se debe modificar

Al renombrar o clonar la marca, **mantén intactos** estos elementos técnicos para evitar romper importaciones, respaldos, reglas o integraciones:

1. **Marcadores y protocolo de exportación/importación** (`src/utils/invitacionExport.ts`):
   - `DINKY_EXPORT_VERSION = 'DINKY-EXP-V1'`
   - `[DINKY-DATA:...]` y `[DINKY-REF:...]`
   *(Cambiarlos rompe la compatibilidad con invitaciones y mensajes ya enviados por WhatsApp o correo).*
2. **IDs de documentos técnicos existentes en Firestore** (en una instancia ya en producción):
   - `contadores/dinky` (secuencias `CLI-XXXX` y `SES-XXXX`)
   - `parametros/dinky` (parámetros del estudio y tasa BCV)
   *(Renombrarlos sin migrar datos hará que la app pierda correlativos y parámetros existentes).*
3. **Colores de terceros y salidas no CSS:**
   - Logo oficial de Google en `src/components/IntegracionesView.tsx`.
   - Colores hexadecimales usados en `<canvas>` 2D (`papiroArquetipoCanvas.ts`, `cedulaImagen.ts`, `imagenConsulta.ts`, QR codes) porque la API Canvas no resuelve `var(--color-...)`.
   - Estilos de `@media print` (`#FFFFFF` / `#181818`) para impresión limpia.
4. **Identificadores internos del código:** no es necesario renombrar carpetas ni funciones (`dinkyDb`, `DinkyMotifs`, etc.) para cambiar la marca visible al usuario.
5. **Reglas de Firestore sin revisión:** cualquier ajuste en `firestore.rules` debe validarse con `npx eslint firestore.rules` y pruebas antes de desplegar.

---

## 4. Marca blanca estática vs. marca blanca dinámica (multi-tenant)

| Aspecto | Marca blanca estática (actual) | Marca blanca dinámica (multi-tenant futuro) |
| :--- | :--- | :--- |
| **Dónde vive la marca** | En código: `BRAND_CONFIG` (`src/config/marca.ts`) | En Firestore: `estudios/{estudioId}.marcaPublica` |
| **Cómo se cambia** | Editar `marca.ts`, recompilar y desplegar | Desde el panel del estudio, en tiempo real y sin recompilar |
| **Aislamiento de datos** | **Físico** (1 proyecto Firebase por estudio) | **Lógico** (`/estudios/{estudioId}/...` + Security Rules) |
| **Cuotas Firebase** | Independientes por cada estudio | Compartidas entre todos los estudios del proyecto |
| **Complejidad operativa** | Baja — lista para usar hoy | Alta — requiere migración por fases (ver `ARQUITECTURA_MULTITENANT.md`) |
| **Recomendación** | Ideal para lanzar primeras verticales hoy | Ideal cuando se escale a SaaS con decenas de estudios |

---

## 5. Checklist de verificación antes de publicar una marca

- [ ] `BRAND_CONFIG` actualizado sin restos de otra marca en nombre, correo, redes ni legales.
- [ ] Logo y `index.html` / `metadata.json` sincronizados.
- [ ] Flyers personales reemplazados o vacíos.
- [ ] `npm run lint` (`tsc --noEmit`) pasa con 0 errores.
- [ ] `npm run build` pasa con 0 errores.
- [ ] Si se modificaron reglas: `npx eslint firestore.rules` pasa sin errores.
- [ ] Prueba visual rápida en móvil y escritorio (portada, catálogo, formulario, panel y contraste de paleta).
