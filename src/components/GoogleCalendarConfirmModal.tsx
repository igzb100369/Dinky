import React, { useEffect } from 'react';
import { BRAND_CONFIG } from '../config/marca';
import {
  AlertTriangle,
  Bell,
  Calendar,
  CalendarPlus,
  Clock,
  MapPin,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  type EventoGoogleCalendarPayload,
  formatearAntelacionRecordatorio,
  type ResultadoConstruccionEventoCalendar,
} from '../services/googleCalendar';
import { type Cliente, type Sesion } from '../types/dinky';
import {
  extraerHoraDeSesion,
  parsearFechaSesionLocal,
} from '../utils/panelOperativo';
import { DinkyMotionButton } from './DinkyMotifs';

export type TipoAccionGoogleCalendar = 'crear' | 'actualizar' | 'eliminar';

export interface OperacionPendienteGoogleCalendar {
  tipo: TipoAccionGoogleCalendar;
  sesionId: string;
  eventId?: string;
  titulo: string;
  fechaActualTexto: string;
  fechaAnteriorTexto?: string;
  payload?: EventoGoogleCalendarPayload;
  resumenLegible?: ResultadoConstruccionEventoCalendar['resumenLegible'];
  /** Cuando la sesión ya fue eliminada en Firestore, evita escribir de vuelta el ID. */
  omitirActualizacionFirestore?: boolean;
}

export interface ResultadoSyncGoogleCalendar {
  tipo: 'ok' | 'aviso' | 'error';
  texto: string;
  sesionId: string;
  requiereReconectar?: boolean;
}

export interface SolicitudSyncGoogleCalendar {
  tipo: TipoAccionGoogleCalendar;
  sesion: Sesion;
  cliente?: Cliente | null;
  horasEstandar?: number | null;
  fechaAnteriorTexto?: string;
  omitirActualizacionFirestore?: boolean;
  onResultado?: (resultado: ResultadoSyncGoogleCalendar) => void;
}

export function formatearResumenHorarioSesion(sesion: Sesion): string {
  const parsed = parsearFechaSesionLocal(sesion.Fecha_sesión);
  const fechaTxt =
    parsed?.fechaYmd || (sesion.Fecha_sesión ?? '').trim() || 'Sin fecha';
  const hora = extraerHoraDeSesion(sesion);
  const partes = [fechaTxt];
  if (hora !== 'Sin hora') {
    partes.push(hora);
  }
  if (
    typeof sesion.Duracion_estimada === 'number' &&
    Number.isFinite(sesion.Duracion_estimada) &&
    sesion.Duracion_estimada > 0
  ) {
    partes.push(`${Math.round(sesion.Duracion_estimada)} min`);
  } else if (
    typeof sesion.Horas_estimadas === 'number' &&
    Number.isFinite(sesion.Horas_estimadas) &&
    sesion.Horas_estimadas > 0
  ) {
    partes.push(`${sesion.Horas_estimadas} h`);
  }
  return partes.join(' · ');
}

interface GoogleCalendarConfirmModalProps {
  operacion: OperacionPendienteGoogleCalendar | null;
  ejecutando: boolean;
  error: string | null;
  requiereReconectar: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
  onIrAIntegraciones: () => void;
}

function formatearMinutos(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const r = min % 60;
  return r === 0 ? `${h} h` : `${h} h ${r} min`;
}

export const GoogleCalendarConfirmModal: React.FC<
  GoogleCalendarConfirmModalProps
