import React, { useEffect, useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';
import { ChevronDown, Download, FileDown, Printer, Share2 } from 'lucide-react';
import { obtenerPerfilArquetipo } from '../engine/archetypeEngine';
import { Cliente, PerfilEstudio, Sesion } from '../types/dinky';
import {
  AVISO_REFERENCIA_CULTURAL,
  obtenerFraseSecundariaArquetipo,
  obtenerRecomendacionesArquetipo,
} from '../utils/narrativaRitual';
import { construirLineasSelloEstudio } from '../utils/perfilEstudioHelpers';
import { extraerVerbalizacion } from '../utils/verbalizacion';
import {
  CartaRitualVisual,
  obtenerCartaRitualVisual,
} from '../utils/cartasVisuales';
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
  obtenerPaletaArquetipo,
} from '../utils/papiroArquetipoCanvas';
import { obtenerGuiaTatuajeArquetipo } from '../utils/narrativaRitual';
import { descargarOCompartirImagen } from '../utils/cedulaImagen';
import { DinkyLogo } from './DinkyLogo';
import { BinderClip, DinkyMotionButton, MetalBadge } from './DinkyMotifs';

interface CedulaAutorCardProps {
  sesion: Sesion;
  cliente: Cliente | null;
  perfilEstudio?: PerfilEstudio | null;
  accionesExtra?: React.ReactNode;
  avisoExtra?: React.ReactNode;
}

function envolverTexto(
  ctx: CanvasRenderingContext2D,
  texto: string,
  maxAncho: number,
): string[] {
  const palabras = texto.split(' ');
  const lineas: string[] = [];
  let lineaActual = '';
  for (const palabra of palabras) {
    const prueba = lineaActual ? `${lineaActual} ${palabra}` : palabra;
    if (ctx.measureText(prueba).width > maxAncho && lineaActual) {
      lineas.push(lineaActual);
      lineaActual = palabra;
    } else {
      lineaActual = prueba;
    }
  }
  if (lineaActual) lineas.push(lineaActual);
  return lineas;
}

