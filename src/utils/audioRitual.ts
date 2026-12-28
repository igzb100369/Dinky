export type TipoEfectoAudio =
  | 'card-flip'
  | 'match-strike'
  | 'select'
  | 'whoosh'
  | 'pencil'
  | 'reveal'
  | 'error'
  | 'coil-machine'
  | 'papyrus-write'
  | 'wax-seal'
  | 'portal-chime';

export type TipoNotificacionSonora =
  | 'agendado'
  | 'arquetipo_agenda'
  | 'recordatorio'
  | 'arquetipo_listo'
  | 'sello';

const SONIDO_STORAGE_KEY = 'dinky_sonido_habilitado_v1';

let audioCtx: AudioContext | null = null;
let noiseBufferCache: AudioBuffer | null = null;
let audioDesbloqueado = false;

export function prefiereMovimientoReducido(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function estaSonidoHabilitado(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const val = window.localStorage.getItem(SONIDO_STORAGE_KEY);
    if (val === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function setSonidoHabilitado(habilitado: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SONIDO_STORAGE_KEY, String(habilitado));
  } catch {
    // Ignorar si el almacenamiento local está bloqueado.
  }
}

function obtenerAudioContextClass(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & {
    webkitAudioContext?: typeof AudioContext;
  };
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

function tieneActivacionUsuario(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = (navigator as Navigator & {
    userActivation?: { hasBeenActive?: boolean; isActive?: boolean };
  }).userActivation;
  if (!ua) return true;
  return Boolean(ua.isActive || ua.hasBeenActive);
}

function asegurarContexto(ignorarReducedMotion = false): AudioContext | null {
  if (!ignorarReducedMotion && prefiereMovimientoReducido()) return null;
  if (!audioDesbloqueado) return null;
  if (!tieneActivacionUsuario()) return null;
  const AudioCtx = obtenerAudioContextClass();
  if (!AudioCtx) return null;
  try {
    if (!audioCtx) {
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {
        // Ignorar bloqueos del navegador al reanudar audio.
      });
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function obtenerNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (
    noiseBufferCache &&
    noiseBufferCache.sampleRate === ctx.sampleRate &&
    noiseBufferCache.length >= Math.floor(ctx.sampleRate * 1.1)
  ) {
    return noiseBufferCache;
  }
  const duracionSeg = 1.1;
  const length = Math.floor(ctx.sampleRate * duracionSeg);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBufferCache = buffer;
  return buffer;
}

/**
 * Desbloquea el AudioContext tras interacción explícita del usuario
 * (política de autoplay del navegador).
 */
export function habilitarAudioRitual(): boolean {
  audioDesbloqueado = true;
  if (!estaSonidoHabilitado()) return false;
  return asegurarContexto(true) !== null;
}

/**
 * Desbloquea suavemente el audio en el primer clic/tecla del usuario dentro del portal.
 */
export function desbloquearAudioInteraccion(): void {
  if (audioDesbloqueado) return;
  audioDesbloqueado = true;
  if (estaSonidoHabilitado()) {
    asegurarContexto(true);
  }
}

function reproducirRuidoFiltrado(
  ctx: AudioContext,
  opts: {
    duracionSeg: number;
    freqInicio: number;
    freqPico: number;
    freqFin: number;
    q: number;
    volumen: number;
    tipoFiltro?: BiquadFilterType;
    ataqueSeg?: number;
    inicioOffsetSeg?: number;
    bufferOffsetSeg?: number;
  },
): void {
  const now = ctx.currentTime + (opts.inicioOffsetSeg ?? 0);
  const dur = opts.duracionSeg;
  const ataque = Math.min(opts.ataqueSeg ?? dur * 0.25, dur * 0.6);

  const src = ctx.createBufferSource();
  src.buffer = obtenerNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = opts.tipoFiltro ?? 'bandpass';
  filter.Q.setValueAtTime(opts.q, now);
  filter.frequency.setValueAtTime(Math.max(40, opts.freqInicio), now);
  filter.frequency.exponentialRampToValueAtTime(
    Math.max(40, opts.freqPico),
    now + ataque,
  );
  filter.frequency.exponentialRampToValueAtTime(
    Math.max(40, opts.freqFin),
    now + dur,
  );

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(opts.volumen, now + ataque);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  const offset = Math.min(
    opts.bufferOffsetSeg ?? 0,
    Math.max(0, src.buffer.duration - dur - 0.05),
  );
  src.start(now, offset, Math.min(dur + 0.02, src.buffer.duration - offset));
  src.stop(now + dur + 0.02);
}

/**
 * Síntesis de sonido corto de máquina de bobina de tatuar (~0.62s).
 * Combina zumbido electromagnético (~112Hz), armónico metálico,
 * sutil chispa de encendido y liberación de resorte.
 */
function reproducirMaquinaBobina(ctx: AudioContext): void {
  const now = ctx.currentTime;
  const dur = 0.62;

  // Bus maestro filtrado para calidez realista (evita estridencia)
  const masterFilter = ctx.createBiquadFilter();
  masterFilter.type = 'bandpass';
  masterFilter.frequency.setValueAtTime(760, now);
  masterFilter.frequency.linearRampToValueAtTime(1080, now + 0.08);
  masterFilter.frequency.linearRampToValueAtTime(880, now + 0.48);
  masterFilter.frequency.exponentialRampToValueAtTime(520, now + dur);
  masterFilter.Q.setValueAtTime(0.75, now);

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.linearRampToValueAtTime(0.11, now + 0.025);
  masterGain.gain.setValueAtTime(0.095, now + 0.09);
  masterGain.gain.linearRampToValueAtTime(0.085, now + 0.46);
  masterGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  // Oscilador principal (bobina clásica ~112Hz)
  const oscMain = ctx.createOscillator();
  oscMain.type = 'sawtooth';
  oscMain.frequency.setValueAtTime(104, now);
  oscMain.frequency.linearRampToValueAtTime(118, now + 0.06);
  oscMain.frequency.linearRampToValueAtTime(112, now + 0.46);
  oscMain.frequency.exponentialRampToValueAtTime(92, now + dur);

  // Oscilador secundario (golpe de fleje / armadura)
  const oscHarm = ctx.createOscillator();
  oscHarm.type = 'square';
  oscHarm.frequency.setValueAtTime(208, now);
  oscHarm.frequency.linearRampToValueAtTime(236, now + 0.06);
  oscHarm.frequency.linearRampToValueAtTime(224, now + 0.46);
  oscHarm.frequency.exponentialRampToValueAtTime(184, now + dur);

  const harmGain = ctx.createGain();
  harmGain.gain.setValueAtTime(0.32, now);

  // Vibrato sutil de bobina real (flutter rápido ~28Hz)
  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(28, now);
  const lfoGain = ctx.createGain();
  lfoGain.gain.setValueAtTime(0.022, now);
  lfo.connect(lfoGain);
  lfoGain.connect(masterGain.gain);

  oscMain.connect(masterFilter);
  oscHarm.connect(harmGain);
  harmGain.connect(masterFilter);
  masterFilter.connect(masterGain);
  masterGain.connect(ctx.destination);

  oscMain.start(now);
  oscHarm.start(now);
  lfo.start(now);
  oscMain.stop(now + dur + 0.02);
  oscHarm.stop(now + dur + 0.02);
  lfo.stop(now + dur + 0.02);

  // Zumbido sutil de fricción metálica / aguja
  reproducirRuidoFiltrado(ctx, {
    duracionSeg: 0.54,
    freqInicio: 1800,
    freqPico: 2400,
    freqFin: 1400,
    q: 1.6,
    volumen: 0.028,
    ataqueSeg: 0.04,
    inicioOffsetSeg: 0.01,
  });

  // Clic de contacto inicial (pedal/interruptor)
  reproducirRuidoFiltrado(ctx, {
    duracionSeg: 0.018,
    freqInicio: 2900,
    freqPico: 3800,
    freqFin: 1600,
    q: 2.2,
    volumen: 0.09,
    tipoFiltro: 'highpass',
    ataqueSeg: 0.002,
  });
}

/**
 * Síntesis de pluma escribiendo sobre papiro (~0.98s).
 * Cadena orgánica de trazos suaves con roce de papel antiguo y punto final.
 */
function reproducirEscrituraPapiro(ctx: AudioContext): void {
  // Base sutil de roce de pergamino
  reproducirRuidoFiltrado(ctx, {
    duracionSeg: 0.96,
    freqInicio: 620,
    freqPico: 860,
    freqFin: 540,
    q: 0.85,
    volumen: 0.018,
    ataqueSeg: 0.14,
    bufferOffsetSeg: 0.05,
  });

  // Trazos de pluma (ritmo caligráfico)
  const trazos = [
    { offset: 0.02, dur: 0.13, f0: 1950, fp: 3100, f1: 2150, q: 3.1, vol: 0.068, bo: 0.02 },
    { offset: 0.19, dur: 0.11, f0: 2300, fp: 3500, f1: 2400, q: 3.6, vol: 0.056, bo: 0.18 },
    { offset: 0.34, dur: 0.15, f0: 1850, fp: 2950, f1: 2050, q: 2.9, vol: 0.072, bo: 0.35 },
    { offset: 0.54, dur: 0.12, f0: 2400, fp: 3650, f1: 2250, q: 3.8, vol: 0.054, bo: 0.52 },
    { offset: 0.71, dur: 0.14, f0: 2050, fp: 3250, f1: 1880, q: 3.2, vol: 0.062, bo: 0.68 },
  ];

  for (const t of trazos) {
    reproducirRuidoFiltrado(ctx, {
      duracionSeg: t.dur,
      freqInicio: t.f0,
      freqPico: t.fp,
      freqFin: t.f1,
      q: t.q,
      volumen: t.vol,
      ataqueSeg: Math.min(0.028, t.dur * 0.28),
      inicioOffsetSeg: t.offset,
      bufferOffsetSeg: t.bo,
    });
  }

  // Punto suave al final del trazo sobre madera
  const now = ctx.currentTime + 0.89;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(190, now);
  osc.frequency.exponentialRampToValueAtTime(85, now + 0.07);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.045, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.09);
}

/**
 * Golpe cálido de sello de lacre sobre papiro (~0.26s).
 */
function reproducirSelloLacre(ctx: AudioContext): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(155, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + 0.17);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.14, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.24);

  reproducirRuidoFiltrado(ctx, {
    duracionSeg: 0.12,
    freqInicio: 1100,
    freqPico: 1800,
    freqFin: 760,
    q: 1.5,
    volumen: 0.055,
    ataqueSeg: 0.015,
  });
}

