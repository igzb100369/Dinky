import React, { useEffect, useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';

export interface CartaVisualConfig {
  opcion: string;
  codigo: string;
  subtitulo: string;
  imagenUrl: string; // REEMPLAZAR CON URL REAL
  svg: React.ReactNode;
}

export const CARTAS_RITUAL_VISUALES: Record<string, CartaVisualConfig> = {
  // BLOQUE I
  'I.A Línea Recta': {
    opcion: 'I.A Línea Recta',
    codigo: 'I · A',
    subtitulo: 'Dirección pura',
    imagenUrl: '/cartas/I.A-linea-recta.jpg',
    svg: (
      <svg viewBox="0 0 160 110" className="w-full h-full" fill="none" aria-hidden="true">
        <line x1="22" y1="84" x2="138" y2="26" stroke="#C87D55" strokeWidth="2.2" />
        <line x1="22" y1="68" x2="112" y2="23" stroke="#D4A373" strokeWidth="0.9" strokeOpacity="0.45" />
        <line x1="48" y1="87" x2="138" y2="42" stroke="#D4A373" strokeWidth="0.9" strokeOpacity="0.45" />
        <circle cx="22" cy="84" r="3.5" fill="#E2B48A" />
        <circle cx="138" cy="26" r="4" stroke="#E2B48A" strokeWidth="1.5" fill="#18191C" />
        <path d="M74 58L86 52" stroke="#9E2A2B" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  'I.B Mancha': {
    opcion: 'I.B Mancha',
    codigo: 'I · B',
    subtitulo: 'Expansión orgánica',
    imagenUrl: '/cartas/I.B-mancha.jpg',
    svg: (
      <svg viewBox="0 0 160 110" className="w-full h-full" fill="none" aria-hidden="true">
        <path
          d="M66 26C86 20 109 30 115 47C121 64 111 85 92 88C73 91 52 84 44 68C36 52 46 32 66 26Z"
          fill="#C87D55"
          fillOpacity="0.22"
          stroke="#C87D55"
          strokeWidth="1.6"
        />
        <path
          d="M72 36C86 33 98 42 100 54C102 66 91 77 77 77C63 77 54 67 55 54C56 41 62 38 72 36Z"
          fill="#9E2A2B"
          fillOpacity="0.32"
          stroke="#E2B48A"
          strokeWidth="1.1"
        />
        <circle cx="118" cy="34" r="3" fill="#D4A373" fillOpacity="0.7" />
        <circle cx="42" cy="79" r="2.2" fill="#D4A373" fillOpacity="0.6" />
      </svg>
    ),
  },
  'I.C Núcleo Orgánico': {
    opcion: 'I.C Núcleo Orgánico',
    codigo: 'I · C',
    subtitulo: 'Centro vivo',
    imagenUrl: '/cartas/I.C-nucleo-organico.jpg',
    svg: (
      <svg viewBox="0 0 160 110" className="w-full h-full" fill="none" aria-hidden="true">
        <circle cx="80" cy="55" r="34" stroke="#C87D55" strokeWidth="1" strokeDasharray="3 4" strokeOpacity="0.65" />
        <circle cx="80" cy="55" r="23" stroke="#D4A373" strokeWidth="1.4" />
        <circle cx="80" cy="55" r="12" fill="#9E2A2B" fillOpacity="0.45" stroke="#E2B48A" strokeWidth="1.5" />
        <circle cx="80" cy="55" r="4" fill="#F5F5F3" />
        <path d="M80 14V26M80 84V96M39 55H51M109 55H121" stroke="#C87D55" strokeWidth="1.2" />
      </svg>
    ),
  },
  'I.D Vacío': {
    opcion: 'I.D Vacío',
    codigo: 'I · D',
    subtitulo: 'Lo esencial intacto',
    imagenUrl: '/cartas/I.D-vacio.jpg',
    svg: (
      <svg viewBox="0 0 160 110" className="w-full h-full" fill="none" aria-hidden="true">
        <rect x="44" y="21" width="72" height="68" rx="2" stroke="#C87D55" strokeWidth="1.2" strokeOpacity="0.55" />
        <circle cx="80" cy="55" r="19" stroke="#D4A373" strokeWidth="1.5" strokeDasharray="5 5" />
        <circle cx="80" cy="55" r="2.5" fill="#C87D55" fillOpacity="0.7" />
      </svg>
    ),
  },

  // BLOQUE II
  'II.A Umbral': {
    opcion: 'II.A Umbral',
    codigo: 'II · A',
    subtitulo: 'Tránsito y apertura',
    imagenUrl: '/cartas/II.A-umbral.jpg',
    svg: (
      <svg viewBox="0 0 160 110" className="w-full h-full" fill="none" aria-hidden="true">
        <path d="M50 90V49C50 32.4315 63.4315 19 80 19C96.5685 19 110 32.4315 110 49V90" stroke="#C87D55" strokeWidth="1.8" />
        <path d="M60 90V52C60 40.9543 68.9543 32 80 32C91.0457 32 100 40.9543 100 52V90" stroke="#D4A373" strokeWidth="1.1" strokeOpacity="0.7" />
        <line x1="36" y1="90" x2="124" y2="90" stroke="#E2B48A" strokeWidth="1.4" />
        <circle cx="80" cy="58" r="5" fill="#9E2A2B" stroke="#E2B48A" strokeWidth="1.2" />
      </svg>
    ),
  },
  'II.B Escudo': {
    opcion: 'II.B Escudo',
    codigo: 'II · B',
    subtitulo: 'Resguardo firme',
    imagenUrl: '/cartas/II.B-escudo.jpg',
    svg: (
      <svg viewBox="0 0 160 110" className="w-full h-full" fill="none" aria-hidden="true">
        <path
          d="M80 18L114 31V55C114 74 99 88 80 94C61 88 46 74 46 55V31L80 18Z"
          fill="#232629"
          stroke="#C87D55"
          strokeWidth="1.8"
        />
        <path
          d="M80 28L103 37V54C103 68 92 79 80 84C68 79 57 68 57 54V37L80 28Z"
          stroke="#D4A373"
          strokeWidth="1.1"
          strokeOpacity="0.7"
        />
        <line x1="80" y1="28" x2="80" y2="84" stroke="#9E2A2B" strokeWidth="1.6" />
      </svg>
    ),
  },
  'II.C Espejo': {
    opcion: 'II.C Espejo',
    codigo: 'II · C',
    subtitulo: 'Reflejo dual',
    imagenUrl: '/cartas/II.C-espejo.jpg',
    svg: (
      <svg viewBox="0 0 160 110" className="w-full h-full" fill="none" aria-hidden="true">
        <line x1="80" y1="16" x2="80" y2="94" stroke="#E2B48A" strokeWidth="1.2" strokeDasharray="3 3" />
        <path d="M72 24L42 55L72 86" stroke="#C87D55" strokeWidth="1.8" />
        <path d="M88 24L118 55L88 86" stroke="#D4A373" strokeWidth="1.8" />
        <circle cx="62" cy="55" r="4" fill="#9E2A2B" />
        <circle cx="98" cy="55" r="4" stroke="#E2B48A" strokeWidth="1.4" />
      </svg>
    ),
  },
  'II.D Eje': {
    opcion: 'II.D Eje',
    codigo: 'II · D',
    subtitulo: 'Columna de orden',
    imagenUrl: '/cartas/II.D-eje.jpg',
    svg: (
      <svg viewBox="0 0 160 110" className="w-full h-full" fill="none" aria-hidden="true">
        <line x1="80" y1="14" x2="80" y2="96" stroke="#E2B48A" strokeWidth="2.2" />
        <line x1="46" y1="36" x2="114" y2="36" stroke="#C87D55" strokeWidth="1.4" />
        <line x1="56" y1="74" x2="104" y2="74" stroke="#C87D55" strokeWidth="1.4" />
        <polygon points="80,22 87,36 80,50 73,36" fill="#9E2A2B" stroke="#E2B48A" strokeWidth="1.2" />
        <circle cx="80" cy="74" r="4" fill="#D4A373" />
      </svg>
    ),
  },

  // BLOQUE III
  'III.A La Expansión': {
    opcion: 'III.A La Expansión',
    codigo: 'III · A',
    subtitulo: 'Presencia expansiva',
    imagenUrl: '/cartas/III.A-escala-grande.jpg',
    svg: (
      <svg viewBox="0 0 160 110" className="w-full h-full" fill="none" aria-hidden="true">
        <rect x="26" y="16" width="108" height="78" rx="3" stroke="#C87D55" strokeWidth="1.8" />
        <rect x="42" y="27" width="76" height="56" rx="2" stroke="#D4A373" strokeWidth="1" strokeOpacity="0.65" />
        <path d="M26 16L42 27M134 16L118 27M26 94L42 83M134 94L118 83" stroke="#9E2A2B" strokeWidth="1.4" />
        <circle cx="80" cy="55" r="7" stroke="#E2B48A" strokeWidth="1.5" />
      </svg>
    ),
  },
  'III.B La Contracción': {
    opcion: 'III.B La Contracción',
    codigo: 'III · B',
    subtitulo: 'Detalle íntimo',
    imagenUrl: '/cartas/III.B-escala-pequeno.jpg',
    svg: (
      <svg viewBox="0 0 160 110" className="w-full h-full" fill="none" aria-hidden="true">
        <rect x="64" y="39" width="32" height="32" rx="2" stroke="#C87D55" strokeWidth="1.7" />
        <circle cx="80" cy="55" r="5" fill="#9E2A2B" stroke="#E2B48A" strokeWidth="1.2" />
        <path d="M40 55H56M104 55H120M80 20V31M80 79V90" stroke="#D4A373" strokeWidth="1" strokeOpacity="0.55" />
      </svg>
    ),
  },
  'III.C El Camino': {
    opcion: 'III.C El Camino',
    codigo: 'III · C',
    subtitulo: 'Continuidad en trazo',
    imagenUrl: '/cartas/III.C-camino.jpg',
    svg: (
      <svg viewBox="0 0 160 110" className="w-full h-full" fill="none" aria-hidden="true">
        <path
          d="M20 84C42 84 48 64 68 62C88 60 94 34 114 32C126 30 132 24 140 20"
          stroke="#C87D55"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M20 92C48 92 56 72 76 70C96 68 102 42 122 40"
          stroke="#D4A373"
          strokeWidth="1"
          strokeDasharray="3 4"
        />
        <circle cx="68" cy="62" r="3.5" fill="#9E2A2B" stroke="#E2B48A" strokeWidth="1" />
        <circle cx="114" cy="32" r="3.5" fill="#E2B48A" />
      </svg>
    ),
  },
  'III.D Fragmentado': {
    opcion: 'III.D Fragmentado',
    codigo: 'III · D',
    subtitulo: 'Constelación propia',
    imagenUrl: '/cartas/III.D-fragmentado.jpg',
    svg: (
      <svg viewBox="0 0 160 110" className="w-full h-full" fill="none" aria-hidden="true">
        <polygon points="48,30 66,24 60,44" stroke="#C87D55" strokeWidth="1.5" fill="#C87D55" fillOpacity="0.15" />
        <polygon points="86,26 114,34 94,50" stroke="#D4A373" strokeWidth="1.5" />
        <polygon points="44,64 68,58 62,84" stroke="#D4A373" strokeWidth="1.5" />
        <polygon points="82,66 108,60 100,86" stroke="#9E2A2B" strokeWidth="1.6" fill="#9E2A2B" fillOpacity="0.26" />
        <line x1="66" y1="34" x2="86" y2="34" stroke="#E2B48A" strokeWidth="1" strokeDasharray="2 3" />
        <line x1="68" y1="70" x2="82" y2="70" stroke="#E2B48A" strokeWidth="1" strokeDasharray="2 3" />
      </svg>
    ),
  },

  // BLOQUE IV
  'IV.A El Peso': {
    opcion: 'IV.A El Peso',
    codigo: 'IV · A',
    subtitulo: 'Gravedad y raíz',
    imagenUrl: '/cartas/IV.A-peso.jpg',
    svg: (
      <svg viewBox="0 0 160 110" className="w-full h-full" fill="none" aria-hidden="true">
        <line x1="30" y1="86" x2="130" y2="86" stroke="#E2B48A" strokeWidth="2" />
        <rect x="52" y="48" width="56" height="34" rx="2" fill="#9E2A2B" fillOpacity="0.35" stroke="#C87D55" strokeWidth="1.8" />
        <path d="M80 20V44M73 37L80 44L87 37" stroke="#D4A373" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  'IV.B El Ritmo': {
    opcion: 'IV.B El Ritmo',
    codigo: 'IV · B',
    subtitulo: 'Cadencia viva',
    imagenUrl: '/cartas/IV.B-ritmo.jpg',
    svg: (
      <svg viewBox="0 0 160 110" className="w-full h-full" fill="none" aria-hidden="true">
        <path
          d="M22 55C32 30 44 30 54 55C64 80 76 80 86 55C96 30 108 30 118 55C126 74 134 74 138 55"
          stroke="#C87D55"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="54" cy="55" r="3" fill="#E2B48A" />
        <circle cx="86" cy="55" r="3" fill="#9E2A2B" />
        <circle cx="118" cy="55" r="3" fill="#E2B48A" />
      </svg>
    ),
  },
  'IV.C La Ausencia': {
    opcion: 'IV.C La Ausencia',
    codigo: 'IV · C',
    subtitulo: 'Silencio que habla',
    imagenUrl: '/cartas/IV.C-ausencia.jpg',
    svg: (
      <svg viewBox="0 0 160 110" className="w-full h-full" fill="none" aria-hidden="true">
        <circle cx="80" cy="55" r="30" stroke="#C87D55" strokeWidth="1.5" strokeDasharray="48 16 12 14" />
        <path d="M62 55H72M88 55H98" stroke="#D4A373" strokeWidth="1.4" strokeOpacity="0.7" />
        <circle cx="80" cy="55" r="2" fill="#9E2A2B" />
      </svg>
    ),
  },
  'IV.D El Espacio': {
    opcion: 'IV.D El Espacio',
    codigo: 'IV · D',
    subtitulo: 'Respiro y horizonte',
    imagenUrl: '/cartas/IV.D-espacio.jpg',
    svg: (
      <svg viewBox="0 0 160 110" className="w-full h-full" fill="none" aria-hidden="true">
        <line x1="22" y1="68" x2="138" y2="68" stroke="#C87D55" strokeWidth="1.4" />
        <circle cx="80" cy="45" r="14" stroke="#D4A373" strokeWidth="1.4" />
        <circle cx="80" cy="45" r="3" fill="#E2B48A" />
        <line x1="44" y1="80" x2="116" y2="80" stroke="#D4A373" strokeWidth="0.9" strokeOpacity="0.45" />
      </svg>
    ),
  },
};

export function obtenerCartaRitualVisual(
  opcion: string,
): CartaVisualConfig | undefined {
  const limpio = (opcion ?? '').trim();
  if (!limpio) return undefined;
  if (limpio in CARTAS_RITUAL_VISUALES) {
    return CARTAS_RITUAL_VISUALES[limpio];
  }
  const codigo = limpio.split(/\s+/)[0];
  if (!codigo) return undefined;
  return Object.values(CARTAS_RITUAL_VISUALES).find((cfg) =>
    cfg.opcion.startsWith(`${codigo} `),
  );
}

export interface CartaEdicionAutor {
  numero: string;
  titulo: string;
  bloque: string;
  imagenUrl: string;
  codigoSistema: string;
  nota?: string;
}

export const REVERSO_CARTA_URL = '/cartas/reverso.jpg';

export const CARTAS_EDICION_AUTOR: readonly CartaEdicionAutor[] = [
  { numero: '0', titulo: 'El Tratado', bloque: 'Apertura', imagenUrl: '/cartas/0-el-tratado.jpg', codigoSistema: 'Carta 0' },
  { numero: 'I', titulo: 'La Línea Recta', bloque: 'Bloque I', imagenUrl: '/cartas/I.A-linea-recta.jpg', codigoSistema: 'I.A' },
  { numero: 'II', titulo: 'La Mancha', bloque: 'Bloque I', imagenUrl: '/cartas/I.B-mancha.jpg', codigoSistema: 'I.B' },
  { numero: 'III', titulo: 'El Núcleo Orgánico', bloque: 'Bloque I', imagenUrl: '/cartas/I.C-nucleo-organico.jpg', codigoSistema: 'I.C' },
  { numero: 'IV', titulo: 'El Vacío', bloque: 'Bloque I', imagenUrl: '/cartas/I.D-vacio.jpg', codigoSistema: 'I.D' },
  { numero: 'V', titulo: 'El Umbral', bloque: 'Bloque II', imagenUrl: '/cartas/II.A-umbral.jpg', codigoSistema: 'II.A' },
  { numero: 'VI', titulo: 'El Escudo', bloque: 'Bloque II', imagenUrl: '/cartas/II.B-escudo.jpg', codigoSistema: 'II.B' },
  { numero: 'VII', titulo: 'El Espejo', bloque: 'Bloque II', imagenUrl: '/cartas/II.C-espejo.jpg', codigoSistema: 'II.C' },
  { numero: 'VIII', titulo: 'El Eje', bloque: 'Bloque II', imagenUrl: '/cartas/II.D-eje.jpg', codigoSistema: 'II.D' },
  { numero: 'IX', titulo: 'La Escala', bloque: 'Bloque III', imagenUrl: '/cartas/III.A-escala-grande.jpg', codigoSistema: 'III.A' },
  { numero: 'X', titulo: 'El Camino', bloque: 'Bloque III', imagenUrl: '/cartas/III.C-camino.jpg', codigoSistema: 'III.C' },
  { numero: 'XI', titulo: 'Fragmentado', bloque: 'Bloque III', imagenUrl: '/cartas/III.D-fragmentado.jpg', codigoSistema: 'III.D' },
  { numero: 'XII', titulo: 'El Tiempo', bloque: 'Bloque III', imagenUrl: '/cartas/III.B-escala-pequeno.jpg', codigoSistema: 'III.B', nota: 'Carta oficial asignada al espacio III.B La Contracción del motor de arquetipos.' },
  { numero: 'XIII', titulo: 'El Peso', bloque: 'Bloque IV', imagenUrl: '/cartas/IV.A-peso.jpg', codigoSistema: 'IV.A' },
  { numero: 'XIV', titulo: 'El Ritmo', bloque: 'Bloque IV', imagenUrl: '/cartas/IV.B-ritmo.jpg', codigoSistema: 'IV.B' },
  { numero: 'XV', titulo: 'La Ausencia', bloque: 'Bloque IV', imagenUrl: '/cartas/IV.C-ausencia.jpg', codigoSistema: 'IV.C' },
  { numero: 'XVI', titulo: 'El Espacio', bloque: 'Bloque IV', imagenUrl: '/cartas/IV.D-espacio.jpg', codigoSistema: 'IV.D' },
  { numero: 'XVII', titulo: 'El Detalle', bloque: 'Bloque V', imagenUrl: '/cartas/V.A-el-detalle.jpg', codigoSistema: 'Detalle_V' },
  { numero: 'XVIII', titulo: 'El Origen', bloque: 'Bloque V', imagenUrl: '/cartas/V.B-el-origen.jpg', codigoSistema: 'Origen_V' },
  { numero: 'XIX', titulo: 'La Transformación', bloque: 'Bloque V', imagenUrl: '/cartas/V.C-la-transformacion.jpg', codigoSistema: 'Transformación_V' },
  { numero: 'XX', titulo: 'El Nombre', bloque: 'Bloque V', imagenUrl: '/cartas/V.D-el-nombre.jpg', codigoSistema: 'Nombre_V' },
] as const;

export const CartaRitualVisual: React.FC<{
  opcion: string;
  seleccionado?: boolean;
  compacto?: boolean;
  className?: string;
  revelada?: boolean;
  delayVolteoMs?: number;
}> = ({
  opcion,
  seleccionado = false,
  compacto = false,
  className,
  revelada = true,
  delayVolteoMs = 0,
}) => {
  const cfg = obtenerCartaRitualVisual(opcion);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [cfg?.imagenUrl]);

  if (!cfg) return null;

  const mostrarFotoReal = Boolean(cfg.imagenUrl) && !imgError;

  const contenedorClase =
    className ??
    (mostrarFotoReal
      ? compacto
        ? 'w-full max-w-[144px] mx-auto aspect-[385/600]'
        : 'w-full aspect-[385/600]'
      : compacto
        ? 'w-full h-24'
        : 'w-full h-24 sm:h-36');

  if (!mostrarFotoReal) {
    return (
      <div
        className={`relative overflow-hidden rounded-[6px] border transition-colors ${contenedorClase} ${
          seleccionado
            ? 'border-[var(--color-cobre)] bg-[var(--color-fondo-oscuro)]'
            : 'border-[var(--color-borde)]/50 bg-[var(--color-fondo-oscuro)]'
        }`}
      >
        <div className="w-full h-full flex items-center justify-center p-2">
          {cfg.svg}
        </div>
        <span className="absolute top-2 left-2.5 px-1.5 py-0.5 rounded-[2px] bg-[var(--color-fondo-oscuro)]/85 border border-[var(--color-borde)]/55 font-mono text-[10px] tracking-widest text-[var(--color-acento)] uppercase">
          {cfg.codigo}
        </span>
        <span className="absolute bottom-2 right-2.5 px-1.5 py-0.5 rounded-[2px] bg-[var(--color-fondo-oscuro)]/75 text-[10px] font-medium tracking-wider uppercase text-[var(--color-texto-claro-suave)]/95">
          {cfg.subtitulo}
        </span>
      </div>
    );
  }

  return (
    <div className={`carta0-scene relative ${contenedorClase}`}>
      <div
        style={{
          transformStyle: 'preserve-3d',
          transform: revelada ? 'rotateY(180deg)' : 'rotateY(0deg)',
          transition: `transform 1.35s cubic-bezier(0.22, 1, 0.36, 1) ${delayVolteoMs}ms`,
        }}
        className="relative w-full h-full"
      >
        {/* Reverso oficial DINKY (escalado exactamente a la relación 385:600 sin alterar ni recortar el arte) */}
        <div
          className={`carta0-face absolute inset-0 overflow-hidden rounded-[6px] border transition-colors shadow-[0_6px_16px_rgba(24,24,24,0.2)] ${
            seleccionado ? 'border-[var(--color-acento-secundario)]' : 'border-[var(--color-tinta-acento-claro)]/50'
          }`}
        >
          <img
            src={REVERSO_CARTA_URL}
            alt={`Reverso de carta ${BRAND_CONFIG.nombreCorto}`}
            className="w-full h-full object-fill block"
          />
        </div>

        {/* Anverso ilustrado sin marcos negros */}
        <div
          className={`carta0-face carta0-face-front absolute inset-0 overflow-hidden rounded-[6px] border transition-colors shadow-[0_6px_16px_rgba(24,24,24,0.22)] ${
            seleccionado ? 'border-[var(--color-acento-secundario)]' : 'border-[var(--color-tinta-acento-claro)]/45'
          }`}
        >
          <img
            src={cfg.imagenUrl}
            alt={`Carta ${cfg.opcion}: ${cfg.subtitulo}`}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover block"
          />
        </div>
      </div>
    </div>
  );
};

export const CartaRitualOpcion: React.FC<{
  opcion: string;
  descripcion?: string;
  seleccionado?: boolean;
  indicadorSuperior?: string;
  pieContenido?: React.ReactNode;
  revelada?: boolean;
  delayVolteoMs?: number;
  compactoMovil?: boolean;
  children?: React.ReactNode;
}> = ({
  opcion,
  descripcion,
  seleccionado = false,
  indicadorSuperior,
  pieContenido,
  revelada = true,
  delayVolteoMs = 0,
  compactoMovil = false,
  children,
}) => {
  return (
    <div
      className={`w-full h-full flex flex-col justify-between text-left border rounded-[8px] ${
        compactoMovil ? 'p-1.5 sm:p-3.5 gap-1 sm:gap-3' : 'p-2.5 sm:p-3.5 gap-2 sm:gap-3'
      } transition-shadow select-none min-w-0 ${
        seleccionado
          ? 'border-[var(--color-acento-secundario)] bg-white text-[var(--color-texto-oscuro)] shadow-[0_14px_28px_rgba(158,42,43,0.24),0_0_20px_rgba(212,163,115,0.36)]'
          : 'border-[var(--color-tinta-acento-claro)]/35 bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro-suave)] shadow-[0_4px_10px_rgba(24,24,24,0.14)] hover:border-[var(--color-cobre)] hover:text-[var(--color-texto-oscuro)] hover:shadow-[0_10px_24px_rgba(200,125,85,0.28)]'
      }`}
    >
      <div className={`${compactoMovil ? 'space-y-1 sm:space-y-3' : 'space-y-2 sm:space-y-3'} min-w-0`}>
        {indicadorSuperior && (
          <div
            className={`flex flex-wrap items-center justify-between gap-x-1.5 gap-y-0.5 ${
              compactoMovil ? 'text-[9px] sm:text-[10px]' : 'text-[10px]'
            } font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)] leading-tight`}
          >
            <span>{indicadorSuperior}</span>
            {seleccionado && (
              <span className="text-[var(--color-acento-secundario)] font-semibold shrink-0">
                Elegida
              </span>
            )}
          </div>
        )}

        <div className="flex justify-center">
          <CartaRitualVisual
            opcion={opcion}
            seleccionado={seleccionado}
            revelada={revelada}
            delayVolteoMs={delayVolteoMs}
            className={
              compactoMovil
                ? 'h-[clamp(80px,14dvh,120px)] sm:h-auto w-auto sm:w-full max-w-full shrink-0 mx-auto aspect-[385/600]'
                : 'w-full max-w-[132px] sm:max-w-none mx-auto aspect-[385/600]'
            }
          />
        </div>

        <div
          style={{
            opacity: revelada ? 1 : 0.14,
            transition: `opacity 0.85s ease ${delayVolteoMs + 520}ms`,
          }}
          className={compactoMovil ? 'space-y-0.5 sm:space-y-1' : 'space-y-1'}
        >
          <div className="flex items-start justify-between gap-1.5">
            <span
              className={`font-display font-bold uppercase tracking-wide ${
                compactoMovil ? 'text-[10.5px] sm:text-sm leading-tight sm:leading-snug' : 'text-xs sm:text-sm leading-snug'
              } text-[var(--color-texto-oscuro)]`}
            >
              {opcion}
            </span>
            {!indicadorSuperior && seleccionado && (
              <span
                className={`${
                  compactoMovil ? 'text-[9px] sm:text-[10px]' : 'text-[10px]'
                } font-heading uppercase tracking-wider text-[var(--color-acento-secundario)] font-semibold shrink-0`}
              >
                Elegida
              </span>
            )}
          </div>
          {descripcion && (
            <p
              className={`${
                compactoMovil
                  ? 'text-[9.5px] sm:text-xs leading-[1.24] sm:leading-relaxed'
                  : 'text-[11px] sm:text-xs leading-snug sm:leading-relaxed'
              } text-[var(--color-texto-oscuro-suave)] break-words`}
            >
              {descripcion}
            </p>
          )}
        </div>
      </div>

      {(pieContenido || children) && (
        <div
          style={{
            opacity: revelada ? 1 : 0.14,
            transition: `opacity 0.85s ease ${delayVolteoMs + 600}ms`,
          }}
          className={`${
            compactoMovil ? 'pt-1 sm:pt-2 text-[9.5px] sm:text-[11px]' : 'pt-1.5 sm:pt-2 text-[10px] sm:text-[11px]'
          } border-t border-[var(--color-texto-oscuro)]/10 text-[var(--color-texto-oscuro-suave)] leading-tight`}
        >
          {pieContenido}
          {children}
        </div>
      )}
    </div>
  );
};

export interface IlustracionArquetipoConfig {
  arquetipo: string;
  estiloVisual: string;
  imagenUrl: string;
  alt: string;
  descripcionCorta: string;
}

export const ILUSTRACIONES_ARQUETIPOS: Record<string, IlustracionArquetipoConfig> = {
  Estructuralista: {
    arquetipo: 'Estructuralista',
    estiloVisual: 'Línea fina · Geométrico',
    imagenUrl: '/arquetipos/estructuralista.jpg',
    alt: 'Ilustración a tinta fina y geometría sagrada del arquetipo Estructuralista',
    descripcionCorta: 'Poliedro, brújula y retícula arquitectónica en trazo fino.',
  },
  Alquimista: {
    arquetipo: 'Alquimista',
    estiloVisual: 'Orgánico · Fluido',
    imagenUrl: '/arquetipos/alquimista.jpg',
    alt: 'Ilustración orgánica a tinta fluida del arquetipo Alquimista',
    descripcionCorta: 'Metamorfosis botánica en tinta fluida y media luna.',
  },
  Centinela: {
    arquetipo: 'Centinela',
    estiloVisual: 'Blackwork · Alto contraste',
    imagenUrl: '/arquetipos/centinela.jpg',
    alt: 'Ilustración blackwork de alto contraste del arquetipo Centinela',
    descripcionCorta: 'Búho vigilante y escudo con ojo en blackwork saturado.',
  },
  'Nómada': {
    arquetipo: 'Nómada',
    estiloVisual: 'Línea fina · Espacios abiertos',
    imagenUrl: '/arquetipos/nomada.jpg',
    alt: 'Ilustración minimalista a tinta fina del arquetipo Nómada',
    descripcionCorta: 'Horizonte abierto, golondrina en vuelo y estrella cardinal.',
  },
  Ancla: {
    arquetipo: 'Ancla',
    estiloVisual: 'Símbolo · Línea fina',
    imagenUrl: '/arquetipos/ancla.jpg',
    alt: 'Ilustración simbólica a tinta fina del arquetipo Ancla',
    descripcionCorta: 'Ancla clásica entrelazada con olivo en puntillismo fino.',
  },
  Observador: {
    arquetipo: 'Observador',
    estiloVisual: 'Flash clásico · Dotwork',
    imagenUrl: '/arquetipos/observador.jpg',
    alt: 'Ilustración flash clásica a tinta y puntillismo del arquetipo Observador',
    descripcionCorta: 'Reloj de arena y ojo sereno en estilo flash con dotwork.',
  },
};

export function obtenerIlustracionArquetipo(
  arquetipo: string,
): IlustracionArquetipoConfig | undefined {
  const limpio = (arquetipo ?? '').trim();
  if (!limpio) return undefined;
  return ILUSTRACIONES_ARQUETIPOS[limpio];
}

export const ArquetipoIlustracion: React.FC<{
  arquetipo: string;
  className?: string;
}> = ({ arquetipo, className = '' }) => {
  const cfg = obtenerIlustracionArquetipo(arquetipo);
  const [errorCarga, setErrorCarga] = useState(false);

  useEffect(() => {
    setErrorCarga(false);
  }, [cfg?.imagenUrl]);

  if (!cfg || errorCarga) {
    return (
      <div
        className={`relative aspect-[3/4] w-full rounded-[4px] border border-[var(--color-acento)]/40 bg-[var(--color-papel-crema)] text-[var(--color-texto-oscuro)] flex flex-col items-center justify-center p-6 text-center gap-3 ${className}`}
      >
        <svg viewBox="0 0 80 80" className="w-16 h-16 stroke-[var(--color-texto-oscuro)]/80" fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="28" strokeWidth="1.2" />
          <polygon points="40,14 64,40 40,66 16,40" strokeWidth="1.2" />
          <circle cx="40" cy="40" r="4" fill="#9E2A2B" stroke="none" />
        </svg>
        <div className="space-y-1">
          <div className="font-display text-lg font-bold uppercase tracking-wide">
            {arquetipo}
          </div>
          {cfg && (
            <div className="text-xs text-[var(--color-texto-oscuro-suave)]">{cfg.estiloVisual}</div>
          )}
        </div>
      </div>
    );
  }

  return (
    <figure className={`space-y-2.5 ${className}`}>
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[4px] border border-[var(--color-acento)]/45 bg-[var(--color-papel-crema)] shadow-[0_14px_30px_rgba(0,0,0,0.45)]">
        <img
          src={cfg.imagenUrl}
          alt={cfg.alt}
          referrerPolicy="no-referrer"
          onError={() => setErrorCarga(true)}
          className="w-full h-full object-cover block"
        />
      </div>
      <figcaption className="text-[11px] text-[var(--color-texto-claro-suave)] leading-snug text-center">
        <span className="text-[var(--color-acento)] font-medium">{cfg.estiloVisual}</span>
        <span aria-hidden="true"> · </span>
        <span>{cfg.descripcionCorta}</span>
      </figcaption>
    </figure>
  );
};
