import React, { useMemo } from 'react';
import {
  DIAS_SEMANA_CORTOS,
  ESTADOS_LABORALES_ARTISTA,
  type EstadoLaboralArtista,
} from '../types/dinky';
import { hhmmAMinutos, indiceDiaSemanaLunesCero } from '../utils/monitoreoOrigen';

function polarACartesiano(cx: number, cy: number, r: number, minutos: number) {
  const anguloRad = ((minutos / 1440) * 360 - 90) * (Math.PI / 180);
  return {
    x: cx + r * Math.cos(anguloRad),
    y: cy + r * Math.sin(anguloRad),
  };
}

function construirArco(
  cx: number,
  cy: number,
  r: number,
  minInicio: number,
  minFin: number,
): string {
  const delta = (minFin - minInicio + 1440) % 1440;
  if (delta <= 0) return '';
  if (delta >= 1439) {
    const p1 = polarACartesiano(cx, cy, r, 0);
    const p2 = polarACartesiano(cx, cy, r, 720);
    return `M ${p1.x} ${p1.y} A ${r} ${r} 0 1 1 ${p2.x} ${p2.y} A ${r} ${r} 0 1 1 ${p1.x} ${p1.y}`;
  }
  const inicio = polarACartesiano(cx, cy, r, minInicio);
  const fin = polarACartesiano(cx, cy, r, minFin);
  const largeArc = delta > 720 ? 1 : 0;
  return `M ${inicio.x} ${inicio.y} A ${r} ${r} 0 ${largeArc} 1 ${fin.x} ${fin.y}`;
}

export function obtenerMetaEstadoLaboral(estado?: EstadoLaboralArtista) {
  const found = ESTADOS_LABORALES_ARTISTA.find((e) => e.id === estado);
  return found ?? ESTADOS_LABORALES_ARTISTA[0];
}

export function clasesBadgeEstadoLaboral(
  estado?: EstadoLaboralArtista,
  tema: 'papel' | 'oscuro' = 'papel',
): string {
  const id = estado ?? 'activo';
  if (tema === 'oscuro') {
    switch (id) {
      case 'activo':
        return 'border-[var(--color-exito-claro)]/40 bg-[var(--color-exito-oscuro)]/50 text-[var(--color-exito-borde)]';
      case 'en_sesion':
        return 'border-[var(--color-error-claro)]/45 bg-[var(--color-acento-secundario-oscuro)]/55 text-[var(--color-error-borde)]';
      case 'en_diseno':
        return 'border-[var(--color-acento)]/45 bg-[var(--color-advertencia-oscuro)]/45 text-[var(--color-advertencia-fondo)]';
      case 'en_espera':
        return 'border-[var(--color-advertencia-claro)]/40 bg-[var(--color-advertencia-oscuro)]/45 text-[var(--color-advertencia-fondo)]';
      case 'inactivo':
        return 'border-white/20 bg-white/10 text-[var(--color-texto-claro-suave)]';
    }
  }
  switch (id) {
    case 'activo':
      return 'border-[var(--color-exito)]/35 bg-[var(--color-exito-fondo)] text-[var(--color-exito)]';
    case 'en_sesion':
      return 'border-[var(--color-acento-secundario)]/35 bg-[var(--color-error-fondo)] text-[var(--color-acento-secundario)]';
    case 'en_diseno':
      return 'border-[var(--color-advertencia)]/30 bg-[var(--color-advertencia-fondo)] text-[var(--color-advertencia)]';
    case 'en_espera':
      return 'border-[var(--color-advertencia)]/30 bg-[var(--color-advertencia-fondo)] text-[var(--color-advertencia-oscuro)]';
    case 'inactivo':
      return 'border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-crema)] text-[var(--color-texto-oscuro-suave)]';
  }
}

export function colorPuntoEstadoLaboral(estado?: EstadoLaboralArtista): string {
  switch (estado ?? 'activo') {
    case 'activo':
      return 'bg-[var(--color-exito)]';
    case 'en_sesion':
      return 'bg-[var(--color-error-intenso)]';
    case 'en_diseno':
      return 'bg-[var(--color-advertencia-media)]';
    case 'en_espera':
      return 'bg-[var(--color-advertencia-media)]';
    case 'inactivo':
      return 'bg-[var(--color-texto-terciario)]';
  }
}

interface RelojVisualCompactoProps {
  diasActivos: number[];
  horaInicio: string;
  horaFin: string;
  estadoLaboral?: EstadoLaboralArtista;
  tema?: 'papel' | 'oscuro';
  size?: number;
}

