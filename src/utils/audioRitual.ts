export type TipoEfectoAudio =
  | 'card-flip'
  | 'match-strike'
  | 'select'
  | 'whoosh'
  | 'pencil'
  | 'reveal'
  | 'error';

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

function obtenerAudioContextClass(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & {
    webkitAudioContext?: typeof AudioContext;
  };
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

function asegurarContexto(): AudioContext | null {
  if (prefiereMovimientoReducido() || !audioDesbloqueado) return null;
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
    noiseBufferCache.length >= Math.floor(ctx.sampleRate * 0.5)
  ) {
    return noiseBufferCache;
  }
  const duracionSeg = 0.5;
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
 * Desbloquea el AudioContext únicamente tras la interacción explícita
 * del usuario en "Comenzar el ritual" (política de autoplay del navegador).
 */
export function habilitarAudioRitual(): boolean {
  if (prefiereMovimientoReducido()) return false;
  audioDesbloqueado = true;
  return asegurarContexto() !== null;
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
  filter.frequency.setValueAtTime(opts.freqInicio, now);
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

  src.start(now, 0, Math.min(dur + 0.02, src.buffer.duration));
  src.stop(now + dur + 0.02);
}

/**
 * Reproduce un efecto puntual sintetizado con Web Audio API.
 * No hace nada si el usuario no ha pulsado "Comenzar el ritual"
 * o si tiene activo prefers-reduced-motion.
 */
export function reproducirEfecto(tipo: TipoEfectoAudio): void {
  if (!audioDesbloqueado || prefiereMovimientoReducido()) return;
  const ctx = asegurarContexto();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    if (tipo === 'card-flip') {
      // "whoosh" corto de carta girando (ruido filtrado, 200ms)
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
      // "clic" seco + "whoosh" breve (100ms)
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
      // "tick" suave (oscilador 800Hz, 50ms)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
      return;
    }

    if (tipo === 'whoosh') {
      // "whoosh" suave de transición entre bloques (ruido filtrado, 300ms)
      reproducirRuidoFiltrado(ctx, {
        duracionSeg: 0.3,
        freqInicio: 320,
        freqPico: 1200,
        freqFin: 420,
        q: 0.9,
        volumen: 0.1,
        ataqueSeg: 0.09,
      });
      return;
    }

    if (tipo === 'pencil') {
      // "raspado" suave de lápiz sobre papel (ruido filtrado, 200ms)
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
      // "campana" (osciladores 440Hz + 880Hz, 800ms)
      const oscBase = ctx.createOscillator();
      const oscArm = ctx.createOscillator();
      const gainBase = ctx.createGain();
      const gainArm = ctx.createGain();

      oscBase.type = 'sine';
      oscArm.type = 'sine';
      oscBase.frequency.setValueAtTime(440, now);
      oscArm.frequency.setValueAtTime(880, now);

      gainBase.gain.setValueAtTime(0.0001, now);
      gainBase.gain.linearRampToValueAtTime(0.12, now + 0.012);
      gainBase.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);

      gainArm.gain.setValueAtTime(0.0001, now);
      gainArm.gain.linearRampToValueAtTime(0.055, now + 0.008);
      gainArm.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

      oscBase.connect(gainBase);
      oscArm.connect(gainArm);
      gainBase.connect(ctx.destination);
      gainArm.connect(ctx.destination);

      oscBase.start(now);
      oscArm.start(now);
      oscBase.stop(now + 0.82);
      oscArm.stop(now + 0.82);
      return;
    }

    if (tipo === 'error') {
      // "tic" seco (oscilador 200Hz, 100ms)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.1);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    }
  } catch {
    // Silenciar errores de síntesis para no interrumpir el ritual.
  }
}
