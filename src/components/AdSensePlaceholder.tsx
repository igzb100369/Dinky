import React from 'react';

// ESPACIO PARA ANUNCIO ADSENSE - publisher ID: ca-pub-XXX, slot ID: XXX
// PENDIENTE: integrar código real de AdSense cuando esté aprobado

export interface AdSensePlaceholderProps {
  /** Variante visual para integrarse con fondos de papiro claro u oscuro */
  variante?: 'claro' | 'oscuro';
  /** Etiqueta discreta para identificar el bloque en desarrollo */
  ubicacion?: string;
  className?: string;
}

export const AdSensePlaceholder: React.FC<AdSensePlaceholderProps> = ({
  variante = 'oscuro',
  ubicacion = 'Espacio reservado para anuncio',
  className = '',
}) => {
  const estilo =
    variante === 'claro'
      ? 'border-[#8C6D46]/35 bg-[#F4F1EA]/75 text-[#6E6B64]'
      : 'border-[#6E7378]/35 bg-[#1C1E21]/70 text-[#8D929A]';

  return (
    <aside
      aria-label={ubicacion}
      data-adsense-placeholder="true"
      className={`no-print w-full min-h-[56px] sm:min-h-[76px] rounded-[4px] border border-dashed px-4 py-2.5 flex items-center justify-center text-center ${estilo} ${className}`}
    >
      <span className="text-[10px] sm:text-[11px] font-mono tracking-wider uppercase select-none opacity-80">
        {ubicacion}
      </span>
    </aside>
  );
};
