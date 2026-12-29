import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  ClipboardList,
  Compass,
  PenTool,
  Play,
  Sparkles,
} from 'lucide-react';
import type { Cliente, Sesion } from '../types/dinky';
import { useTranslation } from '../i18n';
import {
  type AccionPasoFlujo,
  calcularFaltantesSesion,
  calcularFasesCliente,
  calcularResumenFlujoCliente,
  type EstadoFaseCliente,
  type FaseClienteInfo,
  ordenarSesionesMasRecientePrimero,
} from '../utils/flujoCliente';
import { DinkyMotionButton, EstadoMetalBadge, MetalBadge } from './DinkyMotifs';

interface FasesClienteCardProps {
  cliente: Cliente;
  sesiones: Sesion[];
  onEditarCliente: (cliente: Cliente) => void;
  onSeleccionarSesion: (sesionId: string) => void;
  onNuevaSesionParaCliente: (clienteId: string) => void;
}

function iconoDeFase(id: FaseClienteInfo['id']) {
  switch (id) {
    case 'ritual':
      return Compass;
    case 'diseno':
      return PenTool;
    case 'consulta':
      return ClipboardList;
    case 'sesion':
      return Calendar;
  }
}

function tonoDeEstadoFase(estado: EstadoFaseCliente): 'ok' | 'cobre' | 'alerta' {
  if (estado === 'completada') return 'ok';
  if (estado === 'en_proceso') return 'cobre';
  return 'alerta';
}

function iconoDeEstadoFase(estado: EstadoFaseCliente) {
  if (estado === 'completada') return CheckCircle2;
  if (estado === 'en_proceso') return Clock;
  return Circle;
}

