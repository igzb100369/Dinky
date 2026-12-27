import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  ExternalLink,
  HardDriveDownload,
  HelpCircle,
  LogOut,
  Menu,
  MessageSquare,
  MoreHorizontal,
  Package,
  Plug,
  Repeat,
  Store,
  UserCog,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { AgendaView } from './components/AgendaView';
import { ArtistasView } from './components/ArtistasView';
import { AuthGate, resolverPerfilPanel } from './components/AuthGate';
import {
  BackupView,
  debeMostrarAvisoBackupSemanal,
  silenciarAvisoBackupUnaSemana,
} from './components/BackupView';
import { BuscadorGlobalPanel } from './components/BuscadorGlobalPanel';
import { CedulaAutorCard } from './components/CedulaAutorCard';
import { ClientesRecurrentesView } from './components/ClientesRecurrentesView';
import { ClientesView } from './components/ClientesView';
import { ConsultasServiciosPanelView } from './components/ConsultasServiciosPanelView';
import { DetalleSesionView } from './components/DetalleSesionView';
import { BRAND_CONFIG } from './config/marca';
import { DinkyFooter } from './components/DinkyFooter';
import { DinkyLogo } from './components/DinkyLogo';
import { BinderClip, DinkyMotionButton } from './components/DinkyMotifs';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LegalPagesView } from './components/LegalPagesView';
import { ErroresView } from './components/ErroresView';
import { EstadisticasView } from './components/EstadisticasView';
import { FinanzasView } from './components/FinanzasView';
import { FormularioPublicoView } from './components/FormularioPublicoView';
import {
  formatearResumenHorarioSesion,
  GoogleCalendarConfirmModal,
  type OperacionPendienteGoogleCalendar,
  type ResultadoSyncGoogleCalendar,
  type SolicitudSyncGoogleCalendar,
} from './components/GoogleCalendarConfirmModal';
import { HoyView } from './components/HoyView';
import { IntegracionesView } from './components/IntegracionesView';
import {
  debeMostrarIntroPrimeraVez,
  IntroPrimeraVezOverlay,
} from './components/IntroPrimeraVezOverlay';
import { InventarioView } from './components/InventarioView';
import { ManualProcedimientoView } from './components/ManualProcedimientoView';
import {
  ControlSonidoEstudio,
  type NotificacionPortalItem,
  NotificacionesPortalStack,
} from './components/NotificacionesPortal';
import { OnboardingWizardModal } from './components/OnboardingWizardModal';
import { PerfilEstudioView } from './components/PerfilEstudioView';
import {
  desbloquearAudioInteraccion,
  reproducirNotificacionSonora,
  type TipoNotificacionSonora,
} from './utils/audioRitual';
import {
  esUrlEnModoInvitado,
  leerCodigoInvitacionUrl,
} from './utils/invitacionUrl';
import { obtenerMensajeCargaAleatorio } from './utils/personalidadDinky';
import {
  MENSAJE_SENDGRID_NO_CONFIGURADO,
  RecordatoriosView,
} from './components/RecordatoriosView';
import { SeguimientoView } from './components/SeguimientoView';
import { SesionesView } from './components/SesionesView';
import { TutorialPanelModal } from './components/TutorialesModals';
import { auth } from './firebase';
import {
  actualizarGoogleCalendarEventIdSesion,
  asegurarCodigosCitasFaltantes,
  asegurarProyeccionesRecurrentesPublicas,
  type EstadoNotificacionesServidor,
  migrarCamposLimpiosSesionesFaltantes,
  obtenerEstadoNotificaciones,
  obtenerParametrosEstudio,
  obtenerPerfilEstudio,
  setContextoDuenoPanel,
  sincronizarVecesRitualClientes,
  subscribeArtistas,
  subscribeBloqueos,
  subscribeClientes,
  subscribeSesionCodigos,
  subscribeSesiones,
} from './services/dinkyDb';
import {
  actualizarEventoGoogleCalendar,
  construirPayloadEventoGoogleCalendar,
  construirTituloEventoGoogleCalendar,
  crearEventoGoogleCalendar,
  eliminarEventoGoogleCalendar,
  eliminarSnapshotSyncGoogleCalendar,
  estaGoogleCalendarConectado,
  type EstadoGoogleCalendar,
  extraerNotasGeneralesDesdeDescripcionPayload,
  GoogleCalendarError,
  guardarSnapshotSyncGoogleCalendar,
  limpiarTokenGoogleCalendar,
  MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO,
  obtenerEstadoGoogleCalendar,
  suscribirEstadoGoogleCalendar,
} from './services/googleCalendar';
import {
  type Artista,
  type ArtistaSesionActual,
  type BloqueoAgenda,
  Cliente,
  type ParametrosEstudio,
  PERFIL_ESTUDIO_INICIAL,
  PerfilEstudio,
  Sesion,
} from './types/dinky';
import {
  type DestinoRecordatorio,
  esMismaFechaHoy,
  fechaLocalHoyYYYYMMDD,
  type FiltroEspecialSesion,
} from './utils/panelOperativo';

type NivelApp = 'publico' | 'tatuador' | 'privacidad' | 'terminos';
type VistaTatuador =
  | 'hoy'
  | 'agenda'
  | 'recordatorios'
  | 'clientes'
  | 'recurrentes'
  | 'sesiones'
  | 'seguimiento'
  | 'finanzas'
  | 'inventario'
  | 'diagnostico'
  | 'integraciones'
  | 'estadisticas'
  | 'consultas'
  | 'perfil'
  | 'artistas'
  | 'manual'
  | 'backup'
  | 'errores';

const VISTAS_SOLO_DUENO = new Set<VistaTatuador>([
  'perfil',
  'estadisticas',
  'consultas',
  'artistas',
  'backup',
  'errores',
]);

const MODO_SIMPLIFICADO_STORAGE_KEY = 'dinky_modo_simplificado_v1';

const ORDEN_MODO_SIMPLIFICADO: VistaTatuador[] = [
  'hoy',
  'clientes',
  'sesiones',
  'inventario',
  'finanzas',
  'perfil',
];

const IDS_MODO_SIMPLIFICADO = new Set<VistaTatuador>(ORDEN_MODO_SIMPLIFICADO);

const TITULOS_VISTA: Record<VistaTatuador, string> = {
  hoy: 'Hoy · Dashboard del día',
  agenda: 'Agenda',
  recordatorios: 'Recordatorios',
  clientes: 'Clientes',
  recurrentes: 'Clientes recurrentes',
  sesiones: 'Sesiones',
  seguimiento: 'Seguimiento',
  finanzas: 'Finanzas',
  inventario: 'Inventario',
  diagnostico: 'Diagnóstico · Cédula de Autor',
  integraciones: 'Integraciones',
  estadisticas: 'Estadísticas',
  consultas: 'Servicios y consultas',
  perfil: 'Perfil del estudio',
  artistas: 'Artistas y roles',
  manual: 'Manual de procedimiento',
  backup: 'Backup de datos',
  errores: 'Registro de errores',
};

