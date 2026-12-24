import {
  type CapturaInvitado,
  type HorarioArtista,
  type Sesion,
  type TurnoTrabajo,
} from '../types/dinky';
import { extraerIdEnvioDeNotas } from './invitacionExport';

export interface ResumenMonitoreoOrigen {
  /** Total de personas que entraron por enlace de invitación (capturas registradas en la app). */
  entraronEnlace: number;
  /** Personas que completaron el test de arquetipo por enlace (sin doble conteo). */
  arquetipoPorEnlace: number;
  /** Personas que agendaron o solicitaron cita por enlace (sin doble conteo). */
  agendadoPorEnlace: number;
  /** Personas atendidas presencialmente que realizaron el test de arquetipo. */
  arquetipoPresencial: number;
  /** Personas agendadas de forma presencial (sin vínculo a enlace de invitación). */
  agendadoPresencial: number;
  /** Sesiones presenciales canceladas (para transparencia del conteo). */
  canceladasPresencial: number;
  /** Total combinado de arquetipos (enlace + presencial). */
  totalArquetipos: number;
  /** Total combinado de agendamientos (enlace + presencial). */
  totalAgendados: number;
  /** Porcentaje de visitantes del enlace que completaron arquetipo. */
  tasaArquetipoEnlacePct: number;
  /** Porcentaje de visitantes del enlace que solicitaron/agendaron cita. */
  tasaCitaEnlacePct: number;
  /** Porcentaje de sesiones de arquetipo provenientes del enlace. */
  participacionArquetipoEnlacePct: number;
  /** Porcentaje de agendamientos provenientes del enlace. */
  participacionCitaEnlacePct: number;
  /** Capturas aún no importadas como sesión oficial. */
  capturasPendientes: number;
}

export interface PromediosTrabajo {
  totalMinutos: number;
  totalHoras: number;
  cantidadTurnos: number;
  visitantesPorHora: number | null;
  arquetiposPorTurno: number | null;
  citasPorTurno: number | null;
  visitantesPorTurno: number | null;
}

export interface EstadoHorarioActual {
  enTurno: boolean;
  diaHoyIdx: number; // 0 = Lunes .. 6 = Domingo
  diaHoyActivo: boolean;
  minutosAhora: number;
  minutosInicio: number;
  minutosFin: number;
  cruzaMedianoche: boolean;
}

export function esArquetipoDefinido(valor?: string | null): boolean {
  const limpio = (valor ?? '').trim();
  return Boolean(limpio && limpio.toLowerCase() !== 'no definido');
}

export function esSesionDeEnlace(sesion: Sesion): boolean {
  const codigo = (sesion.Invitacion_codigo ?? '').trim();
  if (codigo) return true;
  const refEnvio = extraerIdEnvioDeNotas(sesion.Notas_sesión);
  return Boolean(refEnvio);
}

/**
 * Calcula métricas separadas entre personas provenientes del enlace de invitación
 * y personas atendidas de manera presencial, evitando doble conteo cuando una
 * captura ya fue importada como sesión oficial.
 */
export function calcularMonitoreoOrigen(params: {
  sesiones: Sesion[];
  capturas: CapturaInvitado[];
}): ResumenMonitoreoOrigen {
  const { sesiones, capturas } = params;

  const sesionesIdsVinculadas = new Set<string>();
  const enviosVinculados = new Set<string>();

  let entraronEnlace = 0;
  let arquetipoPorEnlace = 0;
  let agendadoPorEnlace = 0;
  let capturasPendientes = 0;

  for (const c of capturas) {
    entraronEnlace += 1;
    if (c.ID_envio) enviosVinculados.add(c.ID_envio.trim().toUpperCase());
    if (c.Sesion_ID) sesionesIdsVinculadas.add(c.Sesion_ID.trim());

    if (c.Estado !== 'importada') {
      capturasPendientes += 1;
    }

    if (esArquetipoDefinido(c.Arquetipo)) {
      arquetipoPorEnlace += 1;
    }

    const tieneSolicitudCita =
      c.Estado === 'cita_solicitada' ||
      (c.Estado === 'importada' &&
        Boolean(
          (c.Fecha_tentativa ?? '').trim() ||
            (c.Zona ?? '').trim() ||
            (c.Idea ?? '').trim(),
        ));
    if (tieneSolicitudCita) {
      agendadoPorEnlace += 1;
    }
  }

  let arquetipoPresencial = 0;
  let agendadoPresencial = 0;
  let canceladasPresencial = 0;

  for (const s of sesiones) {
    const idSesion = (s.ID_sesion ?? '').trim();
    const refEnvio = extraerIdEnvioDeNotas(s.Notas_sesión).trim().toUpperCase();
    const yaContadaPorCaptura =
      (idSesion && sesionesIdsVinculadas.has(idSesion)) ||
      (refEnvio && enviosVinculados.has(refEnvio));

    if (esSesionDeEnlace(s)) {
      // Si no está cubierta por captura (por ejemplo, sesiones creadas antes del auto-registro), sumarla como enlace
      if (!yaContadaPorCaptura) {
        if (esArquetipoDefinido(s.Arquetipo)) {
          arquetipoPorEnlace += 1;
        }
        if (s.Estado !== 'Cancelada') {
          agendadoPorEnlace += 1;
        }
      }
      continue;
    }

    // Sesión presencial (sin vínculo a enlace de invitación)
    if (s.Estado === 'Cancelada') {
      canceladasPresencial += 1;
      continue;
    }
    agendadoPresencial += 1;
    if (esArquetipoDefinido(s.Arquetipo)) {
      arquetipoPresencial += 1;
    }
  }

  const totalArquetipos = arquetipoPorEnlace + arquetipoPresencial;
  const totalAgendados = agendadoPorEnlace + agendadoPresencial;

  const pct = (parte: number, total: number) =>
    total > 0 ? Math.round((parte / total) * 100) : 0;

  return {
    entraronEnlace,
    arquetipoPorEnlace,
    agendadoPorEnlace,
    arquetipoPresencial,
    agendadoPresencial,
    canceladasPresencial,
    totalArquetipos,
    totalAgendados,
    tasaArquetipoEnlacePct: pct(arquetipoPorEnlace, entraronEnlace),
    tasaCitaEnlacePct: pct(agendadoPorEnlace, entraronEnlace),
    participacionArquetipoEnlacePct: pct(arquetipoPorEnlace, totalArquetipos),
    participacionCitaEnlacePct: pct(agendadoPorEnlace, totalAgendados),
    capturasPendientes,
  };
}

