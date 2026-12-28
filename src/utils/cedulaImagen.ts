import { BRAND_CONFIG } from '../config/marca';
import { formatFecha } from './formatoRegional';
import { obtenerPerfilArquetipo } from '../engine/archetypeEngine';
import { type PaqueteInvitacionDinky } from './invitacionExport';
import {
  obtenerFraseSecundariaArquetipo,
  obtenerGuiaTatuajeArquetipo,
  obtenerRecomendacionesArquetipo,
} from './narrativaRitual';
import {
  cargarImagenArquetipo,
  cargarImagenCartaRitual,
  cargarImagenLogoDinky,
  cargarImagenReversoCarta,
  dibujarBocetosArquetipo,
  dibujarFondoPapiroCarta,
  dibujarImagenEnmarcada,
  dibujarLogoDinkyCanvas,
  dibujarMarcoTripleCarta,
  dibujarOrnamentoDivisor,
  dibujarSelloLacre,
  FORMATOS_CEDULA_IMAGEN,
  type FormatoCedulaImagen,
  obtenerPaletaArquetipo,
} from './papiroArquetipoCanvas';

export {
  FORMATOS_CEDULA_IMAGEN,
  LISTA_FORMATOS_CEDULA,
  type FormatoCedulaImagen,
} from './papiroArquetipoCanvas';

export interface DatosImagenCedula {
  paquete: PaqueteInvitacionDinky;
  nombreArtista: string;
  nombreEstudio?: string;
  instagram?: string;
  whatsapp?: string;
  telefono?: string;
  correo?: string;
  ubicacion?: string;
  portafolioUrl?: string;
  horarios?: string;
  codigoCita?: string;
  fechaEmision?: string;
  formato?: FormatoCedulaImagen;
  condicionesPersonalizadas?: string;
  modalidadesServicio?: string[];
  optimizadoWhatsApp?: boolean;
}

const MARGEN = 48;
const ESCALA_HI_DPI = 2;

const FONT_DISPLAY = '"Cinzel", Georgia, serif';
const FONT_LABEL = '"Oswald", "Inter", system-ui, sans-serif';
const FONT_BODY = '"Inter", system-ui, -apple-system, sans-serif';
const FONT_QUOTE = 'Georgia, "Times New Roman", serif';
const FONT_MONO = '"IBM Plex Mono", ui-monospace, monospace';

const TINTA = '#15110E';
const TINTA_SEC = '#332920';
const TINTA_MUTED = '#4C3E30';
const CREMA_PANEL = 'rgba(252, 247, 236, 0.78)';
const CREMA_PANEL_WA = 'rgba(252, 247, 236, 0.85)';

const FONDO_SI = 'rgba(220, 236, 222, 0.78)';
const FONDO_SI_WA = 'rgba(221, 237, 223, 0.86)';
const BORDE_SI = 'rgba(72, 112, 80, 0.50)';
const TITULO_SI = '#244D2E';
const ACENTO_SI = '#3A7448';
const REMACHE_SI = 'rgba(72, 112, 80, 0.62)';

const FONDO_NO = 'rgba(226, 225, 222, 0.80)';
const FONDO_NO_WA = 'rgba(228, 227, 224, 0.87)';
const BORDE_NO = 'rgba(98, 96, 92, 0.48)';
const TITULO_NO = '#42403C';
const ACENTO_NO = '#6E6B66';
const REMACHE_NO = 'rgba(98, 96, 92, 0.56)';

async function asegurarFuentesCargadas(): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continuar con fallbacks si el navegador bloquea la promesa.
    }
  }
}

function crearCanvasHiDpi(ancho: number, alto: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = ancho * ESCALA_HI_DPI;
  canvas.height = alto * ESCALA_HI_DPI;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas no disponible.');
  ctx.scale(ESCALA_HI_DPI, ESCALA_HI_DPI);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return { canvas, ctx };
}

function envolverTexto(
  ctx: CanvasRenderingContext2D,
  texto: string,
  maxWidth: number,
  maxLineas: number,
): string[] {
  const limpio = (texto || '').trim().replace(/\s+/g, ' ');
  if (!limpio) return [];
  const palabras = limpio.split(' ');
  const lineas: string[] = [];
  let actual = '';
  let idx = 0;
  while (idx < palabras.length) {
    const palabra = palabras[idx];
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (ctx.measureText(prueba).width <= maxWidth) {
      actual = prueba;
      idx += 1;
    } else {
      if (actual) {
        lineas.push(actual);
        actual = '';
        if (lineas.length === maxLineas - 1) {
          // Construir última línea truncando con elipsis si no cabe todo
          let ultima = palabra;
          idx += 1;
          while (idx < palabras.length) {
            const pNext = `${ultima} ${palabras[idx]}`;
            if (ctx.measureText(pNext).width <= maxWidth) {
              ultima = pNext;
              idx += 1;
            } else {
              break;
            }
          }
          if (idx < palabras.length) {
            while (ultima.length > 0 && ctx.measureText(`${ultima}…`).width > maxWidth) {
              ultima = ultima.slice(0, -1);
            }
            ultima = `${ultima.trimEnd()}…`;
          }
          lineas.push(ultima);
          return lineas;
        }
      } else {
        // Palabra sola más ancha que el contenedor
        let rec = palabra;
        while (rec.length > 1 && ctx.measureText(`${rec}…`).width > maxWidth) {
          rec = rec.slice(0, -1);
        }
        lineas.push(`${rec}…`);
        idx += 1;
        if (lineas.length >= maxLineas) return lineas;
      }
    }
  }
  if (actual && lineas.length < maxLineas) {
    lineas.push(actual);
  }
  return lineas;
}

function formatearInstagram(ig?: string): string {
  const raw = (ig || '').trim();
  if (!raw) return '';
  if (raw.startsWith('http') || raw.startsWith('@')) return raw;
  return `@${raw}`;
}