/**
 * Campana sutil de bronce para avisos generales (~0.55s).
 */
function reproducirCampanaPortal(ctx: AudioContext): void {
  const now = ctx.currentTime;
  const freqs = [
    { f: 523.25, v: 0.075, d: 0.55 },
    { f: 783.99, v: 0.04, d: 0.42 },
  ];
  for (const { f, v, d } of freqs) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(v, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + d);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + d + 0.02);
  }
}

/**
 * Reproduce un efecto puntual sintetizado con Web Audio API.
 */
export function reproducirEfecto(
  tipo: TipoEfectoAudio,
  opts?: { forzar?: boolean },
): void {
  const forzar = Boolean(opts?.forzar);
  if (forzar) {
    audioDesbloqueado = true;
  } else {
    if (!audioDesbloqueado || !estaSonidoHabilitado() || prefiereMovimientoReducido()) {
      return;
    }
  }

  const ctx = asegurarContexto(forzar);
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    if (tipo === 'coil-machine') {
      reproducirMaquinaBobina(ctx);
      return;
    }

    if (tipo === 'papyrus-write') {
      reproducirEscrituraPapiro(ctx);
      return;
    }

    if (tipo === 'wax-seal') {
      reproducirSelloLacre(ctx);
      return;
    }

    if (tipo === 'portal-chime') {
      reproducirCampanaPortal(ctx);
      return;
    }

    if (tipo === 'card-flip') {
      reproducirRuidoFiltrado(ctx, {
        duracionSeg: 0.2,
        freqInicio: 480,
        freqPico: 2100,
        freqFin: 860,
        q: 1.4,
        volumen: 0.14,
        ataqueSeg: 0.04,
      });
      return;
    }

    if (tipo === 'match-strike') {
      reproducirRuidoFiltrado(ctx, {
        duracionSeg: 0.018,
        freqInicio: 3400,
        freqPico: 4200,
        freqFin: 1800,
        q: 2.2,
        volumen: 0.18,
        tipoFiltro: 'highpass',
        ataqueSeg: 0.003,
      });
      reproducirRuidoFiltrado(ctx, {
        duracionSeg: 0.1,
        freqInicio: 1500,
        freqPico: 3200,
        freqFin: 1100,
        q: 1.1,
        volumen: 0.11,
        ataqueSeg: 0.02,
        inicioOffsetSeg: 0.01,
      });
      return;
    }

    if (tipo === 'select') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
      return;
    }

    if (tipo === 'whoosh') {
      reproducirRuidoFiltrado(ctx, {
        duracionSeg: 0.3,
        freqInicio: 320,
        freqPico: 1200,
        freqFin: 420,
        q: 0.9,
        volumen: 0.095,
        ataqueSeg: 0.09,
      });
      return;
    }

    if (tipo === 'pencil') {
      reproducirRuidoFiltrado(ctx, {
        duracionSeg: 0.08,
        freqInicio: 2300,
        freqPico: 3100,
        freqFin: 2100,
        q: 2.5,
        volumen: 0.065,
        ataqueSeg: 0.012,
      });
      reproducirRuidoFiltrado(ctx, {
        duracionSeg: 0.11,
        freqInicio: 2600,
        freqPico: 3400,
        freqFin: 2000,
        q: 2.7,
        volumen: 0.055,
        ataqueSeg: 0.018,
        inicioOffsetSeg: 0.09,
      });
      return;
    }

    if (tipo === 'reveal') {
      const oscBase = ctx.createOscillator();
      const oscArm = ctx.createOscillator();
      const gainBase = ctx.createGain();
      const gainArm = ctx.createGain();

      oscBase.type = 'sine';
      oscArm.type = 'sine';
      oscBase.frequency.setValueAtTime(440, now);
      oscArm.frequency.setValueAtTime(880, now);

      gainBase.gain.setValueAtTime(0.0001, now);
      gainBase.gain.linearRampToValueAtTime(0.11, now + 0.012);
      gainBase.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

      gainArm.gain.setValueAtTime(0.0001, now);
      gainArm.gain.linearRampToValueAtTime(0.05, now + 0.008);
      gainArm.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);

      oscBase.connect(gainBase);
      oscArm.connect(gainArm);
      gainBase.connect(ctx.destination);
      gainArm.connect(ctx.destination);

      oscBase.start(now);
      oscArm.start(now);
      oscBase.stop(now + 0.88);
      oscArm.stop(now + 0.88);
      return;
    }

    if (tipo === 'error') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.1);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    }
  } catch {
    // Silenciar errores de síntesis para no interrumpir la experiencia.
  }
}

/**
 * Enruta notificaciones clave al sonido característico de DINKY:
 * - Agendado directo / recordatorio -> máquina de bobina de tatuar.
 * - Arquetipo + agenda / cédula lista -> escritura en papiro (+ sello opcional).
 */
export function reproducirNotificacionSonora(
  tipo: TipoNotificacionSonora,
  opts?: { forzar?: boolean },
): void {
  if (tipo === 'agendado' || tipo === 'recordatorio') {
    reproducirEfecto('coil-machine', opts);
    return;
  }
  if (tipo === 'arquetipo_agenda' || tipo === 'arquetipo_listo') {
    reproducirEfecto('papyrus-write', opts);
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        reproducirEfecto('wax-seal', opts);
      }, 940);
    }
    return;
  }
  reproducirEfecto('wax-seal', opts);
}
