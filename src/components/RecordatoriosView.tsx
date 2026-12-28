import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  HardDriveDownload,
  Mail,
  MessageCircle,
  RefreshCw,
  Send,
} from 'lucide-react';
import {
  enviarOProgramarRecordatorio48h,
  guardarRecordatorioSiNoSync,
  migrarRecordatoriosSiNoLocalAFirestore,
  obtenerDatosParaPanelOperativo,
  obtenerEstadoNotificaciones,
  suscribirRecordatoriosSiNoSync,
} from '../services/dinkyDb';
import { type Cliente, type Sesion } from '../types/dinky';
import {
  buscarClienteDeSesion,
  calcularRecordatoriosOperativos,
  construirMapaClientes,
  type DestinoRecordatorio,
  extraerHoraDeSesion,
  fechaLocalHoyYYYYMMDD,
  type RecordatorioAlerta,
} from '../utils/panelOperativo';
import { construirMensajeWhatsAppSesion } from '../utils/perfilEstudioHelpers';
import {
  contarSesionesPendientesConsulta,
  sesionTieneCamposPendientesConsulta,
} from '../utils/imagenConsulta';
import { extraerVerbalizacion } from '../utils/verbalizacion';
import { leerUltimoBackupLocal } from '../utils/backupLocal';
import { BinderClip, DinkyMotionButton, MetalBadge } from './DinkyMotifs';
import { formatHora } from '../utils/formatoRegional';
import { useTranslation } from '../i18n';

export type SeccionPendienteSesion =
  | 'ritual'
  | 'verbalizacion'
  | 'bloques-v'
  | 'presupuesto'
  | 'estado';

interface PreguntaPendienteConfig {
  id: SeccionPendienteSesion;
  texto: string;
  seccion: SeccionPendienteSesion;
  evaluarCompletado: (s: Sesion) => boolean;
}

const PREGUNTAS_PENDIENTES_SESION: PreguntaPendienteConfig[] = [
  {
    id: 'ritual',
    texto: '¿El cliente completó el ritual?',
    seccion: 'ritual',
    evaluarCompletado: (s) =>
      Boolean(
        (s.Bloque_I ?? '').trim() ||
          (s.Bloque_II ?? '').trim() ||
          (s.Bloque_III ?? '').trim() ||
          (s.Bloque_IV ?? '').trim(),
      ),
  },
  {
    id: 'verbalizacion',
    texto: '¿El tatuador completó la verbalización?',
    seccion: 'verbalizacion',
    evaluarCompletado: (s) => {
      const v = extraerVerbalizacion(s.Notas_sesión ?? '');
      return Boolean(
        v.Intento_1.trim() ||
          v.Intento_2.trim() ||
          v.Intento_3.trim() ||
          v.Sintesis_figura.trim() ||
          v.Observaciones_verbalizacion.trim(),
      );
    },
  },
  {
    id: 'bloques-v',
    texto: '¿El tatuador completó los bloques V?',
    seccion: 'bloques-v',
    evaluarCompletado: (s) =>
      Boolean(
        (s.Detalle_V ?? '').trim() &&
          (s.Origen_V ?? '').trim() &&
          (s.Transformación_V ?? '').trim() &&
          (s.Nombre_V ?? '').trim(),
      ),
  },
  {
    id: 'presupuesto',
    texto: '¿El tatuador definió el presupuesto?',
    seccion: 'presupuesto',
    evaluarCompletado: (s) =>
      Boolean((s.Monto_acordado ?? '').trim() || (s.Tipo_monto ?? '').trim()),
  },
  {
    id: 'estado',
    texto: '¿El tatuador cambió el estado a Confirmada?',
    seccion: 'estado',
    evaluarCompletado: (s) => (s.Estado ?? '').trim() !== 'Pendiente',
  },
];

export const MENSAJE_SENDGRID_NO_CONFIGURADO =
  'SendGrid no está configurado. Los recordatorios automáticos no se enviarán.';

const MENSAJE_SIN_CONEXION_SYNC =
  'Sin conexión. El progreso se guardará cuando vuelvas a estar en línea.';

function esErrorRed(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes('offline') ||
    msg.includes('network') ||
    msg.includes('unavailable') ||
    msg.includes('failed to fetch')
  );
}

