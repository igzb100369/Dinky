import React from 'react';
import { Home, Lock } from 'lucide-react';

interface ClientTopBarProps {
  variant?: 'light' | 'dark';
  onIrInicio: () => void;
  onIrAAccesoTatuador: () => void;
}

export const ClientTopBar: React.FC<ClientTopBarProps> = ({
  variant = 'light',
  onIrInicio,
  onIrAAccesoTatuador,
}) => {
  const isDark = variant === 'dark';

  return (
    <header
      className={`w-full h-[52px] px-4 sm:px-6 shrink-0 z-40 ${
        isDark
          ? 'bg-transparent text-[#FAF9F6]'
          : 'sticky top-0 bg-[#F7F6F3]/90 backdrop-blur-sm text-[#141413]'
      }`}
    >
      <div className="max-w-4xl mx-auto h-full flex items-center justify-between gap-4">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={onIrInicio}
            className={`font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0 px-1.5 py-1 rounded-md transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isDark
                ? 'text-[#FAF9F6] focus-visible:outline-[#FAF9F6]'
                : 'text-[#141413] focus-visible:outline-[#141413]'
            }`}
          >
            DINKY
          </button>

          <div className="relative group inline-flex items-center">
            <button
              type="button"
              onClick={onIrInicio}
              title="Volver al inicio"
              aria-label="Volver al inicio"
              className={`min-w-[44px] min-h-[44px] w-11 h-11 inline-flex items-center justify-center rounded-md bg-transparent border-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isDark
                  ? 'text-[#C9C6BE] hover:text-[#FAF9F6] focus-visible:outline-[#FAF9F6]'
                  : 'text-[#5C5B57] hover:text-[#141413] focus-visible:outline-[#141413]'
              }`}
            >
              <Home className="w-6 h-6" aria-hidden="true" />
            </button>
            <span
              role="tooltip"
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 top-full mt-1 px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 ${
                isDark
                  ? 'bg-[#1C1B19] text-[#FAF9F6] border border-white/15'
                  : 'bg-[#141413] text-[#FAF9F6]'
              }`}
            >
              Volver al inicio
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onIrAAccesoTatuador}
          className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 bg-transparent border-0 focus-visible:outline-2 focus-visible:outline-offset-2 ${
            isDark
              ? 'text-[#C9C6BE] hover:text-[#FAF9F6] focus-visible:outline-[#FAF9F6]'
              : 'text-[#5C5B57] hover:text-[#141413] focus-visible:outline-[#141413]'
          }`}
        >
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Acceso Tatuador</span>
        </button>
      </div>
    </header>
  );
};
