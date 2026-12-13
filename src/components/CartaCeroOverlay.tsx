import React from 'react';
import { ArrowRight } from 'lucide-react';
import { CARTA_0_NARRATIVA } from '../utils/narrativaRitual';
import { ClientTopBar } from './ClientTopBar';

interface CartaCeroOverlayProps {
  onComenzar: () => void;
  onVolver: () => void;
  onIrAAccesoTatuador: () => void;
}

const VELAS = [
  { top: '16%', left: '18%', delay: '0s', size: 'w-28 h-28' },
  { top: '20%', right: '18%', delay: '0.9s', size: 'w-24 h-24' },
  { top: '50%', left: '10%', delay: '1.6s', size: 'w-20 h-20' },
  { top: '52%', right: '10%', delay: '0.5s', size: 'w-24 h-24' },
  { bottom: '14%', left: '24%', delay: '1.2s', size: 'w-28 h-28' },
  { bottom: '16%', right: '24%', delay: '2.1s', size: 'w-24 h-24' },
] as const;

export const CartaCeroOverlay: React.FC<CartaCeroOverlayProps> = ({
  onComenzar,
  onVolver,
  onIrAAccesoTatuador,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="carta-cero-titulo"
      className="fixed inset-0 z-50 bg-[#080706] text-[#FAF9F6] carta0-fade-bg flex flex-col justify-between overflow-y-auto"
    >
      {/* Puntos de luz cálida (velas) alrededor del centro */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        {VELAS.map((vela, idx) => (
          <div
            key={idx}
            style={{
              ...('top' in vela ? { top: vela.top } : {}),
              ...('bottom' in vela ? { bottom: vela.bottom } : {}),
              ...('left' in vela ? { left: vela.left } : {}),
              ...('right' in vela ? { right: vela.right } : {}),
              animationDelay: vela.delay,
            }}
            className={`absolute ${vela.size} carta0-candle flex items-center justify-center`}
          >
            <div
              className="w-full h-full rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(245,180,97,0.34) 0%, rgba(212,163,115,0.14) 38%, rgba(8,7,6,0) 72%)',
              }}
            />
            <span className="absolute w-1.5 h-2.5 rounded-full bg-[#FDE68A] opacity-85 blur-[0.5px]" />
          </div>
        ))}
      </div>

      <ClientTopBar
        variant="dark"
        onIrInicio={onVolver}
        onIrAAccesoTatuador={onIrAAccesoTatuador}
      />

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 sm:px-10 py-8">
        <div className="carta0-scene w-full max-w-md">
          <div className="carta0-card w-full min-h-[340px] sm:min-h-[380px]">
            {/* Reverso inicial de la carta antes del giro */}
            <div className="carta0-face absolute inset-0 rounded-xl bg-[#121110] border border-[#C87D55]/50 p-6 flex flex-col items-center justify-center">
              <div className="w-full h-full rounded-lg border border-[#D4A373]/25 flex flex-col items-center justify-center gap-4 p-6 text-center">
                <svg
                  viewBox="0 0 80 80"
                  className="w-16 h-16"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect
                    x="14"
                    y="14"
                    width="52"
                    height="52"
                    rx="2"
                    transform="rotate(45 40 40)"
                    stroke="#C87D55"
                    strokeWidth="1.25"
                    strokeOpacity="0.85"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r="10"
                    stroke="#D4A373"
                    strokeWidth="1.25"
                  />
                  <circle cx="40" cy="40" r="2.5" fill="#E2B48A" />
                </svg>
                <span className="text-xs tracking-widest uppercase text-[#C9C6BE]">
                  El Tratado del Trazo
                </span>
              </div>
            </div>

            {/* Anverso revelado tras el giro 3D */}
            <div className="carta0-face carta0-face-front absolute inset-0 rounded-xl bg-[#141311] border border-[#C87D55]/65 p-5 sm:p-6 flex flex-col">
              <div className="flex-1 rounded-lg border border-[#D4A373]/25 p-6 sm:p-8 flex flex-col justify-between text-center">
                <div className="space-y-2">
                  <div
                    id="carta-cero-titulo"
                    className="text-xs uppercase tracking-[0.2em] text-[#D4A373] font-medium"
                  >
                    {CARTA_0_NARRATIVA.etiqueta}
                  </div>
                  <div className="w-12 h-px bg-[#C87D55]/45 mx-auto" />
                </div>

                <blockquote className="font-serif italic text-lg sm:text-xl text-[#FAF9F6] leading-relaxed my-6">
                  &ldquo;{CARTA_0_NARRATIVA.texto}&rdquo;
                </blockquote>

                <div className="text-[11px] text-[#A8A39A] tracking-wide">
                  Umbral de apertura · Sin registro previo
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="carta0-cta-reveal mt-8">
          <button
            type="button"
            onClick={onComenzar}
            className="px-7 py-3.5 bg-[#9E2A2B] hover:bg-[#822223] text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF9F6]"
          >
            {CARTA_0_NARRATIVA.boton}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="relative z-10 h-4" aria-hidden="true" />
    </div>
  );
};