function dibujarBasePergamino(
  ctx: CanvasRenderingContext2D,
  ancho: number,
  alto: number,
  tituloHoja: string,
  subtituloHoja: string,
  datos: DatosImagenCedula,
  reversoImg: HTMLImageElement | null,
  esCuadrado: boolean,
  esHistoria: boolean,
  logoImg: HTMLImageElement | null = null,
) {
  const arquetipo = datos.paquete.diagnostico?.arquetipo;
  const paleta = obtenerPaletaArquetipo(arquetipo);

  // Fondo papiro iluminado con mayor riqueza del reverso real de las cartas
  dibujarFondoPapiroCarta(
    ctx,
    0,
    0,
    ancho,
    alto,
    reversoImg,
    datos.optimizadoWhatsApp ? 0.35 : 0.44,
    Boolean(datos.optimizadoWhatsApp),
  );

  // Marco triple de grimorio / lámina de colección
  dibujarMarcoTripleCarta(ctx, MARGEN, ancho, alto, paleta);

  // Grabados ornamentales densos acordes al arquetipo
  dibujarBocetosArquetipo(
    ctx,
    MARGEN + 18,
    MARGEN + 18,
    ancho - (MARGEN + 18) * 2,
    alto - (MARGEN + 18) * 2,
    arquetipo,
  );

  // Encabezado
  const yBase = esCuadrado ? 88 : esHistoria ? 122 : 104;

  // Emblema oficial de DINKY en la esquina superior izquierda del encabezado
  if (logoImg) {
    const logoSize = esCuadrado ? 66 : 82;
    dibujarLogoDinkyCanvas(
      ctx,
      logoImg,
      MARGEN + 38,
      yBase - (esCuadrado ? 14 : 18),
      logoSize,
      { colorOro: paleta.oro },
    );
  }

  const estudio = (datos.nombreEstudio || BRAND_CONFIG.nombreEstudio).toUpperCase();
  ctx.fillStyle = paleta.primario;
  ctx.font = `600 ${esCuadrado ? 19 : 22}px ${FONT_LABEL}`;
  ctx.textAlign = 'center';
  ctx.fillText(estudio, ancho / 2, yBase);

  ctx.fillStyle = TINTA;
  ctx.font = `700 ${esCuadrado ? 40 : 48}px ${FONT_DISPLAY}`;
  ctx.fillText(tituloHoja, ancho / 2, yBase + (esCuadrado ? 44 : 52));

  ctx.fillStyle = TINTA_SEC;
  ctx.font = `italic ${esCuadrado ? 19 : 22}px ${FONT_QUOTE}`;
  ctx.fillText(subtituloHoja, ancho / 2, yBase + (esCuadrado ? 69 : 82));

  const sepY = yBase + (esCuadrado ? 84 : 104);
  dibujarOrnamentoDivisor(
    ctx,
    ancho / 2,
    sepY,
    ancho - MARGEN * 2 - 140,
    '#3B2B1B',
    paleta.primario,
  );

  return { sepY, paleta };
}