function DiagnosticoView({
  sesiones,
  clientes,
  perfilEstudio,
  sesionSeleccionadaId,
  onSeleccionarSesion,
  onIrASesiones,
}: {
  sesiones: Sesion[];
  clientes: Cliente[];
  perfilEstudio: PerfilEstudio;
  sesionSeleccionadaId: string | null;
  onSeleccionarSesion: (id: string) => void;
  onIrASesiones: () => void;
}) {
  const sesionActiva = useMemo(() => {
    if (sesionSeleccionadaId) {
      const found = sesiones.find((s) => s.ID_sesion === sesionSeleccionadaId);
      if (found) return found;
    }
    return sesiones[0] ?? null;
  }, [sesiones, sesionSeleccionadaId]);

  const clienteActiva = useMemo(() => {
    if (!sesionActiva) return null;
    return (
      clientes.find(
        (c) =>
          c.ID_cliente === sesionActiva.Cliente_ID ||
          c.Correo.toLowerCase() === sesionActiva.Correo_cliente.toLowerCase(),
      ) ?? null
    );
  }, [sesionActiva, clientes]);

  if (sesiones.length === 0) {
    return (
      <div className="dinky-paper-sheet p-10 text-center">
        <BinderClip />
        <p className="text-sm text-[#55534D]">
          Aún no hay sesiones registradas para generar una Cédula de Autor.
        </p>
        <DinkyMotionButton
          type="button"
          onClick={onIrASesiones}
          className="mt-4 px-4 py-2 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] whitespace-nowrap"
        >
          Ir a Sesiones
        </DinkyMotionButton>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="no-print dinky-paper-sheet p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <BinderClip />
        <div className="text-xs font-medium text-[#55534D]">
          Selecciona la sesión para visualizar su Cédula de Autor
        </div>
        <select
          value={sesionActiva?.ID_sesion ?? ''}
          onChange={(e) => onSeleccionarSesion(e.target.value)}
          aria-label="Seleccionar sesión para Cédula de Autor"
          className="dinky-input-paper px-3 py-2 text-sm"
        >
          {sesiones.map((s) => {
            const cli = clientes.find((c) => c.ID_cliente === s.Cliente_ID);
            return (
              <option key={s.ID_sesion} value={s.ID_sesion}>
                {s.ID_sesion} — {cli?.Nombre ?? s.Correo_cliente} ({s.Arquetipo || 'No definido'})
              </option>
            );
          })}
        </select>
      </div>

      {sesionActiva && (
        <CedulaAutorCard
          sesion={sesionActiva}
          cliente={clienteActiva}
          perfilEstudio={perfilEstudio}
        />
      )}
    </div>
  );
}

function PanelTatuador({
  userEmail,
  artistaInicial,
  onLogout,
  onVerFormularioPublico,
  onPerfilActualizado,
}: {
  userEmail: string;
  artistaInicial: ArtistaSesionActual;
  onLogout: () => Promise<void>;
  onVerFormularioPublico: () => void;
  onPerfilActualizado?: (perfil: PerfilEstudio) => void;
}) {
  const [vista, setVista] = useState<VistaTatuador>('hoy');
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);
  const [modoSimplificado, setModoSimplificado] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(MODO_SIMPLIFICADO_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [menuMasAbierto, setMenuMasAbierto] = useState(false);
  const [perfilActual, setPerfilActual] =
    useState<ArtistaSesionActual>(artistaInicial);

  const toggleModoSimplificado = useCallback(() => {
    setModoSimplificado((prev) => {
      const siguiente = !prev;
      try {
        window.localStorage.setItem(
          MODO_SIMPLIFICADO_STORAGE_KEY,
          String(siguiente),
        );
      } catch {
        // Ignorar si el almacenamiento local no está disponible
      }
      if (!siguiente) {
        setMenuMasAbierto(false);
      }
      return siguiente;
    });
  }, []);

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [sesiones, setSesiones] = useState<Sesion[]>([]);
  const [bloqueos, setBloqueos] = useState<BloqueoAgenda[]>([]);
  const [artistas, setArtistas] = useState<Artista[]>([]);
  const [sesionCodigos, setSesionCodigos] = useState<Record<string, string>>({});
  const [codigosCargados, setCodigosCargados] = useState(false);
  const [cargandoClientes, setCargandoClientes] = useState(true);
  const [cargandoSesiones, setCargandoSesiones] = useState(true);
  const [cargandoBloqueos, setCargandoBloqueos] = useState(true);
  const [cargandoArtistas, setCargandoArtistas] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [estadoNotif, setEstadoNotif] =
    useState<EstadoNotificacionesServidor | null>(null);
  const [avisoSendgridDescartado, setAvisoSendgridDescartado] = useState(false);
  const [estadoCalendar, setEstadoCalendar] = useState<EstadoGoogleCalendar>(
    () => obtenerEstadoGoogleCalendar(),
  );
  const [avisoGcalDescartado, setAvisoGcalDescartado] = useState(false);
  const [operacionGcalPendiente, setOperacionGcalPendiente] =
    useState<OperacionPendienteGoogleCalendar | null>(null);
  const [ejecutandoGcal, setEjecutandoGcal] = useState(false);
  const [errorGcalModal, setErrorGcalModal] = useState<string | null>(null);
  const [reconectarGcalModal, setReconectarGcalModal] = useState(false);
  const [ultimoResultadoGcal, setUltimoResultadoGcal] =
    useState<ResultadoSyncGoogleCalendar | null>(null);
  const onResultadoGcalRef = useRef<
    ((res: ResultadoSyncGoogleCalendar) => void) | null
  >(null);
  const ejecutandoGcalRef = useRef(false);
  const [mostrarAvisoBackup, setMostrarAvisoBackup] = useState(() =>
    debeMostrarAvisoBackupSemanal(),
  );
  const [autoExportarBackup, setAutoExportarBackup] = useState(false);

  const [sesionDetalleId, setSesionDetalleId] = useState<string | null>(null);
  const [enfocarRecomendacionesSesion, setEnfocarRecomendacionesSesion] =
    useState(false);
  const [clientePreseleccionadoId, setClientePreseleccionadoId] = useState<
    string | null
  >(null);
  const [clienteAbrirId, setClienteAbrirId] = useState<string | null>(null);
  const [filtroSesionEstadoInicial, setFiltroSesionEstadoInicial] = useState<
    string | null
  >(null);
  const [filtroSesionEspecialInicial, setFiltroSesionEspecialInicial] =
    useState<FiltroEspecialSesion | null>(null);
  const [filtroClienteRitualInicial, setFiltroClienteRitualInicial] =
    useState(false);
  const [mensajeSesion, setMensajeSesion] = useState<string | null>(null);
  const [perfilEstudio, setPerfilEstudio] = useState<PerfilEstudio>(
    PERFIL_ESTUDIO_INICIAL,
  );
  const [cargandoPerfil, setCargandoPerfil] = useState(true);
  const [parametrosEstudio, setParametrosEstudio] =
    useState<ParametrosEstudio | null>(null);
  const [cargandoParametros, setCargandoParametros] = useState(true);
  const [tutorialPanelAbierto, setTutorialPanelAbierto] = useState(false);
  const [manualSesionId, setManualSesionId] = useState<string | null>(null);
  const [seccionEnfoqueSesion, setSeccionEnfoqueSesion] = useState<
    'ritual' | 'verbalizacion' | 'bloques-v' | 'presupuesto' | 'estado' | null
  >(null);

  const [identidadVerificada, setIdentidadVerificada] = useState<
    'verificando' | 'autorizado' | 'denegado'
  >('verificando');
  const [notificaciones, setNotificaciones] = useState<NotificacionPortalItem[]>([]);
  const sesionesVistasRef = useRef<Set<string> | null>(null);
  const recordatorioSesionHechoRef = useRef(false);

  const descartarNotificacion = useCallback((id: string) => {
    setNotificaciones((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const agregarNotificacion = useCallback(
    (
      item: Omit<NotificacionPortalItem, 'id' | 'creadaEn'>,
      opts?: { silenciarSonido?: boolean; forzarSonido?: boolean },
    ) => {
      const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const nueva: NotificacionPortalItem = {
        ...item,
        id,
        creadaEn: Date.now(),
      };
      setNotificaciones((prev) => [nueva, ...prev].slice(0, 4));
      if (!opts?.silenciarSonido) {
        reproducirNotificacionSonora(item.tipo, { forzar: opts?.forzarSonido });
      }
      window.setTimeout(() => {
        setNotificaciones((prev) => prev.filter((n) => n.id !== id));
      }, 8500);
    },
    [],
  );

  const handleTestNotificacion = useCallback(
    (tipo: TipoNotificacionSonora) => {
      if (tipo === 'arquetipo_agenda' || tipo === 'arquetipo_listo') {
        agregarNotificacion(
          {
            tipo,
            titulo: 'Ejemplo: Arquetipo completado y cita solicitada',
            detalle: 'Sonido de escritura en papiro y sello de lacre.',
          },
          { silenciarSonido: true },
        );
      } else {
        agregarNotificacion(
          {
            tipo,
            titulo: 'Ejemplo: Nueva cita o recordatorio',
            detalle: 'Sonido corto de máquina de bobina de tatuar.',
          },
          { silenciarSonido: true },
        );
      }
    },
    [agregarNotificacion],
  );

  useEffect(() => {
    const activarAudio = () => desbloquearAudioInteraccion();
    window.addEventListener('pointerdown', activarAudio, { once: true });
    window.addEventListener('keydown', activarAudio, { once: true });
    return () => {
      window.removeEventListener('pointerdown', activarAudio);
      window.removeEventListener('keydown', activarAudio);
    };
  }, []);

  useEffect(() => {
    setPerfilActual(artistaInicial);
  }, [artistaInicial]);

  useEffect(() => {
    return suscribirEstadoGoogleCalendar((est) => {
      setEstadoCalendar(est);
      if (est.conectado) {
        setUltimoResultadoGcal((prev) =>
          prev?.requiereReconectar ? null : prev,
        );
      }
    });
  }, []);

  useEffect(() => {
    let cancelado = false;
    setIdentidadVerificada('verificando');
    setAvisoGcalDescartado(false);
    setOperacionGcalPendiente(null);
    setErrorGcalModal(null);
    setReconectarGcalModal(false);
    setUltimoResultadoGcal(null);
    onResultadoGcalRef.current = null;

    void (async () => {
      const perfil = await resolverPerfilPanel(auth.currentUser);
      if (cancelado) return;
      if (!perfil) {
        setContextoDuenoPanel(null, false);
        setIdentidadVerificada('denegado');
        await onLogout();
        return;
      }
      setContextoDuenoPanel(perfil.uid, perfil.esDueno);
      setPerfilActual(perfil);
      setIdentidadVerificada('autorizado');
    })();

    return () => {
      cancelado = true;
      setContextoDuenoPanel(null, false);
    };
  }, [userEmail, artistaInicial.uid, onLogout]);

  const esDueno = perfilActual.esDueno;
  const artistaUidFiltro = esDueno ? null : perfilActual.uid;

  useEffect(() => {
    if (!esDueno && VISTAS_SOLO_DUENO.has(vista)) {
      setVista('hoy');
    }
  }, [esDueno, vista]);

  useEffect(() => {
    if (identidadVerificada !== 'autorizado') return;

    setDbError(null);
    setCargandoClientes(true);
    setCargandoSesiones(true);
    setCargandoBloqueos(true);
    setMostrarAvisoBackup(esDueno ? debeMostrarAvisoBackupSemanal() : false);

    const unsubClientes = subscribeClientes(
      (data) => {
        setClientes(data);
        setCargandoClientes(false);
      },
      (err) => {
        setDbError(err.message);
        setCargandoClientes(false);
      },
      artistaUidFiltro,
    );

    const unsubSesiones = subscribeSesiones(
      (data) => {
        setSesiones(data);
        setCargandoSesiones(false);
      },
      (err) => {
        setDbError(err.message);
        setCargandoSesiones(false);
      },
      artistaUidFiltro,
    );

    const unsubBloqueos = subscribeBloqueos(
      (data) => {
        setBloqueos(data);
        setCargandoBloqueos(false);
      },
      (err) => {
        setDbError(err.message);
        setCargandoBloqueos(false);
      },
      artistaUidFiltro,
    );

    let unsubCodigos = () => {};
    let unsubArtistas = () => {};

    if (esDueno) {
      setCodigosCargados(false);
      setCargandoArtistas(true);
      unsubCodigos = subscribeSesionCodigos(
        (mapa) => {
          setSesionCodigos(mapa);
          setCodigosCargados(true);
        },
        (err) => {
          setDbError(err.message);
          setCodigosCargados(true);
        },
      );

      unsubArtistas = subscribeArtistas(
        (data) => {
          setArtistas(data);
          setCargandoArtistas(false);
        },
        (err) => {
          setDbError(err.message);
          setCargandoArtistas(false);
        },
      );
    } else {
      setSesionCodigos({});
      setCodigosCargados(true);
      setArtistas([]);
      setCargandoArtistas(false);
    }

    let perfilCancelado = false;
    setCargandoPerfil(true);
    void obtenerPerfilEstudio()
      .then((perfil) => {
        if (!perfilCancelado) {
          setPerfilEstudio(perfil);
          onPerfilActualizado?.(perfil);
        }
      })
      .finally(() => {
        if (!perfilCancelado) setCargandoPerfil(false);
      });

    setCargandoParametros(true);
    void obtenerParametrosEstudio()
      .then(({ parametros, existeEnDb }) => {
        if (!perfilCancelado) {
          setParametrosEstudio(existeEnDb ? parametros : null);
        }
      })
      .catch(() => {
        if (!perfilCancelado) setParametrosEstudio(null);
      })
      .finally(() => {
        if (!perfilCancelado) setCargandoParametros(false);
      });

    void obtenerEstadoNotificaciones().then((est) => {
      if (!perfilCancelado) setEstadoNotif(est);
    });

    return () => {
      perfilCancelado = true;
      unsubClientes();
      unsubSesiones();
      unsubBloqueos();
      unsubCodigos();
      unsubArtistas();
    };
  }, [identidadVerificada, esDueno, artistaUidFiltro]);

  const proyeccionesSyncHechoRef = useRef(false);

  useEffect(() => {
    if (
      identidadVerificada !== 'autorizado' ||
      !esDueno ||
      cargandoClientes ||
      cargandoSesiones ||
      proyeccionesSyncHechoRef.current
    ) {
      return;
    }
    proyeccionesSyncHechoRef.current = true;
    void asegurarProyeccionesRecurrentesPublicas(clientes, sesiones).catch(
      () => {},
    );
  }, [
    identidadVerificada,
    esDueno,
    cargandoClientes,
    cargandoSesiones,
    clientes,
    sesiones,
  ]);

  const ultimoIntentoRitualRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    if (
      identidadVerificada !== 'autorizado' ||
      !esDueno ||
      cargandoClientes ||
      cargandoSesiones ||
      clientes.length === 0
    ) {
      return;
    }
    void sincronizarVecesRitualClientes(
      clientes,
      sesiones,
      ultimoIntentoRitualRef.current,
    ).catch(() => 0);
  }, [
    identidadVerificada,
    esDueno,
    cargandoClientes,
    cargandoSesiones,
    clientes,
    sesiones,
  ]);

  useEffect(() => {
    if (
      identidadVerificada !== 'autorizado' ||
      !esDueno ||
      cargandoSesiones ||
      !codigosCargados ||
      sesiones.length === 0
    ) {
      return;
    }
    let cancelado = false;
    void (async () => {
      await migrarCamposLimpiosSesionesFaltantes(sesiones).catch(() => 0);
      if (cancelado) return;
      const hayFaltantes = sesiones.some(
        (s) => s.ID_sesion && !sesionCodigos[s.ID_sesion],
      );
      if (hayFaltantes) {
        await asegurarCodigosCitasFaltantes(sesiones, sesionCodigos).catch(() => {});
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [
    identidadVerificada,
    esDueno,
    cargandoSesiones,
    codigosCargados,
    sesiones,
    sesionCodigos,
  ]);

  // Avisos en tiempo real: nueva cita (bobina / papiro si hizo arquetipo) y recordatorio del día
  useEffect(() => {
    if (identidadVerificada !== 'autorizado' || cargandoSesiones) return;

    if (sesionesVistasRef.current === null) {
      sesionesVistasRef.current = new Set(sesiones.map((s) => s.ID_sesion));
      if (!recordatorioSesionHechoRef.current) {
        recordatorioSesionHechoRef.current = true;
        try {
          const key = `dinky_rec_hoy_${fechaLocalHoyYYYYMMDD()}`;
          if (window.sessionStorage.getItem(key) !== 'true') {
            const hoyCount = sesiones.filter(
              (s) =>
                s.Estado !== 'Cancelada' &&
                s.Estado !== 'Finalizada' &&
                esMismaFechaHoy(s.Fecha_sesión),
            ).length;
            const pendCount = sesiones.filter((s) => s.Estado === 'Pendiente').length;
            if (hoyCount > 0 || pendCount > 0) {
              window.sessionStorage.setItem(key, 'true');
              const partes: string[] = [];
              if (hoyCount > 0) {
                partes.push(`${hoyCount} cita${hoyCount === 1 ? '' : 's'} para hoy`);
              }
              if (pendCount > 0) {
                partes.push(`${pendCount} pendiente${pendCount === 1 ? '' : 's'} por confirmar`);
              }
              agregarNotificacion({
                tipo: 'recordatorio',
                titulo: 'Recordatorio de agenda',
                detalle: partes.join(' · '),
                accionLabel: 'Ver agenda',
                onAccion: () => setVista('agenda'),
              });
            }
          }
        } catch {
          // Ignorar errores de sessionStorage
        }
      }
      return;
    }

    const prevSet = sesionesVistasRef.current;
    const nuevas = sesiones.filter((s) => s.ID_sesion && !prevSet.has(s.ID_sesion));
    if (nuevas.length === 0) return;
    for (const s of nuevas) {
      prevSet.add(s.ID_sesion);
    }
    const s = nuevas[0];
    const arq = (s.Arquetipo ?? '').trim();
    const hizoArquetipo = Boolean(arq && arq !== 'No definido');
    const clienteMatch = clientes.find(
      (c) =>
        c.ID_cliente === s.Cliente_ID ||
        c.Correo.toLowerCase() === (s.Correo_cliente ?? '').toLowerCase(),
    );
    const nombreCli = clienteMatch?.Nombre || s.Correo_cliente || 'Nuevo cliente';
    agregarNotificacion({
      tipo: hizoArquetipo ? 'arquetipo_agenda' : 'agendado',
      titulo: hizoArquetipo
        ? `${nombreCli} completó ${arq} y agendó`
        : `Nueva cita de ${nombreCli}`,
      detalle: [s.Zona, s.Estilo || s.Estilo_recomendado]
        .filter(Boolean)
        .join(' · ') || s.ID_sesion,
      accionLabel: 'Abrir sesión',
      onAccion: () => {
        setSesionDetalleId(s.ID_sesion);
        setVista('sesiones');
      },
    });
  }, [identidadVerificada, cargandoSesiones, sesiones, clientes, agregarNotificacion]);

  const handleLogoutConLimpieza = async () => {
    limpiarTokenGoogleCalendar();
    setOperacionGcalPendiente(null);
    setErrorGcalModal(null);
    setReconectarGcalModal(false);
    setUltimoResultadoGcal(null);
    onResultadoGcalRef.current = null;
    setContextoDuenoPanel(null, false);
    await onLogout();
  };

  const emitirResultadoGcal = useCallback(
    (res: ResultadoSyncGoogleCalendar) => {
      setOperacionGcalPendiente(null);
      setErrorGcalModal(null);
      setReconectarGcalModal(false);
      setUltimoResultadoGcal(res);
      const cb = onResultadoGcalRef.current;
      onResultadoGcalRef.current = null;
      cb?.(res);
    },
    [],
  );

  const solicitarSyncGoogleCalendar = useCallback(
    (req: SolicitudSyncGoogleCalendar): ResultadoSyncGoogleCalendar | null => {
      const eventId = (req.sesion.Google_calendar_event_id ?? '').trim();
      if ((req.tipo === 'actualizar' || req.tipo === 'eliminar') && !eventId) {
        return null;
      }

      if (!estaGoogleCalendarConectado()) {
        const res: ResultadoSyncGoogleCalendar = {
          tipo: 'aviso',
          texto: MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO,
          sesionId: req.sesion.ID_sesion,
          requiereReconectar: true,
        };
        setAvisoGcalDescartado(false);
        setUltimoResultadoGcal(res);
        return res;
      }

      const clienteResuelto =
        req.cliente ??
        clientes.find(
          (c) =>
            c.ID_cliente === req.sesion.Cliente_ID ||
            c.Correo.toLowerCase() ===
              (req.sesion.Correo_cliente ?? '').toLowerCase(),
        ) ??
        null;

      if (req.tipo === 'eliminar') {
        onResultadoGcalRef.current = req.onResultado ?? null;
        setErrorGcalModal(null);
        setReconectarGcalModal(false);
        setOperacionGcalPendiente({
          tipo: 'eliminar',
          sesionId: req.sesion.ID_sesion,
          eventId,
          titulo: construirTituloEventoGoogleCalendar(
            req.sesion,
            clienteResuelto,
          ),
          fechaActualTexto: formatearResumenHorarioSesion(req.sesion),
          omitirActualizacionFirestore: req.omitirActualizacionFirestore,
        });
        return null;
      }

      const built = construirPayloadEventoGoogleCalendar({
        sesion: req.sesion,
        cliente: clienteResuelto,
        perfilEstudio,
        horasEstandar: req.horasEstandar,
        incluirRecordatorios: req.tipo === 'crear',
      });

      if (!built.ok) {
        const res: ResultadoSyncGoogleCalendar = {
          tipo: 'aviso',
          texto: built.motivo,
          sesionId: req.sesion.ID_sesion,
        };
        setUltimoResultadoGcal(res);
        return res;
      }

      onResultadoGcalRef.current = req.onResultado ?? null;
      setErrorGcalModal(null);
      setReconectarGcalModal(false);
      setOperacionGcalPendiente({
        tipo: req.tipo,
        sesionId: req.sesion.ID_sesion,
        eventId: req.tipo === 'actualizar' ? eventId : undefined,
        titulo: built.resumenLegible.titulo,
        fechaActualTexto: `${built.resumenLegible.fechaYmd} · ${built.resumenLegible.horaInicio} – ${built.resumenLegible.horaFin}`,
        fechaAnteriorTexto: req.fechaAnteriorTexto,
        payload: built.payload,
        resumenLegible: built.resumenLegible,
        omitirActualizacionFirestore: req.omitirActualizacionFirestore,
      });
      return null;
    },
    [clientes, perfilEstudio],
  );

  const handleCancelarOperacionGcal = useCallback(() => {
    if (ejecutandoGcalRef.current) return;
    setOperacionGcalPendiente(null);
    setErrorGcalModal(null);
    setReconectarGcalModal(false);
    onResultadoGcalRef.current = null;
  }, []);

  const handleConfirmarOperacionGcal = useCallback(async () => {
    if (!operacionGcalPendiente || ejecutandoGcalRef.current) return;
    const op = operacionGcalPendiente;
    ejecutandoGcalRef.current = true;
    setEjecutandoGcal(true);
    setErrorGcalModal(null);
    setReconectarGcalModal(false);

    try {
      if (op.tipo === 'crear') {
        if (!op.payload) return;
        const { eventId } = await crearEventoGoogleCalendar(op.payload);
        if (op.resumenLegible) {
          guardarSnapshotSyncGoogleCalendar({
            eventId,
            sesionId: op.sesionId,
            fechaYmd: op.resumenLegible.fechaYmd,
            horaInicio: op.resumenLegible.horaInicio,
            duracionMinutos: op.resumenLegible.duracionMinutos,
            titulo: op.resumenLegible.titulo,
            notasGenerales: extraerNotasGeneralesDesdeDescripcionPayload(
              op.payload.description,
            ),
            sincronizadoEn: new Date().toISOString(),
          });
        }
        if (!op.omitirActualizacionFirestore) {
          try {
            await actualizarGoogleCalendarEventIdSesion(op.sesionId, eventId);
          } catch {
            emitirResultadoGcal({
              tipo: 'aviso',
              texto:
                'El evento se creó en Google Calendar, pero no pudimos guardar el vínculo en la sesión. Revisa tu conexión antes de volver a sincronizar.',
              sesionId: op.sesionId,
            });
            return;
          }
        }
        emitirResultadoGcal({
          tipo: 'ok',
          texto: 'Evento creado en Google Calendar.',
          sesionId: op.sesionId,
        });
        return;
      }

      if (op.tipo === 'actualizar') {
        if (!op.eventId || !op.payload) return;
        const { eventId } = await actualizarEventoGoogleCalendar(
          op.eventId,
          op.payload,
        );
        if (op.resumenLegible) {
          guardarSnapshotSyncGoogleCalendar({
            eventId,
            sesionId: op.sesionId,
            fechaYmd: op.resumenLegible.fechaYmd,
            horaInicio: op.resumenLegible.horaInicio,
            duracionMinutos: op.resumenLegible.duracionMinutos,
            titulo: op.resumenLegible.titulo,
            notasGenerales: extraerNotasGeneralesDesdeDescripcionPayload(
              op.payload.description,
            ),
            sincronizadoEn: new Date().toISOString(),
          });
        }
        emitirResultadoGcal({
          tipo: 'ok',
          texto: 'Evento actualizado en Google Calendar.',
          sesionId: op.sesionId,
        });
        return;
      }

      if (op.tipo === 'eliminar') {
        if (!op.eventId) return;
        const { yaNoExistia } = await eliminarEventoGoogleCalendar(op.eventId);
        eliminarSnapshotSyncGoogleCalendar(op.eventId);
        if (!op.omitirActualizacionFirestore) {
          await actualizarGoogleCalendarEventIdSesion(op.sesionId, '').catch(
            () => {},
          );
        }
        emitirResultadoGcal({
          tipo: 'ok',
          texto: yaNoExistia
            ? 'El evento ya no existía en Google Calendar; se desvinculó de la sesión.'
            : 'Evento eliminado de Google Calendar.',
          sesionId: op.sesionId,
        });
      }
    } catch (err) {
      if (err instanceof GoogleCalendarError) {
        if (op.tipo === 'actualizar' && err.codigo === 'NO_ENCONTRADO') {
          if (op.eventId) {
            eliminarSnapshotSyncGoogleCalendar(op.eventId);
          }
          if (!op.omitirActualizacionFirestore) {
            await actualizarGoogleCalendarEventIdSesion(op.sesionId, '').catch(
              () => {},
            );
          }
          emitirResultadoGcal({
            tipo: 'aviso',
            texto:
              'El evento anterior ya no existe en Google Calendar; se desvinculó de la sesión. Puedes volver a crearlo desde el detalle de la sesión.',
            sesionId: op.sesionId,
          });
          return;
        }
        setErrorGcalModal(err.message);
        setReconectarGcalModal(
          err.codigo === 'NO_CONECTADO' ||
            err.codigo === 'SESION_EXPIRADA' ||
            err.codigo === 'SIN_PERMISOS',
        );
      } else {
        setErrorGcalModal(
          'No pudimos completar la operación con Google Calendar. Inténtalo de nuevo.',
        );
        setReconectarGcalModal(false);
      }
    } finally {
      ejecutandoGcalRef.current = false;
      setEjecutandoGcal(false);
    }
  }, [operacionGcalPendiente, emitirResultadoGcal]);

  const sesionDetalle = useMemo(
    () => sesiones.find((s) => s.ID_sesion === sesionDetalleId) ?? null,
    [sesiones, sesionDetalleId],
  );

  const abrirDetalleSesion = (
    sesionId: string,
    opciones?: {
      abrirRecomendaciones?: boolean;
      seccion?: 'ritual' | 'verbalizacion' | 'bloques-v' | 'presupuesto' | 'estado';
    },
  ) => {
    setMensajeSesion(null);
    setEnfocarRecomendacionesSesion(Boolean(opciones?.abrirRecomendaciones));
    setSeccionEnfoqueSesion(opciones?.seccion ?? null);
    setSesionDetalleId(sesionId);
    setVista('sesiones');
  };

  const abrirFichaCliente = (clienteId: string) => {
    setMensajeSesion(null);
    setEnfocarRecomendacionesSesion(false);
    setSesionDetalleId(null);
    setFiltroClienteRitualInicial(false);
    setClienteAbrirId(clienteId);
    setVista('clientes');
  };

  const abrirNuevaSesionParaCliente = (clienteId: string) => {
    setMensajeSesion(null);
    setClientePreseleccionadoId(clienteId);
    setEnfocarRecomendacionesSesion(false);
    setSesionDetalleId(null);
    setVista('sesiones');
  };

  const navegar = (destino: VistaTatuador) => {
    if (!esDueno && VISTAS_SOLO_DUENO.has(destino)) {
      return;
    }
    setMensajeSesion(null);
    setManualSesionId(null);
    setVista(destino);
    if (destino !== 'clientes') {
      setClienteAbrirId(null);
    }
    if (destino !== 'sesiones' || vista === 'sesiones') {
      setEnfocarRecomendacionesSesion(false);
      setSesionDetalleId(null);
    }
  };

  const irADashboard = () => {
    setMensajeSesion(null);
    setEnfocarRecomendacionesSesion(false);
    setSesionDetalleId(null);
    setVista('hoy');
  };

  const navegarDesdeRecordatorio = (destino: DestinoRecordatorio) => {
    setMensajeSesion(null);
    setEnfocarRecomendacionesSesion(false);
    setSesionDetalleId(null);
    if (destino.vista === 'sesiones') {
      setFiltroSesionEstadoInicial(destino.filtroEstado ?? null);
      setFiltroSesionEspecialInicial(destino.filtroEspecial ?? null);
      setVista('sesiones');
      return;
    }
    if (destino.vista === 'clientes') {
      setFiltroClienteRitualInicial(Boolean(destino.filtroRitualRecurrente));
      setVista('clientes');
      return;
    }
    if (!esDueno && VISTAS_SOLO_DUENO.has(destino.vista)) {
      return;
    }
    setVista(destino.vista);
  };

  type NavItemDef = {
    id: VistaTatuador;
    label: string;
    icon: React.ReactNode;
    soloDueno?: boolean;
  };
  type NavGroupDef = {
    id: string;
    titulo: string;
    items: NavItemDef[];
  };

  const allNavGroups: NavGroupDef[] = [
    {
      id: 'dia-a-dia',
      titulo: 'Día a día',
      items: [
        {
          id: 'hoy',
          label: 'Hoy',
          icon: <CalendarCheck className="w-4 h-4 shrink-0" aria-hidden="true" />,
        },
        {
          id: 'agenda',
          label: 'Agenda',
          icon: <CalendarDays className="w-4 h-4 shrink-0" aria-hidden="true" />,
        },
        {
          id: 'recordatorios',
          label: 'Recordatorios',
          icon: <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />,
        },
      ],
    },
    {
      id: 'clientes-y-sesiones',
      titulo: 'Clientes y sesiones',
      items: [
        {
          id: 'clientes',
          label: 'Clientes',
          icon: <Users className="w-4 h-4 shrink-0" aria-hidden="true" />,
        },
        {
          id: 'sesiones',
          label: 'Sesiones',
          icon: <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />,
        },
        {
          id: 'recurrentes',
          label: 'Clientes recurrentes',
          icon: <Repeat className="w-4 h-4 shrink-0" aria-hidden="true" />,
        },
        {
          id: 'seguimiento',
          label: 'Seguimiento',
          icon: <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />,
        },
        {
          id: 'diagnostico',
          label: 'Cédula de Autor',
          icon: <Award className="w-4 h-4 shrink-0" aria-hidden="true" />,
        },
      ],
    },
    {
      id: 'dinero-y-operacion',
      titulo: 'Dinero y operación',
      items: [
        {
          id: 'finanzas',
          label: 'Finanzas',
          icon: <Wallet className="w-4 h-4 shrink-0" aria-hidden="true" />,
        },
        {
          id: 'inventario',
          label: 'Inventario',
          icon: <Package className="w-4 h-4 shrink-0" aria-hidden="true" />,
        },
        {
          id: 'estadisticas',
          label: 'Estadísticas',
          icon: <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />,
          soloDueno: true,
        },
        {
          id: 'artistas',
          label: 'Artistas',
          icon: <UserCog className="w-4 h-4 shrink-0" aria-hidden="true" />,
          soloDueno: true,
        },
        {
          id: 'integraciones',
          label: 'Integraciones',
          icon: <Plug className="w-4 h-4 shrink-0" aria-hidden="true" />,
        },
        {
          id: 'consultas',
          label: 'Servicios y consultas',
          icon: <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />,
          soloDueno: true,
        },
      ],
    },
    {
      id: 'sistema',
      titulo: 'Sistema',
      items: [
        {
          id: 'perfil',
          label: 'Perfil del estudio',
          icon: <Store className="w-4 h-4 shrink-0" aria-hidden="true" />,
          soloDueno: true,
        },
        {
          id: 'errores',
          label: 'Errores',
          icon: <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />,
          soloDueno: true,
        },
        {
          id: 'manual',
          label: 'Manual',
          icon: <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />,
        },
        {
          id: 'backup',
          label: 'Backup',
          icon: <HardDriveDownload className="w-4 h-4 shrink-0" aria-hidden="true" />,
          soloDueno: true,
        },
      ],
    },
  ];

  const esModoIndependiente =
    parametrosEstudio?.Modo_sistema === 'independiente';
  const mostrarArtistas = esDueno && !esModoIndependiente;

  const navGroups = allNavGroups
    .map((grupo) => ({
      ...grupo,
      items: grupo.items.filter((item) => {
        if (item.id === 'artistas' && esModoIndependiente) return false;
        return !item.soloDueno || esDueno;
      }),
    }))
    .filter((grupo) => grupo.items.length > 0);

  const itemsAutorizados = navGroups.flatMap((g) => g.items);
  const itemsModoSimplificado = ORDEN_MODO_SIMPLIFICADO.map((id) =>
    itemsAutorizados.find((item) => item.id === id),
  ).filter((item): item is NavItemDef => Boolean(item));
  const itemsMenuMas = itemsAutorizados.filter(
    (item) => !IDS_MODO_SIMPLIFICADO.has(item.id),
  );
  const vistaActivaEnMas = itemsMenuMas.some((item) => item.id === vista);

  const mostrarOnboardingInicial = Boolean(
    identidadVerificada === 'autorizado' &&
      esDueno &&
      !cargandoParametros &&
      !cargandoPerfil &&
      !parametrosEstudio?.Modo_sistema,
  );

  const grupoActivoMovil = modoSimplificado
    ? vistaActivaEnMas
      ? 'Más'
      : 'Esencial'
    : navGroups.find((g) => g.items.some((i) => i.id === vista))?.titulo ?? '';

  if (identidadVerificada !== 'autorizado') {
    return (
      <div className="min-h-screen dinky-bg-slate flex items-center justify-center p-6">
        <div className="text-sm text-[#B8BCC2]">
          {obtenerMensajeCargaAleatorio()}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip dinky-bg-slate flex flex-col md:flex-row">
      {/* Sidebar fija en escritorio */}
      <aside className="no-print hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-[#232629] border-r border-[#6E7378]/40">
        <div className="px-6 py-5 border-b border-[#6E7378]/35">
          <button
            type="button"
            onClick={irADashboard}
            title="Ir al dashboard principal"
            className="text-left group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A373] rounded flex items-center gap-3"
          >
            <DinkyLogo className="h-9 w-9 object-contain rounded-[3px] shrink-0" />
            <div className="min-w-0">
              <div className="font-display text-2xl font-bold uppercase tracking-[0.16em] text-[#F5F5F3] group-hover:opacity-80 transition-opacity leading-none">
                {BRAND_CONFIG.nombreCorto}
              </div>
              <div className="font-script text-lg text-[#D4A373] leading-none mt-1">
                {BRAND_CONFIG.subtitulo}
              </div>
              <div className="text-[11px] font-heading uppercase tracking-wider text-[#B8BCC2] mt-1.5">
                Panel del Tatuador
              </div>
            </div>
          </button>
        </div>

        <nav
          aria-label="Navegación del panel"
          className="flex-1 px-3 py-4 space-y-4 overflow-y-auto"
        >
          {modoSimplificado ? (
            <div className="space-y-3">
              <div className="space-y-0.5">
                {itemsModoSimplificado.map((item) => {
                  const activo = vista === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (item.id === 'sesiones') setSesionDetalleId(null);
                        navegar(item.id);
                      }}
                      className={`w-full px-3.5 py-2 rounded-[4px] text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                        activo
                          ? 'bg-[#E6DEC8] text-[#181818] shadow-sm'
                          : 'text-[#B8BCC2] hover:text-[#F5F5F3] hover:bg-[#141517]/60'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {itemsMenuMas.length > 0 && (
                <div className="pt-3 border-t border-[#6E7378]/25">
                  <button
                    type="button"
                    aria-expanded={menuMasAbierto}
                    aria-controls="nav-desktop-mas"
                    onClick={() => setMenuMasAbierto((prev) => !prev)}
                    className={`w-full px-3.5 py-2 rounded-[4px] text-sm font-medium flex items-center justify-between gap-2 transition-colors whitespace-nowrap ${
                      vistaActivaEnMas && !menuMasAbierto
                        ? 'bg-[#E6DEC8]/15 text-[#D4A373] border border-[#D4A373]/35'
                        : 'text-[#B8BCC2] hover:text-[#F5F5F3] hover:bg-[#141517]/60'
                    }`}
                  >
                    <span className="inline-flex items-center gap-3">
                      <MoreHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Más</span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                        menuMasAbierto ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {menuMasAbierto && (
                    <div
                      id="nav-desktop-mas"
                      className="mt-1 pl-2 space-y-0.5"
                    >
                      {itemsMenuMas.map((item) => {
                        const activo = vista === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              if (item.id === 'sesiones') setSesionDetalleId(null);
                              navegar(item.id);
                            }}
                            className={`w-full px-3 py-1.5 rounded-[4px] text-xs font-medium flex items-center gap-2.5 transition-colors whitespace-nowrap ${
                              activo
                                ? 'bg-[#E6DEC8] text-[#181818] shadow-sm'
                                : 'text-[#B8BCC2] hover:text-[#F5F5F3] hover:bg-[#141517]/60'
                            }`}
                          >
                            {item.icon}
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            navGroups.map((grupo, idx) => (
              <div
                key={grupo.id}
                role="group"
                aria-labelledby={`nav-group-${grupo.id}`}
                className={
                  idx > 0 ? 'pt-3.5 border-t border-[#6E7378]/25' : undefined
                }
              >
                <h2
                  id={`nav-group-${grupo.id}`}
                  className="px-3.5 mb-1.5 text-[10px] font-heading font-semibold uppercase tracking-[0.14em] text-[#9A9FA6]"
                >
                  {grupo.titulo}
                </h2>
                <div className="space-y-0.5">
                  {grupo.items.map((item) => {
                    const activo = vista === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (item.id === 'sesiones') setSesionDetalleId(null);
                          navegar(item.id);
                        }}
                        className={`relative w-full px-3.5 py-2 rounded-[4px] text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                          activo
                            ? 'text-[#181818]'
                            : 'text-[#B8BCC2] hover:text-[#F5F5F3] hover:bg-[#141517]/60'
                        }`}
                      >
                        {activo && (
                          <motion.span
                            layoutId="dinky-sidebar-active"
                            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-[4px] bg-[#E6DEC8] shadow-sm -z-0"
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-3">
                          {item.icon}
                          <span>{item.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </nav>

        <div className="p-4 border-t border-[#6E7378]/35 space-y-2.5">
          <button
            type="button"
            role="switch"
            aria-checked={modoSimplificado}
            onClick={toggleModoSimplificado}
            className="w-full px-3 py-2 rounded-[4px] bg-[#141517]/55 border border-[#6E7378]/30 hover:border-[#D4A373]/50 text-xs font-medium text-[#E6DEC8] flex items-center justify-between gap-2 transition-colors"
          >
            <span className="truncate">Modo simplificado</span>
            <span
              aria-hidden="true"
              className={`relative inline-flex h-4 w-8 shrink-0 items-center rounded-full transition-colors ${
                modoSimplificado ? 'bg-[#D4A373]' : 'bg-[#454A50]'
              }`}
            >
              <span
                className={`inline-block h-3 w-3 transform rounded-full bg-[#141517] transition-transform ${
                  modoSimplificado ? 'translate-x-4' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>
          <ControlSonidoEstudio
            variante="sidebar"
            onTestNotificacion={handleTestNotificacion}
          />
          <div className="space-y-0.5 min-w-0">
            <div className="text-xs font-medium text-[#F5F5F3] truncate">
              {perfilActual.nombre} · {perfilActual.rol}
            </div>
            <div className="text-[11px] text-[#B8BCC2] truncate" title={userEmail}>
              {userEmail}
            </div>
          </div>
          <DinkyMotionButton
            type="button"
            onClick={() => setTutorialPanelAbierto(true)}
            className="w-full px-3 py-2 rounded-[4px] text-xs font-medium text-[#D4A373] hover:text-[#F5F5F3] hover:bg-[#141517]/60 transition-colors inline-flex items-center gap-2 whitespace-nowrap border border-[#D4A373]/25"
          >
            <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Tutorial
          </DinkyMotionButton>
          <DinkyMotionButton
            type="button"
            onClick={() => void handleLogoutConLimpieza()}
            className="w-full px-3 py-2 rounded-[4px] text-xs font-medium text-[#B8BCC2] hover:text-[#F5F5F3] hover:bg-[#141517]/60 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Cerrar sesión
          </DinkyMotionButton>
        </div>
      </aside>

      {/* Barra superior fija en móvil */}
      <header className="no-print md:hidden sticky top-0 z-30 bg-[#232629]/95 backdrop-blur-sm border-b border-[#6E7378]/40 w-full overflow-x-clip">
        <div className="h-12 px-3 sm:px-4 flex items-center justify-between gap-2 min-w-0">
          <button
            type="button"
            onClick={irADashboard}
            title="Ir al dashboard principal"
            className="flex items-center gap-1.5 sm:gap-2 min-w-0"
          >
            <DinkyLogo className="h-6 w-6 object-contain rounded-[2px] shrink-0" />
            <span className="font-display text-base sm:text-lg font-bold uppercase tracking-[0.1em] sm:tracking-[0.14em] text-[#F5F5F3] truncate">
              {BRAND_CONFIG.nombreCorto}
            </span>
            <span className="hidden sm:inline font-script text-sm text-[#D4A373] whitespace-nowrap">
              {BRAND_CONFIG.subtitulo}
            </span>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <ControlSonidoEstudio variante="compacto" />
            <DinkyMotionButton
              type="button"
              onClick={onVerFormularioPublico}
              title="Abrir portal público"
              aria-label="Abrir portal público"
              className="px-2 py-1.5 text-[11px] font-medium text-[#B8BCC2] hover:text-[#F5F5F3] rounded-[4px] inline-flex items-center gap-1 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Portal</span>
            </DinkyMotionButton>
            <DinkyMotionButton
              type="button"
              onClick={() => void handleLogoutConLimpieza()}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="px-2 py-1.5 text-[11px] font-medium text-[#B8BCC2] hover:text-[#F5F5F3] rounded-[4px] inline-flex items-center gap-1 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Cerrar sesión</span>
            </DinkyMotionButton>
          </div>
        </div>

        <div className="px-3 pb-2">
          <BuscadorGlobalPanel
            idPrefix="mobile"
            clientes={clientes}
            sesiones={sesiones}
            sesionCodigos={sesionCodigos}
            cargando={cargandoClientes || cargandoSesiones}
            onSeleccionarCliente={abrirFichaCliente}
            onSeleccionarSesion={(id) => abrirDetalleSesion(id)}
            className="w-full"
          />
        </div>

        <div className="px-3 pb-2">
          <button
            type="button"
            aria-expanded={menuMovilAbierto}
            aria-controls="nav-movil-grupos"
            onClick={() => setMenuMovilAbierto((prev) => !prev)}
            className="w-full px-3 py-2 rounded-[4px] bg-[#141517]/70 border border-[#6E7378]/35 text-left flex items-center justify-between gap-2 text-[#F5F5F3] transition-colors hover:bg-[#141517]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Menu className="w-4 h-4 text-[#D4A373] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                {grupoActivoMovil && (
                  <div className="text-[10px] font-heading uppercase tracking-[0.12em] text-[#9A9FA6] leading-none">
                    {grupoActivoMovil}
                  </div>
                )}
                <div className="text-xs font-medium truncate mt-0.5">
                  {TITULOS_VISTA[vista]}
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#B8BCC2] shrink-0">
              {menuMovilAbierto ? (
                <>
                  Cerrar
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  Menú
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </>
              )}
            </span>
          </button>

          {menuMovilAbierto && (
            <nav
              id="nav-movil-grupos"
              aria-label="Navegación móvil del panel"
              className="mt-2 max-h-[65vh] overflow-y-auto rounded-[4px] bg-[#1C1F22] border border-[#6E7378]/40 p-2.5 space-y-3 shadow-lg"
            >
              {modoSimplificado ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 gap-0.5">
                    {itemsModoSimplificado.map((item) => {
                      const activo = vista === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (item.id === 'sesiones') setSesionDetalleId(null);
                            navegar(item.id);
                            setMenuMovilAbierto(false);
                          }}
                          className={`w-full px-2.5 py-2 rounded-[4px] text-xs font-medium flex items-center gap-2.5 transition-colors whitespace-nowrap ${
                            activo
                              ? 'bg-[#E6DEC8] text-[#181818]'
                              : 'text-[#B8BCC2] hover:text-[#F5F5F3] hover:bg-[#141517]/70'
                          }`}
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  {itemsMenuMas.length > 0 && (
                    <div className="pt-2 border-t border-[#6E7378]/25">
                      <button
                        type="button"
                        aria-expanded={menuMasAbierto}
                        aria-controls="nav-mobile-mas"
                        onClick={() => setMenuMasAbierto((prev) => !prev)}
                        className={`w-full px-2.5 py-2 rounded-[4px] text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                          vistaActivaEnMas && !menuMasAbierto
                            ? 'bg-[#E6DEC8]/15 text-[#D4A373]'
                            : 'text-[#B8BCC2] hover:text-[#F5F5F3] hover:bg-[#141517]/70'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <MoreHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Más</span>
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                            menuMasAbierto ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                      {menuMasAbierto && (
                        <div
                          id="nav-mobile-mas"
                          className="mt-1 pl-2 grid grid-cols-1 gap-0.5"
                        >
                          {itemsMenuMas.map((item) => {
                            const activo = vista === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  if (item.id === 'sesiones') setSesionDetalleId(null);
                                  navegar(item.id);
                                  setMenuMovilAbierto(false);
                                }}
                                className={`w-full px-2.5 py-1.5 rounded-[4px] text-xs font-medium flex items-center gap-2.5 transition-colors whitespace-nowrap ${
                                  activo
                                    ? 'bg-[#E6DEC8] text-[#181818]'
                                    : 'text-[#B8BCC2] hover:text-[#F5F5F3] hover:bg-[#141517]/70'
                                }`}
                              >
                                {item.icon}
                                <span>{item.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                navGroups.map((grupo, idx) => (
                  <div
                    key={grupo.id}
                    role="group"
                    aria-labelledby={`nav-mobile-group-${grupo.id}`}
                    className={
                      idx > 0 ? 'pt-2.5 border-t border-[#6E7378]/25' : undefined
                    }
                  >
                    <div
                      id={`nav-mobile-group-${grupo.id}`}
                      className="px-2.5 mb-1 text-[10px] font-heading font-semibold uppercase tracking-[0.14em] text-[#9A9FA6]"
                    >
                      {grupo.titulo}
                    </div>
                    <div className="grid grid-cols-1 gap-0.5">
                      {grupo.items.map((item) => {
                        const activo = vista === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              if (item.id === 'sesiones') setSesionDetalleId(null);
                              navegar(item.id);
                              setMenuMovilAbierto(false);
                            }}
                            className={`w-full px-2.5 py-2 rounded-[4px] text-xs font-medium flex items-center gap-2.5 transition-colors whitespace-nowrap ${
                              activo
                                ? 'bg-[#E6DEC8] text-[#181818]'
                                : 'text-[#B8BCC2] hover:text-[#F5F5F3] hover:bg-[#141517]/70'
                            }`}
                          >
                            {item.icon}
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
              <div className="pt-2.5 border-t border-[#6E7378]/25 space-y-1.5">
                <button
                  type="button"
                  role="switch"
                  aria-checked={modoSimplificado}
                  onClick={toggleModoSimplificado}
                  className="w-full px-2.5 py-2 rounded-[4px] bg-[#141517]/65 border border-[#6E7378]/30 text-xs font-medium text-[#E6DEC8] flex items-center justify-between gap-2"
                >
                  <span>Modo simplificado</span>
                  <span
                    aria-hidden="true"
                    className={`relative inline-flex h-4 w-8 shrink-0 items-center rounded-full transition-colors ${
                      modoSimplificado ? 'bg-[#D4A373]' : 'bg-[#454A50]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3 w-3 transform rounded-full bg-[#141517] transition-transform ${
                        modoSimplificado ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuMovilAbierto(false);
                    setTutorialPanelAbierto(true);
                  }}
                  className="w-full px-2.5 py-2 rounded-[4px] text-xs font-medium text-[#D4A373] hover:text-[#F5F5F3] hover:bg-[#141517]/70 flex items-center gap-2.5"
                >
                  <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Tutorial</span>
                </button>
              </div>
            </nav>
          )}
        </div>
      </header>

      {/* Contenido principal */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        <header className="no-print hidden md:flex relative z-30 bg-[#232629]/90 border-b border-[#6E7378]/35 px-6 py-3.5 items-center justify-between gap-6">
          <div className="flex items-center gap-2 min-w-0 shrink">
            {vista === 'sesiones' && sesionDetalle ? (
              <div className="flex items-center gap-2 text-lg font-heading uppercase tracking-wider text-[#F5F5F3] truncate">
                <button
                  type="button"
                  onClick={() => {
                  setEnfocarRecomendacionesSesion(false);
                  setSesionDetalleId(null);
                }}
                  className="text-[#B8BCC2] hover:text-[#F5F5F3] transition-colors whitespace-nowrap"
                >
                  Sesiones
                </button>
                <span aria-hidden="true" className="text-[#6E7378]">
                  /
                </span>
                <span className="font-mono text-base tabular-nums truncate">
                  {sesionDetalle.ID_sesion}
                </span>
              </div>
            ) : (
              <h1 className="font-heading text-lg font-semibold uppercase tracking-wider text-[#F5F5F3] truncate">
                {TITULOS_VISTA[vista]}
              </h1>
            )}
          </div>

          <BuscadorGlobalPanel
            idPrefix="desktop"
            clientes={clientes}
            sesiones={sesiones}
            sesionCodigos={sesionCodigos}
            cargando={cargandoClientes || cargandoSesiones}
            onSeleccionarCliente={abrirFichaCliente}
            onSeleccionarSesion={(id) => abrirDetalleSesion(id)}
            className="flex-1 max-w-md min-w-0 w-full"
          />

          <div className="flex items-center gap-3 shrink-0">
            <DinkyMotionButton
              type="button"
              onClick={onVerFormularioPublico}
              className="px-3.5 py-2 border border-[#6E7378]/60 bg-[#141517] text-[#F5F5F3] text-xs font-medium rounded-[4px] hover:border-[#D4A373]/70 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              Ver formulario público
            </DinkyMotionButton>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {esDueno && mostrarAvisoBackup && (
            <div
              role="region"
              aria-label="Recordatorio de respaldo semanal"
              className="no-print mb-4 p-3.5 bg-[#FFFBEB] border border-[#F59E0B] rounded-[4px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[#92400E]"
            >
              <button
                type="button"
                onClick={() => {
                  setAutoExportarBackup(true);
                  navegar('backup');
                }}
                className="text-left inline-flex items-start sm:items-center gap-2 font-medium hover:underline"
              >
                <HardDriveDownload
                  className="w-4 h-4 shrink-0 text-[#D97706] mt-0.5 sm:mt-0"
                  aria-hidden="true"
                />
                <span>
                  No has hecho backup esta semana. Haz clic aquí para exportar los datos.
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  silenciarAvisoBackupUnaSemana();
                  setMostrarAvisoBackup(false);
                }}
                className="self-start sm:self-auto px-2.5 py-1 border border-[#D97706]/50 bg-white/80 hover:bg-[#FEF3C7] text-[#92400E] rounded-[4px] text-[11px] font-medium whitespace-nowrap shrink-0"
              >
                Silenciar 1 semana
              </button>
            </div>
          )}

          {estadoNotif &&
            !estadoNotif.sendgridConfigurado &&
            !avisoSendgridDescartado &&
            vista !== 'recordatorios' && (
              <div
                role="alert"
                className="no-print mb-4 p-3 bg-[#FFFBEB] border border-[#F59E0B]/80 rounded-[4px] flex items-center justify-between gap-3 text-xs text-[#92400E]"
              >
                <div className="flex items-start sm:items-center gap-2 min-w-0">
                  <AlertTriangle
                    className="w-4 h-4 shrink-0 text-[#D97706] mt-0.5 sm:mt-0"
                    aria-hidden="true"
                  />
                  <span>{MENSAJE_SENDGRID_NO_CONFIGURADO}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAvisoSendgridDescartado(true)}
                  aria-label="Ocultar aviso de SendGrid"
                  className="p-1 text-[#92400E] hover:bg-[#FEF3C7] rounded shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

          {!estadoCalendar.conectado &&
            !avisoGcalDescartado &&
            vista !== 'integraciones' && (
              <div
                role="alert"
                className="no-print mb-4 p-3 bg-[#FFFBEB] border border-[#F59E0B]/80 rounded-[4px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#92400E]"
              >
                <div className="flex items-start sm:items-center gap-2 min-w-0">
                  <AlertTriangle
                    className="w-4 h-4 shrink-0 text-[#D97706] mt-0.5 sm:mt-0"
                    aria-hidden="true"
                  />
                  <span>{MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO}</span>
                </div>
                <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => navegar('integraciones')}
                    className="px-2.5 py-1 border border-[#D97706]/50 bg-white/85 hover:bg-[#FEF3C7] text-[#92400E] rounded-[4px] text-[11px] font-medium whitespace-nowrap"
                  >
                    Conectar
                  </button>
                  <button
                    type="button"
                    onClick={() => setAvisoGcalDescartado(true)}
                    aria-label="Ocultar aviso de Google Calendar"
                    className="p-1 text-[#92400E] hover:bg-[#FEF3C7] rounded shrink-0"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

          {ultimoResultadoGcal &&
            vista !== 'integraciones' &&
            !(
              !estadoCalendar.conectado &&
              !avisoGcalDescartado &&
              ultimoResultadoGcal.texto === MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO
            ) && (
              <div
                role={ultimoResultadoGcal.tipo === 'ok' ? 'status' : 'alert'}
                className={`no-print mb-4 p-3 border rounded-[4px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                  ultimoResultadoGcal.tipo === 'ok'
                    ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                    : ultimoResultadoGcal.tipo === 'error'
                      ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                      : 'bg-[#FFFBEB] border-[#F59E0B]/80 text-[#92400E]'
                }`}
              >
                <div className="flex items-start sm:items-center gap-2 min-w-0">
                  {ultimoResultadoGcal.tipo === 'ok' ? (
                    <CheckCircle2
                      className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertTriangle
                      className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>{ultimoResultadoGcal.texto}</span>
                </div>
                <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                  {ultimoResultadoGcal.requiereReconectar && (
                    <button
                      type="button"
                      onClick={() => navegar('integraciones')}
                      className="px-2.5 py-1 border border-current/35 bg-white/80 hover:bg-white rounded-[4px] text-[11px] font-medium whitespace-nowrap"
                    >
                      Ir a Integraciones
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setUltimoResultadoGcal(null)}
                    aria-label="Cerrar notificación de Google Calendar"
                    className="p-1 hover:bg-black/5 rounded shrink-0"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

          {dbError && (
            <div className="no-print mb-6 p-4 bg-[#991B1B]/20 border border-[#F87171]/40 rounded-[4px] text-xs text-[#FECACA]">
              Error al sincronizar con la base de datos: {dbError}
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={`${vista}-${sesionDetalle ? sesionDetalle.ID_sesion : 'list'}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
          {vista === 'hoy' && (
            <HoyView
              onVerDetalleSesion={abrirDetalleSesion}
              onNavegarRecordatorio={navegarDesdeRecordatorio}
              onIrARecordatorios={() => navegar('recordatorios')}
              onIrASesiones={() => navegar('sesiones')}
              artistaUidFiltro={artistaUidFiltro}
              esDueno={esDueno}
              perfilActual={perfilActual}
              perfilEstudio={perfilEstudio}
              artistas={artistas}
            />
          )}

          {vista === 'agenda' && (
            <AgendaView
              sesiones={sesiones}
              clientes={clientes}
              bloqueos={bloqueos}
              artistas={artistas}
              esDueno={esDueno}
              cargando={cargandoClientes || cargandoSesiones || cargandoBloqueos}
              onVerDetalleSesion={(id) => abrirDetalleSesion(id)}
              onSolicitarSyncGoogleCalendar={solicitarSyncGoogleCalendar}
              onIrAIntegraciones={() => navegar('integraciones')}
            />
          )}

          {vista === 'recordatorios' && (
            <RecordatoriosView
              onNavegarRecordatorio={navegarDesdeRecordatorio}
              artistaUidFiltro={artistaUidFiltro}
              esDueno={esDueno}
              sesiones={sesiones}
              clientes={clientes}
              sendgridConfigurado={
                estadoNotif ? estadoNotif.sendgridConfigurado : null
              }
              whatsappConfigurado={estadoNotif?.whatsappConfigurado ?? false}
              onVerDetalleSesion={(id, seccion) =>
                abrirDetalleSesion(id, seccion ? { seccion } : undefined)
              }
            />
          )}

          {vista === 'clientes' && (
            <ClientesView
              clientes={clientes}
              sesiones={sesiones}
              cargando={cargandoClientes || cargandoSesiones}
              onSeleccionarSesion={abrirDetalleSesion}
              onNuevaSesionParaCliente={abrirNuevaSesionParaCliente}
              filtroRitualRecurrenteInicial={filtroClienteRitualInicial}
              onLimpiarFiltroRitualRecurrente={() =>
                setFiltroClienteRitualInicial(false)
              }
              clienteSeleccionadoInicialId={clienteAbrirId}
              onLimpiarClienteSeleccionadoInicial={() => setClienteAbrirId(null)}
              codigoPais={parametrosEstudio?.Codigo_pais ?? 'VE'}
            />
          )}

          {vista === 'recurrentes' && (
            <ClientesRecurrentesView
              clientes={clientes}
              sesiones={sesiones}
              cargando={cargandoClientes || cargandoSesiones}
              onVerFichaCliente={abrirFichaCliente}
              onVerDetalleSesion={(id) => abrirDetalleSesion(id)}
            />
          )}

          {vista === 'sesiones' &&
            (sesionDetalle ? (
              <DetalleSesionView
                sesion={sesionDetalle}
                clientes={clientes}
                codigoCita={sesionDetalle.Codigo_cita || sesionCodigos[sesionDetalle.ID_sesion]}
                perfilEstudio={perfilEstudio}
                artistas={artistas}
                esDueno={esDueno}
                sendgridConfigurado={
                  estadoNotif ? estadoNotif.sendgridConfigurado : undefined
                }
                googleCalendarConectado={estadoCalendar.conectado}
                onSolicitarSyncGoogleCalendar={solicitarSyncGoogleCalendar}
                onIrAIntegraciones={() => navegar('integraciones')}
                abrirRecomendacionesInicial={enfocarRecomendacionesSesion}
                onRecomendacionesAbiertas={() =>
                  setEnfocarRecomendacionesSesion(false)
                }
                seccionEnfoqueInicial={seccionEnfoqueSesion}
                onSeccionEnfoqueAplicada={() => setSeccionEnfoqueSesion(null)}
                onAbrirManualSesion={(id) => {
                  setManualSesionId(id);
                  setVista('manual');
                }}
                onSesionEliminada={(sesionId) => {
                  setEnfocarRecomendacionesSesion(false);
                  setSeccionEnfoqueSesion(null);
                  setSesionDetalleId(null);
                  setMensajeSesion(`Cita ${sesionId} eliminada.`);
                }}
              />
            ) : (
              <SesionesView
                clientes={clientes}
                sesiones={sesiones}
                artistas={artistas}
                artistaActualUid={perfilActual.uid}
                esDueno={esDueno}
                sesionCodigos={sesionCodigos}
                perfilEstudio={perfilEstudio}
                cargando={cargandoClientes || cargandoSesiones}
                clientePreseleccionadoId={clientePreseleccionadoId}
                filtroEstadoInicial={filtroSesionEstadoInicial}
                filtroEspecialInicial={filtroSesionEspecialInicial}
                onLimpiarFiltrosIniciales={() => {
                  setFiltroSesionEstadoInicial(null);
                  setFiltroSesionEspecialInicial(null);
                }}
                mensajeNotificacion={mensajeSesion}
                onLimpiarMensajeNotificacion={() => setMensajeSesion(null)}
                onLimpiarPreseleccion={() => setClientePreseleccionadoId(null)}
                onVerDetalleSesion={abrirDetalleSesion}
                onSolicitarSyncGoogleCalendar={solicitarSyncGoogleCalendar}
                onIrAIntegraciones={() => navegar('integraciones')}
                codigoPais={parametrosEstudio?.Codigo_pais ?? 'VE'}
              />
            ))}

          {vista === 'seguimiento' && (
            <SeguimientoView
              sesiones={sesiones}
              clientes={clientes}
              cargando={cargandoClientes || cargandoSesiones}
              onVerDetalleSesion={(id) => abrirDetalleSesion(id)}
            />
          )}

          {vista === 'finanzas' && (
            <FinanzasView
              sesiones={sesiones}
              clientes={clientes}
              cargando={cargandoClientes || cargandoSesiones}
              onVerDetalleSesion={(id) => abrirDetalleSesion(id)}
            />
          )}

          {vista === 'inventario' && (
            <InventarioView
              esDueno={esDueno}
              sesiones={sesiones}
              clientes={clientes}
              onVerDetalleSesion={(id) => abrirDetalleSesion(id)}
              codigoPais={parametrosEstudio?.Codigo_pais ?? 'VE'}
              onParametrosActualizados={(nuevo) => setParametrosEstudio(nuevo)}
            />
          )}

          {vista === 'diagnostico' && (
            <DiagnosticoView
              sesiones={sesiones}
              clientes={clientes}
              perfilEstudio={perfilEstudio}
              sesionSeleccionadaId={sesionDetalleId}
              onSeleccionarSesion={setSesionDetalleId}
              onIrASesiones={() => navegar('sesiones')}
            />
          )}

          {vista === 'integraciones' && (
            <IntegracionesView
              estadoCalendar={estadoCalendar}
              perfilEstudio={perfilEstudio}
              esDueno={esDueno}
              sesiones={sesiones}
              clientes={clientes}
              onSolicitarSyncGoogleCalendar={solicitarSyncGoogleCalendar}
              onVerDetalleSesion={abrirDetalleSesion}
              onIrAPerfilEstudio={
                esDueno ? () => navegar('perfil') : undefined
              }
            />
          )}

          {esDueno && vista === 'estadisticas' && (
            <EstadisticasView onIrASesiones={() => navegar('sesiones')} />
          )}

          {esDueno && vista === 'consultas' && (
            <ConsultasServiciosPanelView
              tasaBcvActual={parametrosEstudio?.Tasa_bcv ?? 0}
              onIrAParametros={() => navegar('inventario')}
            />
          )}

          {esDueno && vista === 'perfil' && (
            <PerfilEstudioView
              perfilActual={perfilEstudio}
              cargando={cargandoPerfil}
              onPerfilGuardado={(nuevo) => {
                setPerfilEstudio(nuevo);
                onPerfilActualizado?.(nuevo);
              }}
              codigoPais={parametrosEstudio?.Codigo_pais ?? 'VE'}
              artistaUid={perfilActual.uid}
              onIrAHoy={() => navegar('hoy')}
            />
          )}

          {mostrarArtistas && vista === 'artistas' && (
            <ArtistasView
              artistas={artistas}
              cargando={cargandoArtistas}
              uidActual={perfilActual.uid}
              codigoPais={parametrosEstudio?.Codigo_pais ?? 'VE'}
            />
          )}

          {esDueno && vista === 'backup' && (
            <BackupView
              autoExportar={autoExportarBackup}
              onAutoExportarConsumido={() => setAutoExportarBackup(false)}
              onBackupCompletado={() => setMostrarAvisoBackup(false)}
            />
          )}

          {vista === 'manual' && (
            <ManualProcedimientoView
              sesionId={manualSesionId}
              perfilEstudio={perfilEstudio}
              onCambiarAGeneral={() => setManualSesionId(null)}
              onVolverASesion={(id) => abrirDetalleSesion(id)}
              onNavegar={(destino) => navegar(destino)}
              onAbrirFormularioPublico={() => {
                window.location.hash = '';
                window.location.href = '/';
              }}
            />
          )}

          {esDueno && vista === 'errores' && <ErroresView />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <NotificacionesPortalStack
        items={notificaciones}
        onDescartar={descartarNotificacion}
      />

      {mostrarOnboardingInicial && (
        <OnboardingWizardModal
          perfilActual={perfilEstudio}
          parametrosActuales={parametrosEstudio}
          correoDefecto={userEmail}
          onCompletado={({ parametros, perfil }) => {
            setParametrosEstudio(parametros);
            setPerfilEstudio(perfil);
            onPerfilActualizado?.(perfil);
            if (parametros.Modo_sistema === 'independiente' && vista === 'artistas') {
              setVista('hoy');
            }
          }}
        />
      )}

      <TutorialPanelModal
        abierto={tutorialPanelAbierto}
        onCerrar={() => setTutorialPanelAbierto(false)}
        mostrarArtistas={mostrarArtistas}
      />

      <GoogleCalendarConfirmModal
        operacion={operacionGcalPendiente}
        ejecutando={ejecutandoGcal}
        error={errorGcalModal}
        requiereReconectar={reconectarGcalModal}
        onConfirmar={() => void handleConfirmarOperacionGcal()}
        onCancelar={handleCancelarOperacionGcal}
        onIrAIntegraciones={() => {
          setOperacionGcalPendiente(null);
          setErrorGcalModal(null);
          setReconectarGcalModal(false);
          onResultadoGcalRef.current = null;
          navegar('integraciones');
        }}
      />
    </div>
  );
}

export default function App() {
  const [invitacionCodigo, setInvitacionCodigo] = useState<string>(() =>
    leerCodigoInvitacionUrl(),
  );
  const [modoInvitado, setModoInvitado] = useState<boolean>(() =>
    esUrlEnModoInvitado(),
  );
  const leerNivelDesdeHash = (invitado: boolean): NivelApp => {
    const hash = window.location.hash;
    if (hash === '#privacidad') return 'privacidad';
    if (hash === '#terminos') return 'terminos';
    if (invitado) return 'publico';
    return hash === '#tatuador' ? 'tatuador' : 'publico';
  };

  const [nivel, setNivel] = useState<NivelApp>(() =>
    leerNivelDesdeHash(esUrlEnModoInvitado()),
  );
  const [perfilFooter, setPerfilFooter] = useState<PerfilEstudio>(
    PERFIL_ESTUDIO_INICIAL,
  );
  const nivelAnteriorRef = useRef<'publico' | 'tatuador'>('publico');

  useEffect(() => {
    let cancelado = false;
    void obtenerPerfilEstudio()
      .then((perfil) => {
        if (!cancelado) setPerfilFooter(perfil);
      })
      .catch(() => {
        // Mantener valores por defecto si aún no hay conexión
      });
    return () => {
      cancelado = true;
    };
  }, []);

  useEffect(() => {
    const sincronizarUrl = () => {
      const invitado = esUrlEnModoInvitado();
      const codigo = leerCodigoInvitacionUrl();
      setModoInvitado(invitado);
      setInvitacionCodigo(codigo);
      if (invitado && window.location.hash === '#tatuador') {
        window.history.replaceState(
          {},
          '',
          `${window.location.pathname}${window.location.search}`,
        );
        setNivel('publico');
        return;
      }
      setNivel(leerNivelDesdeHash(invitado));
    };
    sincronizarUrl();
    window.addEventListener('hashchange', sincronizarUrl);
    window.addEventListener('popstate', sincronizarUrl);
    return () => {
      window.removeEventListener('hashchange', sincronizarUrl);
      window.removeEventListener('popstate', sincronizarUrl);
    };
  }, []);

  const irATatuador = () => {
    if (modoInvitado) return;
    nivelAnteriorRef.current = 'tatuador';
    window.location.hash = '#tatuador';
    setNivel('tatuador');
  };

  const irAPublico = () => {
    nivelAnteriorRef.current = 'publico';
    window.location.hash = '';
    setNivel('publico');
  };

  const irALegal = (tipo: 'privacidad' | 'terminos') => {
    if (nivel === 'publico' || nivel === 'tatuador') {
      nivelAnteriorRef.current = nivel;
    }
    window.location.hash = `#${tipo}`;
    setNivel(tipo);
  };

  const volverDeLegal = () => {
    if (nivelAnteriorRef.current === 'tatuador' && !modoInvitado) {
      irATatuador();
    } else {
      irAPublico();
    }
  };

  const [mostrarIntroInicial, setMostrarIntroInicial] = useState<boolean>(
    () =>
      !esUrlEnModoInvitado() &&
      window.location.hash !== '#privacidad' &&
      window.location.hash !== '#terminos' &&
      debeMostrarIntroPrimeraVez(),
  );

  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <AnimatePresence>
          {mostrarIntroInicial &&
            !modoInvitado &&
            nivel !== 'privacidad' &&
            nivel !== 'terminos' && (
              <IntroPrimeraVezOverlay
                key="dinky-intro-primera-vez"
                onEntrar={() => setMostrarIntroInicial(false)}
                onIrATatuador={() => {
                  setMostrarIntroInicial(false);
                  irATatuador();
                }}
              />
            )}
        </AnimatePresence>

        <div className="min-h-screen flex flex-col">
          <div className="flex-1 flex flex-col">
            {nivel === 'privacidad' || nivel === 'terminos' ? (
              <LegalPagesView
                tipo={nivel}
                onVolver={volverDeLegal}
                onCambiarTipo={irALegal}
              />
            ) : nivel === 'publico' || modoInvitado ? (
              <FormularioPublicoView
                onIrAAccesoTatuador={irATatuador}
                invitacionCodigoInicial={invitacionCodigo}
                esModoInvitado={modoInvitado}
              />
            ) : (
              <AuthGate onVolverPublico={irAPublico}>
                {(user, onLogout, artistaActual) => (
                  <PanelTatuador
                    userEmail={user.email ?? 'Tatuador'}
                    artistaInicial={artistaActual}
                    onLogout={onLogout}
                    onVerFormularioPublico={irAPublico}
                    onPerfilActualizado={setPerfilFooter}
                  />
                )}
              </AuthGate>
            )}
          </div>

          <DinkyFooter
            onAbrirPrivacidad={() => irALegal('privacidad')}
            onAbrirTerminos={() => irALegal('terminos')}
            conSidebarDesktop={nivel === 'tatuador' && !modoInvitado}
            perfilEstudio={perfilFooter}
          />
        </div>
      </ErrorBoundary>
    </MotionConfig>
  );
}
