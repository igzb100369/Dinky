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
              className="pointer-events-auto relative overflow-hidden rounded-[4px] border border-[#C87D55]/60 bg-[#F4F1EA] text-[#181818] shadow-[0_14px_32px_rgba(0,0,0,0.48)] p-3.5 pr-9"
            >
              {/* Destello sutil superior */}
              <div
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-[2px] ${
                  esPapiro ? 'bg-[#D4A373]' : 'bg-[#9E2A2B]'
                }`}
              />

              <div className="flex items-start gap-2.5">
                <div
                  className={`mt-0.5 w-7 h-7 rounded-[4px] flex items-center justify-center shrink-0 border ${
                    esPapiro
                      ? 'bg-[#D4A373]/20 border-[#D4A373]/55 text-[#7A4A2E]'
                      : 'bg-[#9E2A2B]/12 border-[#9E2A2B]/35 text-[#9E2A2B]'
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
                  <div className="text-[10px] font-heading uppercase tracking-[0.14em] text-[#55534D]">
                    {esPapiro
                      ? 'Arquetipo · Papiro'
                      : item.tipo === 'recordatorio'
                        ? 'Recordatorio'
                        : 'Nueva cita'}
                  </div>
                  <p className="text-xs font-semibold text-[#181818] leading-snug">
                    {item.titulo}
                  </p>
                  {item.detalle && (
                    <p className="text-[11px] text-[#55534D] leading-relaxed">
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
                      className="mt-1 inline-flex items-center text-[11px] font-semibold text-[#9E2A2B] hover:underline underline-offset-2"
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
                className="absolute top-2.5 right-2.5 p-1 rounded text-[#55534D] hover:text-[#181818] hover:bg-[#181818]/10 transition-colors"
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
        className="px-2 py-1.5 rounded-[4px] border border-[#6E7378]/45 bg-[#141517]/75 text-[#E6DEC8] hover:border-[#D4A373]/70 transition-colors inline-flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap"
      >
        {activo ? (
          <Volume2 className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
        ) : (
          <VolumeX className="w-3.5 h-3.5 text-[#9A9FA6]" aria-hidden="true" />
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
          className="flex-1 px-3 py-1.5 rounded-[4px] bg-[#141517]/55 border border-[#6E7378]/30 hover:border-[#D4A373]/50 text-xs font-medium text-[#E6DEC8] flex items-center justify-between gap-2 transition-colors"
        >
          <span className="inline-flex items-center gap-2 truncate">
            {activo ? (
              <Volume2 className="w-3.5 h-3.5 text-[#D4A373] shrink-0" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-[#9A9FA6] shrink-0" aria-hidden="true" />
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
          className="px-2 py-1.5 rounded-[4px] bg-[#141517]/55 border border-[#6E7378]/30 hover:border-[#D4A373]/50 text-[10px] font-medium text-[#D4A373] transition-colors whitespace-nowrap"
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
                className="px-2 py-1.5 rounded-[4px] border border-[#9E2A2B]/45 bg-[#9E2A2B]/15 hover:bg-[#9E2A2B]/25 text-[10px] font-medium text-[#F5F5F3] inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors"
              >
                <Zap className="w-3 h-3 text-[#E2B48A]" aria-hidden="true" />
                Bobina
              </button>
              <button
                type="button"
                onClick={() => {
                  reproducirNotificacionSonora('arquetipo_agenda', { forzar: true });
                  onTestNotificacion?.('arquetipo_agenda');
                }}
                className="px-2 py-1.5 rounded-[4px] border border-[#D4A373]/45 bg-[#D4A373]/15 hover:bg-[#D4A373]/25 text-[10px] font-medium text-[#F5F5F3] inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors"
              >
                <Feather className="w-3 h-3 text-[#D4A373]" aria-hidden="true" />
                Papiro
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
