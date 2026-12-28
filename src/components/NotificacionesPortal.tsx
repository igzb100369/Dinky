import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Bell,
  Feather,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  estaSonidoHabilitado,
  reproducirNotificacionSonora,
  setSonidoHabilitado,
  type TipoNotificacionSonora,
} from '../utils/audioRitual';

export interface NotificacionPortalItem {
  id: string;
  titulo: string;
  detalle?: string;
  tipo: TipoNotificacionSonora;
  accionLabel?: string;
  onAccion?: () => void;
  creadaEn: number;
}

export const NotificacionesPortalStack: React.FC<{
  items: NotificacionPortalItem[];
  onDescartar: (id: string) => void;
}> = ({ items, onDescartar }) => {
  const reducedMotion = useReducedMotion();

  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="no-print fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 w-[min(92vw,360px)] pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {items.map((item) => {
          const esPapiro =
            item.tipo === 'arquetipo_agenda' || item.tipo === 'arquetipo_listo';
          return (
            <motion.div
              key={item.id}
              layout
              initial={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 20, scale: 0.96 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: 32, scale: 0.96 }
              }
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto relative overflow-hidden rounded-[4px] border border-[var(--color-cobre)]/60 bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro)] shadow-[0_14px_32px_rgba(0,0,0,0.48)] p-3.5 pr-9"
            >
              {/* Destello sutil superior */}
              <div
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-[2px] ${
                  esPapiro ? 'bg-[var(--color-acento)]' : 'bg-[var(--color-acento-secundario)]'
                }`}
              />

              <div className="flex items-start gap-2.5">
                <div
                  className={`mt-0.5 w-7 h-7 rounded-[4px] flex items-center justify-center shrink-0 border ${
                    esPapiro
                      ? 'bg-[var(--color-acento)]/20 border-[var(--color-acento)]/55 text-[var(--color-cobre-oscuro)]'
                      : 'bg-[var(--color-acento-secundario)]/12 border-[var(--color-acento-secundario)]/35 text-[var(--color-acento-secundario)]'
                  }`}
                >
                  {esPapiro ? (
                    <Feather className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : item.tipo === 'recordatorio' ? (
                    <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-[10px] font-heading uppercase tracking-[0.14em] text-[var(--color-texto-oscuro-suave)]">
                    {esPapiro
                      ? 'Arquetipo · Papiro'
                      : item.tipo === 'recordatorio'
                        ? 'Recordatorio'
                        : 'Nueva cita'}
                  </div>
                  <p className="text-xs font-semibold text-[var(--color-texto-oscuro)] leading-snug">
                    {item.titulo}
                  </p>
                  {item.detalle && (
                    <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                      {item.detalle}
                    </p>
                  )}
                  {item.accionLabel && item.onAccion && (
                    <button
                      type="button"
                      onClick={() => {
                        item.onAccion?.();
                        onDescartar(item.id);
                      }}
                      className="mt-1 inline-flex items-center text-[11px] font-semibold text-[var(--color-acento-secundario)] hover:underline underline-offset-2"
                    >
                      {item.accionLabel}
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                aria-label="Cerrar aviso"
                onClick={() => onDescartar(item.id)}
                className="absolute top-2.5 right-2.5 p-1 rounded text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] hover:bg-[var(--color-texto-oscuro)]/10 transition-colors"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export const ControlSonidoEstudio: React.FC<{
  variante?: 'sidebar' | 'compacto';
  onTestNotificacion?: (tipo: TipoNotificacionSonora) => void;
}> = ({ variante = 'sidebar', onTestNotificacion }) => {
  const [activo, setActivo] = useState<boolean>(() => estaSonidoHabilitado());
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => {
    setActivo(estaSonidoHabilitado());
  }, []);

  const alternar = () => {
    const siguiente = !activo;
    setActivo(siguiente);
    setSonidoHabilitado(siguiente);
    if (siguiente) {
      reproducirNotificacionSonora('sello', { forzar: true });
    }
  };

  if (variante === 'compacto') {
    return (
      <button
        type="button"
        onClick={alternar}
        title={activo ? 'Silenciar sonidos del estudio' : 'Activar sonidos del estudio'}
        aria-label={activo ? 'Silenciar sonidos del estudio' : 'Activar sonidos del estudio'}
        className="px-2 py-1.5 rounded-[4px] border border-[var(--color-borde)]/45 bg-[var(--color-fondo-oscuro)]/75 text-[var(--color-papel)] hover:border-[var(--color-acento)]/70 transition-colors inline-flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap"
      >
        {activo ? (
          <Volume2 className="w-3.5 h-3.5 text-[var(--color-acento)]" aria-hidden="true" />
        ) : (
          <VolumeX className="w-3.5 h-3.5 text-[var(--color-texto-meta)]" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">{activo ? 'Sonido' : 'Silencio'}</span>
      </button>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={alternar}
          className="flex-1 px-3 py-1.5 rounded-[4px] bg-[var(--color-fondo-oscuro)]/55 border border-[var(--color-borde)]/30 hover:border-[var(--color-acento)]/50 text-xs font-medium text-[var(--color-papel)] flex items-center justify-between gap-2 transition-colors"
        >
          <span className="inline-flex items-center gap-2 truncate">
            {activo ? (
              <Volume2 className="w-3.5 h-3.5 text-[var(--color-acento)] shrink-0" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-[var(--color-texto-meta)] shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">
              {activo ? 'Sonido activo' : 'Sonido silenciado'}
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMenuAbierto((v) => !v)}
          aria-expanded={menuAbierto}
          title="Probar sonidos de notificación"
          className="px-2 py-1.5 rounded-[4px] bg-[var(--color-fondo-oscuro)]/55 border border-[var(--color-borde)]/30 hover:border-[var(--color-acento)]/50 text-[10px] font-medium text-[var(--color-acento)] transition-colors whitespace-nowrap"
        >
          Probar
        </button>
      </div>

      <AnimatePresence>
        {menuAbierto && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  reproducirNotificacionSonora('agendado', { forzar: true });
                  onTestNotificacion?.('agendado');
                }}
                className="px-2 py-1.5 rounded-[4px] border border-[var(--color-acento-secundario)]/45 bg-[var(--color-acento-secundario)]/15 hover:bg-[var(--color-acento-secundario)]/25 text-[10px] font-medium text-[var(--color-texto-claro)] inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors"
              >
                <Zap className="w-3 h-3 text-[var(--color-acento-claro)]" aria-hidden="true" />
                Bobina
              </button>
              <button
                type="button"
                onClick={() => {
                  reproducirNotificacionSonora('arquetipo_agenda', { forzar: true });
                  onTestNotificacion?.('arquetipo_agenda');
                }}
                className="px-2 py-1.5 rounded-[4px] border border-[var(--color-acento)]/45 bg-[var(--color-acento)]/15 hover:bg-[var(--color-acento)]/25 text-[10px] font-medium text-[var(--color-texto-claro)] inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors"
              >
                <Feather className="w-3 h-3 text-[var(--color-acento)]" aria-hidden="true" />
                Papiro
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
