import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Shuffle } from 'lucide-react';
import {
  BLOQUE_I_OPCIONES,
  BLOQUE_II_OPCIONES,
  BLOQUE_III_OPCIONES,
  BLOQUE_IV_OPCIONES,
  type OrigenRespuestaRitual,
} from '../types/dinky';
import {
  CartaRitualOpcion,
  CartaRitualVisual,
  REVERSO_CARTA_URL,
} from '../utils/cartasVisuales';
import {
  BLOQUE_INTRODUCCIONES,
  obtenerPersonalidadCarta,
} from '../utils/narrativaRitual';
import { DinkyMotionButton } from './DinkyMotifs';

export type CampoBloqueRitual =
  | 'Bloque_I'
  | 'Bloque_II'
  | 'Bloque_III'
  | 'Bloque_IV';

interface DefinicionBloque {
  numero: 1 | 2 | 3 | 4;
  romano: 'I' | 'II' | 'III' | 'IV';
  etiqueta: string;
  campo: CampoBloqueRitual;
  opciones: readonly string[];
}

const DEFINICIONES_BLOQUES: readonly DefinicionBloque[] = [
  {
    numero: 1,
    romano: 'I',
    etiqueta: 'Bloque I',
    campo: 'Bloque_I',
    opciones: BLOQUE_I_OPCIONES,
  },
  {
    numero: 2,
    romano: 'II',
    etiqueta: 'Bloque II',
    campo: 'Bloque_II',
    opciones: BLOQUE_II_OPCIONES,
  },
  {
    numero: 3,
    romano: 'III',
    etiqueta: 'Bloque III',
    campo: 'Bloque_III',
    opciones: BLOQUE_III_OPCIONES,
  },
  {
    numero: 4,
    romano: 'IV',
    etiqueta: 'Bloque IV',
    campo: 'Bloque_IV',
    opciones: BLOQUE_IV_OPCIONES,
  },
];

