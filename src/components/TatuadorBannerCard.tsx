import React, { useEffect, useState } from 'react';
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

  useEffect(() => {
    if (!fotoAmpliada) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFotoAmpliada(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fotoAmpliada]);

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
          ? 'bg-[var(--color-fondo-oscuro)]/90 border-white/15 text-[var(--color-papel-claro)]'
          : 'dinky-paper-inset border-[var(--color-texto-oscuro)]/15 text-[var(--color-texto-oscuro)]'
      }`}
    >
      {/* Encabezado "Conoce a tu tatuador" + estado en vivo */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className={`text-[10px] font-heading uppercase tracking-[0.16em] ${
            esOscuro ? 'text-[var(--color-acento)]' : 'text-[var(--color-acento-secundario)]'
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
                      ? 'text-[var(--color-acento)] font-medium'
                      : 'text-[var(--color-acento-secundario)] font-medium'
                    : esOscuro
                      ? 'text-[var(--color-texto-claro-suave)]'
                      : 'text-[var(--color-texto-oscuro-suave)]'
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
                    esOscuro ? 'text-[var(--color-papel-claro)]/80 hover:text-white' : 'text-[var(--color-texto-oscuro)] hover:text-[var(--color-acento-secundario)]'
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
                className={`group relative aspect-square overflow-hidden rounded-[4px] border focus:outline-none focus:ring-2 focus:ring-[var(--color-acento)] ${
                  esOscuro
                    ? 'border-white/15 bg-black/20'
                    : 'border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-crema)]'
                }`}
                aria-label={`Ampliar trabajo ${item.etiqueta} ${idx + 1} de ${nombre}`}
              >
                <img
                  src={item.src}
                  alt={`Trabajo ${item.etiqueta} de ${nombre}`}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {item.etiqueta && item.etiqueta !== 'General' && (
                  <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-[2px] bg-black/70 text-[9px] font-semibold tracking-wide text-[var(--color-papel-claro)] uppercase">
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
              esOscuro ? 'text-[var(--color-texto-claro)]' : 'text-[var(--color-texto-oscuro)]'
            }`}
          >
            {nombre}
            {estudio && estudio.toLowerCase() !== nombre.toLowerCase() && (
              <span
                className={`font-normal text-xs ml-1.5 ${
                  esOscuro ? 'text-[var(--color-texto-claro-suave)]' : 'text-[var(--color-texto-oscuro-suave)]'
                }`}
              >
                · {estudio}
              </span>
            )}
          </div>
          {especialidad && (
            <div
              className={`text-xs font-medium ${
                esOscuro ? 'text-[var(--color-acento)]' : 'text-[var(--color-acento-secundario)]'
              }`}
            >
              Especialidad: {especialidad}
            </div>
          )}
          {ubicacion && (
            <div
              className={`inline-flex items-center gap-1 text-xs ${
                esOscuro ? 'text-[var(--color-texto-claro-suave)]' : 'text-[var(--color-texto-oscuro-suave)]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{ubicacion}</span>
            </div>
          )}
          {bio && (
            <p
              className={`text-xs leading-relaxed pt-0.5 max-w-xl ${
                esOscuro ? 'text-[var(--color-papel)]/90' : 'text-[var(--color-borde-oscuro)]'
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
                  ? 'border-white/25 bg-white/10 hover:bg-white/20 text-[var(--color-texto-claro)]'
                  : 'border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro)]'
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
                  ? 'border-[var(--color-acento)]/45 bg-[var(--color-acento)]/15 hover:bg-[var(--color-acento)]/25 text-[var(--color-acento-suave)]'
                  : 'border-[var(--color-acento-secundario)]/30 bg-[var(--color-acento-secundario-fondo)] hover:bg-[var(--color-acento-secundario-fondo)] text-[var(--color-acento-secundario)]'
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
            esOscuro ? 'border-white/10' : 'border-[var(--color-texto-oscuro)]/12'
          }`}
        >
          {estilosTrabaja.length > 0 && (
            <div className="space-y-1">
              <div
                className={`text-[10px] font-heading uppercase tracking-[0.14em] ${
                  esOscuro ? 'text-[var(--color-exito-claro)]' : 'text-[var(--color-exito)]'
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
                        ? 'border-[var(--color-exito-claro)]/30 bg-[var(--color-exito-oscuro)]/40 text-[var(--color-exito-borde)]'
                        : 'border-[var(--color-exito)]/25 bg-[var(--color-exito-fondo)] text-[var(--color-exito)]'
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
                  esOscuro ? 'text-[var(--color-texto-claro-suave)]' : 'text-[var(--color-texto-oscuro-suave)]'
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
                        ? 'border-white/15 bg-white/5 text-[var(--color-texto-claro-suave)] line-through decoration-white/30'
                        : 'border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-crema)] text-[var(--color-texto-oscuro-suave)] line-through decoration-[var(--color-texto-oscuro)]/30'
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
            esOscuro ? 'border-white/10' : 'border-[var(--color-texto-oscuro)]/12'
          }`}
        >
          <div
            className={`text-[10px] font-heading uppercase tracking-[0.14em] ${
              esOscuro ? 'text-[var(--color-acento)]' : 'text-[var(--color-acento-secundario)]'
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
                      ? 'border-[var(--color-acento)]/30 bg-[var(--color-acento)]/10 text-[var(--color-acento-suave)]'
                      : 'border-[var(--color-texto-oscuro)]/15 bg-white text-[var(--color-texto-oscuro)]'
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
                esOscuro ? 'text-[var(--color-papel)]/85' : 'text-[var(--color-borde-oscuro)]'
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
              className="absolute -top-11 right-0 p-1.5 min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-white/90 hover:text-white rounded"
            >
              <X className="w-6 h-6" aria-hidden="true" />
            </button>
            <img
              src={fotoAmpliada}
              alt={`Trabajo ampliado de ${nombre}`}
              className="w-full max-h-[80vh] object-contain rounded-[4px] border border-white/20 bg-[var(--color-fondo-oscuro)]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