export const RelojVisualCompacto: React.FC<RelojVisualCompactoProps> = ({
  diasActivos,
  horaInicio,
  horaFin,
  estadoLaboral = 'activo',
  tema = 'papel',
  size = 86,
}) => {
  const esOscuro = tema === 'oscuro';
  const meta = obtenerMetaEstadoLaboral(estadoLaboral);

  const { pathArco, puntoInicio, puntoFin, agujaAhora, diaHoyIdx } = useMemo(() => {
    const ahora = new Date();
    const minAhora = ahora.getHours() * 60 + ahora.getMinutes();
    const minIni = hhmmAMinutos(horaInicio || '10:00');
    const minFin = hhmmAMinutos(horaFin || '18:00');
    return {
      pathArco: construirArco(50, 50, 35, minIni, minFin),
      puntoInicio: polarACartesiano(50, 50, 35, minIni),
      puntoFin: polarACartesiano(50, 50, 35, minFin),
      agujaAhora: polarACartesiano(50, 50, 27, minAhora),
      diaHoyIdx: indiceDiaSemanaLunesCero(ahora),
    };
  }, [horaInicio, horaFin]);

  const diasOrdenados = Array.from(new Set(diasActivos))
    .filter((d) => d >= 0 && d <= 6)
    .sort((a, b) => a - b);

  return (
    <div
      className={`flex items-center gap-3 rounded-[4px] border p-2.5 ${
        esOscuro
          ? 'bg-white/[0.04] border-white/15 text-[var(--color-papel-claro)]'
          : 'bg-white/80 border-[var(--color-texto-oscuro)]/15 text-[var(--color-texto-oscuro)]'
      }`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        className="shrink-0"
        role="img"
        aria-label={`Reloj visual de ${horaInicio} a ${horaFin}, estado ${meta.etiqueta}`}
      >
        <circle
          cx={50}
          cy={50}
          r={43}
          fill={esOscuro ? '#1C1E21' : '#FAF8F3'}
          stroke={esOscuro ? 'rgba(255,255,255,0.2)' : 'rgba(24,24,24,0.2)'}
          strokeWidth="1.2"
        />
        <circle
          cx={50}
          cy={50}
          r={35}
          fill="none"
          stroke={esOscuro ? 'rgba(255,255,255,0.1)' : 'rgba(24,24,24,0.1)'}
          strokeWidth="7"
        />
        {pathArco && (
          <path
            d={pathArco}
            fill="none"
            stroke={meta.enLaburo ? '#9E2A2B' : '#737373'}
            strokeOpacity={meta.enLaburo ? 0.9 : 0.45}
            strokeWidth="7"
            strokeLinecap="round"
          />
        )}
        {pathArco && (
          <>
            <circle
              cx={puntoInicio.x}
              cy={puntoInicio.y}
              r={2.8}
              fill={esOscuro ? '#1C1E21' : '#FAF8F3'}
              stroke={esOscuro ? '#F4F1EA' : '#181818'}
              strokeWidth="1.4"
            />
            <circle
              cx={puntoFin.x}
              cy={puntoFin.y}
              r={2.8}
              fill={esOscuro ? '#F4F1EA' : '#181818'}
            />
          </>
        )}
        <line
          x1={50}
          y1={50}
          x2={agujaAhora.x}
          y2={agujaAhora.y}
          stroke={esOscuro ? '#F4F1EA' : '#181818'}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx={50} cy={50} r={3} fill={esOscuro ? '#D4A373' : '#181818'} />
      </svg>

      <div className="min-w-0 space-y-1.5">
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[3px] border text-[10px] font-semibold ${clasesBadgeEstadoLaboral(
            estadoLaboral,
            tema,
          )}`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${colorPuntoEstadoLaboral(estadoLaboral)}`}
            aria-hidden="true"
          />
          {meta.etiqueta}
        </span>

        <div className="font-mono text-xs font-bold tabular-nums">
          {horaInicio} – {horaFin}
        </div>

        <div className="flex flex-wrap gap-1">
          {DIAS_SEMANA_CORTOS.map((letra, idx) => {
            const activo = diasOrdenados.includes(idx);
            const esHoy = idx === diaHoyIdx;
            return (
              <span
                key={letra}
                className={`px-1.5 py-0.5 rounded-[2px] text-[9px] font-semibold border ${
                  activo
                    ? esOscuro
                      ? 'bg-[var(--color-acento)]/25 border-[var(--color-acento)]/50 text-[var(--color-acento-suave)]'
                      : 'bg-[var(--color-texto-oscuro)] border-[var(--color-texto-oscuro)] text-[var(--color-papel-claro)]'
                    : esOscuro
                      ? 'bg-transparent border-white/10 text-white/30'
                      : 'bg-transparent border-[var(--color-texto-oscuro)]/10 text-[var(--color-texto-oscuro-suave)]/45'
                } ${esHoy ? 'ring-1 ring-[var(--color-acento-secundario)]' : ''}`}
              >
                {letra}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};
