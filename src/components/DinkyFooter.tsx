import React, { useEffect, useState } from 'react';
import { Coins, ExternalLink } from 'lucide-react';
import QRCode from 'qrcode';
import { BRAND_CONFIG } from '../config/marca';
import { useTranslation } from '../i18n';
import type { PerfilEstudio } from '../types/dinky';
import { DinkyLogo } from './DinkyLogo';
import { LanguageSelector } from './LanguageSelector';

export const BINANCE_PAY_DONACION_URL = 'https://app.binance.com/uni-qr/SLEpwzHd';

const NOTA_DONACION_DEFAULT =
  'Escanea el código QR con tu app de Binance, o haz clic en el botón para donar. El monto es flexible.';

function validarUrlBinanceHttps(raw?: string): string {
  const limpio = (raw ?? '').trim();
  if (!limpio) return '';
  try {
    const parsed = new URL(limpio);
    return parsed.protocol === 'https:' ? limpio : '';
  } catch {
    return '';
  }
}

export function resolverDatosDonacion(perfil?: Partial<PerfilEstudio> | null) {
  const binanceConfigurado = validarUrlBinanceHttps(perfil?.binanceUrl);
  const binance =
    perfil && typeof perfil.binanceUrl === 'string'
      ? binanceConfigurado
      : BINANCE_PAY_DONACION_URL;
  const activas = perfil?.donacionesActivas !== false && Boolean(binance);
  const nota = (perfil?.donacionesNota ?? '').trim();
  return { activas, binance, nota };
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
  const notaDonacion =
    donacion.nota || t('footer.donateBinanceExplain') || NOTA_DONACION_DEFAULT;
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    let cancelado = false;
    if (!donacion.activas || !donacion.binance) {
      setQrDataUrl('');
      return () => {
        cancelado = true;
      };
    }

    QRCode.toDataURL(donacion.binance, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 240,
      color: {
        dark: '#141517',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelado) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelado) setQrDataUrl('');
      });

    return () => {
      cancelado = true;
    };
  }, [donacion.activas, donacion.binance]);

  return (
    <footer
      className={`no-print w-full overflow-x-clip bg-[var(--color-fondo-oscuro)] border-t border-[var(--color-borde)]/35 text-[var(--color-texto-claro-suave)] ${
        conSidebarDesktop ? 'md:pl-64' : ''
      }`}
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-5 pt-6 pb-4 sm:py-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-6">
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
              <p className="text-xs font-serif italic text-[var(--color-texto-claro-suave)] mt-0.5 leading-relaxed break-words">
                {t('footer.slogan')}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-x-5 sm:gap-y-2.5 w-full sm:w-auto min-w-0">
            <nav
              aria-label={t('footer.legalNavLabel')}
              className="flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-2 text-xs min-w-0"
            >
              <a
                href="#privacidad"
                onClick={(e) => {
                  e.preventDefault();
                  onAbrirPrivacidad();
                }}
                className="min-h-[28px] inline-flex items-center px-1 rounded-[2px] text-[var(--color-acento)] hover:text-[var(--color-texto-claro)] underline underline-offset-4 decoration-[var(--color-acento)]/65 hover:decoration-[var(--color-texto-claro)]/85 transition-colors"
              >
                {t('footer.privacyPolicy')}
              </a>
              <span className="text-[var(--color-texto-claro-suave)]/50 select-none" aria-hidden="true">
                ·
              </span>
              <a
                href="#terminos"
                onClick={(e) => {
                  e.preventDefault();
                  onAbrirTerminos();
                }}
                className="min-h-[28px] inline-flex items-center px-1 rounded-[2px] text-[var(--color-acento)] hover:text-[var(--color-texto-claro)] underline underline-offset-4 decoration-[var(--color-acento)]/65 hover:decoration-[var(--color-texto-claro)]/85 transition-colors"
              >
                {t('footer.termsOfService')}
              </a>
            </nav>

            <div className="flex items-center justify-start sm:justify-end">
              <LanguageSelector variant="dark" />
            </div>
          </div>
        </div>

        {/* Donaciones con Binance Pay (QR + botón) */}
        {donacion.activas && donacion.binance && (
          <section
            aria-labelledby="dinky-donaciones-binance-titulo"
            className="border-t border-white/10 pt-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 rounded-[4px] border border-white/12 bg-[var(--color-superficie-oscura)]/80 p-4">
              {qrDataUrl && (
                <a
                  href={donacion.binance}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mx-auto sm:mx-0 shrink-0 rounded-[4px] bg-white p-1.5 border border-[var(--color-acento)]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)]"
                >
                  <img
                    src={qrDataUrl}
                    alt={t('footer.donateBinanceQrAlt')}
                    width={112}
                    height={112}
                    className="block w-28 h-28 sm:w-24 sm:h-24 object-contain"
                  />
                </a>
              )}

              <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
                <h3
                  id="dinky-donaciones-binance-titulo"
                  className="font-heading text-xs sm:text-sm font-semibold uppercase tracking-[0.12em] text-[var(--color-texto-claro)] inline-flex items-center justify-center sm:justify-start gap-1.5"
                >
                  <Coins
                    className="w-4 h-4 text-[var(--color-acento)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t('footer.donationsTitle')}</span>
                </h3>
                <p className="text-xs text-[var(--color-texto-claro-suave)] leading-relaxed break-words max-w-xl mx-auto sm:mx-0">
                  {notaDonacion}
                </p>
                <div className="pt-1 flex justify-center sm:justify-start">
                  <a
                    href={donacion.binance}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] min-w-[44px] px-4 py-2.5 rounded-[4px] border border-[var(--color-acento)] bg-[var(--color-fondo-elevado)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)]"
                  >
                    <Coins
                      className="w-4 h-4 text-[var(--color-acento)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t('footer.donateBinance')}</span>
                    <ExternalLink
                      className="w-3.5 h-3.5 opacity-80 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>

      <div className="border-t border-white/10 px-4 sm:px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center">
        <p className="text-[11px] font-mono tracking-wide leading-relaxed text-[var(--color-texto-claro-suave)] break-words">
          {t('footer.rightsReserved', { year: anio, studio: BRAND_CONFIG.nombreEstudio })}
        </p>
      </div>
    </footer>
  );
};
