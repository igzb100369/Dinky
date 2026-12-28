import React from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslation, type TranslationKey } from '../i18n';

export type LazyViewFallbackVariant = 'page' | 'panel' | 'card';

interface LazyViewFallbackProps {
  variant?: LazyViewFallbackVariant;
  labelKey?: TranslationKey;
}

export const LazyViewFallback: React.FC<LazyViewFallbackProps> = ({
  variant = 'panel',
  labelKey,
}) => {
  const { t } = useTranslation();

  const resolvedLabelKey: TranslationKey =
    labelKey ??
    (variant === 'page'
      ? 'lazy.loadingForm'
      : variant === 'card'
        ? 'lazy.loadingCard'
        : 'lazy.loadingView');

  const label = t(resolvedLabelKey);

  if (variant === 'card') {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        className="dinky-paper-sheet p-5 sm:p-6 space-y-3"
      >
        <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--color-texto-oscuro)]">
          <Loader2
            className="w-4 h-4 shrink-0 text-[var(--color-texto-oscuro-suave)] motion-safe:animate-spin"
            aria-hidden="true"
          />
          <span>{label}</span>
        </div>
        <div className="space-y-2" aria-hidden="true">
          <div className="h-3.5 w-2/3 rounded bg-[var(--color-texto-oscuro)]/10 motion-safe:animate-pulse" />
          <div className="h-3.5 w-full rounded bg-[var(--color-texto-oscuro)]/10 motion-safe:animate-pulse" />
          <div className="h-3.5 w-4/5 rounded bg-[var(--color-texto-oscuro)]/10 motion-safe:animate-pulse" />
        </div>
      </div>
    );
  }

  const wrapperClasses =
    variant === 'page'
      ? 'min-h-[60vh] flex items-center justify-center px-4 py-12'
      : 'py-8 sm:py-10 px-1';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={wrapperClasses}
    >
      <div className="dinky-paper-sheet w-full max-w-2xl mx-auto p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3 text-[var(--color-texto-oscuro)]">
          <Loader2
            className="w-5 h-5 shrink-0 text-[var(--color-texto-oscuro-suave)] motion-safe:animate-spin"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="font-heading text-sm font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
              {label}
            </p>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
              {t('lazy.loadingDetail')}
            </p>
          </div>
        </div>

        <div className="space-y-3" aria-hidden="true">
          <div className="h-4 w-1/2 rounded bg-[var(--color-texto-oscuro)]/10 motion-safe:animate-pulse" />
          <div className="h-20 w-full rounded bg-[var(--color-texto-oscuro)]/8 motion-safe:animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="h-12 rounded bg-[var(--color-texto-oscuro)]/8 motion-safe:animate-pulse" />
            <div className="h-12 rounded bg-[var(--color-texto-oscuro)]/8 motion-safe:animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
};
