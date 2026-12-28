import React from 'react';
import {
  CODIGO_PAIS_POR_DEFECTO,
  obtenerInfoPais,
} from '../utils/telefono';

interface TelefonoInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  codigoPais?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  maxLength?: number;
  className?: string;
  inputClassName?: string;
}

/**
 * Campo de teléfono con prefijo visual del código de país (ej. +58).
 * Permite escribir solo el número local sin el 0 inicial o un número internacional completo (+...).
 */
export const TelefonoInput: React.FC<TelefonoInputProps> = ({
  id,
  value,
  onChange,
  codigoPais = CODIGO_PAIS_POR_DEFECTO,
  placeholder,
  required,
  disabled,
  maxLength = 40,
  className = '',
  inputClassName = 'px-3 py-2 text-sm',
}) => {
  const pais = obtenerInfoPais(codigoPais);
  const mostrarPrefijoExterno = !value.trim().startsWith('+');

  return (
    <div
      className={`flex items-stretch rounded-[4px] overflow-hidden border border-[var(--color-texto-oscuro)]/25 bg-white focus-within:border-[var(--color-texto-oscuro)] focus-within:ring-1 focus-within:ring-[var(--color-texto-oscuro)]/20 ${className}`}
    >
      <span
        title={`${pais.nombre} (${pais.prefijo}) — escribe el número sin el 0 inicial o con + y código de país`}
        className={`inline-flex items-center px-2.5 text-xs font-mono font-semibold border-r border-[var(--color-texto-oscuro)]/15 select-none shrink-0 ${
          mostrarPrefijoExterno
            ? 'bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro)]'
            : 'bg-[var(--color-papel-claro)]/60 text-[var(--color-texto-oscuro-suave)]'
        }`}
      >
        {pais.prefijo}
      </span>
      <input
        id={id}
        type="tel"
        required={required}
        disabled={disabled}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? `${pais.ejemploLocal} (sin 0 inicial)`}
        className={`flex-1 min-w-0 bg-transparent text-[var(--color-texto-oscuro)] font-mono tabular-nums focus:outline-none disabled:opacity-60 ${inputClassName}`}
      />
    </div>
  );
};
