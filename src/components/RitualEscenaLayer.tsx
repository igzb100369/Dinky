import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

export type EscenaRitualId =
  | 'portada'
  | 'carta0'
  | 'bloques'
  | 'verbalizacion'
  | 'datos'
  | 'presupuesto'
  | 'revelacion'
  | 'cita'
  | 'mi_cita'
  | 'consulta_servicios';

interface PosicionLuz {
  topA: string;
  leftA: string;
  topB: string;
  leftB: string;
  parallaxOffset: number;
}

const POSICIONES_ESCENA: Record<EscenaRitualId, PosicionLuz> = {
  portada: {
    topA: '14%',
    leftA: '20%',
    topB: '68%',
    leftB: '78%',
    parallaxOffset: 0,
  },
  carta0: {
    topA: '30%',
    leftA: '50%',
    topB: '72%',
    leftB: '34%',
    parallaxOffset: -12,
  },
  bloques: {
    topA: '18%',
    leftA: '74%',
    topB: '75%',
    leftB: '22%',
    parallaxOffset: 12,
  },
  verbalizacion: {
    topA: '26%',
    leftA: '26%',
    topB: '64%',
    leftB: '72%',
    parallaxOffset: -12,
  },
  datos: {
    topA: '22%',
    leftA: '62%',
    topB: '78%',
    leftB: '30%',
    parallaxOffset: 12,
  },
  presupuesto: {
    topA: '28%',
    leftA: '36%',
    topB: '70%',
    leftB: '68%',
    parallaxOffset: -12,
  },
  revelacion: {
    topA: '32%',
    leftA: '50%',
    topB: '76%',
    leftB: '50%',
    parallaxOffset: 12,
  },
  cita: {
    topA: '12%',
    leftA: '30%',
    topB: '72%',
    leftB: '80%',
    parallaxOffset: 0,
  },
  mi_cita: {
    topA: '18%',
    leftA: '72%',
    topB: '78%',
    leftB: '28%',
    parallaxOffset: 0,
  },
  consulta_servicios: {
    topA: '20%',
    leftA: '24%',
    topB: '74%',
    leftB: '74%',
    parallaxOffset: 0,
  },
};

const PARTICULAS = [
  { left: '12%', bottom: '8%', size: 2, duration: 9, delay: 0, opacity: 0.34 },
  { left: '24%', bottom: '18%', size: 3, duration: 11, delay: 1.5, opacity: 0.28 },
  { left: '38%', bottom: '6%', size: 2, duration: 8.5, delay: 2.8, opacity: 0.36 },
  { left: '53%', bottom: '14%', size: 3, duration: 10.5, delay: 0.9, opacity: 0.25 },
  { left: '67%', bottom: '10%', size: 2, duration: 9.5, delay: 3.4, opacity: 0.35 },
  { left: '81%', bottom: '20%', size: 3, duration: 12, delay: 2.1, opacity: 0.26 },
  { left: '91%', bottom: '7%', size: 2, duration: 8.8, delay: 4.1, opacity: 0.32 },
  { left: '46%', bottom: '26%', size: 2.5, duration: 10, delay: 1.8, opacity: 0.3 },
] as const;

export const RitualEscenaLayer: React.FC<{
  escena: EscenaRitualId;
  pasoKey?: string | number;
}> = ({ escena, pasoKey }) => {
  const reducedMotion = useReducedMotion();
  const cfg = POSICIONES_ESCENA[escena];
  const desplazamientoParallax = reducedMotion ? 0 : cfg.parallaxOffset;

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {/* Capa base oscura con textura sutil */}
      <div className="absolute inset-0 bg-[#141517]" />
      <div
        className="absolute inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(ellipse at 50% 0%, #232629 0%, #141517 70%)',
        }}
      />

      {/* Parallax suave de fondo (12px en dirección opuesta al cambio de escena) */}
      <motion.div
        key={String(pasoKey ?? escena)}
        initial={reducedMotion ? false : { y: -desplazamientoParallax }}
        animate={{ y: desplazamientoParallax }}
        transition={
          reducedMotion
            ? { duration: 0.2 }
            : { duration: 0.6, ease: [0.16, 1, 0.3, 1] }
        }
        className="absolute inset-0"
      >
        {/* Luz radial cálida principal (respiración 7s) */}
        <motion.div
          className="absolute -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full"
          style={{
            top: cfg.topA,
            left: cfg.leftA,
            background:
              'radial-gradient(circle, rgba(212,163,115,0.22) 0%, rgba(200,125,85,0.09) 42%, rgba(20,21,23,0) 72%)',
          }}
          animate={
            reducedMotion
              ? { opacity: 0.55, scale: 1 }
              : {
                  opacity: [0.4, 0.7, 0.4],
                  scale: [0.95, 1.05, 0.95],
                }
          }
          transition={
            reducedMotion
              ? { duration: 0.2 }
              : {
                  duration: 7,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
        />

        {/* Luz radial secundaria carmesí/cobre (respiración 8s) */}
        <motion.div
          className="absolute -translate-x-1/2 -translate-y-1/2 w-[440px] h-[440px] rounded-full"
          style={{
            top: cfg.topB,
            left: cfg.leftB,
            background:
              'radial-gradient(circle, rgba(158,42,43,0.18) 0%, rgba(212,163,115,0.06) 45%, rgba(20,21,23,0) 74%)',
          }}
          animate={
            reducedMotion
              ? { opacity: 0.5, scale: 1 }
              : {
                  opacity: [0.4, 0.68, 0.4],
                  scale: [1.04, 0.95, 1.04],
                }
          }
          transition={
            reducedMotion
              ? { duration: 0.2 }
              : {
                  duration: 8,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: 1.2,
                }
          }
        />
      </motion.div>

      {/* Partículas flotantes ascendentes muy sutiles (deshabilitadas con reduced motion) */}
      {!reducedMotion &&
        PARTICULAS.map((p, idx) => (
          <motion.span
            key={idx}
            style={{
              left: p.left,
              bottom: p.bottom,
              width: `${p.size}px`,
              height: `${p.size}px`,
            }}
            className="absolute rounded-full bg-[#D4A373]"
            initial={{ opacity: 0, y: 0 }}
            animate={{
              opacity: [0, p.opacity, 0],
              y: [0, -140, -280],
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: 'linear',
            }}
          />
        ))}
    </div>
  );
};
