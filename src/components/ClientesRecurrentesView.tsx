import React, { useMemo } from 'react';
import { ArrowRight, Calendar, Repeat, User } from 'lucide-react';
import { normalizarCorreo } from '../engine/archetypeEngine';
import { Cliente, Sesion } from '../types/dinky';
import {
  obtenerVecesRitualCliente,
  sesionTieneRitualCompletado,
} from '../utils/panelOperativo';
import {
  BinderClip,
  DinkyMotionButton,
  EstadoMetalBadge,
  MetalBadge,
} from './DinkyMotifs';

interface ClientesRecurrentesViewProps {
  clientes: Cliente[];
  sesiones: Sesion[];
  cargando: boolean;
  onVerFichaCliente: (clienteId: string) => void;
  onVerDetalleSesion?: (sesionId: string) => void;
}

interface EntradaHistorialArquetipo {
  sesionId: string;
  arquetipo: string;
  fecha: string;
}

interface ClienteRecurrenteResumen {
  cliente: Cliente;
  vecesRitual: number;
  historialArquetipos: EntradaHistorialArquetipo[];
  ultimaSesion: Sesion | null;
}

function compararSesionesAsc(a: Sesion, b: Sesion): number {
  const fa = (a.Fecha_sesión || '').trim();
  const fb = (b.Fecha_sesión || '').trim();
  if (fa !== fb) return fa.localeCompare(fb);
  return (a.ID_sesion || '').localeCompare(b.ID_sesion || '');
}

