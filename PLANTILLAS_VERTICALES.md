# Guía de Plantillas Neutras y Nuevas Verticales

Este proyecto incluye un módulo de marca blanca neutra en `src/config/plantillaNeutra.ts` para clonar la aplicación hacia otros negocios (uñas, barbería, estética/spa, etc.) sin arrastrar textos, logos, flyers ni categorías específicas de DINKY.

> **Seguridad:** Las funciones de `plantillaNeutra.ts` son **no destructivas sobre Firestore**. No borran clientes, sesiones ni historiales existentes; solo generan configuraciones limpias o actualizan los tokens CSS y metadatos en el navegador cuando se solicita expresamente.

---

## 1. Qué incluye la plantilla neutra

| Exportación | Propósito |
| :--- | :--- |
| `PALETA_NEUTRA_DEFAULT` | Paleta base neutra compatible con todos los tokens `--color-*` de `src/index.css` y sus matices derivados vía `color-mix()`. |
| `CATEGORIAS_NEUTRAS_DEFAULT` | 4 categorías genéricas (`servicios`, `paquetes`, `promociones`, `personalizado`) sin terminología de tatuaje. |
| `PLANTILLA_MARCA_NEUTRA` | Objeto `BrandConfig` completo con nombre `"MI ESTUDIO"`, textos legales genéricos y sin datos personales. |
| `crearConfigMarcaNeutra(opciones)` | Genera un `BrandConfig` limpio para cualquier estudio o vertical. |
| `crearCatalogoServiciosNeutro(opciones)` | Genera un catálogo **sin flyers personales** (`servicios: []` por defecto, o 2 ejemplos genéricos con `incluirEjemplos: true`). |
| `crearPerfilEstudioNeutro(opciones)` | Genera un `PerfilEstudio` vacío listo para completar por el nuevo negocio. |
| `PLANTILLA_VERTICAL_EJEMPLOS` | Presets listos para `neutra`, `unas`, `barberia` y `estetica`. |
| `resetearAPlantillaNeutra(opciones)` | Devuelve el paquete `{ id, marca, categorias, catalogo, perfil }`. Con `aplicarEnDocumento: true` aplica la paleta y metadatos en vivo. |
| `restaurarMarcaActivaEnDocumento()` | Vuelve a aplicar `BRAND_CONFIG` en el documento actual. |

---

## 2. Cómo crear una nueva vertical paso a paso

### Paso 1: Reemplazar la configuración de marca en `src/config/marca.ts`

Puedes partir directamente de la plantilla neutra o de un preset de vertical:

```ts
import { crearConfigMarcaNeutra } from './plantillaNeutra';

export const BRAND_CONFIG = crearConfigMarcaNeutra({
  nombreCorto: 'LUNA NAILS',
  subtitulo: 'Manicura y Nail Art',
  ciudad: 'Caracas',
  correoContacto: 'hola@lunanails.com',
  disciplina: 'manicura y cuidado de uñas',
  logoUrl: '/assets/logo-nuevo.png',
  manualUrl: '',
  redesSociales: {
    instagram: '@lunanails',
    whatsapp: '+58 000 000 0000',
  },
  paleta: {
    fondoOscuro: '#24181E',
    superficieOscura: '#35242D',
    acento: '#B45B7A',
    dorado: '#E0A4B8',
  },
});
```

Al iniciar la app, `aplicarTemaMarcaEnDocumento()` en `src/main.tsx` actualiza automáticamente:
- Todos los tokens CSS `--color-*` (y los matices derivados por `color-mix()`).
- `<title>`, `description`, `og:title`, `og:description`, `og:image`, `icon` y `apple-touch-icon`.

> **Nota para evitar ciclos de importación:** si decides asignar `BRAND_CONFIG` desde `plantillaNeutra.ts` dentro de `marca.ts`, asegúrate de mover las constantes base/tipos a un archivo compartido o copiar el bloque de configuración retornado por `crearConfigMarcaNeutra(...)` directamente en `BRAND_CONFIG`.

### Paso 2: Usar un catálogo sin flyers personales y con categorías de la vertical

```ts
import { resetearAPlantillaNeutra } from './config/plantillaNeutra';

// Ejemplo: cargar un preset de barbería en memoria
const plantilla = resetearAPlantillaNeutra({
  vertical: 'barberia',
  nombreCorto: 'CORTE CLÁSICO',
  ciudad: 'Valencia',
  incluirEjemplosCatalogo: true,
});

// plantilla.marca       -> BrandConfig limpio
// plantilla.categorias  -> ['Cortes', 'Barba y Afeitado', 'Combos', 'Servicios Extra']
// plantilla.catalogo    -> CatalogoServiciosEstudio sin flyers de DINKY
// plantilla.perfil      -> PerfilEstudio limpio
```

Para aplicar la paleta en vivo durante una vista previa en navegador:

```ts
resetearAPlantillaNeutra({
  vertical: 'unas',
  aplicarEnDocumento: true,
});

// Volver a la marca configurada en BRAND_CONFIG:
restaurarMarcaActivaEnDocumento();
```

### Paso 3: Inicializar categorías y servicios del nuevo estudio en Firestore

En un proyecto Firebase nuevo (recomendado para cada vertical):
1. Conecta el nuevo proyecto Firebase en tu entorno.
2. En el panel **Servicios / Categorías**, crea las categorías de tu vertical (o inicializa desde `plantilla.categorias` usando `inicializarCategoriasServicioDefault`).
3. Sube los flyers propios del nuevo negocio desde el editor de servicios (la plantilla neutra nunca incluye imágenes personales previas).

---

## 3. Lista de verificación al clonar para una nueva vertical

Antes de publicar la nueva aplicación, revisa estos puntos externos a `BRAND_CONFIG`:

- [ ] **Identidad del proyecto:** actualizar `metadata.json`, `index.html` (valores estáticos iniciales antes de hidratar JS) y `capacitor.config.ts` (`appId` y `appName`).
- [ ] **Archivos estáticos en `public/`:** reemplazar `/assets/dinky-emblema.png`, eliminar o sustituir `/manual-dinky-edicion-autor.html` y las imágenes personales en `/assets/aistudio/` si no corresponden al nuevo negocio.
- [ ] **Traducciones (`src/i18n/translations.ts`):** revisar las cadenas específicas de vertical (ej. `'public.studioEyebrow': 'Estudio de tatuajes'` y el eslogan de portada en ES/EN).
- [ ] **Flujo de ingreso y formularios:** adaptar las preguntas o términos de especialidad (por ejemplo, cambiar menciones de "tatuaje" / "piel" por el servicio correspondiente).
- [ ] **Base de datos y reglas:** desplegar `firestore.rules` en el proyecto Firebase del nuevo estudio y validar el correo propietario en `admins`.
- [ ] **Verificación técnica:** ejecutar `npm run lint` (`tsc --noEmit`) y `npm run build` antes de publicar.
