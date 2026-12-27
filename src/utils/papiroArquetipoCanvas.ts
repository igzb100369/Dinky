import { BRAND_CONFIG } from '../config/marca';

export type FormatoCedulaImagen = 'documento' | 'historia' | 'cuadricula';

export interface DimensionesFormatoCedula {
  id: FormatoCedulaImagen;
  etiqueta: string;
  subtitulo: string;
  ancho: number;
  alto: number;
  sufijoArchivo: string;
}

export const FORMATOS_CEDULA_IMAGEN: Record<
  FormatoCedulaImagen,
  DimensionesFormatoCedula
> = {
  documento: {
    id: 'documento',
    etiqueta: 'Carta',
    subtitulo: 'Documento clásico',
    ancho: 1080,
    alto: 1560,
    sufijoArchivo: 'carta',
  },
  historia: {
    id: 'historia',
    etiqueta: 'Story IG',
    subtitulo: '9:16 vertical',
    ancho: 1080,
    alto: 1920,
    sufijoArchivo: 'story-9x16',
  },
  cuadricula: {
    id: 'cuadricula',
    etiqueta: 'Cuadrícula',
    subtitulo: '1:1 redes',
    ancho: 1080,
    alto: 1080,
    sufijoArchivo: 'post-1x1',
  },
};

export const LISTA_FORMATOS_CEDULA: ReadonlyArray<DimensionesFormatoCedula> = [
  FORMATOS_CEDULA_IMAGEN.historia,
  FORMATOS_CEDULA_IMAGEN.cuadricula,
  FORMATOS_CEDULA_IMAGEN.documento,
];

const MAPA_IMAGEN_ARQUETIPO: Record<string, string> = {
  estructuralista: '/arquetipos/estructuralista.jpg',
  alquimista: '/arquetipos/alquimista.jpg',
  centinela: '/arquetipos/centinela.jpg',
  nomada: '/arquetipos/nomada.jpg',
  ancla: '/arquetipos/ancla.jpg',
  observador: '/arquetipos/observador.jpg',
};

const MAPA_IMAGEN_CARTA: Record<string, string> = {
  'I.A': '/cartas/I.A-linea-recta.jpg',
  'I.B': '/cartas/I.B-mancha.jpg',
  'I.C': '/cartas/I.C-nucleo-organico.jpg',
  'I.D': '/cartas/I.D-vacio.jpg',
  'II.A': '/cartas/II.A-umbral.jpg',
  'II.B': '/cartas/II.B-escudo.jpg',
  'II.C': '/cartas/II.C-espejo.jpg',
  'II.D': '/cartas/II.D-eje.jpg',
  'III.A': '/cartas/III.A-escala-grande.jpg',
  'III.B': '/cartas/III.B-escala-pequeno.jpg',
  'III.C': '/cartas/III.C-camino.jpg',
  'III.D': '/cartas/III.D-fragmentado.jpg',
  'IV.A': '/cartas/IV.A-peso.jpg',
  'IV.B': '/cartas/IV.B-ritmo.jpg',
  'IV.C': '/cartas/IV.C-ausencia.jpg',
  'IV.D': '/cartas/IV.D-espacio.jpg',
};

const cacheImagenes = new Map<string, HTMLImageElement | null>();
const promesasImagenes = new Map<string, Promise<HTMLImageElement | null>>();

function cargarImagenPorUrl(url: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  if (cacheImagenes.has(url)) {
    return Promise.resolve(cacheImagenes.get(url) ?? null);
  }
  const pendiente = promesasImagenes.get(url);
  if (pendiente) return pendiente;
  if (typeof Image === 'undefined') {
    cacheImagenes.set(url, null);
    return Promise.resolve(null);
  }
  const promesa = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cacheImagenes.set(url, img);
      promesasImagenes.delete(url);
      resolve(img);
    };
    img.onerror = () => {
      cacheImagenes.set(url, null);
      promesasImagenes.delete(url);
      resolve(null);
    };
    img.src = url;
  });
  promesasImagenes.set(url, promesa);
  return promesa;
}

