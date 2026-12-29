import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  PLANTILLAS_FAQ,
  VERTICALES_FAQ,
  type VerticalFaqId,
} from '../config/plantillasFaq';
import {
  actualizarPreguntaFrecuente,
  cargarPlantillaFaqEstudio,
  crearPreguntaFrecuente,
  eliminarPreguntaFrecuente,
  type FaqItem,
  listarPreguntasFrecuentes,
  reordenarPreguntasFrecuentes,
  SERVICIOS_ESTUDIO_PRINCIPAL_ID,
} from '../services/dinkyDb';
import { useTranslation } from '../i18n';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';

interface FaqPanelProps {
  estudioId?: string;
}

interface FormFaqState {
  titulo: string;
  respuesta: string;
  categoria: string;
  activa: boolean;
}

const FORM_INICIAL: FormFaqState = {
  titulo: '',
  respuesta: '',
  categoria: '',
  activa: true,
};

export const FaqPanel: React.FC<FaqPanelProps> = ({
  estudioId = SERVICIOS_ESTUDIO_PRINCIPAL_ID,
}) => {
  const { t } = useTranslation();
  const [items, setItems] = useState<FaqItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const [formAbierto, setFormAbierto] = useState(false);
  const [editandoItem, setEditandoItem] = useState<FaqItem | null>(null);
  const [form, setForm] = useState<FormFaqState>(FORM_INICIAL);

  const [verticalSeleccionada, setVerticalSeleccionada] =
    useState<VerticalFaqId>('tatuajes');
  const [confirmarEliminar, setConfirmarEliminar] = useState<FaqItem | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const lista = await listarPreguntasFrecuentes({
        estudioId,
        soloActivas: false,
      });
      setItems(lista);
    } catch {
      setError(t('faq.panel.loadError'));
    } finally {
      setCargando(false);
    }
  }, [estudioId, t]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const categoriasExistentes = useMemo(() => {
    const set = new Set<string>();
    items.forEach((it) => {
      if (it.categoria?.trim()) set.add(it.categoria.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [items]);

  const mostrarAvisoTemporal = (msg: string) => {
    setAviso(msg);
    window.setTimeout(() => {
      setAviso((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const abrirCrear = () => {
    setEditandoItem(null);
    setForm(FORM_INICIAL);
    setError(null);
    setFormAbierto(true);
  };

  const abrirEditar = (item: FaqItem) => {
    setEditandoItem(item);
    setForm({
      titulo: item.titulo,
      respuesta: item.respuesta,
      categoria: item.categoria ?? '',
      activa: item.activa,
    });
    setError(null);
    setFormAbierto(true);
  };

  const cerrarForm = () => {
    setFormAbierto(false);
    setEditandoItem(null);
    setForm(FORM_INICIAL);
  };

  const handleGuardar = async (e: React.FormEvent) => {
    e.preventDefault();
    const titulo = form.titulo.trim();
    const respuesta = form.respuesta.trim();
    if (!titulo || !respuesta) {
      setError(t('faq.panel.requiredError'));
      return;
    }

    setOcupado(true);
    setError(null);
    try {
      if (editandoItem) {
        await actualizarPreguntaFrecuente(editandoItem, {
          titulo,
          respuesta,
          categoria: form.categoria.trim(),
          activa: form.activa,
        });
        mostrarAvisoTemporal(t('faq.panel.updated'));
      } else {
        const maxOrden = items.reduce((m, it) => Math.max(m, it.orden), 0);
        await crearPreguntaFrecuente({
          estudioId,
          titulo,
          respuesta,
          categoria: form.categoria.trim() || undefined,
          orden: maxOrden + 1,
          activa: form.activa,
        });
        mostrarAvisoTemporal(t('faq.panel.created'));
      }
      cerrarForm();
      await cargar();
    } catch {
      setError(t('faq.panel.saveError'));
    } finally {
      setOcupado(false);
    }
  };

  const handleToggleActiva = async (item: FaqItem) => {
    setOcupado(true);
    setError(null);
    try {
      await actualizarPreguntaFrecuente(item, { activa: !item.activa });
      setItems((prev) =>
        prev.map((it) =>
          it.id === item.id ? { ...it, activa: !item.activa } : it,
        ),
      );
      mostrarAvisoTemporal(
        !item.activa ? t('faq.panel.activated') : t('faq.panel.deactivated'),
      );
    } catch {
      setError(t('faq.panel.saveError'));
    } finally {
      setOcupado(false);
    }
  };

  const handleMover = async (index: number, delta: -1 | 1) => {
    const nuevoIndex = index + delta;
    if (nuevoIndex < 0 || nuevoIndex >= items.length) return;
    const copia = [...items];
    const [movido] = copia.splice(index, 1);
    copia.splice(nuevoIndex, 0, movido);
    const reordenados = copia.map((it, i) => ({ ...it, orden: i + 1 }));

    setItems(reordenados);
    setOcupado(true);
    setError(null);
    try {
      await reordenarPreguntasFrecuentes(reordenados);
      mostrarAvisoTemporal(t('faq.panel.reordered'));
    } catch {
      setError(t('faq.panel.saveError'));
      await cargar();
    } finally {
      setOcupado(false);
    }
  };

  const handleEliminarConfirmado = async () => {
    if (!confirmarEliminar) return;
    setOcupado(true);
    setError(null);
    try {
      await eliminarPreguntaFrecuente(confirmarEliminar);
      setConfirmarEliminar(null);
      mostrarAvisoTemporal(t('faq.panel.deleted'));
      await cargar();
    } catch {
      setError(t('faq.panel.deleteError'));
    } finally {
      setOcupado(false);
    }
  };

  const handleCargarPlantilla = async () => {
    setOcupado(true);
    setError(null);
    try {
      const maxOrden = items.reduce((m, it) => Math.max(m, it.orden), 0);
      await cargarPlantillaFaqEstudio(
        verticalSeleccionada,
        estudioId,
        maxOrden + 1,
      );
      mostrarAvisoTemporal(t('faq.panel.templateLoaded'));
      await cargar();
    } catch {
      setError(t('faq.panel.templateError'));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="dinky-paper-sheet p-4 sm:p-6 space-y-5 max-w-4xl min-w-0">
      <BinderClip />

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-heading uppercase tracking-wider text-[var(--color-acento-secundario)] font-semibold">
            <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {t('faq.panel.eyebrow')}
          </div>
          <h3 className="font-heading text-base sm:text-lg font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
            {t('faq.panel.title')}
          </h3>
          <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
            {t('faq.panel.subtitle')}
          </p>
        </div>

        <DinkyMotionButton
          type="button"
          onClick={abrirCrear}
          disabled={ocupado}
          className="min-h-[38px] px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {t('faq.panel.newQuestion')}
        </DinkyMotionButton>
      </div>

      {/* Cargar plantilla por vertical */}
      <div className="dinky-paper-inset p-3.5 sm:p-4 rounded-[5px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-texto-oscuro)]">
            <Sparkles className="w-3.5 h-3.5 text-[var(--color-acento-secundario)] shrink-0" aria-hidden="true" />
            {t('faq.panel.templateTitle')}
          </div>
          <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] leading-snug">
            {PLANTILLAS_FAQ[verticalSeleccionada].descripcion}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label htmlFor="faq-template-vertical" className="sr-only">
            {t('faq.panel.templateTitle')}
          </label>
          <select
            id="faq-template-vertical"
            value={verticalSeleccionada}
            onChange={(e) => setVerticalSeleccionada(e.target.value as VerticalFaqId)}
            className="dinky-input-paper min-h-[36px] px-2.5 py-1.5 text-xs bg-white"
          >
            {VERTICALES_FAQ.map((vId) => (
              <option key={vId} value={vId}>
                {PLANTILLAS_FAQ[vId].etiqueta} ({PLANTILLAS_FAQ[vId].items.length})
              </option>
            ))}
          </select>
          <DinkyMotionButton
            type="button"
            disabled={ocupado}
            onClick={() => void handleCargarPlantilla()}
            className="min-h-[36px] px-3.5 py-1.5 border border-[var(--color-acento-secundario)]/40 bg-white hover:bg-[var(--color-acento-secundario)] hover:text-[var(--color-texto-claro)] text-[var(--color-acento-secundario)] text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap disabled:opacity-50"
          >
            {t('faq.panel.loadTemplate')}
          </DinkyMotionButton>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]"
        >
          {error}
        </div>
      )}

      {aviso && (
        <div
          role="status"
          className="p-3 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] text-xs text-[var(--color-exito)] inline-flex items-center gap-2 w-full"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{aviso}</span>
        </div>
      )}

      {/* Formulario de crear / editar */}
      {formAbierto && (
        <form
          onSubmit={(e) => void handleGuardar(e)}
          className="dinky-paper-inset p-4 sm:p-5 rounded-[5px] space-y-3.5 border border-[var(--color-acento-secundario)]/35"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
              {editandoItem ? t('faq.panel.editTitle') : t('faq.panel.createTitle')}
            </h4>
            <button
              type="button"
              onClick={cerrarForm}
              aria-label={t('common.cancel')}
              className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-[4px] text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="faq-form-titulo"
                className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
              >
                {t('faq.panel.fieldQuestion')} *
              </label>
              <input
                id="faq-form-titulo"
                type="text"
                required
                maxLength={200}
                value={form.titulo}
                onChange={(e) => setForm((p) => ({ ...p, titulo: e.target.value }))}
                placeholder={t('faq.panel.placeholderQuestion')}
                className="dinky-input-paper w-full px-3 py-2 text-sm bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="faq-form-respuesta"
                className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
              >
                {t('faq.panel.fieldAnswer')} *
              </label>
              <textarea
                id="faq-form-respuesta"
                required
                rows={4}
                maxLength={2500}
                value={form.respuesta}
                onChange={(e) => setForm((p) => ({ ...p, respuesta: e.target.value }))}
                placeholder={t('faq.panel.placeholderAnswer')}
                className="dinky-input-paper w-full px-3 py-2 text-sm bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <label
                  htmlFor="faq-form-categoria"
                  className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
                >
                  {t('faq.panel.fieldCategory')}
                </label>
                <input
                  id="faq-form-categoria"
                  type="text"
                  list="faq-categorias-sugeridas"
                  maxLength={60}
                  value={form.categoria}
                  onChange={(e) => setForm((p) => ({ ...p, categoria: e.target.value }))}
                  placeholder={t('faq.panel.placeholderCategory')}
                  className="dinky-input-paper w-full px-3 py-2 text-sm bg-white"
                />
                {categoriasExistentes.length > 0 && (
                  <datalist id="faq-categorias-sugeridas">
                    {categoriasExistentes.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                )}
              </div>

              <label className="inline-flex items-center gap-2 min-h-[38px] text-xs font-medium text-[var(--color-texto-oscuro)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.activa}
                  onChange={(e) => setForm((p) => ({ ...p, activa: e.target.checked }))}
                  className="w-4 h-4 accent-[var(--color-acento-secundario)]"
                />
                <span>{t('faq.panel.fieldActive')}</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--color-texto-oscuro)]/12">
            <button
              type="button"
              onClick={cerrarForm}
              disabled={ocupado}
              className="min-h-[36px] px-3.5 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-[var(--color-papel-claro)] disabled:opacity-50"
            >
              {t('common.cancel')}
            </button>
            <DinkyMotionButton
              type="submit"
              disabled={ocupado}
              className="min-h-[36px] px-4 py-1.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              {ocupado && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
              {editandoItem ? t('faq.panel.saveChanges') : t('faq.panel.createButton')}
            </DinkyMotionButton>
          </div>
        </form>
      )}

      {/* Listado de preguntas */}
      {cargando ? (
        <div className="py-10 text-center text-xs text-[var(--color-texto-oscuro-suave)] inline-flex items-center justify-center gap-2 w-full">
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          {t('faq.loading')}
        </div>
      ) : items.length === 0 ? (
        <div className="dinky-paper-inset p-6 text-center space-y-2 rounded-[5px]">
          <p className="text-sm font-medium text-[var(--color-texto-oscuro)]">
            {t('faq.panel.emptyTitle')}
          </p>
          <p className="text-xs text-[var(--color-texto-oscuro-suave)] max-w-md mx-auto">
            {t('faq.panel.emptySubtitle')}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, idx) => (
            <article
              key={item.id}
              className={`rounded-[5px] border p-3.5 sm:p-4 space-y-2 transition-colors ${
                item.activa
                  ? 'bg-white border-[var(--color-texto-oscuro)]/18'
                  : 'bg-[var(--color-papel-claro)]/60 border-[var(--color-texto-oscuro)]/12 opacity-75'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase tracking-wider">
                    <span className="text-[var(--color-texto-oscuro-suave)] tabular-nums">
                      #{idx + 1}
                    </span>
                    {item.categoria && (
                      <span className="px-2 py-0.5 rounded-[3px] bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/15 text-[var(--color-tinta-acento)] font-semibold">
                        {item.categoria}
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-[3px] font-semibold ${
                        item.activa
                          ? 'bg-[var(--color-exito-fondo)] text-[var(--color-exito)]'
                          : 'bg-[var(--color-advertencia-fondo)] text-[var(--color-advertencia)]'
                      }`}
                    >
                      {item.activa ? t('faq.panel.statusActive') : t('faq.panel.statusHidden')}
                    </span>
                  </div>
                  <h4 className="font-heading text-sm font-bold text-[var(--color-texto-oscuro)] leading-snug break-words">
                    {item.titulo}
                  </h4>
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed whitespace-pre-line break-words">
                    {item.respuesta}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={ocupado || idx === 0}
                    onClick={() => void handleMover(idx, -1)}
                    aria-label={t('faq.panel.moveUp')}
                    title={t('faq.panel.moveUp')}
                    className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-[4px] border border-[var(--color-texto-oscuro)]/20 bg-white text-[var(--color-texto-oscuro)] hover:border-[var(--color-acento-secundario)] disabled:opacity-35"
                  >
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={ocupado || idx === items.length - 1}
                    onClick={() => void handleMover(idx, 1)}
                    aria-label={t('faq.panel.moveDown')}
                    title={t('faq.panel.moveDown')}
                    className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-[4px] border border-[var(--color-texto-oscuro)]/20 bg-white text-[var(--color-texto-oscuro)] hover:border-[var(--color-acento-secundario)] disabled:opacity-35"
                  >
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => void handleToggleActiva(item)}
                    aria-label={
                      item.activa ? t('faq.panel.hide') : t('faq.panel.show')
                    }
                    title={
                      item.activa ? t('faq.panel.hide') : t('faq.panel.show')
                    }
                    className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-[4px] border border-[var(--color-texto-oscuro)]/20 bg-white text-[var(--color-texto-oscuro)] hover:border-[var(--color-acento-secundario)] disabled:opacity-35"
                  >
                    {item.activa ? (
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => abrirEditar(item)}
                    aria-label={t('faq.panel.edit')}
                    title={t('faq.panel.edit')}
                    className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-[4px] border border-[var(--color-texto-oscuro)]/20 bg-white text-[var(--color-texto-oscuro)] hover:border-[var(--color-acento-secundario)] disabled:opacity-35"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => setConfirmarEliminar(item)}
                    aria-label={t('faq.panel.delete')}
                    title={t('faq.panel.delete')}
                    className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-[4px] border border-[var(--color-error-borde)] bg-white text-[var(--color-error)] hover:bg-[var(--color-error-fondo)] disabled:opacity-35"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal de confirmación de eliminación */}
      {confirmarEliminar && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="faq-delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-fondo-oscuro)]/75 backdrop-blur-sm p-4"
        >
          <div className="dinky-paper-sheet max-w-md w-full p-5 sm:p-6 space-y-4">
            <BinderClip align="right" />
            <div className="space-y-1.5">
              <h3
                id="faq-delete-modal-title"
                className="font-heading text-sm font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
              >
                {t('faq.panel.deleteConfirmTitle')}
              </h3>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed break-words">
                {confirmarEliminar.titulo}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={ocupado}
                onClick={() => setConfirmarEliminar(null)}
                className="min-h-[36px] px-3.5 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-white"
              >
                {t('common.cancel')}
              </button>
              <DinkyMotionButton
                type="button"
                disabled={ocupado}
                onClick={() => void handleEliminarConfirmado()}
                className="min-h-[36px] px-4 py-1.5 bg-[var(--color-error)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] disabled:opacity-50"
              >
                {t('faq.panel.delete')}
              </DinkyMotionButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
