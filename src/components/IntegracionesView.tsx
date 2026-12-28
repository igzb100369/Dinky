import React, { useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';
import { formatHora } from '../utils/formatoRegional';
import { useTranslation } from '../i18n';
import {
  AlertTriangle,
  ArrowRightLeft,
  Bell,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  Link2Off,
  MessageCircle,
  Plug,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Unlink,
} from 'lucide-react';
import {
  actualizarGoogleCalendarEventIdSesion,
  aplicarCambiosGoogleCalendarSesion,
  type CambiosSincronizacionGoogleCalendar,
} from '../services/dinkyDb';
import {
  CONFIG_RECORDATORIOS_DEFECTO,
  conectarGoogleCalendar,
  construirTituloEventoGoogleCalendar,
  desconectarGoogleCalendar,
  eliminarSnapshotSyncGoogleCalendar,
  type EstadoGoogleCalendar,
  extraerDatosEventoGoogleCalendar,
  formatearAntelacionRecordatorio,
  GoogleCalendarError,
  guardarConfigRecordatoriosGoogleCalendar,
  guardarSnapshotSyncGoogleCalendar,
  MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO,
  obtenerConfigRecordatoriosGoogleCalendar,
  obtenerEventoGoogleCalendar,
  obtenerSnapshotSyncGoogleCalendar,
  RECORDATORIO_MAX_MINUTOS,
  RECORDATORIO_MIN_MINUTOS,
} from '../services/googleCalendar';
import {
  type Cliente,
  type PerfilEstudio,
  type Sesion,
} from '../types/dinky';
import {
  extraerHoraDeSesion,
  parsearFechaSesionLocal,
} from '../utils/panelOperativo';
import { BinderClip, DinkyMotionButton, MetalBadge } from './DinkyMotifs';
import {
  type ResultadoSyncGoogleCalendar,
  type SolicitudSyncGoogleCalendar,
} from './GoogleCalendarConfirmModal';
import {
  actualizarNotasGenerales,
  obtenerNotasGenerales,
} from './MontoAcordadoField';
import {
  guardarPlantillasWhatsApp,
  obtenerPlantillasWhatsApp,
  type PlantillasWhatsApp,
  restaurarPlantillasWhatsApp,
  type TipoMensajeWhatsApp,
  VARIABLES_PLANTILLA_WHATSAPP,
} from '../utils/perfilEstudioHelpers';

const DEFINICION_PLANTILLAS_WHATSAPP: ReadonlyArray<{
  clave: TipoMensajeWhatsApp;
  titulo: string;
  descripcion: string;
  variablesExtra?: ReadonlyArray<{ token: string; etiqueta: string }>;
}> = [
  {
    clave: 'confirmacion',
    titulo: 'Plantilla de confirmación',
    descripcion: 'Se usa en el botón "Enviar WhatsApp" para confirmar la cita.',
  },
  {
    clave: 'recordatorio_24h',
    titulo: 'Plantilla de recordatorio 24h',
    descripcion: 'Se usa en "Recordatorio 24h (WhatsApp)" y en la vista Recordatorios.',
  },
  {
    clave: 'cambio_estado',
    titulo: 'Plantilla de cambio de estado',
    descripcion: 'Se usa al avisar un cambio de estado desde el Detalle de Sesión.',
    variablesExtra: [{ token: '[Estado]', etiqueta: 'Nuevo estado' }],
  },
  {
    clave: 'cedula',
    titulo: 'Plantilla de envío de Cédula',
    descripcion: 'Se usa en "Enviar Cédula por WhatsApp" para compartir "Mi cita".',
  },
];

interface IntegracionesViewProps {
  estadoCalendar: EstadoGoogleCalendar;
  perfilEstudio: PerfilEstudio;
  esDueno: boolean;
  sesiones?: Sesion[];
  clientes?: Cliente[];
  onSolicitarSyncGoogleCalendar?: (
    req: SolicitudSyncGoogleCalendar,
  ) => ResultadoSyncGoogleCalendar | null;
  onVerDetalleSesion?: (sesionId: string) => void;
  onIrAPerfilEstudio?: () => void;
}

interface SesionActualizadaSync {
  sesionId: string;
  clienteNombre: string;
  campos: string[];
  detalle: string;
}

interface ConflictoSyncCalendar {
  sesion: Sesion;
  cliente: Cliente | null;
  eventId: string;
  fechaApp: string;
  horaApp: string;
  duracionApp: number | null;
  fechaCalendar: string;
  horaCalendar: string;
  duracionCalendar: number | null;
  zonaCalendar: string | null;
  notasCalendar: string | null;
  tituloCalendar: string;
  resumenCambios: string[];
}

interface EventoEliminadoSync {
  sesion: Sesion;
  cliente: Cliente | null;
  eventId: string;
}

interface ResumenUltimaSync {
  revisadas: number;
  actualizadas: number;
  conflictos: number;
  eliminados: number;
  errores: number;
  fechaHora: string;
}

function normalizarTextoComparacion(texto: string): string {
  return texto.replace(/\r\n/g, '\n').trim();
}

function etiquetaCampoSync(campo: string): string {
  if (campo === 'Fecha_sesión') return 'fecha';
  if (campo === 'Hora_sesión') return 'hora';
  if (campo === 'Duracion_estimada') return 'duración';
  if (campo === 'Zona') return 'título/zona';
  if (campo === 'Notas_sesión') return 'descripción/notas';
  return campo;
}

function formatearHorarioCorto(
  fecha: string,
  hora: string,
  duracion: number | null,
): string {
  const partes = [fecha || 'Sin fecha'];
  if (hora) partes.push(hora);
  if (duracion !== null && duracion > 0) partes.push(`${duracion} min`);
  return partes.join(' · ');
}

function GoogleLogoIcon() {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className="block w-4 h-4 shrink-0"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
      <path fill="none" d="M0 0h48v48H0z" />
    </svg>
  );
}

