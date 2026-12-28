import React, { useMemo, useState } from 'react';
import {
  Ban,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  actualizarHorarioDuracionSesion,
  crearBloqueoAgenda,
  eliminarBloqueoAgenda,
} from '../services/dinkyDb';
import {
  type Artista,
  type BloqueoAgenda,
  BLUEPRINT_LIMITS,
  type Cliente,
  type Sesion,
  type TipoBloqueoAgenda,
  TIPOS_BLOQUEO_AGENDA,
} from '../types/dinky';
import { formatearDuracionMinutos } from '../utils/finanzasHelpers';
import { formatFecha } from '../utils/formatoRegional';
import { useTranslation } from '../i18n';
import {
  buscarClienteDeSesion,
  construirMapaClientes,
  extraerHoraDeSesion,
  fechaLocalHoyYYYYMMDD,
  parsearFechaSesionLocal,
} from '../utils/panelOperativo';
import {
  BinderClip,
  DinkyMotionButton,
  EstadoMetalBadge,
  MetalBadge,
} from './DinkyMotifs';
import {
  formatearResumenHorarioSesion,
  type ResultadoSyncGoogleCalendar,
  type SolicitudSyncGoogleCalendar,
} from './GoogleCalendarConfirmModal';

type ModoCalendario = 'mes' | 'semana';

const DIAS_SEMANA_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const HORA_INICIO_JORNADA = 9;
const HORA_FIN_JORNADA = 19;
const DURACION_DEFAULT_MIN = 60;

function ymdDesdeDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function dateDesdeYmd(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

function inicioSemanaLunes(base: Date): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 12);
  const dia = d.getDay();
  const diff = dia === 0 ? -6 : 1 - dia;
  d.setDate(d.getDate() + diff);
  return d;
}

