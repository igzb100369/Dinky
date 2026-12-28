import React, { useEffect, useMemo, useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';
import { formatHora } from '../utils/formatoRegional';
import { useTranslation } from '../i18n';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  Play,
  Save,
  Square,
  Trash2,
} from 'lucide-react';
import {
  eliminarTurnoTrabajo,
  finalizarTurnoTrabajo,
  guardarHorarioArtista,
  iniciarTurnoTrabajo,
  sincronizarRelojConPerfilInvitacion,
} from '../services/dinkyDb';
import {
  DIAS_SEMANA_CORTOS,
  DIAS_SEMANA_NOMBRES,
  type EstadoLaboralArtista,
  ESTADOS_LABORALES_ARTISTA,
  type HorarioArtista,
  type TurnoTrabajo,
} from '../types/dinky';
import {
  calcularPromediosTrabajo,
  evaluarEstadoHorario,
  formatearCronometroSegundos,
  formatearDuracionMinutos,
  horarioPorDefecto,
  type ResumenMonitoreoOrigen,
} from '../utils/monitoreoOrigen';
import { fechaLocalHoyYYYYMMDD } from '../utils/panelOperativo';
import { DinkyMotionButton } from './DinkyMotifs';
import {
  clasesBadgeEstadoLaboral,
  colorPuntoEstadoLaboral,
  obtenerMetaEstadoLaboral,
} from './RelojVisualCompacto';

interface HorarioRelojWidgetProps {
  artistaUid: string;
  horarioInicial: HorarioArtista | null;
  turnos: TurnoTrabajo[];
  monitoreo: ResumenMonitoreoOrigen;
  enlaceActivo?: boolean | null;
  invitacionCodigo?: string;
  nombrePublicoFallback?: string;
  nombreEstudioFallback?: string;
  whatsappFallback?: string;
  correoFallback?: string;
  instagramFallback?: string;
  cargando?: boolean;
  onHorarioActualizado: (horario: HorarioArtista) => void;
  onTurnosActualizados: (turnos: TurnoTrabajo[]) => void;
  onEnlaceEstadoSync?: (activo: boolean) => void;
}

function polarACartesiano(cx: number, cy: number, r: number, minutos: number) {
  const anguloRad = ((minutos / 1440) * 360 - 90) * (Math.PI / 180);
  return {
    x: cx + r * Math.cos(anguloRad),
    y: cy + r * Math.sin(anguloRad),
  };
}

