import React, { useRef } from 'react';
import {
  BLUEPRINT_LIMITS,
  ESTILOS_SESION_ESTANDAR,
  ESTILOS_SESION_OPCIONES,
  ESTILO_SESION_OTRO,
} from '../types/dinky';

interface EstiloSelectFieldProps {
  value: string;
  onChange: (value: string) => void;
  labelClassName?: string;
  selectClassName?: string;
  inputClassName?: string;
}

function parsearEstilo(value: string): {
  seleccion: string;
  especificar: string;
} {
  const trimmed = value.trim();
  if (!trimmed) {
    return { seleccion: '', especificar: '' };
  }
  if ((ESTILOS_SESION_ESTANDAR as readonly string[]).includes(trimmed)) {
    return { seleccion: trimmed, especificar: '' };
  }
  if (trimmed === 'Otro' || trimmed === ESTILO_SESION_OTRO) {
    return { seleccion: ESTILO_SESION_OTRO, especificar: '' };
  }
  if (value.startsWith('Otro:')) {
    const texto = value.startsWith('Otro: ')
      ? value.slice(6)
      : value.slice(5).trimStart();
    return { seleccion: ESTILO_SESION_OTRO, especificar: texto };
  }
  return { seleccion: ESTILO_SESION_OTRO, especificar: value };
}

export const EstiloSelectField: React.FC<EstiloSelectFieldProps> = ({
  value,
  onChange,
  labelClassName = 'block text-xs font-medium text-[#141413] mb-1',
  selectClassName = 'w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]',
  inputClassName = 'w-full px-2.5 py-1.5 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg text-xs focus:outline-none focus:border-[#141413]',
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { seleccion, especificar } = parsearEstilo(value);

  const handleSelectChange = (nuevo: string) => {
    if (!nuevo) {
      onChange('');
      return;
    }
    if (nuevo === ESTILO_SESION_OTRO) {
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
      <label className={labelClassName}>Estilo</label>
      <select
        value={seleccion}
        onChange={(e) => handleSelectChange(e.target.value)}
        aria-label="Estilo"
        className={selectClassName}
      >
        <option value="">Seleccionar...</option>
        {ESTILOS_SESION_OPCIONES.map((op) => (
          <option key={op} value={op}>
            {op}
          </option>
        ))}
      </select>

      {seleccion === ESTILO_SESION_OTRO && (
        <div className="mt-2">
          <label className="block text-xs text-[#5C5B57] mb-1">
            Especificar estilo
          </label>
          <input
            ref={inputRef}
            type="text"
            value={especificar}
            maxLength={BLUEPRINT_LIMITS.sesion.Estilo - 6}
            onChange={(e) => {
              const raw = e.target.value;
              onChange(raw ? `Otro: ${raw}` : 'Otro');
            }}
            placeholder="Especificar estilo..."
            className={inputClassName}
          />
        </div>
      )}
    </div>
  );
};
