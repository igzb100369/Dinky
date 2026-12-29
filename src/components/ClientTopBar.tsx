import React from 'react';
import { HelpCircle, Home, Lock } from 'lucide-react';
import { BRAND_CONFIG } from '../config/marca';
import { useTranslation } from '../i18n';
import { DinkyLogo } from './DinkyLogo';
import { DinkyMotionButton } from './DinkyMotifs';
import { LanguageSelector } from './LanguageSelector';

interface ClientTopBarProps {
  variant?: 'light' | 'dark';
  onIrInicio: () => void;
  onIrAAccesoTatuador: () => void;
  onIrAFaq?: () => void;
  faqActiva?: boolean;
  ocultarAccesoTatuador?: boolean;
}

export const ClientTopBar: React.FC<ClientTopBarProps> = ({
  variant = 'dark',
  onIrInicio,
  onIrAAccesoTatuador,
  onIrAFaq,
  faqActiva = false,
  ocultarAccesoTatuador = false,
}) => {
  const { t } = useTranslation();
  const isTransparent = variant === 'dark';

  return (
    <header
      className={`w-full h-[56px] px-2.5 sm:px-6 shrink-0 z-40 overflow-x-clip ${
        isTransparent
          ? 'bg-[var(--color-fondo-oscuro)]/65 backdrop-blur-md border-b border-[var(--color-borde)]/25 text-[var(--color-texto-claro)]'
          : 'sticky top-0 bg-[var(--color-fondo-oscuro)]/90 backdrop-blur-md border-b border-[var(--color-borde)]/30 text-[var(--color-texto-claro)]'
      }`}
    >
      <div className="max-w-4xl mx-auto h-full flex items-center justify-between gap-1.5 sm:gap-4 min-w-0">
        <div className="flex items-center gap-0.5 sm:gap-2 min-w-0">
          <button
            type="button"
            onClick={onIrInicio}
            className="flex items-center gap-1.5 sm:gap-2.5 px-1 sm:px-1.5 py-1 rounded-[4px] transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)] min-w-0 max-w-full"
          >
            <DinkyLogo className="h-8 w-8 sm:h-9 sm:w-9 shrink-0" />
            <span className="font-display text-sm sm:text-xl font-bold tracking-[0.08em] sm:tracking-[0.14em] uppercase text-[var(--color-texto-claro)] truncate">
              {BRAND_CONFIG.nombreCorto}
            </span>
            <span className="hidden md:inline font-script text-xl text-[var(--color-acento)] leading-none whitespace-nowrap">
              {BRAND_CONFIG.subtitulo}
            </span>
          </button>

          <div className="relative group inline-flex items-center shrink-0">
            <button
              type="button"
              onClick={onIrInicio}
              title={t('topbar.homeTooltip')}
              aria-label={t('topbar.homeTooltip')}
              className="min-w-[34px] min-h-[34px] w-8 h-8 sm:min-w-[44px] sm:min-h-[44px] sm:w-11 sm:h-11 inline-flex items-center justify-center rounded-[4px] bg-transparent border-0 text-[var(--color-texto-claro-suave)] hover:text-[var(--color-texto-claro)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)]"
            >
              <Home className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </button>
            <span
              role="tooltip"
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-full mt-1 px-2.5 py-1 rounded-[4px] text-[11px] font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] border border-[var(--color-borde)]"
            >
              {t('topbar.homeTooltip')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onIrAFaq && (
            <button
              type="button"
              onClick={onIrAFaq}
              title={t('topbar.faqTooltip')}
              aria-label={t('topbar.faqTooltip')}
              aria-current={faqActiva ? 'page' : undefined}
              className={`min-w-[34px] min-h-[34px] px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium rounded-[4px] border transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)] ${
                faqActiva
                  ? 'border-[var(--color-acento)] text-[var(--color-acento)] bg-[var(--color-superficie-oscura)]'
                  : 'border-[var(--color-borde)]/40 bg-transparent text-[var(--color-texto-claro-suave)] hover:text-[var(--color-texto-claro)] hover:border-[var(--color-acento)]/70'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t('topbar.faq')}</span>
            </button>
          )}
          <LanguageSelector variant="dark" compact />
          {!ocultarAccesoTatuador && (
            <DinkyMotionButton
              type="button"
              onClick={onIrAAccesoTatuador}
              className="px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium rounded-[4px] border border-[var(--color-borde)]/50 bg-[var(--color-superficie-oscura)]/80 text-[var(--color-texto-claro-suave)] hover:text-[var(--color-texto-claro)] hover:border-[var(--color-acento)]/70 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)]"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">{t('topbar.artistAccessShort')}</span>
              <span className="hidden sm:inline">{t('topbar.artistAccess')}</span>
            </DinkyMotionButton>
          )}
        </div>
      </div>
    </header>
  );
};
