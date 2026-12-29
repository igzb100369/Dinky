import React, { useMemo, useState } from 'react';
import { Calculator, CheckCircle2, Info, Save } from 'lucide-react';
import { guardarCostosOperativos } from '../services/dinkyDb';
import type { InventarioItem, RecetaInventario, Sesion } from '../types/dinky';
import {
  calcularCostoHoraEstadistico,
  COSTOS_OPERATIVOS_DEFAULT,
  COSTOS_OPERATIVOS_LIMITS,
  type CostosOperativosConfig,
  type DesgloseCostoHora,
  formatearDolarCorto,
} from '../utils/costoHoraEstadistico';
import { indexarInventarioParaPricing } from '../utils/inventarioPricing';
import { DinkyMotionButton } from './DinkyMotifs';

interface CostosOperativosCardProps {
  sesiones: readonly Sesion[];
  items: readonly InventarioItem[];
  recetas: readonly RecetaInventario[];
  horasEstandar: number;
  configActual: CostosOperativosConfig | null;
  existeEnDb: boolean;
  onGuardado: (config: CostosOperativosConfig) => void;
}

function parsearNumeroSeguro(raw: string): number {
  const limpio = raw.trim().replace(',', '.');
  if (!limpio) return Number.NaN;
  return Number(limpio);
}

