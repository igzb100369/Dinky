import React, { useEffect } from 'react';
import { ArrowLeft, FileText, Shield } from 'lucide-react';
import { BRAND_CONFIG } from '../config/marca';
import { getLegalContent, useTranslation } from '../i18n';
import { DinkyLogo } from './DinkyLogo';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';
import { LanguageSelector } from './LanguageSelector';

export type TipoPaginaLegal = 'privacidad' | 'terminos';

interface LegalPagesViewProps {
  tipo: TipoPaginaLegal;
  onVolver: () => void;
  onCambiarTipo: (nuevo: TipoPaginaLegal) => void;
}

export const LegalPagesView: React.FC<LegalPagesViewProps> = ({
  tipo,
  onVolver,
  onCambiarTipo,
}) => {
  const { lang, t } = useTranslation();
  const legal = getLegalContent(lang);
  const esPrivacidad = tipo === 'privacidad';
  const secciones = esPrivacidad
    ? legal.privacySections
    : legal.termsSections;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tipo]);

  return (
    <div className="min-h-screen w-full overflow-x-clip dinky-bg-slate text-[var(--color-texto-claro)] flex flex-col">
      <header className="w-full h-[56px] px-3 sm:px-6 bg-[var(--color-fondo-oscuro)]/90 backdrop-blur-md border-b border-[var(--color-borde)]/30 shrink-0 sticky top-0 z-30">
        <div className="max-w-3xl mx-auto h-full flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={onVolver}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--color-acento)] hover:text-[var(--color-texto-claro)] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('legal.backToStudio')}</span>
          </button>

          <div className="flex items-center gap-3 shrink-0">
            <LanguageSelector variant="dark" compact />
            <DinkyLogo className="h-9 w-9 shrink-0" />
            <span className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[var(--color-texto-claro)]">
              {BRAND_CONFIG.nombreCorto}
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full min-w-0 max-w-3xl mx-auto px-3 sm:px-6 py-6 sm:py-12">
        <article className="relative dinky-paper-sheet rounded-[4px] border border-[var(--color-papel-tostado)] p-4 sm:p-10 space-y-6 sm:space-y-7 shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
          <BinderClip align="right" />

          <div className="space-y-4 border-b border-[var(--color-texto-oscuro)]/15 pb-6">
            <div className="flex items-center gap-2 text-[11px] font-heading uppercase tracking-[0.18em] text-[var(--color-acento-secundario)]">
              {esPrivacidad ? (
                <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{legal.documentTag}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)] leading-tight">
              {esPrivacidad ? legal.privacyTitle : legal.termsTitle}
            </h1>

            <p className="text-xs sm:text-sm font-serif italic text-[var(--color-texto-oscuro-suave)] leading-relaxed">
              {esPrivacidad ? legal.privacySubtitle : legal.termsSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
              <span className="font-mono text-[11px] text-[var(--color-texto-terciario)]">
                {t('legal.lastUpdated', { date: legal.lastUpdated })}
              </span>
              <span className="text-[var(--color-papel-tostado)]" aria-hidden="true">
                |
              </span>
              <button
                type="button"
                onClick={() => onCambiarTipo(esPrivacidad ? 'terminos' : 'privacidad')}
                className="text-[var(--color-acento-secundario)] hover:text-[var(--color-texto-oscuro)] underline underline-offset-4 transition-colors font-medium"
              >
                {esPrivacidad ? t('legal.readTerms') : t('legal.readPrivacy')}
              </button>
            </div>
          </div>

          <div className="space-y-6 text-sm text-[var(--color-superficie-borde)] leading-relaxed">
            {secciones.map((seccion, idx) => (
              <section
                key={seccion.titulo}
                className={`space-y-2 ${idx > 0 ? 'border-t border-[var(--color-texto-oscuro)]/10 pt-5' : ''}`}
              >
                <h2 className="font-heading text-xs uppercase tracking-[0.14em] font-semibold text-[var(--color-acento-secundario)]">
                  {seccion.titulo}
                </h2>
                {seccion.parrafos.map((parrafo, pIdx) => (
                  <p key={pIdx}>{parrafo}</p>
                ))}
                {seccion.lista && seccion.lista.length > 0 && (
                  <ul className="space-y-1.5 pl-4 text-[var(--color-borde-oscuro)]">
                    {seccion.lista.map((item) => (
                      <li key={item.etiqueta} className="flex items-start gap-2.5">
                        <span className="text-[var(--color-acento-secundario)] shrink-0" aria-hidden="true">
                          ✦
                        </span>
                        <span>
                          <strong>{item.etiqueta}</strong> {item.detalle}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {seccion.contactoCorreo && (
                  <p>
                    {seccion.contactoCorreo.prefijo}
                    <a
                      href={`mailto:${BRAND_CONFIG.correoContacto}?subject=${encodeURIComponent(
                        seccion.contactoCorreo.asunto,
                      )}`}
                      className="text-[var(--color-acento-secundario)] font-medium underline underline-offset-4 hover:text-[var(--color-texto-oscuro)]"
                    >
                      {BRAND_CONFIG.correoContacto}
                    </a>
                    .
                  </p>
                )}
              </section>
            ))}
          </div>

          <div className="pt-4 border-t border-[var(--color-texto-oscuro)]/15 flex flex-wrap items-center justify-between gap-3">
            <DinkyMotionButton
              type="button"
              onClick={onVolver}
              className="px-5 py-2.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('legal.backToStudio')}</span>
            </DinkyMotionButton>

            <button
              type="button"
              onClick={() => onCambiarTipo(esPrivacidad ? 'terminos' : 'privacidad')}
              className="text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] underline underline-offset-4 transition-colors"
            >
              {esPrivacidad ? t('legal.viewTerms') : t('legal.viewPrivacy')}
            </button>
          </div>
        </article>
      </main>
    </div>
  );
};