/**
 * Calcula los promedios de actividad en relación al tiempo de trabajo real registrado.
 */
export function calcularPromediosTrabajo(params: {
  turnos: TurnoTrabajo[];
  monitoreo: ResumenMonitoreoOrigen;
}): PromediosTrabajo {
  const { turnos, monitoreo } = params;
  const finalizados = turnos.filter((t) => t.Estado === 'finalizado');

  let totalMinutos = 0;
  for (const t of finalizados) {
    if (Number.isFinite(t.Duracion_min) && t.Duracion_min > 0) {
      totalMinutos += t.Duracion_min;
    }
  }

  const totalHoras = Math.round((totalMinutos / 60) * 10) / 10;
  const cantidadTurnos = finalizados.length;

  const visitantesPorHora =
    totalMinutos >= 15
      ? Math.round((monitoreo.entraronEnlace / (totalMinutos / 60)) * 10) / 10
      : null;

  const visitantesPorTurno =
    cantidadTurnos > 0
      ? Math.round((monitoreo.entraronEnlace / cantidadTurnos) * 10) / 10
      : null;

  const arquetiposPorTurno =
    cantidadTurnos > 0
      ? Math.round((monitoreo.arquetipoPorEnlace / cantidadTurnos) * 10) / 10
      : null;

  const citasPorTurno =
    cantidadTurnos > 0
      ? Math.round((monitoreo.agendadoPorEnlace / cantidadTurnos) * 10) / 10
      : null;

  return {
    totalMinutos,
    totalHoras,
    cantidadTurnos,
    visitantesPorHora,
    arquetiposPorTurno,
    citasPorTurno,
    visitantesPorTurno,
  };
}

export function hhmmAMinutos(hhmm: string): number {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec((hhmm ?? '').trim());
  if (!m) return 0;
  return Number(m[1]) * 60 + Number(m[2]);
}

/** Convierte Date.getDay() (0=Dom..6=Sáb) al índice semanal (0=Lun..6=Dom). */
export function indiceDiaSemanaLunesCero(fecha: Date): number {
  return (fecha.getDay() + 6) % 7;
}

export function evaluarEstadoHorario(
  horario: HorarioArtista,
  ahora: Date = new Date(),
): EstadoHorarioActual {
  const diaHoyIdx = indiceDiaSemanaLunesCero(ahora);
  const diaHoyActivo = horario.Dias_activos.includes(diaHoyIdx);
  const minutosAhora = ahora.getHours() * 60 + ahora.getMinutes();
  const minutosInicio = hhmmAMinutos(horario.Hora_inicio);
  const minutosFin = hhmmAMinutos(horario.Hora_fin);
  const cruzaMedianoche = minutosFin <= minutosInicio && minutosFin !== minutosInicio;

  let dentroFranja = false;
  if (minutosInicio === minutosFin) {
    dentroFranja = false;
  } else if (!cruzaMedianoche) {
    dentroFranja = minutosAhora >= minutosInicio && minutosAhora < minutosFin;
  } else {
    dentroFranja = minutosAhora >= minutosInicio || minutosAhora < minutosFin;
  }

  return {
    enTurno: diaHoyActivo && dentroFranja,
    diaHoyIdx,
    diaHoyActivo,
    minutosAhora,
    minutosInicio,
    minutosFin,
    cruzaMedianoche,
  };
}

export function formatearDuracionMinutos(minutos: number): string {
  const min = Math.max(0, Math.round(minutos));
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

export function formatearCronometroSegundos(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

export function horarioPorDefecto(artistaUid: string): HorarioArtista {
  return {
    Artista_ID: artistaUid,
    Dias_activos: [0, 1, 2, 3, 4, 5], // Lunes a Sábado
    Hora_inicio: '10:00',
    Hora_fin: '18:00',
    Sincronizar_invitacion: true,
    Estado_laboral: 'activo',
  };
}