function parsearFechaHoraCita(fecha: string, hora?: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2}))?/.exec(
    (fecha ?? '').trim(),
  );
  if (!match) return null;
  let hh = 10;
  let mm = 0;
  const horaLimpia = (hora ?? '').trim();
  if (/^([01]\d|2[0-3]):[0-5]\d$/.test(horaLimpia)) {
    hh = Number(horaLimpia.slice(0, 2));
    mm = Number(horaLimpia.slice(3, 5));
  } else if (match[4] !== undefined && match[5] !== undefined) {
    hh = Number(match[4]);
    mm = Number(match[5]);
  }
  const d = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    hh,
    mm,
    0,
    0,
  );
  return Number.isNaN(d.getTime()) ? null : d;
}

function tonoEstadoRecordatorio(
  estado: string,
): 'ok' | 'alerta' | 'cobre' | 'neutral' {
  if (estado === 'Enviado') return 'ok';
  if (estado === 'Programado') return 'cobre';
  if (estado === 'Omitido') return 'neutral';
  return 'alerta';
}

function extraerMensajeError(err: unknown, fallback: string): string {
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

function iconoParaAlerta(alerta: RecordatorioAlerta): React.ReactNode {
  if (alerta.id === 'vencen_48h') {
    return <Clock className="w-4 h-4 text-[var(--color-error)] shrink-0 mt-0.5" aria-hidden="true" />;
  }
  if (alerta.id === 'sin_backup_semana') {
    return (
      <HardDriveDownload
        className="w-4 h-4 text-[var(--color-advertencia)] shrink-0 mt-0.5"
        aria-hidden="true"
      />
    );
  }
  if (alerta.id === 'errores_sin_revisar') {
    return (
      <AlertCircle className="w-4 h-4 text-[var(--color-error)] shrink-0 mt-0.5" aria-hidden="true" />
    );
  }
  return (
    <AlertTriangle
      className={`w-4 h-4 shrink-0 mt-0.5 ${
        alerta.tono === 'cobre'
          ? 'text-[var(--color-acento-secundario)]'
          : alerta.tono === 'alerta'
            ? 'text-[var(--color-advertencia)]'
            : 'text-[var(--color-texto-oscuro-suave)]'
      }`}
      aria-hidden="true"
    />
  );
}

function bordeLateralParaAlerta(alerta: RecordatorioAlerta): string {
  if (alerta.tono === 'critico') return 'border-l-[var(--color-error)]';
  if (alerta.tono === 'alerta') return 'border-l-[var(--color-advertencia-media)]';
  if (alerta.tono === 'cobre') return 'border-l-[var(--color-acento-secundario)]';
  return 'border-l-[var(--color-borde)]';
}

export const RecordatoriosLista: React.FC<{
  alertas: RecordatorioAlerta[];
  onNavegarRecordatorio: (destino: DestinoRecordatorio) => void;
  compacto?: boolean;
}> = ({ alertas, onNavegarRecordatorio, compacto = false }) => {
  if (alertas.length === 0) {
    return (
      <div
        role="status"
        className="p-6 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] flex items-center gap-3 text-sm text-[var(--color-exito)]"
      >
        <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
        <p className="font-medium">
          Todo en orden. No hay recordatorios pendientes.
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-2.5">
      {alertas.map((alerta) => (
        <li
          key={alerta.id}
          className={`dinky-paper-inset border border-[var(--color-texto-oscuro)]/15 border-l-4 ${bordeLateralParaAlerta(
            alerta,
          )} rounded-[4px] ${compacto ? 'p-3.5' : 'p-4'} flex flex-col ${
            compacto ? 'gap-2.5' : 'sm:flex-row sm:items-center sm:justify-between gap-3'
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            {iconoParaAlerta(alerta)}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <MetalBadge label={alerta.etiquetaPrioridad} tono={alerta.tono} />
              </div>
              <p
                className={`${
                  compacto ? 'text-xs sm:text-sm' : 'text-sm'
                } font-semibold text-[var(--color-texto-oscuro)] leading-snug`}
              >
                {alerta.mensaje}
              </p>
              {alerta.detalle && !compacto && (
                <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                  {alerta.detalle}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavegarRecordatorio(alerta.destino)}
            className="self-start sm:self-auto px-3 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white/85 hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] hover:border-[var(--color-texto-oscuro)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>{alerta.etiquetaEnlace}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
};

interface RecordatoriosViewProps {
  onNavegarRecordatorio: (destino: DestinoRecordatorio) => void;
  artistaUidFiltro?: string | null;
  esDueno?: boolean;
  sesiones?: Sesion[];
  clientes?: Cliente[];
  sendgridConfigurado?: boolean | null;
  whatsappConfigurado?: boolean;
  onVerDetalleSesion?: (id: string, seccion?: SeccionPendienteSesion) => void;
}

export const RecordatoriosView: React.FC<RecordatoriosViewProps> = ({
  onNavegarRecordatorio,
  artistaUidFiltro = null,
  esDueno = true,
  sesiones: sesionesProp,
  clientes: clientesProp,
  sendgridConfigurado: sendgridProp,
  whatsappConfigurado: whatsappProp,
  onVerDetalleSesion,
}) => {
  const [alertas, setAlertas] = useState<RecordatorioAlerta[]>([]);
  const [sesionesLocales, setSesionesLocales] = useState<Sesion[]>([]);
  const [clientesLocales, setClientesLocales] = useState<Cliente[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [calculadoEn, setCalculadoEn] = useState<Date | null>(null);
  const [estadoNotifLocal, setEstadoNotifLocal] = useState<{
    sendgridConfigurado: boolean;
    whatsappConfigurado: boolean;
  } | null>(null);
  const [enviandoId, setEnviandoId] = useState<string | null>(null);
  const [estadosRemLocales, setEstadosRemLocales] = useState<
    Record<string, string>
  >({});
  const [feedbackPorSesion, setFeedbackPorSesion] = useState<
    Record<string, { tipo: 'ok' | 'info' | 'error'; texto: string }>
  >({});
  const [respuestasSiNo, setRespuestasSiNo] = useState<
    Record<string, 'si' | 'no'>
  >({});
  const [errorRespuestasSiNo, setErrorRespuestasSiNo] = useState<string | null>(
    null,
  );
  const [sinConexion, setSinConexion] = useState<boolean>(
    () => typeof navigator !== 'undefined' && !navigator.onLine,
  );
  const [avisoMigracionSiNo, setAvisoMigracionSiNo] = useState<string | null>(
    null,
  );
  const [mostrarOcultasSi, setMostrarOcultasSi] = useState(false);

  useEffect(() => {
    const onOnline = () => setSinConexion(false);
    const onOffline = () => setSinConexion(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    let activo = true;
    void migrarRecordatoriosSiNoLocalAFirestore()
      .then((migrados) => {
        if (activo && migrados > 0) {
          setAvisoMigracionSiNo(
            `Se migraron ${migrados} respuestas Sí/No guardadas localmente a la nube.`,
          );
        }
      })
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    setErrorRespuestasSiNo(null);
    const unsubscribe = suscribirRecordatoriosSiNoSync(
      (mapa) => {
        setRespuestasSiNo(mapa);
        setErrorRespuestasSiNo(null);
      },
      (err) => {
        if (esErrorRed(err)) {
          setSinConexion(true);
          setErrorRespuestasSiNo(null);
        } else {
          setErrorRespuestasSiNo(
            'No se pudieron sincronizar las respuestas Sí/No en este momento.',
          );
        }
      },
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (sendgridProp !== undefined) return;
    let cancelado = false;
    void obtenerEstadoNotificaciones().then((estado) => {
      if (!cancelado) setEstadoNotifLocal(estado);
    });
    return () => {
      cancelado = true;
    };
  }, [sendgridProp]);

  const cargarRecordatorios = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const datos = await obtenerDatosParaPanelOperativo({
        artistaUidFiltro,
        esDueno,
      });
      const ultimoBackup = leerUltimoBackupLocal();
      const ahora = new Date();
      const listaRaw = calcularRecordatoriosOperativos({
        clientes: datos.clientes,
        sesiones: datos.sesiones,
        erroresCount: datos.erroresCount,
        erroresAproximado: datos.erroresAproximado,
        ultimoBackupIso: ultimoBackup?.exportadoEn ?? null,
        ahora,
      });
      const lista =
        esDueno === false
          ? listaRaw.filter(
              (a) =>
                a.id !== 'sin_backup_semana' && a.id !== 'errores_sin_revisar',
            )
          : listaRaw;
      setAlertas(lista);
      setSesionesLocales(datos.sesiones);
      setClientesLocales(datos.clientes);
      setCalculadoEn(ahora);
    } catch (err) {
      setError(
        extraerMensajeError(
          err,
          'No se pudieron calcular los recordatorios en este momento.',
        ),
      );
    } finally {
      setCargando(false);
    }
  }, [artistaUidFiltro, esDueno]);

  useEffect(() => {
    void cargarRecordatorios();
  }, [cargarRecordatorios]);

  const sendgridActivo =
    sendgridProp !== undefined
      ? sendgridProp
      : (estadoNotifLocal?.sendgridConfigurado ?? null);
  const whatsappActivo =
    whatsappProp !== undefined
      ? whatsappProp
      : (estadoNotifLocal?.whatsappConfigurado ?? false);

  const sesionesActivas = sesionesProp ?? sesionesLocales;
  const clientesActivos = clientesProp ?? clientesLocales;
  const mapaClientes = useMemo(
    () => construirMapaClientes(clientesActivos),
    [clientesActivos],
  );

  const citasConfirmadasProximas = useMemo(() => {
    const hoyYmd = fechaLocalHoyYYYYMMDD(calculadoEn ?? new Date());
    return sesionesActivas
      .filter((s) => {
        if (s.Estado !== 'Confirmada') return false;
        const ymd = (s.Fecha_sesión ?? '').trim().slice(0, 10);
        return /^\d{4}-\d{2}-\d{2}$/.test(ymd) && ymd >= hoyYmd;
      })
      .sort((a, b) => {
        const fa = (a.Fecha_sesión ?? '').trim().slice(0, 10);
        const fb = (b.Fecha_sesión ?? '').trim().slice(0, 10);
        if (fa !== fb) return fa.localeCompare(fb);
        const ha = extraerHoraDeSesion(a);
        const hb = extraerHoraDeSesion(b);
        return (ha === 'Sin hora' ? '99:99' : ha).localeCompare(
          hb === 'Sin hora' ? '99:99' : hb,
        );
      });
  }, [sesionesActivas, calculadoEn]);

  const handleMarcarSiNo = useCallback(
    async (
      sesionId: string,
      preguntaId: SeccionPendienteSesion,
      valor: 'si' | 'no',
    ) => {
      const clave = `${sesionId}__${preguntaId}`;
      const prev = respuestasSiNo;
      const next = { ...prev, [clave]: valor };
      setRespuestasSiNo(next);
      setErrorRespuestasSiNo(null);

      try {
        await guardarRecordatorioSiNoSync({
          sesionId,
          pregunta: preguntaId,
          respuesta: valor === 'si',
        });
      } catch (err) {
        if (esErrorRed(err)) {
          setSinConexion(true);
          setErrorRespuestasSiNo(null);
        } else {
          setRespuestasSiNo(prev);
          setErrorRespuestasSiNo(
            'No se pudo guardar la respuesta en la nube. Intenta de nuevo.',
          );
        }
      }
    },
    [respuestasSiNo],
  );

  const checklistPendientes = useMemo(() => {
    const sesionesEvaluables = sesionesActivas
      .filter((s) => s.Estado !== 'Cancelada' && s.Estado !== 'Finalizada')
      .sort((a, b) =>
        (a.Fecha_sesión ?? '').localeCompare(b.Fecha_sesión ?? ''),
      );

    let totalPendientesNo = 0;
    let totalRespondidasSi = 0;

    const grupos = sesionesEvaluables
      .map((s) => {
        const cli = buscarClienteDeSesion(s, mapaClientes);
        const nombreMostrar = cli?.Nombre || s.Correo_cliente || 'Cliente';
        const preguntas = PREGUNTAS_PENDIENTES_SESION.map((p) => {
          const clave = `${s.ID_sesion}__${p.id}`;
          const override = respuestasSiNo[clave];
          const completadoAuto = p.evaluarCompletado(s);
          const respuesta: 'si' | 'no' =
            override ?? (completadoAuto ? 'si' : 'no');
          if (respuesta === 'si') totalRespondidasSi += 1;
          else totalPendientesNo += 1;
          return {
            ...p,
            clave,
            respuesta,
            completadoAuto,
          };
        });
        const visibles = mostrarOcultasSi
          ? preguntas
          : preguntas.filter((p) => p.respuesta === 'no');
        return {
          sesion: s,
          nombreMostrar,
          preguntasVisibles: visibles,
          tieneNo: preguntas.some((p) => p.respuesta === 'no'),
        };
      })
      .filter((g) => g.preguntasVisibles.length > 0);

    return {
      grupos,
      totalPendientesNo,
      totalRespondidasSi,
    };
  }, [sesionesActivas, mapaClientes, respuestasSiNo, mostrarOcultasSi]);

  const handleEnviarRecordatorioCorreo = async (
    sesion: Sesion,
    nombreCliente: string | undefined,
    horasRestantes: number | null,
  ) => {
    setEnviandoId(sesion.ID_sesion);
    setFeedbackPorSesion((prev) => {
      const next = { ...prev };
      delete next[sesion.ID_sesion];
      return next;
    });
    try {
      const enviarAhora = horasRestantes !== null && horasRestantes <= 48;
      const res = await enviarOProgramarRecordatorio48h(sesion, {
        nombreCliente,
        enviarAhora,
      });
      if (res.estadoActualizado) {
        setEstadosRemLocales((prev) => ({
          ...prev,
          [sesion.ID_sesion]: res.estadoActualizado!,
        }));
      }
      setFeedbackPorSesion((prev) => ({
        ...prev,
        [sesion.ID_sesion]: {
          tipo: res.enviado || res.programado ? 'ok' : res.motivo === 'FUERA_VENTANA_72H' ? 'info' : 'error',
          texto: res.mensaje,
        },
      }));
    } catch (err) {
      setFeedbackPorSesion((prev) => ({
        ...prev,
        [sesion.ID_sesion]: {
          tipo: 'error',
          texto: extraerMensajeError(
            err,
            'No se pudo procesar el recordatorio por correo.',
          ),
        },
      }));
    } finally {
      setEnviandoId(null);
    }
  };

  const { regionLocale } = useTranslation();
  const horaCalculo = calculadoEn
    ? formatHora(calculadoEn, regionLocale, {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  const sesionesPendientesConsulta = useMemo(
    () => sesionesActivas.filter((s) => sesionTieneCamposPendientesConsulta(s)),
    [sesionesActivas],
  );
  const pendientesConsultaCount = contarSesionesPendientesConsulta(sesionesActivas);

  return (
    <div className="space-y-6">
      {!cargando && pendientesConsultaCount > 0 && (
        <div
          role="alert"
          className="p-4 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[var(--color-advertencia-oscuro)]"
        >
          <p className="text-xs sm:text-sm font-medium">
            Tienes {pendientesConsultaCount}{' '}
            {pendientesConsultaCount === 1
              ? 'sesión con campos pendientes de completar en consulta.'
              : 'sesiones con campos pendientes de completar en consulta.'}
          </p>
          {sesionesPendientesConsulta[0] && (
            <DinkyMotionButton
              type="button"
              onClick={() => {
                if (onVerDetalleSesion) {
                  onVerDetalleSesion(sesionesPendientesConsulta[0].ID_sesion);
                } else {
                  onNavegarRecordatorio({
                    vista: 'sesiones',
                    filtroEstado: 'Pendiente',
                  });
                }
              }}
              className="self-start sm:self-auto px-3.5 py-1.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] whitespace-nowrap inline-flex items-center gap-1.5"
            >
              Revisar primera
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </DinkyMotionButton>
          )}
        </div>
      )}
      {sendgridActivo === false && (
        <div
          role="alert"
          className="p-4 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] text-xs text-[var(--color-advertencia)] flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--color-advertencia-media)]" aria-hidden="true" />
          <span className="font-medium">{MENSAJE_SENDGRID_NO_CONFIGURADO}</span>
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-xs text-[var(--color-texto-claro-suave)] flex flex-wrap items-center gap-2">
          <span>Corte calculado al abrir la pantalla (no en tiempo real)</span>
          {horaCalculo && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-mono text-[var(--color-texto-claro)]">
                {horaCalculo}
              </span>
            </>
          )}
        </div>
        <DinkyMotionButton
          type="button"
          disabled={cargando}
          onClick={() => void cargarRecordatorios()}
          className="self-start sm:self-auto px-4 py-2 border border-[var(--color-borde)]/60 bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] hover:border-[var(--color-acento)]/70 disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${cargando ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {cargando ? 'Calculando...' : 'Recalcular'}
        </DinkyMotionButton>
      </div>

      <section className="dinky-paper-sheet p-6 sm:p-8 space-y-6">
        <BinderClip />

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-5">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <Bell className="w-5 h-5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
              <h2 className="font-heading text-xl font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                Recordatorios pendientes
              </h2>
              {!cargando && !error && (
                <MetalBadge
                  label={
                    alertas.length === 0
                      ? 'Sin alertas'
                      : alertas.length === 1
                        ? '1 alerta'
                        : `${alertas.length} alertas`
                  }
                  tono={alertas.length > 0 ? 'alerta' : 'ok'}
                />
              )}
            </div>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-1">
              Resumen de citas próximas, pendientes de confirmar, migraciones, repeticiones del ritual, presupuesto atípico, diagnósticos, errores y respaldo semanal.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
            {error}
          </div>
        )}

        {cargando ? (
          <div className="space-y-3" aria-busy="true" aria-label="Cargando recordatorios">
            <div className="h-16 bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/10 rounded-[4px] animate-pulse" />
            <div className="h-16 bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/10 rounded-[4px] animate-pulse" />
            <div className="h-16 bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/10 rounded-[4px] animate-pulse" />
          </div>
        ) : !error ? (
          <RecordatoriosLista
            alertas={alertas}
            onNavegarRecordatorio={onNavegarRecordatorio}
          />
        ) : null}
      </section>

      {/* PEND.1 — Recordatorios de campos pendientes en formato Sí / No */}
      <section className="dinky-paper-sheet p-6 sm:p-8 space-y-5">
        <BinderClip />

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <CheckCircle2 className="w-5 h-5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
              <h2 className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                Verificación de campos pendientes (Sí / No)
              </h2>
              <MetalBadge
                label={
                  checklistPendientes.totalPendientesNo === 0
                    ? 'Todo en Sí'
                    : `${checklistPendientes.totalPendientesNo} en No`
                }
                tono={checklistPendientes.totalPendientesNo > 0 ? 'alerta' : 'ok'}
              />
            </div>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-1">
              Responde cada pregunta con Sí o No (sincronizado entre dispositivos). Al marcar <strong>Sí</strong>, la alerta se oculta. Si está en <strong>No</strong>, pulsa <strong>Completar</strong> para ir directo a ese apartado en la sesión.
            </p>
            {sinConexion && (
              <p
                className="text-xs font-medium text-[var(--color-advertencia)] bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)]/60 rounded-[4px] px-2.5 py-1.5 mt-1.5"
                role="status"
              >
                {MENSAJE_SIN_CONEXION_SYNC}
              </p>
            )}
            {avisoMigracionSiNo && (
              <p
                className="text-xs text-[var(--color-exito)] bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] px-2.5 py-1 mt-1.5"
                role="status"
              >
                {avisoMigracionSiNo}
              </p>
            )}
            {errorRespuestasSiNo && (
              <p className="text-xs text-[var(--color-error)] mt-1" role="alert">
                {errorRespuestasSiNo}
              </p>
            )}
          </div>
          {checklistPendientes.totalRespondidasSi > 0 && (
            <button
              type="button"
              onClick={() => setMostrarOcultasSi((v) => !v)}
              className="self-start sm:self-auto px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap"
            >
              {mostrarOcultasSi
                ? 'Ocultar respondidas en Sí'
                : `Ver respondidas en Sí (${checklistPendientes.totalRespondidasSi})`}
            </button>
          )}
        </div>

        {checklistPendientes.grupos.length === 0 ? (
          <div
            role="status"
            className="p-5 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] flex items-center gap-3 text-xs sm:text-sm text-[var(--color-exito)]"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <p className="font-medium">
              No hay preguntas pendientes en «No» para las sesiones activas.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {checklistPendientes.grupos.map((grupo) => (
              <div
                key={grupo.sesion.ID_sesion}
                className="dinky-paper-inset p-4 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/10 pb-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="font-mono text-xs font-semibold text-[var(--color-acento-secundario)]">
                      {grupo.sesion.ID_sesion}
                    </span>
                    <span className="text-sm font-semibold text-[var(--color-texto-oscuro)] truncate">
                      {grupo.nombreMostrar}
                    </span>
                    <MetalBadge
                      label={grupo.sesion.Estado}
                      tono={
                        grupo.sesion.Estado === 'Confirmada'
                          ? 'ok'
                          : grupo.sesion.Estado === 'En proceso'
                            ? 'cobre'
                            : 'alerta'
                      }
                    />
                  </div>
                  <span className="text-[11px] font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums">
                    {(grupo.sesion.Fecha_sesión ?? '').slice(0, 10) || 'Sin fecha'}
                  </span>
                </div>

                <ul className="divide-y divide-[var(--color-texto-oscuro)]/10">
                  {grupo.preguntasVisibles.map((p) => (
                    <li
                      key={p.clave}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-[var(--color-texto-oscuro)]">
                          {p.texto}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <div
                          role="group"
                          aria-label={`Respuesta para ${p.texto}`}
                          className="inline-flex rounded-[4px] border border-[var(--color-texto-oscuro)]/20 overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              void handleMarcarSiNo(
                                grupo.sesion.ID_sesion,
                                p.id,
                                'si',
                              )
                            }
                            aria-pressed={p.respuesta === 'si'}
                            className={`px-3 py-1 text-xs font-medium transition-colors ${
                              p.respuesta === 'si'
                                ? 'bg-[var(--color-exito)] text-white'
                                : 'bg-white text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel-claro)]'
                            }`}
                          >
                            Sí
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleMarcarSiNo(
                                grupo.sesion.ID_sesion,
                                p.id,
                                'no',
                              )
                            }
                            aria-pressed={p.respuesta === 'no'}
                            className={`px-3 py-1 text-xs font-medium border-l border-[var(--color-texto-oscuro)]/20 transition-colors ${
                              p.respuesta === 'no'
                                ? 'bg-[var(--color-error)] text-white'
                                : 'bg-white text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel-claro)]'
                            }`}
                          >
                            No
                          </button>
                        </div>

                        {p.respuesta === 'no' && onVerDetalleSesion && (
                          <button
                            type="button"
                            onClick={() =>
                              onVerDetalleSesion(
                                grupo.sesion.ID_sesion,
                                p.seccion,
                              )
                            }
                            className="px-3 py-1 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] hover:border-[var(--color-texto-oscuro)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <span>Completar</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="dinky-paper-sheet p-6 sm:p-8 space-y-5">
        <BinderClip />

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <Mail className="w-5 h-5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
              <h2 className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                Recordatorios automáticos de citas (48h correo / 24h WhatsApp)
              </h2>
              <MetalBadge
                label={String(citasConfirmadasProximas.length)}
                tono={citasConfirmadasProximas.length > 0 ? 'cobre' : 'neutral'}
              />
            </div>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-1">
              Al confirmar una cita, el recordatorio por correo se intenta programar 48h antes mediante SendGrid (ventana máxima de programación: 72h). Si falta más tiempo, queda pendiente para enviarlo más cerca de la fecha.
            </p>
          </div>
        </div>

        {citasConfirmadasProximas.length === 0 ? (
          <div className="dinky-paper-inset p-5 text-xs text-[var(--color-texto-oscuro-suave)] rounded-[4px] border border-[var(--color-texto-oscuro)]/15">
            No hay citas confirmadas próximas para recordar.
          </div>
        ) : (
          <ul className="space-y-3">
            {citasConfirmadasProximas.map((s) => {
              const cli = buscarClienteDeSesion(s, mapaClientes);
              const nombreMostrar = cli?.Nombre || s.Correo_cliente || 'Cliente';
              const hora = extraerHoraDeSesion(s);
              const fechaYmd = (s.Fecha_sesión ?? '').trim().slice(0, 10);
              const fechaObj = parsearFechaHoraCita(
                s.Fecha_sesión,
                s.Hora_sesión,
              );
              const horasRestantes = fechaObj
                ? (fechaObj.getTime() - Date.now()) / 3_600_000
                : null;
              const menosDe24h =
                horasRestantes !== null &&
                horasRestantes > 0 &&
                horasRestantes <= 24;
              const estadoRem =
                estadosRemLocales[s.ID_sesion] ??
                (s.Recordatorio_48h_estado || 'Pendiente');
              const waRecordatorio = construirMensajeWhatsAppSesion({
                tipo: 'recordatorio_24h',
                sesion: s,
                cliente: cli ?? null,
              });
              const waHref =
                waRecordatorio.telefonoNormalizado.length >= 7
                  ? waRecordatorio.whatsappUrl
                  : null;
              const feedback = feedbackPorSesion[s.ID_sesion];
              const tieneCorreo = Boolean((s.Correo_cliente ?? '').trim());

              return (
                <li
                  key={s.ID_sesion}
                  className="dinky-paper-inset p-4 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] space-y-2.5"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {onVerDetalleSesion ? (
                          <button
                            type="button"
                            onClick={() => onVerDetalleSesion(s.ID_sesion)}
                            className="font-mono text-xs font-semibold text-[var(--color-acento-secundario)] hover:underline"
                          >
                            {s.ID_sesion}
                          </button>
                        ) : (
                          <span className="font-mono text-xs font-semibold text-[var(--color-texto-oscuro)]">
                            {s.ID_sesion}
                          </span>
                        )}
                        <span className="text-sm font-semibold text-[var(--color-texto-oscuro)] truncate">
                          {nombreMostrar}
                        </span>
                        <MetalBadge
                          label={`Correo: ${estadoRem}`}
                          tono={tonoEstadoRecordatorio(estadoRem)}
                        />
                        {menosDe24h && (
                          <MetalBadge label="Menos de 24h" tono="alerta" />
                        )}
                      </div>
                      <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                        <span className="font-mono tabular-nums text-[var(--color-texto-oscuro)] font-medium">
                          {fechaYmd}
                        </span>
                        {hora !== 'Sin hora' ? ` · ${hora}` : ''}
                        {s.Zona ? ` · ${s.Zona}` : ''}
                        {s.Arquetipo ? ` · ${s.Arquetipo}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <DinkyMotionButton
                        type="button"
                        disabled={
                          enviandoId === s.ID_sesion ||
                          sendgridActivo === false ||
                          !tieneCorreo
                        }
                        onClick={() =>
                          void handleEnviarRecordatorioCorreo(
                            s,
                            cli?.Nombre,
                            horasRestantes,
                          )
                        }
                        className="px-3 py-1.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        {enviandoId === s.ID_sesion
                          ? 'Procesando...'
                          : 'Programar / enviar correo'}
                      </DinkyMotionButton>

                      {waHref ? (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 border border-[var(--color-exito)]/35 bg-[var(--color-exito-fondo)] hover:bg-[var(--color-exito-borde)] text-[var(--color-exito)] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <MessageCircle
                            className="w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                          WhatsApp 24h
                        </a>
                      ) : (
                        <span className="text-[11px] text-[var(--color-texto-oscuro-suave)] px-2">
                          Sin teléfono para WhatsApp
                        </span>
                      )}
                    </div>
                  </div>

                  {feedback && (
                    <div
                      role="status"
                      className={`p-2.5 rounded-[4px] border text-xs ${
                        feedback.tipo === 'ok'
                          ? 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)] text-[var(--color-exito)]'
                          : feedback.tipo === 'info'
                            ? 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-borde)] text-[var(--color-advertencia)]'
                            : 'bg-[var(--color-error-fondo)] border-[var(--color-error-borde)] text-[var(--color-error)]'
                      }`}
                    >
                      {feedback.texto}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {!whatsappActivo && (
          <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] border-t border-[var(--color-texto-oscuro)]/15 pt-3">
            El envío automático por WhatsApp no está configurado todavía (requiere una API de WhatsApp Business). Mientras tanto, usa el botón «WhatsApp 24h» para abrir el mensaje listo con un clic.
          </p>
        )}
      </section>
    </div>
  );
};