function hmAMinutos(hm: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hm.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function minutosAHm(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function extraerError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  if (err.message.startsWith('{')) {
    try {
      const parsed = JSON.parse(err.message) as { error?: string };
      return parsed.error || fallback;
    } catch {
      return fallback;
    }
  }
  return err.message || fallback;
}

interface AgendaViewProps {
  sesiones: Sesion[];
  clientes: Cliente[];
  bloqueos: BloqueoAgenda[];
  artistas?: Artista[];
  esDueno?: boolean;
  cargando: boolean;
  onVerDetalleSesion: (sesionId: string) => void;
  onSolicitarSyncGoogleCalendar?: (
    req: SolicitudSyncGoogleCalendar,
  ) => ResultadoSyncGoogleCalendar | null;
  onIrAIntegraciones?: () => void;
}

export const AgendaView: React.FC<AgendaViewProps> = ({
  sesiones,
  clientes,
  bloqueos,
  artistas = [],
  esDueno = true,
  cargando,
  onVerDetalleSesion,
  onSolicitarSyncGoogleCalendar,
  onIrAIntegraciones,
}) => {
  const hoyYmd = useMemo(() => fechaLocalHoyYYYYMMDD(), []);
  const [modo, setModo] = useState<ModoCalendario>('mes');
  const [fechaCursor, setFechaCursor] = useState<Date>(() => dateDesdeYmd(hoyYmd));
  const [diaSeleccionado, setDiaSeleccionado] = useState<string>(hoyYmd);

  // Formulario nuevo bloqueo
  const [mostrarFormBloqueo, setMostrarFormBloqueo] = useState(false);
  const [bloqueoFecha, setBloqueoFecha] = useState(hoyYmd);
  const [bloqueoInicio, setBloqueoInicio] = useState('10:00');
  const [bloqueoFin, setBloqueoFin] = useState('12:00');
  const [bloqueoTipo, setBloqueoTipo] = useState<TipoBloqueoAgenda>('Descanso');
  const [bloqueoMotivo, setBloqueoMotivo] = useState('');
  const [bloqueoArtistaId, setBloqueoArtistaId] = useState('');
  const [guardandoBloqueo, setGuardandoBloqueo] = useState(false);
  const [errorBloqueo, setErrorBloqueo] = useState<string | null>(null);
  const [eliminandoId, setEliminandoId] = useState<string | null>(null);

  // Edición inline de hora/duración de sesión
  const [editandoSesionId, setEditandoSesionId] = useState<string | null>(null);
  const [editHora, setEditHora] = useState('');
  const [editDuracion, setEditDuracion] = useState('');
  const [guardandoHorario, setGuardandoHorario] = useState(false);
  const [errorHorario, setErrorHorario] = useState<string | null>(null);
  const [avisoCalendar, setAvisoCalendar] =
    useState<ResultadoSyncGoogleCalendar | null>(null);

  const mapaClientes = useMemo(() => construirMapaClientes(clientes), [clientes]);
  const mapaArtistas = useMemo(() => {
    const m = new Map<string, string>();
    for (const a of artistas) m.set(a.UID, a.Nombre);
    return m;
  }, [artistas]);

  const sesionesPorDia = useMemo(() => {
    const mapa = new Map<string, Sesion[]>();
    for (const s of sesiones) {
      if (s.Estado === 'Cancelada') continue;
      const parsed = parsearFechaSesionLocal(s.Fecha_sesión);
      if (!parsed) continue;
      const lista = mapa.get(parsed.fechaYmd) ?? [];
      lista.push(s);
      mapa.set(parsed.fechaYmd, lista);
    }
    for (const lista of mapa.values()) {
      lista.sort((a, b) => {
        const ha = extraerHoraDeSesion(a);
        const hb = extraerHoraDeSesion(b);
        const ka = ha === 'Sin hora' ? '99:99' : ha;
        const kb = hb === 'Sin hora' ? '99:99' : hb;
        return ka.localeCompare(kb) || a.ID_sesion.localeCompare(b.ID_sesion);
      });
    }
    return mapa;
  }, [sesiones]);

  const bloqueosPorDia = useMemo(() => {
    const mapa = new Map<string, BloqueoAgenda[]>();
    for (const b of bloqueos) {
      if (!b.Fecha) continue;
      const lista = mapa.get(b.Fecha) ?? [];
      lista.push(b);
      mapa.set(b.Fecha, lista);
    }
    return mapa;
  }, [bloqueos]);

  const celdasCalendario = useMemo(() => {
    if (modo === 'semana') {
      const inicio = inicioSemanaLunes(fechaCursor);
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(inicio);
        d.setDate(inicio.getDate() + i);
        return { date: d, ymd: ymdDesdeDate(d), esMesActual: true };
      });
    }
    const primerDia = new Date(fechaCursor.getFullYear(), fechaCursor.getMonth(), 1, 12);
    const inicioGrid = inicioSemanaLunes(primerDia);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(inicioGrid);
      d.setDate(inicioGrid.getDate() + i);
      return {
        date: d,
        ymd: ymdDesdeDate(d),
        esMesActual: d.getMonth() === fechaCursor.getMonth(),
      };
    });
  }, [modo, fechaCursor]);

  const { regionLocale } = useTranslation();

  const tituloPeriodo = useMemo(() => {
    if (modo === 'mes') {
      const txt = formatFecha(fechaCursor, regionLocale, {
        month: 'long',
        year: 'numeric',
      });
      return txt.charAt(0).toUpperCase() + txt.slice(1);
    }
    const inicio = inicioSemanaLunes(fechaCursor);
    const fin = new Date(inicio);
    fin.setDate(inicio.getDate() + 6);
    return `${formatFecha(inicio, regionLocale, {
      day: '2-digit',
      month: 'short',
    })} — ${formatFecha(fin, regionLocale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })}`;
  }, [modo, fechaCursor, regionLocale]);

  const moverPeriodo = (delta: number) => {
    setFechaCursor((prev) => {
      const next = new Date(prev);
      if (modo === 'mes') {
        next.setMonth(prev.getMonth() + delta);
      } else {
        next.setDate(prev.getDate() + delta * 7);
      }
      return next;
    });
  };

  const sesionesDia = sesionesPorDia.get(diaSeleccionado) ?? [];
  const bloqueosDia = bloqueosPorDia.get(diaSeleccionado) ?? [];

  const horariosLibresDia = useMemo(() => {
    const ocupados: Array<{ inicio: number; fin: number }> = [];
    for (const b of bloqueosDia) {
      const ini = hmAMinutos(b.Hora_inicio);
      const fin = hmAMinutos(b.Hora_fin);
      if (ini !== null && fin !== null && fin > ini) {
        ocupados.push({ inicio: ini, fin });
      }
    }
    for (const s of sesionesDia) {
      const hora = extraerHoraDeSesion(s);
      const ini = hora !== 'Sin hora' ? hmAMinutos(hora) : null;
      if (ini !== null) {
        const dur =
          typeof s.Duracion_estimada === 'number' && s.Duracion_estimada > 0
            ? s.Duracion_estimada
            : DURACION_DEFAULT_MIN;
        ocupados.push({ inicio: ini, fin: ini + dur });
      }
    }

    const libres: string[] = [];
    for (let h = HORA_INICIO_JORNADA; h < HORA_FIN_JORNADA; h += 1) {
      const slotIni = h * 60;
      const slotFin = (h + 1) * 60;
      const choca = ocupados.some((o) => o.inicio < slotFin && o.fin > slotIni);
      if (!choca) {
        libres.push(`${minutosAHm(slotIni)} - ${minutosAHm(slotFin)}`);
      }
    }
    return libres;
  }, [sesionesDia, bloqueosDia]);

  const abrirFormBloqueo = (fecha?: string) => {
    setBloqueoFecha(fecha ?? diaSeleccionado);
    setBloqueoInicio('10:00');
    setBloqueoFin('12:00');
    setBloqueoTipo('Descanso');
    setBloqueoMotivo('');
    setBloqueoArtistaId('');
    setErrorBloqueo(null);
    setMostrarFormBloqueo(true);
  };

  const handleCrearBloqueo = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBloqueo(null);
    setGuardandoBloqueo(true);
    try {
      await crearBloqueoAgenda({
        Fecha: bloqueoFecha,
        Hora_inicio: bloqueoInicio,
        Hora_fin: bloqueoFin,
        Tipo: bloqueoTipo,
        Motivo: bloqueoMotivo,
        Artista_ID: esDueno ? bloqueoArtistaId : undefined,
      });
      setDiaSeleccionado(bloqueoFecha);
      setMostrarFormBloqueo(false);
    } catch (err) {
      setErrorBloqueo(extraerError(err, 'No se pudo guardar el bloqueo.'));
    } finally {
      setGuardandoBloqueo(false);
    }
  };

  const handleEliminarBloqueo = async (id: string) => {
    setEliminandoId(id);
    try {
      await eliminarBloqueoAgenda(id);
    } catch (err) {
      setErrorHorario(extraerError(err, 'No se pudo eliminar el bloqueo.'));
    } finally {
      setEliminandoId(null);
    }
  };

  const iniciarEdicionHorario = (s: Sesion) => {
    setEditandoSesionId(s.ID_sesion);
    const h = extraerHoraDeSesion(s);
    setEditHora(h === 'Sin hora' ? '' : h);
    setEditDuracion(
      typeof s.Duracion_estimada === 'number' && s.Duracion_estimada > 0
        ? String(s.Duracion_estimada)
        : '',
    );
    setErrorHorario(null);
  };

  const guardarEdicionHorario = async (sesionId: string) => {
    setGuardandoHorario(true);
    setErrorHorario(null);
    setAvisoCalendar(null);
    const sesionObj = sesiones.find((s) => s.ID_sesion === sesionId) ?? null;
    try {
      const durNum = editDuracion.trim() ? Number(editDuracion.trim()) : null;
      if (durNum !== null && (!Number.isFinite(durNum) || durNum < 0 || durNum > 1440)) {
        throw new Error('La duración debe estar entre 0 y 1440 minutos.');
      }
      const nuevaHora = editHora.trim();
      const nuevaDuracion =
        durNum === null || Math.round(durNum) <= 0 ? null : Math.round(durNum);
      await actualizarHorarioDuracionSesion(sesionId, {
        Hora_sesión: nuevaHora,
        Duracion_estimada: durNum === null ? null : Math.round(durNum),
      });
      setEditandoSesionId(null);

      if (sesionObj && (sesionObj.Google_calendar_event_id ?? '').trim()) {
        const horaAnteriorRaw = extraerHoraDeSesion(sesionObj);
        const horaAnterior = horaAnteriorRaw === 'Sin hora' ? '' : horaAnteriorRaw;
        const durAnterior =
          typeof sesionObj.Duracion_estimada === 'number' &&
          sesionObj.Duracion_estimada > 0
            ? Math.round(sesionObj.Duracion_estimada)
            : null;
        if (horaAnterior !== nuevaHora || durAnterior !== nuevaDuracion) {
          const sesionActualizada: Sesion = {
            ...sesionObj,
            Hora_sesión: nuevaHora,
            Duracion_estimada: nuevaDuracion ?? undefined,
          };
          const clienteObj = buscarClienteDeSesion(sesionObj, mapaClientes);
          const resInmediato = onSolicitarSyncGoogleCalendar?.({
            tipo: 'actualizar',
            sesion: sesionActualizada,
            cliente: clienteObj,
            fechaAnteriorTexto: formatearResumenHorarioSesion(sesionObj),
            onResultado: (res) => setAvisoCalendar(res),
          });
          if (resInmediato) {
            setAvisoCalendar(resInmediato);
          }
        }
      }
    } catch (err) {
      setErrorHorario(extraerError(err, 'No se pudo actualizar el horario.'));
    } finally {
      setGuardandoHorario(false);
    }
  };

  const fechaSeleccionadaLegible = useMemo(() => {
    const d = dateDesdeYmd(diaSeleccionado);
    const txt = formatFecha(d, regionLocale, {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
    return txt.charAt(0).toUpperCase() + txt.slice(1);
  }, [diaSeleccionado, regionLocale]);

  return (
    <div className="space-y-6">
      <section className="dinky-paper-sheet p-5 sm:p-6 space-y-5">
        <BinderClip />

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
          <div className="flex items-center gap-3 flex-wrap">
            <CalendarIcon className="w-5 h-5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
            <h2 className="font-heading text-xl font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              {tituloPeriodo}
            </h2>
            <div className="inline-flex items-center gap-1 ml-1">
              <button
                type="button"
                onClick={() => moverPeriodo(-1)}
                aria-label="Periodo anterior"
                className="p-1.5 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] rounded-[4px] text-[var(--color-texto-oscuro)]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const h = dateDesdeYmd(hoyYmd);
                  setFechaCursor(h);
                  setDiaSeleccionado(hoyYmd);
                }}
                className="px-2.5 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] rounded-[4px] text-xs font-medium text-[var(--color-texto-oscuro)]"
              >
                Hoy
              </button>
              <button
                type="button"
                onClick={() => moverPeriodo(1)}
                aria-label="Periodo siguiente"
                className="p-1.5 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] rounded-[4px] text-[var(--color-texto-oscuro)]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Modo de calendario"
              className="inline-flex rounded-[4px] border border-[var(--color-texto-oscuro)]/25 overflow-hidden bg-[var(--color-papel-claro)]"
            >
              <button
                type="button"
                onClick={() => setModo('mes')}
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                  modo === 'mes'
                    ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)]'
                    : 'text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel)]'
                }`}
              >
                Mensual
              </button>
              <button
                type="button"
                onClick={() => setModo('semana')}
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                  modo === 'semana'
                    ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)]'
                    : 'text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel)]'
                }`}
              >
                Semanal
              </button>
            </div>

            <DinkyMotionButton
              type="button"
              onClick={() => abrirFormBloqueo(diaSeleccionado)}
              className="px-3.5 py-1.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Crear bloqueo
            </DinkyMotionButton>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] text-[var(--color-texto-oscuro-suave)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" />
            Confirmada
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
            Pendiente (tentativa)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[var(--color-acento-secundario)]" />
            Bloqueo
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[var(--color-borde)]" />
            En proceso / Finalizada
          </span>
        </div>

        {mostrarFormBloqueo && (
          <form
            onSubmit={handleCrearBloqueo}
            className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/20 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                Nuevo bloqueo de agenda
              </h3>
              <button
                type="button"
                onClick={() => setMostrarFormBloqueo(false)}
                className="text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]"
              >
                Cancelar
              </button>
            </div>
            {errorBloqueo && (
              <div className="p-2.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
                {errorBloqueo}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  Fecha
                </label>
                <input
                  type="date"
                  required
                  value={bloqueoFecha}
                  onChange={(e) => setBloqueoFecha(e.target.value)}
                  className="dinky-input-paper w-full px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  Hora inicio
                </label>
                <input
                  type="time"
                  required
                  value={bloqueoInicio}
                  onChange={(e) => setBloqueoInicio(e.target.value)}
                  className="dinky-input-paper w-full px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  Hora fin
                </label>
                <input
                  type="time"
                  required
                  value={bloqueoFin}
                  onChange={(e) => setBloqueoFin(e.target.value)}
                  className="dinky-input-paper w-full px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  Tipo
                </label>
                <select
                  value={bloqueoTipo}
                  onChange={(e) =>
                    setBloqueoTipo(e.target.value as TipoBloqueoAgenda)
                  }
                  className="dinky-input-paper w-full px-2.5 py-1.5 text-xs"
                >
                  {TIPOS_BLOQUEO_AGENDA.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              {esDueno && artistas.length > 0 && (
                <div>
                  <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                    Artista (opcional)
                  </label>
                  <select
                    value={bloqueoArtistaId}
                    onChange={(e) => setBloqueoArtistaId(e.target.value)}
                    className="dinky-input-paper w-full px-2.5 py-1.5 text-xs"
                  >
                    <option value="">Todo el estudio</option>
                    {artistas.map((a) => (
                      <option key={a.UID} value={a.UID}>
                        {a.Nombre}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="sm:col-span-2 lg:col-span-4">
                <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  Motivo
                </label>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.bloqueo.Motivo}
                  value={bloqueoMotivo}
                  onChange={(e) => setBloqueoMotivo(e.target.value)}
                  placeholder="Ej: Viaje a convención, descanso semanal, sesión diagnóstica presencial..."
                  className="dinky-input-paper w-full px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="flex items-end">
                <DinkyMotionButton
                  type="submit"
                  disabled={guardandoBloqueo}
                  className="w-full px-3 py-1.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] disabled:opacity-60"
                >
                  {guardandoBloqueo ? 'Guardando...' : 'Guardar bloqueo'}
                </DinkyMotionButton>
              </div>
            </div>
          </form>
        )}

        {cargando ? (
          <div className="h-72 bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/10 rounded-[4px] animate-pulse" />
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Cuadrícula calendario */}
            <div className="xl:col-span-8">
              <div className="grid grid-cols-7 gap-1 mb-1">
                {DIAS_SEMANA_CORTOS.map((dia) => (
                  <div
                    key={dia}
                    className="text-center text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)] py-1"
                  >
                    {dia}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {celdasCalendario.map((celda) => {
                  const sList = sesionesPorDia.get(celda.ymd) ?? [];
                  const bList = bloqueosPorDia.get(celda.ymd) ?? [];
                  const esHoy = celda.ymd === hoyYmd;
                  const seleccionado = celda.ymd === diaSeleccionado;
                  const totalItems = sList.length + bList.length;

                  return (
                    <button
                      key={celda.ymd}
                      type="button"
                      onClick={() => setDiaSeleccionado(celda.ymd)}
                      className={`${
                        modo === 'semana' ? 'min-h-[160px]' : 'min-h-[82px]'
                      } p-1.5 rounded-[4px] border text-left flex flex-col gap-1 transition-colors ${
                        seleccionado
                          ? 'bg-[var(--color-papel)] border-[var(--color-texto-oscuro)] ring-1 ring-[var(--color-texto-oscuro)]'
                          : celda.esMesActual
                            ? 'bg-white/80 border-[var(--color-texto-oscuro)]/15 hover:bg-[var(--color-papel-claro)]'
                            : 'bg-[var(--color-papel-claro)]/45 border-[var(--color-texto-oscuro)]/10 text-[var(--color-borde)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 w-full">
                        <span
                          className={`text-[11px] font-mono tabular-nums font-semibold px-1 rounded ${
                            esHoy ? 'bg-[var(--color-acento-secundario)] text-white' : ''
                          }`}
                        >
                          {celda.date.getDate()}
                        </span>
                        {totalItems > 0 && (
                          <span className="text-[10px] font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums">
                            {totalItems}
                          </span>
                        )}
                      </div>

                      <div className="space-y-0.5 w-full overflow-hidden">
                        {bList.slice(0, modo === 'semana' ? 4 : 2).map((b) => (
                          <div
                            key={b.ID_bloqueo}
                            className="px-1 py-0.5 rounded-[2px] bg-[var(--color-acento-secundario)]/15 text-[var(--color-acento-secundario-oscuro)] text-[10px] truncate font-medium"
                            title={`${b.Hora_inicio}-${b.Hora_fin} · ${b.Tipo}: ${b.Motivo}`}
                          >
                            {b.Hora_inicio} {b.Tipo}
                          </div>
                        ))}
                        {sList
                          .slice(0, modo === 'semana' ? 6 : Math.max(1, 3 - bList.length))
                          .map((s) => {
                            const cli = buscarClienteDeSesion(s, mapaClientes);
                            const hora = extraerHoraDeSesion(s);
                            const color =
                              s.Estado === 'Confirmada'
                                ? 'bg-emerald-600/15 text-emerald-900'
                                : s.Estado === 'Pendiente'
                                  ? 'bg-amber-500/20 text-amber-900'
                                  : 'bg-[var(--color-borde)]/20 text-[var(--color-texto-oscuro)]';
                            return (
                              <div
                                key={s.ID_sesion}
                                className={`px-1 py-0.5 rounded-[2px] text-[10px] truncate ${color}`}
                                title={`${hora !== 'Sin hora' ? `${hora} · ` : ''}${cli?.Nombre ?? s.Correo_cliente} (${s.Zona || 'Sin zona'})`}
                              >
                                {hora !== 'Sin hora' ? `${hora} ` : ''}
                                {cli?.Nombre ?? s.ID_sesion}
                              </div>
                            );
                          })}
                        {totalItems > (modo === 'semana' ? 10 : 3) && (
                          <div className="text-[10px] text-[var(--color-texto-oscuro-suave)] pl-1">
                            +{totalItems - (modo === 'semana' ? 10 : 3)} más
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Panel lateral del día seleccionado */}
            <aside className="xl:col-span-4 dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/20 space-y-4">
              <div className="border-b border-[var(--color-texto-oscuro)]/15 pb-3">
                <div className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                  Detalle del día
                </div>
                <h3 className="text-sm font-semibold text-[var(--color-texto-oscuro)] mt-0.5">
                  {fechaSeleccionadaLegible}
                </h3>
              </div>

              {errorHorario && (
                <div className="p-2.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
                  {errorHorario}
                </div>
              )}

              {avisoCalendar && (
                <div
                  role={avisoCalendar.tipo === 'ok' ? 'status' : 'alert'}
                  className={`p-2.5 border rounded-[4px] text-xs space-y-1 ${
                    avisoCalendar.tipo === 'ok'
                      ? 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)] text-[var(--color-exito)]'
                      : avisoCalendar.tipo === 'error'
                        ? 'bg-[var(--color-error-fondo)] border-[var(--color-error-borde)] text-[var(--color-error)]'
                        : 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-media)] text-[var(--color-advertencia)]'
                  }`}
                >
                  <p>{avisoCalendar.texto}</p>
                  {avisoCalendar.requiereReconectar && onIrAIntegraciones && (
                    <button
                      type="button"
                      onClick={onIrAIntegraciones}
                      className="font-semibold underline hover:opacity-80"
                    >
                      Ir a Integraciones
                    </button>
                  )}
                </div>
              )}

              {/* Citas */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                    Citas ({sesionesDia.length})
                  </span>
                </div>
                {sesionesDia.length === 0 ? (
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                    No hay citas registradas para este día.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {sesionesDia.map((s) => {
                      const cli = buscarClienteDeSesion(s, mapaClientes);
                      const hora = extraerHoraDeSesion(s);
                      const editando = editandoSesionId === s.ID_sesion;
                      return (
                        <li
                          key={s.ID_sesion}
                          className="p-2.5 bg-white/85 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[var(--color-texto-oscuro)] truncate">
                                {cli?.Nombre ?? s.Correo_cliente}
                              </div>
                              <div className="text-[11px] text-[var(--color-texto-oscuro-suave)] truncate">
                                {s.Zona || 'Zona por definir'} ·{' '}
                                <span className="font-mono">{s.ID_sesion}</span>
                              </div>
                              {s.Artista_ID && mapaArtistas.get(s.Artista_ID) && (
                                <div className="text-[10px] text-[var(--color-cobre-oscuro)]">
                                  Artista: {mapaArtistas.get(s.Artista_ID)}
                                </div>
                              )}
                            </div>
                            <EstadoMetalBadge estado={s.Estado} />
                          </div>

                          {editando ? (
                            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[var(--color-texto-oscuro)]/10">
                              <div>
                                <label className="block text-[10px] text-[var(--color-texto-oscuro-suave)] mb-0.5">
                                  Hora
                                </label>
                                <input
                                  type="time"
                                  value={editHora}
                                  onChange={(e) => setEditHora(e.target.value)}
                                  className="dinky-input-paper w-full px-2 py-1 text-xs font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] text-[var(--color-texto-oscuro-suave)] mb-0.5">
                                  Duración (min)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  max={1440}
                                  step={15}
                                  value={editDuracion}
                                  onChange={(e) => setEditDuracion(e.target.value)}
                                  placeholder="120"
                                  className="dinky-input-paper w-full px-2 py-1 text-xs font-mono"
                                />
                              </div>
                              <div className="col-span-2 flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditandoSesionId(null)}
                                  className="px-2 py-1 text-[11px] text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]"
                                >
                                  Cancelar
                                </button>
                                <button
                                  type="button"
                                  disabled={guardandoHorario}
                                  onClick={() => void guardarEdicionHorario(s.ID_sesion)}
                                  className="px-2.5 py-1 bg-[var(--color-texto-oscuro)] text-white text-[11px] rounded-[4px] inline-flex items-center gap-1 disabled:opacity-60"
                                >
                                  <Save className="w-3 h-3" />
                                  {guardandoHorario ? 'Guardando...' : 'Guardar'}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--color-texto-oscuro-suave)] pt-1 border-t border-[var(--color-texto-oscuro)]/10">
                              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                <Clock className="w-3 h-3" aria-hidden="true" />
                                {hora} · {formatearDuracionMinutos(s.Duracion_estimada)}
                              </span>
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => iniciarEdicionHorario(s)}
                                  className="text-[var(--color-texto-oscuro)] underline hover:text-[var(--color-acento-secundario)]"
                                >
                                  Editar horario
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onVerDetalleSesion(s.ID_sesion)}
                                  className="inline-flex items-center gap-0.5 text-[var(--color-acento-secundario)] font-medium hover:underline"
                                >
                                  Abrir
                                  <ExternalLink className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Bloqueos */}
              <div className="space-y-2 border-t border-[var(--color-texto-oscuro)]/15 pt-3">
                <span className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)] block">
                  Bloqueos ({bloqueosDia.length})
                </span>
                {bloqueosDia.length === 0 ? (
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)]">Sin bloqueos este día.</p>
                ) : (
                  <ul className="space-y-2">
                    {bloqueosDia.map((b) => (
                      <li
                        key={b.ID_bloqueo}
                        className="p-2.5 bg-[var(--color-error-fondo)]/80 border border-[var(--color-error-borde)] rounded-[4px] flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Ban className="w-3 h-3 text-[var(--color-acento-secundario)] shrink-0" />
                            <MetalBadge label={b.Tipo} tono="critico" />
                            <span className="text-[11px] font-mono tabular-nums text-[var(--color-acento-secundario-oscuro)]">
                              {b.Hora_inicio}–{b.Hora_fin}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--color-texto-oscuro)]">{b.Motivo}</p>
                        </div>
                        <button
                          type="button"
                          disabled={eliminandoId === b.ID_bloqueo}
                          onClick={() => void handleEliminarBloqueo(b.ID_bloqueo)}
                          aria-label="Eliminar bloqueo"
                          className="p-1 text-[var(--color-error)] hover:bg-[var(--color-error-borde)] rounded disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Horarios libres */}
              <div className="space-y-2 border-t border-[var(--color-texto-oscuro)]/15 pt-3">
                <span className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)] block">
                  Horarios libres ({horariosLibresDia.length})
                </span>
                <p className="text-[10px] text-[var(--color-texto-oscuro-suave)]">
                  Calculados entre {String(HORA_INICIO_JORNADA).padStart(2, '0')}:00 y{' '}
                  {HORA_FIN_JORNADA}:00 en franjas de 1 h.
                </p>
                {horariosLibresDia.length === 0 ? (
                  <p className="text-xs text-[var(--color-acento-secundario)] font-medium">
                    No quedan franjas libres en este horario base.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {horariosLibresDia.map((slot) => (
                      <span
                        key={slot}
                        className="px-2 py-1 rounded-[4px] bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] text-[11px] font-mono tabular-nums text-[var(--color-exito)]"
                      >
                        {slot}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}
      </section>
    </div>
  );
};
