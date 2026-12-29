import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Package,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Cliente,
  InventarioItem,
  MaterialUsadoItem,
  RecetaInventario,
  ResultadoDisenoSesion,
  Sesion,
} from '../types/dinky';
import { BLUEPRINT_LIMITS } from '../types/dinky';
import { useTranslation } from '../i18n';
import {
  calcularMermaMaterial,
  formatearCronometro,
} from '../utils/flujoCliente';
import {
  cerrarSesionReal,
  obtenerItemsInventarioUnaVez,
  obtenerRecetasInventarioUnaVez,
} from '../services/dinkyDb';
import { formatHora } from '../utils/formatoRegional';
import { BinderClip, DinkyMotionButton, MetalBadge } from './DinkyMotifs';

interface ModoSesionModalProps {
  sesion: Sesion;
  cliente: Cliente | null;
  onClose: () => void;
  onSesionCerrada: (sesionActualizada: Sesion) => void;
}

type PasoCierre = 'en_vivo' | 'materiales' | 'diseno' | 'retoque' | 'nota';

export const ModoSesionModal: React.FC<ModoSesionModalProps> = ({
  sesion,
  cliente,
  onClose,
  onSesionCerrada,
}) => {
  const { t, regionLocale } = useTranslation();
  const [paso, setPaso] = useState<PasoCierre>('en_vivo');
  const [ahoraMs, setAhoraMs] = useState<number>(() => Date.now());
  const [itemsInventario, setItemsInventario] = useState<InventarioItem[]>([]);
  const [recetas, setRecetas] = useState<RecetaInventario[]>([]);
  const [cargandoInv, setCargandoInv] = useState(false);

  const [materialUsado, setMaterialUsado] = useState<MaterialUsadoItem[]>(() =>
    Array.isArray(sesion.Material_usado) && sesion.Material_usado.length > 0
      ? [...sesion.Material_usado]
      : Array.isArray(sesion.Material_planeado)
        ? [...sesion.Material_planeado]
        : [],
  );
  const [nuevoItemId, setNuevoItemId] = useState('');
  const [nuevaCantidad, setNuevaCantidad] = useState('1');
  const [resultadoDiseno, setResultadoDiseno] = useState<ResultadoDisenoSesion>(
    sesion.Resultado_diseno || 'Aprobado',
  );
  const [necesitaRetoque, setNecesitaRetoque] = useState<boolean>(
    Boolean(sesion.Necesita_retoque),
  );
  const [notaCliente, setNotaCliente] = useState<string>(
    sesion.Nota_cliente_cierre ?? '',
  );
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avisoMaterial, setAvisoMaterial] = useState<string | null>(null);

  const inicioIso = sesion.Hora_inicio_real || new Date().toISOString();
  const inicioMs = useMemo(() => {
    const parsed = Date.parse(inicioIso);
    return Number.isFinite(parsed) ? parsed : Date.now();
  }, [inicioIso]);

  useEffect(() => {
    const id = window.setInterval(() => setAhoraMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let activo = true;
    setCargandoInv(true);
    Promise.all([
      obtenerItemsInventarioUnaVez(),
      obtenerRecetasInventarioUnaVez(),
    ])
      .then(([items, recs]) => {
        if (!activo) return;
        setItemsInventario(items);
        setRecetas(recs);
      })
      .catch(() => {
        // Permite cerrar la sesión aunque el inventario no cargue
      })
      .finally(() => {
        if (activo) setCargandoInv(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  const segundosTranscurridos = Math.max(0, Math.floor((ahoraMs - inicioMs) / 1000));
  const nombreCliente = cliente?.Nombre || sesion.Correo_cliente;
  const materialPlaneado = useMemo(
    () => (Array.isArray(sesion.Material_planeado) ? sesion.Material_planeado : []),
    [sesion.Material_planeado],
  );
  const merma = useMemo(
    () => calcularMermaMaterial(materialPlaneado, materialUsado),
    [materialPlaneado, materialUsado],
  );

  const handleAgregarMaterial = () => {
    setAvisoMaterial(null);
    if (!nuevoItemId) return;
    const cant = Number(nuevaCantidad.replace(',', '.'));
    if (!Number.isFinite(cant) || cant <= 0) {
      setAvisoMaterial('Ingresa una cantidad válida mayor a 0.');
      return;
    }
    const item = itemsInventario.find((it) => it.ID_item === nuevoItemId);
    if (!item) return;
    const redondeado = Math.round(cant * 1000) / 1000;
    const idx = materialUsado.findIndex((m) => m.item_id === item.ID_item);
    if (idx >= 0) {
      setMaterialUsado((prev) =>
        prev.map((m, i) =>
          i === idx ? { ...m, cantidad: Math.round((m.cantidad + redondeado) * 1000) / 1000 } : m,
        ),
      );
    } else if (materialUsado.length < BLUEPRINT_LIMITS.sesion.maxMaterialUsadoItems) {
      setMaterialUsado((prev) => [
        ...prev,
        { item_id: item.ID_item, cantidad: redondeado, unidad: item.Unidad },
      ]);
    }
    setNuevoItemId('');
    setNuevaCantidad('1');
  };

  const handlePrellenarDesdeReceta = () => {
    setAvisoMaterial(null);
    const estiloClave = (sesion.Estilo ?? '').trim().toLowerCase();
    if (!estiloClave) {
      setAvisoMaterial('Esta sesión no tiene estilo asignado para cargar receta.');
      return;
    }
    const recs = recetas.filter(
      (r) => (r.Estilo ?? '').trim().toLowerCase() === estiloClave,
    );
    if (recs.length === 0) {
      setAvisoMaterial(`No hay receta configurada para "${sesion.Estilo}".`);
      return;
    }
    const mapa = new Map(itemsInventario.map((it) => [it.ID_item, it]));
    setMaterialUsado(
      recs.slice(0, BLUEPRINT_LIMITS.sesion.maxMaterialUsadoItems).map((r) => ({
        item_id: r.Item_ID,
        cantidad: Number.isFinite(r.Cantidad_necesaria) ? r.Cantidad_necesaria : 0,
        unidad: r.Unidad || mapa.get(r.Item_ID)?.Unidad || 'Unidad',
      })),
    );
    setAvisoMaterial(`Se cargaron ${recs.length} ítems de la receta de "${sesion.Estilo}".`);
  };

  const handlePrellenarDesdePlaneado = () => {
    setAvisoMaterial(null);
    if (materialPlaneado.length === 0) {
      setAvisoMaterial('Esta sesión no tiene material planeado.');
      return;
    }
    setMaterialUsado(materialPlaneado.map((m) => ({ ...m })));
    setAvisoMaterial('Se copió el material planeado.');
  };

  const handleFinalizar = async () => {
    setGuardando(true);
    setError(null);
    try {
      const res = await cerrarSesionReal({
        sesion,
        materialUsado,
        materialPlaneado,
        resultadoDiseno,
        necesitaRetoque,
        notaClienteCierre: notaCliente,
        horaInicioReal: inicioIso,
      });
      onSesionCerrada({
        ...sesion,
        ...res,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cerrar la sesión. Intenta de nuevo.',
      );
    } finally {
      setGuardando(false);
    }
  };

  const indicePaso = ['en_vivo', 'materiales', 'diseno', 'retoque', 'nota'].indexOf(paso);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modo-sesion-titulo"
      className="fixed inset-0 z-50 bg-[var(--color-fondo-oscuro)]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="dinky-paper-sheet max-w-xl w-full p-5 sm:p-6 my-8 max-h-[92dvh] overflow-y-auto space-y-5">
        <BinderClip />

        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <MetalBadge label={t('flujo.modo.titulo')} tono="cobre" />
              <span className="font-mono text-[11px] text-[var(--color-texto-oscuro-suave)] tabular-nums">
                {sesion.ID_sesion}
              </span>
            </div>
            <h2
              id="modo-sesion-titulo"
              className="font-heading text-lg font-semibold text-[var(--color-texto-oscuro)] mt-1"
            >
              {nombreCliente}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modo sesión"
            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-[4px] text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel-claro)]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Indicador simple de pasos cuando está en el asistente de cierre */}
        {paso !== 'en_vivo' && (
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  n <= indicePaso
                    ? 'bg-[var(--color-acento-secundario)]'
                    : 'bg-[var(--color-texto-oscuro)]/15'
                }`}
              />
            ))}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-3 rounded-[4px] border border-[var(--color-error-borde)] bg-[var(--color-error-fondo)] text-xs text-[var(--color-error)]"
          >
            {error}
          </div>
        )}

        {paso === 'en_vivo' && (
          <div className="space-y-5">
            <div className="dinky-paper-inset p-6 text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                <Clock className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                <span>{t('flujo.modo.transcurrido')}</span>
              </div>
              <div className="font-mono text-4xl sm:text-5xl font-bold text-[var(--color-texto-oscuro)] tabular-nums">
                {formatearCronometro(segundosTranscurridos)}
              </div>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] font-mono tabular-nums">
                {t('flujo.modo.iniciada')}: {formatHora(new Date(inicioMs), regionLocale)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-texto-oscuro-suave)]">
              <span>Zona: {sesion.Zona || 'Por definir'}</span>
              <span>Estilo: {sesion.Estilo || 'Por definir'}</span>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-[4px] border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel)]"
              >
                Minimizar
              </button>
              <DinkyMotionButton
                type="button"
                onClick={() => setPaso('materiales')}
                className="min-h-[40px] px-5 py-2 text-xs font-semibold rounded-[4px] bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] hover:bg-[var(--color-acento-secundario-oscuro)] inline-flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>{t('flujo.modo.cerrarBtn')}</span>
              </DinkyMotionButton>
            </div>
          </div>
        )}

        {paso === 'materiales' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-heading text-sm font-semibold text-[var(--color-texto-oscuro)] flex items-center gap-1.5">
                <Package className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                <span>{t('flujo.modo.pasoMateriales')}</span>
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {materialPlaneado.length > 0 && (
                  <button
                    type="button"
                    onClick={handlePrellenarDesdePlaneado}
                    className="min-h-[30px] px-2.5 py-1 text-[11px] font-medium rounded-[4px] border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-superficie-tarjeta)] text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel)]"
                  >
                    {t('flujo.modo.prellenarPlaneado')}
                  </button>
                )}
                <button
                  type="button"
                  disabled={cargandoInv}
                  onClick={handlePrellenarDesdeReceta}
                  className="min-h-[30px] px-2.5 py-1 text-[11px] font-medium rounded-[4px] border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-superficie-tarjeta)] text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel)] disabled:opacity-50"
                >
                  {t('flujo.modo.prellenarReceta')}
                </button>
              </div>
            </div>

            {avisoMaterial && (
              <p className="text-xs text-[var(--color-advertencia)] bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-borde)] rounded-[4px] px-3 py-2">
                {avisoMaterial}
              </p>
            )}

            {materialUsado.length > 0 && (
              <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {materialUsado.map((m, idx) => {
                  const info = itemsInventario.find((it) => it.ID_item === m.item_id);
                  return (
                    <li
                      key={`${m.item_id}-${idx}`}
                      className="flex items-center justify-between gap-2 p-2 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 bg-[var(--color-superficie-tarjeta)]"
                    >
                      <span className="text-xs font-medium text-[var(--color-texto-oscuro)] truncate flex-1">
                        {info?.Nombre || m.item_id}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={m.cantidad}
                          aria-label={`Cantidad de ${info?.Nombre || m.item_id}`}
                          onChange={(e) => {
                            const val = Number(e.target.value.replace(',', '.'));
                            if (!Number.isFinite(val) || val < 0) return;
                            setMaterialUsado((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, cantidad: Math.round(val * 1000) / 1000 } : row,
                              ),
                            );
                          }}
                          className="dinky-input-paper w-16 px-2 py-1 text-xs font-mono text-right"
                        />
                        <span className="text-[11px] text-[var(--color-texto-oscuro-suave)] min-w-[38px]">
                          {m.unidad}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setMaterialUsado((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Quitar ${info?.Nombre || m.item_id}`}
                          className="min-w-[28px] min-h-[28px] inline-flex items-center justify-center rounded text-[var(--color-error)] hover:bg-[var(--color-error-fondo)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <select
                value={nuevoItemId}
                onChange={(e) => setNuevoItemId(e.target.value)}
                aria-label="Seleccionar ítem de inventario"
                className="dinky-input-paper flex-1 px-2.5 py-1.5 text-xs"
              >
                <option value="">Seleccionar ítem...</option>
                {itemsInventario.map((it) => (
                  <option key={it.ID_item} value={it.ID_item}>
                    {it.Nombre} ({it.Unidad})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="0.01"
                step="any"
                value={nuevaCantidad}
                onChange={(e) => setNuevaCantidad(e.target.value)}
                aria-label="Cantidad"
                className="dinky-input-paper w-full sm:w-20 px-2.5 py-1.5 text-xs font-mono"
              />
              <button
                type="button"
                onClick={handleAgregarMaterial}
                className="min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-[4px] bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] inline-flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Agregar
              </button>
            </div>

            {(materialPlaneado.length > 0 || materialUsado.length > 0) && (
              <div className="p-2.5 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)]/80 text-xs font-mono text-[var(--color-texto-oscuro)] tabular-nums">
                {t('flujo.merma.resumen', {
                  planeado: String(merma.totalPlaneado),
                  usado: String(merma.totalUsado),
                  merma: String(merma.totalMerma),
                })}
              </div>
            )}

            <div className="flex justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPaso('en_vivo')}
                className="min-h-[38px] px-3 py-2 text-xs font-medium rounded-[4px] border border-[var(--color-texto-oscuro)]/25 inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                {t('flujo.modo.atras')}
              </button>
              <DinkyMotionButton
                type="button"
                onClick={() => setPaso('diseno')}
                className="min-h-[38px] px-4 py-2 text-xs font-semibold rounded-[4px] bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] inline-flex items-center gap-1.5"
              >
                {t('flujo.modo.siguiente')}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </DinkyMotionButton>
            </div>
          </div>
        )}

        {paso === 'diseno' && (
          <div className="space-y-4">
            <h3 className="font-heading text-sm font-semibold text-[var(--color-texto-oscuro)]">
              {t('flujo.modo.pasoDiseno')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['Aprobado', 'Pendiente de retoque'] as const).map((opcion) => (
                <button
                  key={opcion}
                  type="button"
                  onClick={() => setResultadoDiseno(opcion)}
                  className={`min-h-[48px] p-3.5 rounded-[4px] border text-sm font-medium text-left transition-colors ${
                    resultadoDiseno === opcion
                      ? 'border-[var(--color-acento-secundario)] bg-[var(--color-acento-secundario)]/12 text-[var(--color-texto-oscuro)]'
                      : 'border-[var(--color-texto-oscuro)]/20 bg-[var(--color-superficie-tarjeta)] text-[var(--color-texto-oscuro-suave)] hover:bg-[var(--color-papel)]'
                  }`}
                >
                  {opcion === 'Aprobado'
                    ? t('flujo.modo.aprobado')
                    : t('flujo.modo.pendienteRetoque')}
                </button>
              ))}
            </div>
            <div className="flex justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPaso('materiales')}
                className="min-h-[38px] px-3 py-2 text-xs font-medium rounded-[4px] border border-[var(--color-texto-oscuro)]/25 inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                {t('flujo.modo.atras')}
              </button>
              <DinkyMotionButton
                type="button"
                onClick={() => setPaso('retoque')}
                className="min-h-[38px] px-4 py-2 text-xs font-semibold rounded-[4px] bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] inline-flex items-center gap-1.5"
              >
                {t('flujo.modo.siguiente')}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </DinkyMotionButton>
            </div>
          </div>
        )}

        {paso === 'retoque' && (
          <div className="space-y-4">
            <h3 className="font-heading text-sm font-semibold text-[var(--color-texto-oscuro)]">
              {t('flujo.modo.pasoRetoque')}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { valor: true, label: t('flujo.modo.si') },
                { valor: false, label: t('flujo.modo.no') },
              ].map((op) => (
                <button
                  key={String(op.valor)}
                  type="button"
                  onClick={() => setNecesitaRetoque(op.valor)}
                  className={`min-h-[48px] p-3.5 rounded-[4px] border text-sm font-medium transition-colors ${
                    necesitaRetoque === op.valor
                      ? 'border-[var(--color-acento-secundario)] bg-[var(--color-acento-secundario)]/12 text-[var(--color-texto-oscuro)]'
                      : 'border-[var(--color-texto-oscuro)]/20 bg-[var(--color-superficie-tarjeta)] text-[var(--color-texto-oscuro-suave)] hover:bg-[var(--color-papel)]'
                  }`}
                >
                  {op.label}
                </button>
              ))}
            </div>
            <div className="flex justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPaso('diseno')}
                className="min-h-[38px] px-3 py-2 text-xs font-medium rounded-[4px] border border-[var(--color-texto-oscuro)]/25 inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                {t('flujo.modo.atras')}
              </button>
              <DinkyMotionButton
                type="button"
                onClick={() => setPaso('nota')}
                className="min-h-[38px] px-4 py-2 text-xs font-semibold rounded-[4px] bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] inline-flex items-center gap-1.5"
              >
                {t('flujo.modo.siguiente')}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </DinkyMotionButton>
            </div>
          </div>
        )}

        {paso === 'nota' && (
          <div className="space-y-4">
            <h3 className="font-heading text-sm font-semibold text-[var(--color-texto-oscuro)]">
              {t('flujo.modo.pasoNota')}
            </h3>
            <textarea
              rows={4}
              maxLength={BLUEPRINT_LIMITS.sesion.Nota_cliente_cierre}
              value={notaCliente}
              onChange={(e) => setNotaCliente(e.target.value)}
              placeholder={t('flujo.modo.notaPlaceholder')}
              className="dinky-input-paper w-full p-3 text-sm"
            />
            <div className="p-3 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)]/75 text-xs space-y-1">
              <div className="font-mono tabular-nums text-[var(--color-texto-oscuro)]">
                {t('flujo.merma.resumen', {
                  planeado: String(merma.totalPlaneado),
                  usado: String(merma.totalUsado),
                  merma: String(merma.totalMerma),
                })}
              </div>
              <div className="text-[var(--color-texto-oscuro-suave)]">
                {t('flujo.modo.pasoDiseno')}{' '}
                <strong className="text-[var(--color-texto-oscuro)]">
                  {resultadoDiseno === 'Aprobado'
                    ? t('flujo.modo.aprobado')
                    : t('flujo.modo.pendienteRetoque')}
                </strong>
                {' · '}
                {t('flujo.modo.pasoRetoque')}{' '}
                <strong className="text-[var(--color-texto-oscuro)]">
                  {necesitaRetoque ? t('flujo.modo.si') : t('flujo.modo.no')}
                </strong>
              </div>
            </div>
            <div className="flex justify-between gap-2 pt-2">
              <button
                type="button"
                disabled={guardando}
                onClick={() => setPaso('retoque')}
                className="min-h-[40px] px-3 py-2 text-xs font-medium rounded-[4px] border border-[var(--color-texto-oscuro)]/25 inline-flex items-center gap-1 disabled:opacity-50"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                {t('flujo.modo.atras')}
              </button>
              <DinkyMotionButton
                type="button"
                disabled={guardando}
                onClick={() => void handleFinalizar()}
                className="min-h-[40px] px-5 py-2 text-xs font-semibold rounded-[4px] bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] hover:bg-[var(--color-acento-secundario-oscuro)] inline-flex items-center gap-2 disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>
                  {guardando
                    ? t('flujo.modo.guardando')
                    : t('flujo.modo.confirmarCierre')}
                </span>
              </DinkyMotionButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