function formatearHoraConexion(iso: string | null): string {
  if (!iso) return '';
  return formatHora(iso, undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const IntegracionesView: React.FC<IntegracionesViewProps> = ({
  estadoCalendar,
  perfilEstudio,
  esDueno,
  sesiones = [],
  clientes = [],
  onSolicitarSyncGoogleCalendar,
  onVerDetalleSesion,
  onIrAPerfilEstudio,
}) => {
  const { regionLocale } = useTranslation();
  const [conectando, setConectando] = useState(false);
  const [mensajeOk, setMensajeOk] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // GCAL.3 — Sincronización bidireccional manual
  const [sincronizando, setSincronizando] = useState(false);
  const [errorSync, setErrorSync] = useState<string | null>(null);
  const [resumenSync, setResumenSync] = useState<ResumenUltimaSync | null>(null);
  const [actualizadasSync, setActualizadasSync] = useState<
    SesionActualizadaSync[]
  >([]);
  const [conflictosSync, setConflictosSync] = useState<ConflictoSyncCalendar[]>(
    [],
  );
  const [eliminadosSync, setEliminadosSync] = useState<EventoEliminadoSync[]>(
    [],
  );
  const [avisosSync, setAvisosSync] = useState<string[]>([]);
  const [procesandoSesionId, setProcesandoSesionId] = useState<string | null>(
    null,
  );

  const sesionesVinculadas = sesiones.filter((s) =>
    Boolean((s.Google_calendar_event_id ?? '').trim()),
  );

  const [configInicial] = useState(() =>
    obtenerConfigRecordatoriosGoogleCalendar(),
  );
  const [habilitarPrincipal, setHabilitarPrincipal] = useState(
    configInicial.habilitarPrincipal,
  );
  const [minutosPrincipalInput, setMinutosPrincipalInput] = useState(
    String(configInicial.minutosPrincipal),
  );
  const [habilitarSecundario, setHabilitarSecundario] = useState(
    configInicial.habilitarSecundario,
  );
  const [minutosSecundarioInput, setMinutosSecundarioInput] = useState(
    String(configInicial.minutosSecundario),
  );
  const [errorRecordatorios, setErrorRecordatorios] = useState<string | null>(
    null,
  );
  const [mensajeRecordatorios, setMensajeRecordatorios] = useState<
    string | null
  >(null);

  // WSP.2 — Plantillas editables de WhatsApp (guardadas solo en localStorage)
  const [plantillasWa, setPlantillasWa] = useState<PlantillasWhatsApp>(() =>
    obtenerPlantillasWhatsApp(),
  );
  const [mensajePlantillasWa, setMensajePlantillasWa] = useState<string | null>(
    null,
  );

  const handleCambiarPlantillaWa = (
    clave: TipoMensajeWhatsApp,
    valor: string,
  ) => {
    setPlantillasWa((prev) => ({ ...prev, [clave]: valor }));
    setMensajePlantillasWa(null);
  };

  const handleInsertarVariableWa = (
    clave: TipoMensajeWhatsApp,
    token: string,
  ) => {
    setPlantillasWa((prev) => {
      const actual = prev[clave] ?? '';
      const separador =
        actual && !/\s$/.test(actual) ? ' ' : '';
      return { ...prev, [clave]: `${actual}${separador}${token}` };
    });
    setMensajePlantillasWa(null);
  };

  const handleGuardarPlantillasWa = (e: React.FormEvent) => {
    e.preventDefault();
    const guardadas = guardarPlantillasWhatsApp(plantillasWa);
    setPlantillasWa(guardadas);
    setMensajePlantillasWa(
      'Plantillas de WhatsApp guardadas en este navegador. Los botones de WhatsApp ya usan estos textos.',
    );
  };

  const handleRestaurarPlantillasWa = () => {
    const defaults = restaurarPlantillasWhatsApp();
    setPlantillasWa(defaults);
    setMensajePlantillasWa(
      'Se restauraron las plantillas de WhatsApp por defecto.',
    );
  };

  const direccionEstudio = (perfilEstudio.direccion ?? '').trim();

  const validarMinutos = (raw: string, etiqueta: string): number | null => {
    const limpio = raw.trim();
    if (!limpio) {
      setErrorRecordatorios(`Ingresa los minutos para ${etiqueta}.`);
      return null;
    }
    const num = Number(limpio);
    if (
      !Number.isFinite(num) ||
      !Number.isInteger(num) ||
      num < RECORDATORIO_MIN_MINUTOS ||
      num > RECORDATORIO_MAX_MINUTOS
    ) {
      setErrorRecordatorios(
        `Los minutos de ${etiqueta} deben ser un número entero entre ${RECORDATORIO_MIN_MINUTOS} y ${RECORDATORIO_MAX_MINUTOS} (hasta 4 semanas).`,
      );
      return null;
    }
    return num;
  };

  const handleGuardarRecordatorios = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorRecordatorios(null);
    setMensajeRecordatorios(null);

    const minPrincipal = habilitarPrincipal
      ? validarMinutos(minutosPrincipalInput, 'el recordatorio principal')
      : Number(minutosPrincipalInput) ||
        CONFIG_RECORDATORIOS_DEFECTO.minutosPrincipal;
    if (habilitarPrincipal && minPrincipal === null) return;

    const minSecundario = habilitarSecundario
      ? validarMinutos(minutosSecundarioInput, 'el recordatorio secundario')
      : Number(minutosSecundarioInput) ||
        CONFIG_RECORDATORIOS_DEFECTO.minutosSecundario;
    if (habilitarSecundario && minSecundario === null) return;

    const guardada = guardarConfigRecordatoriosGoogleCalendar({
      habilitarPrincipal,
      minutosPrincipal: minPrincipal ?? CONFIG_RECORDATORIOS_DEFECTO.minutosPrincipal,
      habilitarSecundario,
      minutosSecundario: minSecundario ?? CONFIG_RECORDATORIOS_DEFECTO.minutosSecundario,
    });
    setMinutosPrincipalInput(String(guardada.minutosPrincipal));
    setMinutosSecundarioInput(String(guardada.minutosSecundario));
    setMensajeRecordatorios(
      'Recordatorios guardados. Se aplicarán a los eventos nuevos que crees en Google Calendar.',
    );
  };

  const handleRestaurarRecordatorios = () => {
    setErrorRecordatorios(null);
    const guardada = guardarConfigRecordatoriosGoogleCalendar(
      CONFIG_RECORDATORIOS_DEFECTO,
    );
    setHabilitarPrincipal(guardada.habilitarPrincipal);
    setMinutosPrincipalInput(String(guardada.minutosPrincipal));
    setHabilitarSecundario(guardada.habilitarSecundario);
    setMinutosSecundarioInput(String(guardada.minutosSecundario));
    setMensajeRecordatorios(
      'Valores restaurados: 1440 min (24 h antes) y 120 min (2 h antes) para eventos nuevos.',
    );
  };

  const previewPrincipal = Number(minutosPrincipalInput);
  const previewSecundario = Number(minutosSecundarioInput);

  const handleConectar = async () => {
    setError(null);
    setMensajeOk(null);
    setConectando(true);
    try {
      const nuevo = await conectarGoogleCalendar();
      setMensajeOk(
        `Google Calendar conectado correctamente (${nuevo.correo || 'tu cuenta de Google'}).`,
      );
    } catch (err) {
      if (err instanceof GoogleCalendarError) {
        setError(err.message);
      } else {
        setError(
          'No pudimos conectar Google Calendar. Permite las ventanas emergentes e inténtalo de nuevo.',
        );
      }
    } finally {
      setConectando(false);
    }
  };

  const handleDesconectar = () => {
    desconectarGoogleCalendar();
    setError(null);
    setMensajeOk('Google Calendar fue desconectado de esta sesión.');
  };

  const buscarCliente = (sesion: Sesion): Cliente | null =>
    clientes.find(
      (c) =>
        c.ID_cliente === sesion.Cliente_ID ||
        c.Correo.toLowerCase() === (sesion.Correo_cliente ?? '').toLowerCase(),
    ) ?? null;

  const handleSincronizarAhora = async () => {
    setErrorSync(null);
    setResumenSync(null);
    setActualizadasSync([]);
    setConflictosSync([]);
    setEliminadosSync([]);
    setAvisosSync([]);

    if (!estadoCalendar.conectado) {
      setErrorSync(MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO);
      return;
    }

    if (sesionesVinculadas.length === 0) {
      setResumenSync({
        revisadas: 0,
        actualizadas: 0,
        conflictos: 0,
        eliminados: 0,
        errores: 0,
        fechaHora: formatHora(new Date(), regionLocale, {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
      return;
    }

    setSincronizando(true);
    const nuevasActualizadas: SesionActualizadaSync[] = [];
    const nuevosConflictos: ConflictoSyncCalendar[] = [];
    const nuevosEliminados: EventoEliminadoSync[] = [];
    const nuevosAvisos: string[] = [];
    let erroresCount = 0;

    try {
      for (const sesion of sesionesVinculadas) {
        const eventId = (sesion.Google_calendar_event_id ?? '').trim();
        if (!eventId) continue;
        const cliente = buscarCliente(sesion);
        const clienteNombre =
          (cliente?.Nombre ?? '').trim() ||
          (sesion.Correo_cliente ?? '').trim() ||
          'Cliente';

        let lectura;
        try {
          lectura = await obtenerEventoGoogleCalendar(eventId);
        } catch (err) {
          if (
            err instanceof GoogleCalendarError &&
            (err.codigo === 'NO_CONECTADO' ||
              err.codigo === 'SESION_EXPIRADA' ||
              err.codigo === 'SIN_PERMISOS')
          ) {
            setErrorSync(err.message);
            erroresCount += 1;
            break;
          }
          erroresCount += 1;
          nuevosAvisos.push(
            `No se pudo leer el evento de la sesión ${sesion.ID_sesion}: ${
              err instanceof Error ? err.message : 'error inesperado.'
            }`,
          );
          continue;
        }

        if (lectura.estado === 'eliminado') {
          nuevosEliminados.push({ sesion, cliente, eventId });
          continue;
        }

        const extraidos = extraerDatosEventoGoogleCalendar(lectura.evento);
        const snapshot = obtenerSnapshotSyncGoogleCalendar(eventId);

        const parsedFechaApp = parsearFechaSesionLocal(sesion.Fecha_sesión);
        const fechaApp =
          parsedFechaApp?.fechaYmd || (sesion.Fecha_sesión ?? '').trim();
        const horaAppRaw = extraerHoraDeSesion(sesion);
        const horaApp = horaAppRaw === 'Sin hora' ? '' : horaAppRaw;
        const durApp =
          typeof sesion.Duracion_estimada === 'number' &&
          Number.isFinite(sesion.Duracion_estimada) &&
          sesion.Duracion_estimada > 0
            ? Math.round(sesion.Duracion_estimada)
            : null;
        const zonaApp = (sesion.Zona ?? '').trim();
        const notasApp = normalizarTextoComparacion(
          obtenerNotasGenerales(sesion.Notas_sesión ?? ''),
        );
        const tituloApp = construirTituloEventoGoogleCalendar(sesion, cliente);

        const fechaCal = extraidos.fechaYmd;
        const horaCal = extraidos.esTodoElDia ? horaApp : extraidos.horaInicio;
        const durCal = extraidos.esTodoElDia ? durApp : extraidos.duracionMinutos;
        const notasCal =
          extraidos.notasDeDescripcion !== null
            ? normalizarTextoComparacion(extraidos.notasDeDescripcion)
            : notasApp;

        const cambioFecha = Boolean(fechaCal && fechaCal !== fechaApp);
        const cambioHora = Boolean(
          !extraidos.esTodoElDia &&
            extraidos.horaInicio &&
            extraidos.horaInicio !== horaApp &&
            (!snapshot || extraidos.horaInicio !== snapshot.horaInicio),
        );
        const cambioDur = Boolean(
          !extraidos.esTodoElDia &&
            extraidos.duracionMinutos !== null &&
            extraidos.duracionMinutos !== durApp &&
            (!snapshot ||
              extraidos.duracionMinutos !== snapshot.duracionMinutos),
        );
        const cambioZona = Boolean(
          extraidos.zonaDeTitulo &&
            extraidos.zonaDeTitulo !== zonaApp &&
            (!snapshot || extraidos.titulo !== snapshot.titulo),
        );
        const cambioNotas = Boolean(
          extraidos.notasDeDescripcion !== null &&
            notasCal !== notasApp &&
            (!snapshot || notasCal !== normalizarTextoComparacion(snapshot.notasGenerales)),
        );

        if (
          extraidos.tituloPersonalizado &&
          extraidos.titulo !== tituloApp &&
          (!snapshot || extraidos.titulo !== snapshot.titulo)
        ) {
          nuevosAvisos.push(
            `Sesión ${sesion.ID_sesion}: el título en Google Calendar cambió a "${extraidos.titulo}". Como no sigue el formato "Tatuaje — Cliente — Zona", no se sobrescribió la zona automáticamente.`,
          );
        }

        const esCambioFechaSoloEnCalendar = Boolean(
          cambioFecha &&
            snapshot &&
            fechaApp === snapshot.fechaYmd &&
            fechaCal !== snapshot.fechaYmd,
        );

        if (cambioFecha && !esCambioFechaSoloEnCalendar) {
          const resumenCambios = ['fecha'];
          if (cambioHora) resumenCambios.push('hora');
          if (cambioDur) resumenCambios.push('duración');
          if (cambioZona) resumenCambios.push('título/zona');
          if (cambioNotas) resumenCambios.push('descripción/notas');

          nuevosConflictos.push({
            sesion,
            cliente,
            eventId,
            fechaApp,
            horaApp,
            duracionApp: durApp,
            fechaCalendar: fechaCal,
            horaCalendar: horaCal,
            duracionCalendar: durCal,
            zonaCalendar: cambioZona ? extraidos.zonaDeTitulo : null,
            notasCalendar: cambioNotas ? notasCal : null,
            tituloCalendar: extraidos.titulo || tituloApp,
            resumenCambios,
          });
          continue;
        }

        const cambios: CambiosSincronizacionGoogleCalendar = {};
        if (esCambioFechaSoloEnCalendar) {
          cambios.Fecha_sesión = fechaCal;
        }
        if (cambioHora) {
          cambios.Hora_sesión = extraidos.horaInicio;
        }
        if (cambioDur && extraidos.duracionMinutos !== null) {
          cambios.Duracion_estimada = extraidos.duracionMinutos;
        }
        if (cambioZona && extraidos.zonaDeTitulo) {
          cambios.Zona = extraidos.zonaDeTitulo;
        }
        if (cambioNotas) {
          cambios.Notas_sesión = actualizarNotasGenerales(
            sesion.Notas_sesión ?? '',
            notasCal,
          );
        }

        if (Object.keys(cambios).length > 0) {
          try {
            const { camposActualizados } =
              await aplicarCambiosGoogleCalendarSesion({
                sesion,
                cambios,
                motivo:
                  'Sincronización bidireccional desde Google Calendar (manual)',
              });
            if (camposActualizados.length > 0) {
              nuevasActualizadas.push({
                sesionId: sesion.ID_sesion,
                clienteNombre,
                campos: camposActualizados,
                detalle: camposActualizados.map(etiquetaCampoSync).join(', '),
              });
            }
          } catch (err) {
            erroresCount += 1;
            nuevosAvisos.push(
              `No se pudo actualizar la sesión ${sesion.ID_sesion} en ${BRAND_CONFIG.nombreCorto}: ${
                err instanceof Error ? err.message : 'error al guardar.'
              }`,
            );
            continue;
          }
        }

        guardarSnapshotSyncGoogleCalendar({
          eventId,
          sesionId: sesion.ID_sesion,
          fechaYmd: fechaCal || fechaApp,
          horaInicio: cambioHora ? extraidos.horaInicio : horaApp,
          duracionMinutos:
            cambioDur && extraidos.duracionMinutos !== null
              ? extraidos.duracionMinutos
              : durApp,
          titulo: extraidos.titulo || tituloApp,
          notasGenerales: cambioNotas ? notasCal : notasApp,
          sincronizadoEn: new Date().toISOString(),
        });
      }

      setActualizadasSync(nuevasActualizadas);
      setConflictosSync(nuevosConflictos);
      setEliminadosSync(nuevosEliminados);
      setAvisosSync(nuevosAvisos);
      setResumenSync({
        revisadas: sesionesVinculadas.length,
        actualizadas: nuevasActualizadas.length,
        conflictos: nuevosConflictos.length,
        eliminados: nuevosEliminados.length,
        errores: erroresCount,
        fechaHora: formatHora(new Date(), regionLocale, {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    } finally {
      setSincronizando(false);
    }
  };

  const handleResolverConflictoCalendar = async (
    conflicto: ConflictoSyncCalendar,
  ) => {
    setProcesandoSesionId(conflicto.sesion.ID_sesion);
    setErrorSync(null);
    try {
      const cambios: CambiosSincronizacionGoogleCalendar = {
        Fecha_sesión: conflicto.fechaCalendar,
      };
      if (conflicto.horaCalendar && conflicto.horaCalendar !== conflicto.horaApp) {
        cambios.Hora_sesión = conflicto.horaCalendar;
      }
      if (
        conflicto.duracionCalendar !== null &&
        conflicto.duracionCalendar !== conflicto.duracionApp
      ) {
        cambios.Duracion_estimada = conflicto.duracionCalendar;
      }
      if (conflicto.zonaCalendar) {
        cambios.Zona = conflicto.zonaCalendar;
      }
      if (conflicto.notasCalendar !== null) {
        cambios.Notas_sesión = actualizarNotasGenerales(
          conflicto.sesion.Notas_sesión ?? '',
          conflicto.notasCalendar,
        );
      }

      const { camposActualizados } = await aplicarCambiosGoogleCalendarSesion({
        sesion: conflicto.sesion,
        cambios,
        motivo:
          'Conflicto resuelto a favor de Google Calendar (sincronización bidireccional)',
      });

      guardarSnapshotSyncGoogleCalendar({
        eventId: conflicto.eventId,
        sesionId: conflicto.sesion.ID_sesion,
        fechaYmd: conflicto.fechaCalendar,
        horaInicio: conflicto.horaCalendar || conflicto.horaApp,
        duracionMinutos:
          conflicto.duracionCalendar ?? conflicto.duracionApp ?? null,
        titulo: conflicto.tituloCalendar,
        notasGenerales:
          conflicto.notasCalendar ??
          normalizarTextoComparacion(
            obtenerNotasGenerales(conflicto.sesion.Notas_sesión ?? ''),
          ),
        sincronizadoEn: new Date().toISOString(),
      });

      setConflictosSync((prev) =>
        prev.filter((c) => c.sesion.ID_sesion !== conflicto.sesion.ID_sesion),
      );
      setActualizadasSync((prev) => [
        {
          sesionId: conflicto.sesion.ID_sesion,
          clienteNombre:
            (conflicto.cliente?.Nombre ?? '').trim() ||
            conflicto.sesion.Correo_cliente,
          campos: camposActualizados,
          detalle: `${camposActualizados
            .map(etiquetaCampoSync)
            .join(', ')} (conflicto resuelto desde Google Calendar)`,
        },
        ...prev,
      ]);
    } catch (err) {
      setErrorSync(
        err instanceof Error
          ? err.message
          : 'No pudimos aplicar los cambios de Google Calendar en la sesión.',
      );
    } finally {
      setProcesandoSesionId(null);
    }
  };

  const handleResolverConflictoApp = (conflicto: ConflictoSyncCalendar) => {
    if (!onSolicitarSyncGoogleCalendar) return;
    setErrorSync(null);
    const res = onSolicitarSyncGoogleCalendar({
      tipo: 'actualizar',
      sesion: conflicto.sesion,
      cliente: conflicto.cliente,
      fechaAnteriorTexto: formatearHorarioCorto(
        conflicto.fechaCalendar,
        conflicto.horaCalendar,
        conflicto.duracionCalendar,
      ),
      onResultado: (r) => {
        if (r.tipo === 'ok') {
          setConflictosSync((prev) =>
            prev.filter(
              (c) => c.sesion.ID_sesion !== conflicto.sesion.ID_sesion,
            ),
          );
          setActualizadasSync((prev) => [
            {
              sesionId: conflicto.sesion.ID_sesion,
              clienteNombre:
                (conflicto.cliente?.Nombre ?? '').trim() ||
                conflicto.sesion.Correo_cliente,
              campos: ['Google Calendar'],
              detalle: 'Google Calendar actualizado con la fecha de la app',
            },
            ...prev,
          ]);
        }
      },
    });
    if (res) {
      setErrorSync(res.texto);
    }
  };

  const handleRecrearEventoEliminado = (item: EventoEliminadoSync) => {
    if (!onSolicitarSyncGoogleCalendar) return;
    setErrorSync(null);
    const res = onSolicitarSyncGoogleCalendar({
      tipo: 'crear',
      sesion: item.sesion,
      cliente: item.cliente,
      onResultado: (r) => {
        if (r.tipo === 'ok') {
          eliminarSnapshotSyncGoogleCalendar(item.eventId);
          setEliminadosSync((prev) =>
            prev.filter((e) => e.sesion.ID_sesion !== item.sesion.ID_sesion),
          );
          setActualizadasSync((prev) => [
            {
              sesionId: item.sesion.ID_sesion,
              clienteNombre:
                (item.cliente?.Nombre ?? '').trim() ||
                item.sesion.Correo_cliente,
              campos: ['Google Calendar'],
              detalle: 'Evento recreado en Google Calendar',
            },
            ...prev,
          ]);
        }
      },
    });
    if (res) {
      setErrorSync(res.texto);
    }
  };

  const handleDesvincularEventoEliminado = async (
    item: EventoEliminadoSync,
  ) => {
    setProcesandoSesionId(item.sesion.ID_sesion);
    setErrorSync(null);
    try {
      await actualizarGoogleCalendarEventIdSesion(item.sesion.ID_sesion, '');
      eliminarSnapshotSyncGoogleCalendar(item.eventId);
      setEliminadosSync((prev) =>
        prev.filter((e) => e.sesion.ID_sesion !== item.sesion.ID_sesion),
      );
      setAvisosSync((prev) => [
        `Sesión ${item.sesion.ID_sesion}: se quitó el vínculo con el evento eliminado.`,
        ...prev,
      ]);
    } catch (err) {
      setErrorSync(
        err instanceof Error
          ? err.message
          : 'No pudimos desvincular el evento eliminado.',
      );
    } finally {
      setProcesandoSesionId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="dinky-paper-sheet p-6 sm:p-8 space-y-6">
        <BinderClip />

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
          <div>
            <h2 className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              Integraciones
            </h2>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
              Conecta servicios externos autorizados para sincronizar tu agenda del estudio sin salir del panel.
            </p>
          </div>
          <Plug className="w-5 h-5 text-[var(--color-texto-oscuro-suave)] shrink-0" aria-hidden="true" />
        </div>

        {/* Tarjeta Google Calendar */}
        <article className="dinky-paper-inset p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-[4px] bg-white border border-[var(--color-texto-oscuro)]/15 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                    Google Calendar
                  </h3>
                  <MetalBadge
                    label={estadoCalendar.conectado ? 'Conectado' : 'No conectado'}
                    tono={estadoCalendar.conectado ? 'ok' : 'alerta'}
                  />
                </div>
                <p className="text-xs sm:text-sm text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                  Crea, actualiza y elimina eventos en tu Google Calendar principal cuando confirmes, reagendes o canceles una sesión desde el panel.
                </p>
                {estadoCalendar.conectado && estadoCalendar.correo && (
                  <p className="text-xs text-[var(--color-exito)] font-medium pt-0.5">
                    Cuenta activa:{' '}
                    <span className="font-mono">{estadoCalendar.correo}</span>
                    {estadoCalendar.conectadoEn && (
                      <span className="text-[var(--color-texto-oscuro-suave)] font-normal">
                        {' '}
                        · conectado a las {formatearHoraConexion(estadoCalendar.conectadoEn)}
                      </span>
                    )}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!estadoCalendar.conectado ? (
                <button
                  type="button"
                  onClick={() => void handleConectar()}
                  disabled={conectando}
                  className="px-4 py-2.5 bg-white hover:bg-[var(--color-papel-suave)] active:bg-[var(--color-neutro-claro)] text-[var(--color-fondo-elevado)] border border-[var(--color-texto-terciario)] rounded-[4px] text-sm font-medium shadow-xs disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer"
                >
                  <GoogleLogoIcon />
                  <span>
                    {conectando ? 'Conectando...' : 'Conectar Google Calendar'}
                  </span>
                </button>
              ) : (
                <>
                  <DinkyMotionButton
                    type="button"
                    onClick={() => void handleConectar()}
                    disabled={conectando}
                    className="px-3.5 py-2 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-papel)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] disabled:opacity-60 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${conectando ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    {conectando ? 'Reconectando...' : 'Reconectar'}
                  </DinkyMotionButton>
                  <DinkyMotionButton
                    type="button"
                    onClick={handleDesconectar}
                    disabled={conectando}
                    className="px-3.5 py-2 border border-[var(--color-error)]/35 bg-[var(--color-error-fondo)] hover:bg-[var(--color-error-borde)] text-[var(--color-error)] text-xs font-medium rounded-[4px] disabled:opacity-60 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Link2Off className="w-3.5 h-3.5" aria-hidden="true" />
                    Desconectar
                  </DinkyMotionButton>
                </>
              )}
            </div>
          </div>

          {!estadoCalendar.conectado && (
            <div
              role="alert"
              className="p-3.5 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] text-xs text-[var(--color-advertencia)] flex items-start gap-2.5"
            >
              <AlertTriangle
                className="w-4 h-4 text-[var(--color-advertencia-media)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span className="font-medium">
                {MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO}
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-3.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]"
            >
              {error}
            </div>
          )}

          {mensajeOk && (
            <div
              role="status"
              className="p-3.5 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] text-xs text-[var(--color-exito)] flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{mensajeOk}</span>
            </div>
          )}

          {/* Configuración de recordatorios para eventos nuevos (GCAL.2) */}
          <form
            onSubmit={handleGuardarRecordatorios}
            className="pt-4 border-t border-[var(--color-texto-oscuro)]/15 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="space-y-0.5">
                <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)] inline-flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                  Recordatorios de Google Calendar
                </h4>
                <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                  Define las notificaciones (en minutos antes de la cita) que se añadirán a los eventos nuevos. Los cambios no modifican eventos ya creados.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRestaurarRecordatorios}
                className="self-start sm:self-auto px-2.5 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-papel)] text-[var(--color-texto-oscuro)] text-[11px] font-medium rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                Restaurar (24 h y 2 h)
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-[4px] bg-white/80 border border-[var(--color-texto-oscuro)]/15 space-y-2.5">
                <label className="flex items-center gap-2 text-xs font-medium text-[var(--color-texto-oscuro)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={habilitarPrincipal}
                    onChange={(e) => {
                      setHabilitarPrincipal(e.target.checked);
                      setMensajeRecordatorios(null);
                      setErrorRecordatorios(null);
                    }}
                    className="w-4 h-4 accent-[var(--color-acento-secundario)] rounded"
                  />
                  Recordatorio 1 (principal)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={RECORDATORIO_MIN_MINUTOS}
                    max={RECORDATORIO_MAX_MINUTOS}
                    step={5}
                    disabled={!habilitarPrincipal}
                    value={minutosPrincipalInput}
                    onChange={(e) => {
                      setMinutosPrincipalInput(e.target.value);
                      setMensajeRecordatorios(null);
                      setErrorRecordatorios(null);
                    }}
                    aria-label="Minutos del recordatorio principal"
                    className="dinky-input-paper w-32 px-3 py-1.5 text-sm font-mono tabular-nums disabled:opacity-50"
                  />
                  <span className="text-xs text-[var(--color-texto-oscuro-suave)]">
                    min{' '}
                    {habilitarPrincipal &&
                      Number.isFinite(previewPrincipal) &&
                      previewPrincipal >= 0 &&
                      previewPrincipal <= RECORDATORIO_MAX_MINUTOS && (
                        <span className="text-[var(--color-texto-oscuro)] font-medium">
                          ({formatearAntelacionRecordatorio(previewPrincipal)})
                        </span>
                      )}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-[4px] bg-white/80 border border-[var(--color-texto-oscuro)]/15 space-y-2.5">
                <label className="flex items-center gap-2 text-xs font-medium text-[var(--color-texto-oscuro)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={habilitarSecundario}
                    onChange={(e) => {
                      setHabilitarSecundario(e.target.checked);
                      setMensajeRecordatorios(null);
                      setErrorRecordatorios(null);
                    }}
                    className="w-4 h-4 accent-[var(--color-acento-secundario)] rounded"
                  />
                  Recordatorio 2 (opcional)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={RECORDATORIO_MIN_MINUTOS}
                    max={RECORDATORIO_MAX_MINUTOS}
                    step={5}
                    disabled={!habilitarSecundario}
                    value={minutosSecundarioInput}
                    onChange={(e) => {
                      setMinutosSecundarioInput(e.target.value);
                      setMensajeRecordatorios(null);
                      setErrorRecordatorios(null);
                    }}
                    aria-label="Minutos del recordatorio secundario"
                    className="dinky-input-paper w-32 px-3 py-1.5 text-sm font-mono tabular-nums disabled:opacity-50"
                  />
                  <span className="text-xs text-[var(--color-texto-oscuro-suave)]">
                    min{' '}
                    {habilitarSecundario &&
                      Number.isFinite(previewSecundario) &&
                      previewSecundario >= 0 &&
                      previewSecundario <= RECORDATORIO_MAX_MINUTOS && (
                        <span className="text-[var(--color-texto-oscuro)] font-medium">
                          ({formatearAntelacionRecordatorio(previewSecundario)})
                        </span>
                      )}
                  </span>
                </div>
              </div>
            </div>

            {errorRecordatorios && (
              <div
                role="alert"
                className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]"
              >
                {errorRecordatorios}
              </div>
            )}

            {mensajeRecordatorios && (
              <div
                role="status"
                className="p-3 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] text-xs text-[var(--color-exito)] flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{mensajeRecordatorios}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                Por defecto: 1440 min (24 h antes) y 120 min (2 h antes). Se guarda en este navegador.
              </p>
              <DinkyMotionButton
                type="submit"
                className="px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                Guardar recordatorios
              </DinkyMotionButton>
            </div>
          </form>

          {/* Sincronización bidireccional manual (GCAL.3) */}
          <div className="pt-4 border-t border-[var(--color-texto-oscuro)]/15 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)] inline-flex items-center gap-1.5">
                    <ArrowRightLeft
                      className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]"
                      aria-hidden="true"
                    />
                    Sincronización bidireccional
                  </h4>
                  <MetalBadge
                    label={`${sesionesVinculadas.length} ${
                      sesionesVinculadas.length === 1
                        ? 'sesión vinculada'
                        : 'sesiones vinculadas'
                    }`}
                    tono="neutral"
                  />
                </div>
                <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                  Consulta manualmente los eventos vinculados en Google Calendar para traer cambios de fecha, hora, título/zona o descripción a {BRAND_CONFIG.nombreCorto} y registrar cada modificación en el Historial de cambios.
                </p>
              </div>
              <DinkyMotionButton
                type="button"
                disabled={sincronizando || !estadoCalendar.conectado}
                onClick={() => void handleSincronizarAhora()}
                className="self-start sm:self-auto px-4 py-2 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] disabled:opacity-55 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${sincronizando ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                {sincronizando ? 'Sincronizando...' : 'Sincronizar ahora'}
              </DinkyMotionButton>
            </div>

            {errorSync && (
              <div
                role="alert"
                className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]"
              >
                {errorSync}
              </div>
            )}

            {resumenSync && (
              <div
                role="status"
                className={`p-3 rounded-[4px] border text-xs ${
                  resumenSync.conflictos > 0 ||
                  resumenSync.eliminados > 0 ||
                  resumenSync.errores > 0
                    ? 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-media)] text-[var(--color-advertencia)]'
                    : 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)] text-[var(--color-exito)]'
                }`}
              >
                {resumenSync.revisadas === 0 ? (
                  <span>
                    No hay sesiones vinculadas a Google Calendar para sincronizar.
                  </span>
                ) : (
                  <span>
                    Sincronización completada ({resumenSync.fechaHora}):{' '}
                    <strong>{resumenSync.revisadas}</strong> revisadas ·{' '}
                    <strong>{resumenSync.actualizadas}</strong> actualizadas ·{' '}
                    <strong>{resumenSync.conflictos}</strong> conflictos ·{' '}
                    <strong>{resumenSync.eliminados}</strong> eliminados
                    {resumenSync.errores > 0
                      ? ` · ${resumenSync.errores} errores`
                      : ''}
                    .
                  </span>
                )}
              </div>
            )}

            {/* Eventos eliminados en Google Calendar */}
            {eliminadosSync.length > 0 && (
              <div className="space-y-2.5">
                {eliminadosSync.map((item) => {
                  const busy = procesandoSesionId === item.sesion.ID_sesion;
                  return (
                    <div
                      key={`elim-${item.sesion.ID_sesion}`}
                      role="alert"
                      className="p-3.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-[var(--color-error)]"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="font-semibold">
                          El evento de la sesión {item.sesion.ID_sesion} fue eliminado en Google Calendar. ¿Quieres recrearlo?
                        </p>
                        <p className="text-[11px] text-[var(--color-acento-secundario-oscuro)]">
                          {(item.cliente?.Nombre ?? '').trim() ||
                            item.sesion.Correo_cliente}{' '}
                          ·{' '}
                          {formatearHorarioCorto(
                            item.sesion.Fecha_sesión,
                            extraerHoraDeSesion(item.sesion) === 'Sin hora'
                              ? ''
                              : extraerHoraDeSesion(item.sesion),
                            typeof item.sesion.Duracion_estimada === 'number'
                              ? item.sesion.Duracion_estimada
                              : null,
                          )}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <DinkyMotionButton
                          type="button"
                          disabled={busy}
                          onClick={() => handleRecrearEventoEliminado(item)}
                          className="px-3 py-1.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <CalendarPlus
                            className="w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                          Recrear evento
                        </DinkyMotionButton>
                        <DinkyMotionButton
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleDesvincularEventoEliminado(item)
                          }
                          className="px-3 py-1.5 border border-[var(--color-error)]/35 bg-white hover:bg-[var(--color-error-borde)] text-[var(--color-error)] text-xs font-medium rounded-[4px] disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Unlink className="w-3.5 h-3.5" aria-hidden="true" />
                          Desvincular
                        </DinkyMotionButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Conflictos de fecha entre la app y Google Calendar */}
            {conflictosSync.length > 0 && (
              <div className="space-y-2.5">
                {conflictosSync.map((conflicto) => {
                  const busy =
                    procesandoSesionId === conflicto.sesion.ID_sesion;
                  return (
                    <div
                      key={`conf-${conflicto.sesion.ID_sesion}`}
                      role="alert"
                      className="p-4 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] space-y-3 text-xs text-[var(--color-advertencia)]"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="font-semibold text-[var(--color-advertencia-oscuro)] flex items-center gap-1.5">
                          <AlertTriangle
                            className="w-4 h-4 text-[var(--color-advertencia-media)] shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            Conflicto de fecha en sesión{' '}
                            <span className="font-mono">
                              {conflicto.sesion.ID_sesion}
                            </span>{' '}
                            — {(conflicto.cliente?.Nombre ?? '').trim() ||
                              conflicto.sesion.Correo_cliente}
                          </span>
                        </div>
                        {onVerDetalleSesion && (
                          <button
                            type="button"
                            onClick={() =>
                              onVerDetalleSesion(conflicto.sesion.ID_sesion)
                            }
                            className="self-start sm:self-auto text-[11px] font-medium underline inline-flex items-center gap-1 hover:opacity-80"
                          >
                            Ver sesión
                            <ExternalLink
                              className="w-3 h-3"
                              aria-hidden="true"
                            />
                          </button>
                        )}
                      </div>

                      <p className="text-[11px] leading-relaxed">
                        La app y Google Calendar tienen fechas distintas. Elige cuál versión debe prevalecer (cambios detectados: {conflicto.resumenCambios.join(', ')}).
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="p-2.5 rounded-[4px] bg-white/90 border border-[var(--color-advertencia-media)]/35 space-y-0.5">
                          <div className="text-[10px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                            En la app ({BRAND_CONFIG.nombreCorto})
                          </div>
                          <div className="font-mono font-semibold text-[var(--color-texto-oscuro)]">
                            {formatearHorarioCorto(
                              conflicto.fechaApp,
                              conflicto.horaApp,
                              conflicto.duracionApp,
                            )}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-[4px] bg-white/90 border border-[var(--color-advertencia-media)]/35 space-y-0.5">
                          <div className="text-[10px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                            En Google Calendar
                          </div>
                          <div className="font-mono font-semibold text-[var(--color-texto-oscuro)]">
                            {formatearHorarioCorto(
                              conflicto.fechaCalendar,
                              conflicto.horaCalendar,
                              conflicto.duracionCalendar,
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <DinkyMotionButton
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleResolverConflictoCalendar(conflicto)
                          }
                          className="px-3 py-1.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] disabled:opacity-50 whitespace-nowrap"
                        >
                          {busy ? 'Aplicando...' : 'Usar Google Calendar'}
                        </DinkyMotionButton>
                        <DinkyMotionButton
                          type="button"
                          disabled={busy}
                          onClick={() => handleResolverConflictoApp(conflicto)}
                          className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-papel)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] disabled:opacity-50 whitespace-nowrap"
                        >
                          Mantener fecha de la app
                        </DinkyMotionButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Sesiones actualizadas en esta sincronización */}
            {actualizadasSync.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                  Cambios aplicados ({actualizadasSync.length})
                </div>
                <ul className="space-y-1.5">
                  {actualizadasSync.map((item, idx) => (
                    <li
                      key={`upd-${item.sesionId}-${idx}`}
                      className="p-2.5 rounded-[4px] bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] text-xs text-[var(--color-exito)] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <span>
                        <strong className="font-mono">{item.sesionId}</strong>{' '}
                        ({item.clienteNombre}): {item.detalle}.
                      </span>
                      {onVerDetalleSesion && (
                        <button
                          type="button"
                          onClick={() => onVerDetalleSesion(item.sesionId)}
                          className="self-start sm:self-auto text-[11px] font-medium underline inline-flex items-center gap-1 whitespace-nowrap hover:opacity-80"
                        >
                          Abrir sesión
                          <ExternalLink
                            className="w-3 h-3"
                            aria-hidden="true"
                          />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Avisos adicionales */}
            {avisosSync.length > 0 && (
              <ul className="space-y-1.5">
                {avisosSync.map((aviso, idx) => (
                  <li
                    key={`aviso-sync-${idx}`}
                    className="p-2.5 rounded-[4px] bg-white/80 border border-[var(--color-texto-oscuro)]/15 text-[11px] text-[var(--color-texto-oscuro-suave)]"
                  >
                    {aviso}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--color-texto-oscuro)]/15 text-xs text-[var(--color-texto-oscuro-suave)]">
            <div className="space-y-2">
              <div className="font-heading uppercase tracking-wider text-[11px] font-semibold text-[var(--color-texto-oscuro)]">
                Qué se sincroniza en cada evento
              </div>
              <ul className="space-y-1 list-disc pl-4 leading-relaxed">
                <li>
                  <strong className="text-[var(--color-texto-oscuro)]">Título:</strong> Tatuaje — [Nombre del cliente] — [Zona].
                </li>
                <li>
                  <strong className="text-[var(--color-texto-oscuro)]">Fecha y hora:</strong> fecha y hora de la sesión más la duración estimada (si faltan, se propone 10:00 y 120 min).
                </li>
                <li>
                  <strong className="text-[var(--color-texto-oscuro)]">Recordatorios:</strong> notificaciones previas según los minutos configurados arriba (solo al crear eventos nuevos).
                </li>
                <li>
                  <strong className="text-[var(--color-texto-oscuro)]">Descripción:</strong> arquetipo, estilo recomendado y notas de la sesión (las notas internas privadas nunca se copian).
                </li>
                <li>
                  <strong className="text-[var(--color-texto-oscuro)]">Ubicación:</strong>{' '}
                  {direccionEstudio ? (
                    <span className="text-[var(--color-texto-oscuro)]">{direccionEstudio}</span>
                  ) : (
                    <span>
                      sin dirección en Perfil del estudio.
                      {esDueno && onIrAPerfilEstudio && (
                        <>
                          {' '}
                          <button
                            type="button"
                            onClick={onIrAPerfilEstudio}
                            className="text-[var(--color-acento-secundario)] font-medium underline hover:opacity-80"
                          >
                            Completar dirección
                          </button>
                        </>
                      )}
                    </span>
                  )}
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <div className="font-heading uppercase tracking-wider text-[11px] font-semibold text-[var(--color-texto-oscuro)]">
                Cuándo se actualiza y privacidad
              </div>
              <ul className="space-y-1 list-disc pl-4 leading-relaxed">
                <li>
                  Al pasar una sesión a <strong className="text-[var(--color-texto-oscuro)]">Confirmada</strong> se prepara la creación del evento.
                </li>
                <li>
                  Al cambiar la fecha, hora o duración desde el panel se prepara la actualización del evento vinculado.
                </li>
                <li>
                  Al pasar a <strong className="text-[var(--color-texto-oscuro)]">Cancelada</strong> o eliminar la cita se solicita confirmación para borrar el evento.
                </li>
                <li>
                  Antes de crear, modificar o eliminar cualquier evento en tu calendario te pediremos confirmación rápida con el resumen exacto.
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--color-texto-oscuro)]/12 flex items-start gap-2 text-[11px] text-[var(--color-texto-oscuro-suave)]">
            <ShieldCheck
              className="w-4 h-4 text-[var(--color-texto-oscuro-suave)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              Por seguridad, el acceso a Google Calendar se solicita únicamente para gestionar eventos en calendarios propios de tu cuenta activa y se conserva solo en memoria durante esta sesión del navegador (no se guarda en el navegador ni en la base de datos). Al recargar la página o cerrar sesión deberás volver a conectarlo.
            </p>
          </div>
        </article>

        {/* Tarjeta WhatsApp (WSP.1) */}
        <article className="dinky-paper-inset p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-[4px] bg-white border border-[var(--color-texto-oscuro)]/15 flex items-center justify-center shrink-0">
                <MessageCircle
                  className="w-5 h-5 text-[var(--color-exito)]"
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                    WhatsApp
                  </h3>
                  <MetalBadge label="Enlaces wa.me" tono="ok" />
                </div>
                <p className="text-xs sm:text-sm text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                  Los botones de WhatsApp en el Detalle de Sesión abren enlaces{' '}
                  <span className="font-mono text-[var(--color-texto-oscuro)]">wa.me</span> con el número del cliente y el mensaje listo para confirmación, recordatorio 24 h, cambio de estado o envío de la Cédula de Autor. Solo debes pulsar Enviar en WhatsApp.
                </p>
              </div>
            </div>

            <a
              href="https://chromewebstore.google.com/search/Wprex"
              target="_blank"
              rel="noopener noreferrer"
              className="self-start md:self-center px-4 py-2.5 bg-[var(--color-exito)] hover:bg-[var(--color-exito-oscuro)] text-[var(--color-texto-claro)] rounded-[4px] text-xs sm:text-sm font-medium transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <span>Abrir Chrome Web Store</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="pt-4 border-t border-[var(--color-texto-oscuro)]/15 space-y-3 text-xs text-[var(--color-texto-oscuro-suave)]">
            <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
              Cómo instalar Wprex (extensión de Chrome)
            </h4>
            <ol className="space-y-1.5 list-decimal pl-5 leading-relaxed">
              <li>
                Abre Google Chrome en la computadora del estudio y haz clic en{' '}
                <strong className="text-[var(--color-texto-oscuro)]">Abrir Chrome Web Store</strong>{' '}
                (o busca <strong className="text-[var(--color-texto-oscuro)]">Wprex</strong> en la tienda).
              </li>
              <li>
                Selecciona la extensión y pulsa{' '}
                <strong className="text-[var(--color-texto-oscuro)]">Agregar a Chrome</strong>, luego confirma en{' '}
                <strong className="text-[var(--color-texto-oscuro)]">Agregar extensión</strong>.
              </li>
              <li>
                Fija el icono de la extensión en la barra superior de Chrome e inicia sesión en{' '}
                <strong className="text-[var(--color-texto-oscuro)]">WhatsApp Web</strong> con el número del estudio.
              </li>
              <li>
                Desde el <strong className="text-[var(--color-texto-oscuro)]">Detalle de Sesión</strong> en {BRAND_CONFIG.nombreCorto}, usa los botones de WhatsApp para abrir el mensaje pre-cargado y presionar <strong className="text-[var(--color-texto-oscuro)]">Enviar</strong>.
              </li>
            </ol>
          </div>

          {/* WSP.2 — Plantillas de WhatsApp editables (localStorage) */}
          <form
            onSubmit={handleGuardarPlantillasWa}
            className="pt-4 border-t border-[var(--color-texto-oscuro)]/15 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="space-y-0.5">
                <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                  Plantillas de WhatsApp
                </h4>
                <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                  Edita los mensajes que se pre-cargan al abrir WhatsApp. Se guardan únicamente en este navegador (<span className="font-mono">localStorage</span>). Si dejas una plantilla vacía, se usa el texto por defecto.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRestaurarPlantillasWa}
                className="self-start sm:self-auto px-2.5 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-papel)] text-[var(--color-texto-oscuro)] text-[11px] font-medium rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                Restaurar por defecto
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {DEFINICION_PLANTILLAS_WHATSAPP.map((def) => {
                const variables = [
                  ...VARIABLES_PLANTILLA_WHATSAPP,
                  ...(def.variablesExtra ?? []),
                ];
                return (
                  <div
                    key={def.clave}
                    className="p-3.5 rounded-[4px] bg-white/85 border border-[var(--color-texto-oscuro)]/15 space-y-2.5"
                  >
                    <div className="space-y-0.5">
                      <label
                        htmlFor={`tpl-wa-${def.clave}`}
                        className="block text-xs font-semibold text-[var(--color-texto-oscuro)]"
                      >
                        {def.titulo}
                      </label>
                      <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                        {def.descripcion}
                      </p>
                    </div>
                    <textarea
                      id={`tpl-wa-${def.clave}`}
                      rows={3}
                      maxLength={1200}
                      value={plantillasWa[def.clave]}
                      onChange={(e) =>
                        handleCambiarPlantillaWa(def.clave, e.target.value)
                      }
                      className="dinky-input-paper w-full px-3 py-2 text-xs leading-relaxed"
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)] mr-1">
                        Variables:
                      </span>
                      {variables.map((v) => (
                        <button
                          key={`${def.clave}-${v.token}`}
                          type="button"
                          title={v.etiqueta}
                          onClick={() =>
                            handleInsertarVariableWa(def.clave, v.token)
                          }
                          className="px-2 py-0.5 rounded-[4px] border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] text-[11px] font-mono text-[var(--color-texto-oscuro)] transition-colors"
                        >
                          {v.token}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {mensajePlantillasWa && (
              <div
                role="status"
                className="p-3 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] text-xs text-[var(--color-exito)] flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{mensajePlantillasWa}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                Variables disponibles: <span className="font-mono">[Nombre]</span>, <span className="font-mono">[Fecha]</span>, <span className="font-mono">[Hora]</span>, <span className="font-mono">[Zona]</span>, <span className="font-mono">[Tatuador]</span>, <span className="font-mono">[Estudio]</span>, <span className="font-mono">[Codigo_cita]</span> y <span className="font-mono">[Enlace_mi_cita]</span>.
              </p>
              <DinkyMotionButton
                type="submit"
                className="px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                Guardar plantillas
              </DinkyMotionButton>
            </div>
          </form>

          <div
            role="note"
            className="p-3.5 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] text-xs text-[var(--color-advertencia)] flex items-start gap-2.5"
          >
            <AlertTriangle
              className="w-4 h-4 text-[var(--color-advertencia-media)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              Wprex es una extensión de Chrome que permite enviar mensajes de WhatsApp desde el navegador. No es una API oficial, pero funciona para uso interno.
            </p>
          </div>
        </article>
      </section>
    </div>
  );
};
