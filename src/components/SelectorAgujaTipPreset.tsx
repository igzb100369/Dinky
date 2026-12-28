import React, { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { type CategoriaItemInventario } from '../types/dinky';
import {
  aplicarNotaConfiguracion,
  construirNombreItemDesdePreset,
  type FamiliaAgujaId,
  FAMILIAS_AGUJAS_PRESETS,
  sugerirPuntasBobina,
} from '../utils/catalogoAgujas';

interface SelectorAgujaTipPresetProps {
  categoriaActual: CategoriaItemInventario;
  notasActuales: string;
  onAplicarPreset: (datos: {
    nombre: string;
    categoria: CategoriaItemInventario;
    unidadSugerida?: 'Unidad' | 'Caja';
    notas: string;
  }) => void;
}

export const SelectorAgujaTipPreset: React.FC<SelectorAgujaTipPresetProps> = ({
  categoriaActual,
  notasActuales,
  onAplicarPreset,
}) => {
  const [familiaId, setFamiliaId] = useState<FamiliaAgujaId>(
    categoriaActual === 'Maquinaria' ? 'RT' : 'RL',
  );
  const [calibreSel, setCalibreSel] = useState<string>(
    categoriaActual === 'Maquinaria' ? '3RT' : '3RL',
  );
  const [puntaSel, setPuntaSel] = useState<string>('');

  const familia = useMemo(
    () =>
      FAMILIAS_AGUJAS_PRESETS.find((f) => f.id === familiaId) ??
      FAMILIAS_AGUJAS_PRESETS[0],
    [familiaId],
  );

  const puntasCompatibles = useMemo(
    () => sugerirPuntasBobina(familia.id, calibreSel),
    [familia.id, calibreSel],
  );

  const emitirPreset = (
    famId: FamiliaAgujaId,
    calibre: string,
    punta: string,
  ) => {
    const fam =
      FAMILIAS_AGUJAS_PRESETS.find((f) => f.id === famId) ??
      FAMILIAS_AGUJAS_PRESETS[0];
    const categoriaFinal: CategoriaItemInventario =
      fam.grupo === 'punta'
        ? 'Maquinaria'
        : categoriaActual === 'Cartucho'
          ? 'Cartucho'
          : 'Aguja';
    const { nombre, notaConfig } = construirNombreItemDesdePreset({
      categoria: categoriaFinal,
      familia: fam,
      calibre,
      puntaBobina: punta,
    });
    onAplicarPreset({
      nombre,
      categoria: categoriaFinal,
      unidadSugerida: categoriaFinal === 'Maquinaria' ? 'Unidad' : 'Caja',
      notas: aplicarNotaConfiguracion(notasActuales, notaConfig),
    });
  };

  return (
    <div className="dinky-paper-inset p-3.5 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
          <Sparkles className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
          <span>Selector preseleccionado · Agujas, Magnum y puntas</span>
        </div>
        <span className="text-[10px] text-[var(--color-texto-oscuro-suave)]">
          {familia.descripcion}
        </span>
      </div>

      {/* Familias */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-medium text-[var(--color-texto-oscuro-suave)] uppercase tracking-wider">
          1. Tipo de aguja o punta
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FAMILIAS_AGUJAS_PRESETS.map((fam) => {
            const activa = fam.id === familiaId;
            return (
              <button
                key={fam.id}
                type="button"
                onClick={() => {
                  const primerCalibre = fam.calibres[0] ?? '';
                  setFamiliaId(fam.id);
                  setCalibreSel(primerCalibre);
                  setPuntaSel('');
                  emitirPreset(fam.id, primerCalibre, '');
                }}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-[4px] border transition-colors whitespace-nowrap ${
                  activa
                    ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-papel-claro)] border-[var(--color-texto-oscuro)]'
                    : fam.grupo === 'punta'
                      ? 'bg-[var(--color-papel-suave)] text-[var(--color-cobre-oscuro)] border-[var(--color-acento-secundario)]/25 hover:bg-white'
                      : 'bg-white/85 text-[var(--color-texto-oscuro)] border-[var(--color-texto-oscuro)]/15 hover:bg-white'
                }`}
              >
                {fam.etiqueta}
              </button>
            );
          })}
        </div>
      </div>

      {/* Calibre / Tamaño */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-medium text-[var(--color-texto-oscuro-suave)] uppercase tracking-wider">
          2. Tamaño / calibre
        </div>
        <div className="flex flex-wrap gap-1.5">
          {familia.calibres.map((cal) => {
            const activo = cal === calibreSel;
            return (
              <button
                key={cal}
                type="button"
                onClick={() => {
                  setCalibreSel(cal);
                  const puntasNuevas = sugerirPuntasBobina(familia.id, cal);
                  const puntaConservada =
                    puntaSel && puntasNuevas.includes(puntaSel)
                      ? puntaSel
                      : '';
                  setPuntaSel(puntaConservada);
                  emitirPreset(familia.id, cal, puntaConservada);
                }}
                className={`px-2.5 py-1 font-mono text-xs font-semibold rounded-[4px] border transition-colors ${
                  activo
                    ? 'bg-[var(--color-acento-secundario)] text-[var(--color-papel-claro)] border-[var(--color-acento-secundario)]'
                    : 'bg-white text-[var(--color-texto-oscuro)] border-[var(--color-texto-oscuro)]/20 hover:border-[var(--color-acento-secundario)]/50'
                }`}
              >
                {cal}
              </button>
            );
          })}
        </div>
      </div>

      {/* Punta sugerida para máquina de bobina */}
      {familia.grupo === 'aguja' && puntasCompatibles.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-[var(--color-texto-oscuro)]/10">
          <div className="text-[10px] font-medium text-[var(--color-texto-oscuro-suave)] uppercase tracking-wider">
            3. Punta para máquina de bobina (opcional)
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setPuntaSel('');
                emitirPreset(familia.id, calibreSel, '');
              }}
              className={`px-2.5 py-1 text-[11px] rounded-[4px] border transition-colors ${
                puntaSel === ''
                  ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-papel-claro)] border-[var(--color-texto-oscuro)] font-semibold'
                  : 'bg-white text-[var(--color-texto-oscuro-suave)] border-[var(--color-texto-oscuro)]/15 hover:text-[var(--color-texto-oscuro)]'
              }`}
            >
              Sin punta / cartucho
            </button>
            {puntasCompatibles.map((punta) => {
              const activa = puntaSel === punta;
              return (
                <button
                  key={punta}
                  type="button"
                  onClick={() => {
                    setPuntaSel(punta);
                    emitirPreset(familia.id, calibreSel, punta);
                  }}
                  className={`px-2.5 py-1 font-mono text-[11px] font-semibold rounded-[4px] border transition-colors ${
                    activa
                      ? 'bg-[var(--color-exito)] text-[var(--color-papel-claro)] border-[var(--color-exito)]'
                      : 'bg-[var(--color-exito-fondo)] text-[var(--color-exito)] border-[var(--color-exito)]/30 hover:bg-[var(--color-exito-borde)]'
                  }`}
                >
                  Con punta {punta}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
