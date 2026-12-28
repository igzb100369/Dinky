import React, { useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import dinkyMesaInicio from '../assets/images/dinky_mesa_inicio_1797789205828.jpg';
import {
  habilitarAudioRitual,
  reproducirNotificacionSonora,
} from '../utils/audioRitual';
import { BRAND_CONFIG } from '../config/marca';
import { useTranslation } from '../i18n';
import { DinkyLogo } from './DinkyLogo';
import { BinderClip } from './DinkyMotifs';
import { LanguageSelector } from './LanguageSelector';

const INTRO_VISTO_KEY = 'dinky_intro_visto_v1';

export function debeMostrarIntroPrimeraVez(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(INTRO_VISTO_KEY) !== 'true';
  } catch {
    return false;
  }
}

export function marcarIntroPrimeraVezVisto(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(INTRO_VISTO_KEY, 'true');
  } catch {
    // Ignorar errores de almacenamiento.
  }
}

interface IntroPrimeraVezOverlayProps {
  onEntrar: () => void;
  onIrATatuador?: () => void;
}

const CARTAS_MUESTRA = [
  { src: '/cartas/reverso.jpg', altKey: 'intro.cardBackAlt' as const, rot: -7, x: -16 },
  { src: '/cartas/0-el-tratado.jpg', altKey: 'intro.cardZeroAlt' as const, rot: 0, x: 0 },
  { src: '/cartas/II.C-espejo.jpg', altKey: 'intro.cardMirrorAlt' as const, rot: 7, x: 16 },
] as const;

