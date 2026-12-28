import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Search,
  Trash2,
} from 'lucide-react';
import { eliminarErrorLog, subscribeErrores } from '../services/dinkyDb';
import { obtenerMensajeCargaAleatorio } from '../utils/personalidadDinky';
import { type ErrorLogEntry } from '../types/dinky';
import { BinderClip, DinkyMotionButton, MetalBadge } from './DinkyMotifs';
import { formatFechaHora } from '../utils/formatoRegional';
import { useTranslation } from '../i18n';

function formatearFechaHora(iso: string, locale?: string): string {
  if (!iso) return 'Reciente';
  return formatFechaHora(iso, locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export const ErroresView: React.FC = () => {
  useTranslation();
  const [errores, setErrores] = useState<ErrorLogEntry[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtroOrigen, setFiltroOrigen] = useState<'todos' | 'publico' | 'estudio'>(
    'todos',
  );
  const [expandidos, setExpandidos] = useState<Record<string, boolean>>({});
  const [eliminandoId, setEliminandoId] = useState<string | null>(null);

  useEffect(() => {
    setCargando(true);
    const unsub = subscribeErrores(
      (items) => {
        setErrores(items);
        setErrorCarga(null);
        setCargando(false);
      },
      (err) => {
        setErrorCarga(err.message);
        setCargando(false);
      },
      50,
    );
    return () => unsub();
  }, []);

  const erroresFiltrados = useMemo(() => {
    const term = busqueda.trim().toLowerCase();
    return errores.filter((item) => {
      if (filtroOrigen === 'publico' && item.Usuario !== 'público') return false;
      if (filtroOrigen === 'estudio' && item.Usuario === 'público') return false;
      if (!term) return true;
      return (
        item.Mensaje.toLowerCase().includes(term) ||
        item.Contexto.toLowerCase().includes(term) ||
        item.Usuario.toLowerCase().includes(term) ||
        item.id.toLowerCase().includes(term)
      );
    });
  }, [errores, busqueda, filtroOrigen]);

  const toggleStack = (id: string) => {
    setExpandidos((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleEliminar = async (id: string) => {
    setEliminandoId(id);
    try {
      await eliminarErrorLog(id);
    } finally {
      setEliminandoId(null);
    }
  };

  return (
    <section className="dinky-paper-sheet p-6 sm:p-8 space-y-6">
      <BinderClip />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[var(--color-texto-oscuro)]/15 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
            <h2 className="font-heading text-xl font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              Errores registrados
            </h2>
            <MetalBadge
              label={`${errores.length} / 50`}
              tono={errores.length > 0 ? 'alerta' : 'ok'}
            />
          </div>
          <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-1">
            Últimos 50 fallos técnicos registrados de forma silenciosa en Firestore sin exponer detalles al cliente.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[var(--color-texto-oscuro-suave)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por mensaje, contexto o usuario..."
            aria-label="Buscar errores"
            className="dinky-input-paper w-full pl-9 pr-3.5 py-2 text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: 'todos', label: 'Todos' },
              { id: 'publico', label: 'Público' },
              { id: 'estudio', label: 'Estudio' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltroOrigen(f.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-[4px] border transition-colors whitespace-nowrap ${
                filtroOrigen === f.id
                  ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] border-[var(--color-texto-oscuro)]'
                  : 'bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro-suave)] border-[var(--color-texto-oscuro)]/20 hover:text-[var(--color-texto-oscuro)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {errorCarga && (
        <div className="p-3.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
          No se pudo cargar el historial de errores: {errorCarga}
        </div>
      )}

      {cargando ? (
        <div className="py-10 text-center text-xs text-[var(--color-texto-oscuro-suave)]">
          {obtenerMensajeCargaAleatorio()}
        </div>
      ) : erroresFiltrados.length === 0 ? (
        <div className="dinky-paper-inset p-8 text-center space-y-1.5">
          <p className="text-sm font-medium text-[var(--color-texto-oscuro)]">
            {errores.length === 0
              ? 'Sin errores registrados.'
              : 'No hay errores que coincidan con tu filtro.'}
          </p>
          <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
            {errores.length === 0
              ? 'Cuando ocurra un fallo de red, validación o permisos, aparecerá aquí automáticamente.'
              : 'Prueba limpiando la búsqueda o cambiando el filtro de origen.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {erroresFiltrados.map((item) => {
            const abierto = Boolean(expandidos[item.id]);
            const esPublico = item.Usuario === 'público';
            return (
              <article
                key={item.id}
                className="dinky-paper-inset p-4 space-y-2.5 border border-[var(--color-texto-oscuro)]/15"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-mono tabular-nums text-[var(--color-texto-oscuro-suave)]">
                        {formatearFechaHora(item.Timestamp)}
                      </span>
                      <MetalBadge
                        label={item.Usuario}
                        tono={esPublico ? 'cobre' : 'neutral'}
                      />
                      <span className="font-mono text-[var(--color-texto-oscuro-suave)]">{item.id}</span>
                    </div>
                    <div className="text-xs font-semibold text-[var(--color-acento-secundario)] break-words">
                      {item.Contexto}
                    </div>
                  </div>

                  <DinkyMotionButton
                    type="button"
                    disabled={eliminandoId === item.id}
                    onClick={() => void handleEliminar(item.id)}
                    title="Eliminar registro"
                    className="self-start px-2.5 py-1 border border-[var(--color-texto-oscuro)]/20 bg-white/80 hover:border-[var(--color-acento-secundario)] hover:text-[var(--color-acento-secundario)] text-[var(--color-texto-oscuro-suave)] text-[11px] font-medium rounded-[4px] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    Descartar
                  </DinkyMotionButton>
                </div>

                <p className="text-xs text-[var(--color-texto-oscuro)] bg-white/80 border border-[var(--color-texto-oscuro)]/12 rounded-[4px] p-3 font-mono break-words whitespace-pre-wrap">
                  {item.Mensaje}
                </p>

                {item.Stack && (
                  <div>
                    <button
                      type="button"
                      onClick={() => toggleStack(item.id)}
                      className="text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] inline-flex items-center gap-1"
                    >
                      {abierto ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          Ocultar traza técnica
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          Ver traza técnica
                        </>
                      )}
                    </button>
                    {abierto && (
                      <pre className="mt-2 p-3 bg-[var(--color-texto-oscuro)] text-[var(--color-papel)] text-[11px] rounded-[4px] overflow-x-auto max-h-48 whitespace-pre-wrap break-words">
                        {item.Stack}
                      </pre>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
