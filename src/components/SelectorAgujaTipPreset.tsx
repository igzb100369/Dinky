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
    <div className="dinky-paper-inset p-3.5 rounded-[4px] border border-[#181818]/15 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-heading uppercase tracking-wider font-semibold text-[#181818]">
          <Sparkles className="w-3.5 h-3.5 text-[#9E2A2B]" aria-hidden="true" />
          <span>Selector preseleccionado · Agujas, Magnum y puntas</span>
        </div>
        <span className="text-[10px] text-[#55534D]">
          {familia.descripcion}
        </span>
      </div>

      {/* Familias */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-medium text-[#55534D] uppercase tracking-wider">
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
                    ? 'bg-[#181818] text-[#F4F1EA] border-[#181818]'
                    : fam.grupo === 'punta'
                      ? 'bg-[#FAF8F3] text-[#7C2D12] border-[#9E2A2B]/25 hover:bg-white'
                      : 'bg-white/85 text-[#181818] border-[#181818]/15 hover:bg-white'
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
        <div className="text-[10px] font-medium text-[#55534D] uppercase tracking-wider">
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
                    ? 'bg-[#9E2A2B] text-[#F4F1EA] border-[#9E2A2B]'
                    : 'bg-white text-[#181818] border-[#181818]/20 hover:border-[#9E2A2B]/50'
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
        <div className="space-y-1.5 pt-2 border-t border-[#181818]/10">
          <div className="text-[10px] font-medium text-[#55534D] uppercase tracking-wider">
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
                  ? 'bg-[#181818] text-[#F4F1EA] border-[#181818] font-semibold'
                  : 'bg-white text-[#55534D] border-[#181818]/15 hover:text-[#181818]'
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
                      ? 'bg-[#166534] text-[#F4F1EA] border-[#166534]'
                      : 'bg-[#F0FDF4] text-[#166534] border-[#166534]/30 hover:bg-[#DCFCE7]'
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