function dibujarSelloYPie(
  ctx: CanvasRenderingContext2D,
  ancho: number,
  alto: number,
  datos: DatosImagenCedula,
  selloEtiqueta: 'ARQUETIPO' | 'ARCHIVO' | 'AUTOR',
  esCuadrado: boolean,
  notaSeguimiento?: string,
) {
  const paleta = obtenerPaletaArquetipo(datos.paquete.diagnostico?.arquetipo);
  const altoPie = esCuadrado ? 188 : 242;
  const baseLineY = alto - altoPie;

  // Velo translúcido cálido en el pie para conservar el reverso sin sacrificar contraste
  ctx.save();
  ctx.fillStyle = datos.optimizadoWhatsApp
    ? 'rgba(252, 247, 236, 0.80)'
    : 'rgba(252, 247, 236, 0.70)';
  ctx.fillRect(MARGEN + 22, baseLineY, ancho - (MARGEN + 22) * 2, altoPie - MARGEN - 18);
  ctx.restore();

  dibujarOrnamentoDivisor(
    ctx,
    ancho / 2,
    baseLineY,
    ancho - MARGEN * 2 - 96,
    'rgba(59, 43, 27, 0.55)',
    paleta.oro,
  );

  // Sello lacre realista a la derecha
  const sx = ancho - 142;
  const sy = alto - (esCuadrado ? 120 : 148);
  const radioSello = esCuadrado ? 42 : 52;
  dibujarSelloLacre(ctx, sx, sy, radioSello, selloEtiqueta);

  const xIzq = MARGEN + 40;
  const maxAnchoPie = ancho - MARGEN * 2 - 208;
  let py = baseLineY + (esCuadrado ? 24 : 32);

  if (notaSeguimiento && !esCuadrado) {
    ctx.textAlign = 'left';
    ctx.fillStyle = paleta.primario;
    ctx.font = `italic 19px ${FONT_QUOTE}`;
    const lsNota = envolverTexto(ctx, notaSeguimiento, maxAnchoPie, 2);
    for (const ln of lsNota) {
      ctx.fillText(ln, xIzq, py);
      py += 24;
    }
    py += 6;
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = TINTA_MUTED;
  ctx.font = `600 ${esCuadrado ? 14 : 16}px ${FONT_LABEL}`;
  ctx.fillText('CONTACTO DEL ARTISTA Y ESTUDIO', xIzq, py);
  py += esCuadrado ? 23 : 29;

  ctx.fillStyle = TINTA;
  ctx.font = `700 ${esCuadrado ? 19 : 23}px ${FONT_BODY}`;
  const igFmt = formatearInstagram(datos.instagram);
  const lineaArtista = `${datos.nombreArtista}${igFmt ? `  ·  IG: ${igFmt}` : ''}`;
  ctx.fillText(
    envolverTexto(ctx, lineaArtista, maxAnchoPie, 1)[0] || datos.nombreArtista,
    xIzq,
    py,
  );
  py += esCuadrado ? 22 : 28;

  const lineaTelCorreo = [
    datos.whatsapp ? `WhatsApp: ${datos.whatsapp}` : '',
    datos.telefono && datos.telefono !== datos.whatsapp ? `Tel: ${datos.telefono}` : '',
    datos.correo ? datos.correo : '',
  ]
    .filter(Boolean)
    .join(' · ');

  ctx.fillStyle = TINTA_SEC;
  ctx.font = `600 ${esCuadrado ? 16 : 19}px ${FONT_BODY}`;
  if (lineaTelCorreo) {
    const ltc = envolverTexto(ctx, lineaTelCorreo, maxAnchoPie, 1)[0];
    if (ltc) {
      ctx.fillText(ltc, xIzq, py);
      py += esCuadrado ? 20 : 26;
    }
  }

  const lineaUbiPort = [
    datos.ubicacion ? datos.ubicacion : '',
    datos.horarios ? `Horario: ${datos.horarios}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  if (lineaUbiPort) {
    const lup = envolverTexto(ctx, lineaUbiPort, maxAnchoPie, 1)[0];
    if (lup) {
      ctx.fillText(lup, xIzq, py);
      py += esCuadrado ? 20 : 26;
    }
  }

  if (datos.portafolioUrl && !esCuadrado) {
    ctx.fillStyle = paleta.primario;
    ctx.font = `500 16px ${FONT_MONO}`;
    const lp = envolverTexto(ctx, `Portafolio: ${datos.portafolioUrl}`, maxAnchoPie, 1)[0];
    if (lp) {
      ctx.fillText(lp, xIzq, py);
    }
  }

  const fechaTxt =
    datos.fechaEmision ||
    formatFecha(new Date(), undefined, {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  ctx.fillStyle = TINTA_MUTED;
  ctx.font = `600 ${esCuadrado ? 13 : 15}px ${FONT_MONO}`;
  const idTxt = datos.paquete.idEnvio ? `${datos.paquete.idEnvio}  ·  ` : '';
  ctx.fillText(`${idTxt}${fechaTxt}`, xIzq, alto - (esCuadrado ? 71 : 74));
}

function dibujarCaja(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fondo = CREMA_PANEL,
  borde = 'rgba(42, 31, 22, 0.34)',
  colorRemache = 'rgba(166, 120, 63, 0.65)',
) {
  ctx.save();
  ctx.fillStyle = fondo;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = borde;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x, y, w, h);
  // Pequeños remaches sutiles en esquinas internas
  ctx.fillStyle = colorRemache;
  const d = 6;
  for (const [cx, cy] of [
    [x + d, y + d],
    [x + w - d, y + d],
    [x + d, y + h - d],
    [x + w - d, y + h - d],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function canvasABlob(
  canvas: HTMLCanvasElement,
  mime: 'image/png' | 'image/jpeg' = 'image/png',
  calidad = 0.95,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('No se pudo generar la imagen.'));
      },
      mime,
      calidad,
    );
  });
}

function downsamplearCanvas(
  origen: HTMLCanvasElement,
  anchoDestino: number,
  altoDestino: number,
): HTMLCanvasElement {
  const destino = document.createElement('canvas');
  destino.width = anchoDestino;
  destino.height = altoDestino;
  const ctx = destino.getContext('2d');
  if (!ctx) return origen;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#FBF5E6';
  ctx.fillRect(0, 0, anchoDestino, altoDestino);
  ctx.drawImage(origen, 0, 0, anchoDestino, altoDestino);
  return destino;
}

export async function generarImagenHoja1Arquetipo(
  datos: DatosImagenCedula,
): Promise<Blob> {
  const formatoKey = datos.formato || 'historia';
  const dim = FORMATOS_CEDULA_IMAGEN[formatoKey];
  const ancho = dim.ancho;
  const alto = dim.alto;
  const esCuadrado = formatoKey === 'cuadricula';
  const esHistoria = formatoKey === 'historia';

  const p = datos.paquete;
  const diag = p.diagnostico;
  const arquetipo = diag?.arquetipo || 'Por definir';
  const perfilArq = obtenerPerfilArquetipo(arquetipo);
  const guia = obtenerGuiaTatuajeArquetipo(arquetipo);
  const rec = obtenerRecomendacionesArquetipo({
    arquetipo,
    estilo: diag?.estilo,
    tamano: diag?.tamano,
    zona: p.cita.zona,
    etapaEmocional: perfilArq?.Etapa_proceso,
  });
  const fraseSecundaria = obtenerFraseSecundariaArquetipo(arquetipo);

  // Esperar tipografías web y cargar ilustraciones + logo oficial en paralelo
  const [, reversoImg, logoImg, arquetipoImg, imgI, imgII, imgIII, imgIV] = await Promise.all([
    asegurarFuentesCargadas(),
    cargarImagenReversoCarta(),
    cargarImagenLogoDinky(),
    cargarImagenArquetipo(arquetipo),
    cargarImagenCartaRitual(p.ritual.bloqueI),
    cargarImagenCartaRitual(p.ritual.bloqueII),
    cargarImagenCartaRitual(p.ritual.bloqueIII),
    cargarImagenCartaRitual(p.ritual.bloqueIV),
  ]);

  const { canvas, ctx } = crearCanvasHiDpi(ancho, alto);

  const esWA = Boolean(datos.optimizadoWhatsApp);
  const cremaPanel = esWA ? CREMA_PANEL_WA : CREMA_PANEL;

  const { sepY, paleta } = dibujarBasePergamino(
    ctx,
    ancho,
    alto,
    'CÉDULA DE ARQUETIPO',
    'Lámina oficial del ritual de cartas',
    datos,
    reversoImg,
    esCuadrado,
    esHistoria,
    logoImg,
  );

  const xPad = MARGEN + 42;
  const wUtil = ancho - xPad * 2;
  const cartasData: Array<{
    etiqueta: string;
    valor: string;
    img: HTMLImageElement | null;
    rot: number;
  }> = [
    { etiqueta: 'I · Pulso', valor: p.ritual.bloqueI || '—', img: imgI, rot: -0.04 },
    { etiqueta: 'II · Núcleo', valor: p.ritual.bloqueII || '—', img: imgII, rot: -0.015 },
    { etiqueta: 'III · Forma', valor: p.ritual.bloqueIII || '—', img: imgIII, rot: 0.015 },
    { etiqueta: 'IV · Sombra', valor: p.ritual.bloqueIV || '—', img: imgIV, rot: 0.04 },
  ];

  // Helper para columnas laterales simétricas con estrellas idénticas y contraste cromático suave
  const dibujarColumnaCualidades = (opts: {
    titulo: string;
    items: readonly string[];
    x: number;
    yTop: number;
    w: number;
    h: number;
    fondo: string;
    borde: string;
    colorRemache: string;
    colorTitulo: string;
    colorMarca: string;
    compacto: boolean;
  }) => {
    const {
      titulo,
      items,
      x,
      yTop,
      w,
      h,
      fondo,
      borde,
      colorRemache,
      colorTitulo,
      colorMarca,
      compacto,
    } = opts;
    ctx.save();

    const fsTitulo = compacto ? 16 : esHistoria ? 20 : 18;
    const fsItem = compacto ? 18 : esHistoria ? 22 : 20;
    const lineH = compacto ? 23 : esHistoria ? 28 : 25;
    const gapItem = compacto ? 9 : esHistoria ? 14 : 11;

    dibujarCaja(ctx, x, yTop, w, h, fondo, borde, colorRemache);

    const padX = compacto ? 15 : 20;
    const innerW = w - padX * 2;
    const anchorX = x + padX;
    const bullet = '✦';
    const bulletW = compacto ? 18 : 22;
    const textX = anchorX + bulletW;
    const textMaxW = Math.max(60, innerW - bulletW);

    ctx.textAlign = 'left';
    ctx.fillStyle = colorTitulo;
    ctx.font = `700 ${fsTitulo}px ${FONT_LABEL}`;
    ctx.fillText(titulo, anchorX, yTop + (compacto ? 28 : 36));

    const ruleY = yTop + (compacto ? 39 : 49);
    ctx.strokeStyle = colorMarca;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(anchorX, ruleY);
    ctx.lineTo(anchorX + Math.min(130, innerW), ruleY);
    ctx.stroke();

    let cy = ruleY + (compacto ? 27 : 34);
    const maxY = yTop + h - (compacto ? 12 : 16);
    const lista = items.slice(0, compacto ? 4 : 5);

    for (const item of lista) {
      ctx.font = `600 ${fsItem}px ${FONT_BODY}`;
      const lineas = envolverTexto(ctx, item, textMaxW, 2);
      if (cy + (lineas.length - 1) * lineH > maxY) break;
      ctx.fillStyle = colorMarca;
      ctx.font = `700 ${compacto ? 15 : 18}px ${FONT_BODY}`;
      ctx.fillText(bullet, anchorX, cy);
      ctx.fillStyle = TINTA;
      ctx.font = `600 ${fsItem}px ${FONT_BODY}`;
      for (const ln of lineas) {
        ctx.fillText(ln, textX, cy);
        cy += lineH;
      }
      cy += gapItem;
    }
    ctx.restore();
  };

  // 1) Cabecera centrada de identidad (SIN presupuesto ni precios)
  let y = sepY + (esCuadrado ? 22 : esHistoria ? 30 : 24);
  ctx.textAlign = 'center';

  if (p.cliente.nombre) {
    ctx.fillStyle = TINTA_MUTED;
    ctx.font = `600 ${esCuadrado ? 15 : 18}px ${FONT_LABEL}`;
    ctx.fillText(
      `OTORGADA A  ·  ${p.cliente.nombre.toUpperCase()}`.slice(0, 48),
      ancho / 2,
      y,
    );
    y += esCuadrado ? 21 : esHistoria ? 28 : 24;
  }

  ctx.fillStyle = paleta.primario;
  ctx.font = `600 ${esCuadrado ? 16 : 19}px ${FONT_LABEL}`;
  ctx.fillText('ARQUETIPO REVELADO', ancho / 2, y);
  y += esCuadrado ? 47 : esHistoria ? 58 : 50;

  ctx.fillStyle = TINTA;
  ctx.font = `700 ${esCuadrado ? 52 : esHistoria ? 66 : 56}px ${FONT_DISPLAY}`;
  ctx.fillText(
    envolverTexto(ctx, arquetipo, wUtil - 24, 1)[0] || arquetipo,
    ancho / 2,
    y,
  );
  y += esCuadrado ? 24 : esHistoria ? 32 : 27;

  const subIdentidad = [
    diag?.estilo || 'Lectura de autor',
    perfilArq?.Etapa_proceso ? `Etapa: ${perfilArq.Etapa_proceso}` : '',
  ]
    .filter(Boolean)
    .join('  ·  ');
  ctx.fillStyle = paleta.primario;
  ctx.font = `italic ${esCuadrado ? 19 : esHistoria ? 24 : 21}px ${FONT_QUOTE}`;
  ctx.fillText(
    envolverTexto(ctx, subIdentidad, wUtil - 20, 1)[0] || subIdentidad,
    ancho / 2,
    y,
  );
  y += esCuadrado ? 14 : esHistoria ? 22 : 16;

  // 2) Composición central de 3 columnas:
  //    [Tu esencia · verde salvia]  —  [Ilustración centrada]  —  [Lejos de tu trazo · gris piedra]
  const artW = esCuadrado ? 170 : esHistoria ? 248 : 212;
  const artH = Math.round(artW * 1.33);
  const gapCol = esCuadrado ? 16 : 18;
  const sideW = Math.floor((wUtil - artW - gapCol * 2) / 2);
  const sideH = esCuadrado ? 246 : esHistoria ? 364 : 308;
  const artX = Math.round(ancho / 2 - artW / 2);
  const sideY = y;
  const artY = sideY + Math.round((sideH - artH) / 2);

  ctx.save();
  ctx.strokeStyle = 'rgba(166, 120, 63, 0.55)';
  ctx.lineWidth = 1.5;
  const midY = artY + artH / 2;
  ctx.beginPath();
  ctx.moveTo(xPad + sideW, midY);
  ctx.lineTo(artX, midY);
  ctx.moveTo(artX + artW, midY);
  ctx.lineTo(artX + artW + gapCol, midY);
  ctx.stroke();
  ctx.restore();

  dibujarColumnaCualidades({
    titulo: 'TU ESENCIA',
    items: guia.cualidadesSi,
    x: xPad,
    yTop: sideY,
    w: sideW,
    h: sideH,
    fondo: esWA ? FONDO_SI_WA : FONDO_SI,
    borde: BORDE_SI,
    colorRemache: REMACHE_SI,
    colorTitulo: TITULO_SI,
    colorMarca: ACENTO_SI,
    compacto: esCuadrado,
  });

  dibujarColumnaCualidades({
    titulo: 'LEJOS DE TU TRAZO',
    items: guia.cualidadesNo,
    x: artX + artW + gapCol,
    yTop: sideY,
    w: sideW,
    h: sideH,
    fondo: esWA ? FONDO_NO_WA : FONDO_NO,
    borde: BORDE_NO,
    colorRemache: REMACHE_NO,
    colorTitulo: TITULO_NO,
    colorMarca: ACENTO_NO,
    compacto: esCuadrado,
  });

  if (arquetipoImg) {
    dibujarImagenEnmarcada(ctx, arquetipoImg, artX, artY, artW, artH, {
      radio: 10,
      colorMarco: TINTA,
      colorOro: paleta.oro,
    });
  } else {
    dibujarCaja(ctx, artX, artY, artW, artH, cremaPanel, paleta.oro);
    ctx.fillStyle = paleta.primario;
    ctx.font = `700 ${esCuadrado ? 52 : 76}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText(paleta.emblema, artX + artW / 2, artY + artH / 2 + 20);
  }

  y = sideY + sideH + (esCuadrado ? 14 : esHistoria ? 24 : 18);

  // 3) Bloque principal de sentido: «La brújula de tu camino»
  const altoNorte = esCuadrado ? 122 : esHistoria ? 264 : 188;
  dibujarCaja(ctx, xPad, y, wUtil, altoNorte, cremaPanel, paleta.oro);

  ctx.textAlign = 'center';
  ctx.fillStyle = paleta.primario;
  ctx.font = `700 ${esCuadrado ? 16 : 20}px ${FONT_LABEL}`;
  ctx.fillText('LA BRÚJULA DE TU CAMINO', ancho / 2, y + (esCuadrado ? 26 : 34));

  ctx.fillStyle = TINTA;
  ctx.font = `600 ${esCuadrado ? 18 : esHistoria ? 23 : 20}px ${FONT_BODY}`;
  const norteLineas = envolverTexto(
    ctx,
    guia.porQue,
    wUtil - (esCuadrado ? 32 : 48),
    esCuadrado ? 3 : esHistoria ? 4 : 3,
  );
  let ny = y + (esCuadrado ? 53 : esHistoria ? 70 : 62);
  for (const nl of norteLineas) {
    ctx.fillText(nl, ancho / 2, ny);
    ny += esCuadrado ? 24 : esHistoria ? 31 : 27;
  }

  if (!esCuadrado && perfilArq?.Respuesta_social && ny + 30 < y + altoNorte - 18) {
    ctx.fillStyle = TINTA_SEC;
    ctx.font = `italic ${esHistoria ? 20 : 18}px ${FONT_QUOTE}`;
    const rsLineas = envolverTexto(
      ctx,
      perfilArq.Respuesta_social,
      wUtil - 52,
      esHistoria ? 2 : 1,
    );
    ny += 8;
    for (const rl of rsLineas) {
      if (ny > y + altoNorte - 38) break;
      ctx.fillText(rl, ancho / 2, ny);
      ny += esHistoria ? 26 : 22;
    }
  }

  if (!esCuadrado && rec?.tradicion) {
    ctx.fillStyle = TINTA_MUTED;
    ctx.font = `600 ${esHistoria ? 17 : 15}px ${FONT_BODY}`;
    const tradTxt = envolverTexto(ctx, rec.tradicion, wUtil - 48, 1)[0];
    if (tradTxt) {
      ctx.fillText(tradTxt, ancho / 2, y + altoNorte - 17);
    }
  }

  y += altoNorte + (esCuadrado ? 14 : esHistoria ? 24 : 18);

  // 4) Frase de autor (formatos verticales)
  if (!esCuadrado && diag?.fraseAutor) {
    const altoFrase = esHistoria ? 186 : 142;
    dibujarCaja(ctx, xPad, y, wUtil, altoFrase, cremaPanel, 'rgba(66, 46, 26, 0.34)');
    ctx.textAlign = 'center';
    ctx.fillStyle = paleta.primario;
    ctx.font = `700 18px ${FONT_LABEL}`;
    ctx.fillText('FRASE DE AUTOR', ancho / 2, y + 31);

    ctx.fillStyle = TINTA;
    ctx.font = `italic ${esHistoria ? 27 : 23}px ${FONT_QUOTE}`;
    const lsF = envolverTexto(ctx, `“${diag.fraseAutor}”`, wUtil - 48, esHistoria ? 3 : 2);
    let fy = y + (esHistoria ? 72 : 63);
    for (const lf of lsF) {
      ctx.fillText(lf, ancho / 2, fy);
      fy += esHistoria ? 34 : 29;
    }

    if (fraseSecundaria && y + altoFrase - 18 > fy + 8) {
      ctx.fillStyle = TINTA_MUTED;
      ctx.font = `italic ${esHistoria ? 18 : 16}px ${FONT_QUOTE}`;
      const lsSec = envolverTexto(ctx, fraseSecundaria, wUtil - 52, 1)[0];
      if (lsSec) {
        ctx.fillText(lsSec, ancho / 2, y + altoFrase - 17);
      }
    }
    y += altoFrase + (esHistoria ? 28 : 20);
  }

  // 5) Galería real de las 4 cartas reveladas en abanico suave
  ctx.textAlign = 'center';
  ctx.fillStyle = paleta.primario;
  ctx.font = `700 ${esCuadrado ? 16 : 19}px ${FONT_LABEL}`;
  ctx.fillText('LAS CUATRO CARTAS DE TU LECTURA', ancho / 2, y);
  y += esCuadrado ? 16 : esHistoria ? 22 : 18;

  const cardW = esCuadrado ? 84 : esHistoria ? 148 : 118;
  const cardH = Math.round(cardW * 1.54);
  const gapC = esCuadrado ? 48 : esHistoria ? 46 : 58;
  const totalW = cardW * 4 + gapC * 3;
  const startX = ancho / 2 - totalW / 2;

  cartasData.forEach((c, idx) => {
    const cx = startX + idx * (cardW + gapC);
    const liftY = esCuadrado ? 0 : idx === 1 || idx === 2 ? -4 : 4;
    if (c.img) {
      dibujarImagenEnmarcada(ctx, c.img, cx, y + liftY, cardW, cardH, {
        radio: esCuadrado ? 5 : 7,
        colorMarco: TINTA,
        colorOro: paleta.oro,
        rotacionRad: esCuadrado ? c.rot * 0.45 : c.rot * 0.8,
      });
    } else {
      dibujarCaja(ctx, cx, y + liftY, cardW, cardH);
      ctx.fillStyle = paleta.primario;
      ctx.font = `700 ${esCuadrado ? 18 : 22}px ${FONT_DISPLAY}`;
      ctx.fillText(c.etiqueta.split(' ')[0], cx + cardW / 2, y + liftY + cardH / 2);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = paleta.primario;
    ctx.font = `700 ${esCuadrado ? 14 : 16}px ${FONT_LABEL}`;
    ctx.fillText(
      c.etiqueta.toUpperCase(),
      cx + cardW / 2,
      y + cardH + (esCuadrado ? 18 : 26),
    );
    ctx.fillStyle = TINTA;
    ctx.font = `600 ${esCuadrado ? 15 : 17}px ${FONT_BODY}`;
    ctx.fillText(
      envolverTexto(ctx, c.valor, cardW + 44, 1)[0] || '—',
      cx + cardW / 2,
      y + cardH + (esCuadrado ? 36 : 48),
    );
  });

  // 6) Palabra clave verbalizada si queda aire (principalmente en Story 9:16)
  const verb = [p.ritual.intento1, p.ritual.intento2].filter(Boolean).join(' / ');
  const yVerb = y + cardH + (esHistoria ? 84 : 68);
  if (verb && !esCuadrado && yVerb < alto - 254) {
    ctx.textAlign = 'center';
    ctx.fillStyle = TINTA_SEC;
    ctx.font = `italic 20px ${FONT_QUOTE}`;
    const lv = envolverTexto(ctx, `Tu palabra clave: “${verb}”`, wUtil - 40, 1)[0];
    if (lv) {
      ctx.fillText(lv, ancho / 2, yVerb);
    }
  }

  dibujarSelloYPie(
    ctx,
    ancho,
    alto,
    datos,
    'ARQUETIPO',
    esCuadrado,
    'Recuerda: puedes agendar cuando estés listo o escribirme para dar vida a tu diseño personalizado.',
  );
  if (esWA) {
    const canvasWa = downsamplearCanvas(canvas, ancho, alto);
    return canvasABlob(canvasWa, 'image/jpeg', 0.94);
  }
  return canvasABlob(canvas);
}

/** Genera la lámina de arquetipo optimizada específicamente para Estado de WhatsApp (1080×1920 JPEG nítido). */
export async function generarImagenEstadoWhatsApp(
  datos: DatosImagenCedula,
): Promise<Blob> {
  return generarImagenHoja1Arquetipo({
    ...datos,
    formato: 'historia',
    optimizadoWhatsApp: true,
  });
}

export async function generarImagenHoja2Registro(
  datos: DatosImagenCedula,
): Promise<Blob> {
  const formatoKey = datos.formato || 'historia';
  const dim = FORMATOS_CEDULA_IMAGEN[formatoKey];
  const ancho = dim.ancho;
  const alto = dim.alto;
  const esCuadrado = formatoKey === 'cuadricula';
  const esHistoria = formatoKey === 'historia';

  const p = datos.paquete;
  const arqVal = (p.diagnostico?.arquetipo || '').trim();
  const hayArquetipo = Boolean(arqVal && arqVal !== 'No definido');

  const [, reversoImg, logoImg, arquetipoImg] = await Promise.all([
    asegurarFuentesCargadas(),
    cargarImagenReversoCarta(),
    cargarImagenLogoDinky(),
    hayArquetipo ? cargarImagenArquetipo(arqVal) : Promise.resolve(null),
  ]);

  const { canvas, ctx } = crearCanvasHiDpi(ancho, alto);

  const { sepY, paleta } = dibujarBasePergamino(
    ctx,
    ancho,
    alto,
    'REGISTRO HISTÓRICO',
    'Verificación de cita, datos y condiciones',
    datos,
    reversoImg,
    esCuadrado,
    esHistoria,
    logoImg,
  );

  const xPad = MARGEN + 42;
  const wUtil = ancho - xPad * 2;
  let y = sepY + (esCuadrado ? 24 : esHistoria ? 48 : 34);

  // Bloque de verificación de cita (código de cita + SOL-...)
  const altoCod = esCuadrado ? 92 : 122;
  dibujarCaja(
    ctx,
    xPad,
    y,
    wUtil,
    altoCod,
    CREMA_PANEL,
    paleta.primario,
  );
  ctx.textAlign = 'left';
  ctx.fillStyle = paleta.primario;
  ctx.font = `700 ${esCuadrado ? 15 : 18}px ${FONT_LABEL}`;
  ctx.fillText('CÓDIGO DE REFERENCIA DE FICHA', xPad + 24, y + (esCuadrado ? 31 : 38));
  ctx.fillStyle = TINTA;
  ctx.font = `700 ${esCuadrado ? 29 : 36}px ${FONT_MONO}`;
  ctx.fillText(p.idEnvio || 'PENDIENTE', xPad + 24, y + (esCuadrado ? 69 : 86));

  if (datos.codigoCita) {
    ctx.textAlign = 'right';
    ctx.fillStyle = paleta.primario;
    ctx.font = `700 ${esCuadrado ? 15 : 18}px ${FONT_LABEL}`;
    ctx.fillText('VERIFICACIÓN DE CITA', xPad + wUtil - 24, y + (esCuadrado ? 31 : 38));
    ctx.fillStyle = TINTA;
    ctx.font = `700 ${esCuadrado ? 29 : 36}px ${FONT_MONO}`;
    ctx.fillText(datos.codigoCita, xPad + wUtil - 24, y + (esCuadrado ? 69 : 86));
  }
  ctx.textAlign = 'left';
  y += altoCod + (esCuadrado ? 22 : esHistoria ? 38 : 28);

  // Datos del titular
  ctx.fillStyle = paleta.primario;
  ctx.font = `700 ${esCuadrado ? 17 : 20}px ${FONT_LABEL}`;
  ctx.fillText('DATOS DEL CLIENTE', xPad, y);
  y += esCuadrado ? 12 : 16;

  const mayorTxt =
    p.cliente.mayorDeEdad === true
      ? 'Sí'
      : p.cliente.mayorDeEdad === false
        ? 'No (requiere tutor)'
        : '';
  const filasCliente: Array<[string, string]> = [
    ['Nombre', p.cliente.nombre || '—'],
    ['Correo', p.cliente.correo || '—'],
    ['WhatsApp', p.cliente.telefono || '—'],
    [
      'Edad',
      [p.cliente.edad ? `${p.cliente.edad} años` : '', mayorTxt]
        .filter(Boolean)
        .join(' · ') || '—',
    ],
  ];
  const rowH = esCuadrado ? 42 : esHistoria ? 62 : 52;
  dibujarCaja(ctx, xPad, y, wUtil, filasCliente.length * rowH + 14);
  filasCliente.forEach(([k, v], i) => {
    const ry = y + (esCuadrado ? 32 : 41) + i * rowH;
    ctx.fillStyle = TINTA_MUTED;
    ctx.font = `700 ${esCuadrado ? 15 : 17}px ${FONT_LABEL}`;
    ctx.fillText(k.toUpperCase(), xPad + 22, ry);
    ctx.fillStyle = TINTA;
    ctx.font = `600 ${esCuadrado ? 19 : 23}px ${FONT_BODY}`;
    ctx.fillText(
      envolverTexto(ctx, v, wUtil - (esCuadrado ? 185 : 246), 1)[0] || '—',
      xPad + (esCuadrado ? 162 : 224),
      ry,
    );
  });
  y += filasCliente.length * rowH + (esCuadrado ? 26 : esHistoria ? 44 : 34);

  // Detalles del tatuaje / cita (con miniatura del arquetipo a la derecha si existe)
  ctx.fillStyle = paleta.primario;
  ctx.font = `700 ${esCuadrado ? 17 : 20}px ${FONT_LABEL}`;
  ctx.fillText('DETALLES DE LA SOLICITUD', xPad, y);
  y += esCuadrado ? 12 : 16;

  const mostrarThumbArq = Boolean(arquetipoImg && !esCuadrado);
  const thumbW = 132;
  const thumbH = 176;
  const anchoBoxCita = mostrarThumbArq ? wUtil - thumbW - 24 : wUtil;

  const filasCita: Array<[string, string]> = [
    ['Fecha', p.cita.fechaTentativa || 'Por coordinar'],
    ['Zona', p.cita.zona || 'Por definir'],
    [
      'Tamaño / Rango',
      [p.cliente.tamanoIdeal || p.diagnostico?.tamano, p.cita.rangoPresupuesto]
        .filter(Boolean)
        .join(' · ') || 'Por definir',
    ],
    [
      hayArquetipo ? 'Arquetipo / Estilo' : 'Estilo',
      [
        hayArquetipo ? arqVal : '',
        p.diagnostico?.estilo || p.cita.estiloDeseado || p.cliente.estiloInteres,
      ]
        .filter(Boolean)
        .join(' · ') || 'Por definir',
    ],
  ];
  dibujarCaja(ctx, xPad, y, anchoBoxCita, filasCita.length * rowH + 14);
  filasCita.forEach(([k, v], i) => {
    const ry = y + (esCuadrado ? 32 : 41) + i * rowH;
    ctx.fillStyle = TINTA_MUTED;
    ctx.font = `700 ${esCuadrado ? 15 : 17}px ${FONT_LABEL}`;
    ctx.fillText(k.toUpperCase(), xPad + 22, ry);
    ctx.fillStyle = TINTA;
    ctx.font = `600 ${esCuadrado ? 19 : 22}px ${FONT_BODY}`;
    const xVal = xPad + (esCuadrado ? 198 : 228);
    ctx.fillText(
      envolverTexto(ctx, v, anchoBoxCita - (xVal - xPad) - 18, 1)[0] || '—',
      xVal,
      ry,
    );
  });

  if (mostrarThumbArq && arquetipoImg) {
    const tx = xPad + anchoBoxCita + 24;
    const ty = y + Math.max(0, (filasCita.length * rowH + 14 - thumbH) / 2);
    dibujarImagenEnmarcada(ctx, arquetipoImg, tx, ty, thumbW, thumbH, {
      radio: 6,
      colorMarco: TINTA,
      colorOro: paleta.oro,
    });
  }

  y += filasCita.length * rowH + (esCuadrado ? 24 : esHistoria ? 40 : 30);

  // Idea principal (solo en formatos verticales donde sobra aire)
  if (p.cita.idea && !esCuadrado) {
    ctx.fillStyle = TINTA_MUTED;
    ctx.font = `700 18px ${FONT_LABEL}`;
    ctx.fillText('IDEA DEL PROYECTO', xPad, y);
    y += 30;
    ctx.fillStyle = TINTA;
    ctx.font = `600 22px ${FONT_BODY}`;
    const lineasIdea = envolverTexto(ctx, p.cita.idea, wUtil, esHistoria ? 4 : 3);
    for (const li of lineasIdea) {
      ctx.fillText(li, xPad, y);
      y += 30;
    }
    y += esHistoria ? 26 : 16;
  }

  // Condiciones y política resumida (adaptadas al perfil de cada tatuador si las configuró)
  if (y + 110 < alto - (esCuadrado ? 192 : 248)) {
    const altoPol = esCuadrado ? 132 : 206;
    dibujarCaja(ctx, xPad, y, wUtil, altoPol, CREMA_PANEL, paleta.oro);
    ctx.fillStyle = paleta.primario;
    ctx.font = `700 ${esCuadrado ? 16 : 19}px ${FONT_LABEL}`;
    ctx.fillText(
      'CONDICIONES Y MODALIDAD DE SERVICIO',
      xPad + 22,
      y + (esCuadrado ? 28 : 34),
    );
    ctx.fillStyle = TINTA;
    ctx.font = `600 ${esCuadrado ? 16 : 19}px ${FONT_BODY}`;
    const condCustom = (datos.condicionesPersonalizadas || '').trim();
    const modsTxt =
      datos.modalidadesServicio && datos.modalidadesServicio.length > 0
        ? `• Modalidades: ${datos.modalidadesServicio.slice(0, 4).join(' · ')}.`
        : '';
    const politicas = condCustom
      ? [
          ...(modsTxt ? [modsTxt] : []),
          `• ${condCustom}`,
          ...(!esCuadrado
            ? ['• Bioseguridad, cédula y firma se completan presencialmente el día de la cita.']
            : []),
        ]
      : esCuadrado
        ? [
            ...(modsTxt ? [modsTxt] : []),
            '• Fecha confirmada con seña/abono. Cambios con 48h de anticipación.',
            '• Bioseguridad, cédula y firma se completan el día de la cita.',
          ]
        : [
            ...(modsTxt ? [modsTxt] : []),
            '• La fecha tentativa queda confirmada una vez acordada la seña/abono con el artista.',
            '• Reagendados o cancelaciones requieren al menos 48 horas de anticipación.',
            '• El día de la cita se completan bioseguridad, cédula, consentimiento y firma digital.',
            '• Tus datos se resguardan de forma privada únicamente para gestionar tu proyecto.',
          ];
    let py = y + (esCuadrado ? 56 : 66);
    for (const pol of politicas) {
      const ls = envolverTexto(ctx, pol, wUtil - 44, condCustom ? 3 : 2);
      for (const l of ls) {
        if (py > y + altoPol - 14) break;
        ctx.fillText(l, xPad + 22, py);
        py += esCuadrado ? 22 : 27;
      }
    }
  }

  dibujarSelloYPie(
    ctx,
    ancho,
    alto,
    datos,
    'ARCHIVO',
    esCuadrado,
    'Si tienes alguna duda o quieres seguir con tu procedimiento, no dudes en escribirme.',
  );
  return canvasABlob(canvas);
}

export async function descargarOCompartirImagen(
  blob: Blob,
  nombreArchivo: string,
  tituloCompartir = `Cédula ${BRAND_CONFIG.nombreCorto}`,
  textoCompartir?: string,
): Promise<'compartido' | 'descargado'> {
  const mime = blob.type || (nombreArchivo.toLowerCase().endsWith('.jpg') ? 'image/jpeg' : 'image/png');
  const file = new File([blob], nombreArchivo, { type: mime });
  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };
  if (
    typeof nav.share === 'function' &&
    typeof nav.canShare === 'function' &&
    nav.canShare({ files: [file] })
  ) {
    try {
      await nav.share({
        files: [file],
        title: tituloCompartir,
        ...(textoCompartir ? { text: textoCompartir } : {}),
      });
      return 'compartido';
    } catch {
      // Si cancela o falla el share sheet, descargamos el archivo directamente
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'descargado';
}

function limpiarTelefonoWa(tel?: string): string {
  return (tel ?? '').replace(/\D+/g, '');
}

function construirBloqueContactoTexto(params: {
  nombreArtista: string;
  whatsappArtista?: string;
  instagramArtista?: string;
  correoArtista?: string;
  ubicacionArtista?: string;
  portafolioUrl?: string;
  horariosArtista?: string;
}): string[] {
  const igFmt = formatearInstagram(params.instagramArtista);
  return [
    `📇 Contacto de ${params.nombreArtista}:`,
    params.whatsappArtista ? `• WhatsApp: ${params.whatsappArtista}` : '',
    igFmt ? `• Instagram: ${igFmt}` : '',
    params.correoArtista ? `• Correo: ${params.correoArtista}` : '',
    params.ubicacionArtista ? `• Ubicación: ${params.ubicacionArtista}` : '',
    params.horariosArtista ? `• Horario: ${params.horariosArtista}` : '',
    params.portafolioUrl ? `• Portafolio: ${params.portafolioUrl}` : '',
  ].filter(Boolean);
}

function construirBloqueCondicionesTexto(params: {
  modalidadesServicio?: string[];
  condicionesPersonalizadas?: string;
}): string[] {
  const mods = params.modalidadesServicio?.filter(Boolean) ?? [];
  const cond = (params.condicionesPersonalizadas || '').trim();
  const lineas: string[] = [];
  if (mods.length > 0) {
    lineas.push(`• Modalidades: ${mods.slice(0, 5).join(' · ')}.`);
  }
  if (cond) {
    lineas.push(`• Condiciones: ${cond}`);
  } else {
    lineas.push(
      '• Condiciones: La fecha se confirma con seña/abono. Cambios o reagendados con al menos 48h de anticipación.',
    );
  }
  return lineas;
}

/** Auto-mensaje al propio WhatsApp del cliente con su código, seguridad de cita, condiciones y contacto del tatuador. */
export function construirWhatsAppAutoMensajeCliente(params: {
  telefonoCliente?: string;
  nombreCliente: string;
  codigoCita?: string;
  idEnvio?: string;
  sesionId?: string;
  fechaTentativa?: string;
  zona?: string;
  arquetipo?: string;
  nombreArtista: string;
  whatsappArtista?: string;
  instagramArtista?: string;
  correoArtista?: string;
  ubicacionArtista?: string;
  portafolioUrl?: string;
  horariosArtista?: string;
  modalidadesServicio?: string[];
  condicionesPersonalizadas?: string;
  urlConsultaCita?: string;
}): string {
  const tel = limpiarTelefonoWa(params.telefonoCliente);
  const lineas = [
    `📌 Mi resguardo de cita · ${params.nombreArtista}`,
    `Titular: ${params.nombreCliente || 'Cliente'}`,
    params.codigoCita ? `🔐 Código de verificación de cita: ${params.codigoCita}` : '',
    params.idEnvio ? `🗂 Referencia de ficha: ${params.idEnvio}` : '',
    params.sesionId ? `ID de sesión: ${params.sesionId}` : '',
    params.arquetipo && params.arquetipo !== 'No definido'
      ? `Arquetipo: ${params.arquetipo}`
      : '',
    params.fechaTentativa ? `Fecha tentativa: ${params.fechaTentativa}` : '',
    params.zona ? `Zona: ${params.zona}` : '',
    '',
    '🛡 Información de seguridad y chequeo:',
    '• Guarda este código de forma privada: te servirá para consultar el estado de tu cita.',
    '• El día de la sesión se completan bioseguridad, verificación de documento y firma digital.',
    params.urlConsultaCita ? `• Consulta tu cita aquí: ${params.urlConsultaCita}` : '',
    '',
    '📜 Condiciones de pago y reserva:',
    ...construirBloqueCondicionesTexto({
      modalidadesServicio: params.modalidadesServicio,
      condicionesPersonalizadas: params.condicionesPersonalizadas,
    }),
    '',
    `Si tienes alguna duda o quieres seguir con parte del procedimiento, con gusto no dudes en escribirme o consultar tu información a través de estos medios:`,
    ...construirBloqueContactoTexto(params),
  ].filter((l, i, arr) => l !== '' || (i > 0 && arr[i - 1] !== ''));
  const text = encodeURIComponent(lineas.join('\n'));
  return tel ? `https://wa.me/${tel}?text=${text}` : `https://wa.me/?text=${text}`;
}

/** Auto-mensaje al WhatsApp del cliente cuando completó el arquetipo SIN agendar aún, para seguimiento y contacto. */
export function construirWhatsAppCedulaSoloArquetipo(params: {
  telefonoCliente?: string;
  nombreCliente: string;
  paquete: PaqueteInvitacionDinky;
  nombreArtista: string;
  whatsappArtista?: string;
  instagramArtista?: string;
  correoArtista?: string;
  ubicacionArtista?: string;
  portafolioUrl?: string;
  horariosArtista?: string;
  modalidadesServicio?: string[];
  condicionesPersonalizadas?: string;
  urlAgenda?: string;
}): string {
  const tel = limpiarTelefonoWa(params.telefonoCliente);
  const p = params.paquete;
  const arq = p.diagnostico?.arquetipo || 'Por definir';
  const estilo = p.diagnostico?.estilo || '';
  const frase = p.diagnostico?.fraseAutor || '';
  const lineas = [
    `✦ Mi Cédula de Arquetipo · ${params.nombreArtista}`,
    `Titular: ${params.nombreCliente || 'Invitado'}`,
    `Arquetipo revelado: ${arq}`,
    estilo ? `Estilo sugerido: ${estilo}` : '',
    p.idEnvio ? `Código de referencia: ${p.idEnvio}` : '',
    frase ? `“${frase}”` : '',
    '',
    'Recuerda que puedes agendar con nosotros cuando te sientas listo. Para seguir con tu diseño personalizado o resolver cualquier duda sobre el proceso, no dudes en escribirme.',
    params.urlAgenda ? `Enlace para retomar o agendar: ${params.urlAgenda}` : '',
    '',
    '📜 Modalidades y condiciones:',
    ...construirBloqueCondicionesTexto({
      modalidadesServicio: params.modalidadesServicio,
      condicionesPersonalizadas: params.condicionesPersonalizadas,
    }),
    '',
    ...construirBloqueContactoTexto(params),
  ].filter((l, i, arr) => l !== '' || (i > 0 && arr[i - 1] !== ''));
  const text = encodeURIComponent(lineas.join('\n'));
  return tel ? `https://wa.me/${tel}?text=${text}` : `https://wa.me/?text=${text}`;
}

/** Mensaje corto y adaptado para el tatuador (sin volcar toda la cédula, que va en la imagen de 2 hojas). */
export function construirWhatsAppResumenCortoArtista(params: {
  whatsappArtista?: string;
  nombreArtista: string;
  paquete: PaqueteInvitacionDinky;
  codigoCita?: string;
  modalidadesServicio?: string[];
  condicionesPersonalizadas?: string;
}): string {
  const tel = limpiarTelefonoWa(params.whatsappArtista);
  const p = params.paquete;
  const esSoloArquetipo = p.tipo === 'arquetipo';
  const arqVal = (p.diagnostico?.arquetipo || '').trim();
  const hayArq = Boolean(arqVal && arqVal !== 'No definido');
  const modsTxt = params.modalidadesServicio?.filter(Boolean).slice(0, 4).join(' · ');
  const condResumen = (params.condicionesPersonalizadas || '').trim();
  const lineas = [
    `Hola ${params.nombreArtista}, te escribo desde tu enlace de ${BRAND_CONFIG.nombreCorto}.`,
    esSoloArquetipo
      ? `Acabo de descubrir mi arquetipo:`
      : `Ya estoy agendando mi sesión:`,
    `• Nombre: ${p.cliente.nombre || '—'}`,
    p.idEnvio ? `• Código de ficha: ${p.idEnvio}` : '',
    params.codigoCita ? `• Verificación de cita: ${params.codigoCita}` : '',
    hayArq ? `• Arquetipo: ${arqVal}` : '',
    p.cita.fechaTentativa ? `• Fecha tentativa: ${p.cita.fechaTentativa}` : '',
    p.cita.zona ? `• Zona: ${p.cita.zona}` : '',
    p.cita.rangoPresupuesto ? `• Presupuesto: ${p.cita.rangoPresupuesto}` : '',
    modsTxt ? `• Modalidades revisadas: ${modsTxt}` : '',
    esSoloArquetipo
      ? `Quiero guardar mi resultado y consultarte sobre mi diseño personalizado.`
      : condResumen
        ? `Revisé tus condiciones (${condResumen.slice(0, 140)}). Te adjunto ${hayArq ? 'las 2 hojas de mi cédula' : 'mi comprobante de registro'} en imagen.`
        : `Acepto las condiciones de reserva (seña para confirmar y cambios con 48h de anticipación). Te adjunto ${hayArq ? 'las 2 hojas de mi cédula' : 'mi comprobante de registro'} en imagen.`,
  ].filter(Boolean);
  const text = encodeURIComponent(lineas.join('\n'));
  return tel ? `https://wa.me/${tel}?text=${text}` : `https://wa.me/?text=${text}`;
}