export const IntroPrimeraVezOverlay: React.FC<IntroPrimeraVezOverlayProps> = ({
  onEntrar,
  onIrATatuador,
}) => {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        marcarIntroPrimeraVezVisto();
        onEntrar();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onEntrar]);

  const handleComenzar = () => {
    habilitarAudioRitual();
    reproducirNotificacionSonora('arquetipo_listo', { forzar: true });
    marcarIntroPrimeraVezVisto();
    onEntrar();
  };

  const handleIrTatuador = () => {
    if (!onIrATatuador) return;
    habilitarAudioRitual();
    reproducirNotificacionSonora('agendado', { forzar: true });
    marcarIntroPrimeraVezVisto();
    onIrATatuador();
  };

  const handleSaltar = () => {
    marcarIntroPrimeraVezVisto();
    onEntrar();
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dinky-intro-titulo"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{
        opacity: 0,
        transition: { duration: reducedMotion ? 0.15 : 0.4, ease: [0.22, 1, 0.36, 1] },
      }}
      transition={{ duration: reducedMotion ? 0.15 : 0.35 }}
      className="fixed inset-0 z-[70] dinky-bg-slate text-[var(--color-texto-claro)] flex flex-col items-center justify-center px-4 py-6 sm:px-8 overflow-y-auto"
    >
      {/* Enlace superior discreto */}
      <div className="w-full max-w-4xl flex flex-wrap items-center justify-between gap-2 mb-4 sm:mb-5 px-1">
        <span className="font-heading text-[11px] uppercase tracking-[0.2em] text-[var(--color-texto-claro-suave)]">
          {t('intro.eyebrow')}
        </span>
        <div className="flex items-center gap-3">
          <LanguageSelector variant="dark" compact />
          <button
            type="button"
            onClick={handleSaltar}
            className="text-xs text-[var(--color-texto-claro-suave)] hover:text-[var(--color-texto-claro)] underline underline-offset-4 decoration-[var(--color-borde)]/60 hover:decoration-[var(--color-acento)] transition-colors"
          >
            {t('intro.skip')}
          </button>
        </div>
      </div>

      {/* Pliego principal en papel cálido con pinza — identidad real de DINKY */}
      <motion.div
        initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
        transition={{ duration: reducedMotion ? 0.15 : 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-4xl dinky-paper-sheet rounded-[4px] border border-[var(--color-papel-tostado)] p-6 sm:p-10 shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
      >
        <BinderClip align="right" />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-7 md:gap-9 items-center">
          {/* Columna izquierda: bienvenida natural y humana */}
          <div className="md:col-span-7 space-y-5 text-left">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 shrink-0 flex items-center justify-center">
                <DinkyLogo className="w-full h-full object-contain" />
              </div>
              <div>
                <h1
                  id="dinky-intro-titulo"
                  className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-[0.14em] text-[var(--color-texto-oscuro)] leading-none"
                >
                  {BRAND_CONFIG.nombreCorto}
                </h1>
                <p className="font-script text-2xl sm:text-[26px] text-[var(--color-acento-secundario)] leading-none mt-1">
                  {BRAND_CONFIG.subtitulo}
                </p>
              </div>
            </div>

            <div className="h-px w-full bg-[var(--color-papel-tostado)]/80" aria-hidden="true" />

            <div className="space-y-3">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--color-texto-oscuro)] leading-snug">
                {t('intro.headline')}
              </h2>
              <p className="text-sm sm:text-[15px] text-[var(--color-borde-oscuro)] leading-relaxed">
                {t('intro.body')}
              </p>
              <p className="text-xs sm:text-[13px] font-serif italic text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                {t('intro.note')}
              </p>
            </div>

            {/* Acciones principales */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleComenzar}
                className="px-6 py-2.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-sm font-semibold rounded-[4px] shadow-[0_8px_18px_rgba(158,42,43,0.28)] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <span>{t('intro.enterStudio')}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              {onIrATatuador && (
                <button
                  type="button"
                  onClick={handleIrTatuador}
                  className="px-5 py-2.5 border border-[var(--color-texto-apagado)] hover:border-[var(--color-texto-oscuro)] bg-transparent hover:bg-[var(--color-texto-oscuro)]/5 text-[var(--color-superficie-borde)] text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap"
                >
                  {t('intro.imArtist')}
                </button>
              )}
            </div>
          </div>

          {/* Columna derecha: fotografía real de la mesa de trabajo + cartas del estudio */}
          <div className="md:col-span-5 flex flex-col items-center gap-4">
            <motion.figure
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: reducedMotion ? 0.15 : 0.6, delay: reducedMotion ? 0 : 0.12 }}
              className="w-full overflow-hidden rounded-[3px] border border-[var(--color-papel-tostado)] bg-[var(--color-papel-borde)] p-2 shadow-[0_10px_24px_rgba(24,24,24,0.14)]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden rounded-[2px] bg-[var(--color-fondo-elevado)]">
                <img
                  src={dinkyMesaInicio}
                  alt={t('intro.deskAlt', { brand: BRAND_CONFIG.nombreCorto })}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="mt-2 flex items-center justify-between gap-2 text-[11px] font-serif italic text-[var(--color-texto-oscuro-suave)]">
                <span>{t('intro.figureCaption')}</span>
                <span className="font-mono not-italic text-[10px] uppercase tracking-wider text-[var(--color-texto-terciario)]">
                  {t('intro.figureMeta')}
                </span>
              </figcaption>
            </motion.figure>

            {/* Pequeño abanico táctil de cartas reales */}
            <div
              className="hidden sm:flex items-center justify-center h-[88px] w-full relative"
              aria-hidden="true"
            >
              {CARTAS_MUESTRA.map((carta, idx) => (
                <motion.div
                  key={carta.src}
                  initial={
                    reducedMotion
                      ? { opacity: 1, rotate: carta.rot, x: carta.x * 1.4 }
                      : { opacity: 0, rotate: 0, x: 0, y: 8 }
                  }
                  animate={{
                    opacity: 1,
                    rotate: carta.rot,
                    x: carta.x * 1.8,
                    y: idx === 1 ? -4 : 2,
                  }}
                  transition={{
                    duration: reducedMotion ? 0.15 : 0.55,
                    delay: reducedMotion ? 0 : 0.22 + idx * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute w-[54px] h-[82px] rounded-[3px] overflow-hidden border border-[var(--color-tinta-acento-oscuro)]/60 shadow-[0_6px_14px_rgba(24,24,24,0.28)] bg-[var(--color-papel-claro)]"
                  style={{ zIndex: idx === 1 ? 2 : 1 }}
                >
                  <img
                    src={carta.src}
                    alt={t(carta.altKey, { brand: BRAND_CONFIG.nombreCorto })}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
