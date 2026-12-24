import React, { useEffect, useState } from 'react';
import { ChevronDown, Download, FileDown, Printer } from 'lucide-react';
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
  cargarImagenReversoCarta,
  dibujarBocetosArquetipo,
  dibujarFondoPapiroCarta,
  dibujarImagenEnmarcada,
  dibujarMarcoTripleCarta,
  dibujarOrnamentoDivisor,
  dibujarSelloLacre,
  FORMATOS_CEDULA_IMAGEN,
  obtenerPaletaArquetipo,
} from '../utils/papiroArquetipoCanvas';
import { obtenerGuiaTatuajeArquetipo } from '../utils/narrativaRitual';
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
      0.40,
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
    ctx.fillText('DINKY', 96, 126);

    ctx.fillStyle = '#9E2A2B';
    ctx.font = 'italic 30px "Alex Brush", Georgia, cursive';
    ctx.fillText('Tatuajes de Autor', 96, 160);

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
    const dinkySealW = ctx.measureText('DINKY').width;
    ctx.fillText('DINKY', sealX - dinkySealW / 2, sealY + 4);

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

    // Logo opcional en la cabecera (junto al emblema DINKY, sin solapar carta Bloque II)
    const logoImg =
      (await cargarImagenOpcional('/logo.png')) ??
      (await cargarImagenOpcional('/logo.svg'));
    if (logoImg) {
      const box = 58;
      const ratio = Math.min(
        box / Math.max(logoImg.width, 1),
        box / Math.max(logoImg.height, 1),
      );
      const dw = logoImg.width * ratio;
      const dh = logoImg.height * ratio;
      ctx.drawImage(logoImg, 352 + (box - dw) / 2, 102 + (box - dh) / 2, dw, dh);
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
    link.download = `DINKY-Cedula-${sesion.ID_sesion}.png`;
    link.click();
  };

  const handleDescargarSocial = async (formato: 'historia' | 'cuadricula') => {
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => {});
    }
    const dim = FORMATOS_CEDULA_IMAGEN[formato];
    const esCuadrado = formato === 'cuadricula';
    const [reversoImg, arquetipoImg, imgI, imgII, imgIII, imgIV] = await Promise.all([
      cargarImagenReversoCarta(),
      !esNoDefinido ? cargarImagenArquetipo(sesion.Arquetipo) : Promise.resolve(null),
      cargarImagenCartaRitual(sesion.Bloque_I),
      cargarImagenCartaRitual(sesion.Bloque_II),
      cargarImagenCartaRitual(sesion.Bloque_III),
      cargarImagenCartaRitual(sesion.Bloque_IV),
    ]);

    const canvas = document.createElement('canvas');
    canvas.width = dim.ancho;
    canvas.height = dim.alto;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const ancho = dim.ancho;
    const alto = dim.alto;
    const margen = 48;
    const paleta = obtenerPaletaArquetipo(sesion.Arquetipo);
    const guia = obtenerGuiaTatuajeArquetipo(sesion.Arquetipo);

    dibujarFondoPapiroCarta(ctx, 0, 0, ancho, alto, reversoImg, 0.44);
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
    const yTop = esCuadrado ? 104 : 138;
    ctx.textAlign = 'center';
    ctx.fillStyle = paleta.primario;
    ctx.font = esCuadrado ? '700 16px Georgia, serif' : '700 19px Georgia, serif';
    ctx.fillText(selloEstudio.titulo.toUpperCase(), ancho / 2, yTop);

    ctx.fillStyle = paleta.tinta;
    ctx.font = esCuadrado ? '700 34px Georgia, serif' : '700 44px Georgia, serif';
    ctx.fillText('CÉDULA DE AUTOR', ancho / 2, yTop + (esCuadrado ? 42 : 52));

    ctx.fillStyle = '#4C3D2E';
    ctx.font = esCuadrado ? 'italic 16px Georgia, serif' : 'italic 19px Georgia, serif';
    ctx.fillText(`Portador: ${nombreCliente}`, ancho / 2, yTop + (esCuadrado ? 68 : 82));

    const sepY = yTop + (esCuadrado ? 90 : 108);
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

    const artW = esCuadrado ? 240 : 326;
    const artH = Math.round(artW * 1.33);
    const heroY = sepY + (esCuadrado ? 28 : 44);
    const heroX = xPad + 4;

    if (arquetipoImg) {
      dibujarImagenEnmarcada(ctx, arquetipoImg, heroX, heroY, artW, artH, {
        radio: 10,
        colorMarco: paleta.tinta,
        colorOro: paleta.oro,
      });
    } else {
      ctx.fillStyle = 'rgba(255, 250, 238, 0.80)';
      ctx.fillRect(heroX, heroY, artW, artH);
      ctx.strokeStyle = paleta.oro;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(heroX, heroY, artW, artH);
      ctx.fillStyle = paleta.primario;
      ctx.font = '700 68px Georgia, serif';
      ctx.fillText(paleta.emblema, heroX + artW / 2, heroY + artH / 2 + 20);
    }

    const rx = heroX + artW + 34;
    const rw = wUtil - artW - 44;
    let ry = heroY + (esCuadrado ? 30 : 42);
    ctx.textAlign = 'left';

    ctx.fillStyle = paleta.primario;
    ctx.font = '700 13px monospace';
    ctx.fillText('ARQUETIPO REVELADO', rx, ry);
    ry += esCuadrado ? 52 : 58;

    ctx.fillStyle = paleta.tinta;
    ctx.font = esCuadrado ? '700 46px Georgia, serif' : '700 54px Georgia, serif';
    envolverTexto(ctx, sesion.Arquetipo || 'No definido', rw)
      .slice(0, 2)
      .forEach((l) => {
        ctx.fillText(l, rx, ry);
        ry += esCuadrado ? 48 : 56;
      });
    ry += 6;

    const estiloTxt = sesion.Estilo_recomendado || sesion.Estilo || 'Lectura abierta';
    ctx.fillStyle = paleta.primario;
    ctx.font = esCuadrado ? 'italic 20px Georgia, serif' : 'italic 24px Georgia, serif';
    envolverTexto(ctx, estiloTxt, rw)
      .slice(0, 2)
      .forEach((l) => {
        ctx.fillText(l, rx, ry);
        ry += esCuadrado ? 24 : 28;
      });
    ry += 8;

    if (perfil?.Etapa_proceso) {
      ctx.fillStyle = paleta.oro;
      ctx.font = '700 13px monospace';
      ctx.fillText(`ETAPA: ${perfil.Etapa_proceso.toUpperCase()}`, rx, ry);
      ry += 26;
    }

    const metaPieza = [
      sesion.Tamaño_recomendado || sesion.Tamaño,
      sesion.Sesiones_recomendadas ? `${sesion.Sesiones_recomendadas} ses.` : '',
      sesion.Presupuesto_estimado,
    ]
      .filter(Boolean)
      .join(' · ');
    if (metaPieza) {
      ctx.fillStyle = '#3A2E23';
      ctx.font = esCuadrado ? '13px monospace' : '15px monospace';
      envolverTexto(ctx, metaPieza, rw)
        .slice(0, 2)
        .forEach((l) => {
          ctx.fillText(l, rx, ry);
          ry += 22;
        });
    }

    if (sesion.Frase_autor && esCuadrado) {
      ry += 8;
      ctx.fillStyle = '#2B2118';
      ctx.font = 'italic 17px Georgia, serif';
      envolverTexto(ctx, `“${sesion.Frase_autor}”`, rw)
        .slice(0, 3)
        .forEach((l) => {
          ctx.fillText(l, rx, ry);
          ry += 22;
        });
    }

    if (!esCuadrado && recomendacion?.tradicion) {
      ry += 10;
      ctx.fillStyle = '#5A4A3A';
      ctx.font = 'italic 15px Georgia, serif';
      envolverTexto(ctx, recomendacion.tradicion, rw)
        .slice(0, 3)
        .forEach((l) => {
          if (ry > heroY + artH) return;
          ctx.fillText(l, rx, ry);
          ry += 21;
        });
    }

    let cursorY = heroY + artH + (esCuadrado ? 28 : 42);

    if (!esCuadrado && sesion.Frase_autor) {
      const altoF = 160;
      ctx.fillStyle = 'rgba(255, 250, 238, 0.84)';
      ctx.fillRect(xPad, cursorY, wUtil, altoF);
      ctx.strokeStyle = paleta.oro;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(xPad, cursorY, wUtil, altoF);
      ctx.textAlign = 'center';
      ctx.fillStyle = paleta.primario;
      ctx.font = '700 12px monospace';
      ctx.fillText('FRASE DE AUTOR', ancho / 2, cursorY + 26);
      ctx.fillStyle = paleta.tinta;
      ctx.font = 'italic 23px Georgia, serif';
      let fy = cursorY + 62;
      envolverTexto(ctx, `“${sesion.Frase_autor}”`, wUtil - 56)
        .slice(0, 3)
        .forEach((l) => {
          ctx.fillText(l, ancho / 2, fy);
          fy += 30;
        });
      cursorY += altoF + 38;
    }

    // Fila de las 4 cartas del ritual
    ctx.textAlign = 'center';
    ctx.fillStyle = paleta.primario;
    ctx.font = esCuadrado ? '700 11px monospace' : '700 14px monospace';
    ctx.fillText('LAS CUATRO CARTAS DEL RITUAL', ancho / 2, cursorY);
    cursorY += esCuadrado ? 16 : 24;

    const cardW = esCuadrado ? 120 : 162;
    const cardH = Math.round(cardW * 1.55);
    const gapC = esCuadrado ? 34 : 38;
    const startX = ancho / 2 - (cardW * 4 + gapC * 3) / 2;

    cartasData.forEach((c, idx) => {
      const cx = startX + idx * (cardW + gapC);
      const liftY = esCuadrado ? 0 : idx === 1 || idx === 2 ? -6 : 6;
      if (c.img) {
        dibujarImagenEnmarcada(ctx, c.img, cx, cursorY + liftY, cardW, cardH, {
          radio: 7,
          colorMarco: paleta.tinta,
          colorOro: paleta.oro,
          rotacionRad: esCuadrado ? c.rot * 0.6 : c.rot,
        });
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = paleta.primario;
      ctx.font = esCuadrado ? '700 10px monospace' : '700 11px monospace';
      ctx.fillText(c.etiqueta.toUpperCase(), cx + cardW / 2, cursorY + cardH + 22);
      ctx.fillStyle = paleta.tinta;
      ctx.font = esCuadrado ? '12px Georgia, serif' : '14px Georgia, serif';
      ctx.fillText(
        envolverTexto(ctx, c.valor, cardW + 24)[0] || '—',
        cx + cardW / 2,
        cursorY + cardH + (esCuadrado ? 38 : 42),
      );
    });

    cursorY += cardH + (esCuadrado ? 68 : 78);

    // Esencia en tinta / figura verbalizada en Story
    if (!esCuadrado && cursorY < alto - 340) {
      const boxH = Math.min(240, alto - 266 - cursorY);
      ctx.fillStyle = 'rgba(255, 250, 238, 0.78)';
      ctx.fillRect(xPad, cursorY, wUtil, boxH);
      ctx.strokeStyle = 'rgba(66, 46, 26, 0.30)';
      ctx.lineWidth = 1.25;
      ctx.strokeRect(xPad, cursorY, wUtil, boxH);
      ctx.textAlign = 'left';
      let ey = cursorY + 32;
      ctx.fillStyle = paleta.primario;
      ctx.font = '700 13px monospace';
      ctx.fillText('TU ESENCIA EN TINTA', xPad + 24, ey);
      ey += 28;
      ctx.fillStyle = paleta.tinta;
      ctx.font = '700 17px Georgia, serif';
      envolverTexto(ctx, guia.cualidadesSi.slice(0, 5).join('  ·  '), wUtil - 48)
        .slice(0, 2)
        .forEach((l) => {
          ctx.fillText(l, xPad + 24, ey);
          ey += 24;
        });
      if (figuraVerbalizada && ey + 34 < cursorY + boxH) {
        ey += 14;
        ctx.fillStyle = '#5A4A3A';
        ctx.font = 'italic 17px Georgia, serif';
        envolverTexto(ctx, `Figura verbalizada: “${figuraVerbalizada}”`, wUtil - 48)
          .slice(0, 2)
          .forEach((l) => {
            ctx.fillText(l, xPad + 24, ey);
            ey += 24;
          });
      }
    }

    // Pie con contacto del estudio y sello lacre realista
    const pieY = alto - (esCuadrado ? 176 : 232);
    dibujarOrnamentoDivisor(
      ctx,
      ancho / 2,
      pieY,
      ancho - margen * 2 - 96,
      'rgba(59, 43, 27, 0.45)',
      paleta.oro,
    );

    dibujarSelloLacre(
      ctx,
      ancho - 146,
      alto - (esCuadrado ? 112 : 138),
      esCuadrado ? 42 : 52,
      'AUTOR',
    );

    ctx.textAlign = 'left';
    const xIzq = margen + 42;
    const maxPieW = ancho - margen * 2 - 208;
    let py = pieY + (esCuadrado ? 26 : 32);
    ctx.fillStyle = paleta.primario;
    ctx.font = esCuadrado ? '700 11px monospace' : '700 13px monospace';
    ctx.fillText('CONTACTO Y REDES DEL ESTUDIO', xIzq, py);
    py += esCuadrado ? 22 : 26;
    ctx.fillStyle = paleta.tinta;
    ctx.font = esCuadrado ? '700 15px Georgia, serif' : '700 19px Georgia, serif';
    ctx.fillText(
      envolverTexto(ctx, selloEstudio.titulo, maxPieW)[0] || selloEstudio.titulo,
      xIzq,
      py,
    );
    py += esCuadrado ? 20 : 24;

    ctx.fillStyle = '#3A2E23';
    ctx.font = esCuadrado ? '13px Georgia, serif' : '15px Georgia, serif';
    if (selloEstudio.contacto) {
      envolverTexto(ctx, selloEstudio.contacto, maxPieW)
        .slice(0, 2)
        .forEach((l) => {
          ctx.fillText(l, xIzq, py);
          py += esCuadrado ? 17 : 21;
        });
    }
    if (selloEstudio.ubicacion) {
      envolverTexto(ctx, selloEstudio.ubicacion, maxPieW)
        .slice(0, 1)
        .forEach((l) => {
          ctx.fillText(l, xIzq, py);
        });
    }

    ctx.fillStyle = '#5A4A3A';
    ctx.font = esCuadrado ? '10px monospace' : '12px monospace';
    ctx.fillText(
      `${sesion.ID_sesion} · ${esCuadrado ? 'POST 1:1' : 'STORY IG 9:16'}`,
      xIzq,
      alto - (esCuadrado ? 62 : 68),
    );

    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `DINKY-Cedula-${sesion.ID_sesion}-${dim.sufijoArchivo}.png`;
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
        title: `DINKY Cédula de Autor — ${sesion.ID_sesion}`,
      });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');
      pdf.save(`DINKY-Cedula-${sesion.ID_sesion}.pdf`);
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
          <h3 className="font-heading text-base uppercase tracking-wider text-[#F5F5F3]">
            Cédula de Autor
          </h3>
          <p className="text-xs text-[#B8BCC2]">
            Carta oficial del diagnóstico lista para imprimir o descargar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {recomendacion && (
            <DinkyMotionButton
              type="button"
              aria-expanded={recomendacionesAbiertas}
              onClick={() => setRecomendacionesAbiertas((prev) => !prev)}
              className="px-3.5 py-2 border border-[#D4A373]/70 bg-[#232629] text-xs font-medium text-[#F5F5F3] rounded-[4px] hover:border-[#D4A373] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Lo que te recomendamos</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#D4A373] transition-transform duration-200 ${
                  recomendacionesAbiertas ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </DinkyMotionButton>
          )}
          <DinkyMotionButton
            type="button"
            onClick={handleImprimir}
            className="px-3.5 py-2 border border-[#6E7378] bg-[#232629] text-xs font-medium text-[#F5F5F3] rounded-[4px] hover:border-[#D4A373] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Imprimir cédula
          </DinkyMotionButton>
          {accionesExtra}
          <DinkyMotionButton
            type="button"
            disabled={generandoPdf}
            onClick={() => void handleDescargarPdf()}
            className="px-3.5 py-2 border border-[#D4A373]/70 bg-[#232629] hover:border-[#D4A373] text-[#F5F5F3] text-xs font-semibold rounded-[4px] disabled:opacity-60 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
            {generandoPdf ? 'Generando PDF...' : 'Descargar PDF'}
          </DinkyMotionButton>
          <DinkyMotionButton
            type="button"
            onClick={() => void handleDescargarSocial('historia')}
            className="px-3 py-2 border border-[#D4A373]/70 bg-[#232629] hover:border-[#D4A373] text-[#F5F5F3] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
            Story IG (9:16)
          </DinkyMotionButton>
          <DinkyMotionButton
            type="button"
            onClick={() => void handleDescargarSocial('cuadricula')}
            className="px-3 py-2 border border-[#D4A373]/70 bg-[#232629] hover:border-[#D4A373] text-[#F5F5F3] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
            Cuadrícula (1:1)
          </DinkyMotionButton>
          <DinkyMotionButton
            type="button"
            onClick={() => void handleDescargarPng()}
            className="px-3.5 py-2 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Descargar imagen
          </DinkyMotionButton>
        </div>
      </div>

      {errorPdf && (
        <div
          role="alert"
          className="no-print px-4 py-2.5 bg-[#991B1B]/20 border border-[#F87171]/40 rounded-[4px] text-xs text-[#FECACA] flex items-center justify-between gap-3"
        >
          <span>{errorPdf}</span>
          <button
            type="button"
            onClick={() => setErrorPdf(null)}
            className="text-[#FECACA] hover:text-white underline whitespace-nowrap"
          >
            Cerrar
          </button>
        </div>
      )}

      {avisoExtra}

      {recomendacion && recomendacionesAbiertas && (
        <div className="no-print bg-[#141517] border border-[#D4A373]/45 rounded-[4px] p-5 space-y-2.5 text-sm text-[#F5F5F3]">
          <div className="font-heading text-xs uppercase tracking-wider text-[#D4A373]">
            Lo que te recomendamos · {sesion.Arquetipo}
          </div>
          <p className="text-xs font-medium text-[#E2B48A] leading-relaxed">
            {recomendacion.tradicion}
          </p>
          <p className="text-xs sm:text-sm text-[#F4F1EA]/90 leading-relaxed">
            {recomendacion.narrativaBreveCedula.parrafo1}
          </p>
          <p className="text-xs sm:text-sm text-[#F4F1EA]/90 leading-relaxed">
            {recomendacion.narrativaBreveCedula.parrafo2}
          </p>
          <p className="text-xs text-[#D4A373] font-medium pt-1">
            {recomendacion.narrativaBreveCedula.parrafo4}
          </p>
          <p className="text-[11px] text-[#B8BCC2] italic border-t border-white/10 pt-2 leading-relaxed">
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
        <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[#181818]/18 pb-5">
          <div className="flex items-center gap-3.5">
            <DinkyLogo className="h-12 w-12 sm:h-14 sm:w-14 object-contain rounded-[3px] shrink-0" />
            <div>
              <div className="font-display text-3xl sm:text-4xl font-bold tracking-[0.12em] uppercase text-[#181818] leading-none">
                DINKY
              </div>
              <div className="font-script text-2xl sm:text-3xl text-[#9E2A2B] leading-tight mt-0.5">
                Tatuajes de Autor
              </div>
            </div>
          </div>

          <div className="text-left sm:text-right space-y-1.5">
            <div className="text-[10px] font-heading uppercase tracking-[0.18em] text-[#55534D]">
              Cédula de Autor · Carta Oficial
            </div>
            <div className="font-mono text-xs text-[#181818] tabular-nums">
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
            <div className="text-[11px] font-heading uppercase tracking-wider text-[#55534D]">
              Portador
            </div>
            <div className="text-xl sm:text-2xl font-semibold text-[#181818] mt-0.5">
              {nombreCliente}
            </div>
            {sesion.Nombre_V && (
              <div className="text-xs text-[#55534D] mt-1">
                Figura verbalizada:{' '}
                <span className="text-[#181818] font-semibold">
                  {sesion.Nombre_V}
                </span>
              </div>
            )}
          </div>

          {sesion.Bloque_II && (
            <div className="w-full max-w-[180px] md:mx-auto space-y-1">
              <div className="text-[10px] font-heading uppercase tracking-wider text-[#55534D] md:text-center">
                Carta · Bloque II
              </div>
              <CartaRitualVisual opcion={sesion.Bloque_II} compacto />
            </div>
          )}

          <div className="md:text-right space-y-1.5">
            <div className="text-[11px] font-heading uppercase tracking-wider text-[#55534D]">
              Arquetipo
            </div>
            <div
              className={`font-display text-3xl sm:text-4xl font-bold tracking-[0.06em] uppercase leading-none ${
                esNoDefinido ? 'text-[#55534D]' : 'text-[#9E2A2B]'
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
        <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-4 border-t border-[#181818]/18">
          <div>
            <dt className="text-[11px] font-heading uppercase tracking-wider text-[#55534D]">
              Consistencia
            </dt>
            <dd className="text-sm font-semibold text-[#181818] mt-1">
              {consistenciaDisplay}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-heading uppercase tracking-wider text-[#55534D]">
              Estilo recomendado
            </dt>
            <dd className="text-sm font-semibold text-[#181818] mt-1">
              {sesion.Estilo_recomendado || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-heading uppercase tracking-wider text-[#55534D]">
              Tamaño recomendado
            </dt>
            <dd className="text-sm font-mono font-semibold tabular-nums text-[#181818] mt-1">
              {sesion.Tamaño_recomendado || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-heading uppercase tracking-wider text-[#55534D]">
              Sesiones
            </dt>
            <dd className="text-sm font-mono font-semibold tabular-nums text-[#181818] mt-1">
              {sesion.Sesiones_recomendadas || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-heading uppercase tracking-wider text-[#55534D]">
              Presupuesto est.
            </dt>
            <dd className="text-sm font-mono font-semibold tabular-nums text-[#9E2A2B] mt-1">
              {sesion.Presupuesto_estimado || '—'}
            </dd>
          </div>
        </dl>

        {sesion.Piezas && sesion.Piezas.length > 1 && (
          <div className="pt-4 border-t border-[#181818]/18 space-y-2.5">
            <div className="text-[11px] font-heading uppercase tracking-wider text-[#55534D]">
              Desglose por pieza ({sesion.Piezas.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {sesion.Piezas.map((p, idx) => (
                <div
                  key={`cedula-pieza-${idx}`}
                  className="dinky-paper-inset px-3.5 py-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading uppercase tracking-wider font-semibold text-[#181818]">
                      Pieza {idx + 1}
                    </span>
                    {p.Arquetipo && p.Arquetipo !== 'No definido' && (
                      <span className="font-semibold text-[#9E2A2B]">
                        {p.Arquetipo}
                      </span>
                    )}
                  </div>
                  <div className="text-[#55534D]">
                    {p.Zona || 'Zona por definir'} ·{' '}
                    <span className="font-mono text-[#181818] tabular-nums">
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
          <div className="pt-5 border-t border-[#181818]/18 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div className="text-[11px] font-heading uppercase tracking-wider text-[#55534D] mb-1">
                Etapa del proceso
              </div>
              <p className="text-sm font-semibold text-[#181818]">
                {perfil.Etapa_proceso}
              </p>
            </div>
            <div className="md:col-span-2">
              <div className="text-[11px] font-heading uppercase tracking-wider text-[#55534D] mb-1">
                Respuesta social
              </div>
              <p className="text-sm text-[#181818] leading-relaxed">
                {perfil.Respuesta_social}
              </p>
            </div>
          </div>
        )}

        {recomendacion && (
          <div className="pt-5 border-t border-[#181818]/18 space-y-2.5">
            <div className="text-[11px] font-heading uppercase tracking-wider text-[#55534D]">
              Lo que te recomendamos
            </div>
            <div className="space-y-2 text-xs text-[#181818] leading-relaxed">
              <p className="font-semibold text-[#9E2A2B]">
                {recomendacion.tradicion}
              </p>
              <p>{recomendacion.narrativaBreveCedula.parrafo1}</p>
              <p>{recomendacion.narrativaBreveCedula.parrafo2}</p>
              <p className="font-medium text-[#9E2A2B]">
                {recomendacion.narrativaBreveCedula.parrafo4}
              </p>
              <p className="text-[11px] text-[#55534D] italic pt-1 border-t border-[#181818]/10">
                {AVISO_REFERENCIA_CULTURAL}
              </p>
            </div>
          </div>
        )}

        {/* Frase de autor */}
        <div className="dinky-paper-inset p-5 space-y-2">
          <div className="text-[11px] font-heading uppercase tracking-wider text-[#55534D]">
            Frase de autor
          </div>
          <p className="text-base sm:text-lg italic font-serif text-[#181818] leading-relaxed">
            &ldquo;
            {sesion.Frase_autor ||
              'Completa los 4 bloques del ritual para generar la frase de autor.'}
            &rdquo;
          </p>
          {fraseSecundaria && (
            <p className="text-sm italic font-serif text-[#55534D] leading-relaxed pt-1">
              {fraseSecundaria}
            </p>
          )}
        </div>

        {/* Sello metálico y firma script en la esquina inferior */}
        <footer className="pt-5 border-t border-[#181818]/18 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="space-y-1 text-xs text-[#55534D]">
            <div className="uppercase tracking-[0.16em] text-[10px] font-heading font-semibold text-[#55534D]">
              Sello del estudio · Contacto y redes
            </div>
            <div className="text-sm font-semibold text-[#181818]">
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
                  <div className="w-40 border-t border-[#181818]/40 mt-0.5" />
                </div>
              ) : (
                <div className="font-script text-2xl sm:text-3xl text-[#181818] leading-none">
                  {selloEstudio.titulo || 'Dinky'}
                </div>
              )}
              <div className="text-[10px] font-heading uppercase tracking-[0.18em] text-[#55534D] mt-1">
                Firma de Autor
              </div>
            </div>

            <div
              aria-hidden="true"
              className="w-14 h-14 rounded-full bg-gradient-to-b from-[#2F3338] to-[#1A1C1F] border-2 border-[#6E7378] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_10px_rgba(0,0,0,0.45)] flex items-center justify-center shrink-0"
            >
              <div className="w-11 h-11 rounded-full border border-[#D4A373]/70 flex flex-col items-center justify-center text-center">
                <span className="font-display text-[9px] font-bold tracking-[0.14em] text-[#F5F5F3] leading-none">
                  DINKY
                </span>
                <span className="text-[7px] font-mono text-[#D4A373] mt-0.5 leading-none">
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
