import React, { useRef } from 'react';
import {
  BLUEPRINT_LIMITS,
  ZONAS_CUERPO_ESTANDAR,
  ZONAS_CUERPO_OPCIONES,
  ZONA_CUERPO_OTRO,
} from '../types/dinky';

interface ZonaSelectFieldProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  required?: boolean;
  labelClassName?: string;
  selectClassName?: string;
  inputClassName?: string;
}

function parsearZona(value: string): {
  seleccion: string;
  especificar: string;
} {
  const trimmed = value.trim();
  if (!trimmed) {
    return { seleccion: '', especificar: '' };
  }
  if ((ZONAS_CUERPO_ESTANDAR as readonly string[]).includes(trimmed)) {
    return { seleccion: trimmed, especificar: '' };
  }
  if (trimmed === 'Otro' || trimmed === ZONA_CUERPO_OTRO) {
    return { seleccion: ZONA_CUERPO_OTRO, especificar: '' };
  }
  if (value.startsWith('Otro:')) {
    const texto = value.startsWith('Otro: ')
      ? value.slice(6)
      : value.slice(5).trimStart();
    return { seleccion: ZONA_CUERPO_OTRO, especificar: texto };
  }
  return { seleccion: ZONA_CUERPO_OTRO, especificar: value };
}

export const ZonaSelectField: React.FC<ZonaSelectFieldProps> = ({
  value,
  onChange,
  label = 'Zona',
  required = false,
  labelClassName = 'block text-xs font-medium text-[#141413] mb-1',
  selectClassName = 'w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]',
  inputClassName = 'w-full px-2.5 py-1.5 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg text-xs focus:outline-none focus:border-[#141413]',
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { seleccion, especificar } = parsearZona(value);

  const handleSelectChange = (nuevo: string) => {
    if (!nuevo) {
      onChange('');
      return;
    }
    if (nuevo === ZONA_CUERPO_OTRO) {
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
      <label className={labelClassName}>{label}</label>
      <select
        value={seleccion}
        required={required}
        onChange={(e) => handleSelectChange(e.target.value)}
        aria-label={label}
        className={selectClassName}
      >
        <option value="">Seleccionar...</option>
        {ZONAS_CUERPO_OPCIONES.map((op) => (
          <option key={op} value={op}>
            {op}
          </option>
        ))}
      </select>

      {seleccion === ZONA_CUERPO_OTRO && (
        <div className="mt-2">
          <label className="block text-xs text-[#5C5B57] mb-1">
            Especificar zona
          </label>
          <input
            ref={inputRef}
            type="text"
            required={required}
            value={especificar}
            maxLength={BLUEPRINT_LIMITS.sesion.Zona - 6}
            onChange={(e) => {
              const raw = e.target.value;
              onChange(raw ? `Otro: ${raw}` : 'Otro');
            }}
            placeholder="Especificar zona del cuerpo..."
            className={inputClassName}
          />
        </div>
      )}
    </div>
  );
};
