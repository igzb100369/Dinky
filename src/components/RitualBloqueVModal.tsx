import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, X } from 'lucide-react';
import { TRANSFORMACION_V_OPCIONES } from '../types/dinky';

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
    }, 180);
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

  const animacionClase =
    direccion === 'next' ? 'ritual-step-next' : 'ritual-step-prev';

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
      className="no-print fixed inset-0 z-50 bg-[#141413]/85 backdrop-blur-sm overflow-y-auto px-4 py-6 sm:py-12 flex items-start sm:items-center justify-center"
    >
      <div className="w-full max-w-2xl bg-[#141413] text-[#FAF9F6] border border-[#C87D55]/35 rounded-xl p-6 sm:p-9 space-y-7">
        {/* Cabecera y barra de progreso */}
        <header className="space-y-4 border-b border-white/12 pb-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs text-[#D4A373] flex flex-wrap items-center gap-2 tabular-nums">
                <span className="font-semibold text-[#E2B48A]">
                  Pregunta {paso} de 4
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#C9C6BE]">{nombreCliente}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#C9C6BE]">{sesionId}</span>
              </div>
              <p className="text-xs text-[#C9C6BE]">
                Ritual de cierre · Bloque V
              </p>
            </div>

            <button
              type="button"
              disabled={guardando}
              onClick={onCerrar}
              aria-label="Cerrar ritual"
              className="p-1.5 text-[#C9C6BE] hover:text-[#FAF9F6] border border-white/15 hover:border-white/35 rounded-lg transition-colors disabled:opacity-50 shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div
            className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden"
            aria-hidden="true"
          >
            <div
              className="h-full bg-[#C87D55] transition-all duration-200"
              style={{ width: `${(paso / 4) * 100}%` }}
            />
          </div>
        </header>

        {/* Contenido por pantalla con transición suave */}
        <div key={paso} className={`${animacionClase} space-y-6`}>
          {paso === 1 && (
            <div className="space-y-5">
              <h2
                id="ritual-bloque-v-titulo"
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF9F6] leading-snug"
              >
                ¿Dónde está el detalle de la figura?
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {OPCIONES_DETALLE_V.map((op) => {
                  const seleccionado = detalleV === op.valor;
                  return (
                    <button
                      key={op.valor}
                      type="button"
                      aria-pressed={seleccionado}
                      disabled={guardando}
                      onClick={() => seleccionarYAvanzar('detalle', op.valor, 2)}
                      className={`p-5 text-left border rounded-xl transition-colors flex flex-col justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B48A] ${
                        seleccionado
                          ? 'border-[#C87D55] bg-[#C87D55]/18 text-[#FAF9F6]'
                          : 'border-white/15 bg-[#1C1B19] text-[#FAF9F6] hover:border-[#C87D55]/70 hover:bg-[#23211E]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-display text-base font-semibold text-[#FAF9F6]">
                          {op.valor}
                        </span>
                        {seleccionado && (
                          <CheckCircle2
                            className="w-4 h-4 text-[#E2B48A] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      {op.descripcion && (
                        <p className="text-xs sm:text-sm text-[#C9C6BE] leading-relaxed">
                          {op.descripcion}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {paso === 2 && (
            <div className="space-y-5">
              <h2
                id="ritual-bloque-v-titulo"
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF9F6] leading-snug"
              >
                ¿De dónde viene la imagen?
              </h2>
              <div className="grid grid-cols-1 gap-3.5">
                {OPCIONES_ORIGEN_V.map((op) => {
                  const seleccionado = origenV === op.valor;
                  return (
                    <button
                      key={op.valor}
                      type="button"
                      aria-pressed={seleccionado}
                      disabled={guardando}
                      onClick={() => seleccionarYAvanzar('origen', op.valor, 3)}
                      className={`p-5 text-left border rounded-xl transition-colors flex items-start justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B48A] ${
                        seleccionado
                          ? 'border-[#C87D55] bg-[#C87D55]/18 text-[#FAF9F6]'
                          : 'border-white/15 bg-[#1C1B19] text-[#FAF9F6] hover:border-[#C87D55]/70 hover:bg-[#23211E]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="font-display text-base font-semibold text-[#FAF9F6]">
                          {op.valor}
                        </div>
                        {op.descripcion && (
                          <p className="text-xs sm:text-sm text-[#C9C6BE] leading-relaxed">
                            {op.descripcion}
                          </p>
                        )}
                      </div>
                      {seleccionado && (
                        <CheckCircle2
                          className="w-4 h-4 text-[#E2B48A] shrink-0 mt-1"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {paso === 3 && (
            <div className="space-y-5">
              <h2
                id="ritual-bloque-v-titulo"
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF9F6] leading-snug"
              >
                ¿Cómo se transforma la figura?
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {OPCIONES_TRANSFORMACION_V.map((op) => {
                  const seleccionado = transformacionV === op.valor;
                  return (
                    <button
                      key={op.valor}
                      type="button"
                      aria-pressed={seleccionado}
                      disabled={guardando}
                      onClick={() =>
                        seleccionarYAvanzar('transformacion', op.valor, 4)
                      }
                      className={`p-4 sm:p-5 text-left border rounded-xl transition-colors flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B48A] ${
                        seleccionado
                          ? 'border-[#C87D55] bg-[#C87D55]/18 text-[#FAF9F6]'
                          : 'border-white/15 bg-[#1C1B19] text-[#FAF9F6] hover:border-[#C87D55]/70 hover:bg-[#23211E]'
                      }`}
                    >
                      <span className="font-display text-sm sm:text-base font-semibold text-[#FAF9F6]">
                        {op.valor}
                      </span>
                      {seleccionado && (
                        <CheckCircle2
                          className="w-4 h-4 text-[#E2B48A] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </button>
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
                  className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF9F6] leading-snug"
                >
                  ¿Cómo se llama la figura?
                </h2>
                <p className="text-xs sm:text-sm text-[#C9C6BE]">
                  Escribe el nombre o palabra con la que el cliente nombra su figura.
                </p>
              </div>

              <div>
                <label
                  htmlFor="ritual-nombre-v"
                  className="block text-xs font-medium text-[#D4A373] mb-2"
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
                  className="w-full px-4 py-3.5 bg-[#1C1B19] border border-white/20 rounded-xl text-base text-[#FAF9F6] placeholder:text-[#8E8B82] focus:outline-none focus:border-[#C87D55]"
                />
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-white/12 text-xs">
                <div>
                  <dt className="text-[#C9C6BE]">Detalle</dt>
                  <dd className="font-medium text-[#FAF9F6] mt-0.5">
                    {detalleV}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#C9C6BE]">Origen</dt>
                  <dd className="font-medium text-[#FAF9F6] mt-0.5">
                    {origenV}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#C9C6BE]">Transformación</dt>
                  <dd className="font-medium text-[#FAF9F6] mt-0.5">
                    {transformacionV}
                  </dd>
                </div>
              </dl>

              {errorLocal && (
                <div className="p-3.5 bg-[#991B1B]/25 border border-[#F87171]/40 rounded-lg text-xs text-[#FECACA]">
                  {errorLocal}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-5 border-t border-white/12">
                <button
                  type="button"
                  disabled={guardando}
                  onClick={handleAtras}
                  className="px-4 py-2.5 border border-white/20 text-xs sm:text-sm font-medium text-[#FAF9F6] hover:bg-white/10 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  Atrás
                </button>

                <button
                  type="submit"
                  disabled={guardando}
                  className="px-5 py-2.5 bg-[#9E2A2B] hover:bg-[#822223] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-60"
                >
                  {guardando ? 'Guardando ritual...' : 'Guardar y completar ritual'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Barra inferior de navegación para las pantallas 1–3 */}
        {paso < 4 && (
          <div className="space-y-4">
            {errorLocal && (
              <div className="p-3.5 bg-[#991B1B]/25 border border-[#F87171]/40 rounded-lg text-xs text-[#FECACA]">
                {errorLocal}
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-5 border-t border-white/12">
              <button
                type="button"
                disabled={guardando}
                onClick={handleAtras}
                className="px-4 py-2.5 border border-white/20 text-xs sm:text-sm font-medium text-[#FAF9F6] hover:bg-white/10 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Atrás
              </button>

              {valorPasoActual && (
                <button
                  type="button"
                  disabled={guardando}
                  onClick={() => avanzarA((paso + 1) as 2 | 3 | 4)}
                  className="px-4 py-2.5 border border-[#C87D55]/60 bg-[#C87D55]/15 hover:bg-[#C87D55]/25 text-xs sm:text-sm font-medium text-[#FAF9F6] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  Siguiente
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
