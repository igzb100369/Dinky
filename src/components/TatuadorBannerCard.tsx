import React, { useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';
import { Check, ExternalLink, Instagram, MapPin, X } from 'lucide-react';
import { type PerfilInvitacion } from '../types/dinky';
import {
  clasesBadgeEstadoLaboral,
  colorPuntoEstadoLaboral,
  obtenerMetaEstadoLaboral,
  RelojVisualCompacto,
} from './RelojVisualCompacto';

interface TatuadorBannerCardProps {
  perfil?: PerfilInvitacion | null;
  nombreFallback: string;
  estudioFallback?: string;
  instagramFallback?: string;
  ubicacionFallback?: string;
  /** Arquetipo revelado o agendado para priorizar las fotos del portafolio asociadas. */
  arquetipo?: string;
  /** Estilo recomendado para reforzar la etiqueta contextual del portafolio. */
  estiloRecomendado?: string;
  /** Variante oscura para la revelación de arquetipo o clara para pantallas en papel. */
  tema?: 'oscuro' | 'papel';
}

function normalizarInstagramUrl(valor: string): string {
  const limpio = valor.trim();
  if (!limpio) return '';
  if (/^https?:\/\/[^\s]+$/i.test(limpio)) return limpio;
  const usuario = limpio.replace(/^@+/, '').replace(/[^a-zA-Z0-9._]/g, '');
  return usuario ? `https://instagram.com/${usuario}` : '';
}

function normalizarUrlSegura(valor?: string): string {
  const limpio = (valor ?? '').trim();
  if (!limpio) return '';
  if (/^https?:\/\/[^\s]+$/i.test(limpio)) return limpio;
  return '';
}

function formatearHandleInstagram(valor: string): string {
  const limpio = valor.trim();
  if (!limpio) return '';
  if (/^https?:\/\//i.test(limpio)) {
    try {
      const u = new URL(limpio);
      const seg = u.pathname.replace(/^\/+|\/+$/g, '').split('/')[0];
      return seg ? `@${seg}` : 'Instagram';
    } catch {
      return 'Instagram';
    }
  }
  return limpio.startsWith('@') ? limpio : `@${limpio}`;
}

export const TatuadorBannerCard: React.FC<TatuadorBannerCardProps> = ({
  perfil,
  nombreFallback,
  estudioFallback = BRAND_CONFIG.nombreEstudio,
  instagramFallback = '',
  ubicacionFallback = '',
  arquetipo = '',
  estiloRecomendado = '',
  tema = 'oscuro',
}) => {
  const [fotoAmpliada, setFotoAmpliada] = useState<string | null>(null);
  const [mostrarTodasFotos, setMostrarTodasFotos] = useState(false);

  const nombre = perfil?.Nombre_publico?.trim() || nombreFallback;
  const estudio = perfil?.Nombre_estudio?.trim() || estudioFallback;
  const instagramRaw = (perfil?.Instagram || instagramFallback || '').trim();
  const instagramUrl = normalizarInstagramUrl(instagramRaw);
  const instagramLabel = formatearHandleInstagram(instagramRaw);
  const portafolioUrl = normalizarUrlSegura(perfil?.Portafolio_url);
  const especialidad = (perfil?.Especialidad_publica ?? '').trim();
  const bio = (perfil?.Bio_publica ?? '').trim();
  const ubicacion = (perfil?.Ubicacion_publica || ubicacionFallback || '').trim();
  const estilosTrabaja = Array.isArray(perfil?.Estilos_trabaja)
    ? perfil.Estilos_trabaja.filter((s) => typeof s === 'string' && s.trim())
    : [];
  const estilosNoTrabaja = Array.isArray(perfil?.Estilos_no_trabaja)
    ? perfil.Estilos_no_trabaja.filter((s) => typeof s === 'string' && s.trim())
    : [];
  const modalidadesServicio = Array.isArray(perfil?.Modalidades_servicio)
    ? perfil.Modalidades_servicio.filter((m) => typeof m === 'string' && m.trim())
    : [];
  const condicionesPublicas = (perfil?.Condiciones_publicas ?? '').trim();

  const itemsPortafolio = Array.isArray(perfil?.Fotos_portafolio)
    ? perfil.Fotos_portafolio.map((src, idx) => ({
        src,
        etiqueta: (perfil?.Etiquetas_portafolio?.[idx] ?? 'General').trim() || 'General',
      }))
        .filter((it) => typeof it.src === 'string' && it.src.startsWith('data:image/'))
        .slice(0, 4)
    : [];

  const arqObjetivo = arquetipo.trim().toLowerCase();
  const hayArquetipoObjetivo = Boolean(arqObjetivo && arqObjetivo !== 'no definido');
  const coincidentes = hayArquetipoObjetivo
    ? itemsPortafolio.filter((it) => it.etiqueta.toLowerCase() === arqObjetivo)
    : [];
  const hayCoincidenciaExacta = coincidentes.length > 0;
  const fotosVisibles =
    hayCoincidenciaExacta && !mostrarTodasFotos ? coincidentes : itemsPortafolio;
  const fotos = itemsPortafolio;

  const tieneReloj = Boolean(perfil?.Hora_inicio && perfil?.Hora_fin);
  const estadoLaboral = perfil?.Estado_laboral;
  const metaEstado = obtenerMetaEstadoLaboral(estadoLaboral);

  const tieneContenido = Boolean(
    instagramUrl ||
      portafolioUrl ||
      especialidad ||
      bio ||
      ubicacion ||
      estilosTrabaja.length > 0 ||
      estilosNoTrabaja.length > 0 ||
      modalidadesServicio.length > 0 ||
      condicionesPublicas ||
      fotos.length > 0 ||
      tieneReloj ||
      estadoLaboral,
  );
  if (!tieneContenido) return null;

  const esOscuro = tema === 'oscuro';

  return (
    <div
      className={`rounded-[4px] border p-4 sm:p-5 space-y-3.5 text-left ${
        esOscuro
          ? 'bg-[#141517]/90 border-white/15 text-[#F4F1EA]'
          : 'dinky-paper-inset border-[#181818]/15 text-[#181818]'
      }`}
    >
      {/* Encabezado "Conoce a tu tatuador" + estado en vivo */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className={`text-[10px] font-heading uppercase tracking-[0.16em] ${
            esOscuro ? 'text-[#D4A373]' : 'text-[#9E2A2B]'
          }`}
        >
          Conoce a tu tatuador
        </div>
        {estadoLaboral && (
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[3px] border text-[10px] font-semibold ${clasesBadgeEstadoLaboral(
              estadoLaboral,
              tema,
            )}`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${colorPuntoEstadoLaboral(estadoLaboral)}`}
              aria-hidden="true"
            />
            {metaEstado.etiqueta}
          </span>
        )}
      </div>

      {/* Fotos del portafolio exactamente debajo de "Conoce a tu tatuador" */}
      {fotosVisibles.length > 0 && (
        <div className="space-y-2">
          {hayArquetipoObjetivo && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span
                className={
                  hayCoincidenciaExacta
                    ? esOscuro
                      ? 'text-[#D4A373] font-medium'
                      : 'text-[#9E2A2B] font-medium'
                    : esOscuro
                      ? 'text-[#B8BCC2]'
                      : 'text-[#55534D]'
                }
              >
                {hayCoincidenciaExacta
                  ? `Trabajos de ${arquetipo}${estiloRecomendado ? ` · ${estiloRecomendado}` : ''}`
                  : `Referencia general del artista${estiloRecomendado ? ` · Estilo sugerido: ${estiloRecomendado}` : ''}`}
              </span>
              {hayCoincidenciaExacta && itemsPortafolio.length > coincidentes.length && (
                <button
                  type="button"
                  onClick={() => setMostrarTodasFotos((prev) => !prev)}
                  className={`underline font-medium ${
                    esOscuro ? 'text-[#F4F1EA]/80 hover:text-white' : 'text-[#181818] hover:text-[#9E2A2B]'
                  }`}
                >
                  {mostrarTodasFotos
                    ? `Ver solo ${arquetipo}`
                    : `Ver todo el portafolio (${itemsPortafolio.length})`}
                </button>
              )}
            </div>
          )}

          <div
            className={`grid gap-2 ${
              fotosVisibles.length === 1
                ? 'grid-cols-1 max-w-xs'
                : fotosVisibles.length === 2
                  ? 'grid-cols-2'
                  : 'grid-cols-2 sm:grid-cols-4'
            }`}
          >
            {fotosVisibles.map((item, idx) => (
              <button
                key={`${item.etiqueta}-${idx}`}
                type="button"
                onClick={() => setFotoAmpliada(item.src)}
                className={`group relative aspect-square overflow-hidden rounded-[4px] border focus:outline-none focus:ring-2 focus:ring-[#D4A373] ${
                  esOscuro
                    ? 'border-white/15 bg-black/20'
                    : 'border-[#181818]/15 bg-[#EFECE3]'
                }`}
                aria-label={`Ampliar trabajo ${item.etiqueta} ${idx + 1} de ${nombre}`}
              >
                <img
                  src={item.src}
                  alt={`Trabajo ${item.etiqueta} de ${nombre}`}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {item.etiqueta && item.etiqueta !== 'General' && (
                  <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-[2px] bg-black/70 text-[9px] font-semibold tracking-wide text-[#F4F1EA] uppercase">
                    {item.etiqueta}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Nombre, especialidad, ubicación, bio y enlaces */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pt-1">
        <div className="space-y-1 min-w-0">
          <div
            className={`text-sm sm:text-base font-semibold leading-snug ${
              esOscuro ? 'text-[#F5F5F3]' : 'text-[#181818]'
            }`}
          >
            {nombre}
            {estudio && estudio.toLowerCase() !== nombre.toLowerCase() && (
              <span
                className={`font-normal text-xs ml-1.5 ${
                  esOscuro ? 'text-[#B8BCC2]' : 'text-[#55534D]'
                }`}
              >
                · {estudio}
              </span>
            )}
          </div>
          {especialidad && (
            <div
              className={`text-xs font-medium ${
                esOscuro ? 'text-[#D4A373]' : 'text-[#9E2A2B]'
              }`}
            >
              Especialidad: {especialidad}
            </div>
          )}
          {ubicacion && (
            <div
              className={`inline-flex items-center gap-1 text-xs ${
                esOscuro ? 'text-[#B8BCC2]' : 'text-[#55534D]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{ubicacion}</span>
            </div>
          )}
          {bio && (
            <p
              className={`text-xs leading-relaxed pt-0.5 max-w-xl ${
                esOscuro ? 'text-[#E6DEC8]/90' : 'text-[#3A3832]'
              }`}
            >
              {bio}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {instagramUrl && (
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`px-3 py-1.5 rounded-[4px] border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                esOscuro
                  ? 'border-white/25 bg-white/10 hover:bg-white/20 text-[#F5F5F3]'
                  : 'border-[#181818]/20 bg-white hover:bg-[#F4F1EA] text-[#181818]'
              }`}
            >
              <Instagram className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {instagramLabel || 'Instagram'}
            </a>
          )}
          {portafolioUrl && (
            <a
              href={portafolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`px-3 py-1.5 rounded-[4px] border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                esOscuro
                  ? 'border-[#D4A373]/45 bg-[#D4A373]/15 hover:bg-[#D4A373]/25 text-[#F4E6D0]'
                  : 'border-[#9E2A2B]/30 bg-[#FAF0EE] hover:bg-[#F5E1DC] text-[#9E2A2B]'
              }`}
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Ver portafolio
            </a>
          )}
        </div>
      </div>

      {/* Checklist de estilos que sí trabaja y no trabaja */}
      {(estilosTrabaja.length > 0 || estilosNoTrabaja.length > 0) && (
        <div
          className={`pt-3 border-t space-y-2 ${
            esOscuro ? 'border-white/10' : 'border-[#181818]/12'
          }`}
        >
          {estilosTrabaja.length > 0 && (
            <div className="space-y-1">
              <div
                className={`text-[10px] font-heading uppercase tracking-[0.14em] ${
                  esOscuro ? 'text-[#86EFAC]' : 'text-[#166534]'
                }`}
              >
                Estilos que trabaja
              </div>
              <div className="flex flex-wrap gap-1.5">
                {estilosTrabaja.map((est) => (
                  <span
                    key={est}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border text-[11px] font-medium ${
                      esOscuro
                        ? 'border-[#4ADE80]/30 bg-[#14532D]/40 text-[#DCFCE7]'
                        : 'border-[#166534]/25 bg-[#F0FDF4] text-[#166534]'
                    }`}
                  >
                    <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                    {est}
                  </span>
                ))}
              </div>
            </div>
          )}

          {estilosNoTrabaja.length > 0 && (
            <div className="space-y-1">
              <div
                className={`text-[10px] font-heading uppercase tracking-[0.14em] ${
                  esOscuro ? 'text-[#B8BCC2]' : 'text-[#55534D]'
                }`}
              >
                No realiza
              </div>
              <div className="flex flex-wrap gap-1.5">
                {estilosNoTrabaja.map((est) => (
                  <span
                    key={est}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border text-[11px] ${
                      esOscuro
                        ? 'border-white/15 bg-white/5 text-[#B8BCC2] line-through decoration-white/30'
                        : 'border-[#181818]/15 bg-[#EFECE3] text-[#55534D] line-through decoration-[#181818]/30'
                    }`}
                  >
                    <X className="w-3 h-3 shrink-0" aria-hidden="true" />
                    {est}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modalidades de servicio y condiciones del tatuador */}
      {(modalidadesServicio.length > 0 || condicionesPublicas) && (
        <div
          className={`pt-3 border-t space-y-2 ${
            esOscuro ? 'border-white/10' : 'border-[#181818]/12'
          }`}
        >
          <div
            className={`text-[10px] font-heading uppercase tracking-[0.14em] ${
              esOscuro ? 'text-[#D4A373]' : 'text-[#9E2A2B]'
            }`}
          >
            Modalidad y condiciones de servicio
          </div>
          {modalidadesServicio.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {modalidadesServicio.map((mod) => (
                <li
                  key={mod}
                  className={`px-2 py-0.5 rounded-[3px] border text-[11px] font-medium ${
                    esOscuro
                      ? 'border-[#D4A373]/30 bg-[#D4A373]/10 text-[#F4E6D0]'
                      : 'border-[#181818]/15 bg-white text-[#181818]'
                  }`}
                >
                  {mod}
                </li>
              ))}
            </ul>
          )}
          {condicionesPublicas && (
            <p
              className={`text-xs leading-relaxed ${
                esOscuro ? 'text-[#E6DEC8]/85' : 'text-[#3A3832]'
              }`}
            >
              {condicionesPublicas}
            </p>
          )}
        </div>
      )}

      {/* El mismo reloj visual unificado para el invitado */}
      {tieneReloj && (
        <RelojVisualCompacto
          diasActivos={perfil?.Dias_activos ?? [0, 1, 2, 3, 4, 5]}
          horaInicio={perfil?.Hora_inicio || '10:00'}
          horaFin={perfil?.Hora_fin || '18:00'}
          estadoLaboral={estadoLaboral ?? 'activo'}
          tema={tema}
          size={78}
        />
      )}

      {fotoAmpliada && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Vista ampliada de trabajo de ${nombre}`}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setFotoAmpliada(null)}
        >
          <div
            className="relative max-w-2xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setFotoAmpliada(null)}
              aria-label="Cerrar imagen"
              className="absolute -top-10 right-0 p-1.5 text-white/90 hover:text-white rounded"
            >
              <X className="w-6 h-6" aria-hidden="true" />
            </button>
            <img
              src={fotoAmpliada}
              alt={`Trabajo ampliado de ${nombre}`}
              className="w-full max-h-[80vh] object-contain rounded-[4px] border border-white/20 bg-[#141517]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
