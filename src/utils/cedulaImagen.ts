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
  cargarImagenReversoCarta,
  dibujarBocetosArquetipo,
  dibujarFondoPapiroCarta,
  dibujarImagenEnmarcada,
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
}

const MARGEN = 48;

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
) {
  const arquetipo = datos.paquete.diagnostico?.arquetipo;
  const paleta = obtenerPaletaArquetipo(arquetipo);

  // Fondo papiro iluminado con mayor riqueza del reverso real de las cartas
  dibujarFondoPapiroCarta(ctx, 0, 0, ancho, alto, reversoImg, 0.44);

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
  const yBase = esCuadrado ? 102 : esHistoria ? 132 : 114;
  const estudio = (datos.nombreEstudio || 'DINKY Estudio de Tatuajes').toUpperCase();
  ctx.fillStyle = paleta.primario;
  ctx.font = esCuadrado ? 'bold 16px Georgia, serif' : 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(estudio, ancho / 2, yBase);

  ctx.fillStyle = paleta.tinta;
  ctx.font = esCuadrado ? 'bold 34px Georgia, serif' : 'bold 42px Georgia, serif';
  ctx.fillText(tituloHoja, ancho / 2, yBase + (esCuadrado ? 40 : 48));

  ctx.fillStyle = '#4C3D2E';
  ctx.font = esCuadrado ? 'italic 16px Georgia, serif' : 'italic 19px Georgia, serif';
  ctx.fillText(subtituloHoja, ancho / 2, yBase + (esCuadrado ? 66 : 78));

  const sepY = yBase + (esCuadrado ? 86 : 102);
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
  hojaEtiqueta: string,
  esCuadrado: boolean,
  notaSeguimiento?: string,
) {
  const paleta = obtenerPaletaArquetipo(datos.paquete.diagnostico?.arquetipo);
  const altoPie = esCuadrado ? 176 : 232;
  const baseLineY = alto - altoPie;

  dibujarOrnamentoDivisor(
    ctx,
    ancho / 2,
    baseLineY,
    ancho - MARGEN * 2 - 96,
    'rgba(59, 43, 27, 0.45)',
    paleta.oro,
  );

  // Sello lacre realista a la derecha
  const sx = ancho - 146;
  const sy = alto - (esCuadrado ? 112 : 138);
  const radioSello = esCuadrado ? 42 : 52;
  dibujarSelloLacre(
    ctx,
    sx,
    sy,
    radioSello,
    hojaEtiqueta.includes('HOJA 1') ? 'ARQUETIPO' : 'ARCHIVO',
  );

  const xIzq = MARGEN + 42;
  const maxAnchoPie = ancho - MARGEN * 2 - 208;
  let py = baseLineY + (esCuadrado ? 26 : 32);

  if (notaSeguimiento && !esCuadrado) {
    ctx.textAlign = 'left';
    ctx.fillStyle = paleta.primario;
    ctx.font = 'italic 15px Georgia, serif';
    const lsNota = envolverTexto(ctx, notaSeguimiento, maxAnchoPie, 2);
    for (const ln of lsNota) {
      ctx.fillText(ln, xIzq, py);
      py += 20;
    }
    py += 6;
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#5A4A3A';
  ctx.font = esCuadrado ? 'bold 10px monospace' : 'bold 12px monospace';
  ctx.fillText('CONTACTO DEL ARTISTA Y ESTUDIO', xIzq, py);
  py += esCuadrado ? 20 : 24;

  ctx.fillStyle = paleta.tinta;
  ctx.font = esCuadrado ? 'bold 15px Georgia, serif' : 'bold 18px Georgia, serif';
  const igFmt = formatearInstagram(datos.instagram);
  const lineaArtista = `${datos.nombreArtista}${igFmt ? `  ·  IG: ${igFmt}` : ''}`;
  ctx.fillText(
    envolverTexto(ctx, lineaArtista, maxAnchoPie, 1)[0] || datos.nombreArtista,
    xIzq,
    py,
  );
  py += esCuadrado ? 19 : 22;

  const lineaTelCorreo = [
    datos.whatsapp ? `WhatsApp: ${datos.whatsapp}` : '',
    datos.telefono && datos.telefono !== datos.whatsapp ? `Tel: ${datos.telefono}` : '',
    datos.correo ? datos.correo : '',
  ]
    .filter(Boolean)
    .join(' · ');

  ctx.fillStyle = '#3A2E23';
  ctx.font = esCuadrado ? '13px Georgia, serif' : '15px Georgia, serif';
  if (lineaTelCorreo) {
    const ltc = envolverTexto(ctx, lineaTelCorreo, maxAnchoPie, 1)[0];
    if (ltc) {
      ctx.fillText(ltc, xIzq, py);
      py += esCuadrado ? 17 : 20;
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
      py += esCuadrado ? 17 : 20;
    }
  }

  if (datos.portafolioUrl && !esCuadrado) {
    ctx.fillStyle = paleta.primario;
    ctx.font = '13px monospace';
    const lp = envolverTexto(ctx, `Portafolio: ${datos.portafolioUrl}`, maxAnchoPie, 1)[0];
    if (lp) {
      ctx.fillText(lp, xIzq, py);
    }
  }

  const fechaTxt =
    datos.fechaEmision ||
    new Date().toLocaleDateString('es-VE', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  ctx.fillStyle = '#5A4A3A';
  ctx.font = esCuadrado ? '10px monospace' : '12px monospace';
  const idTxt = datos.paquete.idEnvio ? `${datos.paquete.idEnvio}  ·  ` : '';
  ctx.fillText(
    `${idTxt}${fechaTxt}  |  ${hojaEtiqueta}`,
    xIzq,
    alto - (esCuadrado ? 62 : 68),
  );
}

function dibujarCaja(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fondo = 'rgba(252, 246, 232, 0.78)',
  borde = 'rgba(66, 46, 26, 0.30)',
) {
  ctx.save();
  ctx.fillStyle = fondo;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = borde;
  ctx.lineWidth = 1.3;
  ctx.strokeRect(x, y, w, h);
  // Pequeños remaches dorados en esquinas internas
  ctx.fillStyle = 'rgba(166, 120, 63, 0.65)';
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

function canvasABlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('No se pudo generar la imagen.'));
      },
      'image/png',
      0.95,
    );
  });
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

  // Cargar en paralelo todas las ilustraciones reales del archivo local
  const [reversoImg, arquetipoImg, imgI, imgII, imgIII, imgIV] = await Promise.all([
    cargarImagenReversoCarta(),
    cargarImagenArquetipo(arquetipo),
    cargarImagenCartaRitual(p.ritual.bloqueI),
    cargarImagenCartaRitual(p.ritual.bloqueII),
    cargarImagenCartaRitual(p.ritual.bloqueIII),
    cargarImagenCartaRitual(p.ritual.bloqueIV),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas no disponible.');

  const { sepY, paleta } = dibujarBasePergamino(
    ctx,
    ancho,
    alto,
    'CÉDULA DE ARQUETIPO',
    'Carta I · Lámina oficial del ritual de cartas',
    datos,
    reversoImg,
    esCuadrado,
    esHistoria,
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

  let y = sepY + (esCuadrado ? 26 : esHistoria ? 42 : 30);

  if (esCuadrado) {
    // Diseño editorial 1:1 balanceado: retrato a la izquierda + arquetipo y cita a la derecha
    const artW = 248;
    const artH = 330;
    const artX = xPad + 6;
    const artY = y + 4;
    if (arquetipoImg) {
      dibujarImagenEnmarcada(ctx, arquetipoImg, artX, artY, artW, artH, {
        radio: 8,
        colorMarco: paleta.tinta,
        colorOro: paleta.oro,
      });
    } else {
      dibujarCaja(ctx, artX, artY, artW, artH);
      ctx.fillStyle = paleta.primario;
      ctx.font = 'bold 58px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(paleta.emblema, artX + artW / 2, artY + artH / 2 + 16);
    }

    const tx = artX + artW + 34;
    const tw = wUtil - artW - 44;
    let ty = artY + 26;
    ctx.textAlign = 'left';

    if (p.cliente.nombre) {
      ctx.fillStyle = '#5A4A3A';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(
        `OTORGADA A  ·  ${p.cliente.nombre.toUpperCase()}`.slice(0, 38),
        tx,
        ty,
      );
      ty += 28;
    }

    ctx.fillStyle = paleta.primario;
    ctx.font = 'bold 13px monospace';
    ctx.fillText('ARQUETIPO REVELADO', tx, ty);
    ty += 52;

    ctx.fillStyle = paleta.tinta;
    ctx.font = 'bold 48px Georgia, serif';
    ctx.fillText(arquetipo, tx, ty);
    ty += 34;

    ctx.fillStyle = '#4C3D2E';
    ctx.font = 'italic 21px Georgia, serif';
    ctx.fillText(
      envolverTexto(ctx, diag?.estilo || 'Lectura de autor', tw, 1)[0] || '',
      tx,
      ty,
    );
    ty += 28;

    if (perfilArq?.Etapa_proceso) {
      ctx.fillStyle = paleta.oro;
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`ETAPA: ${perfilArq.Etapa_proceso.toUpperCase()}`, tx, ty);
      ty += 24;
    }

    const metaArr = [
      diag?.tamano ? `Escala ${diag.tamano}` : '',
      diag?.sesiones ? `${diag.sesiones} ses.` : '',
      p.cita.rangoPresupuesto || diag?.presupuesto || '',
    ].filter(Boolean);
    if (metaArr.length > 0) {
      ctx.fillStyle = '#3A2E23';
      ctx.font = '13px monospace';
      ctx.fillText(
        envolverTexto(ctx, metaArr.join(' · '), tw, 1)[0] || '',
        tx,
        ty,
      );
      ty += 26;
    }

    if (diag?.fraseAutor) {
      ctx.fillStyle = '#2B2118';
      ctx.font = 'italic 18px Georgia, serif';
      const lsF = envolverTexto(ctx, `“${diag.fraseAutor}”`, tw, 3);
      for (const lf of lsF) {
        ctx.fillText(lf, tx, ty);
        ty += 24;
      }
    }

    // Fila visual de las 4 cartas elegidas en abanico compacto
    y = artY + artH + 28;
    ctx.textAlign = 'center';
    ctx.fillStyle = paleta.primario;
    ctx.font = 'bold 11px monospace';
    ctx.fillText('LAS CUATRO CARTAS DE TU RITUAL', ancho / 2, y);
    y += 14;

    const cardW = 122;
    const cardH = 186;
    const gapC = 32;
    const totalW = cardW * 4 + gapC * 3;
    const startX = ancho / 2 - totalW / 2;
    cartasData.forEach((c, idx) => {
      const cx = startX + idx * (cardW + gapC);
      if (c.img) {
        dibujarImagenEnmarcada(ctx, c.img, cx, y, cardW, cardH, {
          radio: 6,
          colorMarco: paleta.tinta,
          colorOro: paleta.oro,
          rotacionRad: c.rot * 0.65,
        });
      } else {
        dibujarCaja(ctx, cx, y, cardW, cardH);
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = paleta.primario;
      ctx.font = 'bold 10px monospace';
      ctx.fillText(c.etiqueta.toUpperCase(), cx + cardW / 2, y + cardH + 20);
      ctx.fillStyle = paleta.tinta;
      ctx.font = '12px Georgia, serif';
      ctx.fillText(
        envolverTexto(ctx, c.valor, cardW + 20, 1)[0] || '—',
        cx + cardW / 2,
        y + cardH + 36,
      );
    });

    // Línea de cualidades en tinta
    const qualY = y + cardH + 68;
    if (qualY < alto - 200) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#3A2E23';
      ctx.font = 'italic 15px Georgia, serif';
      const qTxt = `Tu sello en tinta: ${guia.cualidadesSi.slice(0, 4).join(' · ')}`;
      ctx.fillText(
        envolverTexto(ctx, qTxt, wUtil - 20, 1)[0] || qTxt,
        ancho / 2,
        qualY,
      );
    }
  } else {
    // Formatos verticales: Story IG (9:16) y Carta (documento)
    // Portador destacado
    if (p.cliente.nombre) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#5A4A3A';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('LÁMINA OTORGADA A', ancho / 2, y);
      y += esHistoria ? 38 : 34;
      ctx.fillStyle = paleta.tinta;
      ctx.font = esHistoria ? 'bold 34px Georgia, serif' : 'bold 30px Georgia, serif';
      ctx.fillText(
        envolverTexto(ctx, p.cliente.nombre.toUpperCase(), wUtil - 24, 1)[0] ||
          p.cliente.nombre.toUpperCase(),
        ancho / 2,
        y,
      );
      y += esHistoria ? 28 : 22;
    }

    // Sección protagonista: Retrato del Arquetipo + bloque majestuoso de identidad
    const artW = esHistoria ? 330 : 284;
    const artH = Math.round(artW * 1.33);
    const heroX = xPad + 4;
    const heroY = y + 8;

    if (arquetipoImg) {
      dibujarImagenEnmarcada(ctx, arquetipoImg, heroX, heroY, artW, artH, {
        radio: 10,
        colorMarco: paleta.tinta,
        colorOro: paleta.oro,
      });
    } else {
      dibujarCaja(ctx, heroX, heroY, artW, artH);
      ctx.fillStyle = paleta.primario;
      ctx.font = 'bold 80px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(paleta.emblema, heroX + artW / 2, heroY + artH / 2 + 24);
    }

    // Columna derecha junto a la ilustración
    const rx = heroX + artW + 34;
    const rw = wUtil - artW - 44;
    let ry = heroY + (esHistoria ? 36 : 26);
    ctx.textAlign = 'left';

    ctx.fillStyle = paleta.primario;
    ctx.font = 'bold 14px monospace';
    ctx.fillText('ARQUETIPO REVELADO', rx, ry);
    ry += esHistoria ? 58 : 50;

    ctx.fillStyle = paleta.tinta;
    ctx.font = esHistoria ? 'bold 54px Georgia, serif' : 'bold 48px Georgia, serif';
    const arqLineas = envolverTexto(ctx, arquetipo, rw, 2);
    for (const al of arqLineas) {
      ctx.fillText(al, rx, ry);
      ry += esHistoria ? 56 : 48;
    }
    ry += 4;

    // Filete corto dorado
    ctx.strokeStyle = paleta.oro;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + Math.min(180, rw), ry);
    ctx.stroke();
    ry += 28;

    if (diag?.estilo) {
      ctx.fillStyle = '#5A4A3A';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('ESTILO SUGERIDO', rx, ry);
      ry += 24;
      ctx.fillStyle = paleta.primario;
      ctx.font = esHistoria ? 'italic 24px Georgia, serif' : 'italic 21px Georgia, serif';
      const lsEst = envolverTexto(ctx, diag.estilo, rw, 2);
      for (const le of lsEst) {
        ctx.fillText(le, rx, ry);
        ry += 27;
      }
      ry += 10;
    }

    if (perfilArq?.Etapa_proceso) {
      ctx.fillStyle = '#5A4A3A';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('ETAPA DEL PROCESO', rx, ry);
      ry += 24;
      ctx.fillStyle = paleta.tinta;
      ctx.font = 'bold 20px Georgia, serif';
      ctx.fillText(perfilArq.Etapa_proceso, rx, ry);
      ry += 32;
    }

    const specs = [
      diag?.tamano ? `Escala: ${diag.tamano}` : '',
      diag?.sesiones ? `Sesiones: ${diag.sesiones}` : '',
      p.cita.rangoPresupuesto || diag?.presupuesto
        ? `Rango: ${p.cita.rangoPresupuesto || diag?.presupuesto}`
        : '',
    ].filter(Boolean);
    if (specs.length > 0) {
      ctx.fillStyle = '#3A2E23';
      ctx.font = '14px monospace';
      for (const sp of specs) {
        ctx.fillText(`✦ ${sp}`, rx, ry);
        ry += 23;
      }
    }

    if (rec?.tradicion) {
      ry += 6;
      ctx.fillStyle = '#5A4A3A';
      ctx.font = 'italic 15px Georgia, serif';
      const lsTrad = envolverTexto(
        ctx,
        rec.tradicion.replace(/^Referencia cultural:\s*/i, 'Ref.: '),
        rw,
        3,
      );
      for (const lt of lsTrad) {
        if (ry > heroY + artH) break;
        ctx.fillText(lt, rx, ry);
        ry += 20;
      }
    }

    y = heroY + artH + (esHistoria ? 46 : 30);

    // Frase de autor en caja de manuscrito iluminado
    if (diag?.fraseAutor) {
      const altoFrase = esHistoria ? 168 : 138;
      dibujarCaja(ctx, xPad, y, wUtil, altoFrase, 'rgba(255, 250, 238, 0.84)', paleta.oro);
      ctx.textAlign = 'center';
      ctx.fillStyle = paleta.primario;
      ctx.font = 'bold 12px monospace';
      ctx.fillText('FRASE DE AUTOR', ancho / 2, y + 26);

      ctx.fillStyle = paleta.tinta;
      ctx.font = esHistoria ? 'italic 23px Georgia, serif' : 'italic 20px Georgia, serif';
      const lsF = envolverTexto(ctx, `“${diag.fraseAutor}”`, wUtil - 56, 3);
      let fy = y + (esHistoria ? 62 : 56);
      for (const lf of lsF) {
        ctx.fillText(lf, ancho / 2, fy);
        fy += esHistoria ? 30 : 26;
      }

      if (fraseSecundaria && fy + 22 < y + altoFrase - 8) {
        ctx.fillStyle = '#5A4A3A';
        ctx.font = 'italic 14px Georgia, serif';
        const lsSec = envolverTexto(ctx, fraseSecundaria, wUtil - 64, 1)[0];
        if (lsSec) {
          ctx.fillText(lsSec, ancho / 2, y + altoFrase - 18);
        }
      }
      y += altoFrase + (esHistoria ? 40 : 28);
    }

    // Galería real de las 4 cartas del ritual en abanico suave
    ctx.textAlign = 'center';
    ctx.fillStyle = paleta.primario;
    ctx.font = 'bold 14px monospace';
    ctx.fillText('LAS CUATRO CARTAS REVELADAS EN TU RITUAL', ancho / 2, y);
    y += esHistoria ? 24 : 18;

    const cardW = esHistoria ? 164 : 148;
    const cardH = Math.round(cardW * 1.55);
    const gapC = esHistoria ? 36 : 44;
    const totalW = cardW * 4 + gapC * 3;
    const startX = ancho / 2 - totalW / 2;

    cartasData.forEach((c, idx) => {
      const cx = startX + idx * (cardW + gapC);
      const liftY = idx === 1 || idx === 2 ? -6 : 6;
      if (c.img) {
        dibujarImagenEnmarcada(ctx, c.img, cx, y + liftY, cardW, cardH, {
          radio: 7,
          colorMarco: paleta.tinta,
          colorOro: paleta.oro,
          rotacionRad: c.rot,
        });
      } else {
        dibujarCaja(ctx, cx, y + liftY, cardW, cardH);
        ctx.fillStyle = paleta.primario;
        ctx.font = 'bold 20px Georgia, serif';
        ctx.fillText(c.etiqueta.split(' ')[0], cx + cardW / 2, y + liftY + cardH / 2);
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = paleta.primario;
      ctx.font = 'bold 11px monospace';
      ctx.fillText(c.etiqueta.toUpperCase(), cx + cardW / 2, y + cardH + 28);
      ctx.fillStyle = paleta.tinta;
      ctx.font = '14px Georgia, serif';
      ctx.fillText(
        envolverTexto(ctx, c.valor, cardW + 24, 1)[0] || '—',
        cx + cardW / 2,
        y + cardH + 48,
      );
    });

    y += cardH + (esHistoria ? 82 : 68);

    // Bloque de significado, cualidades en tinta y respuesta social
    const espacioLibre = alto - 256 - y;
    if (espacioLibre >= 130) {
      const altoEss = Math.min(esHistoria ? 290 : 210, espacioLibre);
      dibujarCaja(ctx, xPad, y, wUtil, altoEss, 'rgba(255, 250, 238, 0.78)');

      let ey = y + 32;
      ctx.textAlign = 'left';
      ctx.fillStyle = paleta.primario;
      ctx.font = 'bold 13px monospace';
      ctx.fillText('TU ESENCIA EN TINTA', xPad + 24, ey);
      ey += 28;

      ctx.fillStyle = paleta.tinta;
      ctx.font = 'bold 17px Georgia, serif';
      const qualLine = guia.cualidadesSi.slice(0, 5).join('  ·  ');
      const lsQ = envolverTexto(ctx, qualLine, wUtil - 48, 2);
      for (const lq of lsQ) {
        ctx.fillText(lq, xPad + 24, ey);
        ey += 24;
      }
      ey += 8;

      const narrativaTxt =
        perfilArq?.Respuesta_social ||
        guia.porQue ||
        rec?.narrativaBreveCedula.parrafo2 ||
        '';
      if (narrativaTxt && ey + 30 < y + altoEss - 14) {
        ctx.fillStyle = '#3A2E23';
        ctx.font = esHistoria ? '17px Georgia, serif' : '15px Georgia, serif';
        const lsN = envolverTexto(ctx, narrativaTxt, wUtil - 48, esHistoria ? 4 : 2);
        for (const ln of lsN) {
          if (ey > y + altoEss - 44) break;
          ctx.fillText(ln, xPad + 24, ey);
          ey += esHistoria ? 24 : 21;
        }
      }

      // Verbalización del consultante dentro del bloque si queda espacio
      const verb = [p.ritual.intento1, p.ritual.intento2].filter(Boolean).join(' / ');
      if (verb && ey + 38 < y + altoEss - 10) {
        ey += 10;
        ctx.fillStyle = '#5A4A3A';
        ctx.font = 'italic 15px Georgia, serif';
        const lv = envolverTexto(ctx, `Tu palabra clave: “${verb}”`, wUtil - 48, 2);
        for (const l of lv) {
          if (ey > y + altoEss - 14) break;
          ctx.fillText(l, xPad + 24, ey);
          ey += 20;
        }
      }
    }
  }

  const etiquetaFormato = esHistoria
    ? 'HOJA 1 · STORY 9:16'
    : esCuadrado
      ? 'HOJA 1 · POST 1:1'
      : 'HOJA 1 · CARTA';
  dibujarSelloYPie(
    ctx,
    ancho,
    alto,
    datos,
    etiquetaFormato,
    esCuadrado,
    'Recuerda: puedes agendar cuando estés listo o escribirme para dar vida a tu diseño personalizado.',
  );
  return canvasABlob(canvas);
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

  const [reversoImg, arquetipoImg] = await Promise.all([
    cargarImagenReversoCarta(),
    hayArquetipo ? cargarImagenArquetipo(arqVal) : Promise.resolve(null),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas no disponible.');

  const { sepY, paleta } = dibujarBasePergamino(
    ctx,
    ancho,
    alto,
    'REGISTRO HISTÓRICO',
    'Carta II · Verificación de cita, datos y condiciones',
    datos,
    reversoImg,
    esCuadrado,
    esHistoria,
  );

  const xPad = MARGEN + 42;
  const wUtil = ancho - xPad * 2;
  let y = sepY + (esCuadrado ? 24 : esHistoria ? 54 : 36);

  // Bloque de verificación de cita (código de cita + SOL-...)
  const altoCod = esCuadrado ? 86 : 114;
  dibujarCaja(
    ctx,
    xPad,
    y,
    wUtil,
    altoCod,
    'rgba(138, 37, 39, 0.09)',
    paleta.primario,
  );
  ctx.textAlign = 'left';
  ctx.fillStyle = paleta.primario;
  ctx.font = esCuadrado ? 'bold 11px monospace' : 'bold 14px monospace';
  ctx.fillText('CÓDIGO DE REFERENCIA DE FICHA', xPad + 22, y + (esCuadrado ? 28 : 34));
  ctx.fillStyle = paleta.tinta;
  ctx.font = esCuadrado ? 'bold 24px monospace' : 'bold 31px monospace';
  ctx.fillText(p.idEnvio || 'PENDIENTE', xPad + 22, y + (esCuadrado ? 62 : 76));

  if (datos.codigoCita) {
    ctx.textAlign = 'right';
    ctx.fillStyle = paleta.primario;
    ctx.font = esCuadrado ? 'bold 11px monospace' : 'bold 14px monospace';
    ctx.fillText('VERIFICACIÓN DE CITA', xPad + wUtil - 22, y + (esCuadrado ? 28 : 34));
    ctx.fillStyle = paleta.tinta;
    ctx.font = esCuadrado ? 'bold 24px monospace' : 'bold 31px monospace';
    ctx.fillText(datos.codigoCita, xPad + wUtil - 22, y + (esCuadrado ? 62 : 76));
  }
  ctx.textAlign = 'left';
  y += altoCod + (esCuadrado ? 22 : esHistoria ? 42 : 30);

  // Datos del titular
  ctx.fillStyle = paleta.primario;
  ctx.font = esCuadrado ? 'bold 12px monospace' : 'bold 15px monospace';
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
  const rowH = esCuadrado ? 36 : esHistoria ? 58 : 48;
  dibujarCaja(ctx, xPad, y, wUtil, filasCliente.length * rowH + 14);
  filasCliente.forEach(([k, v], i) => {
    const ry = y + (esCuadrado ? 28 : 38) + i * rowH;
    ctx.fillStyle = '#5A4A3A';
    ctx.font = esCuadrado ? 'bold 11px monospace' : 'bold 14px monospace';
    ctx.fillText(k.toUpperCase(), xPad + 20, ry);
    ctx.fillStyle = paleta.tinta;
    ctx.font = esCuadrado ? '15px Georgia, serif' : '21px Georgia, serif';
    ctx.fillText(
      envolverTexto(ctx, v, wUtil - (esCuadrado ? 165 : 240), 1)[0] || '—',
      xPad + (esCuadrado ? 145 : 220),
      ry,
    );
  });
  y += filasCliente.length * rowH + (esCuadrado ? 30 : esHistoria ? 48 : 38);

  // Detalles del tatuaje / cita (con miniatura del arquetipo a la derecha si existe)
  ctx.fillStyle = paleta.primario;
  ctx.font = esCuadrado ? 'bold 12px monospace' : 'bold 15px monospace';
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
    const ry = y + (esCuadrado ? 28 : 38) + i * rowH;
    ctx.fillStyle = '#5A4A3A';
    ctx.font = esCuadrado ? 'bold 11px monospace' : 'bold 13px monospace';
    ctx.fillText(k.toUpperCase(), xPad + 20, ry);
    ctx.fillStyle = paleta.tinta;
    ctx.font = esCuadrado ? '15px Georgia, serif' : '19px Georgia, serif';
    const xVal = xPad + (esCuadrado ? 170 : 210);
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
      colorMarco: paleta.tinta,
      colorOro: paleta.oro,
    });
  }

  y += filasCita.length * rowH + (esCuadrado ? 28 : esHistoria ? 44 : 34);

  // Idea principal (solo en formatos verticales donde sobra aire)
  if (p.cita.idea && !esCuadrado) {
    ctx.fillStyle = '#5A4A3A';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('IDEA DEL PROYECTO', xPad, y);
    y += 26;
    ctx.fillStyle = paleta.tinta;
    ctx.font = '19px Georgia, serif';
    const lineasIdea = envolverTexto(ctx, p.cita.idea, wUtil, esHistoria ? 4 : 3);
    for (const li of lineasIdea) {
      ctx.fillText(li, xPad, y);
      y += 26;
    }
    y += esHistoria ? 28 : 16;
  }

  // Condiciones y política resumida (adaptadas al perfil de cada tatuador si las configuró)
  if (y + 110 < alto - (esCuadrado ? 184 : 244)) {
    const altoPol = esCuadrado ? 120 : 172;
    dibujarCaja(ctx, xPad, y, wUtil, altoPol, 'rgba(255, 250, 238, 0.78)', paleta.oro);
    ctx.fillStyle = paleta.primario;
    ctx.font = esCuadrado ? 'bold 11px monospace' : 'bold 14px monospace';
    ctx.fillText(
      'CONDICIONES Y MODALIDAD DE SERVICIO',
      xPad + 20,
      y + (esCuadrado ? 22 : 28),
    );
    ctx.fillStyle = '#3A2E23';
    ctx.font = esCuadrado ? '12px Georgia, serif' : '15px Georgia, serif';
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
    let py = y + (esCuadrado ? 45 : 54);
    for (const pol of politicas) {
      const ls = envolverTexto(ctx, pol, wUtil - 40, condCustom ? 3 : 2);
      for (const l of ls) {
        if (py > y + altoPol - 14) break;
        ctx.fillText(l, xPad + 20, py);
        py += esCuadrado ? 16 : 21;
      }
    }
  }

  const etiquetaFormato = hayArquetipo
    ? esHistoria
      ? 'HOJA 2 DE 2 · STORY 9:16'
      : esCuadrado
        ? 'HOJA 2 DE 2 · 1:1'
        : 'HOJA 2 DE 2'
    : esHistoria
      ? 'COMPROBANTE · STORY 9:16'
      : esCuadrado
        ? 'COMPROBANTE · 1:1'
        : 'COMPROBANTE · CARTA';

  dibujarSelloYPie(
    ctx,
    ancho,
    alto,
    datos,
    etiquetaFormato,
    esCuadrado,
    'Si tienes alguna duda o quieres seguir con tu procedimiento, no dudes en escribirme.',
  );
  return canvasABlob(canvas);
}

export async function descargarOCompartirImagen(
  blob: Blob,
  nombreArchivo: string,
  tituloCompartir = 'Cédula DINKY',
): Promise<'compartido' | 'descargado'> {
  const file = new File([blob], nombreArchivo, { type: 'image/png' });
  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };
  if (
    typeof nav.share === 'function' &&
    typeof nav.canShare === 'function' &&
    nav.canShare({ files: [file] })
  ) {
    try {
      await nav.share({ files: [file], title: tituloCompartir });
      return 'compartido';
    } catch {
      // Si cancela o falla el share sheet, descargamos el PNG directamente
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
    `Hola ${params.nombreArtista}, te escribo desde tu enlace de DINKY.`,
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
