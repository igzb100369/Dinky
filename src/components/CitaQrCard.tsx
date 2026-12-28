import React, { useEffect, useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';
import { Check, Copy, Download, MessageCircle, QrCode } from 'lucide-react';
import QRCode from 'qrcode';
import { DinkyMotionButton } from './DinkyMotifs';

interface CitaQrCardProps {
  sesionId: string;
  codigoCita: string;
  compact?: boolean;
  telefonoCliente?: string;
  nombreCliente?: string;
  arquetipo?: string;
  nombreTatuador?: string;
}

export function construirUrlMiCita(sesionId: string, codigoCita: string): string {
  const sesionLimpia = sesionId.trim().toUpperCase();
  const codigoLimpio = codigoCita.trim().toUpperCase();
  if (typeof window === 'undefined') {
    return `?vista=mi_cita&sesion=${encodeURIComponent(sesionLimpia)}&codigo=${encodeURIComponent(codigoLimpio)}`;
  }
  const base = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({
    vista: 'mi_cita',
    sesion: sesionLimpia,
    codigo: codigoLimpio,
  });
  return `${base}?${params.toString()}`;
}

export const CitaQrCard: React.FC<CitaQrCardProps> = ({
  sesionId,
  codigoCita,
  compact = false,
  telefonoCliente = '',
  nombreCliente = '',
  arquetipo = '',
  nombreTatuador = '',
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [errorQr, setErrorQr] = useState(false);
  const [enlaceCopiado, setEnlaceCopiado] = useState(false);

  const sesionLimpia = sesionId.trim().toUpperCase();
  const codigoLimpio = codigoCita.trim().toUpperCase();
  const urlMiCita = construirUrlMiCita(sesionLimpia, codigoLimpio);

  const digitosTelefono = telefonoCliente.replace(/[^\d]/g, '');
  const lineasWhatsapp = [
    nombreCliente.trim() ? `Hola ${nombreCliente.trim()},` : 'Hola,',
    `aquí tienes el acceso directo y código de tu cita en ${BRAND_CONFIG.nombreCorto}${nombreTatuador.trim() ? ` con ${nombreTatuador.trim()}` : ''}:`,
    '',
    `Sesión: ${sesionLimpia}`,
    `Código: ${codigoLimpio}`,
    arquetipo.trim() && arquetipo.trim() !== 'No definido'
      ? `Arquetipo: ${arquetipo.trim()}`
      : '',
    '',
    'Consulta o gestiona tu cita aquí:',
    urlMiCita,
  ].filter((linea, idx, arr) => linea !== '' || (idx > 0 && arr[idx - 1] !== ''));
  const waHref = digitosTelefono
    ? `https://wa.me/${digitosTelefono}?text=${encodeURIComponent(lineasWhatsapp.join('\n'))}`
    : `https://wa.me/?text=${encodeURIComponent(lineasWhatsapp.join('\n'))}`;

  useEffect(() => {
    let cancelado = false;
    setErrorQr(false);
    void QRCode.toDataURL(urlMiCita, {
      width: compact ? 168 : 208,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#181818',
        light: '#F4F1EA',
      },
    })
      .then((dataUrl) => {
        if (!cancelado) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelado) setErrorQr(true);
      });

    return () => {
      cancelado = true;
    };
  }, [urlMiCita, compact]);

  if (!sesionLimpia || !codigoLimpio) return null;

  return (
    <div
      className={`dinky-paper-inset ${
        compact ? 'p-4 flex flex-col sm:flex-row items-center gap-4' : 'p-4 space-y-3 text-center'
      }`}
    >
      <div className="shrink-0 flex items-center justify-center">
        {qrDataUrl && !errorQr ? (
          <img
            src={qrDataUrl}
            alt={`Código QR para consultar la cita ${sesionLimpia}`}
            width={compact ? 128 : 168}
            height={compact ? 128 : 168}
            className={`border border-[var(--color-texto-oscuro)]/20 rounded-[4px] bg-[var(--color-papel-claro)] p-1.5 ${
              compact ? 'w-32 h-32' : 'w-40 h-40 mx-auto'
            }`}
          />
        ) : (
          <div
            className={`border border-[var(--color-texto-oscuro)]/20 rounded-[4px] bg-[var(--color-papel-claro)] flex flex-col items-center justify-center gap-1.5 text-xs text-[var(--color-texto-oscuro-suave)] ${
              compact ? 'w-32 h-32' : 'w-40 h-40 mx-auto'
            }`}
          >
            <QrCode className="w-6 h-6 text-[var(--color-texto-oscuro-suave)]" aria-hidden="true" />
            <span>{errorQr ? 'QR no disponible' : 'Generando QR...'}</span>
          </div>
        )}
      </div>

      <div className={`min-w-0 space-y-2 ${compact ? 'flex-1 text-left' : ''}`}>
        <div className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
          Acceso directo con código QR
        </div>
        <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
          Escanea para abrir <strong className="text-[var(--color-texto-oscuro)]">Mi cita</strong> con tu sesión{' '}
          <span className="font-mono text-[var(--color-texto-oscuro)]">{sesionLimpia}</span> y código{' '}
          <span className="font-mono text-[var(--color-acento-secundario)] font-semibold">{codigoLimpio}</span>.
        </p>

        <div
          className={`flex flex-wrap items-center gap-2 pt-1 ${
            compact ? '' : 'justify-center'
          }`}
        >
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 border border-[var(--color-exito)]/35 bg-[var(--color-exito-fondo)] hover:bg-[var(--color-exito-borde)] text-xs font-semibold text-[var(--color-exito)] rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
            Enviar QR por WhatsApp
          </a>

          <DinkyMotionButton
            type="button"
            onClick={() => {
              void navigator.clipboard
                ?.writeText(urlMiCita)
                .then(() => {
                  setEnlaceCopiado(true);
                  setTimeout(() => setEnlaceCopiado(false), 2500);
                })
                .catch(() => {});
            }}
            className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-white/80 hover:bg-white text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            {enlaceCopiado ? (
              <>
                <Check className="w-3.5 h-3.5 text-[var(--color-exito)]" aria-hidden="true" />
                Enlace copiado
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                Copiar enlace
              </>
            )}
          </DinkyMotionButton>

          {qrDataUrl && !errorQr && (
            <a
              href={qrDataUrl}
              download={`${BRAND_CONFIG.prefijoArchivo}-${sesionLimpia}-${codigoLimpio}.png`}
              className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-white/80 hover:bg-white text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Descargar QR
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
