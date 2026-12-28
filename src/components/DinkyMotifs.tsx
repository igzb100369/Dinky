import React from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';

/**
 * Motivo gráfico de clip metálico sujetando la esquina superior de una hoja de papel.
 */
export const BinderClip: React.FC<{
  className?: string;
  align?: 'right' | 'left' | 'center';
}> = ({ className = '', align = 'right' }) => {
  const alignClass =
    align === 'left'
      ? 'left-4 sm:left-6'
      : align === 'center'
        ? 'left-1/2 -translate-x-1/2'
        : 'right-4 sm:right-6';

  return (
    <div
      aria-hidden="true"
      className={`no-print pointer-events-none absolute -top-2.5 ${alignClass} z-10 ${className}`}
    >
      <svg
        width="30"
        height="26"
        viewBox="0 0 30 26"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
      >
        <path
          d="M9 10V5.5C9 2.73858 11.2386 0.5 14 0.5H16C18.7614 0.5 21 2.73858 21 5.5V10"
          stroke="#B8BCC2"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <rect
          x="3"
          y="9"
          width="24"
          height="14"
          rx="2.5"
          fill="url(#binderMetalGrad)"
          stroke="#6E7378"
          strokeWidth="1.1"
        />
        <line
          x1="6"
          y1="12"
          x2="24"
          y2="12"
          stroke="#F5F5F3"
          strokeOpacity="0.28"
          strokeWidth="1"
        />
        <circle cx="9" cy="17.5" r="1.3" fill="#6E7378" />
        <circle cx="21" cy="17.5" r="1.3" fill="#6E7378" />
        <defs>
          <linearGradient
            id="binderMetalGrad"
            x1="15"
            y1="9"
            x2="15"
            y2="23"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#3B4046" />
            <stop offset="1" stopColor="#1B1D20" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};

export type BadgeTono = 'neutral' | 'ok' | 'alerta' | 'critico' | 'cobre';

export const MetalBadge: React.FC<{
  label: string;
  tono?: BadgeTono;
  className?: string;
}> = ({ label, tono = 'neutral', className = '' }) => {
  const dotColor =
    tono === 'ok'
      ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)]'
      : tono === 'alerta'
        ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.7)]'
        : tono === 'critico'
          ? 'bg-[var(--color-acento-secundario-claro)] shadow-[0_0_6px_rgba(224,82,84,0.75)]'
          : tono === 'cobre'
            ? 'bg-[var(--color-acento)] shadow-[0_0_6px_rgba(212,163,115,0.65)]'
            : 'bg-[var(--color-texto-claro-suave)]';

  return (
    <span
      className={`dinky-metal-badge px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${className}`}
    >
      <span
        aria-hidden="true"
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`}
      />
      <span>{label}</span>
    </span>
  );
};

export const EstadoMetalBadge: React.FC<{
  estado: string;
  className?: string;
}> = ({ estado, className = '' }) => {
  const limpio = (estado || 'Pendiente').trim();
  let tono: BadgeTono = 'neutral';
  if (limpio === 'Confirmada') tono = 'ok';
  else if (limpio === 'En proceso') tono = 'cobre';
  else if (limpio === 'Pendiente') tono = 'alerta';
  else if (limpio === 'Cancelada') tono = 'critico';
  else if (limpio === 'Finalizada') tono = 'neutral';

  return <MetalBadge label={limpio} tono={tono} className={className} />;
};

export const DinkyMotionButton: React.FC<HTMLMotionProps<'button'>> = ({
  children,
  disabled,
  className = '',
  type = 'button',
  ...rest
}) => {
  const reducedMotion = useReducedMotion();

  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileHover={
        reducedMotion || disabled
          ? undefined
          : { scale: 1.02, transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] } }
      }
      whileTap={
        reducedMotion || disabled
          ? undefined
          : { scale: 0.98, transition: { duration: 0.1 } }
      }
      className={className}
      {...rest}
    >
      {children}
    </motion.button>
  );
};
