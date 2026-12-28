import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  FolderKanban,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  type CategoriaServicioConfig,
  type ServicioEstudioItem,
} from '../data/serviciosEstudio';
import {
  actualizarCategoriaServicio,
  crearCategoriaServicio,
  eliminarCategoriaServicio,
  inicializarCategoriasServicioDefault,
  reordenarCategoriasServicio,
  SERVICIOS_ESTUDIO_PRINCIPAL_ID,
} from '../services/dinkyDb';
import { useTranslation } from '../i18n';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';

interface CategoriasServicioPanelProps {
  estudioId?: string;
  categorias: CategoriaServicioConfig[];
  existeEnDb: boolean;
  servicios: ServicioEstudioItem[];
  onCategoriasChange: (
    siguientes: CategoriaServicioConfig[],
    existeEnDb: boolean,
  ) => void;
  onRecargar?: () => Promise<void> | void;
}

const MAX_CATEGORIAS = 16;

export const CategoriasServicioPanel: React.FC<CategoriasServicioPanelProps> = ({
  estudioId = SERVICIOS_ESTUDIO_PRINCIPAL_ID,
  categorias,
  existeEnDb,
  servicios,
  onCategoriasChange,
  onRecargar,
}) => {
  const { t } = useTranslation();
  const [nuevaNombre, setNuevaNombre] = useState('');
  const [borradoresNombre, setBorradoresNombre] = useState<
    Record<string, string>
  >({});
  const [confirmarEliminarId, setConfirmarEliminarId] = useState<string | null>(
    null,
  );
  const [ocupadoId, setOcupadoId] = useState<string | null>(null);
  const [creando, setCreando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const conteoServiciosPorCat = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const s of servicios) {
      mapa.set(s.categoria, (mapa.get(s.categoria) ?? 0) + 1);
    }
    return mapa;
  }, [servicios]);

  const asegurarBaseEnFirestore = async (): Promise<
    CategoriaServicioConfig[]
  > => {
    if (existeEnDb) {
      return categorias.map((c, idx) => ({
        ...c,
        orden: idx,
        activa: c.activa !== false,
        estudioId,
      }));
    }
    const sembradas = await inicializarCategoriasServicioDefault(
      estudioId,
      categorias,
    );
    onCategoriasChange(sembradas, true);
    return sembradas;
  };

  const handleInicializarPropias = async () => {
    setError(null);
    setAviso(null);
    setOcupadoId('__init__');
    try {
      const sembradas = await inicializarCategoriasServicioDefault(
        estudioId,
        categorias,
      );
      onCategoriasChange(sembradas, true);
      setAviso(t('categorias.savedInitial'));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos guardar las categorías iniciales en Firestore.',
      );
    } finally {
      setOcupadoId(null);
    }
  };

  const handleCrear = async () => {
    const nombre = nuevaNombre.trim().slice(0, 60);
    if (!nombre) return;
    if (categorias.length >= MAX_CATEGORIAS) {
      setError(t('categorias.errMax', { max: MAX_CATEGORIAS }));
      return;
    }
    setError(null);
    setAviso(null);
    setCreando(true);
    try {
      const base = await asegurarBaseEnFirestore();
      const creada = await crearCategoriaServicio({
        nombre,
        orden: base.length,
        activa: true,
        estudioId,
        existentesIds: base.map((c) => c.id),
      });
      const siguientes = [...base, creada].map((c, idx) => ({
        ...c,
        orden: idx,
      }));
      onCategoriasChange(siguientes, true);
      setNuevaNombre('');
      setAviso(t('categorias.created', { name: creada.nombre }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos crear la categoría en Firestore.',
      );
    } finally {
      setCreando(false);
    }
  };

  const handleGuardarNombre = async (cat: CategoriaServicioConfig) => {
    const draft = (borradoresNombre[cat.id] ?? cat.nombre).trim().slice(0, 60);
    if (!draft) {
      setError(t('categorias.errEmpty'));
      return;
    }
    if (draft === cat.nombre.trim()) {
      setBorradoresNombre((prev) => {
        const next = { ...prev };
        delete next[cat.id];
        return next;
      });
      return;
    }
    setError(null);
    setAviso(null);
    setOcupadoId(cat.id);
    try {
      const base = await asegurarBaseEnFirestore();
      await actualizarCategoriaServicio(cat.id, { nombre: draft }, estudioId);
      const siguientes = base.map((c) =>
        c.id === cat.id ? { ...c, nombre: draft } : c,
      );
      onCategoriasChange(siguientes, true);
      setBorradoresNombre((prev) => {
        const next = { ...prev };
        delete next[cat.id];
        return next;
      });
      setAviso(t('categorias.renamed', { name: draft }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos renombrar la categoría.',
      );
    } finally {
      setOcupadoId(null);
    }
  };

  const handleToggleActiva = async (cat: CategoriaServicioConfig) => {
    const nuevoEstado = !(cat.activa !== false);
    setError(null);
    setAviso(null);
    setOcupadoId(cat.id);
    try {
      const base = await asegurarBaseEnFirestore();
      await actualizarCategoriaServicio(
        cat.id,
        { activa: nuevoEstado },
        estudioId,
      );
      const siguientes = base.map((c) =>
        c.id === cat.id ? { ...c, activa: nuevoEstado } : c,
      );
      onCategoriasChange(siguientes, true);
      setAviso(
        nuevoEstado
          ? `Categoría "${cat.nombre}" activada (visible en el portal público).`
          : `Categoría "${cat.nombre}" desactivada (oculta en el portal público).`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos actualizar la visibilidad de la categoría.',
      );
    } finally {
      setOcupadoId(null);
    }
  };

  const handleMover = async (id: string, direccion: -1 | 1) => {
    const idx = categorias.findIndex((c) => c.id === id);
    const destino = idx + direccion;
    if (idx < 0 || destino < 0 || destino >= categorias.length) return;
    setError(null);
    setAviso(null);
    setOcupadoId(id);
    try {
      const copia = [...categorias];
      const [movida] = copia.splice(idx, 1);
      copia.splice(destino, 0, movida);
      const guardadas = await reordenarCategoriasServicio(copia, estudioId);
      onCategoriasChange(guardadas, true);
      setAviso(t('categorias.orderUpdated'));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos reordenar las categorías.',
      );
    } finally {
      setOcupadoId(null);
    }
  };

  const handleEliminar = async (cat: CategoriaServicioConfig) => {
    const usados = conteoServiciosPorCat.get(cat.id) ?? 0;
    if (usados > 0) {
      setConfirmarEliminarId(null);
      setError(
        t('categorias.errHasServices', {
          name: cat.nombre,
          count: usados,
          noun: usados === 1 ? t('categorias.serviceSingle') : t('categorias.servicePlural'),
        }),
      );
      return;
    }
    if (categorias.length <= 1) {
      setConfirmarEliminarId(null);
      setError(t('categorias.errMinOne'));
      return;
    }
    setError(null);
    setAviso(null);
    setOcupadoId(cat.id);
    setConfirmarEliminarId(null);
    try {
      const base = await asegurarBaseEnFirestore();
      await eliminarCategoriaServicio(cat.id, estudioId);
      const restantes = base
        .filter((c) => c.id !== cat.id)
        .map((c, idx) => ({ ...c, orden: idx }));
      const reordenadas = await reordenarCategoriasServicio(
        restantes,
        estudioId,
      );
      onCategoriasChange(reordenadas, true);
      setAviso(t('categorias.deleted', { name: cat.nombre }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos eliminar la categoría.',
      );
    } finally {
      setOcupadoId(null);
    }
  };

  const activasCount = categorias.filter((c) => c.activa !== false).length;

  return (
    <div className="dinky-paper-sheet p-4 sm:p-6 space-y-5 max-w-4xl">
      <BinderClip />
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
        <div className="min-w-0">
          <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)] inline-flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-[var(--color-tinta-acento)]" aria-hidden="true" />
            {t('categorias.title')}
          </h3>
          <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
            {t('categorias.subtitle')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="text-[10px] font-mono uppercase px-2 py-1 rounded-[3px] border border-[var(--color-texto-oscuro)]/15 bg-white text-[var(--color-texto-oscuro-suave)]">
            {t('categorias.activeCount', { active: activasCount, total: categorias.length })}
          </span>
          {onRecargar && (
            <button
              type="button"
              onClick={() => void onRecargar()}
              className="px-2.5 py-1 border border-[var(--color-texto-oscuro)]/20 bg-white hover:border-[var(--color-tinta-acento-claro)] text-[var(--color-texto-oscuro)] text-[11px] font-medium rounded-[4px] inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" aria-hidden="true" />
              {t('common.reload')}
            </button>
          )}
        </div>
      </div>

      {!existeEnDb && (
        <div className="rounded-[5px] border border-[var(--color-tinta-acento-claro)]/40 bg-[var(--color-acento-fondo)] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <p className="text-xs text-[var(--color-tinta-acento-oscuro)] leading-relaxed">
            {t('categorias.defaultNotice')}
          </p>
          <button
            type="button"
            disabled={ocupadoId === '__init__'}
            onClick={() => void handleInicializarPropias()}
            className="px-3 py-2 bg-[var(--color-tinta-acento)] hover:bg-[var(--color-tinta-acento-oscuro)] disabled:opacity-60 text-white text-xs font-semibold rounded-[4px] whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5"
          >
            {ocupadoId === '__init__' && (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            )}
            {t('categorias.saveDefaultAsOwn')}
          </button>
        </div>
      )}

      {aviso && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[4px] border border-[var(--color-exito-claro)] bg-[var(--color-exito-fondo)] px-3 py-2 text-xs text-[var(--color-exito)]"
        >
          {aviso}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-[4px] border border-[var(--color-error-claro)] bg-[var(--color-error-fondo)] px-3 py-2 text-xs text-[var(--color-error)]"
        >
          {error}
        </div>
      )}

      {/* Crear nueva categoría */}
      <div className="flex flex-col sm:flex-row gap-2">
        <label htmlFor="nueva-categoria-nombre" className="sr-only">
          {t('categorias.newLabel')}
        </label>
        <input
          id="nueva-categoria-nombre"
          type="text"
          aria-required="true"
          value={nuevaNombre}
          maxLength={60}
          onChange={(e) => setNuevaNombre(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void handleCrear();
            }
          }}
          placeholder={t('categorias.newPlaceholder')}
          className="dinky-input-paper flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm"
        />
        <DinkyMotionButton
          type="button"
          onClick={() => void handleCrear()}
          disabled={!nuevaNombre.trim() || creando || categorias.length >= MAX_CATEGORIAS}
          className="px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] disabled:opacity-50 text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          {creando ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--color-acento)]" aria-hidden="true" />
          ) : (
            <Plus className="w-3.5 h-3.5 text-[var(--color-acento)]" aria-hidden="true" />
          )}
          {t('categorias.createBtn')}
        </DinkyMotionButton>
      </div>

      {/* Lista de categorías */}
      <ul className="space-y-2">
        {categorias.map((cat, idx) => {
          const usados = conteoServiciosPorCat.get(cat.id) ?? 0;
          const activa = cat.activa !== false;
          const valorInput = borradoresNombre[cat.id] ?? cat.nombre;
          const nombreModificado = valorInput.trim() !== cat.nombre.trim();
          const ocupado = ocupadoId === cat.id;
          const bloqueoEliminar = usados > 0 || categorias.length <= 1;

          return (
            <li
              key={cat.id}
              className={`dinky-paper-inset p-3 rounded-[5px] flex flex-col lg:flex-row lg:items-center gap-2.5 transition-opacity ${
                activa ? '' : 'opacity-80 bg-[var(--color-papel-crema)]'
              }`}
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <span className="font-mono text-[10px] font-semibold text-[var(--color-tinta-acento)] w-5 text-center shrink-0">
                  {idx + 1}
                </span>
                <input
                  type="text"
                  value={valorInput}
                  maxLength={60}
                  onChange={(e) =>
                    setBorradoresNombre((prev) => ({
                      ...prev,
                      [cat.id]: e.target.value,
                    }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleGuardarNombre(cat);
                    }
                  }}
                  aria-label={`Nombre de categoría ${cat.nombre}`}
                  className="dinky-input-paper flex-1 min-w-0 px-2.5 py-1.5 text-xs sm:text-sm font-medium bg-white"
                />
                {nombreModificado && (
                  <button
                    type="button"
                    disabled={ocupado || !valorInput.trim()}
                    onClick={() => void handleGuardarNombre(cat)}
                    title="Guardar nuevo nombre"
                    className="px-2 py-1.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] disabled:opacity-50 text-white text-[10px] font-semibold rounded-[4px] inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
                  >
                    <Check className="w-3 h-3" aria-hidden="true" />
                    Guardar
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-[var(--color-texto-oscuro-suave)] px-2 py-1 rounded-[3px] border border-[var(--color-texto-oscuro)]/15 bg-white/85 whitespace-nowrap">
                    {usados} {usados === 1 ? t('categorias.serviceSingle') : t('categorias.servicePlural')}
                  </span>

                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => void handleToggleActiva(cat)}
                    title={
                      activa
                        ? t('common.active')
                        : t('common.hidden')
                    }
                    className={`min-h-[30px] px-2.5 py-1 rounded-[3px] border text-[10px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                      activa
                        ? 'border-[var(--color-exito-claro)] bg-[var(--color-exito-fondo)] text-[var(--color-exito)] hover:bg-[var(--color-exito-borde)]'
                        : 'border-[var(--color-papel-tostado)] bg-white text-[var(--color-superficie-media)] hover:border-[var(--color-tinta-acento)]'
                    }`}
                  >
                    {activa ? (
                      <>
                        <Eye className="w-3 h-3" aria-hidden="true" />
                        {t('common.active')}
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3 h-3" aria-hidden="true" />
                        {t('common.hidden')}
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={idx <= 0 || ocupado}
                    onClick={() => void handleMover(cat.id, -1)}
                    title="Subir categoría"
                    aria-label={`Subir ${cat.nombre}`}
                    className="min-w-[32px] min-h-[32px] p-1.5 inline-flex items-center justify-center rounded-[4px] border border-[var(--color-texto-oscuro)]/25 bg-white hover:border-[var(--color-tinta-acento)] disabled:opacity-35"
                  >
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx >= categorias.length - 1 || ocupado}
                    onClick={() => void handleMover(cat.id, 1)}
                    title="Bajar categoría"
                    aria-label={`Bajar ${cat.nombre}`}
                    className="min-w-[32px] min-h-[32px] p-1.5 inline-flex items-center justify-center rounded-[4px] border border-[var(--color-texto-oscuro)]/25 bg-white hover:border-[var(--color-tinta-acento)] disabled:opacity-35"
                  >
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  {confirmarEliminarId === cat.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => void handleEliminar(cat)}
                        className="min-h-[30px] px-2.5 py-1 bg-[var(--color-error)] text-white text-[10px] font-semibold rounded-[3px] whitespace-nowrap"
                      >
                        Sí, eliminar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmarEliminarId(null)}
                        className="min-h-[30px] px-2.5 py-1 border border-[var(--color-texto-oscuro)]/25 bg-white text-[var(--color-texto-oscuro)] text-[10px] rounded-[3px]"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={bloqueoEliminar || ocupado}
                      onClick={() => setConfirmarEliminarId(cat.id)}
                      title={
                        usados > 0
                          ? `No se puede eliminar: tiene ${usados} ${usados === 1 ? 'servicio asociado' : 'servicios asociados'}`
                          : categorias.length <= 1
                            ? 'Debe existir al menos una categoría'
                            : 'Eliminar categoría'
                      }
                      aria-label={`Eliminar ${cat.nombre}`}
                      className="min-w-[32px] min-h-[32px] p-1.5 inline-flex items-center justify-center rounded-[4px] border border-[var(--color-error-claro)] bg-[var(--color-error-fondo)] hover:bg-[var(--color-error-borde)] text-[var(--color-error)] disabled:opacity-35 disabled:cursor-not-allowed"
                    >
                      {ocupado ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
        {t('categorias.deleteHint')}
      </p>
    </div>
  );
};
