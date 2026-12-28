import React from 'react';
import { BRAND_CONFIG } from '../config/marca';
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
          ? { duration: 0.25 }
          : { duration: 0.85, ease: [0.22, 1, 0.36, 1] }
      }
      className="fixed inset-0 min-h-[100dvh] z-50 bg-[var(--color-fondo-oscuro)] text-[var(--color-texto-claro)] flex flex-col justify-between overflow-y-auto overflow-x-clip"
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
                ? { duration: 0.25 }
                : { duration: 0.85, delay: idx * 0.22, ease: [0.22, 1, 0.36, 1] }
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
              <span className="w-1.5 h-2.5 rounded-full bg-[var(--color-advertencia-borde)] opacity-85 blur-[0.5px]" />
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

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-10 py-3 sm:py-8">
        <div className="carta0-scene w-full max-w-[min(255px,40dvh)] sm:max-w-[330px]">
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
                ? { duration: 0.25 }
                : { duration: 2.1, delay: 0.55, ease: [0.22, 1, 0.36, 1] }
            }
            style={{ transformStyle: 'preserve-3d' }}
            className="relative w-full aspect-[385/600]"
          >
            {/* Reverso oficial original antes del giro */}
            <div className="carta0-face absolute inset-0 rounded-[8px] overflow-hidden border border-[var(--color-cobre)]/65 shadow-[0_18px_38px_rgba(0,0,0,0.65)]">
              <img
                src="/cartas/reverso.jpg"
                alt={`Reverso oficial del mazo ${BRAND_CONFIG.nombreCorto}`}
                className="w-full h-full object-fill block"
              />
            </div>

            {/* Anverso revelado tras el giro 3D */}
            <div className="carta0-face carta0-face-front absolute inset-0 rounded-[8px] overflow-hidden border border-[var(--color-cobre)]/75 shadow-[0_18px_38px_rgba(0,0,0,0.65)]">
              <img
                src="/cartas/0-el-tratado.jpg"
                alt={`${CARTA_0_NARRATIVA.etiqueta}: ${CARTA_0_NARRATIVA.texto}`}
                className="w-full h-full object-cover block"
              />
              <span id="carta-cero-titulo" className="sr-only">
                {CARTA_0_NARRATIVA.etiqueta}
              </span>
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={
            reducedMotion
              ? { duration: 0.25 }
              : { duration: 0.85, delay: 2.35, ease: [0.22, 1, 0.36, 1] }
          }
          className="mt-5 sm:mt-8"
        >
          <DinkyMotionButton
            type="button"
            onClick={onComenzar}
            className="px-7 py-3.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-sm font-semibold rounded-[4px] transition-colors inline-flex items-center gap-2 whitespace-nowrap shadow-[0_10px_24px_rgba(158,42,43,0.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-texto-claro)]"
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
