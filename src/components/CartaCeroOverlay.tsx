import React from 'react';
import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { CARTA_0_NARRATIVA } from '../utils/narrativaRitual';
import { ClientTopBar } from './ClientTopBar';
import { DinkyMotionButton } from './DinkyMotifs';
import { RitualEscenaLayer } from './RitualEscenaLayer';

interface CartaCeroOverlayProps {
  onComenzar: () => void;
  onVolver: () => void;
  onIrAAccesoTatuador: () => void;
}

const VELAS = [
  { top: '16%', left: '18%', size: 'w-28 h-28' },
  { top: '20%', right: '18%', size: 'w-24 h-24' },
  { top: '50%', left: '10%', size: 'w-20 h-20' },
  { top: '52%', right: '10%', size: 'w-24 h-24' },
  { bottom: '14%', left: '24%', size: 'w-28 h-28' },
  { bottom: '16%', right: '24%', size: 'w-24 h-24' },
] as const;

export const CartaCeroOverlay: React.FC<CartaCeroOverlayProps> = ({
  onComenzar,
  onVolver,
  onIrAAccesoTatuador,
}) => {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="carta-cero-titulo"
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
      animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -16 }}
      transition={
        reducedMotion
          ? { duration: 0.2 }
          : { duration: 0.5, ease: [0.16, 1, 0.3, 1] }
      }
      className="fixed inset-0 z-50 bg-[#141517] text-[#F5F5F3] flex flex-col justify-between overflow-y-auto"
    >
      <RitualEscenaLayer escena="carta0" pasoKey="carta0" />

      {/* Puntos de luz cálida (velas) con aparición escalonada cada 150ms */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-[1]"
      >
        {VELAS.map((vela, idx) => (
          <motion.div
            key={idx}
            style={{
              ...('top' in vela ? { top: vela.top } : {}),
              ...('bottom' in vela ? { bottom: vela.bottom } : {}),
              ...('left' in vela ? { left: vela.left } : {}),
              ...('right' in vela ? { right: vela.right } : {}),
            }}
            initial={
              reducedMotion ? { opacity: 0.7 } : { opacity: 0, scale: 0.8 }
            }
            animate={
              reducedMotion ? { opacity: 0.7 } : { opacity: 1, scale: 1 }
            }
            transition={
              reducedMotion
                ? { duration: 0.2 }
                : { duration: 0.55, delay: idx * 0.15, ease: [0.16, 1, 0.3, 1] }
            }
            className={`absolute ${vela.size} flex items-center justify-center`}
          >
            <div
              className="w-full h-full rounded-full carta0-candle-breath flex items-center justify-center"
              style={{
                background:
                  'radial-gradient(circle, rgba(245,180,97,0.34) 0%, rgba(212,163,115,0.14) 38%, rgba(20,21,23,0) 72%)',
              }}
            >
              <span className="w-1.5 h-2.5 rounded-full bg-[#FDE68A] opacity-85 blur-[0.5px]" />
            </div>
          </motion.div>
        ))}
      </div>

      <div className="relative z-10">
        <ClientTopBar
          variant="dark"
          onIrInicio={onVolver}
          onIrAAccesoTatuador={onIrAAccesoTatuador}
        />
      </div>

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 sm:px-10 py-8">
        <div className="carta0-scene w-full max-w-md">
          <motion.div
            initial={
              reducedMotion
                ? { rotateY: 180, opacity: 0 }
                : { rotateY: 0, scale: 0.96 }
            }
            animate={
              reducedMotion
                ? { rotateY: 180, opacity: 1 }
                : { rotateY: 180, scale: 1 }
            }
            transition={
              reducedMotion
                ? { duration: 0.2 }
                : { duration: 1.75, delay: 0.25, ease: [0.22, 1, 0.36, 1] }
            }
            style={{ transformStyle: 'preserve-3d' }}
            className="relative w-full min-h-[340px] sm:min-h-[380px]"
          >
            {/* Reverso inicial de la carta antes del giro */}
            <div className="carta0-face absolute inset-0 rounded-[4px] bg-[#1D2024] border border-[#C87D55]/55 p-6 flex flex-col items-center justify-center shadow-[0_18px_38px_rgba(0,0,0,0.65)]">
              <div className="w-full h-full rounded-[2px] border border-[#D4A373]/25 flex flex-col items-center justify-center gap-4 p-6 text-center">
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
                <span className="font-display text-xs tracking-[0.22em] uppercase text-[#B8BCC2]">
                  El Tratado del Trazo
                </span>
              </div>
            </div>

            {/* Anverso revelado tras el giro 3D */}
            <div className="carta0-face carta0-face-front absolute inset-0 rounded-[4px] bg-[#232629] border border-[#C87D55]/70 p-5 sm:p-6 flex flex-col shadow-[0_18px_38px_rgba(0,0,0,0.65)]">
              <div className="flex-1 rounded-[2px] border border-[#D4A373]/30 p-6 sm:p-8 flex flex-col justify-between text-center">
                <div className="space-y-2">
                  <div
                    id="carta-cero-titulo"
                    className="font-heading text-xs uppercase tracking-[0.22em] text-[#D4A373] font-medium"
                  >
                    {CARTA_0_NARRATIVA.etiqueta}
                  </div>
                  <div className="w-12 h-px bg-[#C87D55]/45 mx-auto" />
                </div>

                <blockquote className="font-serif italic text-lg sm:text-xl text-[#F5F5F3] leading-relaxed my-6">
                  &ldquo;{CARTA_0_NARRATIVA.texto}&rdquo;
                </blockquote>

                <div className="text-[11px] text-[#B8BCC2] tracking-wide">
                  Umbral de apertura · Sin registro previo
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={
            reducedMotion
              ? { duration: 0.2 }
              : { duration: 0.45, delay: 1.45, ease: [0.16, 1, 0.3, 1] }
          }
          className="mt-8"
        >
          <DinkyMotionButton
            type="button"
            onClick={onComenzar}
            className="px-7 py-3.5 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-sm font-semibold rounded-[4px] transition-colors inline-flex items-center gap-2 whitespace-nowrap shadow-[0_10px_24px_rgba(158,42,43,0.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5F5F3]"
          >
            {CARTA_0_NARRATIVA.boton}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </DinkyMotionButton>
        </motion.div>
      </div>

      <div className="relative z-10 h-4" aria-hidden="true" />
    </motion.div>
  );
};