export function normalizarArquetipoKey(arquetipo?: string): string {
  return (arquetipo || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function obtenerUrlImagenArquetipo(arquetipo?: string): string {
  const key = normalizarArquetipoKey(arquetipo);
  if (!key) return '';
  for (const [nombre, url] of Object.entries(MAPA_IMAGEN_ARQUETIPO)) {
    if (key.includes(nombre)) return url;
  }
  return '';
}

export function obtenerUrlImagenCarta(opcion?: string): string {
  const limpio = (opcion ?? '').trim();
  if (!limpio) return '';
  const codigo = limpio.split(/\s+/)[0]?.toUpperCase() || '';
  return MAPA_IMAGEN_CARTA[codigo] || '';
}

export const DINKY_LOGO_URL = BRAND_CONFIG.logoUrl;

/** Carga y almacena en caché el emblema oficial sin fondo de DINKY Tatuajes de Autor. */
export function cargarImagenLogoDinky(): Promise<HTMLImageElement | null> {
  return cargarImagenPorUrl(DINKY_LOGO_URL);
}

/**
 * Dibuja el emblema oficial transparente de DINKY directamente sobre papiro o lienzo oscuro,
 * conservando su proporción natural y una sombra ambiental suave (sin caja ni borde de calcomanía).
 */
export function dibujarLogoDinkyCanvas(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement,
  x: number,
  y: number,
  size: number,
  opciones?: {
    radio?: number;
    colorOro?: string;
    conSombra?: boolean;
  },
) {
  const conSombra = opciones?.conSombra ?? true;

  ctx.save();
  if (conSombra) {
    ctx.shadowColor = 'rgba(20, 14, 8, 0.32)';
    ctx.shadowBlur = Math.max(4, Math.round(size * 0.14));
    ctx.shadowOffsetY = Math.max(1, Math.round(size * 0.04));
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const iw = Math.max(1, logoImg.naturalWidth || logoImg.width);
  const ih = Math.max(1, logoImg.naturalHeight || logoImg.height);
  const ratio = iw / ih;
  let drawW = size;
  let drawH = size;
  if (ratio > 1) {
    drawH = size / ratio;
  } else {
    drawW = size * ratio;
  }
  const dx = x + (size - drawW) / 2;
  const dy = y + (size - drawH) / 2;

  ctx.drawImage(logoImg, dx, dy, drawW, drawH);
  ctx.restore();
}

/** Carga y almacena en caché el arte del reverso de las cartas (/cartas/reverso.jpg). */
export function cargarImagenReversoCarta(): Promise<HTMLImageElement | null> {
  return cargarImagenPorUrl('/cartas/reverso.jpg');
}

/** Carga y almacena en caché la ilustración principal del arquetipo (/arquetipos/*.jpg). */
export function cargarImagenArquetipo(
  arquetipo?: string,
): Promise<HTMLImageElement | null> {
  return cargarImagenPorUrl(obtenerUrlImagenArquetipo(arquetipo));
}

/** Carga y almacena en caché la ilustración de una carta del ritual (/cartas/*.jpg). */
export function cargarImagenCartaRitual(
  opcion?: string,
): Promise<HTMLImageElement | null> {
  return cargarImagenPorUrl(obtenerUrlImagenCarta(opcion));
}

export interface PaletaArquetipo {
  primario: string;
  oro: string;
  tinta: string;
  sombraSuave: string;
  tinteGlow: string;
  emblema: string;
}

export function obtenerPaletaArquetipo(arquetipo?: string): PaletaArquetipo {
  const key = normalizarArquetipoKey(arquetipo);
  if (key.includes('estructuralista')) {
    return {
      primario: '#7D2326',
      oro: '#A6783F',
      tinta: '#1E1B18',
      sombraSuave: 'rgba(58, 39, 22, 0.28)',
      tinteGlow: 'rgba(166, 120, 63, 0.24)',
      emblema: 'I',
    };
  }
  if (key.includes('alquimista')) {
    return {
      primario: '#6F2432',
      oro: '#B37A3C',
      tinta: '#1F1816',
      sombraSuave: 'rgba(72, 34, 42, 0.28)',
      tinteGlow: 'rgba(179, 122, 60, 0.26)',
      emblema: 'II',
    };
  }
  if (key.includes('centinela')) {
    return {
      primario: '#6B1A1B',
      oro: '#8F6A3B',
      tinta: '#141312',
      sombraSuave: 'rgba(20, 18, 16, 0.34)',
      tinteGlow: 'rgba(107, 26, 27, 0.22)',
      emblema: 'III',
    };
  }
  if (key.includes('nomada')) {
    return {
      primario: '#7C2B22',
      oro: '#A87D44',
      tinta: '#1E1B17',
      sombraSuave: 'rgba(66, 45, 25, 0.26)',
      tinteGlow: 'rgba(168, 125, 68, 0.26)',
      emblema: 'IV',
    };
  }
  if (key.includes('ancla')) {
    return {
      primario: '#782224',
      oro: '#9A713E',
      tinta: '#1A1816',
      sombraSuave: 'rgba(42, 33, 24, 0.30)',
      tinteGlow: 'rgba(154, 113, 62, 0.24)',
      emblema: 'V',
    };
  }
  if (key.includes('observador')) {
    return {
      primario: '#6D2428',
      oro: '#A27A43',
      tinta: '#1C1A17',
      sombraSuave: 'rgba(48, 36, 26, 0.28)',
      tinteGlow: 'rgba(162, 122, 67, 0.25)',
      emblema: 'VI',
    };
  }
  return {
    primario: '#8A2527',
    oro: '#A37742',
    tinta: '#1D1916',
    sombraSuave: 'rgba(45, 34, 24, 0.28)',
    tinteGlow: 'rgba(163, 119, 66, 0.22)',
    emblema: '✦',
  };
}

/**
 * Dibuja un fondo estilo papiro iluminado inspirado en el reverso real de las cartas DINKY,
 * preservando la riqueza grabada del borde mientras mantiene un centro cálido y legible.
 */
export function dibujarFondoPapiroCarta(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  reversoImg: HTMLImageElement | null,
  opacidadReverso = 0.42,
  optimizadoParaRedes = false,
) {
  ctx.save();
  // Base papiro envejecido con profundidad cálida hacia los bordes
  const grad = ctx.createRadialGradient(
    x + w / 2,
    y + h * 0.44,
    Math.min(w, h) * 0.08,
    x + w / 2,
    y + h / 2,
    Math.max(w, h) * 0.72,
  );
  grad.addColorStop(0, '#FBF5E6');
  grad.addColorStop(0.5, '#F0E1C2');
  grad.addColorStop(0.82, '#DFC798');
  grad.addColorStop(1, '#BC9963');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Recortar dentro del rectángulo de la carta
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Arte real del reverso de la carta visible con calidez sobre el papiro claro
  if (reversoImg && reversoImg.width > 0 && reversoImg.height > 0) {
    const scale = Math.max(w / reversoImg.width, h / reversoImg.height);
    const dw = reversoImg.width * scale;
    const dh = reversoImg.height * scale;
    const dx = x + (w - dw) / 2;
    const dy = y + (h - dh) / 2;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const alphaTope = optimizadoParaRedes ? 0.36 : 0.46;
    ctx.globalAlpha = Math.min(alphaTope, Math.max(0.28, opacidadReverso));
    ctx.drawImage(reversoImg, dx, dy, dw, dh);

    // Velo papiro claro luminoso que deja lucir el reverso de la carta en toda la hoja
    ctx.globalAlpha = 1;
    const veloCentral = ctx.createRadialGradient(
      x + w / 2,
      y + h * 0.46,
      Math.min(w, h) * 0.14,
      x + w / 2,
      y + h / 2,
      Math.max(w, h) * 0.68,
    );
    veloCentral.addColorStop(
      0,
      optimizadoParaRedes ? 'rgba(252, 246, 232, 0.82)' : 'rgba(252, 246, 232, 0.78)',
    );
    veloCentral.addColorStop(
      0.55,
      optimizadoParaRedes ? 'rgba(246, 234, 208, 0.70)' : 'rgba(246, 234, 208, 0.66)',
    );
    veloCentral.addColorStop(0.82, 'rgba(228, 206, 166, 0.44)');
    veloCentral.addColorStop(1, 'rgba(156, 118, 68, 0.34)');
    ctx.fillStyle = veloCentral;
    ctx.fillRect(x, y, w, h);
  } else {
    const vineta = ctx.createRadialGradient(
      x + w / 2,
      y + h / 2,
      Math.min(w, h) * 0.22,
      x + w / 2,
      y + h / 2,
      Math.max(w, h) * 0.72,
    );
    vineta.addColorStop(0, 'rgba(252, 246, 232, 0.72)');
    vineta.addColorStop(1, 'rgba(148, 114, 68, 0.34)');
    ctx.fillStyle = vineta;
    ctx.fillRect(x, y, w, h);
  }

  // Halo dorado cálido detrás del arquetipo
  const halo = ctx.createRadialGradient(
    x + w / 2,
    y + h * 0.29,
    18,
    x + w / 2,
    y + h * 0.29,
    Math.min(w, h) * 0.42,
  );
  halo.addColorStop(0, 'rgba(222, 178, 108, 0.22)');
  halo.addColorStop(0.6, 'rgba(158, 42, 43, 0.05)');
  halo.addColorStop(1, 'rgba(222, 178, 108, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x, y, w, h);

  // Sombra suave de pergamino en los cantos superior e inferior
  const sombraBordeTop = ctx.createLinearGradient(x, y, x, y + 86);
  sombraBordeTop.addColorStop(0, 'rgba(68, 42, 18, 0.24)');
  sombraBordeTop.addColorStop(1, 'rgba(68, 42, 18, 0)');
  ctx.fillStyle = sombraBordeTop;
  ctx.fillRect(x, y, w, 86);

  const sombraBordeBot = ctx.createLinearGradient(x, y + h, x, y + h - 94);
  sombraBordeBot.addColorStop(0, 'rgba(68, 42, 18, 0.26)');
  sombraBordeBot.addColorStop(1, 'rgba(68, 42, 18, 0)');
  ctx.fillStyle = sombraBordeBot;
  ctx.fillRect(x, y + h - 94, w, 94);

  // Fibras finas de papel artesanal (suavizadas en WhatsApp Status para evitar artifacts JPEG)
  if (!optimizadoParaRedes) {
    ctx.strokeStyle = 'rgba(84, 56, 28, 0.04)';
    ctx.lineWidth = 1;
    for (let ly = y + 18; ly < y + h; ly += 24) {
      ctx.beginPath();
      ctx.moveTo(x, ly);
      ctx.lineTo(x + w, ly);
      ctx.stroke();
    }
  }

  // Motas doradas y sepia sutiles estilo papiro antiguo
  const totalPuntos = optimizadoParaRedes ? 64 : 180;
  for (let i = 0; i < totalPuntos; i += 1) {
    const px = x + ((i * 197 + 41) % Math.max(1, Math.floor(w)));
    const py = y + ((i * 313 + 89) % Math.max(1, Math.floor(h)));
    const r = i % 7 === 0 ? 1.9 : i % 3 === 0 ? 1.2 : 0.85;
    ctx.fillStyle =
      i % 11 === 0
        ? 'rgba(182, 134, 62, 0.20)'
        : 'rgba(88, 56, 24, 0.06)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Dibuja un ornamento de filigrana horizontal (divisor con rombo, puntos y alas de grabado).
 */
export function dibujarOrnamentoDivisor(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  anchoTotal: number,
  colorLinea = '#3B2B1B',
  colorAcento = '#8A2527',
) {
  const half = anchoTotal / 2;
  ctx.save();
  ctx.strokeStyle = colorLinea;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - half, y);
  ctx.lineTo(cx - 42, y);
  ctx.moveTo(cx + 42, y);
  ctx.lineTo(cx + half, y);
  ctx.stroke();

  // Segunda línea sutil
  ctx.strokeStyle = 'rgba(166, 120, 63, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - half + 28, y + 4);
  ctx.lineTo(cx - 56, y + 4);
  ctx.moveTo(cx + 56, y + 4);
  ctx.lineTo(cx + half - 28, y + 4);
  ctx.stroke();

  // Estrellas / puntas laterales
  ctx.fillStyle = colorAcento;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + side * 30, y, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + side * half, y - 4);
    ctx.lineTo(cx + side * (half + 8), y);
    ctx.lineTo(cx + side * half, y + 4);
    ctx.lineTo(cx + side * (half - 6), y);
    ctx.closePath();
    ctx.fill();
  }

  // Rombo central doble con destello
  ctx.fillStyle = colorAcento;
  ctx.beginPath();
  ctx.moveTo(cx, y - 11);
  ctx.lineTo(cx + 12, y);
  ctx.lineTo(cx, y + 11);
  ctx.lineTo(cx - 12, y);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#F7EEDB';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx, y - 5.5);
  ctx.lineTo(cx + 6, y);
  ctx.lineTo(cx, y + 5.5);
  ctx.lineTo(cx - 6, y);
  ctx.closePath();
  ctx.stroke();

  ctx.restore();
}

/**
 * Dibuja un marco triple estilo grimorio / carta de colección alrededor del papiro.
 */
export function dibujarMarcoTripleCarta(
  ctx: CanvasRenderingContext2D,
  margen: number,
  ancho: number,
  alto: number,
  paleta: PaletaArquetipo,
) {
  ctx.save();
  // Marco exterior de tinta profunda
  ctx.strokeStyle = '#2A1F16';
  ctx.lineWidth = 4;
  ctx.strokeRect(margen, margen, ancho - margen * 2, alto - margen * 2);

  // Filete dorado/bronce intermedio
  ctx.strokeStyle = paleta.oro;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(
    margen + 10,
    margen + 10,
    ancho - (margen + 10) * 2,
    alto - (margen + 10) * 2,
  );

  // Filete interior borgoña tenue
  ctx.strokeStyle = 'rgba(138, 37, 39, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(
    margen + 18,
    margen + 18,
    ancho - (margen + 18) * 2,
    alto - (margen + 18) * 2,
  );

  // Pequeñas muescas de esquina estilo lámina de tarot
  ctx.strokeStyle = paleta.tinta;
  ctx.lineWidth = 2.2;
  const r = 14;
  const esquinas: Array<[number, number, number, number]> = [
    [margen + 18, margen + 18, 1, 1],
    [ancho - margen - 18, margen + 18, -1, 1],
    [margen + 18, alto - margen - 18, 1, -1],
    [ancho - margen - 18, alto - margen - 18, -1, -1],
  ];
  for (const [ex, ey, sx, sy] of esquinas) {
    ctx.beginPath();
    ctx.moveTo(ex, ey + sy * r);
    ctx.quadraticCurveTo(ex + sx * r * 0.85, ey + sy * r * 0.85, ex + sx * r, ey);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Dibuja grabados ornamentales más densos y mágicos en esquinas, laterales y eje central,
 * fieles al lenguaje simbólico de cada arquetipo DINKY.
 */
export function dibujarBocetosArquetipo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  arquetipo?: string,
) {
  const key = normalizarArquetipoKey(arquetipo);
  const paleta = obtenerPaletaArquetipo(arquetipo);
  const cx = x + w / 2;
  const cy = y + h / 2;

  ctx.save();
  ctx.strokeStyle = 'rgba(46, 30, 18, 0.56)';
  ctx.fillStyle = 'rgba(138, 37, 39, 0.45)';
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const dibujarEsquinas = (
    fn: (ex: number, ey: number, sx: number, sy: number) => void,
  ) => {
    fn(x + 22, y + 22, 1, 1);
    fn(x + w - 22, y + 22, -1, 1);
    fn(x + 22, y + h - 22, 1, -1);
    fn(x + w - 22, y + h - 22, -1, -1);
  };

  // Pequeña estrella cardinal de 4 puntas auxiliar
  const estrella4 = (sx: number, sy: number, rExt: number, rInt: number, rellenar = true) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const ang = (i * Math.PI) / 4 - Math.PI / 2;
      const rad = i % 2 === 0 ? rExt : rInt;
      const px = sx + Math.cos(ang) * rad;
      const py = sy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (rellenar) ctx.fill();
    ctx.stroke();
  };

  // Anillo astral delicado detrás del encabezado
  ctx.save();
  ctx.strokeStyle = 'rgba(166, 120, 63, 0.15)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(cx, y + Math.min(w, h) * 0.24, Math.min(w, h) * 0.24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([4, 9]);
  ctx.beginPath();
  ctx.arc(cx, y + Math.min(w, h) * 0.24, Math.min(w, h) * 0.275, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  if (key.includes('estructuralista')) {
    dibujarEsquinas((ex, ey, sx, sy) => {
      // Escuadra arquitectónica doble
      ctx.strokeStyle = 'rgba(42, 28, 16, 0.62)';
      ctx.beginPath();
      ctx.moveTo(ex, ey + sy * 124);
      ctx.lineTo(ex, ey);
      ctx.lineTo(ex + sx * 124, ey);
      ctx.moveTo(ex + sx * 16, ey + sy * 88);
      ctx.lineTo(ex + sx * 16, ey + sy * 16);
      ctx.lineTo(ex + sx * 88, ey + sy * 16);
      ctx.stroke();

      // Triángulo geodésico y arco de compás
      ctx.strokeStyle = paleta.oro;
      ctx.beginPath();
      ctx.moveTo(ex + sx * 16, ey + sy * 78);
      ctx.lineTo(ex + sx * 78, ey + sy * 16);
      ctx.stroke();

      const aInicio = sx > 0 ? (sy > 0 ? 0 : -Math.PI / 2) : sy > 0 ? Math.PI / 2 : Math.PI;
      ctx.beginPath();
      ctx.arc(ex, ey, 64, aInicio, aInicio + Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ex, ey, 42, aInicio, aInicio + Math.PI / 2);
      ctx.stroke();

      // Marcas de regla técnica
      ctx.strokeStyle = 'rgba(42, 28, 16, 0.55)';
      for (let t = 22; t <= 110; t += 14) {
        const largo = t % 28 === 0 ? 9 : 5;
        ctx.beginPath();
        ctx.moveTo(ex + sx * t, ey - sy * 3);
        ctx.lineTo(ex + sx * t, ey + sy * largo);
        ctx.moveTo(ex - sx * 3, ey + sy * t);
        ctx.lineTo(ex + sx * largo, ey + sy * t);
        ctx.stroke();
      }
      ctx.fillStyle = paleta.primario;
      estrella4(ex + sx * 22, ey + sy * 22, 11, 3.5);
    });
    // Medallones romboidales en los 4 ejes
    for (const my of [y + 20, y + h - 20]) {
      ctx.strokeStyle = paleta.tinta;
      ctx.fillStyle = paleta.oro;
      ctx.beginPath();
      ctx.moveTo(cx, my - 12);
      ctx.lineTo(cx + 18, my);
      ctx.lineTo(cx, my + 12);
      ctx.lineTo(cx - 18, my);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, my, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key.includes('alquimista')) {
    dibujarEsquinas((ex, ey, sx, sy) => {
      // Rama botánica doble con hojas en grabado
      ctx.strokeStyle = 'rgba(44, 28, 18, 0.62)';
      ctx.beginPath();
      ctx.moveTo(ex, ey + sy * 114);
      ctx.bezierCurveTo(
        ex + sx * 10,
        ey + sy * 28,
        ex + sx * 34,
        ey + sy * 10,
        ex + sx * 118,
        ey + sy * 2,
      );
      ctx.stroke();

      for (const p of [
        { ox: 18, oy: 66, a: 1.05, sc: 1.0 },
        { ox: 36, oy: 42, a: 0.72, sc: 1.1 },
        { ox: 60, oy: 22, a: 0.42, sc: 0.95 },
        { ox: 88, oy: 11, a: 0.16, sc: 0.85 },
      ]) {
        ctx.save();
        ctx.translate(ex + sx * p.ox, ey + sy * p.oy);
        ctx.scale(sx * p.sc, sy * p.sc);
        ctx.rotate(-p.a);
        ctx.fillStyle = 'rgba(166, 120, 63, 0.25)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(13, -10, 28, 0);
        ctx.quadraticCurveTo(13, 10, 0, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Sello solar alquímico
      ctx.strokeStyle = paleta.primario;
      ctx.beginPath();
      ctx.arc(ex + sx * 24, ey + sy * 24, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = paleta.oro;
      estrella4(ex + sx * 24, ey + sy * 24, 10, 3);
    });
    // Fases lunares en ambos laterales
    for (const mx of [x + 20, x + w - 20]) {
      ctx.strokeStyle = paleta.tinta;
      ctx.fillStyle = 'rgba(166, 120, 63, 0.35)';
      ctx.beginPath();
      ctx.arc(mx, cy - 46, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mx, cy + 46, 9, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (key.includes('centinela')) {
    ctx.lineWidth = 2.6;
    dibujarEsquinas((ex, ey, sx, sy) => {
      ctx.strokeStyle = 'rgba(22, 18, 16, 0.72)';
      ctx.beginPath();
      ctx.moveTo(ex, ey + sy * 116);
      ctx.lineTo(ex, ey);
      ctx.lineTo(ex + sx * 116, ey);
      ctx.moveTo(ex + sx * 16, ey + sy * 84);
      ctx.lineTo(ex + sx * 16, ey + sy * 16);
      ctx.lineTo(ex + sx * 84, ey + sy * 16);
      ctx.stroke();

      // Blasón triangular relleno
      ctx.fillStyle = paleta.primario;
      ctx.beginPath();
      ctx.moveTo(ex + sx * 16, ey + sy * 16);
      ctx.lineTo(ex + sx * 44, ey + sy * 16);
      ctx.lineTo(ex + sx * 16, ey + sy * 44);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = paleta.oro;
      ctx.beginPath();
      ctx.moveTo(ex + sx * 30, ey + sy * 62);
      ctx.lineTo(ex + sx * 30, ey + sy * 30);
      ctx.lineTo(ex + sx * 62, ey + sy * 30);
      ctx.stroke();
    });
    for (const mx of [x + 20, x + w - 20]) {
      ctx.fillStyle = paleta.primario;
      ctx.strokeStyle = paleta.tinta;
      for (const oy of [-58, 0, 58]) {
        ctx.beginPath();
        ctx.moveTo(mx, cy + oy - 13);
        ctx.lineTo(mx + 8, cy + oy);
        ctx.lineTo(mx, cy + oy + 13);
        ctx.lineTo(mx - 8, cy + oy);
        ctx.closePath();
        if (oy === 0) ctx.fill();
        ctx.stroke();
      }
    }
  } else if (key.includes('nomada')) {
    dibujarEsquinas((ex, ey, sx, sy) => {
      ctx.save();
      ctx.strokeStyle = paleta.oro;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(ex, ey + sy * 124);
      ctx.quadraticCurveTo(ex + sx * 30, ey + sy * 30, ex + sx * 124, ey);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = paleta.primario;
      for (const [px, py] of [
        [14, 84],
        [44, 44],
        [84, 14],
      ]) {
        ctx.beginPath();
        ctx.arc(ex + sx * px, ey + sy * py, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rosa de los vientos doble
      const bx = ex + sx * 24;
      const by = ey + sy * 24;
      ctx.strokeStyle = paleta.tinta;
      ctx.fillStyle = paleta.oro;
      estrella4(bx, by, 18, 4.5);
      ctx.beginPath();
      ctx.arc(bx, by, 12, 0, Math.PI * 2);
      ctx.stroke();
    });
    for (const mx of [x + 22, x + w - 22]) {
      ctx.strokeStyle = 'rgba(42, 28, 16, 0.56)';
      ctx.beginPath();
      ctx.moveTo(mx, cy - 72);
      ctx.bezierCurveTo(mx - 12, cy - 36, mx + 12, cy - 12, mx, cy + 16);
      ctx.bezierCurveTo(mx - 12, cy + 44, mx + 12, cy + 60, mx, cy + 72);
      ctx.stroke();
    }
  } else if (key.includes('ancla')) {
    dibujarEsquinas((ex, ey, sx, sy) => {
      const ax = ex + sx * 34;
      const ay = ey + sy * 34;
      ctx.strokeStyle = paleta.tinta;
      ctx.beginPath();
      ctx.arc(ax, ay - 14, 6.5, 0, Math.PI * 2);
      ctx.moveTo(ax, ay - 7.5);
      ctx.lineTo(ax, ay + 24);
      ctx.moveTo(ax - 15, ay + 4);
      ctx.lineTo(ax + 15, ay + 4);
      ctx.moveTo(ax - 19, ay + 14);
      ctx.quadraticCurveTo(ax, ay + 30, ax + 19, ay + 14);
      ctx.stroke();

      ctx.strokeStyle = paleta.oro;
      ctx.beginPath();
      ctx.moveTo(ex, ey + sy * 92);
      ctx.lineTo(ex, ey);
      ctx.lineTo(ex + sx * 92, ey);
      ctx.stroke();
    });
    for (const my of [y + 20, y + h - 20]) {
      ctx.strokeStyle = paleta.tinta;
      ctx.beginPath();
      ctx.moveTo(cx - 64, my);
      ctx.lineTo(cx + 64, my);
      ctx.stroke();
      ctx.fillStyle = paleta.primario;
      estrella4(cx, my, 9, 3);
    }
  } else if (key.includes('observador')) {
    dibujarEsquinas((ex, ey, sx, sy) => {
      ctx.strokeStyle = paleta.tinta;
      ctx.beginPath();
      ctx.moveTo(ex, ey + sy * 68);
      ctx.lineTo(ex, ey);
      ctx.lineTo(ex + sx * 68, ey);
      ctx.stroke();

      // Ojo grabado en esquina
      const ox = ex + sx * 42;
      const oy = ey + sy * 34;
      ctx.fillStyle = 'rgba(166, 120, 63, 0.22)';
      ctx.beginPath();
      ctx.moveTo(ox - 22, oy);
      ctx.quadraticCurveTo(ox, oy - 15, ox + 22, oy);
      ctx.quadraticCurveTo(ox, oy + 15, ox - 22, oy);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ox, oy, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = paleta.primario;
      ctx.beginPath();
      ctx.arc(ox, oy, 2.6, 0, Math.PI * 2);
      ctx.fill();

      // Constelaciones finas
      ctx.fillStyle = paleta.oro;
      estrella4(ex + sx * 86, ey + sy * 16, 8, 2.2);
      estrella4(ex + sx * 16, ey + sy * 86, 8, 2.2);
    });
    for (const mx of [x + 20, x + w - 20]) {
      ctx.fillStyle = paleta.oro;
      estrella4(mx, cy - 36, 7, 2);
      estrella4(mx, cy, 10, 2.6);
      estrella4(mx, cy + 36, 7, 2);
    }
  } else {
    dibujarEsquinas((ex, ey, sx, sy) => {
      ctx.strokeStyle = paleta.tinta;
      ctx.beginPath();
      ctx.moveTo(ex, ey + sy * 72);
      ctx.lineTo(ex, ey);
      ctx.lineTo(ex + sx * 72, ey);
      ctx.stroke();
      ctx.fillStyle = paleta.oro;
      estrella4(ex + sx * 22, ey + sy * 22, 10, 3);
    });
  }

  ctx.restore();
}

/**
 * Dibuja una imagen recortada en modo "cover" dentro de un marco ornamental de carta o lámina.
 */
export function dibujarImagenEnmarcada(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  opciones?: {
    radio?: number;
    colorMarco?: string;
    colorOro?: string;
    rotacionRad?: number;
    conSombra?: boolean;
  },
) {
  const radio = opciones?.radio ?? 8;
  const colorMarco = opciones?.colorMarco ?? '#2B2118';
  const colorOro = opciones?.colorOro ?? '#B8894B';
  const rot = opciones?.rotacionRad ?? 0;
  const conSombra = opciones?.conSombra ?? true;

  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (rot) ctx.rotate(rot);

  const rx = -w / 2;
  const ry = -h / 2;

  const trazarRect = (ox: number, oy: number, ow: number, oh: number, r: number) => {
    const rr = Math.min(r, ow / 2, oh / 2);
    ctx.beginPath();
    ctx.moveTo(ox + rr, oy);
    ctx.lineTo(ox + ow - rr, oy);
    ctx.quadraticCurveTo(ox + ow, oy, ox + ow, oy + rr);
    ctx.lineTo(ox + ow, oy + oh - rr);
    ctx.quadraticCurveTo(ox + ow, oy + oh, ox + ow - rr, oy + oh);
    ctx.lineTo(ox + rr, oy + oh);
    ctx.quadraticCurveTo(ox, oy + oh, ox, oy + oh - rr);
    ctx.lineTo(ox, oy + rr);
    ctx.quadraticCurveTo(ox, oy, ox + rr, oy);
    ctx.closePath();
  };

  if (conSombra) {
    ctx.shadowColor = 'rgba(38, 22, 10, 0.34)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 10;
  }

  // Paspartú marfil
  ctx.fillStyle = '#FAF4E6';
  trazarRect(rx - 5, ry - 5, w + 10, h + 10, radio + 3);
  ctx.fill();

  // Desactivar sombra para trazos e imagen
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Imagen recortada (cover) con interpolación de alta calidad
  ctx.save();
  trazarRect(rx, ry, w, h, radio);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const scale = Math.max(w / Math.max(1, img.width), h / Math.max(1, img.height));
  const sw = w / scale;
  const sh = h / scale;
  const sx = (img.width - sw) / 2;
  const sy = (img.height - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, rx, ry, w, h);
  ctx.restore();

  // Doble filo grabado
  ctx.strokeStyle = colorMarco;
  ctx.lineWidth = 2.2;
  trazarRect(rx, ry, w, h, radio);
  ctx.stroke();

  ctx.strokeStyle = colorOro;
  ctx.lineWidth = 1.4;
  trazarRect(rx - 5, ry - 5, w + 10, h + 10, radio + 3);
  ctx.stroke();

  ctx.restore();
}

/**
 * Dibuja un sello lacre borgoña realista con relieve radial, anilla grabada y sombra.
 */
export function dibujarSelloLacre(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  radio: number,
  subtexto = 'ARCHIVO',
) {
  ctx.save();
  // Sombra
  ctx.fillStyle = 'rgba(38, 18, 10, 0.34)';
  ctx.beginPath();
  ctx.arc(sx + 2, sy + 5, radio + 3, 0, Math.PI * 2);
  ctx.fill();

  // Cuerpo ondulado tipo cera
  const gradLacre = ctx.createRadialGradient(
    sx - radio * 0.3,
    sy - radio * 0.3,
    radio * 0.1,
    sx,
    sy,
    radio,
  );
  gradLacre.addColorStop(0, '#B93C3D');
  gradLacre.addColorStop(0.6, '#8F2123');
  gradLacre.addColorStop(1, '#5A1113');
  ctx.fillStyle = gradLacre;
  ctx.beginPath();
  for (let i = 0; i <= 24; i += 1) {
    const ang = (i / 24) * Math.PI * 2;
    const onda = Math.sin(ang * 6) * 2.1 + Math.cos(ang * 4) * 1.1;
    const px = sx + Math.cos(ang) * (radio + onda);
    const py = sy + Math.sin(ang) * (radio + onda);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Aro interior grabado
  ctx.strokeStyle = 'rgba(248, 232, 200, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(sx, sy, radio * 0.80, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.arc(sx, sy, radio * 0.70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#FBF4E6';
  ctx.textAlign = 'center';
  ctx.font = `700 ${Math.round(radio * 0.36)}px "Cinzel", Georgia, serif`;
  ctx.fillText(BRAND_CONFIG.nombreCorto, sx, sy - Math.round(radio * 0.03));
  ctx.font = `600 ${Math.round(radio * 0.19)}px "Oswald", "Inter", sans-serif`;
  ctx.fillText(subtexto, sx, sy + Math.round(radio * 0.27));
  ctx.restore();
}
