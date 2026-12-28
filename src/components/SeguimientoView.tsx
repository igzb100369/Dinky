import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  PenTool,
  Sparkles,
} from 'lucide-react';
import { type Cliente, type Sesion } from '../types/dinky';
import { buscarClienteDeSesion, construirMapaClientes } from '../utils/panelOperativo';
import { BinderClip, EstadoMetalBadge, MetalBadge } from './DinkyMotifs';

type FiltroSeguimiento =
  | 'todos'
  | 'boceto_pendiente'
  | 'aprobacion_pendiente'
  | 'retoque_pendiente';

interface SeguimientoViewProps {
  sesiones: Sesion[];
  clientes: Cliente[];
  cargando: boolean;
  onVerDetalleSesion: (sesionId: string) => void;
}

export const SeguimientoView: React.FC<SeguimientoViewProps> = ({
  sesiones,
  clientes,
  cargando,
  onVerDetalleSesion,
}) => {
  const [filtro, setFiltro] = useState<FiltroSeguimiento>('todos');
  const mapaClientes = useMemo(() => construirMapaClientes(clientes), [clientes]);

  const clasificadas = useMemo(() => {
    const bocetoPendiente: Sesion[] = [];
    const aprobacionPendiente: Sesion[] = [];
    const retoquePendiente: Sesion[] = [];

    for (const s of sesiones) {
      if (s.Estado === 'Cancelada') continue;
      const estadoBoceto = (s.Boceto_estado ?? '').trim();
      const activa =
        s.Estado === 'Pendiente' ||
        s.Estado === 'Confirmada' ||
        s.Estado === 'En proceso';

      if (estadoBoceto === 'Pendiente' || estadoBoceto === 'Rechazado') {
        bocetoPendiente.push(s);
      } else if (activa && estadoBoceto === '' && s.Estado === 'Confirmada') {
        // Sesión confirmada aún sin estado de boceto asignado
        bocetoPendiente.push(s);
      }

      if (estadoBoceto === 'Enviado') {
        aprobacionPendiente.push(s);
      }

      if ((s.Fecha_retoque ?? '').trim()) {
        retoquePendiente.push(s);
      }
    }

    const idsTodos = new Set<string>([
      ...bocetoPendiente.map((s) => s.ID_sesion),
      ...aprobacionPendiente.map((s) => s.ID_sesion),
      ...retoquePendiente.map((s) => s.ID_sesion),
    ]);
    const todos = sesiones
      .filter((s) => idsTodos.has(s.ID_sesion))
      .sort((a, b) =>
        (a.Fecha_sesión || '9999-99-99').localeCompare(b.Fecha_sesión || '9999-99-99'),
      );

    return { todos, bocetoPendiente, aprobacionPendiente, retoquePendiente };
  }, [sesiones]);

  const visibles =
    filtro === 'boceto_pendiente'
      ? clasificadas.bocetoPendiente
      : filtro === 'aprobacion_pendiente'
        ? clasificadas.aprobacionPendiente
        : filtro === 'retoque_pendiente'
          ? clasificadas.retoquePendiente
          : clasificadas.todos;

  const pestañas: Array<{
    id: FiltroSeguimiento;
    label: string;
    count: number;
  }> = [
    { id: 'todos', label: 'Todos', count: clasificadas.todos.length },
    {
      id: 'boceto_pendiente',
      label: 'Boceto pendiente',
      count: clasificadas.bocetoPendiente.length,
    },
    {
      id: 'aprobacion_pendiente',
      label: 'Aprobación pendiente',
      count: clasificadas.aprobacionPendiente.length,
    },
    {
      id: 'retoque_pendiente',
      label: 'Retoque pendiente',
      count: clasificadas.retoquePendiente.length,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="dinky-paper-sheet p-5 sm:p-6 space-y-6">
        <BinderClip />

        <div className="border-b border-[var(--color-texto-oscuro)]/15 pb-4 flex items-center gap-2.5">
          <ClipboardCheck className="w-5 h-5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
          <div>
            <h2 className="font-heading text-xl font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              Seguimiento de diseño y post-cuidado
            </h2>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
              Sesiones con boceto pendiente, esperando aprobación del cliente o con fecha de retoque programada.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {pestañas.map((p) => {
            const activo = filtro === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setFiltro(p.id)}
                className={`px-3.5 py-2 rounded-[4px] border text-xs font-medium inline-flex items-center gap-2 transition-colors ${
                  activo
                    ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] border-[var(--color-texto-oscuro)]'
                    : 'bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro)] border-[var(--color-texto-oscuro)]/20 hover:bg-[var(--color-papel)]'
                }`}
              >
                <span>{p.label}</span>
                <span
                  className={`font-mono text-[11px] px-1.5 py-0.5 rounded tabular-nums ${
                    activo ? 'bg-white/15 text-white' : 'bg-white text-[var(--color-texto-oscuro)]'
                  }`}
                >
                  {p.count}
                </span>
              </button>
            );
          })}
        </div>

        {cargando ? (
          <div className="space-y-3">
            <div className="h-20 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
            <div className="h-20 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
          </div>
        ) : visibles.length === 0 ? (
          <div className="p-8 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] flex items-center gap-3 text-sm text-[var(--color-exito)]">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>No hay sesiones pendientes en esta categoría.</span>
          </div>
        ) : (
          <ul className="space-y-3">
            {visibles.map((s) => {
              const cli = buscarClienteDeSesion(s, mapaClientes);
              const estadoBoceto = s.Boceto_estado || 'Sin iniciar';
              const tonoBoceto =
                estadoBoceto === 'Aprobado'
                  ? 'ok'
                  : estadoBoceto === 'Enviado'
                    ? 'cobre'
                    : estadoBoceto === 'Rechazado'
                      ? 'critico'
                      : 'alerta';
              const checksCompletos = [
                s.Curacion_limpieza,
                s.Curacion_crema,
                s.Curacion_proteccion,
              ].filter(Boolean).length;

              return (
                <li
                  key={s.ID_sesion}
                  className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--color-texto-oscuro)]">
                        {s.ID_sesion}
                      </span>
                      <span className="text-sm font-semibold text-[var(--color-texto-oscuro)] truncate">
                        {cli?.Nombre ?? s.Correo_cliente}
                      </span>
                      <EstadoMetalBadge estado={s.Estado} />
                      <MetalBadge label={`Boceto: ${estadoBoceto}`} tono={tonoBoceto} />
                      {s.Fecha_retoque && (
                        <MetalBadge
                          label={`Retoque: ${s.Fecha_retoque}`}
                          tono="cobre"
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--color-texto-oscuro-suave)]">
                      <span>Fecha sesión: {s.Fecha_sesión || 'Sin fecha'}</span>
                      <span>·</span>
                      <span>Zona: {s.Zona || 'Por definir'}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        Post-cuidado: {checksCompletos}/3
                      </span>
                    </div>

                    {(s.Boceto_notas || s.Curacion_notas) && (
                      <p className="text-xs text-[var(--color-texto-oscuro-suave)] line-clamp-2 flex items-start gap-1.5">
                        <PenTool className="w-3 h-3 shrink-0 mt-0.5 text-[var(--color-cobre-oscuro)]" />
                        <span>{s.Boceto_notas || s.Curacion_notas}</span>
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onVerDetalleSesion(s.ID_sesion)}
                    className="self-start md:self-auto px-3 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    Gestionar
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