> = ({
  operacion,
  ejecutando,
  error,
  requiereReconectar,
  onConfirmar,
  onCancelar,
  onIrAIntegraciones,
}) => {
  useEffect(() => {
    if (!operacion || ejecutando) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancelar();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [operacion, ejecutando, onCancelar]);

  if (!operacion) return null;

  const esEliminar = operacion.tipo === 'eliminar';
  const esActualizar = operacion.tipo === 'actualizar';

  const encabezado = esEliminar
    ? 'Eliminar evento de Google Calendar'
    : esActualizar
      ? 'Actualizar evento en Google Calendar'
      : 'Crear evento en Google Calendar';

  const textoBoton = ejecutando
    ? esEliminar
      ? 'Eliminando...'
      : esActualizar
        ? 'Actualizando...'
        : 'Creando...'
    : esEliminar
      ? 'Eliminar evento'
      : esActualizar
        ? 'Actualizar evento'
        : 'Crear evento';

  const resumen = operacion.resumenLegible;

  return (
    <div className="no-print fixed inset-0 z-50 bg-[var(--color-fondo-oscuro)]/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-gcal-sync-titulo"
        className="dinky-paper-sheet max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start gap-3">
          <div
            className={`p-2 rounded-[4px] border shrink-0 ${
              esEliminar
                ? 'bg-[var(--color-error-fondo)] border-[var(--color-error-borde)] text-[var(--color-error)]'
                : 'bg-white border-[var(--color-texto-oscuro)]/15 text-[var(--color-acento-secundario)]'
            }`}
          >
            {esEliminar ? (
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            ) : esActualizar ? (
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
            ) : (
              <CalendarPlus className="w-4 h-4" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-1 min-w-0">
            <h2
              id="modal-gcal-sync-titulo"
              className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
            >
              {encabezado}
            </h2>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
              {esEliminar
                ? '¿Quieres eliminar también el evento vinculado en tu Google Calendar? Esta acción no se puede deshacer en tu calendario.'
                : esActualizar
                  ? `La sesión ya fue guardada en ${BRAND_CONFIG.nombreCorto}. Confirma para actualizar el evento vinculado en tu Google Calendar con estos datos.`
                  : `La sesión ya fue guardada en ${BRAND_CONFIG.nombreCorto}. Confirma para crear este evento en tu Google Calendar principal.`}
            </p>
          </div>
        </div>

        <div className="dinky-paper-inset p-4 space-y-2.5 text-xs text-[var(--color-texto-oscuro)]">
          <div className="font-semibold text-sm leading-snug break-words">
            {operacion.titulo}
          </div>

          {esActualizar && operacion.fechaAnteriorTexto && (
            <div className="text-[11px] text-[var(--color-texto-oscuro-suave)] flex items-center gap-1.5 flex-wrap">
              <span className="font-medium text-[var(--color-texto-oscuro)]">Antes:</span>
              <span className="font-mono line-through">
                {operacion.fechaAnteriorTexto}
              </span>
            </div>
          )}

          <div className="flex items-start gap-2 text-[var(--color-texto-oscuro-suave)]">
            <Calendar className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
            <div className="space-y-0.5">
              <div className="font-mono tabular-nums text-[var(--color-texto-oscuro)]">
                {resumen
                  ? `${resumen.fechaYmd} · ${resumen.horaInicio} – ${resumen.horaFin}`
                  : operacion.fechaActualTexto || 'Sin fecha'}
              </div>
              {resumen && (
                <div className="inline-flex items-center gap-1 text-[11px]">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  <span>Duración: {formatearMinutos(resumen.duracionMinutos)}</span>
                </div>
              )}
              {resumen &&
                (resumen.usoHoraPorDefecto || resumen.usoDuracionPorDefecto) && (
                  <p className="text-[11px] text-[var(--color-advertencia)] flex items-start gap-1 pt-0.5">
                    <AlertTriangle
                      className="w-3 h-3 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      {resumen.usoHoraPorDefecto && resumen.usoDuracionPorDefecto
                        ? `Se usará 10:00 porque la sesión no tiene hora registrada y la duración por defecto de ${resumen.duracionMinutos} min.`
                        : resumen.usoHoraPorDefecto
                          ? 'Se usará 10:00 porque la sesión no tiene hora registrada.'
                          : `Se usará la duración por defecto de ${resumen.duracionMinutos} min.`}
                    </span>
                  </p>
                )}
            </div>
          </div>

          {!esEliminar && (
            <div className="flex items-start gap-2 text-[var(--color-texto-oscuro-suave)]">
              <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
              <span>
                {resumen?.ubicacion || 'Sin dirección configurada en Perfil del estudio'}
              </span>
            </div>
          )}

          {!esEliminar && !esActualizar && resumen?.recordatoriosMinutos && (
            <div className="flex items-start gap-2 text-[var(--color-texto-oscuro-suave)]">
              <Bell className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
              <span>
                {resumen.recordatoriosMinutos.length > 0 ? (
                  <>
                    Recordatorios:{' '}
                    <span className="text-[var(--color-texto-oscuro)] font-medium">
                      {resumen.recordatoriosMinutos
                        .map(
                          (min) =>
                            `${min} min (${formatearAntelacionRecordatorio(min)})`,
                        )
                        .join(' · ')}
                    </span>
                  </>
                ) : (
                  'Sin recordatorios automáticos (desactivados en Integraciones).'
                )}
              </span>
            </div>
          )}

          {!esEliminar && operacion.payload?.description && (
            <div className="pt-2 border-t border-[var(--color-texto-oscuro)]/12 space-y-1">
              <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                Descripción
              </div>
              <pre className="whitespace-pre-wrap font-sans text-[11px] text-[var(--color-texto-oscuro)] leading-relaxed max-h-36 overflow-y-auto">
                {operacion.payload.description}
              </pre>
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)] space-y-2"
          >
            <p>{error}</p>
            {requiereReconectar && (
              <button
                type="button"
                onClick={onIrAIntegraciones}
                className="text-xs font-semibold underline text-[var(--color-error)] hover:opacity-80"
              >
                Ir a Integraciones para reconectar
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[var(--color-texto-oscuro)]/15">
          <DinkyMotionButton
            type="button"
            disabled={ejecutando}
            onClick={onCancelar}
            className="px-4 py-2 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel)] rounded-[4px] disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            Cancelar
          </DinkyMotionButton>
          <DinkyMotionButton
            type="button"
            disabled={ejecutando}
            onClick={onConfirmar}
            className={`px-4 py-2 text-xs font-semibold rounded-[4px] disabled:opacity-60 transition-colors whitespace-nowrap ${
              esEliminar
                ? 'bg-[var(--color-error)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)]'
                : 'bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)]'
            }`}
          >
            {textoBoton}
          </DinkyMotionButton>
        </div>
      </div>
    </div>
  );
};
