import React, { useEffect } from 'react';
import { ArrowLeft, FileText, Shield } from 'lucide-react';
import { BRAND_CONFIG } from '../config/marca';
import { DinkyLogo } from './DinkyLogo';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';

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
  const esPrivacidad = tipo === 'privacidad';
  const secciones = esPrivacidad
    ? BRAND_CONFIG.legal.privacidadSecciones
    : BRAND_CONFIG.legal.terminosSecciones;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tipo]);

  return (
    <div className="min-h-screen w-full overflow-x-clip dinky-bg-slate text-[#F5F5F3] flex flex-col">
      <header className="w-full h-[56px] px-3 sm:px-6 bg-[#141517]/90 backdrop-blur-md border-b border-[#6E7378]/30 shrink-0 sticky top-0 z-30">
        <div className="max-w-3xl mx-auto h-full flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={onVolver}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#D4A373] hover:text-[#F5F5F3] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Volver al estudio</span>
          </button>

          <div className="flex items-center gap-2.5 shrink-0">
            <DinkyLogo className="h-9 w-9 shrink-0" />
            <span className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#F5F5F3]">
              {BRAND_CONFIG.nombreCorto}
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full min-w-0 max-w-3xl mx-auto px-3 sm:px-6 py-6 sm:py-12">
        <article className="relative dinky-paper-sheet rounded-[4px] border border-[#C6B99E] p-4 sm:p-10 space-y-6 sm:space-y-7 shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
          <BinderClip align="right" />

          <div className="space-y-4 border-b border-[#181818]/15 pb-6">
            <div className="flex items-center gap-2 text-[11px] font-heading uppercase tracking-[0.18em] text-[#9E2A2B]">
              {esPrivacidad ? (
                <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>Documento informativo · {BRAND_CONFIG.nombreCorto}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[#181818] leading-tight">
              {esPrivacidad ? 'Política de Privacidad' : 'Términos de Servicio'}
            </h1>

            <p className="text-xs sm:text-sm font-serif italic text-[#55534D] leading-relaxed">
              {esPrivacidad
                ? BRAND_CONFIG.legal.privacidadSubtitulo
                : BRAND_CONFIG.legal.terminosSubtitulo}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
              <span className="font-mono text-[11px] text-[#6A5E4B]">
                Última actualización: {BRAND_CONFIG.legal.fechaActualizacion}
              </span>
              <span className="text-[#C6B99E]" aria-hidden="true">
                |
              </span>
              <button
                type="button"
                onClick={() => onCambiarTipo(esPrivacidad ? 'terminos' : 'privacidad')}
                className="text-[#9E2A2B] hover:text-[#181818] underline underline-offset-4 transition-colors font-medium"
              >
                {esPrivacidad
                  ? 'Leer Términos de Servicio'
                  : 'Leer Política de Privacidad'}
              </button>
            </div>
          </div>

          <div className="space-y-6 text-sm text-[#2C2A26] leading-relaxed">
            {secciones.map((seccion, idx) => (
              <section
                key={seccion.titulo}
                className={`space-y-2 ${idx > 0 ? 'border-t border-[#181818]/10 pt-5' : ''}`}
              >
                <h2 className="font-heading text-xs uppercase tracking-[0.14em] font-semibold text-[#9E2A2B]">
                  {seccion.titulo}
                </h2>
                {seccion.parrafos.map((parrafo, pIdx) => (
                  <p key={pIdx}>{parrafo}</p>
                ))}
                {seccion.lista && seccion.lista.length > 0 && (
                  <ul className="space-y-1.5 pl-4 text-[#3A3731]">
                    {seccion.lista.map((item) => (
                      <li key={item.etiqueta} className="flex items-start gap-2.5">
                        <span className="text-[#9E2A2B] shrink-0" aria-hidden="true">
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
                      className="text-[#9E2A2B] font-medium underline underline-offset-4 hover:text-[#181818]"
                    >
                      {BRAND_CONFIG.correoContacto}
                    </a>
                    .
                  </p>
                )}
              </section>
            ))}
          </div>

          <div className="pt-4 border-t border-[#181818]/15 flex flex-wrap items-center justify-between gap-3">
            <DinkyMotionButton
              type="button"
              onClick={onVolver}
              className="px-5 py-2.5 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Volver al estudio</span>
            </DinkyMotionButton>

            <button
              type="button"
              onClick={() => onCambiarTipo(esPrivacidad ? 'terminos' : 'privacidad')}
              className="text-xs text-[#55534D] hover:text-[#181818] underline underline-offset-4 transition-colors"
            >
              Ver {esPrivacidad ? 'Términos de Servicio' : 'Política de Privacidad'}
            </button>
          </div>
        </article>
      </main>
    </div>
  );
};
