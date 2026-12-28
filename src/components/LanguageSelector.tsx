import React from 'react';
import { Globe } from 'lucide-react';
import { useTranslation, type Locale } from '../i18n';
import {
  formatFecha,
  formatMoneda,
  formatNumero,
  REGION_OPTIONS,
  type RegionPreference,
} from '../utils/formatoRegional';

interface LanguageSelectorProps {
  variant?: 'dark' | 'light';
  compact?: boolean;
  className?: string;
}

const OPCIONES: ReadonlyArray<{ id: Locale; short: string; labelKey: 'common.languageEs' | 'common.languageEn' }> = [
  { id: 'es', short: 'ES', labelKey: 'common.languageEs' },
  { id: 'en', short: 'EN', labelKey: 'common.languageEn' },
];

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  variant = 'dark',
  compact = false,
  className = '',
}) => {
  const { lang, setLang, t } = useTranslation();
  const isDark = variant === 'dark';

  return (
    <div
      role="group"
      aria-label={t('common.selectLanguage')}
      className={`inline-flex items-center gap-2 ${className}`}
    >
      {!compact && (
        <span
          className={`inline-flex items-center gap-1 text-[11px] font-medium ${
            isDark ? 'text-[var(--color-texto-meta)]' : 'text-[var(--color-texto-oscuro-suave)]'
          }`}
        >
          <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{t('common.language')}</span>
        </span>
      )}
      <div
        className={`inline-flex items-center p-0.5 rounded-[4px] border gap-1 ${
          isDark
            ? 'bg-[var(--color-fondo-oscuro)] border-[var(--color-borde)]/50'
            : 'bg-[var(--color-papel-claro)] border-[var(--color-texto-oscuro)]/20'
        }`}
      >
        {OPCIONES.map((op) => {
          const active = lang === op.id;
          return (
            <button
              key={op.id}
              type="button"
              onClick={() => setLang(op.id)}
              aria-pressed={active}
              aria-label={`${t('common.language')}: ${t(op.labelKey)}`}
              className={`min-w-[32px] min-h-[26px] px-2 py-0.5 rounded-[3px] text-[11px] font-mono font-semibold uppercase tracking-wider transition-colors ${
                active
                  ? isDark
                    ? 'bg-[var(--color-acento)] text-[var(--color-fondo-oscuro)]'
                    : 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)]'
                  : isDark
                    ? 'text-[var(--color-texto-claro-suave)] hover:text-[var(--color-texto-claro)]'
                    : 'text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]'
              }`}
            >
              {op.short}
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface RegionalLocaleSelectorProps {
  variant?: 'dark' | 'light';
  showPreview?: boolean;
  className?: string;
}

export const RegionalLocaleSelector: React.FC<RegionalLocaleSelectorProps> = ({
  variant = 'light',
  showPreview = true,
  className = '',
}) => {
  const { lang, regionPref, regionLocale, setRegionPref, t } = useTranslation();
  const isDark = variant === 'dark';
  const sampleDate = new Date(2026, 11, 27);
  const selectId = 'dinky-regional-locale-select';

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
        <label
          htmlFor={selectId}
          className={`text-xs font-medium inline-flex items-center gap-1.5 shrink-0 ${
            isDark ? 'text-[var(--color-texto-claro)]' : 'text-[var(--color-texto-oscuro)]'
          }`}
        >
          <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {t('region.label')}
        </label>
        <select
          id={selectId}
          value={regionPref}
          onChange={(e) => setRegionPref(e.target.value as RegionPreference)}
          className={`min-h-[36px] px-3 py-1.5 text-sm rounded-[4px] border w-full sm:w-auto sm:min-w-[240px] ${
            isDark
              ? 'bg-[var(--color-fondo-oscuro)] border-[var(--color-borde)]/60 text-[var(--color-texto-claro)]'
              : 'dinky-input-paper text-[var(--color-texto-oscuro)]'
          }`}
        >
          {REGION_OPTIONS.map((op) => (
            <option key={op.id} value={op.id}>
              {lang === 'en' ? op.labelEn : op.labelEs}
            </option>
          ))}
        </select>
        <span
          className={`text-[11px] font-mono ${
            isDark ? 'text-[var(--color-texto-meta)]' : 'text-[var(--color-texto-oscuro-suave)]'
          }`}
        >
          {t('region.activeLocale', { locale: regionLocale })}
        </span>
      </div>

      {showPreview && (
        <div
          className={`p-3 rounded-[4px] border grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs ${
            isDark
              ? 'bg-[var(--color-fondo-oscuro)]/70 border-[var(--color-borde)]/40 text-[var(--color-neutro-claro)]'
              : 'dinky-paper-inset border-[var(--color-texto-oscuro)]/15 text-[var(--color-texto-oscuro)]'
          }`}
          aria-live="polite"
        >
          <div>
            <span className={isDark ? 'text-[var(--color-texto-meta)] block text-[11px]' : 'text-[var(--color-texto-oscuro-suave)] block text-[11px]'}>
              {t('region.previewDate')}
            </span>
            <span className="font-mono font-semibold tabular-nums">
              {formatFecha(sampleDate, regionLocale)}
            </span>
          </div>
          <div>
            <span className={isDark ? 'text-[var(--color-texto-meta)] block text-[11px]' : 'text-[var(--color-texto-oscuro-suave)] block text-[11px]'}>
              {t('region.previewCurrency')}
            </span>
            <span className="font-mono font-semibold tabular-nums">
              {formatMoneda(1234.56, 'USD', regionLocale)} · {formatMoneda(1234.56, 'VES', regionLocale)}
            </span>
          </div>
          <div>
            <span className={isDark ? 'text-[var(--color-texto-meta)] block text-[11px]' : 'text-[var(--color-texto-oscuro-suave)] block text-[11px]'}>
              {t('region.previewNumber')}
            </span>
            <span className="font-mono font-semibold tabular-nums">
              {formatNumero(1234.56, regionLocale, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