export const CedulaAutorCard: React.FC<CedulaAutorCardProps> = ({
  sesion,
  cliente,
  perfilEstudio,
  accionesExtra,
  avisoExtra,
}) => {
  const [recomendacionesAbiertas, setRecomendacionesAbiertas] = useState(false);
  const [generandoPdf, setGenerandoPdf] = useState(false);
  const [errorPdf, setErrorPdf] = useState<string | null>(null);

  useEffect(() => {
    setErrorPdf(null);
  }, [sesion.ID_sesion]);
  const nombreCliente = cliente?.Nombre || sesion.Correo_cliente;
  const esNoDefinido = !sesion.Arquetipo || sesion.Arquetipo === 'No definido';
  const perfil = obtenerPerfilArquetipo(sesion.Arquetipo);
  const fraseSecundaria = obtenerFraseSecundariaArquetipo(sesion.Arquetipo);
  const selloEstudio = construirLineasSelloEstudio(perfilEstudio);
  const verbalizacion = extraerVerbalizacion(sesion.Notas_sesión);
  const figuraVerbalizada =
    sesion.Nombre_V ||
    verbalizacion.Sintesis_figura ||
    verbalizacion.Intento_1 ||
    verbalizacion.Intento_2 ||
    '';
  const recomendacion = !esNoDefinido
    ? obtenerRecomendacionesArquetipo({
        arquetipo: sesion.Arquetipo,
        estilo: sesion.Estilo_recomendado || sesion.Estilo,
        tamano: sesion.Tamaño_recomendado || sesion.Tamaño,
        zona: sesion.Zona || sesion.Piezas?.[0]?.Zona,
        etapaEmocional: perfil?.Etapa_proceso,
        figuraVerbalizada,
      })
    : null;
  const consistenciaDisplay = sesion.Consistencia
    ? typeof sesion.Consistencia_puntaje === 'number'
      ? `${sesion.Consistencia} (${sesion.Consistencia_puntaje}/6)`
      : sesion.Consistencia
    : '—';

  const handleImprimir = () => {
    window.print();
  };

  const renderizarCanvasCedula = (
    reversoImg: HTMLImageElement | null = null,
  ): HTMLCanvasElement | null => {
    const canvas = document.createElement('canvas');
    const baseHeight = perfil ? 1060 : 900;
    canvas.width = 1200;
    canvas.height = baseHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    let lineasSecundaria: string[] = [];
    if (fraseSecundaria) {
      ctx.font = 'italic 18px Georgia, serif';
      lineasSecundaria = envolverTexto(ctx, fraseSecundaria, 1000).slice(0, 3);
    }
    const extraFraseSecundaria =
      lineasSecundaria.length > 0 ? 22 + lineasSecundaria.length * 26 : 0;
    const extraSelloEstudio =
      128 +
      (selloEstudio.contacto ? 44 : 0) +
      (selloEstudio.ubicacion ? 44 : 0);

    let offsetExtra = 0;
    let lineasNombreV: { texto: string; x: number; y: number }[] = [];

    if (sesion.Nombre_V) {
      const etiquetaFigura = 'Figura verbalizada: ';
      ctx.font = '500 16px sans-serif';
      const etiquetaAncho = ctx.measureText(etiquetaFigura).width;
      const maxLinea1 = 1008 - etiquetaAncho;
      const maxLinea2 = 1008;

      ctx.font = '600 16px sans-serif';
      const palabras = sesion.Nombre_V.trim().split(/\s+/).filter(Boolean);

      const truncarConPuntos = (texto: string, maxAncho: number): string => {
        if (ctx.measureText(texto).width <= maxAncho) return texto;
        let recorte = texto;
        while (recorte.length > 0 && ctx.measureText(`${recorte}...`).width > maxAncho) {
          recorte = recorte.slice(0, -1);
        }
        return `${recorte.trimEnd()}...`;
      };

      let linea1 = '';
      let idx = 0;
      while (idx < palabras.length) {
        const prueba = linea1 ? `${linea1} ${palabras[idx]}` : palabras[idx];
        if (ctx.measureText(prueba).width <= maxLinea1) {
          linea1 = prueba;
          idx += 1;
        } else {
          break;
        }
      }

      if (idx < palabras.length) {
        const restante = palabras.slice(idx).join(' ');
        let linea2 = '';
        let j = idx;
        while (j < palabras.length) {
          const prueba = linea2 ? `${linea2} ${palabras[j]}` : palabras[j];
          if (ctx.measureText(prueba).width <= maxLinea2) {
            linea2 = prueba;
            j += 1;
          } else {
            break;
          }
        }
        if (j < palabras.length) {
          const restoCompleto = linea2 ? `${linea2} ${palabras.slice(j).join(' ')}` : restante;
          linea2 = truncarConPuntos(restoCompleto, maxLinea2);
        }

        if (linea1) {
          lineasNombreV = [
            { texto: linea1, x: 96 + etiquetaAncho, y: 316 },
            { texto: linea2, x: 96, y: 338 },
          ];
        } else {
          lineasNombreV = [{ texto: linea2, x: 96, y: 338 }];
        }
        offsetExtra = 22;
      } else if (linea1) {
        lineasNombreV = [{ texto: linea1, x: 96 + etiquetaAncho, y: 316 }];
      }
    }

    const piezasLista =
      sesion.Piezas && sesion.Piezas.length > 1 ? sesion.Piezas : [];
    const extraPiezas =
      piezasLista.length > 0 ? 64 + piezasLista.length * 34 : 0;

    const bloquesRecCedula: {
      lineas: string[];
      color: string;
      font: string;
      altoLinea: number;
      espacioAntes: number;
    }[] = [];
    let extraRecomendaciones = 0;
    if (recomendacion) {
      ctx.font = '600 15px sans-serif';
      const pTrad = envolverTexto(ctx, recomendacion.tradicion, 1008).slice(0, 2);
      ctx.font = '500 16px sans-serif';
      const p1 = envolverTexto(
        ctx,
        recomendacion.narrativaBreveCedula.parrafo1,
        1008,
      ).slice(0, 2);
      const p2 = envolverTexto(
        ctx,
        recomendacion.narrativaBreveCedula.parrafo2,
        1008,
      ).slice(0, 3);
      const p4 = envolverTexto(
        ctx,
        recomendacion.narrativaBreveCedula.parrafo4,
        1008,
      ).slice(0, 2);
      ctx.font = 'italic 14px sans-serif';
      const pAviso = envolverTexto(ctx, AVISO_REFERENCIA_CULTURAL, 1008).slice(0, 2);

      if (pTrad.length > 0) {
        bloquesRecCedula.push({
          lineas: pTrad,
          color: '#9E2A2B',
          font: '600 15px sans-serif',
          altoLinea: 22,
          espacioAntes: 0,
        });
      }
      if (p1.length > 0) {
        bloquesRecCedula.push({
          lineas: p1,
          color: '#181818',
          font: '500 16px sans-serif',
          altoLinea: 23,
          espacioAntes: 8,
        });
      }
      if (p2.length > 0) {
        bloquesRecCedula.push({
          lineas: p2,
          color: '#181818',
          font: '500 16px sans-serif',
          altoLinea: 23,
          espacioAntes: 8,
        });
      }
      if (p4.length > 0) {
        bloquesRecCedula.push({
          lineas: p4,
          color: '#9E2A2B',
          font: '500 16px sans-serif',
          altoLinea: 23,
          espacioAntes: 8,
        });
      }
      if (pAviso.length > 0) {
        bloquesRecCedula.push({
          lineas: pAviso,
          color: '#55534D',
          font: 'italic 14px sans-serif',
          altoLinea: 20,
          espacioAntes: 10,
        });
      }

      const altoContenido = bloquesRecCedula.reduce(
        (acc, bloque, idx) =>
          acc + (idx > 0 ? bloque.espacioAntes : 0) + bloque.lineas.length * bloque.altoLinea,
        0,
      );
      extraRecomendaciones = 88 + altoContenido;
    }

    canvas.height =
      baseHeight +
      offsetExtra +
      extraPiezas +
      extraRecomendaciones +
      extraFraseSecundaria +
      extraSelloEstudio;

    // Fondo dark slate + carta estilo papiro (reverso de las cartas) con bocetos del arquetipo
    ctx.fillStyle = '#141517';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const paletaCed = obtenerPaletaArquetipo(sesion.Arquetipo);
    dibujarFondoPapiroCarta(
      ctx,
      48,
      48,
      1104,
      canvas.height - 96,
      reversoImg,
      0.42,
    );

    dibujarMarcoTripleCarta(ctx, 48, 1200, canvas.height, paletaCed);

    dibujarBocetosArquetipo(
      ctx,
      66,
      66,
      1068,
      canvas.height - 132,
      sesion.Arquetipo,
    );

    // Emblema DINKY + firma Tatuajes de Autor
    ctx.fillStyle = '#181818';
    ctx.font = '700 38px "Cinzel", Georgia, serif';
    ctx.fillText(BRAND_CONFIG.nombreCorto, 96, 126);

    ctx.fillStyle = '#9E2A2B';
    ctx.font = 'italic 30px "Alex Brush", Georgia, cursive';
    ctx.fillText(BRAND_CONFIG.subtitulo, 96, 160);

    ctx.fillStyle = '#55534D';
    ctx.font = '500 16px monospace';
    const meta = `${sesion.ID_sesion} · ${sesion.Fecha_sesión || 'Sin fecha'}`;
    const metaWidth = ctx.measureText(meta).width;
    ctx.fillText(meta, 1104 - metaWidth, 122);

    ctx.fillStyle = '#55534D';
    ctx.font = '600 13px sans-serif';
    const docLabel = 'CÉDULA DE AUTOR';
    const docLabelW = ctx.measureText(docLabel).width;
    ctx.fillText(docLabel, 1104 - docLabelW, 148);

    // Línea divisoria
    ctx.strokeStyle = 'rgba(24, 24, 24, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(96, 192);
    ctx.lineTo(1104, 192);
    ctx.stroke();

    // Cliente y Arquetipo
    ctx.fillStyle = '#55534D';
    ctx.font = '600 13px sans-serif';
    ctx.fillText('PORTADOR DE LA PIEZA', 96, 244);

    ctx.fillStyle = '#181818';
    ctx.font = '600 28px sans-serif';
    ctx.fillText(nombreCliente, 96, 282);

    if (sesion.Nombre_V) {
      ctx.fillStyle = '#55534D';
      ctx.font = '500 16px sans-serif';
      ctx.fillText('Figura verbalizada: ', 96, 316);

      ctx.fillStyle = '#181818';
      ctx.font = '600 16px sans-serif';
      for (const linea of lineasNombreV) {
        ctx.fillText(linea.texto, linea.x, linea.y);
      }
    }

    ctx.fillStyle = '#55534D';
    ctx.font = '600 13px sans-serif';
    ctx.fillText('ARQUETIPO REVELADO', 96, 354 + offsetExtra);

    ctx.fillStyle = '#9E2A2B';
    ctx.font = '700 46px "Cinzel", Georgia, serif';
    ctx.fillText((sesion.Arquetipo || 'No definido').toUpperCase(), 96, 408 + offsetExtra);

    if (perfil) {
      ctx.fillStyle = '#55534D';
      ctx.font = '600 13px sans-serif';
      const etapaEtiqueta = 'ETAPA DEL PROCESO';
      const etapaEtiquetaW = ctx.measureText(etapaEtiqueta).width;
      ctx.fillText(etapaEtiqueta, 1104 - etapaEtiquetaW, 354 + offsetExtra);

      ctx.fillStyle = '#181818';
      ctx.font = '600 22px sans-serif';
      const etapaW = ctx.measureText(perfil.Etapa_proceso).width;
      ctx.fillText(perfil.Etapa_proceso, 1104 - etapaW, 392 + offsetExtra);
    }

    // Grilla de datos calculados
    const campos: [string, string][] = [
      ['Consistencia', consistenciaDisplay],
      ['Estilo recomendado', sesion.Estilo_recomendado || '—'],
      ['Tamaño recomendado', sesion.Tamaño_recomendado || '—'],
      ['Sesiones recomendadas', sesion.Sesiones_recomendadas || '—'],
      ['Presupuesto estimado', sesion.Presupuesto_estimado || '—'],
      ['Figura (Nombre_V)', sesion.Nombre_V || '—'],
    ];

    let x = 96;
    let y = 474 + offsetExtra;
    const colW = 336;
    campos.forEach(([etiqueta, valor], idx) => {
      if (idx === 3) {
        x = 96;
        y += 96;
      }
      ctx.fillStyle = '#55534D';
      ctx.font = '500 14px sans-serif';
      ctx.fillText(etiqueta, x, y);

      ctx.fillStyle = '#181818';
      ctx.font = '600 21px sans-serif';
      ctx.fillText(valor, x, y + 30);
      x += colW;
    });

    let cursorY = 660 + offsetExtra;

    if (piezasLista.length > 0) {
      ctx.strokeStyle = 'rgba(24, 24, 24, 0.16)';
      ctx.beginPath();
      ctx.moveTo(96, cursorY);
      ctx.lineTo(1104, cursorY);
      ctx.stroke();

      ctx.fillStyle = '#55534D';
      ctx.font = '600 13px sans-serif';
      ctx.fillText(`DESGLOSE DE PIEZAS (${piezasLista.length})`, 96, cursorY + 32);

      piezasLista.forEach((p, idx) => {
        const py = cursorY + 62 + idx * 34;
        ctx.fillStyle = '#181818';
        ctx.font = '600 16px sans-serif';
        const detallePieza = `Pieza ${idx + 1}: ${p.Zona || 'Zona por definir'} · ${p.Tamaño || 'Tamaño por definir'}${
          p.Arquetipo && p.Arquetipo !== 'No definido'
            ? ` · ${p.Arquetipo}`
            : ''
        }`;
        ctx.fillText(detallePieza, 96, py);
      });

      cursorY += extraPiezas;
    }

    if (perfil) {
      ctx.strokeStyle = 'rgba(24, 24, 24, 0.16)';
      ctx.beginPath();
      ctx.moveTo(96, cursorY);
      ctx.lineTo(1104, cursorY);
      ctx.stroke();

      ctx.fillStyle = '#55534D';
      ctx.font = '600 13px sans-serif';
      ctx.fillText('RESPUESTA SOCIAL', 96, cursorY + 38);

      ctx.fillStyle = '#181818';
      ctx.font = '500 20px sans-serif';
      const lineasSocial = envolverTexto(ctx, perfil.Respuesta_social, 1000);
      lineasSocial.slice(0, 3).forEach((linea, idx) => {
        ctx.fillText(linea, 96, cursorY + 72 + idx * 30);
      });

      cursorY += 160;
    }

    if (recomendacion) {
      ctx.strokeStyle = 'rgba(24, 24, 24, 0.16)';
      ctx.beginPath();
      ctx.moveTo(96, cursorY);
      ctx.lineTo(1104, cursorY);
      ctx.stroke();

      ctx.fillStyle = '#55534D';
      ctx.font = '600 13px sans-serif';
      ctx.fillText('LO QUE TE RECOMENDAMOS', 96, cursorY + 34);

      let recY = cursorY + 64;
      bloquesRecCedula.forEach((bloque, bIdx) => {
        if (bIdx > 0) {
          recY += bloque.espacioAntes;
        }
        ctx.font = bloque.font;
        ctx.fillStyle = bloque.color;
        bloque.lineas.forEach((linea) => {
          ctx.fillText(linea, 96, recY);
          recY += bloque.altoLinea;
        });
      });

      cursorY += extraRecomendaciones;
    }

    // Frase de autor
    ctx.strokeStyle = 'rgba(24, 24, 24, 0.16)';
    ctx.beginPath();
    ctx.moveTo(96, cursorY);
    ctx.lineTo(1104, cursorY);
    ctx.stroke();

    ctx.fillStyle = '#55534D';
    ctx.font = '600 13px sans-serif';
    ctx.fillText('FRASE DE AUTOR', 96, cursorY + 40);

    ctx.fillStyle = '#181818';
    ctx.font = 'italic 22px Georgia, serif';
    const frase = sesion.Frase_autor || 'Sin diagnóstico calculado.';
    const lineas = envolverTexto(ctx, frase, 1000);
    const lineasPrincipales = lineas.slice(0, 3);
    lineasPrincipales.forEach((linea, idx) => {
      ctx.fillText(linea, 96, cursorY + 78 + idx * 32);
    });

    if (lineasSecundaria.length > 0) {
      const secundariaY = cursorY + 78 + lineasPrincipales.length * 32 + 12;
      ctx.fillStyle = '#55534D';
      ctx.font = 'italic 18px Georgia, serif';
      lineasSecundaria.forEach((linea, idx) => {
        ctx.fillText(linea, 96, secundariaY + idx * 26);
      });
    }

    // Sello metálico y firma del estudio en la esquina inferior
    const selloBaseY =
      cursorY + 78 + lineasPrincipales.length * 32 + extraFraseSecundaria + 28;
    ctx.strokeStyle = 'rgba(24, 24, 24, 0.16)';
    ctx.beginPath();
    ctx.moveTo(96, selloBaseY);
    ctx.lineTo(1104, selloBaseY);
    ctx.stroke();

    ctx.fillStyle = '#55534D';
    ctx.font = '600 12px sans-serif';
    ctx.fillText('SELLO DEL ESTUDIO · CONTACTO Y REDES', 96, selloBaseY + 32);

    ctx.fillStyle = '#181818';
    ctx.font = 'italic 30px "Alex Brush", Georgia, cursive';
    ctx.fillText(selloEstudio.titulo, 96, selloBaseY + 66);

    let selloCursorY = selloBaseY + 92;
    ctx.fillStyle = '#55534D';
    ctx.font = '500 14px sans-serif';
    if (selloEstudio.contacto) {
      const lineasContacto = envolverTexto(ctx, selloEstudio.contacto, 780).slice(0, 2);
      for (const lc of lineasContacto) {
        ctx.fillText(lc, 96, selloCursorY);
        selloCursorY += 22;
      }
    }
    if (selloEstudio.ubicacion) {
      const lineasUbi = envolverTexto(ctx, selloEstudio.ubicacion, 780).slice(0, 2);
      for (const lu of lineasUbi) {
        ctx.fillText(lu, 96, selloCursorY);
        selloCursorY += 22;
      }
    }

    // Sello metálico circular en la esquina inferior derecha
    const sealX = 1042;
    const sealY = selloBaseY + 66;
    ctx.fillStyle = '#232629';
    ctx.beginPath();
    ctx.arc(sealX, sealY, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6E7378';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = '#D4A373';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(sealX, sealY, 31, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#F5F5F3';
    ctx.font = '700 11px "Cinzel", Georgia, serif';
    const dinkySealW = ctx.measureText(BRAND_CONFIG.nombreCorto).width;
    ctx.fillText(BRAND_CONFIG.nombreCorto, sealX - dinkySealW / 2, sealY + 4);

    return canvas;
  };

  const cargarImagenOpcional = (src: string): Promise<HTMLImageElement | null> =>
    new Promise((resolve) => {
      if (!src) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });

  const cargarRecursosVisualesCanvas = async (
    canvas: HTMLCanvasElement,
  ): Promise<void> => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Logo oficial de DINKY en la cabecera (junto al emblema DINKY, sin solapar carta Bloque II)
    const logoImg = await cargarImagenLogoDinky();
    if (logoImg) {
      dibujarLogoDinkyCanvas(ctx, logoImg, 342, 92, 74, { radio: 8 });
    }

    // Carta del Bloque II opcional en la zona derecha superior de la tarjeta (sin marcos negros)
    const cartaBloqueII = obtenerCartaRitualVisual(sesion.Bloque_II || '');
    if (cartaBloqueII?.imagenUrl) {
      const cartaImg = await cargarImagenOpcional(cartaBloqueII.imagenUrl);
      if (cartaImg) {
        const boxH = 144;
        const boxW = Math.round(boxH * (385 / 600));
        const x = 1104 - boxW;
        const y = 178;
        ctx.save();
        const scale = Math.max(
          boxW / Math.max(cartaImg.width, 1),
          boxH / Math.max(cartaImg.height, 1),
        );
        const sw = boxW / scale;
        const sh = boxH / scale;
        const sx = (cartaImg.width - sw) / 2;
        const sy = (cartaImg.height - sh) / 2;
        ctx.drawImage(cartaImg, sx, sy, sw, sh, x, y, boxW, boxH);
        ctx.strokeStyle = 'rgba(200, 125, 85, 0.8)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, boxW, boxH);
        ctx.restore();
      }
    }
  };

  const cargarFirmaTatuadorCanvas = async (
    canvas: HTMLCanvasElement,
  ): Promise<void> => {
    const firma = sesion.Firma_tatuador?.trim();
    if (!firma) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const boxW = 220;
        const boxH = 66;
        const x = 790;
        const y = canvas.height - 132;
        const ratio = Math.min(boxW / Math.max(img.width, 1), boxH / Math.max(img.height, 1));
        const dw = img.width * ratio;
        const dh = img.height * ratio;
        ctx.drawImage(img, x + (boxW - dw) / 2, y + (boxH - dh) / 2, dw, dh);
        ctx.fillStyle = '#55534D';
        ctx.font = '600 10px sans-serif';
        const label = 'FIRMA DE AUTOR';
        ctx.fillText(label, x + (boxW - ctx.measureText(label).width) / 2, y + boxH + 14);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = firma;
    });
  };

  const handleDescargarPng = async () => {
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => {});
    }
    const reversoImg = await cargarImagenReversoCarta();
    const canvas = renderizarCanvasCedula(reversoImg);
    if (!canvas) return;
    await cargarRecursosVisualesCanvas(canvas);
    await cargarFirmaTatuadorCanvas(canvas);
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `${BRAND_CONFIG.prefijoArchivo}-Cedula-${sesion.ID_sesion}.png`;
    link.click();
  };

  const handleDescargarSocial = async (
    formato: 'historia' | 'cuadricula' | 'estado_wa',
  ) => {
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => {});
    }
    const esWA = formato === 'estado_wa';
    const formatoBase = esWA ? 'historia' : formato;
    const dim = FORMATOS_CEDULA_IMAGEN[formatoBase];
    const esCuadrado = formatoBase === 'cuadricula';
    const [reversoImg, logoImg, arquetipoImg, imgI, imgII, imgIII, imgIV] = await Promise.all([
      cargarImagenReversoCarta(),
      cargarImagenLogoDinky(),
      !esNoDefinido ? cargarImagenArquetipo(sesion.Arquetipo) : Promise.resolve(null),
      cargarImagenCartaRitual(sesion.Bloque_I),
      cargarImagenCartaRitual(sesion.Bloque_II),
      cargarImagenCartaRitual(sesion.Bloque_III),
      cargarImagenCartaRitual(sesion.Bloque_IV),
    ]);

    const ESCALA = 2;
    const F_DISP = '"Cinzel", Georgia, serif';
    const F_LBL = '"Oswald", "Inter", system-ui, sans-serif';
    const F_BODY = '"Inter", system-ui, -apple-system, sans-serif';
    const F_QUO = 'Georgia, "Times New Roman", serif';
    const F_MONO = '"IBM Plex Mono", ui-monospace, monospace';
    const TINTA = '#15110E';
    const TINTA_SEC = '#332920';
    const TINTA_MUTED = '#4C3E30';
    const CREMA = esWA ? 'rgba(252, 247, 236, 0.85)' : 'rgba(252, 247, 236, 0.78)';
    const FONDO_SI = esWA ? 'rgba(221, 237, 223, 0.86)' : 'rgba(220, 236, 222, 0.78)';
    const BORDE_SI = 'rgba(72, 112, 80, 0.50)';
    const TITULO_SI = '#244D2E';
    const ACENTO_SI = '#3A7448';
    const FONDO_NO = esWA ? 'rgba(228, 227, 224, 0.87)' : 'rgba(226, 225, 222, 0.80)';
    const BORDE_NO = 'rgba(98, 96, 92, 0.48)';
    const TITULO_NO = '#42403C';
    const ACENTO_NO = '#6E6B66';

    const canvas = document.createElement('canvas');
    canvas.width = dim.ancho * ESCALA;
    canvas.height = dim.alto * ESCALA;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(ESCALA, ESCALA);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const ancho = dim.ancho;
    const alto = dim.alto;
    const margen = 48;
    const paleta = obtenerPaletaArquetipo(sesion.Arquetipo);
    const guia = obtenerGuiaTatuajeArquetipo(sesion.Arquetipo);

    dibujarFondoPapiroCarta(
      ctx,
      0,
      0,
      ancho,
      alto,
      reversoImg,
      esWA ? 0.35 : 0.42,
      esWA,
    );
    dibujarMarcoTripleCarta(ctx, margen, ancho, alto, paleta);
    dibujarBocetosArquetipo(
      ctx,
      margen + 18,
      margen + 18,
      ancho - (margen + 18) * 2,
      alto - (margen + 18) * 2,
      sesion.Arquetipo,
    );

    // Encabezado
    const yTop = esCuadrado ? 88 : 122;
    if (logoImg) {
      const logoSize = esCuadrado ? 66 : 82;
      dibujarLogoDinkyCanvas(
        ctx,
        logoImg,
        margen + 38,
        yTop - (esCuadrado ? 14 : 18),
        logoSize,
        { colorOro: paleta.oro },
      );
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = paleta.primario;
    ctx.font = `600 ${esCuadrado ? 19 : 22}px ${F_LBL}`;
    ctx.fillText(selloEstudio.titulo.toUpperCase(), ancho / 2, yTop);

    ctx.fillStyle = TINTA;
    ctx.font = `700 ${esCuadrado ? 40 : 48}px ${F_DISP}`;
    ctx.fillText('CÉDULA DE AUTOR', ancho / 2, yTop + (esCuadrado ? 44 : 52));

    ctx.fillStyle = TINTA_SEC;
    ctx.font = `italic ${esCuadrado ? 19 : 22}px ${F_QUO}`;
    ctx.fillText(`Portador: ${nombreCliente}`, ancho / 2, yTop + (esCuadrado ? 69 : 82));

    const sepY = yTop + (esCuadrado ? 84 : 104);
    dibujarOrnamentoDivisor(
      ctx,
      ancho / 2,
      sepY,
      ancho - margen * 2 - 140,
      '#3B2B1B',
      paleta.primario,
    );

    const xPad = margen + 42;
    const wUtil = ancho - xPad * 2;
    const cartasData = [
      { etiqueta: 'I · Pulso', valor: sesion.Bloque_I || '—', img: imgI, rot: -0.04 },
      { etiqueta: 'II · Núcleo', valor: sesion.Bloque_II || '—', img: imgII, rot: -0.015 },
      { etiqueta: 'III · Forma', valor: sesion.Bloque_III || '—', img: imgIII, rot: 0.015 },
      { etiqueta: 'IV · Sombra', valor: sesion.Bloque_IV || '—', img: imgIV, rot: 0.04 },
    ];

    const dibujarColumnaCualidades = (opts: {
      titulo: string;
      items: readonly string[];
      x: number;
      yTop: number;
      w: number;
      h: number;
      fondo: string;
      borde: string;
      colorTitulo: string;
      colorMarca: string;
    }) => {
      const { titulo, items, x, yTop: yt, w, h, fondo, borde, colorTitulo, colorMarca } = opts;
      ctx.save();
      ctx.fillStyle = fondo;
      ctx.fillRect(x, yt, w, h);
      ctx.strokeStyle = borde;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x, yt, w, h);

      const padX = esCuadrado ? 15 : 20;
      const innerW = w - padX * 2;
      const anchorX = x + padX;
      const bullet = '✦';
      const bulletW = esCuadrado ? 18 : 22;
      const textX = anchorX + bulletW;
      const textMaxW = Math.max(60, innerW - bulletW);

      ctx.textAlign = 'left';
      ctx.fillStyle = colorTitulo;
      ctx.font = `700 ${esCuadrado ? 16 : 20}px ${F_LBL}`;
      ctx.fillText(titulo, anchorX, yt + (esCuadrado ? 28 : 36));

      const ruleY = yt + (esCuadrado ? 39 : 49);
      ctx.strokeStyle = colorMarca;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(anchorX, ruleY);
      ctx.lineTo(anchorX + Math.min(130, innerW), ruleY);
      ctx.stroke();

      const lineH = esCuadrado ? 23 : 28;
      const gapItem = esCuadrado ? 9 : 14;
      let cy = ruleY + (esCuadrado ? 27 : 34);
      const maxY = yt + h - (esCuadrado ? 12 : 16);

      for (const item of items.slice(0, esCuadrado ? 4 : 5)) {
        ctx.font = `600 ${esCuadrado ? 18 : 22}px ${F_BODY}`;
        const lineas = envolverTexto(ctx, item, textMaxW).slice(0, 2);
        if (cy + (lineas.length - 1) * lineH > maxY) break;
        ctx.fillStyle = colorMarca;
        ctx.font = `700 ${esCuadrado ? 15 : 18}px ${F_BODY}`;
        ctx.fillText(bullet, anchorX, cy);
        ctx.fillStyle = TINTA;
        ctx.font = `600 ${esCuadrado ? 18 : 22}px ${F_BODY}`;
        lineas.forEach((ln) => {
          ctx.fillText(ln, textX, cy);
          cy += lineH;
        });
        cy += gapItem;
      }
      ctx.restore();
    };

    // Cabecera centrada del arquetipo (sin presupuesto ni precios)
    let cursorY = sepY + (esCuadrado ? 22 : 30);
    ctx.textAlign = 'center';
    ctx.fillStyle = paleta.primario;
    ctx.font = `600 ${esCuadrado ? 16 : 19}px ${F_LBL}`;
    ctx.fillText('ARQUETIPO REVELADO', ancho / 2, cursorY);
    cursorY += esCuadrado ? 47 : 58;

    ctx.fillStyle = TINTA;
    ctx.font = `700 ${esCuadrado ? 52 : 66}px ${F_DISP}`;
    ctx.fillText(
      envolverTexto(ctx, sesion.Arquetipo || 'No definido', wUtil - 24)[0] ||
        sesion.Arquetipo ||
        'No definido',
      ancho / 2,
      cursorY,
    );
    cursorY += esCuadrado ? 24 : 32;

    const estiloTxt = sesion.Estilo_recomendado || sesion.Estilo || 'Lectura abierta';
    const subIdentidad = [
      estiloTxt,
      perfil?.Etapa_proceso ? `Etapa: ${perfil.Etapa_proceso}` : '',
    ]
      .filter(Boolean)
      .join('  ·  ');
    ctx.fillStyle = paleta.primario;
    ctx.font = `italic ${esCuadrado ? 19 : 24}px ${F_QUO}`;
    ctx.fillText(
      envolverTexto(ctx, subIdentidad, wUtil - 20)[0] || subIdentidad,
      ancho / 2,
      cursorY,
    );
    cursorY += esCuadrado ? 14 : 22;

    // Composición central de 3 columnas
    const artW = esCuadrado ? 170 : 248;
    const artH = Math.round(artW * 1.33);
    const gapCol = esCuadrado ? 16 : 18;
    const sideW = Math.floor((wUtil - artW - gapCol * 2) / 2);
    const sideH = esCuadrado ? 246 : 364;
    const artX = Math.round(ancho / 2 - artW / 2);
    const sideY = cursorY;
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
      fondo: FONDO_SI,
      borde: BORDE_SI,
      colorTitulo: TITULO_SI,
      colorMarca: ACENTO_SI,
    });

    dibujarColumnaCualidades({
      titulo: 'LEJOS DE TU TRAZO',
      items: guia.cualidadesNo,
      x: artX + artW + gapCol,
      yTop: sideY,
      w: sideW,
      h: sideH,
      fondo: FONDO_NO,
      borde: BORDE_NO,
      colorTitulo: TITULO_NO,
      colorMarca: ACENTO_NO,
    });

    if (arquetipoImg) {
      dibujarImagenEnmarcada(ctx, arquetipoImg, artX, artY, artW, artH, {
        radio: 10,
        colorMarco: TINTA,
        colorOro: paleta.oro,
      });
    } else {
      ctx.fillStyle = CREMA;
      ctx.fillRect(artX, artY, artW, artH);
      ctx.strokeStyle = paleta.oro;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(artX, artY, artW, artH);
      ctx.fillStyle = paleta.primario;
      ctx.font = `700 ${esCuadrado ? 52 : 76}px ${F_DISP}`;
      ctx.textAlign = 'center';
      ctx.fillText(paleta.emblema, artX + artW / 2, artY + artH / 2 + 20);
    }

    cursorY = sideY + sideH + (esCuadrado ? 14 : 24);

    // Bloque principal: «La brújula de tu camino»
    const altoNorte = esCuadrado ? 122 : 264;
    ctx.fillStyle = CREMA;
    ctx.fillRect(xPad, cursorY, wUtil, altoNorte);
    ctx.strokeStyle = paleta.oro;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(xPad, cursorY, wUtil, altoNorte);

    ctx.textAlign = 'center';
    ctx.fillStyle = paleta.primario;
    ctx.font = `700 ${esCuadrado ? 16 : 20}px ${F_LBL}`;
    ctx.fillText('LA BRÚJULA DE TU CAMINO', ancho / 2, cursorY + (esCuadrado ? 26 : 34));

    ctx.fillStyle = TINTA;
    ctx.font = `600 ${esCuadrado ? 18 : 23}px ${F_BODY}`;
    let ny = cursorY + (esCuadrado ? 53 : 70);
    envolverTexto(ctx, guia.porQue, wUtil - (esCuadrado ? 32 : 48))
      .slice(0, esCuadrado ? 3 : 4)
      .forEach((l) => {
        ctx.fillText(l, ancho / 2, ny);
        ny += esCuadrado ? 24 : 31;
      });

    if (!esCuadrado && perfil?.Respuesta_social && ny + 30 < cursorY + altoNorte - 18) {
      ctx.fillStyle = TINTA_SEC;
      ctx.font = `italic 20px ${F_QUO}`;
      ny += 8;
      envolverTexto(ctx, perfil.Respuesta_social, wUtil - 52)
        .slice(0, 2)
        .forEach((l) => {
          if (ny > cursorY + altoNorte - 38) return;
          ctx.fillText(l, ancho / 2, ny);
          ny += 26;
        });
    }

    if (!esCuadrado && recomendacion?.tradicion) {
      ctx.fillStyle = TINTA_MUTED;
      ctx.font = `600 17px ${F_BODY}`;
      const tradTxt = envolverTexto(ctx, recomendacion.tradicion, wUtil - 48)[0];
      if (tradTxt) {
        ctx.fillText(tradTxt, ancho / 2, cursorY + altoNorte - 17);
      }
    }

    cursorY += altoNorte + (esCuadrado ? 14 : 24);

    // Frase de autor en Story
    if (!esCuadrado && sesion.Frase_autor) {
      const altoF = 186;
      ctx.fillStyle = CREMA;
      ctx.fillRect(xPad, cursorY, wUtil, altoF);
      ctx.strokeStyle = 'rgba(66, 46, 26, 0.34)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(xPad, cursorY, wUtil, altoF);
      ctx.textAlign = 'center';
      ctx.fillStyle = paleta.primario;
      ctx.font = `700 18px ${F_LBL}`;
      ctx.fillText('FRASE DE AUTOR', ancho / 2, cursorY + 31);
      ctx.fillStyle = TINTA;
      ctx.font = `italic 27px ${F_QUO}`;
      let fy = cursorY + 72;
      envolverTexto(ctx, `“${sesion.Frase_autor}”`, wUtil - 48)
        .slice(0, 3)
        .forEach((l) => {
          ctx.fillText(l, ancho / 2, fy);
          fy += 34;
        });
      cursorY += altoF + 28;
    }

    // Fila de las 4 cartas del ritual
    ctx.textAlign = 'center';
    ctx.fillStyle = paleta.primario;
    ctx.font = `700 ${esCuadrado ? 16 : 19}px ${F_LBL}`;
    ctx.fillText('LAS CUATRO CARTAS DE TU LECTURA', ancho / 2, cursorY);
    cursorY += esCuadrado ? 16 : 22;

    const cardW = esCuadrado ? 84 : 148;
    const cardH = Math.round(cardW * 1.54);
    const gapC = esCuadrado ? 48 : 46;
    const startX = ancho / 2 - (cardW * 4 + gapC * 3) / 2;

    cartasData.forEach((c, idx) => {
      const cx = startX + idx * (cardW + gapC);
      const liftY = esCuadrado ? 0 : idx === 1 || idx === 2 ? -4 : 4;
      if (c.img) {
        dibujarImagenEnmarcada(ctx, c.img, cx, cursorY + liftY, cardW, cardH, {
          radio: esCuadrado ? 5 : 7,
          colorMarco: TINTA,
          colorOro: paleta.oro,
          rotacionRad: esCuadrado ? c.rot * 0.45 : c.rot * 0.8,
        });
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = paleta.primario;
      ctx.font = `700 ${esCuadrado ? 14 : 16}px ${F_LBL}`;
      ctx.fillText(
        c.etiqueta.toUpperCase(),
        cx + cardW / 2,
        cursorY + cardH + (esCuadrado ? 18 : 26),
      );
      ctx.fillStyle = TINTA;
      ctx.font = `600 ${esCuadrado ? 15 : 17}px ${F_BODY}`;
      ctx.fillText(
        envolverTexto(ctx, c.valor, cardW + 44)[0] || '—',
        cx + cardW / 2,
        cursorY + cardH + (esCuadrado ? 36 : 48),
      );
    });

    if (figuraVerbalizada && !esCuadrado && cursorY + cardH + 84 < alto - 254) {
      ctx.textAlign = 'center';
      ctx.fillStyle = TINTA_SEC;
      ctx.font = `italic 20px ${F_QUO}`;
      const lv = envolverTexto(
        ctx,
        `Tu palabra clave: “${figuraVerbalizada}”`,
        wUtil - 40,
      )[0];
      if (lv) {
        ctx.fillText(lv, ancho / 2, cursorY + cardH + 84);
      }
    }

    // Pie con velo papiro translúcido, contacto del estudio y sello lacre realista
    const altoPie = esCuadrado ? 188 : 242;
    const pieY = alto - altoPie;
    ctx.save();
    ctx.fillStyle = esWA ? 'rgba(252, 247, 236, 0.80)' : 'rgba(252, 247, 236, 0.70)';
    ctx.fillRect(margen + 22, pieY, ancho - (margen + 22) * 2, altoPie - margen - 18);
    ctx.restore();

    dibujarOrnamentoDivisor(
      ctx,
      ancho / 2,
      pieY,
      ancho - margen * 2 - 96,
      'rgba(59, 43, 27, 0.55)',
      paleta.oro,
    );

    dibujarSelloLacre(
      ctx,
      ancho - 142,
      alto - (esCuadrado ? 120 : 148),
      esCuadrado ? 42 : 52,
      'AUTOR',
    );

    ctx.textAlign = 'left';
    const xIzq = margen + 40;
    const maxPieW = ancho - margen * 2 - 208;
    let py = pieY + (esCuadrado ? 24 : 32);
    ctx.fillStyle = paleta.primario;
    ctx.font = `600 ${esCuadrado ? 14 : 16}px ${F_LBL}`;
    ctx.fillText('CONTACTO Y REDES DEL ESTUDIO', xIzq, py);
    py += esCuadrado ? 23 : 29;
    ctx.fillStyle = TINTA;
    ctx.font = `700 ${esCuadrado ? 19 : 23}px ${F_BODY}`;
    ctx.fillText(
      envolverTexto(ctx, selloEstudio.titulo, maxPieW)[0] || selloEstudio.titulo,
      xIzq,
      py,
    );
    py += esCuadrado ? 22 : 28;

    ctx.fillStyle = TINTA_SEC;
    ctx.font = `600 ${esCuadrado ? 16 : 19}px ${F_BODY}`;
    if (selloEstudio.contacto) {
      envolverTexto(ctx, selloEstudio.contacto, maxPieW)
        .slice(0, 2)
        .forEach((l) => {
          ctx.fillText(l, xIzq, py);
          py += esCuadrado ? 20 : 26;
        });
    }
    if (selloEstudio.ubicacion) {
      envolverTexto(ctx, selloEstudio.ubicacion, maxPieW)
        .slice(0, 1)
        .forEach((l) => {
          ctx.fillText(l, xIzq, py);
        });
    }

    ctx.fillStyle = TINTA_MUTED;
    ctx.font = `600 ${esCuadrado ? 13 : 15}px ${F_MONO}`;
    ctx.fillText(
      `${sesion.ID_sesion}${sesion.Fecha_sesión ? `  ·  ${sesion.Fecha_sesión}` : ''}`,
      xIzq,
      alto - (esCuadrado ? 71 : 74),
    );

    if (esWA) {
      const cWa = document.createElement('canvas');
      cWa.width = ancho;
      cWa.height = alto;
      const ctxWa = cWa.getContext('2d');
      if (ctxWa) {
        ctxWa.imageSmoothingEnabled = true;
        ctxWa.imageSmoothingQuality = 'high';
        ctxWa.fillStyle = '#FBF5E6';
        ctxWa.fillRect(0, 0, ancho, alto);
        ctxWa.drawImage(canvas, 0, 0, ancho, alto);
        const blobWa = await new Promise<Blob | null>((res) =>
          cWa.toBlob(res, 'image/jpeg', 0.94),
        );
        if (blobWa) {
          await descargarOCompartirImagen(
            blobWa,
            `${BRAND_CONFIG.prefijoArchivo}-Cedula-${sesion.ID_sesion}-estado-wa.jpg`,
            `Cédula ${BRAND_CONFIG.nombreCorto} · ${sesion.Arquetipo || 'Autor'}`,
            `Mi arquetipo en ${BRAND_CONFIG.nombreCorto}: ${sesion.Arquetipo || ''}`.trim(),
          );
          return;
        }
      }
    }

    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `${BRAND_CONFIG.prefijoArchivo}-Cedula-${sesion.ID_sesion}-${dim.sufijoArchivo}.png`;
    link.click();
  };

  const handleDescargarPdf = async () => {
    if (generandoPdf) return;
    setErrorPdf(null);
    setGenerandoPdf(true);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready.catch(() => {});
      }
      const reversoImg = await cargarImagenReversoCarta();
      const canvas = renderizarCanvasCedula(reversoImg);
      if (!canvas) {
        throw new Error('Canvas no disponible.');
      }
      await cargarRecursosVisualesCanvas(canvas);
      await cargarFirmaTatuadorCanvas(canvas);
      const imgData = canvas.toDataURL('image/png');
      if (!imgData || !imgData.startsWith('data:image/png')) {
        throw new Error('Imagen no disponible.');
      }
      const { jsPDF } = await import('jspdf');
      const anchoMm = 210;
      const altoMm = Number(((canvas.height * anchoMm) / canvas.width).toFixed(2));
      const orientacion = altoMm >= anchoMm ? 'portrait' : 'landscape';
      const pdf = new jsPDF({
        orientation: orientacion,
        unit: 'mm',
        format: [anchoMm, altoMm],
        compress: true,
      });
      pdf.setProperties({
        title: `${BRAND_CONFIG.nombreCorto} Cédula de Autor — ${sesion.ID_sesion}`,
      });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');
      pdf.save(`${BRAND_CONFIG.prefijoArchivo}-Cedula-${sesion.ID_sesion}.pdf`);
    } catch {
      setErrorPdf('No pudimos generar el PDF. Intenta de nuevo.');
    } finally {
      setGenerandoPdf(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-heading text-base uppercase tracking-wider text-[var(--color-texto-claro)]">
            Cédula de Autor
          </h3>
          <p className="text-xs text-[var(--color-texto-claro-suave)]">
            Carta oficial del diagnóstico lista para imprimir o descargar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {recomendacion && (
            <DinkyMotionButton
              type="button"
              aria-expanded={recomendacionesAbiertas}
              onClick={() => setRecomendacionesAbiertas((prev) => !prev)}
              className="px-3.5 py-2 border border-[var(--color-acento)]/70 bg-[var(--color-superficie-oscura)] text-xs font-medium text-[var(--color-texto-claro)] rounded-[4px] hover:border-[var(--color-acento)] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Lo que te recomendamos</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[var(--color-acento)] transition-transform duration-200 ${
                  recomendacionesAbiertas ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </DinkyMotionButton>
          )}
          <DinkyMotionButton
            type="button"
            onClick={handleImprimir}
            className="px-3.5 py-2 border border-[var(--color-borde)] bg-[var(--color-superficie-oscura)] text-xs font-medium text-[var(--color-texto-claro)] rounded-[4px] hover:border-[var(--color-acento)] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Imprimir cédula
          </DinkyMotionButton>
          {accionesExtra}
          <DinkyMotionButton
            type="button"
            disabled={generandoPdf}
            onClick={() => void handleDescargarPdf()}
            className="px-3.5 py-2 border border-[var(--color-acento)]/70 bg-[var(--color-superficie-oscura)] hover:border-[var(--color-acento)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] disabled:opacity-60 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5 text-[var(--color-acento)]" aria-hidden="true" />
            {generandoPdf ? 'Generando PDF...' : 'Descargar PDF'}
          </DinkyMotionButton>
          <DinkyMotionButton
            type="button"
            onClick={() => void handleDescargarSocial('estado_wa')}
            className="px-3 py-2 border border-[var(--color-exito-medio)]/75 bg-[var(--color-exito-oscuro)] hover:border-[var(--color-exito-medio)] text-[var(--color-exito-fondo)] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5 text-[var(--color-exito-claro)]" aria-hidden="true" />
            Estado WhatsApp
          </DinkyMotionButton>
          <DinkyMotionButton
            type="button"
            onClick={() => void handleDescargarSocial('historia')}
            className="px-3 py-2 border border-[var(--color-acento)]/70 bg-[var(--color-superficie-oscura)] hover:border-[var(--color-acento)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[var(--color-acento)]" aria-hidden="true" />
            Story IG (9:16)
          </DinkyMotionButton>
          <DinkyMotionButton
            type="button"
            onClick={() => void handleDescargarSocial('cuadricula')}
            className="px-3 py-2 border border-[var(--color-acento)]/70 bg-[var(--color-superficie-oscura)] hover:border-[var(--color-acento)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[var(--color-acento)]" aria-hidden="true" />
            Cuadrícula (1:1)
          </DinkyMotionButton>
          <DinkyMotionButton
            type="button"
            onClick={() => void handleDescargarPng()}
            className="px-3.5 py-2 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Descargar imagen
          </DinkyMotionButton>
        </div>
      </div>

      {errorPdf && (
        <div
          role="alert"
          className="no-print px-4 py-2.5 bg-[var(--color-error)]/20 border border-[var(--color-error-claro)]/40 rounded-[4px] text-xs text-[var(--color-error-borde)] flex items-center justify-between gap-3"
        >
          <span>{errorPdf}</span>
          <button
            type="button"
            onClick={() => setErrorPdf(null)}
            className="text-[var(--color-error-borde)] hover:text-white underline whitespace-nowrap"
          >
            Cerrar
          </button>
        </div>
      )}

      {avisoExtra}

      {recomendacion && recomendacionesAbiertas && (
        <div className="no-print bg-[var(--color-fondo-oscuro)] border border-[var(--color-acento)]/45 rounded-[4px] p-5 space-y-2.5 text-sm text-[var(--color-texto-claro)]">
          <div className="font-heading text-xs uppercase tracking-wider text-[var(--color-acento)]">
            Lo que te recomendamos · {sesion.Arquetipo}
          </div>
          <p className="text-xs font-medium text-[var(--color-acento-claro)] leading-relaxed">
            {recomendacion.tradicion}
          </p>
          <p className="text-xs sm:text-sm text-[var(--color-papel-claro)]/90 leading-relaxed">
            {recomendacion.narrativaBreveCedula.parrafo1}
          </p>
          <p className="text-xs sm:text-sm text-[var(--color-papel-claro)]/90 leading-relaxed">
            {recomendacion.narrativaBreveCedula.parrafo2}
          </p>
          <p className="text-xs text-[var(--color-acento)] font-medium pt-1">
            {recomendacion.narrativaBreveCedula.parrafo4}
          </p>
          <p className="text-[11px] text-[var(--color-texto-claro-suave)] italic border-t border-white/10 pt-2 leading-relaxed">
            {AVISO_REFERENCIA_CULTURAL}
          </p>
        </div>
      )}

      <article className="cedula-imprimible dinky-deck-card relative overflow-hidden p-7 sm:p-10 space-y-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[url('/cartas/reverso.jpg')] bg-cover bg-center opacity-[0.14]"
        />
        <div className="relative z-10 space-y-6">
        <BinderClip align="right" />

        {/* Cabecera de carta de baraja */}
        <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[var(--color-texto-oscuro)]/18 pb-5">
          <div className="flex items-center gap-3.5">
            <DinkyLogo className="h-14 w-14 sm:h-16 sm:w-16 shrink-0" />
            <div>
              <div className="font-display text-3xl sm:text-4xl font-bold tracking-[0.12em] uppercase text-[var(--color-texto-oscuro)] leading-none">
                {BRAND_CONFIG.nombreCorto}
              </div>
              <div className="font-script text-2xl sm:text-3xl text-[var(--color-acento-secundario)] leading-tight mt-0.5">
                {BRAND_CONFIG.subtitulo}
              </div>
            </div>
          </div>

          <div className="text-left sm:text-right space-y-1.5">
            <div className="text-[10px] font-heading uppercase tracking-[0.18em] text-[var(--color-texto-oscuro-suave)]">
              Cédula de Autor · Carta Oficial
            </div>
            <div className="font-mono text-xs text-[var(--color-texto-oscuro)] tabular-nums">
              {sesion.ID_sesion} · {sesion.Fecha_sesión || 'Fecha por definir'}
            </div>
          </div>
        </header>

        {/* Portador, carta Bloque II y Arquetipo destacado */}
        <div
          className={`grid grid-cols-1 gap-6 items-end ${
            sesion.Bloque_II ? 'md:grid-cols-[1fr_180px_1fr]' : 'md:grid-cols-2'
          }`}
        >
          <div>
            <div className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
              Portador
            </div>
            <div className="text-xl sm:text-2xl font-semibold text-[var(--color-texto-oscuro)] mt-0.5">
              {nombreCliente}
            </div>
            {sesion.Nombre_V && (
              <div className="text-xs text-[var(--color-texto-oscuro-suave)] mt-1">
                Figura verbalizada:{' '}
                <span className="text-[var(--color-texto-oscuro)] font-semibold">
                  {sesion.Nombre_V}
                </span>
              </div>
            )}
          </div>

          {sesion.Bloque_II && (
            <div className="w-full max-w-[180px] md:mx-auto space-y-1">
              <div className="text-[10px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)] md:text-center">
                Carta · Bloque II
              </div>
              <CartaRitualVisual opcion={sesion.Bloque_II} compacto />
            </div>
          )}

          <div className="md:text-right space-y-1.5">
            <div className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
              Arquetipo
            </div>
            <div
              className={`font-display text-3xl sm:text-4xl font-bold tracking-[0.06em] uppercase leading-none ${
                esNoDefinido ? 'text-[var(--color-texto-oscuro-suave)]' : 'text-[var(--color-acento-secundario)]'
              }`}
            >
              {sesion.Arquetipo || 'No definido'}
            </div>
            {perfil && (
              <div className="pt-1 flex md:justify-end">
                <MetalBadge label={perfil.Etapa_proceso} tono="cobre" />
              </div>
            )}
          </div>
        </div>

        {/* Lectura técnica de la carta */}
        <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-4 border-t border-[var(--color-texto-oscuro)]/18">
          <div>
            <dt className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
              Consistencia
            </dt>
            <dd className="text-sm font-semibold text-[var(--color-texto-oscuro)] mt-1">
              {consistenciaDisplay}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
              Estilo recomendado
            </dt>
            <dd className="text-sm font-semibold text-[var(--color-texto-oscuro)] mt-1">
              {sesion.Estilo_recomendado || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
              Tamaño recomendado
            </dt>
            <dd className="text-sm font-mono font-semibold tabular-nums text-[var(--color-texto-oscuro)] mt-1">
              {sesion.Tamaño_recomendado || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
              Sesiones
            </dt>
            <dd className="text-sm font-mono font-semibold tabular-nums text-[var(--color-texto-oscuro)] mt-1">
              {sesion.Sesiones_recomendadas || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
              Presupuesto est.
            </dt>
            <dd className="text-sm font-mono font-semibold tabular-nums text-[var(--color-acento-secundario)] mt-1">
              {sesion.Presupuesto_estimado || '—'}
            </dd>
          </div>
        </dl>

        {sesion.Piezas && sesion.Piezas.length > 1 && (
          <div className="pt-4 border-t border-[var(--color-texto-oscuro)]/18 space-y-2.5">
            <div className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
              Desglose por pieza ({sesion.Piezas.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {sesion.Piezas.map((p, idx) => (
                <div
                  key={`cedula-pieza-${idx}`}
                  className="dinky-paper-inset px-3.5 py-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                      Pieza {idx + 1}
                    </span>
                    {p.Arquetipo && p.Arquetipo !== 'No definido' && (
                      <span className="font-semibold text-[var(--color-acento-secundario)]">
                        {p.Arquetipo}
                      </span>
                    )}
                  </div>
                  <div className="text-[var(--color-texto-oscuro-suave)]">
                    {p.Zona || 'Zona por definir'} ·{' '}
                    <span className="font-mono text-[var(--color-texto-oscuro)] tabular-nums">
                      {p.Tamaño || 'Tamaño por definir'}
                    </span>
                    {p.Sesiones_recomendadas
                      ? ` · ${p.Sesiones_recomendadas} sesión(es)`
                      : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {perfil && (
          <div className="pt-5 border-t border-[var(--color-texto-oscuro)]/18 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)] mb-1">
                Etapa del proceso
              </div>
              <p className="text-sm font-semibold text-[var(--color-texto-oscuro)]">
                {perfil.Etapa_proceso}
              </p>
            </div>
            <div className="md:col-span-2">
              <div className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)] mb-1">
                Respuesta social
              </div>
              <p className="text-sm text-[var(--color-texto-oscuro)] leading-relaxed">
                {perfil.Respuesta_social}
              </p>
            </div>
          </div>
        )}

        {recomendacion && (
          <div className="pt-5 border-t border-[var(--color-texto-oscuro)]/18 space-y-2.5">
            <div className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
              Lo que te recomendamos
            </div>
            <div className="space-y-2 text-xs text-[var(--color-texto-oscuro)] leading-relaxed">
              <p className="font-semibold text-[var(--color-acento-secundario)]">
                {recomendacion.tradicion}
              </p>
              <p>{recomendacion.narrativaBreveCedula.parrafo1}</p>
              <p>{recomendacion.narrativaBreveCedula.parrafo2}</p>
              <p className="font-medium text-[var(--color-acento-secundario)]">
                {recomendacion.narrativaBreveCedula.parrafo4}
              </p>
              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] italic pt-1 border-t border-[var(--color-texto-oscuro)]/10">
                {AVISO_REFERENCIA_CULTURAL}
              </p>
            </div>
          </div>
        )}

        {/* Frase de autor */}
        <div className="dinky-paper-inset p-5 space-y-2">
          <div className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
            Frase de autor
          </div>
          <p className="text-base sm:text-lg italic font-serif text-[var(--color-texto-oscuro)] leading-relaxed">
            &ldquo;
            {sesion.Frase_autor ||
              'Completa los 4 bloques del ritual para generar la frase de autor.'}
            &rdquo;
          </p>
          {fraseSecundaria && (
            <p className="text-sm italic font-serif text-[var(--color-texto-oscuro-suave)] leading-relaxed pt-1">
              {fraseSecundaria}
            </p>
          )}
        </div>

        {/* Sello metálico y firma script en la esquina inferior */}
        <footer className="pt-5 border-t border-[var(--color-texto-oscuro)]/18 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="space-y-1 text-xs text-[var(--color-texto-oscuro-suave)]">
            <div className="uppercase tracking-[0.16em] text-[10px] font-heading font-semibold text-[var(--color-texto-oscuro-suave)]">
              Sello del estudio · Contacto y redes
            </div>
            <div className="text-sm font-semibold text-[var(--color-texto-oscuro)]">
              {selloEstudio.titulo}
            </div>
            {selloEstudio.contacto && <div>{selloEstudio.contacto}</div>}
            {selloEstudio.ubicacion && <div>{selloEstudio.ubicacion}</div>}
          </div>

          <div className="flex items-center gap-3.5 sm:justify-end">
            <div className="text-right">
              {sesion.Firma_tatuador ? (
                <div className="flex flex-col items-end">
                  <img
                    src={sesion.Firma_tatuador}
                    alt="Firma digital del tatuador"
                    className="h-12 w-auto max-w-[180px] object-contain"
                  />
                  <div className="w-40 border-t border-[var(--color-texto-oscuro)]/40 mt-0.5" />
                </div>
              ) : (
                <div className="font-script text-2xl sm:text-3xl text-[var(--color-texto-oscuro)] leading-none">
                  {selloEstudio.titulo || BRAND_CONFIG.nombreCorto}
                </div>
              )}
              <div className="text-[10px] font-heading uppercase tracking-[0.18em] text-[var(--color-texto-oscuro-suave)] mt-1">
                Firma de Autor
              </div>
            </div>

            <div
              aria-hidden="true"
              className="w-14 h-14 rounded-full bg-gradient-to-b from-[var(--color-superficie-borde)] to-[var(--color-fondo-elevado)] border-2 border-[var(--color-borde)] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_10px_rgba(0,0,0,0.45)] flex items-center justify-center shrink-0"
            >
              <div className="w-11 h-11 rounded-full border border-[var(--color-acento)]/70 flex flex-col items-center justify-center text-center">
                <span className="font-display text-[9px] font-bold tracking-[0.14em] text-[var(--color-texto-claro)] leading-none">
                  {BRAND_CONFIG.nombreCorto}
                </span>
                <span className="text-[7px] font-mono text-[var(--color-acento)] mt-0.5 leading-none">
                  AUTOR
                </span>
              </div>
            </div>
          </div>
        </footer>
        </div>
      </article>
    </div>
  );
};