export const ClientesRecurrentesView: React.FC<ClientesRecurrentesViewProps> = ({
  clientes,
  sesiones,
  cargando,
  onVerFichaCliente,
  onVerDetalleSesion,
}) => {
  const recurrentes = useMemo<ClienteRecurrenteResumen[]>(() => {
    const sesionesPorId = new Map<string, Sesion[]>();
    const sesionesPorCorreo = new Map<string, Sesion[]>();

    for (const s of sesiones) {
      if (s.Cliente_ID) {
        const lista = sesionesPorId.get(s.Cliente_ID) ?? [];
        lista.push(s);
        sesionesPorId.set(s.Cliente_ID, lista);
      }
      const correoSes = normalizarCorreo(s.Correo_cliente);
      if (correoSes) {
        const lista = sesionesPorCorreo.get(correoSes) ?? [];
        lista.push(s);
        sesionesPorCorreo.set(correoSes, lista);
      }
    }

    const lista: ClienteRecurrenteResumen[] = [];

    for (const cliente of clientes) {
      const vistas = new Set<string>();
      const asociadas: Sesion[] = [];
      const agregar = (origen?: Sesion[]) => {
        if (!origen) return;
        for (const s of origen) {
          const clave = s.ID_sesion || `${s.Fecha_sesión}_${s.Arquetipo}`;
          if (vistas.has(clave)) continue;
          vistas.add(clave);
          asociadas.push(s);
        }
      };

      agregar(sesionesPorId.get(cliente.ID_cliente));
      agregar(sesionesPorCorreo.get(normalizarCorreo(cliente.Correo)));

      const vecesRitual = obtenerVecesRitualCliente(cliente, asociadas);
      if (vecesRitual <= 1) continue;

      asociadas.sort(compararSesionesAsc);

      const historialArquetipos: EntradaHistorialArquetipo[] = asociadas
        .filter((s) => {
          const arq = (s.Arquetipo || '').trim();
          return (
            sesionTieneRitualCompletado(s) ||
            Boolean(arq && arq !== 'No definido')
          );
        })
        .map((s) => ({
          sesionId: s.ID_sesion,
          arquetipo: (s.Arquetipo || '').trim() || 'No definido',
          fecha: (s.Fecha_sesión || '').trim() || 'Sin fecha',
        }));

      const ultimaSesion =
        asociadas.length > 0 ? asociadas[asociadas.length - 1] : null;

      lista.push({
        cliente,
        vecesRitual,
        historialArquetipos,
        ultimaSesion,
      });
    }

    lista.sort((a, b) => {
      if (b.vecesRitual !== a.vecesRitual) {
        return b.vecesRitual - a.vecesRitual;
      }
      const fa = (a.ultimaSesion?.Fecha_sesión || '').trim();
      const fb = (b.ultimaSesion?.Fecha_sesión || '').trim();
      if (fa !== fb) return fb.localeCompare(fa);
      return (a.cliente.Nombre || '').localeCompare(
        b.cliente.Nombre || '',
        'es',
      );
    });

    return lista;
  }, [clientes, sesiones]);

  const conMasDeTres = useMemo(
    () => recurrentes.filter((r) => r.vecesRitual > 3).length,
    [recurrentes],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-xs sm:text-sm text-[var(--color-texto-claro-suave)]">
          Clientes que han completado el ritual más de una vez (según{' '}
          <span className="font-mono text-[var(--color-texto-claro)]">Veces_ritual</span>).
        </p>
        {!cargando && (
          <div className="text-xs text-[var(--color-texto-claro-suave)] tabular-nums flex flex-wrap items-center gap-2 shrink-0">
            <span>
              {recurrentes.length}{' '}
              {recurrentes.length === 1
                ? 'cliente recurrente'
                : 'clientes recurrentes'}
            </span>
            {conMasDeTres > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[var(--color-acento)]">
                  {conMasDeTres} con más de 3 rituales
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {cargando ? (
        <div className="dinky-paper-sheet p-8 space-y-3">
          <BinderClip />
          <div className="h-5 bg-[var(--color-papel-borde)] rounded w-1/3 animate-pulse" />
          <div className="h-24 bg-[var(--color-papel-claro)] rounded animate-pulse" />
          <div className="h-24 bg-[var(--color-papel-claro)] rounded animate-pulse" />
        </div>
      ) : recurrentes.length === 0 ? (
        <div className="dinky-paper-sheet p-12 text-center">
          <BinderClip />
          <Repeat
            className="w-8 h-8 text-[var(--color-texto-oscuro-suave)] mx-auto mb-3"
            aria-hidden="true"
          />
          <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
            Sin clientes recurrentes
          </h2>
          <p className="mt-1.5 text-sm text-[var(--color-texto-oscuro-suave)] max-w-md mx-auto">
            No hay clientes que hayan repetido el ritual.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {recurrentes.map(
            ({ cliente, vecesRitual, historialArquetipos, ultimaSesion }) => {
              const tonoBadge =
                vecesRitual > 5
                  ? 'critico'
                  : vecesRitual > 3
                    ? 'alerta'
                    : 'cobre';

              return (
                <article
                  key={cliente.ID_cliente}
                  className="dinky-paper-sheet p-5 sm:p-6 space-y-4"
                >
                  <BinderClip />
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        aria-hidden="true"
                        className="w-9 h-9 rounded-[4px] border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] flex items-center justify-center shrink-0 mt-0.5"
                      >
                        <User className="w-4 h-4 text-[var(--color-acento-secundario)]" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)] truncate">
                            {cliente.Nombre || 'Sin nombre'}
                          </h2>
                          <MetalBadge
                            label={`${vecesRitual} rituales`}
                            tono={tonoBadge}
                          />
                        </div>
                        <p className="text-xs font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums truncate mt-0.5">
                          {cliente.ID_cliente} · {cliente.Correo || 'Sin correo'}
                        </p>
                      </div>
                    </div>

                    <DinkyMotionButton
                      type="button"
                      onClick={() => onVerFichaCliente(cliente.ID_cliente)}
                      className="self-start px-3.5 py-2 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] hover:border-[var(--color-texto-oscuro)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <span>Ver ficha</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </DinkyMotionButton>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 border-t border-[var(--color-texto-oscuro)]/15 pt-4">
                    <div className="lg:col-span-7 space-y-2">
                      <h3 className="font-heading text-[11px] font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                        Historial de arquetipos
                      </h3>
                      {historialArquetipos.length === 0 ? (
                        <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                          Sin sesiones con arquetipo cargadas.
                        </p>
                      ) : (
                        <ol className="flex flex-wrap items-center gap-2">
                          {historialArquetipos.map((entrada, idx) => {
                            const esUltimo =
                              idx === historialArquetipos.length - 1;
                            return (
                              <li
                                key={`${entrada.sesionId}-${idx}`}
                                className="inline-flex items-center gap-2"
                              >
                                <div className="px-2.5 py-1.5 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)]">
                                  <div
                                    className={`text-xs font-semibold leading-tight ${
                                      esUltimo &&
                                      entrada.arquetipo !== 'No definido'
                                        ? 'text-[var(--color-acento-secundario)]'
                                        : 'text-[var(--color-texto-oscuro)]'
                                    }`}
                                  >
                                    {entrada.arquetipo}
                                  </div>
                                  <div className="text-[11px] font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums mt-0.5">
                                    {entrada.fecha}
                                  </div>
                                </div>
                                {!esUltimo && (
                                  <ArrowRight
                                    className="w-3.5 h-3.5 text-[var(--color-texto-oscuro-suave)] shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                              </li>
                            );
                          })}
                        </ol>
                      )}
                    </div>

                    <div className="lg:col-span-5 space-y-2">
                      <h3 className="font-heading text-[11px] font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                        Última sesión
                      </h3>
                      {ultimaSesion ? (
                        <div className="dinky-paper-inset rounded-[4px] p-3.5 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {onVerDetalleSesion ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onVerDetalleSesion(ultimaSesion.ID_sesion)
                                }
                                className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--color-texto-oscuro)] hover:text-[var(--color-acento-secundario)] transition-colors tabular-nums"
                              >
                                <Calendar
                                  className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]"
                                  aria-hidden="true"
                                />
                                <span>{ultimaSesion.ID_sesion}</span>
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                                <Calendar
                                  className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]"
                                  aria-hidden="true"
                                />
                                <span>{ultimaSesion.ID_sesion}</span>
                              </span>
                            )}
                            <EstadoMetalBadge estado={ultimaSesion.Estado} />
                          </div>
                          <dl className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                              <dt className="text-[var(--color-texto-oscuro-suave)]">Fecha</dt>
                              <dd className="font-mono font-medium text-[var(--color-texto-oscuro)] tabular-nums mt-0.5">
                                {(ultimaSesion.Fecha_sesión || '').trim() ||
                                  'Sin fecha'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[var(--color-texto-oscuro-suave)]">Arquetipo</dt>
                              <dd className="font-medium text-[var(--color-texto-oscuro)] mt-0.5 truncate">
                                {(ultimaSesion.Arquetipo || '').trim() ||
                                  'No definido'}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      ) : (
                        <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                          Sin sesiones cargadas.
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
            },
          )}
        </div>
      )}
    </div>
  );
};
