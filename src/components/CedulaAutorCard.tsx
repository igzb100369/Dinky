import React from 'react';
import { Download, Printer } from 'lucide-react';
import { obtenerPerfilArquetipo } from '../engine/archetypeEngine';
import { Cliente, PerfilEstudio, Sesion } from '../types/dinky';
import { obtenerFraseSecundariaArquetipo } from '../utils/narrativaRitual';
import { construirLineasSelloEstudio } from '../utils/perfilEstudioHelpers';

interface CedulaAutorCardProps {
  sesion: Sesion;
  cliente: Cliente | null;
  perfilEstudio?: PerfilEstudio | null;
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
}) => {
  const nombreCliente = cliente?.Nombre || sesion.Correo_cliente;
  const esNoDefinido = !sesion.Arquetipo || sesion.Arquetipo === 'No definido';
  const perfil = obtenerPerfilArquetipo(sesion.Arquetipo);
  const fraseSecundaria = obtenerFraseSecundariaArquetipo(sesion.Arquetipo);
  const selloEstudio = construirLineasSelloEstudio(perfilEstudio);
  const consistenciaDisplay = sesion.Consistencia
    ? typeof sesion.Consistencia_puntaje === 'number'
      ? `${sesion.Consistencia} (${sesion.Consistencia_puntaje}/6)`
      : sesion.Consistencia
    : '—';

  const handleImprimir = () => {
    window.print();
  };

  const handleDescargarPng = () => {
    const canvas = document.createElement('canvas');
    const baseHeight = perfil ? 1020 : 860;
    canvas.width = 1200;
    canvas.height = baseHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lineasSecundaria: string[] = [];
    if (fraseSecundaria) {
      ctx.font = 'italic 18px serif';
      lineasSecundaria = envolverTexto(ctx, fraseSecundaria, 1000).slice(0, 3);
    }
    const extraFraseSecundaria =
      lineasSecundaria.length > 0 ? 22 + lineasSecundaria.length * 26 : 0;
    const extraSelloEstudio =
      96 +
      (selloEstudio.contacto ? 24 : 0) +
      (selloEstudio.ubicacion ? 24 : 0);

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
            { texto: linea1, x: 96 + etiquetaAncho, y: 294 },
            { texto: linea2, x: 96, y: 316 },
          ];
        } else {
          lineasNombreV = [{ texto: linea2, x: 96, y: 316 }];
        }
        offsetExtra = 22;
      } else if (linea1) {
        lineasNombreV = [{ texto: linea1, x: 96 + etiquetaAncho, y: 294 }];
      }
    }

    canvas.height = baseHeight + offsetExtra + extraFraseSecundaria + extraSelloEstudio;

    // Fondo papel cálido y marco sutil
    ctx.fillStyle = '#FAF9F6';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(48, 48, 1104, canvas.height - 96);
    ctx.strokeStyle = '#141413';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, 1104, canvas.height - 96);

    // Encabezado
    ctx.fillStyle = '#141413';
    ctx.font = '700 32px sans-serif';
    ctx.fillText('DINKY', 96, 120);

    ctx.fillStyle = '#5C5B57';
    ctx.font = '500 18px sans-serif';
    ctx.fillText('Cédula de Autor · Diagnóstico de Sesión', 96, 152);

    ctx.fillStyle = '#5C5B57';
    ctx.font = '500 16px monospace';
    const meta = `${sesion.ID_sesion} · ${sesion.Fecha_sesión || 'Sin fecha'}`;
    const metaWidth = ctx.measureText(meta).width;
    ctx.fillText(meta, 1104 - metaWidth, 120);

    // Línea divisoria
    ctx.strokeStyle = '#E5E3DD';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(96, 180);
    ctx.lineTo(1104, 180);
    ctx.stroke();

    // Cliente y Arquetipo
    ctx.fillStyle = '#5C5B57';
    ctx.font = '500 16px sans-serif';
    ctx.fillText('Cliente', 96, 230);

    ctx.fillStyle = '#141413';
    ctx.font = '600 28px sans-serif';
    ctx.fillText(nombreCliente, 96, 266);

    if (sesion.Nombre_V) {
      ctx.fillStyle = '#5C5B57';
      ctx.font = '500 16px sans-serif';
      ctx.fillText('Figura verbalizada: ', 96, 294);

      ctx.fillStyle = '#141413';
      ctx.font = '600 16px sans-serif';
      for (const linea of lineasNombreV) {
        ctx.fillText(linea.texto, linea.x, linea.y);
      }
    }

    ctx.fillStyle = '#5C5B57';
    ctx.font = '500 16px sans-serif';
    ctx.fillText('Arquetipo', 96, 326 + offsetExtra);

    ctx.fillStyle = '#9E2A2B';
    ctx.font = '700 48px sans-serif';
    ctx.fillText(sesion.Arquetipo || 'No definido', 96, 380 + offsetExtra);

    if (perfil) {
      ctx.fillStyle = '#5C5B57';
      ctx.font = '500 15px sans-serif';
      const etapaEtiqueta = 'Etapa del proceso';
      const etapaEtiquetaW = ctx.measureText(etapaEtiqueta).width;
      ctx.fillText(etapaEtiqueta, 1104 - etapaEtiquetaW, 336 + offsetExtra);

      ctx.fillStyle = '#141413';
      ctx.font = '600 22px sans-serif';
      const etapaW = ctx.measureText(perfil.Etapa_proceso).width;
      ctx.fillText(perfil.Etapa_proceso, 1104 - etapaW, 370 + offsetExtra);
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
    let y = 450 + offsetExtra;
    const colW = 336;
    campos.forEach(([etiqueta, valor], idx) => {
      if (idx === 3) {
        x = 96;
        y += 96;
      }
      ctx.fillStyle = '#5C5B57';
      ctx.font = '500 15px sans-serif';
      ctx.fillText(etiqueta, x, y);

      ctx.fillStyle = '#141413';
      ctx.font = '600 22px sans-serif';
      ctx.fillText(valor, x, y + 32);
      x += colW;
    });

    let cursorY = 636 + offsetExtra;

    if (perfil) {
      ctx.strokeStyle = '#E5E3DD';
      ctx.beginPath();
      ctx.moveTo(96, cursorY);
      ctx.lineTo(1104, cursorY);
      ctx.stroke();

      ctx.fillStyle = '#5C5B57';
      ctx.font = '500 15px sans-serif';
      ctx.fillText('Respuesta social', 96, cursorY + 38);

      ctx.fillStyle = '#141413';
      ctx.font = '500 20px sans-serif';
      const lineasSocial = envolverTexto(ctx, perfil.Respuesta_social, 1000);
      lineasSocial.slice(0, 3).forEach((linea, idx) => {
        ctx.fillText(linea, 96, cursorY + 72 + idx * 30);
      });

      cursorY += 160;
    }

    // Frase de autor
    ctx.strokeStyle = '#E5E3DD';
    ctx.beginPath();
    ctx.moveTo(96, cursorY);
    ctx.lineTo(1104, cursorY);
    ctx.stroke();

    ctx.fillStyle = '#5C5B57';
    ctx.font = '500 15px sans-serif';
    ctx.fillText('Frase de autor', 96, cursorY + 40);

    ctx.fillStyle = '#141413';
    ctx.font = 'italic 22px serif';
    const frase = sesion.Frase_autor || 'Sin diagnóstico calculado.';
    const lineas = envolverTexto(ctx, frase, 1000);
    const lineasPrincipales = lineas.slice(0, 3);
    lineasPrincipales.forEach((linea, idx) => {
      ctx.fillText(linea, 96, cursorY + 78 + idx * 32);
    });

    if (lineasSecundaria.length > 0) {
      const secundariaY = cursorY + 78 + lineasPrincipales.length * 32 + 12;
      ctx.fillStyle = '#5C5B57';
      ctx.font = 'italic 18px serif';
      lineasSecundaria.forEach((linea, idx) => {
        ctx.fillText(linea, 96, secundariaY + idx * 26);
      });
    }

    // Sello del estudio
    const selloBaseY =
      cursorY + 78 + lineasPrincipales.length * 32 + extraFraseSecundaria + 28;
    ctx.strokeStyle = '#E5E3DD';
    ctx.beginPath();
    ctx.moveTo(96, selloBaseY);
    ctx.lineTo(1104, selloBaseY);
    ctx.stroke();

    ctx.fillStyle = '#5C5B57';
    ctx.font = '600 13px sans-serif';
    ctx.fillText('SELLO DEL ESTUDIO', 96, selloBaseY + 32);

    ctx.fillStyle = '#141413';
    ctx.font = '600 18px sans-serif';
    ctx.fillText(selloEstudio.titulo, 96, selloBaseY + 60);

    let selloCursorY = selloBaseY + 84;
    if (selloEstudio.contacto) {
      ctx.fillStyle = '#5C5B57';
      ctx.font = '500 14px sans-serif';
      ctx.fillText(selloEstudio.contacto, 96, selloCursorY);
      selloCursorY += 24;
    }
    if (selloEstudio.ubicacion) {
      ctx.fillStyle = '#5C5B57';
      ctx.font = '500 14px sans-serif';
      ctx.fillText(selloEstudio.ubicacion, 96, selloCursorY);
    }

    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `DINKY-Cedula-${sesion.ID_sesion}.png`;
    link.click();
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#141413]">
            Cédula de Autor
          </h3>
          <p className="text-xs text-[#5C5B57]">
            Documento visual del diagnóstico listo para imprimir o descargar.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleImprimir}
            className="px-3.5 py-2 border border-[#E5E3DD] bg-white text-xs font-medium text-[#141413] rounded-lg hover:bg-[#FAF9F6] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Imprimir cédula
          </button>
          <button
            type="button"
            onClick={handleDescargarPng}
            className="px-3.5 py-2 bg-[#141413] text-white text-xs font-medium rounded-lg hover:bg-[#2B2B29] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Descargar imagen
          </button>
        </div>
      </div>

      <article className="cedula-imprimible bg-white border border-[#141413] rounded-xl p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-[#E5E3DD] pb-5">
          <div>
            <div className="font-display text-2xl font-bold tracking-tight text-[#141413]">
              DINKY
            </div>
            <div className="text-xs text-[#5C5B57] mt-0.5">
              Cédula de Autor · Estudio de Tatuajes
            </div>
          </div>
          <div className="text-left sm:text-right font-mono text-xs text-[#5C5B57] tabular-nums">
            <div>{sesion.ID_sesion}</div>
            <div>{sesion.Fecha_sesión || 'Fecha por definir'}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
          <div>
            <div className="text-xs text-[#5C5B57]">Cliente</div>
            <div className="text-xl font-semibold text-[#141413] mt-0.5">
              {nombreCliente}
            </div>
            {sesion.Nombre_V && (
              <div className="text-xs text-[#5C5B57] mt-1">
                Figura verbalizada: <span className="text-[#141413] font-medium">{sesion.Nombre_V}</span>
              </div>
            )}
          </div>

          <div className="md:text-right">
            <div className="text-xs text-[#5C5B57]">Arquetipo</div>
            <div
              className={`text-3xl font-bold tracking-tight mt-0.5 ${
                esNoDefinido ? 'text-[#5C5B57]' : 'text-[#9E2A2B]'
              }`}
            >
              {sesion.Arquetipo || 'No definido'}
            </div>
            {perfil && (
              <div className="text-xs text-[#5C5B57] mt-1">
                Etapa del proceso:{' '}
                <span className="text-[#141413] font-semibold">
                  {perfil.Etapa_proceso}
                </span>
              </div>
            )}
          </div>
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-4 border-t border-[#E5E3DD]">
          <div>
            <dt className="text-xs text-[#5C5B57]">Consistencia</dt>
            <dd className="text-sm font-semibold text-[#141413] mt-1">
              {consistenciaDisplay}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#5C5B57]">Estilo recomendado</dt>
            <dd className="text-sm font-semibold text-[#141413] mt-1">
              {sesion.Estilo_recomendado || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#5C5B57]">Tamaño recomendado</dt>
            <dd className="text-sm font-mono font-semibold tabular-nums text-[#141413] mt-1">
              {sesion.Tamaño_recomendado || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#5C5B57]">Sesiones recomendadas</dt>
            <dd className="text-sm font-mono font-semibold tabular-nums text-[#141413] mt-1">
              {sesion.Sesiones_recomendadas || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#5C5B57]">Presupuesto estimado</dt>
            <dd className="text-sm font-mono font-semibold tabular-nums text-[#9E2A2B] mt-1">
              {sesion.Presupuesto_estimado || '—'}
            </dd>
          </div>
        </dl>

        {perfil && (
          <div className="pt-5 border-t border-[#E5E3DD] grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div className="text-xs text-[#5C5B57] mb-1">Etapa del proceso</div>
              <p className="text-sm font-semibold text-[#141413]">
                {perfil.Etapa_proceso}
              </p>
            </div>
            <div className="md:col-span-2">
              <div className="text-xs text-[#5C5B57] mb-1">Respuesta social</div>
              <p className="text-sm text-[#141413] leading-relaxed">
                {perfil.Respuesta_social}
              </p>
            </div>
          </div>
        )}

        <div className="pt-5 border-t border-[#E5E3DD]">
          <div className="text-xs text-[#5C5B57] mb-1.5">Frase de autor</div>
          <p className="text-base italic text-[#141413] leading-relaxed">
            {sesion.Frase_autor || 'Completa los 4 bloques del ritual para generar la frase de autor.'}
          </p>
          {fraseSecundaria && (
            <p className="text-sm italic text-[#5C5B57] leading-relaxed mt-2">
              {fraseSecundaria}
            </p>
          )}
        </div>

        <footer className="pt-5 border-t border-[#E5E3DD] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#5C5B57]">
          <div>
            <div className="uppercase tracking-wider text-[10px] font-semibold text-[#5C5B57]">
              Sello del estudio
            </div>
            <div className="text-sm font-semibold text-[#141413] mt-0.5">
              {selloEstudio.titulo}
            </div>
          </div>
          <div className="sm:text-right space-y-0.5">
            {selloEstudio.contacto && <div>{selloEstudio.contacto}</div>}
            {selloEstudio.ubicacion && <div>{selloEstudio.ubicacion}</div>}
          </div>
        </footer>
      </article>
    </div>
  );
};