function construirArcoHorarioPath(
  cx: number,
  cy: number,
  r: number,
  minInicio: number,
  minFin: number,
): string {
  const delta = ((minFin - minInicio) + 1440) % 1440;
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

export const HorarioRelojWidget: React.FC<HorarioRelojWidgetProps> = ({
  artistaUid,
  horarioInicial,
  turnos,
  monitoreo,
  enlaceActivo = null,
  invitacionCodigo = '',
  nombrePublicoFallback = '',
  nombreEstudioFallback = BRAND_CONFIG.nombreEstudio,
  whatsappFallback = '',
  correoFallback = '',
  instagramFallback = '',
  cargando = false,
  onHorarioActualizado,
  onTurnosActualizados,
  onEnlaceEstadoSync,
}) => {
  const { regionLocale } = useTranslation();
  const [borrador, setBorrador] = useState<HorarioArtista>(() => ({
    ...(horarioInicial ?? horarioPorDefecto(artistaUid)),
    Estado_laboral: horarioInicial?.Estado_laboral ?? 'activo',
  }));
  const [ahora, setAhora] = useState<Date>(() => new Date());
  const [guardandoHorario, setGuardandoHorario] = useState(false);
  const [operandoTurno, setOperandoTurno] = useState(false);
  const [eliminandoId, setEliminandoId] = useState<string | null>(null);
  const [confirmarEliminarId, setConfirmarEliminarId] = useState<string | null>(null);
  const [verHistorial, setVerHistorial] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(
    null,
  );
  const [editadoSinGuardar, setEditadoSinGuardar] = useState(false);

  useEffect(() => {
    setBorrador(horarioInicial ?? horarioPorDefecto(artistaUid));
    setEditadoSinGuardar(false);
  }, [horarioInicial, artistaUid]);

  const turnoActivo = useMemo(
    () => turnos.find((t) => t.Estado === 'activo') ?? null,
    [turnos],
  );

  // Reloj en pantalla: solo actualiza estado local de React (CERO escrituras a Firestore).
  useEffect(() => {
    const intervaloMs = turnoActivo ? 1000 : 30000;
    const id = window.setInterval(() => {
      setAhora(new Date());
    }, intervaloMs);
    return () => window.clearInterval(id);
  }, [turnoActivo]);

  const estadoHorario = useMemo(
    () => evaluarEstadoHorario(borrador, ahora),
    [borrador, ahora],
  );

  const promedios = useMemo(
    () => calcularPromediosTrabajo({ turnos, monitoreo }),
    [turnos, monitoreo],
  );

  const segundosTurnoActivo = useMemo(() => {
    if (!turnoActivo) return 0;
    const inicioMs = Date.parse(turnoActivo.Inicio_at || '');
    if (!Number.isFinite(inicioMs)) return 0;
    return Math.max(0, Math.floor((ahora.getTime() - inicioMs) / 1000));
  }, [turnoActivo, ahora]);

  const ultimosTurnos = useMemo(
    () => turnos.filter((t) => t.Estado === 'finalizado').slice(0, 5),
    [turnos],
  );

  const toggleDia = (diaIdx: number) => {
    setEditadoSinGuardar(true);
    setMensaje(null);
    setBorrador((prev) => {
      const existe = prev.Dias_activos.includes(diaIdx);
      const nuevos = existe
        ? prev.Dias_activos.filter((d) => d !== diaIdx)
        : [...prev.Dias_activos, diaIdx].sort((a, b) => a - b);
      return { ...prev, Dias_activos: nuevos };
    });
  };

  const persistirYSincronizar = async (
    horarioTarget: HorarioArtista,
    avisoExito: string,
  ) => {
    if (!artistaUid.trim()) return;
    setGuardandoHorario(true);
    setMensaje(null);
    try {
      const guardado = await guardarHorarioArtista({
        ...horarioTarget,
        Artista_ID: artistaUid,
      });
      onHorarioActualizado(guardado);
      setBorrador(guardado);
      setEditadoSinGuardar(false);

      if (invitacionCodigo.trim()) {
        const perfilSync = await sincronizarRelojConPerfilInvitacion({
          codigo: invitacionCodigo,
          horario: guardado,
          nombrePublicoFallback: nombrePublicoFallback || BRAND_CONFIG.nombreCorto,
          nombreEstudioFallback,
          whatsappFallback,
          correoFallback,
          instagramFallback,
          artistaIdFallback: nombreEstudioFallback ? '' : artistaUid,
        }).catch(() => null);
        if (perfilSync) {
          onEnlaceEstadoSync?.(perfilSync.Activo);
        }
      }

      setMensaje({ tipo: 'ok', texto: avisoExito });
    } catch (err) {
      setMensaje({
        tipo: 'error',
        texto:
          err instanceof Error
            ? err.message
            : 'No se pudo guardar el horario.',
      });
    } finally {
      setGuardandoHorario(false);
    }
  };

  const handleGuardarHorario = async () => {
    await persistirYSincronizar(
      borrador,
      borrador.Sincronizar_invitacion
        ? 'Reloj guardado y sincronizado con tu enlace de invitación.'
        : 'Horario guardado.',
    );
  };

  const handleCambiarEstadoLaboral = async (nuevoEstado: EstadoLaboralArtista) => {
    const next: HorarioArtista = {
      ...borrador,
      Estado_laboral: nuevoEstado,
      Artista_ID: artistaUid,
    };
    const meta = obtenerMetaEstadoLaboral(nuevoEstado);
    setBorrador(next);
    await persistirYSincronizar(
      next,
      meta.enLaburo
        ? `Estado: ${meta.etiqueta} · enlace de invitación activo.`
        : 'Estado: Inactivo · enlace de invitación pausado.',
    );
  };

  const handleIniciarTurno = async () => {
    if (!artistaUid.trim() || turnoActivo) return;
    setOperandoTurno(true);
    setMensaje(null);
    try {
      const nuevo = await iniciarTurnoTrabajo({
        artistaUid,
        fechaYmd: fechaLocalHoyYYYYMMDD(new Date()),
        entradasSnapshot: monitoreo.entraronEnlace,
        arquetiposSnapshot: monitoreo.arquetipoPorEnlace,
      });
      onTurnosActualizados([nuevo, ...turnos]);
      setAhora(new Date());
      setMensaje({ tipo: 'ok', texto: 'Turno iniciado. El cronómetro corre sin gastar escrituras.' });
    } catch (err) {
      setMensaje({
        tipo: 'error',
        texto:
          err instanceof Error
            ? err.message
            : 'No se pudo iniciar el turno.',
      });
    } finally {
      setOperandoTurno(false);
    }
  };

  const handleFinalizarTurno = async () => {
    if (!turnoActivo) return;
    setOperandoTurno(true);
    setMensaje(null);
    try {
      const cerrado = await finalizarTurnoTrabajo({
        turno: turnoActivo,
        entradasSnapshot: monitoreo.entraronEnlace,
        arquetiposSnapshot: monitoreo.arquetipoPorEnlace,
      });
      onTurnosActualizados(
        turnos.map((t) => (t.ID_turno === cerrado.ID_turno ? cerrado : t)),
      );
      setMensaje({
        tipo: 'ok',
        texto: `Turno cerrado (${formatearDuracionMinutos(cerrado.Duracion_min)}).`,
      });
    } catch (err) {
      setMensaje({
        tipo: 'error',
        texto:
          err instanceof Error
            ? err.message
            : 'No se pudo finalizar el turno.',
      });
    } finally {
      setOperandoTurno(false);
    }
  };

  const handleEliminarTurno = async (turnoId: string) => {
    setEliminandoId(turnoId);
    setMensaje(null);
    try {
      await eliminarTurnoTrabajo(turnoId);
      onTurnosActualizados(turnos.filter((t) => t.ID_turno !== turnoId));
      setConfirmarEliminarId(null);
    } catch (err) {
      setMensaje({
        tipo: 'error',
        texto:
          err instanceof Error
            ? err.message
            : 'No se pudo eliminar el turno.',
      });
    } finally {
      setEliminandoId(null);
    }
  };

  const cx = 100;
  const cy = 100;
  const rArco = 72;
  const pathArco = construirArcoHorarioPath(
    cx,
    cy,
    rArco,
    estadoHorario.minutosInicio,
    estadoHorario.minutosFin,
  );
  const puntoInicio = polarACartesiano(cx, cy, rArco, estadoHorario.minutosInicio);
  const puntoFin = polarACartesiano(cx, cy, rArco, estadoHorario.minutosFin);
  const agujaAhora = polarACartesiano(cx, cy, 56, estadoHorario.minutosAhora);
  const horaActualTexto = formatHora(ahora, regionLocale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const estadoLaboralActual: EstadoLaboralArtista =
    borrador.Estado_laboral ?? 'activo';
  const metaEstado = obtenerMetaEstadoLaboral(estadoLaboralActual);

  const desfaseEnlace =
    borrador.Sincronizar_invitacion &&
    enlaceActivo !== null &&
    metaEstado.enLaburo !== enlaceActivo;

  return (
    <div className="dinky-paper-inset p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
          <Clock className="w-3.5 h-3.5 text-[var(--color-acento-secundario)] shrink-0" aria-hidden="true" />
          <span>Reloj único · Estado y horario</span>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-[4px] border ${clasesBadgeEstadoLaboral(
            estadoLaboralActual,
            'papel',
          )}`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${colorPuntoEstadoLaboral(estadoLaboralActual)}`}
            aria-hidden="true"
          />
          {metaEstado.etiqueta}
        </span>
      </div>

      {/* Selector de estado laboral en vivo (cualquier estado en laburo mantiene activo el enlace) */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[var(--color-texto-oscuro-suave)]">
          <span className="font-medium">Estado en vivo</span>
          <span className="text-[10px]">
            {metaEstado.enLaburo
              ? 'En laburo · enlace de invitación abierto'
              : 'Fuera de turno · enlace en pausa'}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ESTADOS_LABORALES_ARTISTA.map((op) => {
            const seleccionado = estadoLaboralActual === op.id;
            return (
              <button
                key={op.id}
                type="button"
                disabled={guardandoHorario || cargando || !artistaUid}
                onClick={() => void handleCambiarEstadoLaboral(op.id)}
                title={op.detalle}
                className={`px-2.5 py-1.5 rounded-[4px] border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60 ${
                  seleccionado
                    ? clasesBadgeEstadoLaboral(op.id, 'papel') + ' ring-1 ring-current/30'
                    : 'bg-white/80 border-[var(--color-texto-oscuro)]/15 text-[var(--color-texto-oscuro-suave)] hover:bg-white hover:text-[var(--color-texto-oscuro)]'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${colorPuntoEstadoLaboral(op.id)}`}
                  aria-hidden="true"
                />
                {op.etiqueta}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reloj SVG de 24 horas + selector visual de días y franja */}
      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="shrink-0 relative w-[184px] h-[184px]">
          <svg
            viewBox="0 0 200 200"
            className="w-full h-full"
            role="img"
            aria-label={`Reloj de horario fijo de ${borrador.Hora_inicio} a ${borrador.Hora_fin}. Hora actual ${horaActualTexto}.`}
          >
            {/* Esfera de papel */}
            <circle
              cx={cx}
              cy={cy}
              r={88}
              fill="#FAF8F3"
              stroke="#181818"
              strokeOpacity="0.18"
              strokeWidth="1.5"
            />
            {/* Anillo base del día */}
            <circle
              cx={cx}
              cy={cy}
              r={rArco}
              fill="none"
              stroke="#181818"
              strokeOpacity="0.09"
              strokeWidth="12"
            />

            {/* Arco del horario fijo */}
            {pathArco && (
              <path
                d={pathArco}
                fill="none"
                stroke={estadoHorario.diaHoyActivo ? '#9E2A2B' : '#8C6D62'}
                strokeOpacity={estadoHorario.diaHoyActivo ? '0.88' : '0.45'}
                strokeWidth="12"
                strokeLinecap="round"
              />
            )}

            {/* Marcas de 24 horas */}
            {Array.from({ length: 24 }, (_, h) => {
              const pInt = polarACartesiano(cx, cy, h % 6 === 0 ? 59 : 63, h * 60);
              const pExt = polarACartesiano(cx, cy, 66, h * 60);
              return (
                <line
                  key={h}
                  x1={pInt.x}
                  y1={pInt.y}
                  x2={pExt.x}
                  y2={pExt.y}
                  stroke="#181818"
                  strokeOpacity={h % 6 === 0 ? 0.55 : 0.2}
                  strokeWidth={h % 6 === 0 ? 1.8 : 1}
                />
              );
            })}

            {/* Etiquetas cardinales 24h */}
            <text
              x={cx}
              y={18}
              textAnchor="middle"
              className="fill-[var(--color-texto-oscuro-suave)] font-mono"
              fontSize="9.5"
              fontWeight="600"
            >
              00
            </text>
            <text
              x={186}
              y={cy + 3}
              textAnchor="middle"
              className="fill-[var(--color-texto-oscuro-suave)] font-mono"
              fontSize="9.5"
              fontWeight="600"
            >
              06
            </text>
            <text
              x={cx}
              y={191}
              textAnchor="middle"
              className="fill-[var(--color-texto-oscuro-suave)] font-mono"
              fontSize="9.5"
              fontWeight="600"
            >
              12
            </text>
            <text
              x={14}
              y={cy + 3}
              textAnchor="middle"
              className="fill-[var(--color-texto-oscuro-suave)] font-mono"
              fontSize="9.5"
              fontWeight="600"
            >
              18
            </text>

            {/* Marcadores de inicio y fin */}
            {pathArco && (
              <>
                <circle
                  cx={puntoInicio.x}
                  cy={puntoInicio.y}
                  r={4.2}
                  fill="#FAF8F3"
                  stroke="#181818"
                  strokeWidth="1.8"
                />
                <circle
                  cx={puntoFin.x}
                  cy={puntoFin.y}
                  r={4.2}
                  fill="#181818"
                  stroke="#FAF8F3"
                  strokeWidth="1.4"
                />
              </>
            )}

            {/* Aguja de hora actual */}
            <line
              x1={cx}
              y1={cy}
              x2={agujaAhora.x}
              y2={agujaAhora.y}
              stroke="#181818"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx={cx} cy={cy} r={4.5} fill="#181818" />
            <circle cx={cx} cy={cy} r={1.8} fill="#F4F1EA" />
          </svg>
          <div className="pointer-events-none absolute inset-x-0 bottom-[52px] text-center">
            <span className="font-mono text-[11px] font-bold text-[var(--color-texto-oscuro)] bg-[var(--color-papel-suave)]/90 px-1.5 py-0.5 rounded-[3px] tabular-nums">
              {horaActualTexto}
            </span>
          </div>
        </div>

        <div className="flex-1 min-w-0 w-full space-y-3">
          {/* Días de la semana */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium text-[var(--color-texto-oscuro-suave)]">
              Días de la semana activos
            </div>
            <div className="grid grid-cols-7 gap-1">
              {DIAS_SEMANA_CORTOS.map((letra, idx) => {
                const activo = borrador.Dias_activos.includes(idx);
                const esHoy = estadoHorario.diaHoyIdx === idx;
                return (
                  <button
                    key={letra}
                    type="button"
                    aria-pressed={activo}
                    aria-label={`${DIAS_SEMANA_NOMBRES[idx]}${esHoy ? ' (hoy)' : ''}`}
                    onClick={() => toggleDia(idx)}
                    className={`relative h-8 rounded-[4px] text-xs font-semibold transition-colors border ${
                      activo
                        ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-papel-claro)] border-[var(--color-texto-oscuro)]'
                        : 'bg-white/75 text-[var(--color-texto-oscuro-suave)] border-[var(--color-texto-oscuro)]/20 hover:bg-white'
                    }`}
                  >
                    {letra}
                    {esHoy && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0.5 inset-x-2 h-[2px] rounded-full bg-[var(--color-acento-secundario)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Franja horaria */}
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--color-texto-oscuro-suave)]">Desde</span>
              <input
                type="time"
                value={borrador.Hora_inicio}
                onChange={(e) => {
                  setEditadoSinGuardar(true);
                  setMensaje(null);
                  setBorrador((prev) => ({ ...prev, Hora_inicio: e.target.value }));
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white/90 border border-[var(--color-texto-oscuro)]/20 rounded-[4px] text-[var(--color-texto-oscuro)]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--color-texto-oscuro-suave)]">Hasta</span>
              <input
                type="time"
                value={borrador.Hora_fin}
                onChange={(e) => {
                  setEditadoSinGuardar(true);
                  setMensaje(null);
                  setBorrador((prev) => ({ ...prev, Hora_fin: e.target.value }));
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white/90 border border-[var(--color-texto-oscuro)]/20 rounded-[4px] text-[var(--color-texto-oscuro)]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--color-texto-oscuro-suave)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={borrador.Sincronizar_invitacion}
                onChange={(e) => {
                  setEditadoSinGuardar(true);
                  setBorrador((prev) => ({
                    ...prev,
                    Sincronizar_invitacion: e.target.checked,
                  }));
                }}
                className="rounded border-[var(--color-texto-oscuro)]/30 text-[var(--color-acento-secundario)]"
              />
              <span>Sincronizar enlace de invitación con mi estado y horario</span>
            </label>

            <DinkyMotionButton
              type="button"
              disabled={guardandoHorario || cargando || !artistaUid}
              onClick={() => void handleGuardarHorario()}
              className="px-3 py-1.5 text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 bg-[var(--color-texto-oscuro)] text-[var(--color-papel-claro)] hover:bg-[var(--color-superficie-borde)] disabled:opacity-60 whitespace-nowrap"
            >
              {guardandoHorario ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {editadoSinGuardar ? 'Guardar cambios' : 'Guardar horario'}
            </DinkyMotionButton>
          </div>
        </div>
      </div>

      {desfaseEnlace && (
        <div className="flex items-start gap-2 px-3 py-2 rounded-[4px] border border-[var(--color-advertencia-media)]/40 bg-[var(--color-advertencia-fondo)] text-[11px] text-[var(--color-advertencia-oscuro)]">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {metaEstado.enLaburo
              ? `Tu estado es "${metaEstado.etiqueta}", pero tu enlace estaba pausado. Pulsa "Guardar cambios" o toca el estado de nuevo para abrirlo.`
              : 'Tu estado es "Inactivo", pero tu enlace sigue abierto. Toca "Inactivo" o "Guardar cambios" para sincronizarlo.'}
          </span>
        </div>
      )}

      {/* Control de tiempo de trabajo (turnos reales) */}
      <div className="pt-3 border-t border-[var(--color-texto-oscuro)]/12 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
              Tiempo de trabajo registrado
            </div>
            <div className="text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums">
              {turnoActivo
                ? `Turno en curso: ${formatearCronometroSegundos(segundosTurnoActivo)}`
                : `${promedios.cantidadTurnos} turno${promedios.cantidadTurnos === 1 ? '' : 's'} · ${promedios.totalHoras} h acumuladas`}
            </div>
          </div>

          {turnoActivo ? (
            <DinkyMotionButton
              type="button"
              disabled={operandoTurno}
              onClick={() => void handleFinalizarTurno()}
              className="px-3 py-1.5 rounded-[4px] text-xs font-semibold bg-[var(--color-acento-secundario)] text-[var(--color-papel-claro)] hover:bg-[var(--color-acento-secundario-oscuro)] inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
            >
              {operandoTurno ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Square className="w-3 h-3 fill-current" aria-hidden="true" />
              )}
              Finalizar turno
            </DinkyMotionButton>
          ) : (
            <DinkyMotionButton
              type="button"
              disabled={operandoTurno || cargando || !artistaUid}
              onClick={() => void handleIniciarTurno()}
              className="px-3 py-1.5 rounded-[4px] text-xs font-semibold border border-[var(--color-exito)]/35 bg-[var(--color-exito-fondo)] text-[var(--color-exito)] hover:bg-[var(--color-exito-borde)] inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
            >
              {operandoTurno ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="w-3 h-3 fill-current" aria-hidden="true" />
              )}
              Iniciar turno
            </DinkyMotionButton>
          )}
        </div>

        {/* Promedios reales: entradas y actividad en relación al tiempo trabajado */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="px-2.5 py-2 bg-white/75 border border-[var(--color-texto-oscuro)]/12 rounded-[4px]">
            <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">Horas totales</div>
            <div className="text-sm font-mono font-bold text-[var(--color-texto-oscuro)] tabular-nums">
              {promedios.totalHoras} h
            </div>
          </div>
          <div className="px-2.5 py-2 bg-white/75 border border-[var(--color-texto-oscuro)]/12 rounded-[4px]">
            <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">Entradas / hora</div>
            <div className="text-sm font-mono font-bold text-[var(--color-acento-secundario)] tabular-nums">
              {promedios.visitantesPorHora !== null ? promedios.visitantesPorHora : '—'}
            </div>
          </div>
          <div className="px-2.5 py-2 bg-white/75 border border-[var(--color-texto-oscuro)]/12 rounded-[4px]">
            <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">Arquetipos / turno</div>
            <div className="text-sm font-mono font-bold text-[var(--color-texto-oscuro)] tabular-nums">
              {promedios.arquetiposPorTurno !== null ? promedios.arquetiposPorTurno : '—'}
            </div>
          </div>
          <div className="px-2.5 py-2 bg-white/75 border border-[var(--color-texto-oscuro)]/12 rounded-[4px]">
            <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">Citas / turno</div>
            <div className="text-sm font-mono font-bold text-[var(--color-texto-oscuro)] tabular-nums">
              {promedios.citasPorTurno !== null ? promedios.citasPorTurno : '—'}
            </div>
          </div>
        </div>

        {ultimosTurnos.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => setVerHistorial((prev) => !prev)}
              className="text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] inline-flex items-center gap-1"
            >
              {verHistorial ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {verHistorial ? 'Ocultar últimos turnos' : `Ver últimos turnos (${ultimosTurnos.length})`}
            </button>

            {verHistorial && (
              <ul className="mt-2 divide-y divide-[var(--color-texto-oscuro)]/10 border border-[var(--color-texto-oscuro)]/12 rounded-[4px] bg-white/70">
                {ultimosTurnos.map((t) => (
                  <li
                    key={t.ID_turno}
                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 font-mono text-[11px] text-[var(--color-texto-oscuro)] tabular-nums">
                      <span>{t.Fecha}</span>
                      <span className="text-[var(--color-texto-oscuro-suave)]"> · {formatearDuracionMinutos(t.Duracion_min)}</span>
                    </div>
                    {confirmarEliminarId === t.ID_turno ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={eliminandoId === t.ID_turno}
                          onClick={() => void handleEliminarTurno(t.ID_turno)}
                          className="text-[11px] font-semibold text-[var(--color-acento-secundario)] hover:underline"
                        >
                          {eliminandoId === t.ID_turno ? 'Borrando...' : 'Confirmar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmarEliminarId(null)}
                          className="text-[11px] text-[var(--color-texto-oscuro-suave)] hover:underline"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Eliminar turno del ${t.Fecha}`}
                        onClick={() => setConfirmarEliminarId(t.ID_turno)}
                        className="p-1 text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-acento-secundario)] rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {mensaje && (
        <p
          className={`text-xs ${
            mensaje.tipo === 'ok' ? 'text-[var(--color-exito)]' : 'text-[var(--color-acento-secundario)]'
          }`}
        >
          {mensaje.texto}
        </p>
      )}
    </div>
  );
};
