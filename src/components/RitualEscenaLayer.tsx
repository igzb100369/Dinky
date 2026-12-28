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

interface PaletaAura {
  luzA: string;
  luzB: string;
  trazo: string;
}

const PALETA_POR_DEFECTO: PaletaAura = {
  luzA: 'radial-gradient(circle, rgba(212,163,115,0.22) 0%, rgba(200,125,85,0.09) 42%, rgba(20,21,23,0) 72%)',
  luzB: 'radial-gradient(circle, rgba(158,42,43,0.18) 0%, rgba(212,163,115,0.06) 45%, rgba(20,21,23,0) 74%)',
  trazo: '#D4A373',
};

function obtenerPaletaAuraArquetipo(arquetipo?: string): PaletaAura {
  const key = (arquetipo || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (key.includes('alquimista')) {
    return {
      luzA: 'radial-gradient(circle, rgba(212,163,115,0.26) 0%, rgba(132,165,157,0.13) 44%, rgba(20,21,23,0) 72%)',
      luzB: 'radial-gradient(circle, rgba(154,52,18,0.20) 0%, rgba(212,163,115,0.07) 46%, rgba(20,21,23,0) 74%)',
      trazo: '#E2B48A',
    };
  }
  if (key.includes('centinela')) {
    return {
      luzA: 'radial-gradient(circle, rgba(158,42,43,0.28) 0%, rgba(200,125,85,0.10) 42%, rgba(20,21,23,0) 72%)',
      luzB: 'radial-gradient(circle, rgba(110,115,120,0.20) 0%, rgba(158,42,43,0.08) 45%, rgba(20,21,23,0) 74%)',
      trazo: '#C87D55',
    };
  }
  if (key.includes('estructuralista')) {
    return {
      luzA: 'radial-gradient(circle, rgba(200,125,85,0.24) 0%, rgba(110,115,120,0.14) 44%, rgba(20,21,23,0) 72%)',
      luzB: 'radial-gradient(circle, rgba(212,163,115,0.18) 0%, rgba(45,49,54,0.14) 46%, rgba(20,21,23,0) 74%)',
      trazo: '#D4A373',
    };
  }
  if (key.includes('nomada')) {
    return {
      luzA: 'radial-gradient(circle, rgba(226,180,138,0.26) 0%, rgba(120,135,148,0.12) 44%, rgba(20,21,23,0) 72%)',
      luzB: 'radial-gradient(circle, rgba(158,42,43,0.16) 0%, rgba(212,163,115,0.08) 46%, rgba(20,21,23,0) 74%)',
      trazo: '#E6DEC8',
    };
  }
  if (key.includes('ancla')) {
    return {
      luzA: 'radial-gradient(circle, rgba(200,125,85,0.26) 0%, rgba(120,53,15,0.14) 44%, rgba(20,21,23,0) 72%)',
      luzB: 'radial-gradient(circle, rgba(90,104,114,0.20) 0%, rgba(212,163,115,0.07) 46%, rgba(20,21,23,0) 74%)',
      trazo: '#D4A373',
    };
  }
  if (key.includes('observador')) {
    return {
      luzA: 'radial-gradient(circle, rgba(230,222,200,0.22) 0%, rgba(212,163,115,0.12) 42%, rgba(20,21,23,0) 72%)',
      luzB: 'radial-gradient(circle, rgba(158,42,43,0.17) 0%, rgba(140,109,70,0.10) 46%, rgba(20,21,23,0) 74%)',
      trazo: '#E6DEC8',
    };
  }
  return PALETA_POR_DEFECTO;
}

const POSICIONES_ESCENA: Record<EscenaRitualId, PosicionLuz> = {
  portada: { topA: '14%', leftA: '20%', topB: '68%', leftB: '78%', parallaxOffset: 0 },
  carta0: { topA: '30%', leftA: '50%', topB: '72%', leftB: '34%', parallaxOffset: -12 },
  bloques: { topA: '18%', leftA: '74%', topB: '75%', leftB: '22%', parallaxOffset: 12 },
  verbalizacion: { topA: '26%', leftA: '26%', topB: '64%', leftB: '72%', parallaxOffset: -12 },
  datos: { topA: '22%', leftA: '62%', topB: '78%', leftB: '30%', parallaxOffset: 12 },
  presupuesto: { topA: '28%', leftA: '36%', topB: '70%', leftB: '68%', parallaxOffset: -12 },
  revelacion: { topA: '30%', leftA: '50%', topB: '76%', leftB: '50%', parallaxOffset: 12 },
  cita: { topA: '12%', leftA: '30%', topB: '72%', leftB: '80%', parallaxOffset: 0 },
  mi_cita: { topA: '18%', leftA: '72%', topB: '78%', leftB: '28%', parallaxOffset: 0 },
  consulta_servicios: { topA: '20%', leftA: '24%', topB: '74%', leftB: '74%', parallaxOffset: 0 },
};

const PARTICULAS = [
  { left: '8%', bottom: '6%', size: 2, duration: 9.5, delay: 0.4, opacity: 0.34 },
  { left: '16%', bottom: '18%', size: 2.5, duration: 11.2, delay: 1.8, opacity: 0.28 },
  { left: '26%', bottom: '9%', size: 2, duration: 8.8, delay: 2.9, opacity: 0.36 },
  { left: '38%', bottom: '6%', size: 3, duration: 10.4, delay: 0.8, opacity: 0.25 },
  { left: '49%', bottom: '15%', size: 2, duration: 9.2, delay: 2.2, opacity: 0.35 },
  { left: '61%', bottom: '11%', size: 3, duration: 12.1, delay: 3.3, opacity: 0.26 },
  { left: '72%', bottom: '20%', size: 2.5, duration: 8.6, delay: 1.4, opacity: 0.32 },
  { left: '84%', bottom: '8%', size: 2, duration: 10.8, delay: 3.9, opacity: 0.3 },
  { left: '92%', bottom: '14%', size: 3, duration: 11.5, delay: 0.2, opacity: 0.24 },
] as const;

export const RitualEscenaLayer: React.FC<{
  escena: EscenaRitualId;
  pasoKey?: string | number;
  arquetipoActivo?: string;
}> = ({ escena, pasoKey, arquetipoActivo }) => {
  const reducedMotion = useReducedMotion();
  const cfg = POSICIONES_ESCENA[escena];
  const paleta = obtenerPaletaAuraArquetipo(arquetipoActivo);
  const desplazamientoParallax = reducedMotion ? 0 : cfg.parallaxOffset;
  const mostrarAstrolabio =
    !reducedMotion &&
    (escena === 'carta0' ||
      escena === 'bloques' ||
      escena === 'revelacion' ||
      escena === 'portada');

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {/* Capa base oscura con textura sutil */}
      <div className="absolute inset-0 bg-[var(--color-fondo-oscuro)]" />
      <div
        className="absolute inset-0 opacity-65"
        style={{
          background:
            'radial-gradient(ellipse at 50% 0%, #232629 0%, #141517 70%)',
        }}
      />

      {/* Astrolabio grabado muy sutil en rotación lenta */}
      {mostrarAstrolabio && (
        <svg
          viewBox="0 0 600 600"
          fill="none"
          className="dinky-astrolabe-spin absolute left-1/2 top-1/2 w-[780px] h-[780px] max-w-[130vw] max-h-[130vw] opacity-[0.075]"
        >
          <circle cx="300" cy="300" r="284" stroke={paleta.trazo} strokeWidth="0.9" strokeDasharray="3 12" />
          <circle cx="300" cy="300" r="236" stroke={paleta.trazo} strokeWidth="0.7" />
          <circle cx="300" cy="300" r="186" stroke={paleta.trazo} strokeWidth="0.6" strokeDasharray="1 8" />
          <path d="M300 12V48M300 552V588M12 300H48M552 300H588" stroke={paleta.trazo} strokeWidth="1" />
          <path d="M96 96L122 122M478 478L504 504M504 96L478 122M122 478L96 504" stroke={paleta.trazo} strokeWidth="0.8" />
          <polygon points="300,72 528,300 300,528 72,300" stroke={paleta.trazo} strokeWidth="0.55" strokeOpacity="0.65" />
        </svg>
      )}

      {/* Parallax suave de fondo */}
      <motion.div
        key={String(pasoKey ?? escena)}
        initial={reducedMotion ? false : { y: -desplazamientoParallax }}
        animate={{ y: desplazamientoParallax }}
        transition={
          reducedMotion
            ? { duration: 0.2 }
            : { duration: 0.65, ease: [0.16, 1, 0.3, 1] }
        }
        className="absolute inset-0"
      >
        <motion.div
          className="absolute -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full"
          style={{
            top: cfg.topA,
            left: cfg.leftA,
            background: paleta.luzA,
          }}
          animate={
            reducedMotion
              ? { opacity: 0.55, scale: 1 }
              : {
                  opacity: [0.42, 0.78, 0.42],
                  scale: [0.95, 1.07, 0.95],
                }
          }
          transition={
            reducedMotion
              ? { duration: 0.2 }
              : { duration: 7, repeat: Infinity, ease: 'easeInOut' }
          }
        />

        <motion.div
          className="absolute -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] rounded-full"
          style={{
            top: cfg.topB,
            left: cfg.leftB,
            background: paleta.luzB,
          }}
          animate={
            reducedMotion
              ? { opacity: 0.5, scale: 1 }
              : {
                  opacity: [0.4, 0.72, 0.4],
                  scale: [1.05, 0.94, 1.05],
                }
          }
          transition={
            reducedMotion
              ? { duration: 0.2 }
              : { duration: 8.2, repeat: Infinity, ease: 'easeInOut', delay: 1.2 }
          }
        />
      </motion.div>

      {/* Motas doradas flotantes ascendentes */}
      {!reducedMotion &&
        PARTICULAS.map((p, idx) => (
          <motion.span
            key={idx}
            style={{
              left: p.left,
              bottom: p.bottom,
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: paleta.trazo,
            }}
            className="absolute rounded-full"
            initial={{ opacity: 0, y: 0 }}
            animate={{
              opacity: [0, p.opacity, 0],
              y: [0, -160, -320],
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