export const CostosOperativosCard: React.FC<CostosOperativosCardProps> = ({
  sesiones,
  items,
  recetas,
  horasEstandar,
  configActual,
  existeEnDb,
  onGuardado,
}) => {
  const base = configActual ?? COSTOS_OPERATIVOS_DEFAULT;
  const [mesaInput, setMesaInput] = useState(String(base.costoMesaPorHora));
  const [manoInput, setManoInput] = useState(String(base.manoDeObraPorHora));
  const [margenInput, setMargenInput] = useState(String(base.margenGanancia));
  const [muestraInput, setMuestraInput] = useState(
    String(base.sesionesMuestra ?? 20),
  );
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avisoOk, setAvisoOk] = useState<string | null>(null);
  const [ultimaSyncKey, setUltimaSyncKey] = useState(
    `${base.costoMesaPorHora}|${base.manoDeObraPorHora}|${base.margenGanancia}|${base.sesionesMuestra ?? 20}|${base.actualizadoEn ?? ''}`,
  );

  // Sync draft inputs if Firestore config changes externally
  const syncKey = `${base.costoMesaPorHora}|${base.manoDeObraPorHora}|${base.margenGanancia}|${base.sesionesMuestra ?? 20}|${base.actualizadoEn ?? ''}`;
  if (syncKey !== ultimaSyncKey) {
    setUltimaSyncKey(syncKey);
    setMesaInput(String(base.costoMesaPorHora));
    setManoInput(String(base.manoDeObraPorHora));
    setMargenInput(String(base.margenGanancia));
    setMuestraInput(String(base.sesionesMuestra ?? 20));
  }

  const indice = useMemo(
    () => indexarInventarioParaPricing(items, recetas),
    [items, recetas],
  );

  const configPreview = useMemo<CostosOperativosConfig>(() => {
    const mesa = parsearNumeroSeguro(mesaInput);
    const mano = parsearNumeroSeguro(manoInput);
    const margen = parsearNumeroSeguro(margenInput);
    const muestra = parsearNumeroSeguro(muestraInput);
    return {
      estudioId: base.estudioId || 'principal',
      costoMesaPorHora: Number.isFinite(mesa) && mesa >= 0 ? mesa : 0,
      manoDeObraPorHora: Number.isFinite(mano) && mano >= 0 ? mano : 0,
      margenGanancia: Number.isFinite(margen) && margen >= 0 ? margen : 0,
      sesionesMuestra:
        Number.isFinite(muestra) && muestra >= 1 ? Math.round(muestra) : 20,
    };
  }, [base.estudioId, mesaInput, manoInput, margenInput, muestraInput]);

  const desglose: DesgloseCostoHora = useMemo(
    () =>
      calcularCostoHoraEstadistico({
        sesiones,
        indice,
        costosOperativos: configPreview,
        maxSesiones: configPreview.sesionesMuestra,
        horasEstandar: horasEstandar > 0 ? horasEstandar : 2,
      }),
    [sesiones, indice, configPreview, horasEstandar],
  );

  const handleGuardar = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setAvisoOk(null);

    const costoMesaPorHora = parsearNumeroSeguro(mesaInput);
    const manoDeObraPorHora = parsearNumeroSeguro(manoInput);
    const margenGanancia = parsearNumeroSeguro(margenInput);
    const sesionesMuestraRaw = parsearNumeroSeguro(muestraInput);
    const sesionesMuestra = Number.isFinite(sesionesMuestraRaw)
      ? Math.round(sesionesMuestraRaw)
      : Number.NaN;

    if (
      !Number.isFinite(costoMesaPorHora) ||
      costoMesaPorHora < 0 ||
      costoMesaPorHora > COSTOS_OPERATIVOS_LIMITS.maxCostoHora
    ) {
      setError(
        `Ingresa un costo de mesa entre 0 y ${COSTOS_OPERATIVOS_LIMITS.maxCostoHora}.`,
      );
      return;
    }
    if (
      !Number.isFinite(manoDeObraPorHora) ||
      manoDeObraPorHora < 0 ||
      manoDeObraPorHora > COSTOS_OPERATIVOS_LIMITS.maxCostoHora
    ) {
      setError(
        `Ingresa una mano de obra por hora entre 0 y ${COSTOS_OPERATIVOS_LIMITS.maxCostoHora}.`,
      );
      return;
    }
    if (
      !Number.isFinite(margenGanancia) ||
      margenGanancia < 0 ||
      margenGanancia > COSTOS_OPERATIVOS_LIMITS.maxMargenGanancia
    ) {
      setError(
        `Ingresa un margen de ganancia entre 0% y ${COSTOS_OPERATIVOS_LIMITS.maxMargenGanancia}%.`,
      );
      return;
    }
    if (
      !Number.isFinite(sesionesMuestra) ||
      sesionesMuestra < COSTOS_OPERATIVOS_LIMITS.minSesionesMuestra ||
      sesionesMuestra > COSTOS_OPERATIVOS_LIMITS.maxSesionesMuestra
    ) {
      setError(
        `La muestra debe ser entre ${COSTOS_OPERATIVOS_LIMITS.minSesionesMuestra} y ${COSTOS_OPERATIVOS_LIMITS.maxSesionesMuestra} sesiones.`,
      );
      return;
    }

    setGuardando(true);
    try {
      const guardado = await guardarCostosOperativos({
        estudioId: base.estudioId || 'principal',
        costoMesaPorHora,
        manoDeObraPorHora,
        margenGanancia,
        sesionesMuestra,
      });
      onGuardado(guardado);
      setAvisoOk('Costos operativos guardados correctamente.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos guardar los costos operativos.',
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <section
      aria-labelledby="costos-operativos-titulo"
      className="dinky-paper-inset p-4 sm:p-5 border border-[var(--color-texto-oscuro)]/15 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 pb-3 border-b border-[var(--color-texto-oscuro)]/15">
        <div className="space-y-0.5 min-w-0">
          <h4
            id="costos-operativos-titulo"
            className="font-heading text-sm font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)] flex items-center gap-2"
          >
            <Calculator
              className="w-4 h-4 text-[var(--color-tinta-acento)] shrink-0"
              aria-hidden="true"
            />
            <span>Costo por hora calculado (promedio)</span>
          </h4>
          <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
            Calculado estadísticamente con los materiales y duración de tus últimas sesiones más mesa, mano de obra y ganancia.
          </p>
        </div>
        <div className="shrink-0 text-left sm:text-right">
          <span className="block font-mono text-2xl font-bold text-[var(--color-texto-oscuro)] tabular-nums leading-tight">
            {formatearDolarCorto(desglose.costoHoraCalculado)}
            <span className="text-xs font-normal text-[var(--color-texto-oscuro-suave)]">
              {' '}
              / h
            </span>
          </span>
          <span className="block text-[11px] font-medium text-[var(--color-tinta-acento)]">
            {existeEnDb && desglose.costoHoraCalculado > 0
              ? 'Activo para precio sugerido'
              : 'Vista previa (guarda para activar)'}
          </span>
        </div>
      </div>

      {/* Desglose literal requerido */}
      <div className="rounded-[4px] bg-[var(--color-papel-claro)] border border-[var(--color-tinta-acento)]/30 p-3.5 space-y-3">
        <p className="text-xs sm:text-sm font-mono font-medium text-[var(--color-texto-oscuro)] break-words leading-relaxed tabular-nums">
          {desglose.textoDesglose}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
          <div className="rounded-[4px] bg-[var(--color-papel-suave)] border border-[var(--color-texto-oscuro)]/10 p-2">
            <span className="block text-[11px] text-[var(--color-texto-oscuro-suave)]">
              Materiales / h
            </span>
            <span className="font-mono font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
              {formatearDolarCorto(desglose.materialesPorHora)}
            </span>
          </div>
          <div className="rounded-[4px] bg-[var(--color-papel-suave)] border border-[var(--color-texto-oscuro)]/10 p-2">
            <span className="block text-[11px] text-[var(--color-texto-oscuro-suave)]">
              Tiempo prom.
            </span>
            <span className="font-mono font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
              {desglose.tiempoPromedioHoras} h
            </span>
          </div>
          <div className="rounded-[4px] bg-[var(--color-papel-suave)] border border-[var(--color-texto-oscuro)]/10 p-2">
            <span className="block text-[11px] text-[var(--color-texto-oscuro-suave)]">
              Mesa / h
            </span>
            <span className="font-mono font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
              {formatearDolarCorto(desglose.mesaPorHora)}
            </span>
          </div>
          <div className="rounded-[4px] bg-[var(--color-papel-suave)] border border-[var(--color-texto-oscuro)]/10 p-2">
            <span className="block text-[11px] text-[var(--color-texto-oscuro-suave)]">
              Mano de obra / h
            </span>
            <span className="font-mono font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
              {formatearDolarCorto(desglose.manoDeObraPorHora)}
            </span>
          </div>
          <div className="rounded-[4px] bg-[var(--color-papel-suave)] border border-[var(--color-texto-oscuro)]/10 p-2">
            <span className="block text-[11px] text-[var(--color-texto-oscuro-suave)]">
              Ganancia ({desglose.margenGananciaPct}%)
            </span>
            <span className="font-mono font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
              {formatearDolarCorto(desglose.gananciaPorHora)}
            </span>
          </div>
          <div className="rounded-[4px] bg-[var(--color-acento-fondo)] border border-[var(--color-acento)]/50 p-2">
            <span className="block text-[11px] font-medium text-[var(--color-tinta-acento)]">
              Total / h
            </span>
            <span className="font-mono font-bold text-[var(--color-texto-oscuro)] tabular-nums">
              {formatearDolarCorto(desglose.costoHoraCalculado)}
            </span>
          </div>
        </div>

        <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] flex items-start gap-1.5 leading-relaxed">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--color-tinta-acento)]" aria-hidden="true" />
          <span>
            Muestra: <strong>{desglose.sesionesAnalizadas}</strong>{' '}
            {desglose.sesionesAnalizadas === 1 ? 'sesión' : 'sesiones'} · Material real:{' '}
            {desglose.sesionesConMaterialReal}
            {desglose.sesionesConMaterialReceta > 0
              ? ` (receta: ${desglose.sesionesConMaterialReceta})`
              : ''}{' '}
            · Tiempo real: {desglose.sesionesConTiempoReal}
            {desglose.sesionesConTiempoEstimado > 0
              ? ` (estimado: ${desglose.sesionesConTiempoEstimado})`
              : ''}
            {desglose.usandoFallbackTiempo && desglose.sesionesConTiempoEstimado === 0
              ? ` · Usando duración estándar (${desglose.tiempoPromedioHoras} h)`
              : ''}
            . &laquo;Tiempo&raquo; refleja el costo de mesa y mano de obra de una sesión promedio ({desglose.tiempoPromedioHoras} h); no se duplica en el Total/h.
          </span>
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded-[4px] bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] text-xs text-[var(--color-error)]"
        >
          {error}
        </div>
      )}

      {avisoOk && (
        <div
          role="status"
          className="p-3 rounded-[4px] bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] text-xs text-[var(--color-exito)] flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{avisoOk}</span>
        </div>
      )}

      <form onSubmit={(e) => void handleGuardar(e)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1">
            <label
              htmlFor="co-mesa-hora"
              className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
            >
              Costo de mesa / h ($)
            </label>
            <input
              id="co-mesa-hora"
              type="number"
              step="any"
              min="0"
              max={COSTOS_OPERATIVOS_LIMITS.maxCostoHora}
              disabled={guardando}
              value={mesaInput}
              onChange={(e) => setMesaInput(e.target.value)}
              placeholder="Ej. 10"
              className="dinky-input-paper w-full px-3 py-2 text-sm tabular-nums"
            />
            <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
              Costo fijo del espacio por hora.
            </p>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="co-mano-hora"
              className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
            >
              Mano de obra / h ($)
            </label>
            <input
              id="co-mano-hora"
              type="number"
              step="any"
              min="0"
              max={COSTOS_OPERATIVOS_LIMITS.maxCostoHora}
              disabled={guardando}
              value={manoInput}
              onChange={(e) => setManoInput(e.target.value)}
              placeholder="Ej. 25"
              className="dinky-input-paper w-full px-3 py-2 text-sm tabular-nums"
            />
            <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
              Valor por hora de tu tiempo.
            </p>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="co-margen"
              className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
            >
              Margen de ganancia (%)
            </label>
            <input
              id="co-margen"
              type="number"
              step="any"
              min="0"
              max={COSTOS_OPERATIVOS_LIMITS.maxMargenGanancia}
              disabled={guardando}
              value={margenInput}
              onChange={(e) => setMargenInput(e.target.value)}
              placeholder="Ej. 30"
              className="dinky-input-paper w-full px-3 py-2 text-sm tabular-nums"
            />
            <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
              Porcentaje sobre el subtotal/h.
            </p>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="co-muestra"
              className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
            >
              Últimas N sesiones
            </label>
            <input
              id="co-muestra"
              type="number"
              step="1"
              min={COSTOS_OPERATIVOS_LIMITS.minSesionesMuestra}
              max={COSTOS_OPERATIVOS_LIMITS.maxSesionesMuestra}
              disabled={guardando}
              value={muestraInput}
              onChange={(e) => setMuestraInput(e.target.value)}
              placeholder="20"
              className="dinky-input-paper w-full px-3 py-2 text-sm tabular-nums"
            />
            <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
              Tamaño de la muestra estadística.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-[var(--color-texto-oscuro)]/10">
          <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
            Al guardar, el precio sugerido de las sesiones utilizará este costo por hora promedio (con respaldo al costo manual si aún está en $0).
          </p>
          <DinkyMotionButton
            type="submit"
            disabled={guardando}
            className="self-start sm:self-auto px-5 py-2.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-60 transition-colors"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            {guardando ? 'Guardando...' : 'Guardar costos operativos'}
          </DinkyMotionButton>
        </div>
      </form>
    </section>
  );
};
