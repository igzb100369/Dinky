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
        return 'border-[#4ADE80]/40 bg-[#14532D]/50 text-[#DCFCE7]';
      case 'en_sesion':
        return 'border-[#F87171]/45 bg-[#7F1D1D]/55 text-[#FEE2E2]';
      case 'en_diseno':
        return 'border-[#D4A373]/45 bg-[#78350F]/45 text-[#FEF3C7]';
      case 'en_espera':
        return 'border-[#FBBF24]/40 bg-[#713F12]/45 text-[#FEF9C3]';
      case 'inactivo':
        return 'border-white/20 bg-white/10 text-[#B8BCC2]';
    }
  }
  switch (id) {
    case 'activo':
      return 'border-[#166534]/35 bg-[#F0FDF4] text-[#166534]';
    case 'en_sesion':
      return 'border-[#9E2A2B]/35 bg-[#FEF2F2] text-[#9E2A2B]';
    case 'en_diseno':
      return 'border-[#92400E]/30 bg-[#FFFBEB] text-[#92400E]';
    case 'en_espera':
      return 'border-[#B45309]/30 bg-[#FFFBEB] text-[#78350F]';
    case 'inactivo':
      return 'border-[#181818]/20 bg-[#EFECE3] text-[#55534D]';
  }
}

export function colorPuntoEstadoLaboral(estado?: EstadoLaboralArtista): string {
  switch (estado ?? 'activo') {
    case 'activo':
      return 'bg-[#16A34A]';
    case 'en_sesion':
      return 'bg-[#DC2626]';
    case 'en_diseno':
      return 'bg-[#D97706]';
    case 'en_espera':
      return 'bg-[#CA8A04]';
    case 'inactivo':
      return 'bg-[#737373]';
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
          ? 'bg-white/[0.04] border-white/15 text-[#F4F1EA]'
          : 'bg-white/80 border-[#181818]/15 text-[#181818]'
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
                      ? 'bg-[#D4A373]/25 border-[#D4A373]/50 text-[#F4E6D0]'
                      : 'bg-[#181818] border-[#181818] text-[#F4F1EA]'
                    : esOscuro
                      ? 'bg-transparent border-white/10 text-white/30'
                      : 'bg-transparent border-[#181818]/10 text-[#55534D]/45'
                } ${esHoy ? 'ring-1 ring-[#9E2A2B]' : ''}`}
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
