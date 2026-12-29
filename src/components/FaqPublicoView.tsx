import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  HelpCircle,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '../config/marca';
import { PLANTILLAS_FAQ } from '../config/plantillasFaq';
import {
  type FaqItem,
  listarPreguntasFrecuentes,
  SERVICIOS_ESTUDIO_PRINCIPAL_ID,
} from '../services/dinkyDb';
import { useTranslation } from '../i18n';
import { ClientTopBar } from './ClientTopBar';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';

interface FaqPublicoViewProps {
  onVolverInicio: () => void;
  onIrAAccesoTatuador: () => void;
  ocultarAccesoTatuador?: boolean;
  estudioId?: string;
}

export const FaqPublicoView: React.FC<FaqPublicoViewProps> = ({
  onVolverInicio,
  onIrAAccesoTatuador,
  ocultarAccesoTatuador = false,
  estudioId = SERVICIOS_ESTUDIO_PRINCIPAL_ID,
}) => {
  const { t } = useTranslation();
  const [items, setItems] = useState<FaqItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaActiva, setCategoriaActiva] = useState<string>('');
  const [abiertoId, setAbiertoId] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    void (async () => {
      try {
        const remotos = await listarPreguntasFrecuentes({
          estudioId,
          soloActivas: true,
        });
        if (cancelado) return;
        if (remotos.length > 0) {
          setItems(remotos);
          setAbiertoId(remotos[0].id);
        } else {
          // Respaldo inicial con plantilla base mientras el estudio publica sus propias FAQ
          const fallback: FaqItem[] = PLANTILLAS_FAQ.tatuajes.items.map((p) => ({
            ...p,
            activa: true,
            estudioId,
          }));
          setItems(fallback);
          setAbiertoId(fallback[0]?.id ?? null);
        }
      } catch {
        if (!cancelado) {
          const fallback: FaqItem[] = PLANTILLAS_FAQ.tatuajes.items.map((p) => ({
            ...p,
            activa: true,
            estudioId,
          }));
          setItems(fallback);
          setAbiertoId(fallback[0]?.id ?? null);
        }
      } finally {
        if (!cancelado) setCargando(false);
      }
    })();

    return () => {
      cancelado = true;
    };
  }, [estudioId]);

  const categorias = useMemo(() => {
    const map = new Map<string, string>();
    items.forEach((it) => {
      const cat = it.categoria?.trim();
      if (cat && !map.has(cat.toLowerCase())) {
        map.set(cat.toLowerCase(), cat);
      }
    });
    return Array.from(map.values());
  }, [items]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return items.filter((it) => {
      if (
        categoriaActiva &&
        (it.categoria ?? '').trim().toLowerCase() !== categoriaActiva.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        it.titulo.toLowerCase().includes(q) ||
        it.respuesta.toLowerCase().includes(q) ||
        (it.categoria ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, busqueda, categoriaActiva]);

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-clip dinky-bg-slate text-[var(--color-texto-claro)] flex flex-col">
      <div className="relative z-20">
        <ClientTopBar
          variant="dark"
          onIrInicio={onVolverInicio}
          onIrAAccesoTatuador={onIrAAccesoTatuador}
          ocultarAccesoTatuador={ocultarAccesoTatuador}
          faqActiva
        />
      </div>

      <main className="relative z-10 flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 pt-3 sm:pt-6 pb-10 min-w-0">
        <section className="dinky-paper-sheet p-4 sm:p-8 space-y-5 min-w-0">
          <BinderClip align="right" />

          <div className="border-b border-[var(--color-texto-oscuro)]/18 pb-4 space-y-2">
            <button
              type="button"
              onClick={onVolverInicio}
              className="min-h-[32px] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-acento-secundario)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento-secundario)]"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              {t('common.backToStudio')}
            </button>

            <div className="flex items-center gap-1.5 text-[11px] font-heading uppercase tracking-wider text-[var(--color-acento-secundario)] font-semibold">
              <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{BRAND_CONFIG.nombreCorto}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)] leading-tight">
              {t('faq.public.title')}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--color-texto-oscuro-suave)] leading-relaxed">
              {t('faq.public.subtitle')}
            </p>
          </div>

          {/* Buscador y filtros */}
          <div className="space-y-3">
            <div className="relative">
              <label htmlFor="faq-busqueda-input" className="sr-only">
                {t('faq.public.searchLabel')}
              </label>
              <Search
                className="w-4 h-4 text-[var(--color-texto-oscuro-suave)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="faq-busqueda-input"
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder={t('faq.public.searchPlaceholder')}
                className="dinky-input-paper w-full min-h-[40px] pl-9 pr-9 py-2 text-sm bg-white"
              />
              {busqueda && (
                <button
                  type="button"
                  onClick={() => setBusqueda('')}
                  aria-label={t('faq.public.clearSearch')}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[28px] min-h-[28px] inline-flex items-center justify-center rounded-[4px] text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-acento-secundario)]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {categorias.length > 0 && (
              <div
                role="group"
                aria-label={t('faq.public.filterLabel')}
                className="flex flex-wrap gap-1.5"
              >
                <button
                  type="button"
                  aria-pressed={categoriaActiva === ''}
                  onClick={() => setCategoriaActiva('')}
                  className={`min-h-[32px] px-3 py-1 text-xs font-medium rounded-[4px] border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento-secundario)] ${
                    categoriaActiva === ''
                      ? 'bg-[var(--color-texto-oscuro)] border-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)]'
                      : 'bg-white border-[var(--color-texto-oscuro)]/20 text-[var(--color-texto-oscuro-suave)] hover:border-[var(--color-acento-secundario)] hover:text-[var(--color-texto-oscuro)]'
                  }`}
                >
                  {t('faq.public.allCategories')}
                </button>
                {categorias.map((cat) => {
                  const activa = categoriaActiva.toLowerCase() === cat.toLowerCase();
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={activa}
                      onClick={() => setCategoriaActiva(activa ? '' : cat)}
                      className={`min-h-[32px] px-3 py-1 text-xs font-medium rounded-[4px] border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento-secundario)] ${
                        activa
                          ? 'bg-[var(--color-acento-secundario)] border-[var(--color-acento-secundario)] text-[var(--color-texto-claro)]'
                          : 'bg-white border-[var(--color-texto-oscuro)]/20 text-[var(--color-texto-oscuro-suave)] hover:border-[var(--color-acento-secundario)] hover:text-[var(--color-texto-oscuro)]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Lista / Acordeón accesible */}
          {cargando ? (
            <div className="py-10 text-center text-sm text-[var(--color-texto-oscuro-suave)] inline-flex items-center justify-center gap-2 w-full">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              {t('faq.loading')}
            </div>
          ) : filtrados.length === 0 ? (
            <div className="dinky-paper-inset p-6 text-center space-y-3 rounded-[5px]">
              <p className="text-sm font-medium text-[var(--color-texto-oscuro)]">
                {t('faq.public.noResults')}
              </p>
              <DinkyMotionButton
                type="button"
                onClick={() => {
                  setBusqueda('');
                  setCategoriaActiva('');
                }}
                className="min-h-[36px] px-4 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:border-[var(--color-acento-secundario)]"
              >
                {t('faq.public.resetFilters')}
              </DinkyMotionButton>
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-texto-oscuro)]/15 border border-[var(--color-texto-oscuro)]/18 rounded-[6px] overflow-hidden bg-white">
              {filtrados.map((item) => {
                const abierto = abiertoId === item.id;
                const triggerId = `faq-trigger-${item.id}`;
                const panelId = `faq-panel-${item.id}`;
                return (
                  <div key={item.id}>
                    <h2 className="m-0">
                      <button
                        id={triggerId}
                        type="button"
                        aria-expanded={abierto}
                        aria-controls={panelId}
                        onClick={() => setAbiertoId(abierto ? null : item.id)}
                        className="w-full min-h-[48px] px-4 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-[var(--color-papel-claro)]/70 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--color-acento-secundario)]"
                      >
                        <div className="space-y-0.5 min-w-0">
                          {item.categoria && (
                            <span className="block text-[10px] font-mono uppercase tracking-wider text-[var(--color-tinta-acento)] font-semibold">
                              {item.categoria}
                            </span>
                          )}
                          <span className="font-heading text-sm sm:text-base font-semibold text-[var(--color-texto-oscuro)] leading-snug block break-words">
                            {item.titulo}
                          </span>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 text-[var(--color-acento-secundario)] transition-transform duration-200 ${
                            abierto ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </h2>
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      hidden={!abierto}
                      className="px-4 pb-4 pt-1 bg-[var(--color-papel-claro)]/45 text-xs sm:text-sm text-[var(--color-texto-oscuro)] leading-relaxed whitespace-pre-line break-words"
                    >
                      {item.respuesta}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
