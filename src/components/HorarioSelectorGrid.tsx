import React, { useMemo } from 'react';
import { Clock } from 'lucide-react';
import { DIAS_SEMANA_CORTOS, DIAS_SEMANA_NOMBRES } from '../types/dinky';

export interface HorarioEstructurado {
  dias: number[]; // 0=Lun .. 6=Dom
  horaInicio: string; // HH:00 (24h)
  horaFin: string; // HH:00 (24h)
}

const HORAS_INICIO = [
  '07:00',
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
] as const;

const HORAS_FIN = [
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
  '21:00',
  '22:00',
  '23:00',
] as const;

const PRESETS_DIAS: Array<{ etiqueta: string; dias: number[] }> = [
  { etiqueta: 'Lun–Vie', dias: [0, 1, 2, 3, 4] },
  { etiqueta: 'Lun–Sáb', dias: [0, 1, 2, 3, 4, 5] },
  { etiqueta: 'Mar–Sáb', dias: [1, 2, 3, 4, 5] },
  { etiqueta: 'Todos', dias: [0, 1, 2, 3, 4, 5, 6] },
];

const MAPA_DIAS_TEXTO: Record<string, number> = {
  lun: 0,
  lunes: 0,
  mar: 1,
  martes: 1,
  mie: 2,
  miercoles: 2,
  jue: 3,
  jueves: 3,
  vie: 4,
  viernes: 4,
  sab: 5,
  sabado: 5,
  dom: 6,
  domingo: 6,
};