function barajarConSeed<T>(items: readonly T[], seed: number): T[] {
  const copia = [...items];
  if (seed === 0) return copia;
  let s = seed + 1;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function obtenerIndicadorSuperior(numero: number, opcion: string): string {
  if (numero === 1) {
    return `Trazo · Contraste ${opcion.startsWith('I.A') || opcion.startsWith('I.B') ? 'I' : 'II'}`;
  }
  if (numero === 2) return 'Vínculo · Relación';
  if (numero === 3) return 'Construcción · Escala';
  return 'Motor · Prioridad interior';
}

function obtenerPieContenido(numero: number, opcion: string): string | undefined {
  if (numero !== 3) return undefined;
  if (opcion.startsWith('III.A')) return 'Escala sugerida: 15-20 cm';
  if (opcion.startsWith('III.B')) return 'Escala sugerida: 5-10 cm';
  if (opcion.startsWith('III.C')) return 'Escala sugerida: 10-15 cm';
  return 'Escala sugerida: Variable';
}

function obtenerPrimerBloquePendiente(bloques: Record<CampoBloqueRitual, string>): 1 | 2 | 3 | 4 | null {
  for (const def of DEFINICIONES_BLOQUES) {
    if (!bloques[def.campo]) return def.numero;
  }
  return null;
}

export interface RitualCartasSelectorProps {
  sesionKey: string;
  bloques: {
    Bloque_I: string;
    Bloque_II: string;
    Bloque_III: string;
    Bloque_IV: string;
  };
  origenes?: {
    Bloque_I?: OrigenRespuestaRitual | '';
    Bloque_II?: OrigenRespuestaRitual | '';
    Bloque_III?: OrigenRespuestaRitual | '';
    Bloque_IV?: OrigenRespuestaRitual | '';
  };
  formatearOrigenEtiqueta: (origen?: OrigenRespuestaRitual | '') => string;
  claseTextoOrigen: (origen?: OrigenRespuestaRitual | '') => string;
  onChangeBloque: (campo: CampoBloqueRitual, valor: string) => void;
}

export const RitualCartasSelector: React.FC<RitualCartasSelectorProps> = ({
  sesionKey,
  bloques,
  origenes,
  formatearOrigenEtiqueta,
  claseTextoOrigen,
  onChangeBloque,
}) => {
  const reducedMotion = useReducedMotion();
  const primerPendienteInicial = obtenerPrimerBloquePendiente(bloques);

  const [modoSeleccion, setModoSeleccion] = useState<boolean>(
    primerPendienteInicial !== null,
  );
  const [pasoBloque, setPasoBloque] = useState<1 | 2 | 3 | 4>(
    primerPendienteInicial ?? 1,
  );
  const [bloqueRevelado, setBloqueRevelado] = useState<boolean>(false);
  const [avisoPaso, setAvisoPaso] = useState<string | null>(null);
  const [seedsBarajado, setSeedsBarajado] = useState<Record<number, number>>({
    1: 0,
    2: 0,
    3: 0,
    4: 0,
  });
  const revealTimerRef = useRef<number | null>(null);

  const programarVolteo = () => {
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    if (reducedMotion) {
      setBloqueRevelado(true);
      return;
    }
    setBloqueRevelado(false);
    revealTimerRef.current = window.setTimeout(() => {
      setBloqueRevelado(true);
      revealTimerRef.current = null;
    }, 120);
  };

  useEffect(() => {
    return () => {
      if (revealTimerRef.current !== null) {
        window.clearTimeout(revealTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const pendiente = obtenerPrimerBloquePendiente(bloques);
    setModoSeleccion(pendiente !== null);
    setPasoBloque(pendiente ?? 1);
    setAvisoPaso(null);
    setSeedsBarajado({ 1: 0, 2: 0, 3: 0, 4: 0 });
    if (pendiente !== null) {
      programarVolteo();
    } else {
      setBloqueRevelado(true);
    }
    // Solo reiniciamos el flujo interactivo al cambiar de sesión
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesionKey]);

  const totalElegidas = useMemo(
    () => DEFINICIONES_BLOQUES.filter((def) => Boolean(bloques[def.campo])).length,
    [bloques],
  );
  const faltanCartas = totalElegidas < 4;

  const definicionActual = DEFINICIONES_BLOQUES[pasoBloque - 1];
  const valorActual = bloques[definicionActual.campo];
  const origenActual = origenes?.[definicionActual.campo];
  const haySeleccionActual = Boolean(valorActual);
  const seedActual = seedsBarajado[pasoBloque] ?? 0;

  const opcionesVisibles = useMemo(
    () => barajarConSeed(definicionActual.opciones, seedActual),
    [definicionActual.opciones, seedActual],
  );

  const irABloque = (numero: 1 | 2 | 3 | 4) => {
    setPasoBloque(numero);
    setModoSeleccion(true);
    setAvisoPaso(null);
    programarVolteo();
  };

  const manejarBarajar = () => {
    setSeedsBarajado((prev) => ({
      ...prev,
      [pasoBloque]: (prev[pasoBloque] ?? 0) + 1,
    }));
    setAvisoPaso(null);
    programarVolteo();
  };

  const manejarSeleccionCarta = (opcion: string) => {
    setAvisoPaso(null);
    onChangeBloque(definicionActual.campo, opcion);
  };

  const manejarSiguiente = () => {
    if (!valorActual) {
      setAvisoPaso('Elige una carta para continuar al siguiente bloque.');
      return;
    }
    setAvisoPaso(null);
    if (pasoBloque < 4) {
      irABloque((pasoBloque + 1) as 1 | 2 | 3 | 4);
    } else {
      setModoSeleccion(false);
    }
  };

  if (!modoSeleccion) {
    return (
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--color-texto-oscuro-suave)]">
            <span className="font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
              Selección de cartas
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {totalElegidas} de 4 cartas elegidas
            </span>
          </div>

          <button
            type="button"
            onClick={() => irABloque(obtenerPrimerBloquePendiente(bloques) ?? 1)}
            className="self-start sm:self-auto px-3 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento-secundario)]"
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
            {faltanCartas ? 'Continuar selección' : 'Repetir selección'}
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
          {DEFINICIONES_BLOQUES.map((def) => {
            const valor = bloques[def.campo];
            const origen = origenes?.[def.campo];
            const personalidad = obtenerPersonalidadCarta(valor);
            return (
              <div
                key={def.campo}
                className="flex flex-col h-full p-2 sm:p-3 border border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)] rounded-[6px] gap-1.5 sm:gap-2.5"
              >
                <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] text-[var(--color-texto-oscuro-suave)]">
                  <span className="font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                    {def.etiqueta}
                  </span>
                  {origen && (
                    <span className={`truncate ${claseTextoOrigen(origen)}`}>
                      {formatearOrigenEtiqueta(origen)}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => irABloque(def.numero)}
                  aria-label={`${valor ? `Cambiar carta de ${def.etiqueta}: ${valor}` : `Elegir carta para ${def.etiqueta}`}`}
                  className="group text-left w-full rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento-secundario)] transition-transform duration-200 hover:-translate-y-0.5"
                >
                  {valor ? (
                    <CartaRitualVisual
                      opcion={valor}
                      seleccionado
                      className="w-full max-w-[84px] sm:max-w-[168px] mx-auto aspect-[385/600]"
                    />
                  ) : (
                    <div className="relative w-full max-w-[84px] sm:max-w-[168px] mx-auto aspect-[385/600] overflow-hidden rounded-[6px] border border-dashed border-[var(--color-acento-secundario)]/60 shadow-[0_6px_16px_rgba(24,24,24,0.14)]">
                      <img
                        src={REVERSO_CARTA_URL}
                        alt="Carta pendiente por elegir"
                        className="w-full h-full object-fill block opacity-85 group-hover:opacity-100 transition-opacity"
                      />
                    </div>
                  )}
                </button>

                <div className="flex-1 space-y-0.5 sm:space-y-1">
                  <div className="font-display text-[11px] sm:text-sm font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)] leading-tight sm:leading-snug">
                    {valor || 'Sin definir'}
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-[var(--color-texto-oscuro-suave)] leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
                    {valor
                      ? personalidad || BLOQUE_INTRODUCCIONES[def.numero]
                      : BLOQUE_INTRODUCCIONES[def.numero]}
                  </p>
                </div>

                <div className="pt-2 border-t border-[var(--color-texto-oscuro)]/10">
                  <button
                    type="button"
                    onClick={() => irABloque(def.numero)}
                    className="w-full px-3 py-1.5 text-xs font-medium rounded-[4px] border border-[var(--color-texto-oscuro)]/20 bg-white text-[var(--color-texto-oscuro)] hover:border-[var(--color-acento-secundario)] hover:text-[var(--color-acento-secundario)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento-secundario)]"
                  >
                    {valor ? 'Cambiar carta' : 'Elegir carta'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
          {faltanCartas
            ? 'Todavía hay bloques por entregar. Pulsa en una carta cubierta para completar la selección antes de guardar.'
            : 'Pulsa cualquier carta para cambiarla y luego guarda en "Guardar y recalcular".'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5 sm:space-y-5 p-3 sm:p-6 dinky-paper-inset rounded-[6px]">
      {/* Encabezado y navegación directa entre bloques */}
      <div className="space-y-3 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--color-texto-oscuro-suave)]">
            <span className="font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
              Bloque {pasoBloque} de 4
            </span>
            {origenActual && (
              <>
                <span aria-hidden="true">·</span>
                <span className={claseTextoOrigen(origenActual)}>
                  {formatearOrigenEtiqueta(origenActual)}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {totalElegidas} de 4 elegidas
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Bloques del ritual de cartas"
            className="inline-flex items-center gap-1 p-1 bg-[var(--color-texto-oscuro)]/5 rounded-[4px] self-start sm:self-auto"
          >
            {DEFINICIONES_BLOQUES.map((def) => {
              const activo = def.numero === pasoBloque;
              const completa = Boolean(bloques[def.campo]);
              return (
                <button
                  key={def.campo}
                  type="button"
                  role="tab"
                  aria-selected={activo}
                  onClick={() => irABloque(def.numero)}
                  className={`px-2.5 py-1 text-xs font-heading uppercase tracking-wider font-semibold rounded-[3px] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento-secundario)] ${
                    activo
                      ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)]'
                      : completa
                        ? 'bg-white text-[var(--color-texto-oscuro)] hover:bg-white/80'
                        : 'text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]'
                  }`}
                >
                  <span>{def.romano}</span>
                  {completa && (
                    <Check
                      className={`w-3 h-3 ${activo ? 'text-[var(--color-acento)]' : 'text-[var(--color-exito)]'}`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <h3 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)] leading-snug">
            {BLOQUE_INTRODUCCIONES[pasoBloque] ||
              'Elige la carta que más resuena contigo'}
          </h3>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={manejarBarajar}
              className="text-xs font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento-secundario)]"
            >
              <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
              Barajar
            </button>
            {valorActual && (
              <button
                type="button"
                onClick={() => onChangeBloque(definicionActual.campo, '')}
                className="text-xs font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-error)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento-secundario)]"
              >
                Quitar selección
              </button>
            )}
            <button
              type="button"
              onClick={() => setModoSeleccion(false)}
              className="text-xs font-medium text-[var(--color-texto-oscuro)] underline underline-offset-2 hover:text-[var(--color-acento-secundario)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento-secundario)]"
            >
              Ver resumen
            </button>
          </div>
        </div>

        <div
          className="w-full h-1.5 bg-[var(--color-texto-oscuro)]/15 rounded-full overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="h-full bg-[var(--color-acento-secundario)] transition-all duration-200"
            style={{ width: `${(pasoBloque / 4) * 100}%` }}
          />
        </div>
      </div>

      {/* Mazo interactivo de 4 cartas */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`deck-${sesionKey}-${pasoBloque}-${seedActual}`}
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={{ duration: reducedMotion ? 0.12 : 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4"
        >
          {opcionesVisibles.map((op, idx) => {
            const seleccionado = valorActual === op;
            const atenuada = haySeleccionActual && !seleccionado;
            const personalidad = obtenerPersonalidadCarta(op);
            const indicadorBloque = obtenerIndicadorSuperior(pasoBloque, op);
            const pieBloque = obtenerPieContenido(pasoBloque, op);

            return (
              <motion.button
                key={op}
                type="button"
                onClick={() => manejarSeleccionCarta(op)}
                initial={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.96 }
                }
                animate={
                  reducedMotion
                    ? { opacity: atenuada ? 0.55 : 1 }
                    : {
                        opacity: atenuada ? 0.55 : 1,
                        scale: seleccionado ? 1.02 : 1,
                      }
                }
                whileHover={
                  reducedMotion
                    ? undefined
                    : {
                        y: -4,
                        transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] },
                      }
                }
                transition={
                  reducedMotion
                    ? { duration: 0.15 }
                    : {
                        duration: 0.28,
                        delay: idx * 0.05,
                        ease: [0.22, 1, 0.36, 1],
                      }
                }
                className="text-left flex rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento-secundario)]"
              >
                <CartaRitualOpcion
                  opcion={op}
                  descripcion={personalidad}
                  seleccionado={seleccionado}
                  indicadorSuperior={indicadorBloque}
                  pieContenido={pieBloque}
                  revelada={bloqueRevelado || haySeleccionActual}
                  delayVolteoMs={
                    reducedMotion || haySeleccionActual ? 0 : idx * 220
                  }
                />
              </motion.button>
            );
          })}
        </motion.div>
      </AnimatePresence>

      {avisoPaso && (
        <div
          role="alert"
          className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]"
        >
          {avisoPaso}
        </div>
      )}

      {/* Navegación inferior entre bloques */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--color-texto-oscuro)]/15">
        <DinkyMotionButton
          type="button"
          onClick={() => {
            if (pasoBloque > 1) {
              irABloque((pasoBloque - 1) as 1 | 2 | 3 | 4);
            } else {
              setModoSeleccion(false);
            }
          }}
          className="px-4 py-2 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento-secundario)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          {pasoBloque > 1 ? 'Atrás' : 'Resumen'}
        </DinkyMotionButton>

        <span className="text-xs text-[var(--color-texto-oscuro-suave)] hidden sm:inline">
          {valorActual
            ? `Carta actual: ${valorActual}`
            : 'Elige una carta del mazo para este bloque'}
        </span>

        <DinkyMotionButton
          type="button"
          onClick={manejarSiguiente}
          className="px-5 py-2 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-xs sm:text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento-secundario)]"
        >
          {pasoBloque < 4 ? 'Siguiente' : 'Ver las 4 cartas'}
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </DinkyMotionButton>
      </div>
    </div>
  );
};
