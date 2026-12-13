import React, { useRef } from 'react';
import {
  BLUEPRINT_LIMITS,
  TAMANOS_SESION_ESTANDAR,
  TAMANOS_SESION_OPCIONES,
  TAMANO_SESION_OTRO,
} from '../types/dinky';

interface TamanoSelectFieldProps {
  value: string;
  onChange: (value: string) => void;
  labelClassName?: string;
  selectClassName?: string;
  inputClassName?: string;
}

function parsearTamano(value: string): {
  seleccion: string;
  especificar: string;
  esTextoLegado: boolean;
} {
  const trimmed = value.trim();
  if (!trimmed) {
    return { seleccion: '', especificar: '', esTextoLegado: false };
  }
  if ((TAMANOS_SESION_ESTANDAR as readonly string[]).includes(trimmed)) {
    return { seleccion: trimmed, especificar: '', esTextoLegado: false };
  }
  if (trimmed === 'Otro' || trimmed === TAMANO_SESION_OTRO) {
    return { seleccion: TAMANO_SESION_OTRO, especificar: '', esTextoLegado: false };
  }
  if (trimmed.startsWith('Otro:')) {
    const cuerpo = trimmed.slice(5).trim().replace(/\s*cm$/i, '').trim();
    const esNumeroValido = /^\d+(?:[.,]\d+)?$/.test(cuerpo);
    return {
      seleccion: TAMANO_SESION_OTRO,
      especificar: cuerpo.replace(',', '.'),
      esTextoLegado: Boolean(cuerpo) && !esNumeroValido,
    };
  }
  return {
    seleccion: TAMANO_SESION_OTRO,
    especificar: value,
    esTextoLegado: true,
  };
}

export const TamanoSelectField: React.FC<TamanoSelectFieldProps> = ({
  value,
  onChange,
  labelClassName = 'block text-xs font-medium text-[#141413] mb-1',
  selectClassName = 'w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]',
  inputClassName = 'w-full px-2.5 py-1.5 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg text-xs font-mono tabular-nums focus:outline-none focus:border-[#141413]',
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { seleccion, especificar, esTextoLegado } = parsearTamano(value);

  const handleSelectChange = (nuevo: string) => {
    if (!nuevo) {
      onChange('');
      return;
    }
    if (nuevo === TAMANO_SESION_OTRO) {
      onChange('Otro');
      window.requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return;
    }
    onChange(nuevo);
  };

  return (
    <div>
      <label className={labelClassName}>Tamaño</label>
      <select
        value={seleccion}
        onChange={(e) => handleSelectChange(e.target.value)}
        aria-label="Tamaño"
        className={selectClassName}
      >
        <option value="">Seleccionar...</option>
        {TAMANOS_SESION_OPCIONES.map((op) => (
          <option key={op} value={op}>
            {op}
          </option>
        ))}
      </select>

      {seleccion === TAMANO_SESION_OTRO && (
        <div className="mt-2">
          <label className="block text-xs text-[#5C5B57] mb-1">
            Especificar tamaño en cm
          </label>
          <input
            ref={inputRef}
            type={esTextoLegado ? 'text' : 'number'}
            min={esTextoLegado ? undefined : 1}
            step={esTextoLegado ? undefined : 'any'}
            inputMode={esTextoLegado ? undefined : 'decimal'}
            value={especificar}
            maxLength={BLUEPRINT_LIMITS.sesion.Tamaño - 9}
            onChange={(e) => {
              const raw = e.target.value;
              if (!raw.trim()) {
                onChange('Otro');
                return;
              }
              if (esTextoLegado && !/^\d+(?:[.,]\d+)?$/.test(raw.trim())) {
                onChange(raw);
                return;
              }
              onChange(`Otro: ${raw.trim()} cm`);
            }}
            placeholder="Ej. 35"
            className={inputClassName}
          />
        </div>
      )}
    </div>
  );
};
