import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';
import { auth } from '../firebase';
import {
  confirmarDonacionAntiBotManual,
  listarDonacionesAntiBotPendientes,
  type SolicitudDonacionPendiente,
} from '../utils/botProtection';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';

export const DonacionesAntiBotPanel: React.FC = () => {
  const [items, setItems] = useState<SolicitudDonacionPendiente[]>([]);
  const [cargando, setCargando] = useState(true);
  const [procesandoId, setProcesandoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        setItems([]);
        return;
      }
      const lista = await listarDonacionesAntiBotPendientes(token);
      setItems(lista);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos consultar las verificaciones anti-bot.',
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const handleConfirmar = async (requestId: string) => {
    setProcesandoId(requestId);
    setError(null);
    setMensaje(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Sesión no disponible.');
      await confirmarDonacionAntiBotManual(
        token,
        requestId,
        'Verificado manualmente en Binance Pay',
      );
      setMensaje(`Pago confirmado para ${requestId}. El cliente ya puede completar su cita.`);
      await cargar();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo confirmar la solicitud.',
      );
    } finally {
      setProcesandoId(null);
    }
  };

  return (
    <section className="dinky-paper-sheet p-5 sm:p-6 space-y-4">
      <BinderClip />
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck
            className="w-5 h-5 text-[var(--color-acento-secundario)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              Verificaciones anti-bot (Binance Pay)
            </h2>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
              Confirma manualmente las donaciones recibidas si no tienes configurado el webhook automático.
            </p>
          </div>
        </div>
        <DinkyMotionButton
          type="button"
          disabled={cargando}
          onClick={() => void cargar()}
          className="min-h-[36px] px-3 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] hover:bg-white text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1.5"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${cargando ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          Actualizar
        </DinkyMotionButton>
      </div>

      {mensaje && (
        <div className="p-3 rounded-[4px] bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] text-xs text-[var(--color-exito)] inline-flex items-center gap-2 w-full">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{mensaje}</span>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-[4px] bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] text-xs text-[var(--color-error)]">
          {error}
        </div>
      )}

      {cargando ? (
        <div className="h-14 rounded-[4px] bg-[var(--color-papel-claro)] animate-pulse" />
      ) : items.length === 0 ? (
        <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
          No hay solicitudes anti-bot pendientes o recientes.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {items.map((item) => (
            <li
              key={item.requestId}
              className="dinky-paper-inset p-3.5 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-[var(--color-texto-oscuro)]">
                    {item.requestId}
                  </span>
                  <span className="font-mono font-semibold text-[var(--color-acento-secundario)]">
                    ${item.amountUsd} USD
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-[3px] text-[10px] font-semibold uppercase tracking-wider border ${
                      item.status === 'confirmed'
                        ? 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)] text-[var(--color-exito)]'
                        : item.status === 'expired'
                          ? 'bg-[var(--color-error-fondo)] border-[var(--color-error-borde)] text-[var(--color-error)]'
                          : 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-media)] text-[var(--color-advertencia)]'
                    }`}
                  >
                    {item.status === 'confirmed'
                      ? 'Confirmada'
                      : item.status === 'expired'
                        ? 'Expirada'
                        : 'Pendiente'}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                  Motivo: {item.reason} · Expira:{' '}
                  {new Date(item.expiresAt).toLocaleTimeString()}
                </div>
              </div>

              {item.status === 'pending' && (
                <DinkyMotionButton
                  type="button"
                  disabled={procesandoId === item.requestId}
                  onClick={() => void handleConfirmar(item.requestId)}
                  className="min-h-[38px] px-3.5 py-2 bg-[var(--color-exito)] hover:bg-[var(--color-exito-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] whitespace-nowrap disabled:opacity-60"
                >
                  {procesandoId === item.requestId
                    ? 'Confirmando…'
                    : 'Confirmar pago recibido'}
                </DinkyMotionButton>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