export const FasesClienteCard: React.FC<FasesClienteCardProps> = ({
  cliente,
  sesiones,
  onEditarCliente,
  onSeleccionarSesion,
  onNuevaSesionParaCliente,
}) => {
  const { t } = useTranslation();
  const [sesionesAbiertas, setSesionesAbiertas] = useState(true);

  const sesionesOrdenadas = useMemo(
    () => ordenarSesionesMasRecientePrimero(sesiones),
    [sesiones],
  );

  const fases = useMemo(
    () => calcularFasesCliente(cliente, sesionesOrdenadas),
    [cliente, sesionesOrdenadas],
  );

  const pasosFlujo = useMemo(
    () => calcularResumenFlujoCliente(cliente, sesionesOrdenadas),
    [cliente, sesionesOrdenadas],
  );

  const listaFases: FaseClienteInfo[] = [
    fases.ritual,
    fases.diseno,
    fases.consulta,
    fases.sesion,
  ];

  const ejecutarAccionFase = (fase: FaseClienteInfo) => {
    if (fase.accionTipo === 'editar_cliente') {
      onEditarCliente(cliente);
      return;
    }
    if (fase.accionTipo === 'abrir_sesion' && fase.sesionId) {
      onSeleccionarSesion(fase.sesionId);
      return;
    }
    onNuevaSesionParaCliente(cliente.ID_cliente);
  };

  const ejecutarAccionPaso = (accion: AccionPasoFlujo, sesionId?: string) => {
    if (accion === 'editar_cliente') {
      onEditarCliente(cliente);
      return;
    }
    if (accion === 'nueva_sesion' || !sesionId) {
      onNuevaSesionParaCliente(cliente.ID_cliente);
      return;
    }
    onSeleccionarSesion(sesionId);
  };

  const etiquetaEstadoFase = (estado: EstadoFaseCliente): string => {
    if (estado === 'completada') return t('flujo.estado.completada');
    if (estado === 'en_proceso') return t('flujo.estado.en_proceso');
    return t('flujo.estado.pendiente');
  };

  const etiquetaAccionPaso = (accion: AccionPasoFlujo): string => {
    if (accion === 'empezar_sesion') return t('flujo.btn.empezar');
    if (accion === 'editar_cliente') return t('flujo.btn.completar');
    if (accion === 'cerrar_sesion') return t('flujo.btn.revisar');
    return t('flujo.btn.abrir');
  };

  return (
    <div className="space-y-5">
      {/* PASO B5: Resumen de flujo */}
      <section className="p-4 rounded-[4px] border border-[var(--color-acento-secundario)]/35 bg-[var(--color-papel-claro)]/85 space-y-3">
        <div className="flex items-start justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/12 pb-2.5">
          <div className="flex items-center gap-2">
            <Sparkles
              className="w-4 h-4 text-[var(--color-acento-secundario)] shrink-0"
              aria-hidden="true"
            />
            <div>
              <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                {t('flujo.resumenTitulo')}
              </h3>
              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                {t('flujo.resumenSubtitulo')}
              </p>
            </div>
          </div>
          <MetalBadge
            label={String(pasosFlujo.length)}
            tono={pasosFlujo.length > 0 ? 'cobre' : 'ok'}
          />
        </div>

        {pasosFlujo.length === 0 ? (
          <p className="text-xs text-[var(--color-exito)] font-medium flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('flujo.resumenCompleto')}</span>
          </p>
        ) : (
          <ol className="space-y-2">
            {pasosFlujo.map((paso) => (
              <li
                key={paso.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-2.5 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 bg-[var(--color-superficie-tarjeta)]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--color-acento-secundario)]/15 text-[var(--color-acento-secundario)] text-[11px] font-mono font-bold shrink-0">
                      {paso.numero}
                    </span>
                    <span className="text-xs font-semibold text-[var(--color-texto-oscuro)]">
                      {paso.titulo}
                    </span>
                  </div>
                  {paso.detalle && (
                    <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] mt-0.5 pl-7">
                      {paso.detalle}
                    </p>
                  )}
                </div>
                <DinkyMotionButton
                  type="button"
                  onClick={() => ejecutarAccionPaso(paso.accionTipo, paso.sesionId)}
                  className="self-start sm:self-center shrink-0 min-h-[32px] px-3 py-1.5 text-xs font-medium rounded-[4px] bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] hover:bg-[var(--color-acento-secundario-oscuro)] inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento-secundario)]"
                >
                  {paso.accionTipo === 'empezar_sesion' ? (
                    <Play className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  )}
                  <span>{etiquetaAccionPaso(paso.accionTipo)}</span>
                </DinkyMotionButton>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* PASO B1: Fases del cliente */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/15 pb-1.5">
          <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
            {t('flujo.fasesTitulo')}
          </h3>
          <span className="text-[11px] font-mono tabular-nums text-[var(--color-texto-oscuro-suave)]">
            {listaFases.filter((f) => f.estado === 'completada').length}/{listaFases.length}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {listaFases.map((fase) => {
            const IconoFase = iconoDeFase(fase.id);
            const IconoEstado = iconoDeEstadoFase(fase.estado);
            return (
              <div
                key={fase.id}
                className="p-3 rounded-[4px] border border-[var(--color-texto-oscuro)]/18 bg-[var(--color-papel-claro)]/70 flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <IconoFase
                        className="w-3.5 h-3.5 text-[var(--color-acento-secundario)] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold text-[var(--color-texto-oscuro)] truncate">
                        {t(`flujo.fase.${fase.id}`)}
                      </span>
                    </div>
                    <MetalBadge
                      label={etiquetaEstadoFase(fase.estado)}
                      tono={tonoDeEstadoFase(fase.estado)}
                    />
                  </div>
                  <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] leading-relaxed flex items-start gap-1.5">
                    <IconoEstado
                      className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                        fase.estado === 'completada'
                          ? 'text-[var(--color-exito)]'
                          : fase.estado === 'en_proceso'
                            ? 'text-[var(--color-acento-secundario)]'
                            : 'text-[var(--color-advertencia)]'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{fase.resumen}</span>
                  </p>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => ejecutarAccionFase(fase)}
                    className={`min-h-[30px] px-2.5 py-1 text-[11px] font-medium rounded-[4px] border transition-colors inline-flex items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento-secundario)] ${
                      fase.estado === 'completada'
                        ? 'border-[var(--color-texto-oscuro)]/20 bg-[var(--color-superficie-tarjeta)] text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel)]'
                        : 'border-[var(--color-acento-secundario)] bg-[var(--color-acento-secundario)]/10 text-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario)] hover:text-[var(--color-texto-claro)]'
                    }`}
                  >
                    <span>
                      {fase.estado === 'completada'
                        ? t('flujo.btn.revisar')
                        : t('flujo.btn.completar')}
                    </span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* PASO B2: Sesiones desplegables del cliente */}
      <section className="border-t border-[var(--color-texto-oscuro)]/15 pt-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSesionesAbiertas((v) => !v)}
            aria-expanded={sesionesAbiertas}
            className="min-h-[32px] inline-flex items-center gap-2 text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)] hover:text-[var(--color-acento-secundario)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento-secundario)]"
          >
            <span>
              {t('flujo.sesionesTitulo')} ({sesionesOrdenadas.length})
            </span>
            {sesionesAbiertas ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onNuevaSesionParaCliente(cliente.ID_cliente)}
            className="min-h-[30px] px-2 text-xs font-medium text-[var(--color-acento-secundario)] hover:underline whitespace-nowrap"
          >
            + Nueva sesión
          </button>
        </div>

        {sesionesAbiertas && (
          sesionesOrdenadas.length === 0 ? (
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] border border-[var(--color-texto-oscuro)]/15 rounded-[4px] bg-[var(--color-papel-claro)]/55 px-3.5 py-3">
              {t('flujo.sesionesVacio')}
            </p>
          ) : (
            <div className="divide-y divide-[var(--color-texto-oscuro)]/15 border border-[var(--color-texto-oscuro)]/20 rounded-[4px] bg-[var(--color-papel-claro)]/60">
              {sesionesOrdenadas.map((s) => {
                const faltantes = calcularFaltantesSesion(s, cliente);
                return (
                  <button
                    key={s.ID_sesion}
                    type="button"
                    onClick={() => onSeleccionarSesion(s.ID_sesion)}
                    className="w-full min-h-[48px] text-left px-3.5 py-3 hover:bg-[var(--color-papel)]/70 transition-colors flex items-start justify-between gap-3 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--color-acento-secundario)]"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                          {s.Fecha_sesión || 'Sin fecha'}
                        </span>
                        <EstadoMetalBadge estado={s.Estado} />
                        <span className="font-mono text-[11px] text-[var(--color-texto-oscuro-suave)] tabular-nums">
                          {s.ID_sesion}
                        </span>
                      </div>
                      {faltantes.length > 0 && s.Estado !== 'Cancelada' && (
                        <p className="text-[11px] text-[var(--color-advertencia)] leading-snug">
                          {t('flujo.faltan', { items: faltantes.join(', ') })}
                        </p>
                      )}
                    </div>
                    <span className="text-xs font-medium text-[var(--color-acento-secundario)] whitespace-nowrap shrink-0 mt-0.5 inline-flex items-center gap-1">
                      Ver detalle
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>
          )
        )}
      </section>
    </div>
  );
};
