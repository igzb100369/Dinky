import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Calendar, Search, User, X } from 'lucide-react';
import { Cliente, Sesion } from '../types/dinky';
import { obtenerMensajeCargaAleatorio, TONO_DINKY } from '../utils/personalidadDinky';
import { EstadoMetalBadge } from './DinkyMotifs';

interface BuscadorGlobalPanelProps {
  idPrefix: string;
  clientes: Cliente[];
  sesiones: Sesion[];
  sesionCodigos: Record<string, string>;
  cargando: boolean;
  onSeleccionarCliente: (clienteId: string) => void;
  onSeleccionarSesion: (sesionId: string) => void;
  className?: string;
}

type ResultadoItem =
  | { tipo: 'cliente'; id: string; cliente: Cliente }
  | { tipo: 'sesion'; id: string; sesion: Sesion; codigo: string };

const LIMITE_INICIAL_GRUPO = 6;

function normalizarTexto(valor: string | undefined | null): string {
  return (valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function puntuarCoincidencia(campos: string[], consulta: string): number {
  let mejor = 0;
  for (const campo of campos) {
    const norm = normalizarTexto(campo);
    if (!norm) continue;
    if (norm === consulta) return 3;
    if (norm.startsWith(consulta)) {
      mejor = Math.max(mejor, 2);
    } else if (norm.includes(consulta)) {
      mejor = Math.max(mejor, 1);
    }
  }
  return mejor;
}

export const BuscadorGlobalPanel: React.FC<BuscadorGlobalPanelProps> = ({
  idPrefix,
  clientes,
  sesiones,
  sesionCodigos,
  cargando,
  onSeleccionarCliente,
  onSeleccionarSesion,
  className = '',
}) => {
  const [consulta, setConsulta] = useState('');
  const [abierto, setAbierto] = useState(false);
  const [indiceActivo, setIndiceActivo] = useState(-1);
  const [verTodosClientes, setVerTodosClientes] = useState(false);
  const [verTodasSesiones, setVerTodasSesiones] = useState(false);

  const contenedorRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const consultaNorm = useMemo(() => normalizarTexto(consulta), [consulta]);
  const mostrarPanel = abierto && consultaNorm.length > 0;

  const nombreClientePorId = useMemo(() => {
    const mapa = new Map<string, string>();
    for (const c of clientes) {
      if (c.ID_cliente) mapa.set(c.ID_cliente, c.Nombre);
    }
    return mapa;
  }, [clientes]);

  const { clientesCoincidentes, sesionesCoincidentes } = useMemo(() => {
    if (!consultaNorm) {
      return {
        clientesCoincidentes: [] as Cliente[],
        sesionesCoincidentes: [] as Array<{ sesion: Sesion; codigo: string }>,
      };
    }

    const cliConPuntaje: Array<{ cliente: Cliente; puntaje: number }> = [];
    for (const c of clientes) {
      const puntaje = puntuarCoincidencia([c.Nombre, c.Correo], consultaNorm);
      if (puntaje > 0) {
        cliConPuntaje.push({ cliente: c, puntaje });
      }
    }
    cliConPuntaje.sort((a, b) => {
      if (b.puntaje !== a.puntaje) return b.puntaje - a.puntaje;
      return a.cliente.Nombre.localeCompare(b.cliente.Nombre, 'es');
    });

    const sesConPuntaje: Array<{
      sesion: Sesion;
      codigo: string;
      puntaje: number;
    }> = [];
    for (const s of sesiones) {
      const codigo = (s.Codigo_cita || sesionCodigos[s.ID_sesion] || '').trim();
      const puntaje = puntuarCoincidencia(
        [s.ID_sesion, codigo, s.Arquetipo],
        consultaNorm,
      );
      if (puntaje > 0) {
        sesConPuntaje.push({ sesion: s, codigo, puntaje });
      }
    }
    sesConPuntaje.sort((a, b) => {
      if (b.puntaje !== a.puntaje) return b.puntaje - a.puntaje;
      return (b.sesion.Fecha_sesión || '').localeCompare(
        a.sesion.Fecha_sesión || '',
      );
    });

    return {
      clientesCoincidentes: cliConPuntaje.map((item) => item.cliente),
      sesionesCoincidentes: sesConPuntaje.map(({ sesion, codigo }) => ({
        sesion,
        codigo,
      })),
    };
  }, [clientes, sesiones, sesionCodigos, consultaNorm]);

  const clientesVisibles = verTodosClientes
    ? clientesCoincidentes
    : clientesCoincidentes.slice(0, LIMITE_INICIAL_GRUPO);

  const sesionesVisibles = verTodasSesiones
    ? sesionesCoincidentes
    : sesionesCoincidentes.slice(0, LIMITE_INICIAL_GRUPO);

  const itemsVisibles = useMemo<ResultadoItem[]>(() => {
    const lista: ResultadoItem[] = [];
    for (const cliente of clientesVisibles) {
      lista.push({ tipo: 'cliente', id: cliente.ID_cliente, cliente });
    }
    for (const { sesion, codigo } of sesionesVisibles) {
      lista.push({ tipo: 'sesion', id: sesion.ID_sesion, sesion, codigo });
    }
    return lista;
  }, [clientesVisibles, sesionesVisibles]);

  const totalResultados =
    clientesCoincidentes.length + sesionesCoincidentes.length;

  useEffect(() => {
    setIndiceActivo(itemsVisibles.length > 0 ? 0 : -1);
  }, [consultaNorm, itemsVisibles.length]);

  useEffect(() => {
    setVerTodosClientes(false);
    setVerTodasSesiones(false);
  }, [consultaNorm]);

  useEffect(() => {
    if (!abierto) return;
    const handleClickFuera = (event: MouseEvent) => {
      if (
        contenedorRef.current &&
        !contenedorRef.current.contains(event.target as Node)
      ) {
        setAbierto(false);
      }
    };
    document.addEventListener('mousedown', handleClickFuera);
    return () => document.removeEventListener('mousedown', handleClickFuera);
  }, [abierto]);

  const seleccionarItem = (item: ResultadoItem) => {
    setAbierto(false);
    setConsulta('');
    setIndiceActivo(-1);
    if (item.tipo === 'cliente') {
      onSeleccionarCliente(item.id);
    } else {
      onSeleccionarSesion(item.id);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      if (abierto) {
        e.preventDefault();
        setAbierto(false);
      } else if (consulta) {
        e.preventDefault();
        setConsulta('');
      }
      return;
    }

    if (!mostrarPanel || itemsVisibles.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndiceActivo((prev) => (prev + 1) % itemsVisibles.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndiceActivo((prev) =>
        prev <= 0 ? itemsVisibles.length - 1 : prev - 1,
      );
    } else if (e.key === 'Enter' && indiceActivo >= 0) {
      e.preventDefault();
      const elegido = itemsVisibles[indiceActivo];
      if (elegido) seleccionarItem(elegido);
    }
  };

  const inputId = `buscador-global-${idPrefix}`;
  const listboxId = `buscador-global-resultados-${idPrefix}`;
  const opcionActivaId =
    mostrarPanel && indiceActivo >= 0 && itemsVisibles[indiceActivo]
      ? `${idPrefix}-res-${itemsVisibles[indiceActivo].tipo}-${itemsVisibles[indiceActivo].id}`
      : undefined;

  return (
    <div ref={contenedorRef} className={`no-print relative ${className}`}>
      <label htmlFor={inputId} className="sr-only">
        Buscar clientes o sesiones
      </label>
      <div className="relative flex items-center">
        <Search
          className="w-4 h-4 text-[var(--color-texto-claro-suave)] pointer-events-none absolute left-3"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          aria-expanded={mostrarPanel}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={opcionActivaId}
          value={consulta}
          onFocus={() => {
            if (consultaNorm.length > 0) setAbierto(true);
          }}
          onChange={(e) => {
            const valor = e.target.value;
            setConsulta(valor);
            setAbierto(valor.trim().length > 0);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Buscar cliente, correo, ID, código o arquetipo..."
          className="w-full pl-9 pr-8 py-2 bg-[var(--color-fondo-oscuro)] border border-[var(--color-borde)]/60 rounded-[4px] text-xs text-[var(--color-texto-claro)] placeholder:text-[var(--color-texto-meta)] focus:outline-none focus:border-[var(--color-acento)] transition-colors"
        />
        {consulta && (
          <button
            type="button"
            onClick={() => {
              setConsulta('');
              setAbierto(false);
              setIndiceActivo(-1);
              inputRef.current?.focus();
            }}
            aria-label="Limpiar búsqueda"
            className="absolute right-2 p-0.5 text-[var(--color-texto-claro-suave)] hover:text-[var(--color-texto-claro)] rounded transition-colors"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {mostrarPanel && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Resultados de búsqueda global"
          className="absolute left-0 right-0 mt-1.5 bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/25 rounded-[4px] shadow-xl max-h-[70vh] overflow-y-auto z-50 text-[var(--color-texto-oscuro)]"
        >
          {cargando && totalResultados === 0 ? (
            <div className="px-4 py-5 text-xs text-[var(--color-texto-oscuro-suave)] text-center">
              {obtenerMensajeCargaAleatorio()}
            </div>
          ) : totalResultados === 0 ? (
            <div className="px-4 py-5 text-xs text-[var(--color-texto-oscuro-suave)] text-center">
              {TONO_DINKY.sinDatos}
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-texto-oscuro)]/15">
              {clientesCoincidentes.length > 0 && (
                <div className="py-1.5">
                  <div className="px-3.5 py-1.5 flex items-center justify-between text-[11px] font-heading font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                    <span>Clientes</span>
                    <span className="font-mono tabular-nums">
                      {clientesCoincidentes.length}
                    </span>
                  </div>
                  {clientesVisibles.map((cliente, idx) => {
                    const activo = indiceActivo === idx;
                    return (
                      <button
                        key={cliente.ID_cliente}
                        id={`${idPrefix}-res-cliente-${cliente.ID_cliente}`}
                        type="button"
                        role="option"
                        aria-selected={activo}
                        onMouseEnter={() => setIndiceActivo(idx)}
                        onClick={() =>
                          seleccionarItem({
                            tipo: 'cliente',
                            id: cliente.ID_cliente,
                            cliente,
                          })
                        }
                        className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                          activo ? 'bg-[var(--color-papel)]' : 'hover:bg-[var(--color-papel)]/60'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <User
                            className="w-4 h-4 text-[var(--color-acento-secundario)] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[var(--color-texto-oscuro)] truncate">
                              {cliente.Nombre || 'Sin nombre'}
                            </div>
                            <div className="text-[11px] text-[var(--color-texto-oscuro-suave)] truncate">
                              {cliente.Correo || 'Sin correo'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono text-[10px] text-[var(--color-texto-oscuro-suave)] tabular-nums">
                            {cliente.ID_cliente}
                          </span>
                          <ArrowRight
                            className="w-3.5 h-3.5 text-[var(--color-texto-oscuro-suave)]"
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    );
                  })}
                  {!verTodosClientes &&
                    clientesCoincidentes.length > LIMITE_INICIAL_GRUPO && (
                      <button
                        type="button"
                        onClick={() => setVerTodosClientes(true)}
                        className="w-full px-3.5 py-2 text-left text-[11px] font-medium text-[var(--color-acento-secundario)] hover:bg-[var(--color-papel)]/50 transition-colors"
                      >
                        Ver {clientesCoincidentes.length - LIMITE_INICIAL_GRUPO}{' '}
                        clientes más
                      </button>
                    )}
                </div>
              )}

              {sesionesCoincidentes.length > 0 && (
                <div className="py-1.5">
                  <div className="px-3.5 py-1.5 flex items-center justify-between text-[11px] font-heading font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                    <span>Sesiones</span>
                    <span className="font-mono tabular-nums">
                      {sesionesCoincidentes.length}
                    </span>
                  </div>
                  {sesionesVisibles.map(({ sesion, codigo }, idx) => {
                    const indiceGlobal = clientesVisibles.length + idx;
                    const activo = indiceActivo === indiceGlobal;
                    const nombreCliente = nombreClientePorId.get(sesion.Cliente_ID);
                    return (
                      <button
                        key={sesion.ID_sesion}
                        id={`${idPrefix}-res-sesion-${sesion.ID_sesion}`}
                        type="button"
                        role="option"
                        aria-selected={activo}
                        onMouseEnter={() => setIndiceActivo(indiceGlobal)}
                        onClick={() =>
                          seleccionarItem({
                            tipo: 'sesion',
                            id: sesion.ID_sesion,
                            sesion,
                            codigo,
                          })
                        }
                        className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                          activo ? 'bg-[var(--color-papel)]' : 'hover:bg-[var(--color-papel)]/60'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <Calendar
                            className="w-4 h-4 text-[var(--color-acento-secundario)] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-xs font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                                {sesion.ID_sesion}
                              </span>
                              {codigo && (
                                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-[2px] border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-crema)] text-[var(--color-texto-oscuro)] tabular-nums">
                                  {codigo}
                                </span>
                              )}
                              {sesion.Arquetipo && (
                                <span className="text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] truncate">
                                  · {sesion.Arquetipo}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[var(--color-texto-oscuro-suave)] truncate mt-0.5">
                              {nombreCliente || sesion.Correo_cliente || 'Sin cliente'}
                              {sesion.Fecha_sesión
                                ? ` · ${sesion.Fecha_sesión}`
                                : ''}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <EstadoMetalBadge estado={sesion.Estado} />
                          <ArrowRight
                            className="w-3.5 h-3.5 text-[var(--color-texto-oscuro-suave)]"
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    );
                  })}
                  {!verTodasSesiones &&
                    sesionesCoincidentes.length > LIMITE_INICIAL_GRUPO && (
                      <button
                        type="button"
                        onClick={() => setVerTodasSesiones(true)}
                        className="w-full px-3.5 py-2 text-left text-[11px] font-medium text-[var(--color-acento-secundario)] hover:bg-[var(--color-papel)]/50 transition-colors"
                      >
                        Ver {sesionesCoincidentes.length - LIMITE_INICIAL_GRUPO}{' '}
                        sesiones más
                      </button>
                    )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
