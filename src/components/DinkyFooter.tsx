import React from 'react';
import { Coins, Heart } from 'lucide-react';
import { BRAND_CONFIG } from '../config/marca';
import { useTranslation } from '../i18n';
import type { PerfilEstudio } from '../types/dinky';
import { DinkyLogo } from './DinkyLogo';
import { LanguageSelector } from './LanguageSelector';

const NOTA_DONACION_DEFAULT =
  'Aporte voluntario de agradecimiento; no otorga funciones ni beneficios dentro de la app.';

export function resolverDatosDonacion(perfil?: Partial<PerfilEstudio> | null) {
  const paypal = (perfil?.paypalUrl ?? '').trim();
  const binance = (perfil?.binanceUrl ?? '').trim();
  const tieneAlgunEnlace = Boolean(paypal || binance);
  const activas = perfil?.donacionesActivas !== false && tieneAlgunEnlace;
  const nota = (perfil?.donacionesNota ?? '').trim();
  return { activas, paypal, binance, nota };
}

interface DinkyFooterProps {
  onAbrirPrivacidad: () => void;
  onAbrirTerminos: () => void;
  conSidebarDesktop?: boolean;
  perfilEstudio?: Partial<PerfilEstudio> | null;
}

export const DinkyFooter: React.FC<DinkyFooterProps> = ({
  onAbrirPrivacidad,
  onAbrirTerminos,
  conSidebarDesktop = false,
  perfilEstudio,
}) => {
  const { t } = useTranslation();
  const anio = new Date().getFullYear();
  const donacion = resolverDatosDonacion(perfilEstudio);
  const notaDonacion = donacion.nota || t('footer.donationNoteDefault') || NOTA_DONACION_DEFAULT;

  return (
    <footer
      className={`no-print w-full bg-[var(--color-fondo-oscuro)] border-t border-[var(--color-borde)]/30 text-[var(--color-texto-claro-suave)] ${
        conSidebarDesktop ? 'md:pl-64' : ''
      }`}
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-5 py-5 sm:py-7 space-y-4 sm:space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <DinkyLogo className="h-10 w-10 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="font-display text-sm font-bold uppercase tracking-[0.16em] text-[var(--color-texto-claro)]">
                  {BRAND_CONFIG.nombreCorto}
                </span>
                <span className="font-script text-lg text-[var(--color-acento)] leading-none">
                  {BRAND_CONFIG.subtitulo}
                </span>
              </div>
              <p className="text-[11px] font-serif italic text-[var(--color-texto-meta)] mt-0.5 leading-relaxed">
                {t('footer.slogan')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <nav
              aria-label={t('footer.legalNavLabel')}
              className="flex flex-wrap items-center gap-x-4 sm:gap-x-5 gap-y-2 text-xs"
            >
              <a
                href="#privacidad"
                onClick={(e) => {
                  e.preventDefault();
                  onAbrirPrivacidad();
                }}
                className="min-h-[24px] inline-flex items-center px-1 rounded-[2px] text-[var(--color-acento)] hover:text-[var(--color-texto-claro)] underline underline-offset-4 decoration-[var(--color-acento)]/60 hover:decoration-[var(--color-texto-claro)]/80 transition-colors whitespace-nowrap"
              >
                {t('footer.privacyPolicy')}
              </a>
              <span className="text-[var(--color-texto-meta)]/60 select-none" aria-hidden="true">
                ·
              </span>
              <a
                href="#terminos"
                onClick={(e) => {
                  e.preventDefault();
                  onAbrirTerminos();
                }}
                className="min-h-[24px] inline-flex items-center px-1 rounded-[2px] text-[var(--color-acento)] hover:text-[var(--color-texto-claro)] underline underline-offset-4 decoration-[var(--color-acento)]/60 hover:decoration-[var(--color-texto-claro)]/80 transition-colors whitespace-nowrap"
              >
                {t('footer.termsOfService')}
              </a>
            </nav>

            <LanguageSelector variant="dark" />
          </div>
        </div>

        {/* Sección de apoyo voluntario */}
        {donacion.activas && (
          <div className="border-t border-white/10 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
            <p className="text-[10px] sm:text-[11px] text-[var(--color-texto-meta)] leading-relaxed">
              {notaDonacion}
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto sm:shrink-0">
              {donacion.paypal && (
                <a
                  href={donacion.paypal}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 sm:py-1.5 rounded-[4px] border border-[var(--color-acento)]/55 bg-[var(--color-superficie-oscura)] hover:border-[var(--color-acento)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors text-center"
                >
                  <Heart className="w-3.5 h-3.5 text-[var(--color-acento)] shrink-0" aria-hidden="true" />
                  <span>{t('footer.donatePaypal')}</span>
                </a>
              )}
              {donacion.binance && (
                <a
                  href={donacion.binance}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 sm:py-1.5 rounded-[4px] border border-[var(--color-borde)]/60 bg-[var(--color-fondo-elevado)] hover:border-[var(--color-acento)]/80 hover:bg-[var(--color-superficie-borde)] text-[var(--color-papel-claro)] text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors text-center"
                >
                  <Coins className="w-3.5 h-3.5 text-[var(--color-acento)] shrink-0" aria-hidden="true" />
                  <span>{t('footer.donateBinance')}</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-white/5 px-4 sm:px-5 py-2.5 text-center">
        <p className="text-[10px] font-mono tracking-wide text-[var(--color-texto-meta)]">
          {t('footer.rightsReserved', { year: anio, studio: BRAND_CONFIG.nombreEstudio })}
        </p>
      </div>
    </footer>
  );
};
