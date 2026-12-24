import React from 'react';
import { Home, Lock } from 'lucide-react';
import { DinkyLogo } from './DinkyLogo';
import { DinkyMotionButton } from './DinkyMotifs';

interface ClientTopBarProps {
  variant?: 'light' | 'dark';
  onIrInicio: () => void;
  onIrAAccesoTatuador: () => void;
  ocultarAccesoTatuador?: boolean;
}

export const ClientTopBar: React.FC<ClientTopBarProps> = ({
  variant = 'dark',
  onIrInicio,
  onIrAAccesoTatuador,
  ocultarAccesoTatuador = false,
}) => {
  const isTransparent = variant === 'dark';

  return (
    <header
      className={`w-full h-[56px] px-4 sm:px-6 shrink-0 z-40 ${
        isTransparent
          ? 'bg-[#141517]/65 backdrop-blur-md border-b border-[#6E7378]/25 text-[#F5F5F3]'
          : 'sticky top-0 bg-[#141517]/90 backdrop-blur-md border-b border-[#6E7378]/30 text-[#F5F5F3]'
      }`}
    >
      <div className="max-w-4xl mx-auto h-full flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onIrInicio}
            className="flex items-center gap-2.5 px-1.5 py-1 rounded-[4px] transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A373] whitespace-nowrap shrink-0"
          >
            <DinkyLogo className="h-7 w-7 object-contain rounded-[2px] shrink-0" />
            <span className="font-display text-lg sm:text-xl font-bold tracking-[0.14em] uppercase text-[#F5F5F3]">
              DINKY
            </span>
            <span className="hidden sm:inline font-script text-xl text-[#D4A373] leading-none">
              Tatuajes de Autor
            </span>
          </button>

          <div className="relative group inline-flex items-center">
            <button
              type="button"
              onClick={onIrInicio}
              title="Volver al inicio"
              aria-label="Volver al inicio"
              className="min-w-[44px] min-h-[44px] w-11 h-11 inline-flex items-center justify-center rounded-[4px] bg-transparent border-0 text-[#B8BCC2] hover:text-[#F5F5F3] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A373]"
            >
              <Home className="w-5 h-5" aria-hidden="true" />
            </button>
            <span
              role="tooltip"
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-full mt-1 px-2.5 py-1 rounded-[4px] text-[11px] font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 bg-[#232629] text-[#F5F5F3] border border-[#6E7378]"
            >
              Volver al inicio
            </span>
          </div>
        </div>

        {!ocultarAccesoTatuador && (
          <DinkyMotionButton
            type="button"
            onClick={onIrAAccesoTatuador}
            className="px-3 py-1.5 text-xs font-medium rounded-[4px] border border-[#6E7378]/50 bg-[#232629]/80 text-[#B8BCC2] hover:text-[#F5F5F3] hover:border-[#D4A373]/70 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A373]"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Acceso Tatuador</span>
          </DinkyMotionButton>
        )}
      </div>
    </header>
  );
};
