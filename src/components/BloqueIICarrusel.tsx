import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, useReducedMotion, type PanInfo } from 'motion/react';
import { CartaRitualOpcion } from '../utils/cartasVisuales';
import { obtenerPersonalidadCarta } from '../utils/narrativaRitual';

interface BloqueIICarruselProps {
  opciones: readonly string[];
  valorSeleccionado: string;
  onSeleccionar: (opcion: string) => void;
}

export const BloqueIICarrusel: React.FC<BloqueIICarruselProps> = ({
  opciones,
  valorSeleccionado,
  onSeleccionar,
}) => {
  const reducedMotion = useReducedMotion();
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState(560);
  const [indiceActivo, setIndiceActivo] = useState(() => {
    const idx = opciones.indexOf(valorSeleccionado);
    return idx >= 0 ? idx : 0;
  });
  const haySeleccion = Boolean(valorSeleccionado);

  useEffect(() => {
    const idx = opciones.indexOf(valorSeleccionado);
    if (idx >= 0) {
      setIndiceActivo(idx);
    }
  }, [opciones, valorSeleccionado]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const actualizar = () => {
      setViewportWidth(el.clientWidth || 560);
    };
    actualizar();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(actualizar);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const gap = 16;
  const cardWidth = Math.min(340, Math.max(240, viewportWidth - 48));
  const pasoWidth = cardWidth + gap;
  const centerOffset = Math.max(0, (viewportWidth - cardWidth) / 2);
  const targetX = centerOffset - indiceActivo * pasoWidth;
  const minX = centerOffset - (opciones.length - 1) * pasoWidth;
  const maxX = centerOffset;

  const moverA = (nuevoIndice: number) => {
    const clamped = Math.max(0, Math.min(opciones.length - 1, nuevoIndice));
    setIndiceActivo(clamped);
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    const desplazamientoProyectado =
      targetX + info.offset.x + info.velocity.x * 0.12;
    const indiceAprox = Math.round(
      (centerOffset - desplazamientoProyectado) / pasoWidth,
    );
    moverA(indiceAprox);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 text-xs text-[var(--color-texto-oscuro-suave)]">
        <span>
          Desliza horizontalmente o toca una carta para elegir ({indiceActivo + 1} /{' '}
          {opciones.length})
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={indiceActivo === 0}
            onClick={() => moverA(indiceActivo - 1)}
            aria-label="Carta anterior"
            className="w-8 h-8 rounded-[4px] border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-white text-[var(--color-texto-oscuro)] disabled:opacity-35 inline-flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={indiceActivo === opciones.length - 1}
            onClick={() => moverA(indiceActivo + 1)}
            aria-label="Siguiente carta"
            className="w-8 h-8 rounded-[4px] border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-white text-[var(--color-texto-oscuro)] disabled:opacity-35 inline-flex items-center justify-center transition-colors"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={viewportRef}
        className="relative overflow-hidden py-4 -mx-1 px-1 cursor-grab active:cursor-grabbing select-none"
      >
        <motion.div
          className="flex items-stretch"
          style={{ gap: `${gap}px` }}
          drag={reducedMotion ? false : 'x'}
          dragConstraints={{ left: minX, right: maxX }}
          dragElastic={0.18}
          dragTransition={{ bounceStiffness: 300, bounceDamping: 30 }}
          onDragEnd={handleDragEnd}
          animate={{ x: targetX }}
          transition={
            reducedMotion
              ? { duration: 0.2 }
              : { type: 'spring', stiffness: 300, damping: 30 }
          }
        >
          {opciones.map((op, idx) => {
            const seleccionado = valorSeleccionado === op;
            const enFoco = indiceActivo === idx;
            const personalidad = obtenerPersonalidadCarta(op);
            const atenuada = haySeleccion && !seleccionado;

            return (
              <motion.button
                key={op}
                type="button"
                style={{ width: `${cardWidth}px`, flexShrink: 0 }}
                onClick={() => {
                  setIndiceActivo(idx);
                  onSeleccionar(op);
                }}
                initial={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.95 }
                }
                animate={
                  reducedMotion
                    ? { opacity: atenuada ? 0.5 : 1 }
                    : {
                        opacity: atenuada ? 0.5 : enFoco || seleccionado ? 1 : 0.85,
                        scale: seleccionado ? [1, 1.08, 1.05] : enFoco ? 1 : 0.96,
                      }
                }
                whileHover={
                  reducedMotion
                    ? undefined
                    : {
                        y: -4,
                        transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] },
                      }
                }
                transition={
                  reducedMotion
                    ? { duration: 0.2 }
                    : {
                        duration: seleccionado ? 0.4 : 0.35,
                        delay: idx * 0.08,
                        ease: [0.16, 1, 0.3, 1],
                      }
                }
                className="text-left flex"
              >
                <CartaRitualOpcion
                  opcion={op}
                  descripcion={personalidad}
                  seleccionado={seleccionado}
                  indicadorSuperior={`Vínculo · Carta ${idx + 1} de ${opciones.length}`}
                />
              </motion.button>
            );
          })}
        </motion.div>
      </div>

      <div className="flex items-center justify-center gap-2 pt-1">
        {opciones.map((op, idx) => {
          const activa = indiceActivo === idx;
          const elegida = valorSeleccionado === op;
          return (
            <button
              key={op}
              type="button"
              onClick={() => {
                moverA(idx);
                onSeleccionar(op);
              }}
              aria-label={`Ver ${op}`}
              className={`h-2 rounded-full transition-all ${
                elegida
                  ? 'w-7 bg-[var(--color-acento-secundario)]'
                  : activa
                    ? 'w-5 bg-[var(--color-texto-oscuro)]'
                    : 'w-2 bg-[var(--color-texto-oscuro)]/25 hover:bg-[var(--color-texto-oscuro)]/50'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
};
