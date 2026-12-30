import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  BINANCE_PAY_DONACION_URL,
  type BotDonationRequiredInfo,
  consultarEstadoDonacionAntiBot,
  seleccionarMontoDonacionAntiBot,
} from '../utils/botProtection';
import { useTranslation } from '../i18n';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';

interface DonacionAntiBotModalProps {
  solicitud: BotDonationRequiredInfo | null;
  onCerrar: () => void;
  onConfirmado: (donationPassToken: string) => void;
}

function formatearCuentaRegresiva(msRestantes: number): string {
  const segTotal = Math.max(0, Math.floor(msRestantes / 1000));
  const min = Math.floor(segTotal / 60);
  const seg = segTotal % 60;
  return `${String(min).padStart(2, '0')}:${String(seg).padStart(2, '0')}`;
}

export const DonacionAntiBotModal: React.FC<DonacionAntiBotModalProps> = ({
  solicitud,
  onCerrar,
  onConfirmado,
}) => {
  const { t } = useTranslation();
  const [montoActivo, setMontoActivo] = useState<number>(5);
  const [actualizandoMonto, setActualizandoMonto] = useState(false);
  const [estado, setEstado] = useState<'pending' | 'confirmed' | 'expired'>(
    'pending',
  );
  const [verificando, setVerificando] = useState(false);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const [ahoraMs, setAhoraMs] = useState<number>(() => Date.now());
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [yaEmitido, setYaEmitido] = useState(false);

  const binanceUrl = useMemo(() => {
    const raw = solicitud?.binanceUrl?.trim() || BINANCE_PAY_DONACION_URL;
    return raw.startsWith('https://') ? raw : BINANCE_PAY_DONACION_URL;
  }, [solicitud?.binanceUrl]);

  const expiresAtMs = useMemo(() => {
    if (!solicitud?.expiresAt) return Date.now() + 15 * 60_000;
    const parsed = Date.parse(solicitud.expiresAt);
    return Number.isFinite(parsed) ? parsed : Date.now() + 15 * 60_000;
  }, [solicitud?.expiresAt]);

  useEffect(() => {
    if (!solicitud) return;
    setMontoActivo(solicitud.amountUsd || 5);
    setEstado('pending');
    setErrorLocal(null);
    setYaEmitido(false);
    setAhoraMs(Date.now());
  }, [solicitud]);

  useEffect(() => {
    if (!solicitud) return;
    let cancelado = false;
    void QRCode.toDataURL(binanceUrl, {
      width: 196,
      margin: 2,
      errorCorrectionLevel: 'M',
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
  }, [solicitud, binanceUrl]);

  // Reloj de cuenta regresiva (15 minutos)
  useEffect(() => {
    if (!solicitud || estado !== 'pending') return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setAhoraMs(now);
      if (now >= expiresAtMs) {
        setEstado('expired');
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [solicitud, estado, expiresAtMs]);

  const consultarAhora = async (silencioso: boolean) => {
    if (!solicitud || estado !== 'pending' || yaEmitido) return;
    if (!silencioso) {
      setVerificando(true);
      setErrorLocal(null);
    }
    try {
      const res = await consultarEstadoDonacionAntiBot(solicitud.requestId);
      if (res.status === 'expired') {
        setEstado('expired');
        return;
      }
      if (res.status === 'confirmed' && res.donationPassToken) {
        setEstado('confirmed');
        setYaEmitido(true);
        window.setTimeout(() => {
          onConfirmado(res.donationPassToken!);
        }, 700);
      }
    } catch {
      if (!silencioso) {
        setErrorLocal(
          'No pudimos consultar el estado ahora. Intenta en unos segundos.',
        );
      }
    } finally {
      if (!silencioso) setVerificando(false);
    }
  };

  // Polling automático cada 4 segundos mientras espera confirmación
  useEffect(() => {
    if (!solicitud || estado !== 'pending' || yaEmitido) return;
    const poll = window.setInterval(() => {
      void consultarAhora(true);
    }, 4000);
    return () => window.clearInterval(poll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solicitud, estado, yaEmitido]);

  // Cerrar con Escape
  useEffect(() => {
    if (!solicitud) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [solicitud, onCerrar]);

  if (!solicitud) return null;

  const montos =
    solicitud.amounts && solicitud.amounts.length > 0
      ? solicitud.amounts
      : [5, 10, 20];
  const msRestantes = Math.max(0, expiresAtMs - ahoraMs);

  const handleSeleccionarMonto = async (valor: number) => {
    if (estado !== 'pending' || valor === montoActivo) return;
    setActualizandoMonto(true);
    setErrorLocal(null);
    try {
      const res = await seleccionarMontoDonacionAntiBot(
        solicitud.requestId,
        valor,
      );
      setMontoActivo(res.amountUsd);
    } catch (err) {
      setErrorLocal(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el monto seleccionado.',
      );
    } finally {
      setActualizandoMonto(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="antibot-donacion-titulo"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-fondo-oscuro)]/80 backdrop-blur-sm p-4 overflow-y-auto"
    >
      <div className="dinky-paper-sheet relative w-full max-w-md p-5 sm:p-6 space-y-4 my-auto">
        <BinderClip align="right" />

        <div className="flex items-start justify-between gap-3 pr-2">
          <div className="flex items-start gap-2.5">
            <ShieldAlert
              className="w-5 h-5 text-[var(--color-acento-secundario)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <h2
                id="antibot-donacion-titulo"
                className="font-heading text-base font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
              >
                {t('antibot.title')}
              </h2>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-1 leading-relaxed">
                {solicitud.message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label={t('antibot.close')}
            className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-[4px] border border-[var(--color-texto-oscuro)]/20 text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs text-[var(--color-texto-oscuro)] bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/15 rounded-[4px] p-3 leading-relaxed">
          {t('antibot.explanation')}
        </p>

        {estado === 'confirmed' ? (
          <div className="p-4 rounded-[4px] bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] text-center space-y-2">
            <CheckCircle2
              className="w-8 h-8 text-[var(--color-exito)] mx-auto"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-[var(--color-exito)]">
              {t('antibot.confirmed')}
            </p>
          </div>
        ) : estado === 'expired' ? (
          <div className="p-4 rounded-[4px] bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] text-center space-y-2">
            <p className="text-sm font-semibold text-[var(--color-error)]">
              {t('antibot.expiredTitle')}
            </p>
            <p className="text-xs text-[var(--color-texto-oscuro)] leading-relaxed">
              {t('antibot.expiredBody')}
            </p>
            <DinkyMotionButton
              type="button"
              onClick={onCerrar}
              className="mt-2 min-h-[40px] px-4 py-2 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px]"
            >
              {t('antibot.close')}
            </DinkyMotionButton>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <div className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                {t('antibot.amountLabel')}
              </div>
              <div
                role="group"
                aria-label={t('antibot.amountLabel')}
                className="grid grid-cols-3 gap-2"
              >
                {montos.map((valor) => {
                  const activo = montoActivo === valor;
                  return (
                    <button
                      key={valor}
                      type="button"
                      disabled={actualizandoMonto}
                      aria-pressed={activo}
                      onClick={() => void handleSeleccionarMonto(valor)}
                      className={`min-h-[42px] px-3 py-2 rounded-[4px] border text-sm font-mono font-bold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)] ${
                        activo
                          ? 'bg-[var(--color-acento-secundario)] border-[var(--color-acento-secundario)] text-[var(--color-papel-claro)]'
                          : 'bg-[var(--color-papel-claro)] border-[var(--color-texto-oscuro)]/25 text-[var(--color-texto-oscuro)] hover:bg-white'
                      }`}
                    >
                      ${valor}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 p-3.5 bg-white border border-[var(--color-texto-oscuro)]/15 rounded-[4px]">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt={t('antibot.qrAlt')}
                  width={132}
                  height={132}
                  className="w-[132px] h-[132px] rounded-[4px] border border-[var(--color-texto-oscuro)]/15 shrink-0"
                />
              )}
              <div className="space-y-2.5 text-center sm:text-left min-w-0 flex-1">
                <a
                  href={binanceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[44px] px-4 py-2.5 bg-[var(--color-acento)] hover:bg-[var(--color-acento-oscuro)] text-[var(--color-fondo-oscuro)] text-xs font-bold uppercase tracking-wider rounded-[4px] inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-texto-oscuro)]"
                >
                  {t('antibot.payButton')} · ${montoActivo}
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
                <div className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                  <div>
                    {t('antibot.referenceLabel')}:{' '}
                    <span className="font-mono font-bold text-[var(--color-texto-oscuro)] select-all">
                      {solicitud.requestId}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1 mt-1 font-mono tabular-nums text-[var(--color-acento-secundario)] font-semibold">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {t('antibot.countdownLabel')}:{' '}
                    {formatearCuentaRegresiva(msRestantes)}
                  </div>
                </div>
              </div>
            </div>

            {errorLocal && (
              <div className="p-2.5 rounded-[4px] bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] text-xs text-[var(--color-error)]">
                {errorLocal}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--color-texto-oscuro)]/15">
              <span className="text-[11px] text-[var(--color-texto-oscuro-suave)] inline-flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                {t('antibot.waiting')}
              </span>
              <DinkyMotionButton
                type="button"
                disabled={verificando}
                onClick={() => void consultarAhora(false)}
                className="min-h-[36px] px-3 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] hover:bg-white text-[11px] font-semibold text-[var(--color-texto-oscuro)] rounded-[4px]"
              >
                {t('antibot.checkNow')}
              </DinkyMotionButton>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
