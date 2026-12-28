import React, { useEffect, useRef, useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';
import { ArrowLeft, ArrowRight, CheckCircle2, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { TRANSFORMACION_V_OPCIONES } from '../types/dinky';
import { DinkyMotionButton } from './DinkyMotifs';

export interface ValoresBloqueV {
  Detalle_V: string;
  Origen_V: string;
  Transformación_V: string;
  Nombre_V: string;
}

interface OpcionRitual {
  valor: string;
  descripcion?: string;
}

const OPCIONES_DETALLE_V: readonly OpcionRitual[] = [
  {
    valor: 'Centro',
    descripcion: 'El corazón de la figura. Donde todo converge.',
  },
  {
    valor: 'Borde',
    descripcion: 'El límite. Lo que separa del mundo.',
  },
  {
    valor: 'Luz/Brillo',
    descripcion: 'Lo que ilumina. El punto que atrae la mirada.',
  },
  {
    valor: 'Sombra',
    descripcion: 'Lo que se oculta. La profundidad que no se ve.',
  },
];

const OPCIONES_ORIGEN_V: readonly OpcionRitual[] = [
  {
    valor: 'Destello',
    descripcion: 'Una aparición súbita. Lo que llega sin buscarlo.',
  },
  {
    valor: 'Imagen conocida',
    descripcion: 'Un recuerdo. Algo que ya estaba ahí.',
  },
  {
    valor: 'Sensación corporal',
    descripcion: 'Una sensación física. Lo que el cuerpo recuerda.',
  },
];

const OPCIONES_TRANSFORMACION_V: readonly OpcionRitual[] =
  TRANSFORMACION_V_OPCIONES.map((valor) => ({ valor }));

interface RitualBloqueVModalProps {
  abierto: boolean;
  nombreCliente: string;
  sesionId: string;
  valoresIniciales: ValoresBloqueV;
  guardando: boolean;
  onCerrar: () => void;
  onGuardar: (valores: ValoresBloqueV) => Promise<void>;
}

export const RitualBloqueVModal: React.FC<RitualBloqueVModalProps> = ({
  abierto,
  nombreCliente,
  sesionId,
  valoresIniciales,
  guardando,
  onCerrar,
  onGuardar,
}) => {
  const [paso, setPaso] = useState<1 | 2 | 3 | 4>(1);
  const [direccion, setDireccion] = useState<'next' | 'prev'>('next');
  const [detalleV, setDetalleV] = useState(valoresIniciales.Detalle_V);
  const [origenV, setOrigenV] = useState(valoresIniciales.Origen_V);
  const [transformacionV, setTransformacionV] = useState(
    valoresIniciales.Transformación_V,
  );
  const [nombreV, setNombreV] = useState(valoresIniciales.Nombre_V);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();

  const avanceTimerRef = useRef<number | null>(null);
  const inputNombreRef = useRef<HTMLInputElement | null>(null);
  const valoresInicialesRef = useRef(valoresIniciales);
  valoresInicialesRef.current = valoresIniciales;

  const cancelarTimer = () => {
    if (avanceTimerRef.current !== null) {
      window.clearTimeout(avanceTimerRef.current);
      avanceTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (abierto) {
      cancelarTimer();
      const iniciales = valoresInicialesRef.current;
      setPaso(1);
      setDireccion('next');
      setDetalleV(iniciales.Detalle_V);
      setOrigenV(iniciales.Origen_V);
      setTransformacionV(iniciales.Transformación_V);
      setNombreV(iniciales.Nombre_V);
      setErrorLocal(null);
    }
    return () => {
      cancelarTimer();
    };
  }, [abierto, sesionId]);

  useEffect(() => {
    if (!abierto || paso !== 4) return;
    const timer = window.setTimeout(() => {
      inputNombreRef.current?.focus();
    }, 80);
    return () => window.clearTimeout(timer);
  }, [abierto, paso]);

  useEffect(() => {
    if (!abierto) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !guardando) {
        onCerrar();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [abierto, guardando, onCerrar]);

  if (!abierto) return null;

  const avanzarA = (siguientePaso: 1 | 2 | 3 | 4) => {
    setDireccion(siguientePaso > paso ? 'next' : 'prev');
    setErrorLocal(null);
    setPaso(siguientePaso);
  };

  const seleccionarYAvanzar = (
    campo: 'detalle' | 'origen' | 'transformacion',
    valor: string,
    siguientePaso: 2 | 3 | 4,
  ) => {
    if (guardando) return;
    cancelarTimer();
    setErrorLocal(null);

    if (campo === 'detalle') setDetalleV(valor);
    if (campo === 'origen') setOrigenV(valor);
    if (campo === 'transformacion') setTransformacionV(valor);

    avanceTimerRef.current = window.setTimeout(() => {
      avanceTimerRef.current = null;
      setDireccion('next');
      setPaso(siguientePaso);
    }, 380);
  };

  const handleAtras = () => {
    if (guardando) return;
    cancelarTimer();
    setErrorLocal(null);
    if (paso === 1) {
      onCerrar();
      return;
    }
    setDireccion('prev');
    setPaso((p) => (p - 1) as 1 | 2 | 3 | 4);
  };

  const handleFinalizar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardando) return;
    cancelarTimer();
    setErrorLocal(null);

    if (!detalleV.trim()) {
      setErrorLocal('Selecciona una opción para el detalle de la figura.');
      avanzarA(1);
      return;
    }
    if (!origenV.trim()) {
      setErrorLocal('Selecciona de dónde viene la imagen.');
      avanzarA(2);
      return;
    }
    if (!transformacionV.trim()) {
      setErrorLocal('Selecciona cómo se transforma la figura.');
      avanzarA(3);
      return;
    }
    if (!nombreV.trim()) {
      setErrorLocal('Escribe el nombre de la figura para completar el ritual.');
      inputNombreRef.current?.focus();
      return;
    }

    try {
      await onGuardar({
        Detalle_V: detalleV.trim(),
        Origen_V: origenV.trim(),
        Transformación_V: transformacionV.trim(),
        Nombre_V: nombreV.trim(),
      });
    } catch (err) {
      setErrorLocal(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar el ritual en el servidor.',
      );
    }
  };

  const valorPasoActual =
    paso === 1
      ? detalleV
      : paso === 2
        ? origenV
        : paso === 3
          ? transformacionV
          : nombreV;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ritual-bloque-v-titulo"
      className="no-print fixed inset-0 z-50 bg-[var(--color-fondo-oscuro)]/88 backdrop-blur-sm overflow-y-auto px-4 py-6 sm:py-12 flex items-start sm:items-center justify-center"
    >
      <div className="w-full max-w-2xl bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] border border-[var(--color-borde)]/60 rounded-[4px] shadow-[0_14px_28px_rgba(0,0,0,0.55)] p-6 sm:p-9 space-y-7">
        {/* Cabecera y barra de progreso */}
        <header className="space-y-4 border-b border-[var(--color-borde)]/40 pb-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="carta0-scene w-14 sm:w-16 aspect-[385/600] shrink-0">
                <motion.div
                  key={`bv-card-${paso}`}
                  initial={reducedMotion ? { rotateY: 180 } : { rotateY: 0 }}
                  animate={{ rotateY: 180 }}
                  transition={{
                    duration: reducedMotion ? 0.01 : 1.4,
                    delay: reducedMotion ? 0 : 0.3,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className="relative w-full h-full"
                >
                  <div className="carta0-face absolute inset-0 rounded-[4px] overflow-hidden border border-[var(--color-cobre)]/60">
                    <img
                      src="/cartas/reverso.jpg"
                      alt={`Reverso oficial ${BRAND_CONFIG.nombreCorto}`}
                      className="w-full h-full object-fill block"
                    />
                  </div>
                  <div className="carta0-face carta0-face-front absolute inset-0 rounded-[4px] overflow-hidden border border-[var(--color-cobre)]/75">
                    <img
                      src={
                        paso === 1
                          ? '/cartas/V.A-el-detalle.jpg'
                          : paso === 2
                            ? '/cartas/V.B-el-origen.jpg'
                            : paso === 3
                              ? '/cartas/V.C-la-transformacion.jpg'
                              : '/cartas/V.D-el-nombre.jpg'
                      }
                      alt={
                        paso === 1
                          ? 'Carta XVII El Detalle: el rasgo específico que sostiene la pieza'
                          : paso === 2
                            ? 'Carta XVIII El Origen: de dónde nace el significado del tatuaje'
                            : paso === 3
                              ? 'Carta XIX La Transformación: cómo cambia el símbolo en la piel'
                              : 'Carta XX El Nombre: palabra o título que define la obra'
                      }
                      className="w-full h-full object-cover block"
                    />
                  </div>
                </motion.div>
              </div>
              <div className="space-y-1 min-w-0">
                <div className="text-xs text-[var(--color-acento)] flex flex-wrap items-center gap-2 tabular-nums">
                  <span className="font-semibold text-[var(--color-acento-claro)]">
                    Pregunta {paso} de 4
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--color-texto-claro-suave)]">{nombreCliente}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[var(--color-texto-claro-suave)]">{sesionId}</span>
                </div>
                <p className="text-xs font-heading uppercase tracking-wider text-[var(--color-texto-claro-suave)]">
                  Ritual de cierre · Bloque V ·{' '}
                  {paso === 1
                    ? 'XVII El Detalle'
                    : paso === 2
                      ? 'XVIII El Origen'
                      : paso === 3
                        ? 'XIX La Transformación'
                        : 'XX El Nombre'}
                </p>
              </div>
            </div>

            <DinkyMotionButton
              type="button"
              disabled={guardando}
              onClick={onCerrar}
              aria-label="Cerrar ritual"
              className="p-1.5 text-[var(--color-texto-claro-suave)] hover:text-[var(--color-texto-claro)] border border-[var(--color-borde)]/50 hover:border-[var(--color-texto-claro)]/50 rounded-[4px] transition-colors disabled:opacity-50 shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </DinkyMotionButton>
          </div>

          <div
            className="w-full h-1.5 bg-[var(--color-fondo-oscuro)] rounded-full overflow-hidden border border-[var(--color-borde)]/30"
            aria-hidden="true"
          >
            <div
              className="h-full bg-[var(--color-cobre)] transition-all duration-300"
              style={{ width: `${(paso / 4) * 100}%` }}
            />
          </div>
        </header>

        {/* Contenido por pantalla con transición suave */}
        <AnimatePresence mode="wait">
          <motion.div
            key={paso}
            initial={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: direccion === 'next' ? 20 : -16 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: direccion === 'next' ? -14 : 14 }
            }
            transition={{
              duration: reducedMotion ? 0.25 : 0.75,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="space-y-6"
          >
            {paso === 1 && (
              <div className="space-y-5">
                <h2
                  id="ritual-bloque-v-titulo"
                  className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[var(--color-texto-claro)] leading-snug"
                >
                  ¿Dónde está el detalle de la figura?
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {OPCIONES_DETALLE_V.map((op) => {
                    const seleccionado = detalleV === op.valor;
                    return (
                      <motion.button
                        key={op.valor}
                        type="button"
                        aria-pressed={seleccionado}
                        disabled={guardando}
                        whileHover={reducedMotion ? undefined : { y: -3 }}
                        whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                        onClick={() => seleccionarYAvanzar('detalle', op.valor, 2)}
                        className={`p-5 text-left border rounded-[4px] transition-colors flex flex-col justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-acento-claro)] ${
                          seleccionado
                            ? 'border-[var(--color-cobre)] bg-[var(--color-cobre)]/20 text-[var(--color-texto-claro)] shadow-[0_0_18px_rgba(200,125,85,0.22)]'
                            : 'border-[var(--color-borde)]/50 bg-[var(--color-fondo-oscuro)] text-[var(--color-texto-claro)] hover:border-[var(--color-cobre)]/75 hover:bg-[var(--color-fondo-elevado)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-display text-base font-semibold uppercase tracking-wide text-[var(--color-texto-claro)]">
                            {op.valor}
                          </span>
                          {seleccionado && (
                            <CheckCircle2
                              className="w-4 h-4 text-[var(--color-acento-claro)] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        {op.descripcion && (
                          <p className="text-xs sm:text-sm text-[var(--color-texto-claro-suave)] leading-relaxed">
                            {op.descripcion}
                          </p>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}

            {paso === 2 && (
              <div className="space-y-5">
                <h2
                  id="ritual-bloque-v-titulo"
                  className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[var(--color-texto-claro)] leading-snug"
                >
                  ¿De dónde viene la imagen?
                </h2>
                <div className="grid grid-cols-1 gap-3.5">
                  {OPCIONES_ORIGEN_V.map((op) => {
                    const seleccionado = origenV === op.valor;
                    return (
                      <motion.button
                        key={op.valor}
                        type="button"
                        aria-pressed={seleccionado}
                        disabled={guardando}
                        whileHover={reducedMotion ? undefined : { y: -3 }}
                        whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                        onClick={() => seleccionarYAvanzar('origen', op.valor, 3)}
                        className={`p-5 text-left border rounded-[4px] transition-colors flex items-start justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-acento-claro)] ${
                          seleccionado
                            ? 'border-[var(--color-cobre)] bg-[var(--color-cobre)]/20 text-[var(--color-texto-claro)] shadow-[0_0_18px_rgba(200,125,85,0.22)]'
                            : 'border-[var(--color-borde)]/50 bg-[var(--color-fondo-oscuro)] text-[var(--color-texto-claro)] hover:border-[var(--color-cobre)]/75 hover:bg-[var(--color-fondo-elevado)]'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="font-display text-base font-semibold uppercase tracking-wide text-[var(--color-texto-claro)]">
                            {op.valor}
                          </div>
                          {op.descripcion && (
                            <p className="text-xs sm:text-sm text-[var(--color-texto-claro-suave)] leading-relaxed">
                              {op.descripcion}
                            </p>
                          )}
                        </div>
                        {seleccionado && (
                          <CheckCircle2
                            className="w-4 h-4 text-[var(--color-acento-claro)] shrink-0 mt-1"
                            aria-hidden="true"
                          />
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}

            {paso === 3 && (
              <div className="space-y-5">
                <h2
                  id="ritual-bloque-v-titulo"
                  className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[var(--color-texto-claro)] leading-snug"
                >
                  ¿Cómo se transforma la figura?
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {OPCIONES_TRANSFORMACION_V.map((op) => {
                    const seleccionado = transformacionV === op.valor;
                    return (
                      <motion.button
                        key={op.valor}
                        type="button"
                        aria-pressed={seleccionado}
                        disabled={guardando}
                        whileHover={reducedMotion ? undefined : { y: -3 }}
                        whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                        onClick={() =>
                          seleccionarYAvanzar('transformacion', op.valor, 4)
                        }
                        className={`p-4 sm:p-5 text-left border rounded-[4px] transition-colors flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-acento-claro)] ${
                          seleccionado
                            ? 'border-[var(--color-cobre)] bg-[var(--color-cobre)]/20 text-[var(--color-texto-claro)] shadow-[0_0_18px_rgba(200,125,85,0.22)]'
                            : 'border-[var(--color-borde)]/50 bg-[var(--color-fondo-oscuro)] text-[var(--color-texto-claro)] hover:border-[var(--color-cobre)]/75 hover:bg-[var(--color-fondo-elevado)]'
                        }`}
                      >
                        <span className="font-display text-sm sm:text-base font-semibold uppercase tracking-wide text-[var(--color-texto-claro)]">
                          {op.valor}
                        </span>
                        {seleccionado && (
                          <CheckCircle2
                            className="w-4 h-4 text-[var(--color-acento-claro)] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}

            {paso === 4 && (
              <form onSubmit={handleFinalizar} className="space-y-6">
                <div className="space-y-2">
                  <h2
                    id="ritual-bloque-v-titulo"
                    className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[var(--color-texto-claro)] leading-snug"
                  >
                    ¿Cómo se llama la figura?
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--color-texto-claro-suave)]">
                    Escribe el nombre o palabra con la que el cliente nombra su figura.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="ritual-nombre-v"
                    className="block text-xs font-medium text-[var(--color-acento)] mb-2"
                  >
                    Nombre de la figura
                  </label>
                  <input
                    id="ritual-nombre-v"
                    ref={inputNombreRef}
                    type="text"
                    value={nombreV}
                    disabled={guardando}
                    onChange={(e) => {
                      setNombreV(e.target.value);
                      if (errorLocal) setErrorLocal(null);
                    }}
                    placeholder="Ej. El Guardián, Viento, Un silbido"
                    className="dinky-input-dark w-full px-4 py-3.5 text-base"
                  />
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[var(--color-borde)]/40 text-xs">
                  <div>
                    <dt className="text-[var(--color-texto-claro-suave)]">Detalle</dt>
                    <dd className="font-medium text-[var(--color-texto-claro)] mt-0.5">
                      {detalleV}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-texto-claro-suave)]">Origen</dt>
                    <dd className="font-medium text-[var(--color-texto-claro)] mt-0.5">
                      {origenV}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-texto-claro-suave)]">Transformación</dt>
                    <dd className="font-medium text-[var(--color-texto-claro)] mt-0.5">
                      {transformacionV}
                    </dd>
                  </div>
                </dl>

                {errorLocal && (
                  <div className="p-3.5 bg-[var(--color-error)]/25 border border-[var(--color-error-claro)]/40 rounded-[4px] text-xs text-[var(--color-error-borde)]">
                    {errorLocal}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-5 border-t border-[var(--color-borde)]/40">
                  <DinkyMotionButton
                    type="button"
                    disabled={guardando}
                    onClick={handleAtras}
                    className="px-4 py-2.5 border border-[var(--color-borde)]/60 text-xs sm:text-sm font-medium text-[var(--color-texto-claro)] hover:bg-[var(--color-fondo-oscuro)] rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    Atrás
                  </DinkyMotionButton>

                  <DinkyMotionButton
                    type="submit"
                    disabled={guardando}
                    className="px-5 py-2.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs sm:text-sm font-semibold rounded-[4px] transition-colors inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-60"
                  >
                    {guardando ? 'Guardando ritual...' : 'Guardar y completar ritual'}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </DinkyMotionButton>
                </div>
              </form>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Barra inferior de navegación para las pantallas 1–3 */}
        {paso < 4 && (
          <div className="space-y-4">
            {errorLocal && (
              <div className="p-3.5 bg-[var(--color-error)]/25 border border-[var(--color-error-claro)]/40 rounded-[4px] text-xs text-[var(--color-error-borde)]">
                {errorLocal}
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-5 border-t border-[var(--color-borde)]/40">
              <DinkyMotionButton
                type="button"
                disabled={guardando}
                onClick={handleAtras}
                className="px-4 py-2.5 border border-[var(--color-borde)]/60 text-xs sm:text-sm font-medium text-[var(--color-texto-claro)] hover:bg-[var(--color-fondo-oscuro)] rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Atrás
              </DinkyMotionButton>

              {valorPasoActual && (
                <DinkyMotionButton
                  type="button"
                  disabled={guardando}
                  onClick={() => avanzarA((paso + 1) as 2 | 3 | 4)}
                  className="px-4 py-2.5 border border-[var(--color-cobre)]/70 bg-[var(--color-cobre)]/20 hover:bg-[var(--color-cobre)]/30 text-xs sm:text-sm font-medium text-[var(--color-texto-claro)] rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  Siguiente
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </DinkyMotionButton>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