function normalizarTokenDia(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function formatearHora12h(hhmm: string): string {
  const [hStr, mStr = '00'] = hhmm.split(':');
  const h = Number(hStr);
  if (!Number.isFinite(h)) return hhmm;
  const sufijo = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr.padStart(2, '0')} ${sufijo}`;
}

function convertirTokenHoraA24h(
  horaStr: string,
  minStr: string | undefined,
  ampm: string | undefined,
): string | null {
  let h = Number(horaStr);
  const m = Number(minStr ?? '0');
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23) return null;
  if (ampm) {
    const suf = ampm.toLowerCase();
    if (suf === 'pm' && h < 12) h += 12;
    if (suf === 'am' && h === 12) h = 0;
  }
  const redondeada = m >= 30 ? Math.min(23, h + 1) : h;
  return `${String(redondeada).padStart(2, '0')}:00`;
}

export function formatearDiasCompacto(dias: number[]): string {
  const ordenados = Array.from(new Set(dias))
    .filter((d) => d >= 0 && d <= 6)
    .sort((a, b) => a - b);
  if (ordenados.length === 0) return '';
  if (ordenados.length === 7) return 'Todos los días';

  const grupos: number[][] = [];
  for (const d of ordenados) {
    const ultimoGrupo = grupos[grupos.length - 1];
    if (ultimoGrupo && ultimoGrupo[ultimoGrupo.length - 1] === d - 1) {
      ultimoGrupo.push(d);
    } else {
      grupos.push([d]);
    }
  }

  return grupos
    .map((g) => {
      if (g.length >= 3) {
        return `${DIAS_SEMANA_CORTOS[g[0]]}–${DIAS_SEMANA_CORTOS[g[g.length - 1]]}`;
      }
      return g.map((idx) => DIAS_SEMANA_CORTOS[idx]).join(', ');
    })
    .join(', ');
}

export function formatearHorarioDesdeSeleccion(
  sel: HorarioEstructurado,
): string {
  if (sel.dias.length === 0) return '';
  const diasTxt = formatearDiasCompacto(sel.dias);
  return `${diasTxt} · ${formatearHora12h(sel.horaInicio)} – ${formatearHora12h(sel.horaFin)}`;
}

export function parsearHorarioTexto(textoRaw: string): HorarioEstructurado {
  const texto = (textoRaw ?? '').trim();
  const defecto: HorarioEstructurado = {
    dias: [1, 2, 3, 4, 5],
    horaInicio: '10:00',
    horaFin: '18:00',
  };
  if (!texto) return defecto;

  const diasSet = new Set<number>();
  const textoNorm = normalizarTokenDia(texto);

  if (textoNorm.includes('todos los dias') || textoNorm.includes('diario')) {
    for (let i = 0; i < 7; i += 1) diasSet.add(i);
  } else {
    // Detectar rangos tipo "lun-sab" o "mar–sab"
    const rangoRegex =
      /\b(lun(?:es)?|mar(?:tes)?|mie(?:rcoles)?|jue(?:ves)?|vie(?:rnes)?|sab(?:ado)?|dom(?:ingo)?)\s*(?:-|–|—|\ba\b|\bal\b)\s*(lun(?:es)?|mar(?:tes)?|mie(?:rcoles)?|jue(?:ves)?|vie(?:rnes)?|sab(?:ado)?|dom(?:ingo)?)\b/g;
    let m: RegExpExecArray | null;
    while ((m = rangoRegex.exec(textoNorm)) !== null) {
      const a = MAPA_DIAS_TEXTO[m[1]];
      const b = MAPA_DIAS_TEXTO[m[2]];
      if (a !== undefined && b !== undefined) {
        if (a <= b) {
          for (let i = a; i <= b; i += 1) diasSet.add(i);
        } else {
          for (let i = a; i <= 6; i += 1) diasSet.add(i);
          for (let i = 0; i <= b; i += 1) diasSet.add(i);
        }
      }
    }

    // Detectar días sueltos mencionados
    const diaRegex =
      /\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo|lun|mar|mie|jue|vie|sab|dom)\b/g;
    while ((m = diaRegex.exec(textoNorm)) !== null) {
      const idx = MAPA_DIAS_TEXTO[m[1]];
      if (idx !== undefined) diasSet.add(idx);
    }
  }

  // Detectar hasta 2 horas (ej. "10:00 AM – 6:00 PM" o "10:00 a 18:00")
  const horaRegex = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/gi;
  const horasEncontradas: string[] = [];
  let hm: RegExpExecArray | null;
  while ((hm = horaRegex.exec(texto)) !== null && horasEncontradas.length < 2) {
    const h24 = convertirTokenHoraA24h(hm[1], hm[2], hm[3]);
    if (h24) horasEncontradas.push(h24);
  }

  const horaInicio =
    horasEncontradas[0] &&
    (HORAS_INICIO as readonly string[]).includes(horasEncontradas[0])
      ? horasEncontradas[0]
      : defecto.horaInicio;
  const horaFin =
    horasEncontradas[1] &&
    (HORAS_FIN as readonly string[]).includes(horasEncontradas[1])
      ? horasEncontradas[1]
      : defecto.horaFin;

  return {
    dias: diasSet.size > 0 ? Array.from(diasSet).sort((a, b) => a - b) : defecto.dias,
    horaInicio,
    horaFin: horaFin > horaInicio ? horaFin : '18:00',
  };
}

interface HorarioSelectorGridProps {
  value: string;
  onChange: (textoFormateado: string) => void;
  label?: string;
}

export const HorarioSelectorGrid: React.FC<HorarioSelectorGridProps> = ({
  value,
  onChange,
  label = 'Horario de atención',
}) => {
  const seleccion = useMemo(() => parsearHorarioTexto(value), [value]);

  const emitir = (next: HorarioEstructurado) => {
    onChange(formatearHorarioDesdeSeleccion(next));
  };

  const toggleDia = (dia: number) => {
    const existe = seleccion.dias.includes(dia);
    const nextDias = existe
      ? seleccion.dias.filter((d) => d !== dia)
      : [...seleccion.dias, dia].sort((a, b) => a - b);
    emitir({ ...seleccion, dias: nextDias });
  };

  const seleccionarHoraInicio = (hora: string) => {
    const nextFin =
      seleccion.horaFin <= hora
        ? HORAS_FIN.find((h) => h > hora) ?? '23:00'
        : seleccion.horaFin;
    emitir({ ...seleccion, horaInicio: hora, horaFin: nextFin });
  };

  const seleccionarHoraFin = (hora: string) => {
    if (hora <= seleccion.horaInicio) return;
    emitir({ ...seleccion, horaFin: hora });
  };

  const esPresetActivo = (presetDias: number[]) =>
    presetDias.length === seleccion.dias.length &&
    presetDias.every((d, i) => seleccion.dias[i] === d);

  const resumenActual = value.trim()
    ? formatearHorarioDesdeSeleccion(seleccion)
    : 'Selecciona días y rango de horas';

  return (
    <div className="dinky-paper-inset p-3.5 sm:p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-texto-oscuro)]">
          <Clock className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
          {label}
        </span>
        <span className="font-mono text-[11px] font-semibold text-[var(--color-acento-secundario)] bg-white border border-[var(--color-acento-secundario)]/25 rounded-[3px] px-2 py-0.5">
          {resumenActual}
        </span>
      </div>

      {/* Días hábiles seleccionables */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[var(--color-texto-oscuro-suave)]">
            Días activos
          </span>
          <div className="flex flex-wrap gap-1">
            {PRESETS_DIAS.map((preset) => {
              const activo = esPresetActivo(preset.dias);
              return (
                <button
                  key={preset.etiqueta}
                  type="button"
                  onClick={() => emitir({ ...seleccion, dias: [...preset.dias] })}
                  className={`px-2 py-0.5 text-[10px] font-medium rounded-[3px] border transition-colors ${
                    activo
                      ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] border-[var(--color-texto-oscuro)]'
                      : 'bg-white text-[var(--color-texto-oscuro-suave)] border-[var(--color-texto-oscuro)]/15 hover:border-[var(--color-texto-oscuro)]/40'
                  }`}
                >
                  {preset.etiqueta}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {DIAS_SEMANA_CORTOS.map((corto, idx) => {
            const activo = seleccion.dias.includes(idx);
            return (
              <button
                key={corto}
                type="button"
                aria-pressed={activo}
                title={DIAS_SEMANA_NOMBRES[idx]}
                onClick={() => toggleDia(idx)}
                className={`py-2 px-1 rounded-[4px] border text-[11px] font-semibold transition-all text-center ${
                  activo
                    ? 'bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] border-[var(--color-acento-secundario)] shadow-xs'
                    : 'bg-white text-[var(--color-texto-oscuro-suave)] border-[var(--color-texto-oscuro)]/15 hover:border-[var(--color-texto-oscuro)]/40 hover:text-[var(--color-texto-oscuro)]'
                }`}
              >
                {corto}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cuadrícula seleccionable de hora de inicio y cierre */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 pt-1 border-t border-[var(--color-texto-oscuro)]/10">
        <div className="space-y-1.5">
          <span className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)]">
            Hora de apertura
          </span>
          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-4 gap-1.5">
            {HORAS_INICIO.map((hora) => {
              const activo = seleccion.horaInicio === hora;
              return (
                <button
                  key={`ini-${hora}`}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => seleccionarHoraInicio(hora)}
                  className={`py-1.5 px-1 rounded-[3px] border font-mono text-[10px] tabular-nums transition-colors ${
                    activo
                      ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] border-[var(--color-texto-oscuro)] font-semibold'
                      : 'bg-white text-[var(--color-texto-oscuro-suave)] border-[var(--color-texto-oscuro)]/15 hover:border-[var(--color-texto-oscuro)]/40 hover:text-[var(--color-texto-oscuro)]'
                  }`}
                >
                  {formatearHora12h(hora).replace(':00 ', '')}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)]">
            Hora de cierre
          </span>
          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-4 gap-1.5">
            {HORAS_FIN.map((hora) => {
              const activo = seleccion.horaFin === hora;
              const deshabilitado = hora <= seleccion.horaInicio;
              return (
                <button
                  key={`fin-${hora}`}
                  type="button"
                  disabled={deshabilitado}
                  aria-pressed={activo}
                  onClick={() => seleccionarHoraFin(hora)}
                  className={`py-1.5 px-1 rounded-[3px] border font-mono text-[10px] tabular-nums transition-colors ${
                    activo
                      ? 'bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] border-[var(--color-acento-secundario)] font-semibold'
                      : deshabilitado
                        ? 'bg-[var(--color-papel-crema)]/60 text-[var(--color-texto-oscuro-suave)]/40 border-[var(--color-texto-oscuro)]/10 cursor-not-allowed'
                        : 'bg-white text-[var(--color-texto-oscuro-suave)] border-[var(--color-texto-oscuro)]/15 hover:border-[var(--color-texto-oscuro)]/40 hover:text-[var(--color-texto-oscuro)]'
                  }`}
                >
                  {formatearHora12h(hora).replace(':00 ', '')}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
