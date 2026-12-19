import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Calculator,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Copy,
  DollarSign,
  HelpCircle,
  History,
  Info,
  Lock,
  Mail,
  MessageCircle,
  Package,
  PenTool,
  Pill,
  Plus,
  RefreshCw,
  Ruler,
  Save,
  Scale,
  Send,
  ShieldAlert,
  Shuffle,
  Trash2,
  User,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { auth } from '../firebase';
import {
  calcularConsistenciaValidacion,
  calcularDiagnosticoPiezas,
  obtenerPerfilArquetipo,
} from '../engine/archetypeEngine';
import {
  actualizarSesion,
  crearSesion,
  descontarInventarioPorSesionFinalizada,
  eliminarSesion,
  enviarOProgramarRecordatorio48h,
  guardarDocumentosConsulta,
  guardarFirmaTatuadorSesion,
  guardarFotoCedulaCliente,
  migrarSesionAlLeer,
  obtenerItemsInventarioUnaVez,
  obtenerLogsSesion,
  obtenerMovimientosPorSesion,
  obtenerParametrosEstudio,
  obtenerRecetasInventarioUnaVez,
  type ResultadoDescuentoInventarioSesion,
  ResultadoNotificacionCorreo,
  sesionRequiereMigracionCamposLimpios,
} from '../services/dinkyDb';
import {
  type Artista,
  BLOQUE_I_OPCIONES,
  BLOQUE_II_OPCIONES,
  BLOQUE_III_OPCIONES,
  BLOQUE_IV_OPCIONES,
  BLUEPRINT_LIMITS,
  CATEGORIAS_VERBALIZACION,
  Cliente,
  CONDICIONES_ABONO_TEXTO,
  CONFIRMACIONES_VERBALIZACION,
  CONSISTENCIA_PESO_OPCIONES,
  CONSISTENCIA_RITMO_OPCIONES,
  CONSISTENCIA_VACIO_OPCIONES,
  DETALLE_V_OPCIONES,
  ESTADOS_BOCETO_OPCIONES,
  ESTADOS_SESION,
  type HistorialEstadoItem,
  type InventarioItem,
  type MarcaCalidadRitual,
  type MaterialUsadoItem,
  METODOS_PAGO_OPCIONES,
  MONEDAS_SESION_OPCIONES,
  type MovimientoInventario,
  ORIGEN_V_OPCIONES,
  type OrigenesRitual,
  type OrigenRespuestaRitual,
  type ParametrosEstudio,
  PerfilEstudio,
  PiezaSesion,
  type RecetaInventario,
  Sesion,
  type SesionLogEntry,
  sesionTieneArquetipoPendienteDeAnalizar,
  TRANSFORMACION_V_OPCIONES,
  VerbalizacionGuiada,
} from '../types/dinky';
import { CedulaAutorCard } from './CedulaAutorCard';
import { CitaQrCard, construirUrlMiCita } from './CitaQrCard';
import {
  CompletarConsultaModal,
  FirmaDigitalCanvas,
  FotoCedulaCapture,
  type PayloadConsultaPresencial,
} from './DocumentosConsultaFields';
import {
  detectarEsMenorDeEdad,
  obtenerCamposPendientesConsulta,
  sesionTieneCamposPendientesConsulta,
} from '../utils/imagenConsulta';
import { CartaRitualVisual } from '../utils/cartasVisuales';
import {
  BinderClip,
  DinkyMotionButton,
  EstadoMetalBadge,
  MetalBadge,
} from './DinkyMotifs';
import { EstiloSelectField } from './EstiloSelectField';
import {
  formatearResumenHorarioSesion,
  type ResultadoSyncGoogleCalendar,
  type SolicitudSyncGoogleCalendar,
} from './GoogleCalendarConfirmModal';
import {
  actualizarNotasGenerales,
  MontoAcordadoField,
  obtenerNotasGenerales,
} from './MontoAcordadoField';
import { RitualBloqueVModal, ValoresBloqueV } from './RitualBloqueVModal';
import { TamanoSelectField } from './TamanoSelectField';
import { TutorialSesionModal } from './TutorialesModals';
import { ZonaSelectField } from './ZonaSelectField';
import {
  obtenerMensajeCargaAleatorio,
  TONO_DINKY,
} from '../utils/personalidadDinky';
import { obtenerAnalisisPresupuestoDeSesion } from '../utils/presupuestoAnalisis';
import {
  AVISO_REFERENCIA_CULTURAL,
  BLOQUE_INTRODUCCIONES,
  elegirIdeaAleatoriaSegura,
  obtenerFraseSecundariaArquetipo,
  obtenerPersonalidadCarta,
  obtenerRecomendacionesArquetipo,
  PREGUNTA_BASE_VERBALIZACION_GUIA,
  SUGERENCIAS_VERBALIZACION_1,
} from '../utils/narrativaRitual';
import {
  construirCorreoEnvioCedula,
  construirMensajeEnvioArquetipo,
  construirMensajeWhatsAppSesion,
  MENSAJE_SIN_TELEFONO_WHATSAPP,
} from '../utils/perfilEstudioHelpers';
import {
  actualizarVerbalizacionEnNotas,
  calcularCalidadResultadoRitual,
  esRespuestaIndefinida,
  evaluarInconsistenciaVerbalizacion,
  extraerVerbalizacion,
  tieneOrigenesRegistrados,
} from '../utils/verbalizacion';
import { evaluarSesionDiagnosticaQ2 } from '../utils/diagnosticoSesionRegla';
import {
  formatearMonto,
  parsearMontoNumerico,
} from '../utils/finanzasHelpers';
import {
  calcularComparacionTresVias,
  calcularPricingSesion,
  formatearDiferenciaPricing,
  formatearHorasPricing,
  formatearMontoPricing,
  indexarInventarioParaPricing,
  MENSAJE_FALTAN_DATOS_PRICING,
} from '../utils/inventarioPricing';
import { MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO } from '../services/googleCalendar';
import {
  extraerHoraDeSesion,
  fechaLocalHoyYYYYMMDD,
} from '../utils/panelOperativo';
import { formatearTelefono } from '../utils/telefono';

function fechaSugeridaDiagnostica(): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + 3);
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatearFechaHoraLog(iso: string): string {
  if (!iso) return 'Reciente';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-VE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function etiquetaCampoLog(campo: string): string {
  if (campo === 'Fecha_sesión') return 'Fecha de sesión';
  if (campo === 'Hora_sesión') return 'Hora de sesión';
  if (campo === 'Duracion_estimada') return 'Duración estimada';
  if (campo === 'Zona') return 'Zona';
  if (campo === 'Notas_sesión') return 'Notas de la sesión';
  if (campo === 'Estado') return 'Estado';
  return campo;
}

function colorPuntoEstado(estado: string): string {
  const limpio = (estado || '').trim();
  if (limpio === 'Confirmada') return 'bg-emerald-500';
  if (limpio === 'En proceso') return 'bg-[#D4A373]';
  if (limpio === 'Pendiente') return 'bg-amber-500';
  if (limpio === 'Cancelada') return 'bg-[#9E2A2B]';
  return 'bg-[#6E7378]';
}

const CONECTORES_ESCENA_INTENTO_2 = [
  { id: 'lugar', label: 'En un lugar...', prefijo: 'En un lugar' },
  { id: 'momento', label: 'En un momento...', prefijo: 'En un momento' },
  { id: 'escena', label: 'Una escena donde...', prefijo: 'Una escena donde' },
  { id: 'movimiento', label: 'Algo en movimiento que...', prefijo: 'Algo en movimiento que' },
  { id: 'contraste', label: 'Entre luz y sombra...', prefijo: 'Entre luz y sombra' },
] as const;

const PASOS_VERBALIZACION_PANEL = [
  { numero: 1, titulo: 'Intento 1 · Pregunta base' },
  { numero: 2, titulo: 'Intento 2 · Primer apoyo' },
  { numero: 3, titulo: 'Intento 3 · Propuesta del tatuador' },
  { numero: 4, titulo: 'Síntesis de figura' },
  { numero: 5, titulo: 'Observaciones' },
] as const;

function crearPiezaVaciaDesdeSesion(base: Sesion): PiezaSesion {
  return {
    Bloque_I: base.Bloque_I || '',
    Bloque_II: base.Bloque_II || '',
    Bloque_III: base.Bloque_III || '',
    Bloque_IV: base.Bloque_IV || '',
    Zona: '',
    Tamaño: '',
    Arquetipo: '',
    Presupuesto_estimado: '',
    Sesiones_recomendadas: '',
  };
}

interface DetalleSesionViewProps {
  sesion: Sesion | null;
  clientes: Cliente[];
  codigoCita?: string;
  perfilEstudio?: PerfilEstudio | null;
  artistas?: Artista[];
  esDueno?: boolean;
  sendgridConfigurado?: boolean;
  googleCalendarConectado?: boolean;
  onSolicitarSyncGoogleCalendar?: (
    req: SolicitudSyncGoogleCalendar,
  ) => ResultadoSyncGoogleCalendar | null;
  onIrAIntegraciones?: () => void;
  abrirRecomendacionesInicial?: boolean;
  onRecomendacionesAbiertas?: () => void;
  seccionEnfoqueInicial?:
    | 'ritual'
    | 'verbalizacion'
    | 'bloques-v'
    | 'presupuesto'
    | 'estado'
    | null;
  onSeccionEnfoqueAplicada?: () => void;
  onAbrirManualSesion?: (sesionId: string) => void;
  onSesionEliminada?: (sesionId: string) => void;
}

export const DetalleSesionView: React.FC<DetalleSesionViewProps> = ({
  sesion,
  clientes,
  codigoCita,
  perfilEstudio,
  artistas = [],
  esDueno = true,
  sendgridConfigurado,
  googleCalendarConectado = false,
  onSolicitarSyncGoogleCalendar,
  onIrAIntegraciones,
  abrirRecomendacionesInicial = false,
  onRecomendacionesAbiertas,
  seccionEnfoqueInicial = null,
  onSeccionEnfoqueAplicada,
  onAbrirManualSesion,
  onSesionEliminada,
}) => {
  const reducedMotion = useReducedMotion();
  const [form, setForm] = useState<Sesion | null>(sesion);
  const [guardando, setGuardando] = useState(false);
  const [guardadoOk, setGuardadoOk] = useState(false);
  const [codigoCopiado, setCodigoCopiado] = useState(false);
  const [condicionesCopiadas, setCondicionesCopiadas] = useState(false);
  const [mensajeArquetipoCopiado, setMensajeArquetipoCopiado] = useState(false);
  const [avisoEnvioCedula, setAvisoEnvioCedula] = useState<{
    tipo: 'error' | 'info';
    mensaje: string;
  } | null>(null);
  const [avisoCorreo, setAvisoCorreo] =
    useState<ResultadoNotificacionCorreo | null>(null);
  const [avisoCalendar, setAvisoCalendar] =
    useState<ResultadoSyncGoogleCalendar | null>(null);
  const [enviandoRecordatorio48h, setEnviandoRecordatorio48h] = useState(false);
  const [avisoRecordatorio48h, setAvisoRecordatorio48h] = useState<{
    tipo: 'ok' | 'info' | 'error';
    texto: string;
  } | null>(null);
  const [avisoWhatsApp, setAvisoWhatsApp] = useState<string | null>(null);
  const [ultimoEstadoCambiado, setUltimoEstadoCambiado] = useState<string | null>(
    null,
  );
  const [modalConsultaAbierto, setModalConsultaAbierto] = useState(false);
  const [guardandoConsulta, setGuardandoConsulta] = useState(false);
  const [guardandoFirmaAutor, setGuardandoFirmaAutor] = useState(false);
  const [editandoFirmaAutor, setEditandoFirmaAutor] = useState(false);
  const [avisoDocumentos, setAvisoDocumentos] = useState<{
    tipo: 'ok' | 'error';
    mensaje: string;
  } | null>(null);
  const [clienteOverrideConsulta, setClienteOverrideConsulta] =
    useState<Cliente | null>(null);
  useEffect(() => {
    setClienteOverrideConsulta(null);
    setModalConsultaAbierto(false);
    setEditandoFirmaAutor(false);
    setAvisoDocumentos(null);
  }, [sesion?.ID_sesion]);
  // NAV.6 — Grupos colapsables (Historial cerrado por defecto)
  const [grupoDineroAbierto, setGrupoDineroAbierto] = useState(true);
  const [grupoSeguimientoAbierto, setGrupoSeguimientoAbierto] = useState(true);
  const [grupoHistorialAbierto, setGrupoHistorialAbierto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ritualAbierto, setRitualAbierto] = useState(false);
  const [modalEliminarAbierto, setModalEliminarAbierto] = useState(false);
  const [eliminandoCita, setEliminandoCita] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null);
  const [pasoVerbalizacionPanel, setPasoVerbalizacionPanel] = useState<number>(1);
  const [ideaSorpresaPanel1, setIdeaSorpresaPanel1] = useState<string | null>(null);
  const [ideaSorpresaPanel2, setIdeaSorpresaPanel2] = useState<string | null>(null);
  const [sacudirSorpresaPanel1, setSacudirSorpresaPanel1] = useState(false);
  const [mostrarAgendarDiagnostica, setMostrarAgendarDiagnostica] =
    useState(false);
  const [fechaDiagnostica, setFechaDiagnostica] = useState(() =>
    fechaSugeridaDiagnostica(),
  );
  const [estadoDiagnostica, setEstadoDiagnostica] = useState<
    'Pendiente' | 'Confirmada'
  >('Pendiente');
  const [agendandoDiagnostica, setAgendandoDiagnostica] = useState(false);
  const [sesionDiagnosticaCreada, setSesionDiagnosticaCreada] = useState<{
    ID_sesion: string;
    Codigo_cita: string;
    Fecha_sesión: string;
  } | null>(null);
  const [errorDiagnostica, setErrorDiagnostica] = useState<string | null>(null);
  const [avisoMigracionSesion, setAvisoMigracionSesion] = useState<{
    metodo: 'extraida' | 'vacia_pendiente' | 'sin_permisos';
    mensaje: string;
  } | null>(null);
  const [motivoCambioFecha, setMotivoCambioFecha] = useState('');
  const [estadoPendienteCambio, setEstadoPendienteCambio] = useState<string | null>(
    null,
  );
  const [motivoCambioEstado, setMotivoCambioEstado] = useState('');
  const [logsSesion, setLogsSesion] = useState<SesionLogEntry[]>([]);
  const [cargandoLogs, setCargandoLogs] = useState(false);
  const [errorLogs, setErrorLogs] = useState<string | null>(null);
  const [recargaLogsTick, setRecargaLogsTick] = useState(0);
  const [resaltarRecomendaciones, setResaltarRecomendaciones] = useState(false);
  const [tutorialSesionAbierto, setTutorialSesionAbierto] = useState(false);
  const [mostrarVerbalizacionManual, setMostrarVerbalizacionManual] =
    useState(false);
  const [mostrarBloquesVManual, setMostrarBloquesVManual] = useState(false);
  const [nuevoMaterialItemId, setNuevoMaterialItemId] = useState('');
  const [nuevoMaterialCantidad, setNuevoMaterialCantidad] = useState('1');
  const [avisoMaterialUsado, setAvisoMaterialUsado] = useState<{
    tipo: 'ok' | 'info' | 'error';
    texto: string;
  } | null>(null);
  const inputIntento1PanelRef = useRef<HTMLInputElement | null>(null);
  const inputIntento2PanelRef = useRef<HTMLInputElement | null>(null);
  const recomendacionesRef = useRef<HTMLElement | null>(null);
  const estadoSeccionRef = useRef<HTMLElement | null>(null);
  const ritualSeccionRef = useRef<HTMLFormElement | null>(null);
  const bloquesVSeccionRef = useRef<HTMLDivElement | null>(null);
  const verbalizacionSeccionRef = useRef<HTMLDivElement | null>(null);
  const presupuestoSeccionRef = useRef<HTMLDivElement | null>(null);
  const onRecomendacionesAbiertasRef = useRef(onRecomendacionesAbiertas);
  onRecomendacionesAbiertasRef.current = onRecomendacionesAbiertas;
  const onSeccionEnfoqueAplicadaRef = useRef(onSeccionEnfoqueAplicada);
  onSeccionEnfoqueAplicadaRef.current = onSeccionEnfoqueAplicada;
  const sesionesMigradasEnVistaRef = useRef<Record<string, boolean>>({});

  // INV.7 — Pricing real (lectura puntual al abrir la sesión, sin listeners en tiempo real)
  const [horasEstimadasInput, setHorasEstimadasInput] = useState<string>(() =>
    typeof sesion?.Horas_estimadas === 'number' &&
    Number.isFinite(sesion.Horas_estimadas)
      ? String(sesion.Horas_estimadas)
      : '',
  );
  const [pricingParams, setPricingParams] = useState<ParametrosEstudio | null>(
    null,
  );
  const [pricingParamsExiste, setPricingParamsExiste] = useState(false);
  const [pricingItems, setPricingItems] = useState<InventarioItem[]>([]);
  const [pricingRecetas, setPricingRecetas] = useState<RecetaInventario[]>([]);
  const [cargandoPricing, setCargandoPricing] = useState(false);
  const [pricingCargado, setPricingCargado] = useState(false);
  const [errorPricing, setErrorPricing] = useState<string | null>(null);
  const pricingReqIdRef = useRef(0);

  const cargarDatosPricing = useCallback(async () => {
    const reqId = ++pricingReqIdRef.current;
    setCargandoPricing(true);
    setErrorPricing(null);
    try {
      const [paramsRes, itemsRes, recetasRes] = await Promise.all([
        obtenerParametrosEstudio(),
        obtenerItemsInventarioUnaVez(),
        obtenerRecetasInventarioUnaVez(),
      ]);
      if (reqId !== pricingReqIdRef.current) return;
      setPricingParams(paramsRes.parametros);
      setPricingParamsExiste(paramsRes.existeEnDb);
      setPricingItems(itemsRes);
      setPricingRecetas(recetasRes);
      setPricingCargado(true);
    } catch {
      if (reqId !== pricingReqIdRef.current) return;
      setErrorPricing(
        'No pudimos cargar los datos de inventario para calcular el precio sugerido.',
      );
    } finally {
      if (reqId === pricingReqIdRef.current) {
        setCargandoPricing(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!sesion?.ID_sesion) return;
    void cargarDatosPricing();
    return () => {
      pricingReqIdRef.current += 1;
    };
  }, [sesion?.ID_sesion, cargarDatosPricing]);

  useEffect(() => {
    setForm(sesion);
  }, [sesion]);

  useEffect(() => {
    setHorasEstimadasInput(
      typeof sesion?.Horas_estimadas === 'number' &&
        Number.isFinite(sesion.Horas_estimadas)
        ? String(sesion.Horas_estimadas)
        : '',
    );
  }, [sesion?.ID_sesion, sesion?.Horas_estimadas]);

  const indicePricing = useMemo(
    () => indexarInventarioParaPricing(pricingItems, pricingRecetas),
    [pricingItems, pricingRecetas],
  );

  const pricingSesion = useMemo(() => {
    if (!form || !pricingCargado) return null;
    return calcularPricingSesion({
      estilo: form.Estilo,
      horasEstimadas: form.Horas_estimadas,
      montoAcordado: form.Monto_acordado,
      monedaSesion: form.Moneda,
      parametros: pricingParams,
      parametrosExiste: pricingParamsExiste,
      indice: indicePricing,
    });
  }, [
    form,
    pricingCargado,
    pricingParams,
    pricingParamsExiste,
    indicePricing,
  ]);

  // INV.8 — Movimientos de inventario vinculados a la sesión y aviso de descuento al finalizar
  const [movimientosSesion, setMovimientosSesion] = useState<
    MovimientoInventario[]
  >([]);
  const [cargandoMovimientosSesion, setCargandoMovimientosSesion] =
    useState(false);
  const [errorMovimientosSesion, setErrorMovimientosSesion] = useState<
    string | null
  >(null);
  const [resultadoDescuento, setResultadoDescuento] =
    useState<ResultadoDescuentoInventarioSesion | null>(null);
  const movsSesionReqIdRef = useRef(0);
  const descontandoRef = useRef(false);

  const cargarMovimientosSesion = useCallback(async (sesionId: string) => {
    const reqId = ++movsSesionReqIdRef.current;
    setCargandoMovimientosSesion(true);
    setErrorMovimientosSesion(null);
    try {
      const lista = await obtenerMovimientosPorSesion(sesionId);
      if (reqId !== movsSesionReqIdRef.current) return;
      setMovimientosSesion(lista);
    } catch {
      if (reqId !== movsSesionReqIdRef.current) return;
      setErrorMovimientosSesion(
        'No pudimos cargar el material descontado de esta sesión.',
      );
    } finally {
      if (reqId === movsSesionReqIdRef.current) {
        setCargandoMovimientosSesion(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!sesion?.ID_sesion) {
      setMovimientosSesion([]);
      return;
    }
    void cargarMovimientosSesion(sesion.ID_sesion);
    return () => {
      movsSesionReqIdRef.current += 1;
    };
  }, [sesion?.ID_sesion, cargarMovimientosSesion]);

  const salidasSesion = useMemo(
    () => movimientosSesion.filter((m) => m.Tipo === 'Salida'),
    [movimientosSesion],
  );

  useEffect(() => {
    setGuardadoOk(false);
    setAvisoCorreo(null);
    setAvisoCalendar(null);
    setAvisoRecordatorio48h(null);
    setEnviandoRecordatorio48h(false);
    setAvisoWhatsApp(null);
    setUltimoEstadoCambiado(null);
    setGrupoDineroAbierto(true);
    setGrupoSeguimientoAbierto(true);
    setGrupoHistorialAbierto(false);
    setError(null);
    setRitualAbierto(false);
    setCodigoCopiado(false);
    setCondicionesCopiadas(false);
    setMensajeArquetipoCopiado(false);
    setAvisoEnvioCedula(null);
    setModalEliminarAbierto(false);
    setErrorEliminar(null);
    setPasoVerbalizacionPanel(1);
    setIdeaSorpresaPanel1(null);
    setIdeaSorpresaPanel2(null);
    setMostrarAgendarDiagnostica(false);
    setFechaDiagnostica(fechaSugeridaDiagnostica());
    setEstadoDiagnostica('Pendiente');
    setAgendandoDiagnostica(false);
    setSesionDiagnosticaCreada(null);
    setErrorDiagnostica(null);
    setAvisoMigracionSesion(null);
    setMotivoCambioFecha('');
    setEstadoPendienteCambio(null);
    setMotivoCambioEstado('');
    setResaltarRecomendaciones(false);
    setResultadoDescuento(null);
    setMostrarVerbalizacionManual(false);
    setMostrarBloquesVManual(false);
    setNuevoMaterialItemId('');
    setNuevoMaterialCantidad('1');
    setAvisoMaterialUsado(null);
  }, [sesion?.ID_sesion]);

  const tieneForm = Boolean(form);
  useEffect(() => {
    if (!abrirRecomendacionesInicial || !tieneForm) return;
    let frameId = 0;
    frameId = window.requestAnimationFrame(() => {
      const seccion = recomendacionesRef.current;
      if (!seccion) return;
      seccion.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      seccion.focus({ preventScroll: true });
      setResaltarRecomendaciones(true);
      onRecomendacionesAbiertasRef.current?.();
    });
    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [abrirRecomendacionesInicial, tieneForm, sesion?.ID_sesion, reducedMotion]);

  useEffect(() => {
    if (!seccionEnfoqueInicial || !tieneForm) return;
    if (seccionEnfoqueInicial === 'verbalizacion') {
      setMostrarVerbalizacionManual(true);
    } else if (seccionEnfoqueInicial === 'bloques-v') {
      setMostrarBloquesVManual(true);
    } else if (seccionEnfoqueInicial === 'presupuesto') {
      setGrupoDineroAbierto(true);
    }
    const timer = window.setTimeout(() => {
      const target =
        seccionEnfoqueInicial === 'estado'
          ? estadoSeccionRef.current
          : seccionEnfoqueInicial === 'ritual'
            ? ritualSeccionRef.current
            : seccionEnfoqueInicial === 'bloques-v'
              ? bloquesVSeccionRef.current ?? ritualSeccionRef.current
              : seccionEnfoqueInicial === 'verbalizacion'
                ? verbalizacionSeccionRef.current ?? ritualSeccionRef.current
                : presupuestoSeccionRef.current;
      target?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      onSeccionEnfoqueAplicadaRef.current?.();
    }, 80);
    return () => window.clearTimeout(timer);
  }, [seccionEnfoqueInicial, tieneForm, sesion?.ID_sesion, reducedMotion]);

  useEffect(() => {
    if (!resaltarRecomendaciones) return;
    const timer = window.setTimeout(() => {
      setResaltarRecomendaciones(false);
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [resaltarRecomendaciones]);

  useEffect(() => {
    const sesionId = sesion?.ID_sesion;
    if (!sesionId || !esDueno) {
      setLogsSesion([]);
      setErrorLogs(null);
      setCargandoLogs(false);
      return;
    }
    let cancelado = false;
    setCargandoLogs(true);
    setErrorLogs(null);
    void obtenerLogsSesion(sesionId, 50)
      .then((items) => {
        if (!cancelado) setLogsSesion(items);
      })
      .catch((err) => {
        if (cancelado) return;
        let msg = 'No se pudo cargar el historial de cambios.';
        if (err instanceof Error && err.message.startsWith('{')) {
          try {
            const parsed = JSON.parse(err.message) as { error?: string };
            msg = parsed.error || msg;
          } catch {
            // conservar fallback
          }
        } else if (err instanceof Error && err.message) {
          msg = err.message;
        }
        setErrorLogs(msg);
      })
      .finally(() => {
        if (!cancelado) setCargandoLogs(false);
      });

    return () => {
      cancelado = true;
    };
  }, [sesion?.ID_sesion, recargaLogsTick, esDueno]);

  useEffect(() => {
    if (!esDueno) return;
    if (!sesion?.ID_sesion) return;
    if (sesionesMigradasEnVistaRef.current[sesion.ID_sesion]) return;
    if (!sesionRequiereMigracionCamposLimpios(sesion)) return;

    let cancelado = false;
    sesionesMigradasEnVistaRef.current[sesion.ID_sesion] = true;
    void migrarSesionAlLeer(sesion)
      .then((res) => {
        if (cancelado) return;
        if (res.migrada) {
          setForm(res.sesion);
        }
        if (res.mensaje && res.metodo !== 'ya_migrada') {
          setAvisoMigracionSesion({
            metodo: res.metodo,
            mensaje: res.mensaje,
          });
        }
      })
      .catch(() => {
        if (cancelado) return;
        sesionesMigradasEnVistaRef.current[sesion.ID_sesion] = false;
      });

    return () => {
      cancelado = true;
    };
  }, [sesion, esDueno]);

  const clienteVinculado = useMemo(() => {
    if (!sesion) return null;
    const base =
      clientes.find(
        (c) =>
          c.ID_cliente === sesion.Cliente_ID ||
          c.Correo.toLowerCase() === sesion.Correo_cliente.toLowerCase(),
      ) ?? null;
    if (
      clienteOverrideConsulta &&
      base &&
      clienteOverrideConsulta.ID_cliente === base.ID_cliente
    ) {
      return { ...base, ...clienteOverrideConsulta };
    }
    return base ?? clienteOverrideConsulta;
  }, [sesion, clientes, clienteOverrideConsulta]);

  const handleGuardarConsultaPresencial = async (
    payload: PayloadConsultaPresencial,
  ) => {
    if (!form || !clienteVinculado) return;
    setGuardandoConsulta(true);
    setAvisoDocumentos(null);
    try {
      await guardarDocumentosConsulta({
        clienteId: clienteVinculado.ID_cliente,
        sesionId: form.ID_sesion,
        clientePatch: payload.clientePatch,
        sesionPatch: payload.sesionPatch,
      });
      setClienteOverrideConsulta({
        ...clienteVinculado,
        ...payload.clientePatch,
      });
      setForm((prev) =>
        prev
          ? {
              ...prev,
              ...payload.sesionPatch,
            }
          : prev,
      );
      setModalConsultaAbierto(false);
      setAvisoDocumentos({
        tipo: 'ok',
        mensaje: 'Datos de consulta, fotos de cédula y firmas guardados.',
      });
    } finally {
      setGuardandoConsulta(false);
    }
  };

  const handleActualizarFotoCedulaRapida = async (
    lado: 'frontal' | 'trasera',
    dataUrl: string,
  ) => {
    if (!clienteVinculado) return;
    setAvisoDocumentos(null);
    try {
      await guardarFotoCedulaCliente(clienteVinculado.ID_cliente, lado, dataUrl);
      setClienteOverrideConsulta({
        ...clienteVinculado,
        ...(lado === 'frontal'
          ? { Foto_cedula_frontal: dataUrl }
          : { Foto_cedula_trasera: dataUrl }),
      });
      setAvisoDocumentos({
        tipo: 'ok',
        mensaje:
          dataUrl
            ? `Foto de cédula (${lado}) guardada.`
            : `Foto de cédula (${lado}) eliminada.`,
      });
    } catch (err) {
      setAvisoDocumentos({
        tipo: 'error',
        mensaje:
          err instanceof Error
            ? err.message
            : 'No se pudo guardar la foto de cédula.',
      });
    }
  };

  const handleGuardarFirmaTatuador = async (dataUrl: string) => {
    if (!form) return;
    setGuardandoFirmaAutor(true);
    setAvisoDocumentos(null);
    try {
      await guardarFirmaTatuadorSesion(form.ID_sesion, dataUrl);
      setForm((prev) => (prev ? { ...prev, Firma_tatuador: dataUrl } : prev));
      setEditandoFirmaAutor(false);
      setAvisoDocumentos({
        tipo: 'ok',
        mensaje: dataUrl
          ? 'Firma del tatuador guardada y vinculada a la Cédula de Autor.'
          : 'Firma del tatuador eliminada.',
      });
    } catch (err) {
      setAvisoDocumentos({
        tipo: 'error',
        mensaje:
          err instanceof Error
            ? err.message
            : 'No se pudo guardar la firma del tatuador.',
      });
    } finally {
      setGuardandoFirmaAutor(false);
    }
  };

  if (!sesion || !form) {
    return (
      <div className="dinky-paper-sheet p-10 text-center">
        <BinderClip />
        <p className="text-sm text-[#55534D]">
          Selecciona una sesión desde el historial o desde la ficha de un cliente para ver su diagnóstico completo y Cédula de Autor.
        </p>
      </div>
    );
  }

  const ejecutarDescuentoSiFinalizo = async (
    sesionId: string,
    estilo: string,
  ) => {
    if (descontandoRef.current) return;
    descontandoRef.current = true;
    try {
      const res = await descontarInventarioPorSesionFinalizada({
        sesionId,
        estilo,
      });
      setResultadoDescuento(res);
      if (res.descontados.length > 0 || res.estado === 'ya_descontado') {
        await cargarMovimientosSesion(sesionId);
      }
    } catch {
      setResultadoDescuento({
        estado: 'error',
        estilo: (estilo ?? '').trim(),
        descontados: [],
        insuficientes: [],
        errores: [
          'La sesión se guardó como Finalizada, pero no pudimos descontar el inventario automáticamente. Revisa tu conexión o registra las salidas manualmente.',
        ],
      });
    } finally {
      descontandoRef.current = false;
    }
  };

  const evaluarSyncCalendarTrasGuardado = (
    sesionPrevia: Sesion,
    sesionActualizada: Sesion,
  ) => {
    if (!onSolicitarSyncGoogleCalendar) return;
    const eventId = (
      sesionPrevia.Google_calendar_event_id ??
      sesionActualizada.Google_calendar_event_id ??
      ''
    ).trim();
    const estadoPrevio = (sesionPrevia.Estado || '').trim();
    const estadoNuevo = (sesionActualizada.Estado || '').trim();
    const sesionConId: Sesion = eventId
      ? { ...sesionActualizada, Google_calendar_event_id: eventId }
      : sesionActualizada;
    const horasEstandar = pricingParams?.Horas_sesion_estandar;

    if (estadoPrevio !== 'Cancelada' && estadoNuevo === 'Cancelada') {
      if (!eventId) return;
      const res = onSolicitarSyncGoogleCalendar({
        tipo: 'eliminar',
        sesion: sesionConId,
        cliente: clienteVinculado,
        horasEstandar,
        onResultado: (r) => setAvisoCalendar(r),
      });
      if (res) setAvisoCalendar(res);
      return;
    }

    if (estadoPrevio !== 'Confirmada' && estadoNuevo === 'Confirmada') {
      const res = onSolicitarSyncGoogleCalendar({
        tipo: eventId ? 'actualizar' : 'crear',
        sesion: sesionConId,
        cliente: clienteVinculado,
        horasEstandar,
        ...(eventId
          ? { fechaAnteriorTexto: formatearResumenHorarioSesion(sesionPrevia) }
          : {}),
        onResultado: (r) => setAvisoCalendar(r),
      });
      if (res) setAvisoCalendar(res);
      return;
    }

    if (!eventId || estadoNuevo === 'Cancelada') return;

    const fechaPrev = (sesionPrevia.Fecha_sesión || '').trim();
    const fechaNueva = (sesionConId.Fecha_sesión || '').trim();
    const horaPrevRaw = extraerHoraDeSesion(sesionPrevia);
    const horaNuevaRaw = extraerHoraDeSesion(sesionConId);
    const horaPrev = horaPrevRaw === 'Sin hora' ? '' : horaPrevRaw;
    const horaNueva = horaNuevaRaw === 'Sin hora' ? '' : horaNuevaRaw;
    const durPrev =
      typeof sesionPrevia.Duracion_estimada === 'number' &&
      sesionPrevia.Duracion_estimada > 0
        ? Math.round(sesionPrevia.Duracion_estimada)
        : null;
    const durNueva =
      typeof sesionConId.Duracion_estimada === 'number' &&
      sesionConId.Duracion_estimada > 0
        ? Math.round(sesionConId.Duracion_estimada)
        : null;
    const horasPrev =
      typeof sesionPrevia.Horas_estimadas === 'number' &&
      sesionPrevia.Horas_estimadas > 0
        ? sesionPrevia.Horas_estimadas
        : null;
    const horasNueva =
      typeof sesionConId.Horas_estimadas === 'number' &&
      sesionConId.Horas_estimadas > 0
        ? sesionConId.Horas_estimadas
        : null;
    const cambioHorario =
      fechaPrev !== fechaNueva ||
      horaPrev !== horaNueva ||
      durPrev !== durNueva ||
      (durPrev === null && durNueva === null && horasPrev !== horasNueva);

    if (cambioHorario) {
      const res = onSolicitarSyncGoogleCalendar({
        tipo: 'actualizar',
        sesion: sesionConId,
        cliente: clienteVinculado,
        horasEstandar,
        fechaAnteriorTexto: formatearResumenHorarioSesion(sesionPrevia),
        onResultado: (r) => setAvisoCalendar(r),
      });
      if (res) setAvisoCalendar(res);
    }
  };

  const guardarSesionCompleta = async (
    sesionAGuardar: Sesion,
    motivoOpcional?: string,
  ): Promise<boolean> => {
    setGuardando(true);
    setGuardadoOk(false);
    setAvisoCorreo(null);
    setAvisoCalendar(null);
    setError(null);
    const sesionPrevia: Sesion = {
      ...sesion,
      Google_calendar_event_id: (
        sesion.Google_calendar_event_id ??
        form.Google_calendar_event_id ??
        ''
      ).trim(),
    };
    const estadoAnteriorLimpio = (sesion.Estado || '').trim();
    const estadoNuevoSolicitado = (sesionAGuardar.Estado || '').trim();
    const cambioFecha =
      (sesion.Fecha_sesión || '').trim() !==
      (sesionAGuardar.Fecha_sesión || '').trim();
    const cambioEstado = estadoAnteriorLimpio !== estadoNuevoSolicitado;
    try {
      const actualizada = await actualizarSesion(sesionAGuardar, {
        estadoAnterior: sesion.Estado,
        fechaAnterior: sesion.Fecha_sesión,
        motivoCambio:
          motivoOpcional !== undefined ? motivoOpcional : motivoCambioFecha,
        nombreCliente: clienteVinculado?.Nombre,
        onNotificacion: (res) => setAvisoCorreo(res),
      });
      const actualizadaConEventId: Sesion = sesionPrevia.Google_calendar_event_id
        ? {
            ...actualizada,
            Google_calendar_event_id: sesionPrevia.Google_calendar_event_id,
          }
        : actualizada;
      setForm(actualizadaConEventId);
      setGuardadoOk(true);
      if (cambioFecha) setMotivoCambioFecha('');
      if (cambioFecha || cambioEstado) {
        setRecargaLogsTick((t) => t + 1);
      }
      if (
        estadoAnteriorLimpio !== 'Finalizada' &&
        (actualizadaConEventId.Estado || '').trim() === 'Finalizada'
      ) {
        await ejecutarDescuentoSiFinalizo(
          actualizadaConEventId.ID_sesion,
          actualizadaConEventId.Estilo,
        );
      }
      evaluarSyncCalendarTrasGuardado(sesionPrevia, actualizadaConEventId);
      return true;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudieron guardar los cambios.',
      );
      return false;
    } finally {
      setGuardando(false);
    }
  };

  const handleGuardarCambios = async (e: React.FormEvent) => {
    e.preventDefault();
    await guardarSesionCompleta(form);
  };

  const handleGuardarRitualBloqueV = async (valores: ValoresBloqueV) => {
    const sesionConBloqueV: Sesion = {
      ...form,
      Detalle_V: valores.Detalle_V,
      Origen_V: valores.Origen_V,
      Transformación_V: valores.Transformación_V,
      Nombre_V: valores.Nombre_V,
    };

    const sesionPrevia: Sesion = {
      ...sesion,
      Google_calendar_event_id: (
        sesion.Google_calendar_event_id ??
        form.Google_calendar_event_id ??
        ''
      ).trim(),
    };
    const estadoAnteriorLimpio = (sesion.Estado || '').trim();
    const cambioFechaOEstado =
      (sesion.Fecha_sesión || '').trim() !==
        (sesionConBloqueV.Fecha_sesión || '').trim() ||
      estadoAnteriorLimpio !== (sesionConBloqueV.Estado || '').trim();

    setGuardando(true);
    setGuardadoOk(false);
    setAvisoCorreo(null);
    setAvisoCalendar(null);
    setError(null);
    try {
      const actualizada = await actualizarSesion(sesionConBloqueV, {
        estadoAnterior: sesion.Estado,
        fechaAnterior: sesion.Fecha_sesión,
        motivoCambio: motivoCambioFecha,
        nombreCliente: clienteVinculado?.Nombre,
        onNotificacion: (res) => setAvisoCorreo(res),
      });
      const actualizadaConEventId: Sesion = sesionPrevia.Google_calendar_event_id
        ? {
            ...actualizada,
            Google_calendar_event_id: sesionPrevia.Google_calendar_event_id,
          }
        : actualizada;
      setForm(actualizadaConEventId);
      setGuardadoOk(true);
      setRitualAbierto(false);
      if (cambioFechaOEstado) {
        setMotivoCambioFecha('');
        setRecargaLogsTick((t) => t + 1);
      }
      if (
        estadoAnteriorLimpio !== 'Finalizada' &&
        (actualizadaConEventId.Estado || '').trim() === 'Finalizada'
      ) {
        await ejecutarDescuentoSiFinalizo(
          actualizadaConEventId.ID_sesion,
          actualizadaConEventId.Estilo,
        );
      }
      evaluarSyncCalendarTrasGuardado(sesionPrevia, actualizadaConEventId);
    } finally {
      setGuardando(false);
    }
  };

  const handleCambioEstado = (nuevoEstado: string) => {
    if (nuevoEstado === form.Estado) {
      setEstadoPendienteCambio(null);
      setMotivoCambioEstado('');
      return;
    }
    setEstadoPendienteCambio(nuevoEstado);
    setMotivoCambioEstado('');
  };

  const handleConfirmarCambioEstado = async () => {
    if (!estadoPendienteCambio) return;
    const estadoPrevio = form.Estado;
    const actualizada = {
      ...form,
      Estado: estadoPendienteCambio,
    };
    setForm(actualizada);
    const ok = await guardarSesionCompleta(actualizada, motivoCambioEstado);
    if (ok) {
      setUltimoEstadoCambiado(estadoPendienteCambio);
      setAvisoWhatsApp(null);
      setEstadoPendienteCambio(null);
      setMotivoCambioEstado('');
    } else {
      setForm((prev) => (prev ? { ...prev, Estado: estadoPrevio } : prev));
    }
  };

  const historialEstados: HistorialEstadoItem[] = Array.isArray(
    form.Historial_estados,
  )
    ? form.Historial_estados
    : [];
  const esNoDefinido = form.Arquetipo === 'No definido' || !form.Arquetipo;
  const pendienteAnalizarBloqueV = sesionTieneArquetipoPendienteDeAnalizar(form);
  const analisisPresupuesto = obtenerAnalisisPresupuestoDeSesion({
    analisisPresupuesto: form.Analisis_presupuesto,
    presupuestoCliente: form.Presupuesto_cliente,
    presupuestoArquetipo: form.Presupuesto_estimado,
    notasCliente: clienteVinculado?.Notas,
  });
  const comparacionTresVias = calcularComparacionTresVias({
    presupuestoCliente: form.Presupuesto_cliente,
    presupuestoArquetipo: form.Presupuesto_estimado,
    analisisPresupuesto: form.Analisis_presupuesto,
    notasCliente: clienteVinculado?.Notas,
    pricing: pricingSesion,
  });
  const esTatuadorAutenticado = Boolean(esDueno && auth.currentUser?.emailVerified);

  const handleEnviarRecordatorioAhora = async () => {
    setEnviandoRecordatorio48h(true);
    setAvisoRecordatorio48h(null);
    try {
      const res = await enviarOProgramarRecordatorio48h(form, {
        nombreCliente: clienteVinculado?.Nombre,
        enviarAhora: true,
      });
      setForm((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          ...(res.estadoActualizado
            ? { Recordatorio_48h_estado: res.estadoActualizado }
            : {}),
          ...(res.paraIso ? { Recordatorio_48h_para: res.paraIso } : {}),
          ...(res.enviadoAt
            ? { Recordatorio_48h_enviado_at: res.enviadoAt }
            : {}),
        };
      });
      setAvisoRecordatorio48h({
        tipo:
          res.enviado || res.programado
            ? 'ok'
            : res.motivo === 'FUERA_VENTANA_72H'
              ? 'info'
              : 'error',
        texto: res.mensaje,
      });
    } catch (err) {
      setAvisoRecordatorio48h({
        tipo: 'error',
        texto:
          err instanceof Error
            ? err.message
            : 'No pudimos enviar el recordatorio por correo.',
      });
    } finally {
      setEnviandoRecordatorio48h(false);
    }
  };
  const codigoCitaActual = (form.Codigo_cita || codigoCita || '').trim();
  const codigoCitaMostrar = codigoCitaActual || 'Sin código';
  const verbalizacion = extraerVerbalizacion(form.Notas_sesión);
  const clienteHizoRitual = Boolean(
    (form.Bloque_I ?? '').trim() ||
      (form.Bloque_II ?? '').trim() ||
      (form.Bloque_III ?? '').trim() ||
      (form.Bloque_IV ?? '').trim(),
  );
  const verbalizacionCompleta = Boolean(
    verbalizacion.Intento_1.trim() ||
      verbalizacion.Intento_2.trim() ||
      verbalizacion.Intento_3.trim() ||
      verbalizacion.Sintesis_figura.trim() ||
      verbalizacion.Observaciones_verbalizacion.trim(),
  );
  const bloquesVCompletos = Boolean(
    (form.Detalle_V ?? '').trim() &&
      (form.Origen_V ?? '').trim() &&
      (form.Transformación_V ?? '').trim() &&
      (form.Nombre_V ?? '').trim(),
  );
  const mostrarSeccionBloquesV =
    clienteHizoRitual && (bloquesVCompletos || mostrarBloquesVManual);
  const mostrarSeccionVerbalizacion =
    clienteHizoRitual && (verbalizacionCompleta || mostrarVerbalizacionManual);

  const listaMaterialUsado: MaterialUsadoItem[] = Array.isArray(
    form.Material_usado,
  )
    ? form.Material_usado
    : [];

  const handleAgregarMaterialUsado = () => {
    setAvisoMaterialUsado(null);
    if (!nuevoMaterialItemId) {
      setAvisoMaterialUsado({
        tipo: 'error',
        texto: 'Selecciona un ítem de inventario para agregar.',
      });
      return;
    }
    const cantNum = Number(nuevoMaterialCantidad.replace(',', '.'));
    if (
      !Number.isFinite(cantNum) ||
      cantNum <= 0 ||
      cantNum > BLUEPRINT_LIMITS.sesion.maxMaterialUsadoCantidad
    ) {
      setAvisoMaterialUsado({
        tipo: 'error',
        texto: 'Ingresa una cantidad válida mayor a 0.',
      });
      return;
    }
    if (listaMaterialUsado.length >= BLUEPRINT_LIMITS.sesion.maxMaterialUsadoItems) {
      setAvisoMaterialUsado({
        tipo: 'error',
        texto: `Solo se pueden registrar hasta ${BLUEPRINT_LIMITS.sesion.maxMaterialUsadoItems} ítems por sesión.`,
      });
      return;
    }
    const item = pricingItems.find((it) => it.ID_item === nuevoMaterialItemId);
    if (!item) {
      setAvisoMaterialUsado({
        tipo: 'error',
        texto: 'No se encontró el ítem seleccionado en inventario.',
      });
      return;
    }
    const redondeado = Math.round(cantNum * 1000) / 1000;
    const existenteIdx = listaMaterialUsado.findIndex(
      (m) => m.item_id === item.ID_item,
    );
    const siguiente: MaterialUsadoItem[] =
      existenteIdx >= 0
        ? listaMaterialUsado.map((m, idx) =>
            idx === existenteIdx
              ? {
                  ...m,
                  cantidad:
                    Math.round((m.cantidad + redondeado) * 1000) / 1000,
                }
              : m,
          )
        : [
            ...listaMaterialUsado,
            {
              item_id: item.ID_item,
              cantidad: redondeado,
              unidad: item.Unidad,
            },
          ];
    setForm({ ...form, Material_usado: siguiente });
    setNuevoMaterialItemId('');
    setNuevoMaterialCantidad('1');
    setAvisoMaterialUsado({
      tipo: 'ok',
      texto: `Agregado «${item.Nombre}». Pulsa «Guardar y recalcular» para guardar en la sesión.`,
    });
  };

  const handleActualizarCantidadMaterial = (idx: number, raw: string) => {
    const val = Number(raw.replace(',', '.'));
    if (
      !Number.isFinite(val) ||
      val < 0 ||
      val > BLUEPRINT_LIMITS.sesion.maxMaterialUsadoCantidad
    ) {
      return;
    }
    const siguiente = listaMaterialUsado.map((m, i) =>
      i === idx ? { ...m, cantidad: Math.round(val * 1000) / 1000 } : m,
    );
    setForm({ ...form, Material_usado: siguiente });
  };

  const handleEliminarMaterialUsado = (idx: number) => {
    setForm({
      ...form,
      Material_usado: listaMaterialUsado.filter((_, i) => i !== idx),
    });
  };

  const handlePrellenarMaterialDesdeReceta = () => {
    setAvisoMaterialUsado(null);
    const estiloClave = (form.Estilo ?? '').trim().toLowerCase();
    if (!estiloClave) {
      setAvisoMaterialUsado({
        tipo: 'info',
        texto: 'Esta sesión no tiene un estilo definido para buscar su receta.',
      });
      return;
    }
    const recetasEstilo = pricingRecetas.filter(
      (r) => (r.Estilo ?? '').trim().toLowerCase() === estiloClave,
    );
    if (recetasEstilo.length === 0) {
      setAvisoMaterialUsado({
        tipo: 'info',
        texto: `No hay recetas configuradas para el estilo «${form.Estilo}». Puedes agregar los ítems manualmente.`,
      });
      return;
    }
    const mapaItems = new Map(pricingItems.map((it) => [it.ID_item, it]));
    const prellenado: MaterialUsadoItem[] = recetasEstilo
      .slice(0, BLUEPRINT_LIMITS.sesion.maxMaterialUsadoItems)
      .map((r) => ({
        item_id: r.Item_ID,
        cantidad: Number.isFinite(r.Cantidad_necesaria)
          ? r.Cantidad_necesaria
          : 0,
        unidad: r.Unidad || mapaItems.get(r.Item_ID)?.Unidad || 'Unidad',
      }));
    setForm({ ...form, Material_usado: prellenado });
    setAvisoMaterialUsado({
      tipo: 'ok',
      texto: `Se cargaron ${prellenado.length} ítems de la receta de «${form.Estilo}». Revísalos o ajústalos antes de guardar.`,
    });
  };
  const origenesRitual: OrigenesRitual = verbalizacion.Origenes ?? {};
  const hayOrigenes = tieneOrigenesRegistrados(origenesRitual);
  const calidadResultado: MarcaCalidadRitual | '' =
    verbalizacion.Calidad_resultado ||
    (hayOrigenes
      ? calcularCalidadResultadoRitual({
          origenes: origenesRitual,
          intento1: verbalizacion.Intento_1,
          intento2: verbalizacion.Intento_2,
          categoria: verbalizacion.Categoria,
        })
      : '');

  const tonoCalidadResultado =
    calidadResultado === 'Resultado sólido'
      ? 'ok'
      : calidadResultado === 'Resultado con apoyo'
        ? 'cobre'
        : 'alerta';

  const guiaPreparacionConsulta =
    calidadResultado === 'Resultado sólido'
      ? 'Respuestas consistentes; enfoca la consulta en afinar composición y zona.'
      : calidadResultado === 'Resultado con apoyo'
        ? 'Usó apoyos o sugerencias; valida que la figura elegida realmente resuene.'
        : calidadResultado === 'Resultado a validar en consulta'
          ? 'Hubo respuestas al azar o indefinidas; repasa los bloques y verbalización desde cero en consulta.'
          : '';

  const formatearOrigenEtiqueta = (
    origen?: OrigenRespuestaRitual | '',
  ): string => {
    if (!origen) return '';
    if (origen === 'Recomendada') return 'Recomendada (Sorpréndeme)';
    if (origen === 'Guiada') return 'Guiada (Conector)';
    return origen;
  };

  const claseTextoOrigen = (origen?: OrigenRespuestaRitual | ''): string => {
    if (origen === 'Recomendada') return 'text-[#9E2A2B] font-semibold';
    if (origen === 'Guiada') return 'text-[#92400E] font-semibold';
    if (origen === 'Azar') return 'text-[#991B1B] font-semibold';
    if (origen === 'Original') return 'text-[#166534] font-semibold';
    return 'text-[#55534D] font-medium';
  };

  const actualizarCampoVerbalizacion = (
    parcial: Partial<VerbalizacionGuiada>,
    origenParcial?: Partial<OrigenesRitual>,
  ) => {
    const siguientesOrigenes: OrigenesRitual = {
      ...origenesRitual,
      ...origenParcial,
    };
    if (parcial.Categoria !== undefined && !origenParcial?.Categoria) {
      siguientesOrigenes.Categoria = parcial.Categoria ? 'Categoría' : '';
    }
    const siguienteI1 =
      parcial.Intento_1 !== undefined ? parcial.Intento_1 : verbalizacion.Intento_1;
    const siguienteI2 =
      parcial.Intento_2 !== undefined ? parcial.Intento_2 : verbalizacion.Intento_2;
    const siguienteCat =
      parcial.Categoria !== undefined ? parcial.Categoria : verbalizacion.Categoria;

    const siguienteCalidad =
      tieneOrigenesRegistrados(siguientesOrigenes) || calidadResultado
        ? calcularCalidadResultadoRitual({
            origenes: siguientesOrigenes,
            intento1: siguienteI1,
            intento2: siguienteI2,
            categoria: siguienteCat,
          })
        : '';

    const siguiente: VerbalizacionGuiada = {
      ...verbalizacion,
      ...parcial,
      Origenes: siguientesOrigenes,
      Calidad_resultado: siguienteCalidad,
    };
    setForm({
      ...form,
      Notas_sesión: actualizarVerbalizacionEnNotas(form.Notas_sesión, siguiente),
    });
  };
  const inconsistencia = evaluarInconsistenciaVerbalizacion({
    Bloque_I: form.Bloque_I,
    Bloque_II: form.Bloque_II,
    Bloque_III: form.Bloque_III,
    Bloque_IV: form.Bloque_IV,
    Arquetipo: form.Arquetipo,
    Consistencia: form.Consistencia,
    Nombre_V: form.Nombre_V,
    verbalizacion,
  });
  const fraseSecundaria = obtenerFraseSecundariaArquetipo(form.Arquetipo);
  const perfilArquetipoActual = !esNoDefinido
    ? obtenerPerfilArquetipo(form.Arquetipo)
    : null;
  const recomendacionConsulta = !esNoDefinido
    ? obtenerRecomendacionesArquetipo({
        arquetipo: form.Arquetipo,
        estilo: form.Estilo_recomendado || form.Estilo,
        tamano: form.Tamaño_recomendado || form.Tamaño,
        zona: form.Zona || form.Piezas?.[0]?.Zona,
        etapaEmocional: perfilArquetipoActual?.Etapa_proceso,
        figuraVerbalizada:
          form.Nombre_V ||
          verbalizacion.Sintesis_figura ||
          verbalizacion.Intento_1 ||
          verbalizacion.Intento_2,
      })
    : null;
  const piezasEditables: PiezaSesion[] =
    form.Piezas && form.Piezas.length > 0
      ? form.Piezas
      : [
          {
            Bloque_I: form.Bloque_I,
            Bloque_II: form.Bloque_II,
            Bloque_III: form.Bloque_III,
            Bloque_IV: form.Bloque_IV,
            Zona: form.Zona,
            Tamaño: form.Tamaño,
            Arquetipo: form.Arquetipo,
            Presupuesto_estimado: form.Presupuesto_estimado,
            Sesiones_recomendadas: form.Sesiones_recomendadas,
          },
        ];

  const diagQ2 = evaluarSesionDiagnosticaQ2({
    piezas: piezasEditables,
    tamano: form.Tamaño,
    tamanoRecomendado: form.Tamaño_recomendado,
    bloqueIII: form.Bloque_III,
    estiloRecomendado: form.Estilo_recomendado,
    estilo: form.Estilo,
    estiloDeseado: clienteVinculado?.Estilo_deseado,
    nivelDetalle: form.Nivel_detalle,
    nivelDetalleDeseado: clienteVinculado?.Nivel_detalle_deseado,
  });

  const consistenciaBaja =
    form.Consistencia === 'Baja' ||
    (typeof form.Consistencia_puntaje === 'number' &&
      form.Consistencia_puntaje <= 1);
  const requiereSesionDiagnostica =
    diagQ2.requiere ||
    esNoDefinido ||
    pendienteAnalizarBloqueV ||
    calidadResultado === 'Resultado a validar en consulta' ||
    consistenciaBaja ||
    inconsistencia.tipo !== 'ninguna';
  const motivoSesionDiagnostica = diagQ2.requiere
    ? diagQ2.motivo
    : esNoDefinido || pendienteAnalizarBloqueV
      ? 'Falta completar el ritual o los bloques V para cerrar el arquetipo.'
      : calidadResultado === 'Resultado a validar en consulta'
        ? 'Hubo respuestas indefinidas o al azar en el ritual.'
        : consistenciaBaja
          ? 'La consistencia del ritual resultó baja.'
          : inconsistencia.tipo !== 'ninguna'
            ? 'Existe discrepancia entre cartas, verbalización o consistencia.'
            : calidadResultado === 'Resultado con apoyo'
              ? 'Ritual consistente con apoyos; validar figura verbalizada en consulta.'
              : 'Ritual definido y consistente para avanzar directo al diseño.';

  type AlertaCriticaSesion = {
    id: string;
    titulo: string;
    detalle: string;
    tono: 'critico' | 'advertencia';
    icono:
      | 'alergias'
      | 'anticoagulantes'
      | 'menor'
      | 'complejidad'
      | 'presupuesto'
      | 'consistencia';
    irARecomendaciones?: boolean;
  };

  const alertasCriticas: AlertaCriticaSesion[] = [];
  const valoresSinAlergias = new Set([
    'ninguna',
    'ninguno',
    'ninguna conocida',
    'no',
    'n/a',
    'na',
    'sin alergias',
    'sin alergias declaradas',
    'no aplica',
    'no tengo',
    '-',
    '—',
  ]);
  const normalizarAlergia = (raw?: string | null) =>
    (raw ?? '').trim().replace(/\.+$/, '');
  const alergiaFicha = normalizarAlergia(clienteVinculado?.Alergias);
  const matchAlergiaNotas = (form.Notas_sesión ?? '').match(
    /(?:^|[\n|·])\s*Alergias:\s*([^\n|·]+)/i,
  );
  const alergiaNotas = normalizarAlergia(matchAlergiaNotas?.[1]);
  const alergiaDeclarada =
    alergiaFicha && !valoresSinAlergias.has(alergiaFicha.toLowerCase())
      ? alergiaFicha
      : alergiaNotas && !valoresSinAlergias.has(alergiaNotas.toLowerCase())
        ? alergiaNotas
        : '';
  if (alergiaDeclarada) {
    alertasCriticas.push({
      id: 'alergias',
      titulo: 'Alergias',
      detalle:
        alergiaDeclarada.length > 110
          ? `${alergiaDeclarada.slice(0, 107)}...`
          : alergiaDeclarada,
      tono: 'critico',
      icono: 'alergias',
    });
  }

  const notasCombinadasAlertas = `${clienteVinculado?.Notas ?? ''}\n${form.Notas_sesión ?? ''}`;
  const matchAnticoagulantes = notasCombinadasAlertas.match(
    /Anticoagulantes:\s*([^\n·|]+)/i,
  );
  if (matchAnticoagulantes && /^s[íi]\b/i.test(matchAnticoagulantes[1].trim())) {
    alertasCriticas.push({
      id: 'anticoagulantes',
      titulo: 'Anticoagulantes',
      detalle: 'Declarado en bioseguridad. Confirmar antes de tatuar.',
      tono: 'critico',
      icono: 'anticoagulantes',
    });
  }

  const esMenorConTutor =
    (typeof clienteVinculado?.Edad === 'number' && clienteVinculado.Edad < 18) ||
    /Menor de edad:\s*S[íi]\b/i.test(notasCombinadasAlertas) ||
    /Incongruencia detectada:\s*S[íi]\b/i.test(notasCombinadasAlertas) ||
    /Cita con menor:/i.test(notasCombinadasAlertas);
  if (esMenorConTutor) {
    alertasCriticas.push({
      id: 'menor',
      titulo: 'Menor de edad con tutor',
      detalle:
        typeof clienteVinculado?.Edad === 'number' && clienteVinculado.Edad < 18
          ? `${clienteVinculado.Edad} años. Verificar autorización de tutor.`
          : 'Verificar autorización de tutor responsable.',
      tono: 'critico',
      icono: 'menor',
    });
  }

  if (diagQ2.requiere) {
    alertasCriticas.push({
      id: 'complejidad',
      titulo: '>30 cm o alta complejidad',
      detalle: diagQ2.motivo || 'Requiere sesión diagnóstica previa.',
      tono: 'advertencia',
      icono: 'complejidad',
      irARecomendaciones: true,
    });
  }

  if (analisisPresupuesto?.estado === 'Atípico') {
    alertasCriticas.push({
      id: 'presupuesto',
      titulo: 'Presupuesto atípico',
      detalle:
        analisisPresupuesto.recomendacion ||
        'Revisar expectativa frente al rango estimado.',
      tono: 'advertencia',
      icono: 'presupuesto',
    });
  }

  if (consistenciaBaja) {
    alertasCriticas.push({
      id: 'consistencia',
      titulo: 'Consistencia baja',
      detalle: 'Validar respuestas del ritual y figura en consulta.',
      tono: 'advertencia',
      icono: 'consistencia',
    });
  }

  const hayAlertaCriticaRoja = alertasCriticas.some((a) => a.tono === 'critico');

  const handleAgendarSesionDiagnostica = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fechaDiagnostica.trim()) {
      setErrorDiagnostica(
        'Selecciona una fecha para la sesión diagnóstica.',
      );
      return;
    }
    setErrorDiagnostica(null);
    setAgendandoDiagnostica(true);
    try {
      const nueva = await crearSesion(
        {
          Cliente_ID: form.Cliente_ID,
          Correo_cliente: form.Correo_cliente,
          Fecha_sesión: fechaDiagnostica.trim(),
          Bloque_I: form.Bloque_I,
          Bloque_II: form.Bloque_II,
          Bloque_III: form.Bloque_III,
          Bloque_IV: form.Bloque_IV,
          Detalle_V: form.Detalle_V,
          Origen_V: form.Origen_V,
          Transformación_V: form.Transformación_V,
          Nombre_V: form.Nombre_V,
          Notas_sesión: `Sesión diagnóstica previa al tatuaje (origen: ${form.ID_sesion}). ${motivoSesionDiagnostica}`,
          Estilo: form.Estilo || form.Estilo_recomendado,
          Tamaño: form.Tamaño || form.Tamaño_recomendado,
          Zona: form.Zona || 'Por definir',
          Sesiones_estimadas: '1 (Sesión diagnóstica)',
          Nivel_detalle: form.Nivel_detalle,
          Cover_up: form.Cover_up,
          Monto_acordado: '',
          Tipo_monto: '',
          Notas_pago: '',
          Presupuesto_cliente: '',
          Analisis_presupuesto: '',
          Estado: estadoDiagnostica,
          Matiz_III: form.Matiz_III,
        },
        {
          nombreCliente: clienteVinculado?.Nombre,
          onNotificacion: (res) => setAvisoCorreo(res),
          esSesionDiagnosticaDerivada: true,
        },
      );
      setSesionDiagnosticaCreada({
        ID_sesion: nueva.ID_sesion,
        Codigo_cita: nueva.Codigo_cita || '',
        Fecha_sesión: nueva.Fecha_sesión,
      });
      setMostrarAgendarDiagnostica(false);
      if ((nueva.Estado || '').trim() === 'Confirmada') {
        const res = onSolicitarSyncGoogleCalendar?.({
          tipo: 'crear',
          sesion: nueva,
          cliente: clienteVinculado,
          horasEstandar: pricingParams?.Horas_sesion_estandar,
        });
        if (res) setAvisoCalendar(res);
      }
    } catch (err) {
      setErrorDiagnostica(
        err instanceof Error
          ? err.message
          : 'No se pudo agendar la sesión diagnóstica.',
      );
    } finally {
      setAgendandoDiagnostica(false);
    }
  };
  const envioArquetipo = !esNoDefinido
    ? construirMensajeEnvioArquetipo({
        sesion: form,
        cliente: clienteVinculado,
        perfil: perfilEstudio,
      })
    : null;

  const enlaceMiCitaActual = codigoCitaActual
    ? construirUrlMiCita(form.ID_sesion, codigoCitaActual)
    : '';
  const waConfirmacion = construirMensajeWhatsAppSesion({
    tipo: 'confirmacion',
    sesion: form,
    cliente: clienteVinculado,
    perfil: perfilEstudio,
    artistas,
  });
  const waRecordatorio24h = construirMensajeWhatsAppSesion({
    tipo: 'recordatorio_24h',
    sesion: form,
    cliente: clienteVinculado,
    perfil: perfilEstudio,
    artistas,
  });
  const waCambioEstado = construirMensajeWhatsAppSesion({
    tipo: 'cambio_estado',
    sesion: form,
    cliente: clienteVinculado,
    perfil: perfilEstudio,
    artistas,
    estadoNuevo: ultimoEstadoCambiado || form.Estado,
  });
  const waCedula = construirMensajeWhatsAppSesion({
    tipo: 'cedula',
    sesion: form,
    cliente: clienteVinculado,
    perfil: perfilEstudio,
    artistas,
    enlaceCita: enlaceMiCitaActual,
    codigoCita: codigoCitaActual,
  });

  const handleEnviarCedulaPorCorreo = () => {
    const enlaceCita = enlaceMiCitaActual;
    const correo = construirCorreoEnvioCedula({
      sesion: form,
      cliente: clienteVinculado,
      perfil: perfilEstudio,
      codigoCita: codigoCitaActual,
      enlaceCita,
    });
    if (
      !correo.destinatario ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.destinatario)
    ) {
      setAvisoEnvioCedula({
        tipo: 'error',
        mensaje: 'Este cliente no tiene correo registrado.',
      });
      return;
    }
    const enlace = document.createElement('a');
    enlace.href = correo.mailtoUrl;
    enlace.click();
    setAvisoEnvioCedula({
      tipo: 'info',
      mensaje: `Se abrió tu cliente de correo para ${correo.destinatario}. Recuerda adjuntar manualmente el PDF o la imagen de la Cédula antes de enviar.`,
    });
  };

  const resumenPiezasPreview = calcularDiagnosticoPiezas(piezasEditables, {
    Nombre_V: form.Nombre_V,
    Consistencia_peso: form.Consistencia_peso,
    Consistencia_ritmo: form.Consistencia_ritmo,
    Consistencia_vacio: form.Consistencia_vacio,
    Consistencia_puntaje: form.Consistencia_puntaje,
  });

  const actualizarPiezaEnIndice = (
    idx: number,
    cambios: Partial<PiezaSesion>,
  ) => {
    const baseLista = [...piezasEditables];
    const actual = baseLista[idx];
    if (!actual) return;
    const actualizada = { ...actual, ...cambios };
    baseLista[idx] = actualizada;

    const siguienteForm: Sesion = {
      ...form,
      Piezas: baseLista.length > 1 ? baseLista : undefined,
    };
    if (idx === 0) {
      if (cambios.Bloque_I !== undefined) siguienteForm.Bloque_I = cambios.Bloque_I;
      if (cambios.Bloque_II !== undefined) siguienteForm.Bloque_II = cambios.Bloque_II;
      if (cambios.Bloque_III !== undefined) {
        siguienteForm.Bloque_III = cambios.Bloque_III;
        siguienteForm.Matiz_III = '';
      }
      if (cambios.Bloque_IV !== undefined) siguienteForm.Bloque_IV = cambios.Bloque_IV;
      if (cambios.Tamaño !== undefined) siguienteForm.Tamaño = cambios.Tamaño;
      if (cambios.Zona !== undefined && baseLista.length === 1) {
        siguienteForm.Zona = cambios.Zona;
      }
    }
    setForm(siguienteForm);
  };

  const agregarPiezaASesion = () => {
    if (piezasEditables.length >= 8) return;
    const primera: PiezaSesion = {
      ...piezasEditables[0],
      Bloque_I: form.Bloque_I,
      Bloque_II: form.Bloque_II,
      Bloque_III: form.Bloque_III,
      Bloque_IV: form.Bloque_IV,
      Tamaño: form.Tamaño || piezasEditables[0]?.Tamaño || '',
      Zona:
        piezasEditables[0]?.Zona ||
        (form.Piezas && form.Piezas.length > 0 ? piezasEditables[0].Zona : form.Zona),
    };
    setForm({
      ...form,
      Piezas: [primera, ...piezasEditables.slice(1), crearPiezaVaciaDesdeSesion(form)],
    });
  };

  const quitarPiezaDeSesion = (idx: number) => {
    if (piezasEditables.length <= 1) return;
    const restantes = piezasEditables.filter((_, j) => j !== idx);
    const primera = restantes[0];
    setForm({
      ...form,
      Bloque_I: primera.Bloque_I,
      Bloque_II: primera.Bloque_II,
      Bloque_III: primera.Bloque_III,
      Bloque_IV: primera.Bloque_IV,
      Tamaño: primera.Tamaño,
      Zona: restantes.length === 1 ? primera.Zona : form.Zona,
      Piezas: restantes.length > 1 ? restantes : undefined,
    });
  };

  const eleccionesPreviasVerb = [form.Bloque_I, form.Bloque_II, form.Bloque_III]
    .map((v) => v.trim())
    .filter(Boolean);
  const preguntaPaso2Panel =
    eleccionesPreviasVerb.length === 3
      ? `Elegiste: ${eleccionesPreviasVerb.join(', ')}. ¿Qué imagen te viene a la mente cuando piensas en esas tres juntas?`
      : eleccionesPreviasVerb.length > 0
        ? `Elegiste: ${eleccionesPreviasVerb.join(', ')}. ¿Qué imagen te viene a la mente cuando piensas en esas opciones juntas?`
        : '¿Qué imagen te viene a la mente cuando piensas en las tres opciones juntas?';

  const handleConfirmarEliminarCita = async () => {
    setErrorEliminar(null);
    setEliminandoCita(true);
    const eventIdEliminar = (
      sesion.Google_calendar_event_id ??
      form.Google_calendar_event_id ??
      ''
    ).trim();
    const sesionEliminadaSnapshot: Sesion = {
      ...form,
      Google_calendar_event_id: eventIdEliminar,
    };
    const clienteSnapshot = clienteVinculado;
    try {
      await eliminarSesion(form, codigoCitaActual);
      setModalEliminarAbierto(false);
      onSesionEliminada?.(form.ID_sesion);
      if (eventIdEliminar) {
        onSolicitarSyncGoogleCalendar?.({
          tipo: 'eliminar',
          sesion: sesionEliminadaSnapshot,
          cliente: clienteSnapshot,
          omitirActualizacionFirestore: true,
        });
      }
    } catch (err) {
      let msg = 'No se pudo eliminar la cita.';
      if (err instanceof Error) {
        if (err.message.startsWith('{')) {
          try {
            const parsed = JSON.parse(err.message) as { error?: string };
            msg = parsed.error || msg;
          } catch {
            msg = err.message;
          }
        } else {
          msg = err.message;
        }
      }
      setErrorEliminar(msg);
    } finally {
      setEliminandoCita(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-mono text-[#B8BCC2] tabular-nums">
          {form.ID_sesion} · Cliente: {form.Cliente_ID} · {form.Correo_cliente}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#B8BCC2] tabular-nums">
          <DinkyMotionButton
            type="button"
            onClick={() => setTutorialSesionAbierto(true)}
            className="px-2.5 py-1.5 border border-[#6E7378]/60 bg-[#232629] hover:border-[#D4A373]/70 rounded-[4px] font-sans text-xs font-medium text-[#F5F5F3] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            title="Abrir tutorial paso a paso de la sesión"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
            Tutorial
          </DinkyMotionButton>
          {onAbrirManualSesion && (
            <DinkyMotionButton
              type="button"
              onClick={() => onAbrirManualSesion(form.ID_sesion)}
              className="px-2.5 py-1.5 border border-[#6E7378]/60 bg-[#232629] hover:border-[#D4A373]/70 rounded-[4px] font-sans text-xs font-medium text-[#F5F5F3] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              title="Abrir manual con seguimiento para esta sesión"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
              Manual
            </DinkyMotionButton>
          )}
          {codigoCitaActual && (
            <DinkyMotionButton
              type="button"
              onClick={() => {
                void navigator.clipboard
                  ?.writeText(codigoCitaActual)
                  .then(() => setCodigoCopiado(true))
                  .catch(() => {});
              }}
              className="px-2.5 py-1 border border-[#6E7378]/60 bg-[#232629] hover:border-[#D4A373]/70 rounded-[4px] text-[#F5F5F3] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              title="Copiar código de cita para el cliente"
            >
              <span>Código: {codigoCitaActual}</span>
              {codigoCopiado ? (
                <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="w-3 h-3 text-[#B8BCC2]" aria-hidden="true" />
              )}
            </DinkyMotionButton>
          )}
          {esTatuadorAutenticado && (
            <DinkyMotionButton
              type="button"
              disabled={guardando || eliminandoCita}
              onClick={() => {
                setErrorEliminar(null);
                setModalEliminarAbierto(true);
              }}
              className="px-3 py-1.5 font-sans text-xs font-semibold bg-[#991B1B] text-[#F5F5F3] rounded-[4px] hover:bg-[#7F1D1D] disabled:opacity-60 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Eliminar cita
            </DinkyMotionButton>
          )}
        </div>
      </div>

      {avisoMigracionSesion && (
        <div
          role="status"
          className={`no-print p-3.5 rounded-[4px] border text-xs flex items-start gap-2.5 ${
            avisoMigracionSesion.metodo === 'extraida'
              ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
              : 'bg-[#FFFBEB] border-[#F59E0B] text-[#92400E]'
          }`}
        >
          {avisoMigracionSesion.metodo === 'extraida' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>{avisoMigracionSesion.mensaje}</span>
        </div>
      )}

      {/* AGEND.1 — Banner de campos pendientes de completar en consulta */}
      {sesionTieneCamposPendientesConsulta(form, clienteVinculado) && (
        <div
          role="alert"
          className="no-print p-4 bg-[#FFFBEB] border border-[#D97706] rounded-[4px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[#78350F]"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5 text-xs sm:text-sm">
              <p className="font-semibold">
                Esta sesión tiene campos pendientes de completar en consulta. Complétalos el día de la cita.
              </p>
              <p className="text-[11px] opacity-90">
                Pendiente:{' '}
                {obtenerCamposPendientesConsulta(form, clienteVinculado).join(' · ')}
              </p>
            </div>
          </div>
          {clienteVinculado && (
            <DinkyMotionButton
              type="button"
              onClick={() => setModalConsultaAbierto(true)}
              className="self-start sm:self-auto px-4 py-2 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap shrink-0"
            >
              Completar en consulta
            </DinkyMotionButton>
          )}
        </div>
      )}

      {/* CONS.1 — Aviso si falta foto de cédula */}
      {(!clienteVinculado?.Foto_cedula_frontal?.trim() ||
        !clienteVinculado?.Foto_cedula_trasera?.trim()) && (
        <div
          role="status"
          className="no-print px-4 py-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] flex flex-wrap items-center justify-between gap-2 text-xs text-[#991B1B]"
        >
          <span className="font-medium inline-flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            Falta foto de cédula. Tómala en consulta.
          </span>
          {clienteVinculado && (
            <button
              type="button"
              onClick={() => setModalConsultaAbierto(true)}
              className="underline font-semibold whitespace-nowrap hover:opacity-80"
            >
              Abrir consulta
            </button>
          )}
        </div>
      )}

      {/* NAV.6 — GRUPO 1: CLIENTE Y ESTADO */}
      <div className="no-print flex items-center gap-3 pt-1 pb-0.5 border-b border-[#6E7378]/35">
        <span className="text-[11px] font-heading font-semibold uppercase tracking-[0.16em] text-[#D4A373]">
          Cliente y estado
        </span>
        <span className="text-[11px] text-[#B8BCC2]">
          Resumen, estado actual y alertas críticas
        </span>
      </div>

      {/* Alertas críticas (ALC.1) */}
      <section
        aria-label="Alertas críticas"
        className={`no-print rounded-[4px] border px-4 py-3 ${
          alertasCriticas.length === 0
            ? 'bg-[#232629] border-[#6E7378]/50 text-[#E5E7EB]'
            : hayAlertaCriticaRoja
              ? 'bg-[#FEF2F2] border-[#DC2626]/60 text-[#7F1D1D]'
              : 'bg-[#FFFBEB] border-[#D97706]/60 text-[#78350F]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2">
            {alertasCriticas.length === 0 ? (
              <CheckCircle2
                className="w-4 h-4 text-emerald-400 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <ShieldAlert
                className={`w-4 h-4 shrink-0 ${
                  hayAlertaCriticaRoja ? 'text-[#B91C1C]' : 'text-[#B45309]'
                }`}
                aria-hidden="true"
              />
            )}
            <h2 className="font-heading text-xs font-semibold uppercase tracking-wider">
              Alertas críticas
              {alertasCriticas.length > 0 ? ` (${alertasCriticas.length})` : ''}
            </h2>
          </div>
          {alertasCriticas.length === 0 && (
            <span className="text-xs text-[#B8BCC2]">Sin alertas críticas.</span>
          )}
        </div>

        {alertasCriticas.length > 0 && (
          <div className="mt-2.5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {alertasCriticas.map((alerta) => {
              const Icono =
                alerta.icono === 'alergias'
                  ? AlertTriangle
                  : alerta.icono === 'anticoagulantes'
                    ? Pill
                    : alerta.icono === 'menor'
                      ? UserCheck
                      : alerta.icono === 'complejidad'
                        ? Ruler
                        : alerta.icono === 'presupuesto'
                          ? DollarSign
                          : Activity;
              const claseItem =
                alerta.tono === 'critico'
                  ? 'bg-white border-[#FECACA] text-[#7F1D1D]'
                  : 'bg-white border-[#FDE68A] text-[#78350F]';
              const claseIcono =
                alerta.tono === 'critico' ? 'text-[#B91C1C]' : 'text-[#B45309]';
              const contenido = (
                <>
                  <Icono
                    className={`w-4 h-4 shrink-0 mt-0.5 ${claseIcono}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold leading-tight">
                      {alerta.titulo}
                    </div>
                    <p className="text-[11px] leading-snug opacity-90 mt-0.5 break-words">
                      {alerta.detalle}
                    </p>
                  </div>
                </>
              );
              if (alerta.irARecomendaciones) {
                return (
                  <button
                    key={alerta.id}
                    type="button"
                    onClick={() =>
                      recomendacionesRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start',
                      })
                    }
                    className={`flex items-start gap-2 rounded-[4px] border px-2.5 py-2 text-left hover:brightness-95 transition ${claseItem}`}
                    title="Ver recomendaciones de consulta"
                  >
                    {contenido}
                  </button>
                );
              }
              return (
                <div
                  key={alerta.id}
                  className={`flex items-start gap-2 rounded-[4px] border px-2.5 py-2 ${claseItem}`}
                >
                  {contenido}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Flujo de estado y datos del cliente */}
      <section
        id="detalle-estado-seccion"
        ref={estadoSeccionRef}
        className="no-print dinky-paper-sheet p-6 space-y-5 scroll-mt-6"
      >
        <BinderClip />
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-[#181818]/15 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#55534D]">Cliente vinculado</span>
              <EstadoMetalBadge estado={form.Estado} />
            </div>
            <h2 className="font-heading text-lg font-semibold uppercase tracking-wide text-[#181818] mt-0.5">
              {clienteVinculado?.Nombre || form.Correo_cliente}
            </h2>
            <p className="text-xs text-[#55534D] mt-0.5">
              {clienteVinculado
                ? `Tel: ${formatearTelefono(clienteVinculado.Teléfono) || '—'} · Cédula: ${clienteVinculado.Nro_cedula || '—'} · Alergias: ${clienteVinculado.Alergias || 'Sin alergias declaradas'}`
                : form.Correo_cliente}
            </p>
            {(!esNoDefinido || calidadResultado) && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-heading uppercase tracking-wider font-semibold text-[#9E2A2B]">
                  Arquetipo: {form.Arquetipo || 'No definido'}
                </span>
                {calidadResultado && (
                  <>
                    <span aria-hidden="true" className="text-[#55534D]">
                      ·
                    </span>
                    <MetalBadge
                      label={calidadResultado}
                      tono={tonoCalidadResultado}
                    />
                    {guiaPreparacionConsulta && (
                      <span className="text-[#55534D]">
                        {guiaPreparacionConsulta}
                      </span>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {ESTADOS_SESION.map((est) => {
                const activo = form.Estado === est;
                const seleccionadoCambio = estadoPendienteCambio === est;
                return (
                  <DinkyMotionButton
                    key={est}
                    type="button"
                    disabled={guardando}
                    onClick={() => handleCambioEstado(est)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-[4px] border transition-colors whitespace-nowrap ${
                      activo
                        ? 'bg-[#181818] text-[#F5F5F3] border-[#181818]'
                        : seleccionadoCambio
                          ? 'bg-[#E6DEC8] text-[#181818] border-[#9E2A2B]'
                          : 'bg-[#F4F1EA] text-[#55534D] border-[#181818]/20 hover:text-[#181818] hover:bg-[#E6DEC8]'
                    }`}
                  >
                    {est}
                  </DinkyMotionButton>
                );
              })}
            </div>
            {estadoPendienteCambio && (
              <div className="p-3 dinky-paper-inset border border-[#9E2A2B]/35 rounded-[4px] space-y-2">
                <div className="text-xs font-medium text-[#181818]">
                  Cambiar estado: <span className="text-[#55534D]">{form.Estado}</span>{' '}
                  <span aria-hidden="true" className="text-[#9E2A2B]">
                    →
                  </span>{' '}
                  <span className="font-semibold text-[#9E2A2B]">
                    {estadoPendienteCambio}
                  </span>
                </div>
                {estadoPendienteCambio === 'Finalizada' && (
                  <p className="text-[11px] text-[#55534D]">
                    Al confirmar, se descontarán automáticamente del inventario los materiales de la receta del estilo actual.
                  </p>
                )}
                {form.Estado === 'Finalizada' &&
                  estadoPendienteCambio !== 'Finalizada' && (
                    <p className="text-[11px] text-[#55534D]">
                      El descuento de inventario no se revierte automáticamente. Si necesitas corregirlo, crea un movimiento de tipo Ajuste manualmente.
                    </p>
                  )}
                {estadoPendienteCambio === 'Confirmada' && (
                  <p
                    className={`text-[11px] ${
                      googleCalendarConectado
                        ? 'text-[#55534D]'
                        : 'text-[#92400E]'
                    }`}
                  >
                    {googleCalendarConectado
                      ? (sesion.Google_calendar_event_id ?? '').trim()
                        ? 'Tras guardar, te pediremos confirmar la actualización del evento vinculado en Google Calendar.'
                        : 'Tras guardar, te pediremos confirmar la creación del evento en Google Calendar.'
                      : MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO}
                  </p>
                )}
                {estadoPendienteCambio === 'Cancelada' &&
                  Boolean((sesion.Google_calendar_event_id ?? '').trim()) && (
                    <p
                      className={`text-[11px] ${
                        googleCalendarConectado
                          ? 'text-[#55534D]'
                          : 'text-[#92400E]'
                      }`}
                    >
                      {googleCalendarConectado
                        ? 'Tras guardar, te pediremos confirmar la eliminación del evento vinculado en Google Calendar.'
                        : MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO}
                    </p>
                  )}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.log.Motivo}
                    value={motivoCambioEstado}
                    onChange={(e) => setMotivoCambioEstado(e.target.value)}
                    placeholder="Motivo del cambio (opcional)"
                    aria-label="Motivo del cambio de estado"
                    className="dinky-input-paper flex-1 px-2.5 py-1.5 text-xs"
                  />
                  <div className="flex items-center gap-1.5 shrink-0">
                    <DinkyMotionButton
                      type="button"
                      disabled={guardando}
                      onClick={() => void handleConfirmarCambioEstado()}
                      className="px-3 py-1.5 bg-[#181818] hover:bg-[#2A2C30] text-[#F5F5F3] text-xs font-medium rounded-[4px] disabled:opacity-60 whitespace-nowrap"
                    >
                      {guardando ? 'Guardando...' : 'Confirmar'}
                    </DinkyMotionButton>
                    <button
                      type="button"
                      disabled={guardando}
                      onClick={() => {
                        setEstadoPendienteCambio(null);
                        setMotivoCambioEstado('');
                      }}
                      className="px-2.5 py-1.5 border border-[#181818]/20 bg-white/80 text-xs text-[#55534D] hover:text-[#181818] rounded-[4px] whitespace-nowrap"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* WSP.1 — Acciones rápidas de WhatsApp (Confirmación, Recordatorio 24h y Cambio de estado) */}
        <div className="no-print space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {waConfirmacion.whatsappUrl ? (
              <a
                href={waConfirmacion.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setAvisoWhatsApp(null)}
                className="px-3.5 py-1.5 border border-[#166534]/40 bg-[#166534] hover:bg-[#14532D] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Enviar WhatsApp
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setAvisoWhatsApp(MENSAJE_SIN_TELEFONO_WHATSAPP)}
                className="px-3.5 py-1.5 border border-[#166534]/35 bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#166534] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Enviar WhatsApp
              </button>
            )}

            {waRecordatorio24h.whatsappUrl ? (
              <a
                href={waRecordatorio24h.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setAvisoWhatsApp(null)}
                className="px-3 py-1.5 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-[#E6DEC8] text-[#181818] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Bell className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                Recordatorio 24h (WhatsApp)
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setAvisoWhatsApp(MENSAJE_SIN_TELEFONO_WHATSAPP)}
                className="px-3 py-1.5 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-[#E6DEC8] text-[#181818] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Bell className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                Recordatorio 24h (WhatsApp)
              </button>
            )}

            {waCambioEstado.whatsappUrl ? (
              <a
                href={waCambioEstado.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setAvisoWhatsApp(null)}
                className="px-3 py-1.5 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-[#E6DEC8] text-[#181818] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                Avisar estado ({form.Estado})
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setAvisoWhatsApp(MENSAJE_SIN_TELEFONO_WHATSAPP)}
                className="px-3 py-1.5 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-[#E6DEC8] text-[#181818] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                Avisar estado ({form.Estado})
              </button>
            )}

            <span className="text-[11px] text-[#55534D]">
              Abre WhatsApp (<span className="font-mono">wa.me</span>) con el mensaje listo para enviar.
            </span>
          </div>

          {ultimoEstadoCambiado && (
            <div
              role="status"
              className="p-3 rounded-[4px] border border-[#BBF7D0] bg-[#F0FDF4] text-xs text-[#166534] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            >
              <span>
                Estado actualizado a <strong>{ultimoEstadoCambiado}</strong>. ¿Quieres avisar al cliente por WhatsApp?
              </span>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {waCambioEstado.whatsappUrl ? (
                  <a
                    href={waCambioEstado.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setAvisoWhatsApp(null)}
                    className="px-3 py-1.5 bg-[#166534] hover:bg-[#14532D] text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    Enviar cambio por WhatsApp
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setAvisoWhatsApp(MENSAJE_SIN_TELEFONO_WHATSAPP)
                    }
                    className="px-3 py-1.5 bg-[#166534] hover:bg-[#14532D] text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    Enviar cambio por WhatsApp
                  </button>
                )}
                {ultimoEstadoCambiado === 'Confirmada' &&
                  (waConfirmacion.whatsappUrl ? (
                    <a
                      href={waConfirmacion.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setAvisoWhatsApp(null)}
                      className="px-3 py-1.5 border border-[#166534]/40 bg-white hover:bg-[#DCFCE7] text-[#166534] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      Confirmación de cita
                    </a>
                  ) : null)}
                <button
                  type="button"
                  onClick={() => setUltimoEstadoCambiado(null)}
                  className="text-[11px] underline hover:opacity-80 whitespace-nowrap"
                >
                  Ocultar
                </button>
              </div>
            </div>
          )}

          {avisoWhatsApp && (
            <div
              role="alert"
              className="p-3 rounded-[4px] border border-[#F59E0B] bg-[#FFFBEB] text-xs text-[#92400E] flex items-center justify-between gap-3"
            >
              <span className="font-medium">{avisoWhatsApp}</span>
              <button
                type="button"
                onClick={() => setAvisoWhatsApp(null)}
                className="underline whitespace-nowrap hover:opacity-80"
              >
                Cerrar
              </button>
            </div>
          )}
        </div>

        {resultadoDescuento && (
          <div
            role={
              resultadoDescuento.estado === 'completado' ||
              resultadoDescuento.estado === 'ya_descontado'
                ? 'status'
                : 'alert'
            }
            className={`no-print p-3.5 rounded-[4px] border text-xs flex items-start justify-between gap-3 ${
              resultadoDescuento.estado === 'completado'
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                : resultadoDescuento.estado === 'error'
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                  : 'bg-[#FFFBEB] border-[#F59E0B] text-[#92400E]'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0 space-y-0">
              {resultadoDescuento.estado === 'completado' ? (
                <CheckCircle2
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              ) : (
                <AlertTriangle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              <div className="space-y-1 min-w-0">
                {resultadoDescuento.estado === 'sin_receta' && (
                  <p className="font-medium">
                    {resultadoDescuento.mensajeSinReceta ||
                      'Este estilo no tiene receta definida. No se descontó material.'}
                  </p>
                )}

                {resultadoDescuento.estado === 'ya_descontado' && (
                  <p className="font-medium">
                    El material de esta sesión ya había sido descontado anteriormente. Si necesitas ajustar el stock, crea un movimiento de tipo Ajuste manualmente en Inventario.
                  </p>
                )}

                {resultadoDescuento.descontados.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {resultadoDescuento.estado === 'completado'
                        ? 'Material descontado del inventario al finalizar la sesión:'
                        : 'Se descontaron los siguientes ítems disponibles:'}
                    </p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {resultadoDescuento.descontados.map((item) => (
                        <li key={item.movimientoId}>
                          <span className="font-medium">{item.nombre}</span>:{' '}
                          <span className="font-mono tabular-nums">
                            −
                            {item.cantidad.toLocaleString('es-VE', {
                              maximumFractionDigits: 4,
                            })}
                            {item.unidad ? ` ${item.unidad}` : ''}
                          </span>
                          {item.unidadesDistintas
                            ? ' (revisar unidad entre receta y stock)'
                            : ''}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {resultadoDescuento.insuficientes.length > 0 && (
                  <ul className="space-y-0.5">
                    {resultadoDescuento.insuficientes.map((ins) => (
                      <li key={ins.itemId} className="font-medium">
                        {ins.mensaje}
                      </li>
                    ))}
                  </ul>
                )}

                {resultadoDescuento.errores.length > 0 && (
                  <ul className="space-y-0.5">
                    {resultadoDescuento.errores.map((msg, idx) => (
                      <li key={`${idx}-${msg}`}>{msg}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setResultadoDescuento(null)}
              aria-label="Cerrar aviso de inventario"
              className="p-1 rounded hover:bg-black/5 shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {codigoCitaActual && (
          <CitaQrCard
            sesionId={form.ID_sesion}
            codigoCita={codigoCitaActual}
            compact
          />
        )}

        {esNoDefinido && (
          <div className="p-4 dinky-paper-inset rounded-[4px] flex items-start gap-3">
            <Info className="w-5 h-5 text-[#55534D] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm text-[#55534D]">
              Falta al menos uno de los cuatro bloques (I, II, III o IV). El arquetipo es{' '}
              <strong className="text-[#181818]">No definido</strong> y los 6 campos calculados
              permanecen vacíos hasta completar los 4 bloques.
            </div>
          </div>
        )}

        {pendienteAnalizarBloqueV && (
          <div
            role="status"
            className="p-4 bg-[#FFFBEB] border border-[#D97706] rounded-[4px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-[#92400E]">
                Arquetipo pendiente de analizar. Este cliente hizo el descubrimiento. Completa los bloques V en la sesión.
              </p>
            </div>
            <DinkyMotionButton
              type="button"
              onClick={() => setRitualAbierto(true)}
              className="px-4 py-2 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              Completar ritual
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </DinkyMotionButton>
          </div>
        )}

        {inconsistencia.tipo !== 'ninguna' && (
          <div
            role="status"
            className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] flex items-start gap-3"
          >
            <AlertTriangle
              className="w-5 h-5 text-[#991B1B] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-[#991B1B]">
              {inconsistencia.mensaje}
            </p>
          </div>
        )}
      </section>

      {/* NAV.6 — GRUPO 2: RITUAL Y CÉDULA */}
      <div className="no-print flex items-center gap-3 pt-3 pb-0.5 border-b border-[#6E7378]/35">
        <span className="text-[11px] font-heading font-semibold uppercase tracking-[0.16em] text-[#D4A373]">
          Ritual y cédula
        </span>
        <span className="text-[11px] text-[#B8BCC2]">
          Recomendaciones, Cédula de Autor, ritual de cartas y verbalización
        </span>
      </div>

      {clienteHizoRitual && (
      <section
        id="recomendaciones-consulta"
        ref={recomendacionesRef}
        tabIndex={-1}
        className={`no-print dinky-paper-sheet p-5 space-y-4 scroll-mt-6 focus:outline-none transition-shadow ${
          resaltarRecomendaciones ? 'ring-2 ring-[#D97706]/80' : ''
        }`}
      >
        <BinderClip />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#181818]/15 pb-3">
          <div>
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-[#181818]">
              Recomendaciones de consulta
            </h3>
            <p className="text-xs text-[#55534D] mt-0.5">
              Guía cultural y criterio de preparación para el tatuador antes de diseñar.
            </p>
          </div>
          {recomendacionConsulta && (
            <span className="text-xs font-medium text-[#55534D]">
              Etapa emocional:{' '}
              <strong className="text-[#181818]">
                {recomendacionConsulta.etapaEmocional}
              </strong>
            </span>
          )}
        </div>

        <dl className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
          <div>
            <dt className="text-xs font-medium text-[#55534D]">
              Enfoque de consulta
            </dt>
            <dd className="text-[#181818] mt-1 leading-relaxed">
              {recomendacionConsulta
                ? recomendacionConsulta.enfoqueConsulta
                : 'Completar los 4 bloques del ritual en consulta para revelar el arquetipo y definir el tema central.'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#55534D]">
              Tradición de referencia
            </dt>
            <dd className="text-[#9E2A2B] font-semibold mt-1 leading-relaxed">
              {recomendacionConsulta
                ? recomendacionConsulta.tradicion
                : 'Pendiente de definir arquetipo'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#55534D]">
              Sesión diagnóstica
            </dt>
            <dd className="mt-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <MetalBadge
                  label={requiereSesionDiagnostica ? 'Sí' : 'No'}
                  tono={requiereSesionDiagnostica ? 'alerta' : 'ok'}
                />
                {requiereSesionDiagnostica && !mostrarAgendarDiagnostica && (
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setErrorDiagnostica(null);
                      setMostrarAgendarDiagnostica(true);
                    }}
                    className="px-2.5 py-1 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-[11px] font-semibold rounded-[4px] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <Calendar className="w-3 h-3 text-[#D4A373]" aria-hidden="true" />
                    Agendar sesión diagnóstica
                  </DinkyMotionButton>
                )}
              </div>
              <p className="text-xs text-[#55534D] leading-relaxed">
                {motivoSesionDiagnostica}
              </p>
              {diagQ2.requiere && (
                <p className="text-[11px] text-[#92400E] bg-[#FFFBEB] border border-[#D97706]/50 rounded-[4px] px-2.5 py-1.5 leading-relaxed">
                  {diagQ2.mensajeCliente}
                </p>
              )}
              {sesionDiagnosticaCreada && (
                <div
                  role="status"
                  className="p-2.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-[4px] text-xs text-[#166534] space-y-0.5"
                >
                  <div className="font-semibold">
                    Sesión diagnóstica agendada ({sesionDiagnosticaCreada.ID_sesion})
                  </div>
                  <div className="font-mono text-[11px]">
                    Fecha: {sesionDiagnosticaCreada.Fecha_sesión}
                    {sesionDiagnosticaCreada.Codigo_cita
                      ? ` · Código: ${sesionDiagnosticaCreada.Codigo_cita}`
                      : ''}
                  </div>
                </div>
              )}
            </dd>
          </div>
        </dl>

        <div className="border-t border-[#181818]/12 pt-3 space-y-2">
          <p className="text-xs text-[#55534D] bg-[#F4F1EA]/85 border border-[#181818]/15 rounded-[4px] px-3 py-2 leading-relaxed">
            {AVISO_REFERENCIA_CULTURAL}
          </p>
          <p className="text-xs text-[#55534D] italic">
            El cliente vio esta recomendación narrativa en la revelación.
          </p>
        </div>

        {mostrarAgendarDiagnostica && (
          <form
            onSubmit={handleAgendarSesionDiagnostica}
            className="p-4 dinky-paper-inset rounded-[4px] space-y-3 border border-[#181818]/20"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-heading uppercase tracking-wider font-semibold text-[#181818]">
                Agendar sesión diagnóstica adicional
              </div>
              <button
                type="button"
                onClick={() => setMostrarAgendarDiagnostica(false)}
                className="text-xs text-[#55534D] hover:text-[#181818]"
              >
                Cancelar
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-xs font-medium text-[#55534D] mb-1">
                  Fecha de sesión diagnóstica *
                </label>
                <input
                  type="date"
                  required
                  value={fechaDiagnostica}
                  onChange={(e) => setFechaDiagnostica(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-xs font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#55534D] mb-1">
                  Estado inicial
                </label>
                <select
                  value={estadoDiagnostica}
                  onChange={(e) =>
                    setEstadoDiagnostica(
                      e.target.value as 'Pendiente' | 'Confirmada',
                    )
                  }
                  className="dinky-input-paper w-full px-3 py-2 text-xs"
                >
                  <option value="Pendiente">Pendiente</option>
                  <option value="Confirmada">Confirmada</option>
                </select>
              </div>
              <DinkyMotionButton
                type="submit"
                disabled={agendandoDiagnostica}
                className="px-4 py-2 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {agendandoDiagnostica
                  ? 'Agendando...'
                  : 'Confirmar sesión diagnóstica'}
              </DinkyMotionButton>
            </div>
            {errorDiagnostica && (
              <div className="p-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
                {errorDiagnostica}
              </div>
            )}
          </form>
        )}
      </section>
      )}

      <RitualBloqueVModal
        abierto={ritualAbierto}
        nombreCliente={clienteVinculado?.Nombre || form.Correo_cliente}
        sesionId={form.ID_sesion}
        valoresIniciales={{
          Detalle_V: form.Detalle_V,
          Origen_V: form.Origen_V,
          Transformación_V: form.Transformación_V,
          Nombre_V: form.Nombre_V,
        }}
        guardando={guardando}
        onCerrar={() => setRitualAbierto(false)}
        onGuardar={handleGuardarRitualBloqueV}
      />

      {!esNoDefinido && envioArquetipo && (
        <section className="no-print dinky-paper-sheet p-5 space-y-3">
          <BinderClip />
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-[#181818]">
                  Enviar arquetipo al cliente (correo / WhatsApp)
                </h3>
                {!form.Fecha_sesión && (
                  <MetalBadge label="Sin fecha · Envío manual" tono="alerta" />
                )}
              </div>
              <p className="text-xs text-[#55534D] mt-0.5">
                Incluye su arquetipo, frases, recomendación y la firma del perfil del estudio.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <DinkyMotionButton
                type="button"
                onClick={() => {
                  void navigator.clipboard
                    ?.writeText(envioArquetipo.cuerpo)
                    .then(() => setMensajeArquetipoCopiado(true))
                    .catch(() => {});
                }}
                className="px-3 py-1.5 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-[#E6DEC8] rounded-[4px] text-xs font-medium text-[#181818] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {mensajeArquetipoCopiado ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copiar mensaje
                  </>
                )}
              </DinkyMotionButton>
              <a
                href={envioArquetipo.mailtoUrl}
                className="px-3 py-1.5 border border-[#181818] bg-[#181818] text-[#F5F5F3] hover:bg-[#232629] rounded-[4px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                Abrir correo
              </a>
              {envioArquetipo.whatsappUrl && (
                <a
                  href={envioArquetipo.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-[#E6DEC8] text-[#181818] rounded-[4px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  WhatsApp
                </a>
              )}
            </div>
          </div>
          <pre className="p-3.5 dinky-paper-inset rounded-[4px] text-xs text-[#181818] font-sans whitespace-pre-wrap leading-relaxed">
            {envioArquetipo.cuerpo}
          </pre>
        </section>
      )}

      {/* CONS.1 — Documentos y firmas */}
      <section
        id="detalle-documentos-firmas"
        className="no-print dinky-paper-sheet p-6 space-y-4"
      >
        <BinderClip align="right" />
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#181818]/15 pb-3">
          <div>
            <h3 className="font-heading text-base font-semibold uppercase tracking-wider text-[#181818]">
              Documentos y firmas
            </h3>
            <p className="text-xs text-[#55534D]">
              Fotos de cédula del cliente y firmas digitales registradas en consulta.
            </p>
          </div>
          {clienteVinculado && (
            <DinkyMotionButton
              type="button"
              onClick={() => setModalConsultaAbierto(true)}
              className="px-4 py-2 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs font-semibold rounded-[4px] whitespace-nowrap"
            >
              Completar en consulta
            </DinkyMotionButton>
          )}
        </div>

        {avisoDocumentos && (
          <div
            role={avisoDocumentos.tipo === 'error' ? 'alert' : 'status'}
            className={`px-3.5 py-2.5 rounded-[4px] text-xs border ${
              avisoDocumentos.tipo === 'error'
                ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
            }`}
          >
            {avisoDocumentos.mensaje}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FotoCedulaCapture
            id="detalle-cedula-frontal"
            label="Foto de cédula (frontal)"
            value={clienteVinculado?.Foto_cedula_frontal || ''}
            onChange={(url) => void handleActualizarFotoCedulaRapida('frontal', url)}
            disabled={!clienteVinculado}
          />
          <FotoCedulaCapture
            id="detalle-cedula-trasera"
            label="Foto de cédula (trasera)"
            value={clienteVinculado?.Foto_cedula_trasera || ''}
            onChange={(url) => void handleActualizarFotoCedulaRapida('trasera', url)}
            disabled={!clienteVinculado}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3.5 dinky-paper-inset rounded-[4px] space-y-2">
            <div className="text-xs font-semibold text-[#181818]">Firma del cliente</div>
            {form.Firma_cliente ? (
              <div className="bg-white border border-[#181818]/20 rounded-[4px] p-2 flex items-center justify-center">
                <img
                  src={form.Firma_cliente}
                  alt="Firma del cliente"
                  className="max-h-24 w-auto object-contain"
                />
              </div>
            ) : (
              <p className="text-[11px] text-[#55534D]">Sin firma registrada.</p>
            )}
          </div>

          <div className="p-3.5 dinky-paper-inset rounded-[4px] space-y-2">
            <div className="text-xs font-semibold text-[#181818]">
              Firma del tutor {detectarEsMenorDeEdad(clienteVinculado, form) ? '*' : '(si aplica)'}
            </div>
            {form.Firma_tutor ? (
              <div className="bg-white border border-[#181818]/20 rounded-[4px] p-2 flex items-center justify-center">
                <img
                  src={form.Firma_tutor}
                  alt="Firma del tutor"
                  className="max-h-24 w-auto object-contain"
                />
              </div>
            ) : (
              <p className="text-[11px] text-[#55534D]">
                {detectarEsMenorDeEdad(clienteVinculado, form)
                  ? 'Pendiente: cliente menor de edad.'
                  : 'No requerida (mayor de edad).'}
              </p>
            )}
          </div>

          <div className="p-3.5 dinky-paper-inset rounded-[4px] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#181818]">
                Firma del tatuador (opcional)
              </div>
              <button
                type="button"
                onClick={() => setEditandoFirmaAutor((v) => !v)}
                className="text-[11px] font-medium text-[#9E2A2B] hover:underline whitespace-nowrap"
              >
                {editandoFirmaAutor ? 'Cerrar' : form.Firma_tatuador ? 'Cambiar' : 'Firmar'}
              </button>
            </div>
            {form.Firma_tatuador && !editandoFirmaAutor ? (
              <div className="bg-white border border-[#181818]/20 rounded-[4px] p-2 flex items-center justify-center">
                <img
                  src={form.Firma_tatuador}
                  alt="Firma del tatuador"
                  className="max-h-24 w-auto object-contain"
                />
              </div>
            ) : !editandoFirmaAutor ? (
              <p className="text-[11px] text-[#55534D]">
                Opcional. Se mostrará en la Cédula de Autor.
              </p>
            ) : null}
          </div>
        </div>

        {editandoFirmaAutor && (
          <FirmaDigitalCanvas
            label="Firma digital del tatuador (Cédula de Autor)"
            value={form.Firma_tatuador || ''}
            onChange={(url) => void handleGuardarFirmaTatuador(url)}
            disabled={guardandoFirmaAutor}
          />
        )}
      </section>

      {/* Cédula de Autor (visual, imprimible y descargable) */}
      <CedulaAutorCard
        sesion={form}
        cliente={clienteVinculado}
        perfilEstudio={perfilEstudio}
        accionesExtra={
          <>
            <DinkyMotionButton
              type="button"
              onClick={handleEnviarCedulaPorCorreo}
              className="px-3.5 py-2 border border-[#6E7378] bg-[#232629] text-xs font-medium text-[#F5F5F3] rounded-[4px] hover:border-[#D4A373] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
              Enviar Cédula por correo
            </DinkyMotionButton>
            {waCedula.whatsappUrl ? (
              <a
                href={waCedula.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setAvisoEnvioCedula(null)}
                className="px-3.5 py-2 border border-[#166534] bg-[#166534] hover:bg-[#14532D] text-xs font-medium text-[#F5F5F3] rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Enviar Cédula por WhatsApp
              </a>
            ) : (
              <DinkyMotionButton
                type="button"
                onClick={() =>
                  setAvisoEnvioCedula({
                    tipo: 'error',
                    mensaje: MENSAJE_SIN_TELEFONO_WHATSAPP,
                  })
                }
                className="px-3.5 py-2 border border-[#6E7378] bg-[#232629] text-xs font-medium text-[#F5F5F3] rounded-[4px] hover:border-[#4ADE80] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle
                  className="w-3.5 h-3.5 text-[#4ADE80]"
                  aria-hidden="true"
                />
                Enviar Cédula por WhatsApp
              </DinkyMotionButton>
            )}
          </>
        }
        avisoExtra={
          avisoEnvioCedula ? (
            <div
              role={avisoEnvioCedula.tipo === 'error' ? 'alert' : 'status'}
              className={`no-print px-4 py-2.5 rounded-[4px] border text-xs flex items-center justify-between gap-3 ${
                avisoEnvioCedula.tipo === 'error'
                  ? 'bg-[#991B1B]/20 border-[#F87171]/40 text-[#FECACA]'
                  : 'bg-[#141517] border-[#D4A373]/45 text-[#F4F1EA]'
              }`}
            >
              <span>{avisoEnvioCedula.mensaje}</span>
              <button
                type="button"
                onClick={() => setAvisoEnvioCedula(null)}
                className="underline whitespace-nowrap hover:opacity-80"
              >
                Cerrar
              </button>
            </div>
          ) : null
        }
      />

      {/* Edición de los 28 campos (campos 22-28 siempre calculados en backend) */}
      <form
        ref={ritualSeccionRef}
        onSubmit={handleGuardarCambios}
        className="no-print dinky-paper-sheet p-6 space-y-6 scroll-mt-6"
      >
        <BinderClip />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#181818]/15 pb-4">
          <div>
            <h3 className="font-heading text-base font-semibold uppercase tracking-wide text-[#181818]">
              Ritual de cartas y edición operativa
            </h3>
            <p className="text-xs text-[#55534D] mt-0.5">
              Los valores del diagnóstico no se editan manualmente; se recalculan en el servidor al guardar.
            </p>
          </div>
          <DinkyMotionButton
            type="submit"
            disabled={guardando}
            className="px-4 py-2 bg-[#181818] text-[#F5F5F3] text-xs font-medium rounded-[4px] hover:bg-[#232629] disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            {guardando ? 'Recalculando...' : 'Guardar y recalcular'}
          </DinkyMotionButton>
        </div>

        {guardadoOk && (
          <div className="p-3 dinky-paper-inset rounded-[4px] text-xs text-[#181818] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#9E2A2B]" aria-hidden="true" />
            <span>{TONO_DINKY.guardado} Sesión actualizada y diagnóstico recalculado.</span>
          </div>
        )}

        {avisoCorreo?.mensaje && (
          <div
            className={`p-3 border rounded-[4px] text-xs ${
              avisoCorreo.enviado
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                : 'bg-[#FFFBEB] border-[#D97706] text-[#92400E]'
            }`}
          >
            {avisoCorreo.mensaje}
          </div>
        )}

        {avisoCalendar && (
          <div
            role={avisoCalendar.tipo === 'ok' ? 'status' : 'alert'}
            className={`p-3 border rounded-[4px] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
              avisoCalendar.tipo === 'ok'
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                : avisoCalendar.tipo === 'error'
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                  : 'bg-[#FFFBEB] border-[#D97706] text-[#92400E]'
            }`}
          >
            <span>{avisoCalendar.texto}</span>
            {avisoCalendar.requiereReconectar && onIrAIntegraciones && (
              <button
                type="button"
                onClick={onIrAIntegraciones}
                className="self-start sm:self-auto font-semibold underline whitespace-nowrap hover:opacity-80"
              >
                Ir a Integraciones
              </button>
            )}
          </div>
        )}

        {error && (
          <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-0.5">
              <label className="block text-xs font-medium text-[#55534D]">
                Bloque I
              </label>
              {origenesRitual.Bloque_I && (
                <span className={`text-[11px] ${claseTextoOrigen(origenesRitual.Bloque_I)}`}>
                  {formatearOrigenEtiqueta(origenesRitual.Bloque_I)}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#55534D] mb-1.5">
              {BLOQUE_INTRODUCCIONES[1]}
            </p>
            <select
              value={form.Bloque_I}
              onChange={(e) => actualizarPiezaEnIndice(0, { Bloque_I: e.target.value })}
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            >
              <option value="">Sin definir</option>
              {BLOQUE_I_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
            {form.Bloque_I && (
              <div className="mt-2">
                <CartaRitualVisual opcion={form.Bloque_I} compacto />
              </div>
            )}
            {obtenerPersonalidadCarta(form.Bloque_I) && (
              <p className="mt-1.5 text-xs text-[#55534D] leading-relaxed">
                {obtenerPersonalidadCarta(form.Bloque_I)}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-0.5">
              <label className="block text-xs font-medium text-[#55534D]">
                Bloque II
              </label>
              {origenesRitual.Bloque_II && (
                <span className={`text-[11px] ${claseTextoOrigen(origenesRitual.Bloque_II)}`}>
                  {formatearOrigenEtiqueta(origenesRitual.Bloque_II)}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#55534D] mb-1.5">
              {BLOQUE_INTRODUCCIONES[2]}
            </p>
            <select
              value={form.Bloque_II}
              onChange={(e) => actualizarPiezaEnIndice(0, { Bloque_II: e.target.value })}
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            >
              <option value="">Sin definir</option>
              {BLOQUE_II_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
            {form.Bloque_II && (
              <div className="mt-2">
                <CartaRitualVisual opcion={form.Bloque_II} compacto />
              </div>
            )}
            {obtenerPersonalidadCarta(form.Bloque_II) && (
              <p className="mt-1.5 text-xs text-[#55534D] leading-relaxed">
                {obtenerPersonalidadCarta(form.Bloque_II)}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-0.5">
              <label className="block text-xs font-medium text-[#55534D]">
                Bloque III
              </label>
              {origenesRitual.Bloque_III && (
                <span className={`text-[11px] ${claseTextoOrigen(origenesRitual.Bloque_III)}`}>
                  {formatearOrigenEtiqueta(origenesRitual.Bloque_III)}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#55534D] mb-1.5">
              {BLOQUE_INTRODUCCIONES[3]}
            </p>
            <select
              value={form.Bloque_III}
              onChange={(e) => actualizarPiezaEnIndice(0, { Bloque_III: e.target.value })}
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            >
              <option value="">Sin definir</option>
              {BLOQUE_III_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
            {form.Bloque_III && (
              <div className="mt-2">
                <CartaRitualVisual opcion={form.Bloque_III} compacto />
              </div>
            )}
            {obtenerPersonalidadCarta(form.Bloque_III) && (
              <p className="mt-1.5 text-xs text-[#55534D] leading-relaxed">
                {obtenerPersonalidadCarta(form.Bloque_III)}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-0.5">
              <label className="block text-xs font-medium text-[#55534D]">
                Bloque IV
              </label>
              {origenesRitual.Bloque_IV && (
                <span className={`text-[11px] ${claseTextoOrigen(origenesRitual.Bloque_IV)}`}>
                  {formatearOrigenEtiqueta(origenesRitual.Bloque_IV)}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#55534D] mb-1.5">
              {BLOQUE_INTRODUCCIONES[4]}
            </p>
            <select
              value={form.Bloque_IV}
              onChange={(e) => actualizarPiezaEnIndice(0, { Bloque_IV: e.target.value })}
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            >
              <option value="">Sin definir</option>
              {BLOQUE_IV_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
            {form.Bloque_IV && (
              <div className="mt-2">
                <CartaRitualVisual opcion={form.Bloque_IV} compacto />
              </div>
            )}
            {obtenerPersonalidadCarta(form.Bloque_IV) && (
              <p className="mt-1.5 text-xs text-[#55534D] leading-relaxed">
                {obtenerPersonalidadCarta(form.Bloque_IV)}
              </p>
            )}
          </div>

          {!esNoDefinido && (form.Frase_autor || fraseSecundaria || calidadResultado) && (
            <div className="sm:col-span-2 lg:col-span-4 p-4 dinky-paper-inset rounded-[4px] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-heading uppercase tracking-wider font-semibold text-[#181818]">
                  Frases del arquetipo · {form.Arquetipo}
                </div>
                {calidadResultado && (
                  <MetalBadge
                    label={calidadResultado}
                    tono={tonoCalidadResultado}
                  />
                )}
              </div>
              {form.Frase_autor && (
                <p className="text-xs sm:text-sm italic text-[#181818] leading-relaxed">
                  {form.Frase_autor}
                </p>
              )}
              {fraseSecundaria && (
                <p className="text-xs sm:text-sm italic text-[#55534D] leading-relaxed">
                  {fraseSecundaria}
                </p>
              )}
            </div>
          )}

          <div className="sm:col-span-2 lg:col-span-4 border-t border-[#181818]/15 pt-4 space-y-3">
            {(() => {
              const prev = calcularConsistenciaValidacion({
                Consistencia_peso: form.Consistencia_peso,
                Consistencia_ritmo: form.Consistencia_ritmo,
                Consistencia_vacio: form.Consistencia_vacio,
                Consistencia_puntaje: form.Consistencia_puntaje,
              });
              return (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-semibold text-[#181818]">
                      Validación de consistencia (0–6 puntos)
                    </h4>
                    <p className="text-xs text-[#55534D] mt-0.5">
                      Preguntas posteriores al Bloque IV para calcular el puntaje y nivel de consistencia.
                    </p>
                  </div>
                  <div className="text-xs font-mono tabular-nums px-2.5 py-1 dinky-paper-inset rounded-[4px] text-[#181818] self-start sm:self-auto">
                    {prev.puntaje !== null
                      ? `${prev.puntaje}/6 · ${prev.nivel}`
                      : 'Sin validar'}
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#55534D] mb-1">
                  1. El Peso: ¿Hubo una opción más pesada o ligera que las otras? ¿Cuál y por qué?
                </label>
                <select
                  value={form.Consistencia_peso || ''}
                  onChange={(e) => {
                    const peso = e.target.value;
                    const calc = calcularConsistenciaValidacion({
                      Consistencia_peso: peso,
                      Consistencia_ritmo: form.Consistencia_ritmo,
                      Consistencia_vacio: form.Consistencia_vacio,
                    });
                    setForm({
                      ...form,
                      Consistencia_peso: peso,
                      Consistencia_puntaje: calc.puntaje,
                    });
                  }}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Seleccionar...</option>
                  {CONSISTENCIA_PESO_OPCIONES.map((op) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#55534D] mb-1">
                  2. El Ritmo: ¿Fue un proceso natural o tuviste que forzarlo?
                </label>
                <select
                  value={form.Consistencia_ritmo || ''}
                  onChange={(e) => {
                    const ritmo = e.target.value;
                    const calc = calcularConsistenciaValidacion({
                      Consistencia_peso: form.Consistencia_peso,
                      Consistencia_ritmo: ritmo,
                      Consistencia_vacio: form.Consistencia_vacio,
                    });
                    setForm({
                      ...form,
                      Consistencia_ritmo: ritmo,
                      Consistencia_puntaje: calc.puntaje,
                    });
                  }}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Seleccionar...</option>
                  {CONSISTENCIA_RITMO_OPCIONES.map((op) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#55534D] mb-1">
                  3. El Vacío: ¿Sientes que falta algo o las opciones cubren lo que necesitas?
                </label>
                <select
                  value={form.Consistencia_vacio || ''}
                  onChange={(e) => {
                    const vacio = e.target.value;
                    const calc = calcularConsistenciaValidacion({
                      Consistencia_peso: form.Consistencia_peso,
                      Consistencia_ritmo: form.Consistencia_ritmo,
                      Consistencia_vacio: vacio,
                    });
                    setForm({
                      ...form,
                      Consistencia_vacio: vacio,
                      Consistencia_puntaje: calc.puntaje,
                    });
                  }}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Seleccionar...</option>
                  {CONSISTENCIA_VACIO_OPCIONES.map((op) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {!clienteHizoRitual ? (
            <div
              role="note"
              className="sm:col-span-2 lg:col-span-4 p-4 rounded-[4px] border border-[#181818]/20 bg-[#F4F1EA] text-xs text-[#55534D] flex items-start gap-2.5"
            >
              <Info className="w-4 h-4 text-[#9E2A2B] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Este cliente no hizo el ritual. Los apartados de verbalización y bloques V no aplican.
              </span>
            </div>
          ) : !mostrarSeccionBloquesV ? (
            <div
              ref={bloquesVSeccionRef}
              className="sm:col-span-2 lg:col-span-4 p-4 rounded-[4px] border border-dashed border-[#181818]/25 dinky-paper-inset flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 scroll-mt-6"
            >
              <div>
                <p className="text-xs font-semibold text-[#181818]">
                  Bloques V pendientes de completar
                </p>
                <p className="text-[11px] text-[#55534D]">
                  Este apartado se mantiene oculto hasta que decidas registrarlo.
                </p>
              </div>
              <DinkyMotionButton
                type="button"
                onClick={() => setMostrarBloquesVManual(true)}
                className="self-start sm:self-auto px-3 py-1.5 border border-[#181818]/25 bg-white hover:bg-[#181818] hover:text-[#F5F5F3] text-[#181818] text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap"
              >
                Completar bloques V
              </DinkyMotionButton>
            </div>
          ) : (
          <div
            ref={bloquesVSeccionRef}
            className="sm:col-span-2 lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 scroll-mt-6"
          >
          <div>
            <label className="block text-xs font-medium text-[#55534D] mb-1">
              Detalle (Bloque V)
            </label>
            <select
              value={form.Detalle_V}
              onChange={(e) => setForm({ ...form, Detalle_V: e.target.value })}
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            >
              <option value="">Seleccionar...</option>
              {DETALLE_V_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#55534D] mb-1">
              Origen (Bloque V)
            </label>
            <select
              value={form.Origen_V}
              onChange={(e) => setForm({ ...form, Origen_V: e.target.value })}
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            >
              <option value="">Seleccionar...</option>
              {ORIGEN_V_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#55534D] mb-1">
              Transformación (Bloque V)
            </label>
            <select
              value={form.Transformación_V}
              onChange={(e) =>
                setForm({ ...form, Transformación_V: e.target.value })
              }
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            >
              <option value="">Seleccionar...</option>
              {TRANSFORMACION_V_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#55534D] mb-1">
              Nombre verbalizado (Bloque V)
            </label>
            <input
              type="text"
              value={form.Nombre_V}
              onChange={(e) => setForm({ ...form, Nombre_V: e.target.value })}
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            />
          </div>
          </div>
          )}
        </div>

        {/* Bloque Verbalización guiada del tatuador paso a paso (CAMBIO 2, 7, 8) */}
        {clienteHizoRitual && (
          !mostrarSeccionVerbalizacion ? (
            <div
              ref={verbalizacionSeccionRef}
              className="border-t border-[#181818]/15 pt-6 scroll-mt-6"
            >
              <div className="p-4 rounded-[4px] border border-dashed border-[#181818]/25 dinky-paper-inset flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#181818]">
                    Verbalización guiada pendiente
                  </h4>
                  <p className="text-[11px] text-[#55534D] mt-0.5">
                    Este apartado permanece oculto hasta que decidas iniciar o completar la verbalización.
                  </p>
                </div>
                <DinkyMotionButton
                  type="button"
                  onClick={() => setMostrarVerbalizacionManual(true)}
                  className="self-start sm:self-auto px-3 py-1.5 border border-[#181818]/25 bg-white hover:bg-[#181818] hover:text-[#F5F5F3] text-[#181818] text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap"
                >
                  Completar verbalización
                </DinkyMotionButton>
              </div>
            </div>
          ) : (
        <div
          ref={verbalizacionSeccionRef}
          className="border-t border-[#181818]/15 pt-6 space-y-4 scroll-mt-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h4 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#181818]">
                Verbalización guiada
              </h4>
              <p className="text-xs text-[#55534D] mt-0.5">
                Flujo paso a paso en consulta para concretar y confirmar la figura.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {calidadResultado && (
                <MetalBadge label={calidadResultado} tono={tonoCalidadResultado} />
              )}
              {verbalizacion.Categoria && (
                <MetalBadge label={`Categoría: ${verbalizacion.Categoria}`} tono="cobre" />
              )}
              <span className="font-mono text-xs text-[#55534D] tabular-nums">
                Paso {pasoVerbalizacionPanel} de 5
              </span>
            </div>
          </div>

          {hayOrigenes && (
            <div className="p-3.5 dinky-paper-inset rounded-[4px] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-heading text-xs uppercase tracking-wider font-semibold text-[#181818]">
                  Origen de las respuestas del ritual
                </span>
                {calidadResultado && (
                  <span className="text-xs font-medium text-[#55534D]">
                    Marca: <strong className="text-[#181818]">{calidadResultado}</strong>
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1.5 text-xs">
                <div>
                  <span className="text-[#55534D]">Intento 1: </span>
                  <span className="text-[#181818]">
                    {verbalizacion.Intento_1 || 'Sin respuesta'}
                  </span>
                  {origenesRitual.Intento_1 && (
                    <span className={`ml-1.5 ${claseTextoOrigen(origenesRitual.Intento_1)}`}>
                      · {formatearOrigenEtiqueta(origenesRitual.Intento_1)}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-[#55534D]">Intento 2: </span>
                  <span className="text-[#181818]">
                    {verbalizacion.Intento_2 || 'Sin respuesta'}
                  </span>
                  {origenesRitual.Intento_2 && (
                    <span className={`ml-1.5 ${claseTextoOrigen(origenesRitual.Intento_2)}`}>
                      · {formatearOrigenEtiqueta(origenesRitual.Intento_2)}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-[#55534D]">Categoría: </span>
                  <span className="text-[#181818]">
                    {verbalizacion.Categoria || '—'}
                  </span>
                  {origenesRitual.Categoria && (
                    <span className={`ml-1.5 ${claseTextoOrigen(origenesRitual.Categoria)}`}>
                      · {formatearOrigenEtiqueta(origenesRitual.Categoria)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Barra de progreso interactiva */}
          <div className="space-y-2">
            <div className="w-full h-1.5 bg-[#E6DEC8] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#9E2A2B] transition-all duration-300"
                style={{ width: `${(pasoVerbalizacionPanel / 5) * 100}%` }}
              />
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {PASOS_VERBALIZACION_PANEL.map((p) => {
                const activo = pasoVerbalizacionPanel === p.numero;
                return (
                  <button
                    key={p.numero}
                    type="button"
                    onClick={() => setPasoVerbalizacionPanel(p.numero)}
                    className={`px-2 py-1.5 text-left rounded-[4px] border text-[11px] transition-colors truncate ${
                      activo
                        ? 'border-[#9E2A2B] bg-white font-semibold text-[#181818]'
                        : 'border-[#181818]/15 bg-[#F4F1EA] text-[#55534D] hover:text-[#181818]'
                    }`}
                    title={p.titulo}
                  >
                    <span className="font-mono mr-1">{p.numero}.</span>
                    <span className="hidden sm:inline">{p.titulo.split('·')[1]?.trim() || p.titulo}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {inconsistencia.tipo !== 'ninguna' && (
            <div
              role="status"
              className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] flex items-start gap-2.5"
            >
              <AlertTriangle
                className="w-4 h-4 text-[#991B1B] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-xs sm:text-sm font-medium text-[#991B1B]">
                {inconsistencia.mensaje}
              </p>
            </div>
          )}

          <div className="p-4 sm:p-5 dinky-paper-inset rounded-[4px] overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={`panel-verb-${pasoVerbalizacionPanel}`}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -14 }}
                transition={{ duration: reducedMotion ? 0.15 : 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                {pasoVerbalizacionPanel === 1 && (
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="detalle-verb-intento1"
                        className="block text-sm font-semibold text-[#181818]"
                      >
                        Intento 1 — Pregunta base
                      </label>
                      <p className="text-xs text-[#55534D] leading-relaxed mt-1">
                        {PREGUNTA_BASE_VERBALIZACION_GUIA}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        ref={inputIntento1PanelRef}
                        id="detalle-verb-intento1"
                        type="text"
                        value={verbalizacion.Intento_1}
                        onChange={(e) => {
                          const val = e.target.value;
                          const norm = val.trim().toLowerCase();
                          const usaConector = SUGERENCIAS_VERBALIZACION_1.some((s) =>
                            norm.startsWith(s.prefijoGuardado.toLowerCase()),
                          );
                          actualizarCampoVerbalizacion(
                            { Intento_1: val },
                            {
                              Intento_1: esRespuestaIndefinida(val)
                                ? 'Azar'
                                : usaConector
                                  ? 'Guiada'
                                  : 'Original',
                            },
                          );
                        }}
                        placeholder="Ej. Un colibrí, una brújula, un roble..."
                        className="dinky-input-paper flex-1 px-3 py-2 text-sm"
                      />
                      <motion.button
                        type="button"
                        animate={
                          sacudirSorpresaPanel1 && !reducedMotion
                            ? { rotate: [0, -3, 3, -2, 0] }
                            : { rotate: 0 }
                        }
                        transition={{ duration: 0.35 }}
                        onAnimationComplete={() => setSacudirSorpresaPanel1(false)}
                        onClick={() => {
                          setSacudirSorpresaPanel1(true);
                          setIdeaSorpresaPanel1((prev) =>
                            elegirIdeaAleatoriaSegura(prev),
                          );
                        }}
                        className="px-3.5 py-2 border border-[#181818]/25 bg-white hover:border-[#C87D55] text-xs font-medium text-[#181818] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Shuffle className="w-3.5 h-3.5 text-[#9E2A2B]" aria-hidden="true" />
                        Sorpréndeme
                      </motion.button>
                    </div>

                    {ideaSorpresaPanel1 && (
                      <div className="p-3 bg-white border border-[#181818]/15 rounded-[4px] space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[#55534D]">
                            Idea para inspirar la conversación
                          </span>
                          <button
                            type="button"
                            onClick={() => setIdeaSorpresaPanel1(null)}
                            className="text-xs text-[#55534D] hover:text-[#181818]"
                          >
                            Cerrar
                          </button>
                        </div>
                        <p className="font-serif italic text-sm text-[#181818]">
                          &ldquo;{ideaSorpresaPanel1}&rdquo;
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <DinkyMotionButton
                            type="button"
                            onClick={() => {
                              actualizarCampoVerbalizacion(
                                { Intento_1: ideaSorpresaPanel1 },
                                { Intento_1: 'Recomendada' },
                              );
                              setIdeaSorpresaPanel1(null);
                            }}
                            className="px-3 py-1.5 bg-[#181818] text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Usar idea
                          </DinkyMotionButton>
                          <DinkyMotionButton
                            type="button"
                            onClick={() =>
                              setIdeaSorpresaPanel1((prev) =>
                                elegirIdeaAleatoriaSegura(prev),
                              )
                            }
                            className="px-3 py-1.5 border border-[#181818]/20 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] inline-flex items-center gap-1"
                          >
                            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                            Otra idea
                          </DinkyMotionButton>
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-[#55534D]">
                        Conectores narrativos para desbloquear al cliente:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {SUGERENCIAS_VERBALIZACION_1.map((sug) => (
                          <button
                            key={sug.id}
                            type="button"
                            onClick={() => {
                              actualizarCampoVerbalizacion(
                                { Intento_1: `${sug.prefijoGuardado} ` },
                                { Intento_1: 'Guiada' },
                              );
                              setTimeout(() => {
                                inputIntento1PanelRef.current?.focus();
                              }, 0);
                            }}
                            className="px-2.5 py-1 text-xs border border-[#181818]/20 bg-white hover:border-[#9E2A2B] text-[#181818] rounded-[4px] transition-colors"
                          >
                            {sug.conector}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {pasoVerbalizacionPanel === 2 && (
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="detalle-verb-intento2"
                        className="block text-sm font-semibold text-[#181818]"
                      >
                        Intento 2 — Primer apoyo
                      </label>
                      <p className="text-xs text-[#181818] leading-relaxed mt-1">
                        {preguntaPaso2Panel}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        ref={inputIntento2PanelRef}
                        id="detalle-verb-intento2"
                        type="text"
                        value={verbalizacion.Intento_2}
                        onChange={(e) => {
                          const val = e.target.value;
                          const norm = val.trim().toLowerCase();
                          const usaConector = CONECTORES_ESCENA_INTENTO_2.some((c) =>
                            norm.startsWith(c.prefijo.toLowerCase()),
                          );
                          actualizarCampoVerbalizacion(
                            { Intento_2: val },
                            {
                              Intento_2: esRespuestaIndefinida(val)
                                ? 'Azar'
                                : usaConector
                                  ? 'Guiada'
                                  : 'Original',
                            },
                          );
                        }}
                        placeholder="Imagen o escena que surge al unir las tres cartas"
                        className="dinky-input-paper flex-1 px-3 py-2 text-sm"
                      />
                      <DinkyMotionButton
                        type="button"
                        onClick={() =>
                          setIdeaSorpresaPanel2((prev) =>
                            elegirIdeaAleatoriaSegura(prev),
                          )
                        }
                        className="px-3.5 py-2 border border-[#181818]/25 bg-white hover:border-[#C87D55] text-xs font-medium text-[#181818] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Shuffle className="w-3.5 h-3.5 text-[#9E2A2B]" aria-hidden="true" />
                        Sorpréndeme
                      </DinkyMotionButton>
                    </div>

                    {ideaSorpresaPanel2 && (
                      <div className="p-3 bg-white border border-[#181818]/15 rounded-[4px] space-y-2.5">
                        <p className="font-serif italic text-sm text-[#181818]">
                          &ldquo;{ideaSorpresaPanel2}&rdquo;
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <DinkyMotionButton
                            type="button"
                            onClick={() => {
                              actualizarCampoVerbalizacion(
                                { Intento_2: ideaSorpresaPanel2 },
                                { Intento_2: 'Recomendada' },
                              );
                              setIdeaSorpresaPanel2(null);
                            }}
                            className="px-3 py-1.5 bg-[#181818] text-[#F5F5F3] text-xs font-semibold rounded-[4px]"
                          >
                            Usar escena
                          </DinkyMotionButton>
                          <button
                            type="button"
                            onClick={() => setIdeaSorpresaPanel2(null)}
                            className="text-xs text-[#55534D] hover:text-[#181818]"
                          >
                            Cerrar
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-[#55534D]">
                        Conectores narrativos de escena:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {CONECTORES_ESCENA_INTENTO_2.map((con) => (
                          <button
                            key={con.id}
                            type="button"
                            onClick={() => {
                              actualizarCampoVerbalizacion(
                                { Intento_2: `${con.prefijo} ` },
                                { Intento_2: 'Guiada' },
                              );
                              setTimeout(() => {
                                inputIntento2PanelRef.current?.focus();
                              }, 0);
                            }}
                            className="px-2.5 py-1 text-xs border border-[#181818]/20 bg-white hover:border-[#9E2A2B] text-[#181818] rounded-[4px] transition-colors"
                          >
                            {con.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {pasoVerbalizacionPanel === 3 && (
                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="detalle-verb-intento3"
                        className="block text-sm font-semibold text-[#181818]"
                      >
                        Intento 3 — Propuesta del tatuador
                      </label>
                      <p className="text-xs text-[#55534D] mt-0.5">
                        Formula una figura concreta en consulta y registra si resonó con el cliente.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="detalle-verb-intento3"
                          className="block text-xs font-medium text-[#55534D] mb-1"
                        >
                          Propuesta sugerida
                        </label>
                        <input
                          id="detalle-verb-intento3"
                          type="text"
                          value={verbalizacion.Intento_3}
                          onChange={(e) =>
                            actualizarCampoVerbalizacion({ Intento_3: e.target.value })
                          }
                          placeholder="Propuesta de figura sugerida en consulta"
                          className="dinky-input-paper w-full px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-[#55534D] mb-1">
                          Confirmación de la propuesta
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {CONFIRMACIONES_VERBALIZACION.map((op) => {
                            const activa = verbalizacion.Intento_3_confirmacion === op;
                            return (
                              <button
                                key={op}
                                type="button"
                                onClick={() =>
                                  actualizarCampoVerbalizacion({
                                    Intento_3_confirmacion: activa ? '' : op,
                                  })
                                }
                                className={`px-3.5 py-2 text-xs font-medium border rounded-[4px] transition-colors ${
                                  activa
                                    ? 'border-[#9E2A2B] bg-white text-[#9E2A2B] font-semibold'
                                    : 'border-[#181818]/20 bg-white/80 text-[#55534D] hover:text-[#181818]'
                                }`}
                              >
                                {op}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {pasoVerbalizacionPanel === 4 && (
                  <div className="space-y-4">
                    <div>
                      <h5 className="text-sm font-semibold text-[#181818]">
                        Síntesis de figura y categoría
                      </h5>
                      <p className="text-xs text-[#55534D] mt-0.5">
                        Consolida la figura acordada, su categoría de respaldo y la confirmación final del cliente.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <label
                          htmlFor="detalle-verb-sintesis"
                          className="block text-xs font-medium text-[#55534D] mb-1"
                        >
                          Síntesis de figura
                        </label>
                        <input
                          id="detalle-verb-sintesis"
                          type="text"
                          value={verbalizacion.Sintesis_figura}
                          onChange={(e) =>
                            actualizarCampoVerbalizacion({
                              Sintesis_figura: e.target.value,
                            })
                          }
                          placeholder="Figura concreta acordada o verbalizada"
                          className="dinky-input-paper w-full px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="detalle-verb-categoria"
                          className="block text-xs font-medium text-[#55534D] mb-1"
                        >
                          Categoría
                        </label>
                        <select
                          id="detalle-verb-categoria"
                          value={verbalizacion.Categoria}
                          onChange={(e) =>
                            actualizarCampoVerbalizacion({
                              Categoria: e.target.value,
                            })
                          }
                          className="dinky-input-paper w-full px-3 py-2 text-sm"
                        >
                          <option value="">Sin categoría</option>
                          {CATEGORIAS_VERBALIZACION.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-3">
                        <span className="block text-xs font-medium text-[#55534D] mb-1.5">
                          Confirmación del cliente
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {CONFIRMACIONES_VERBALIZACION.map((op) => {
                            const activa = verbalizacion.Confirmacion_cliente === op;
                            return (
                              <button
                                key={op}
                                type="button"
                                onClick={() =>
                                  actualizarCampoVerbalizacion({
                                    Confirmacion_cliente: activa ? '' : op,
                                  })
                                }
                                className={`px-3.5 py-2 text-xs font-medium border rounded-[4px] transition-colors ${
                                  activa
                                    ? 'border-[#9E2A2B] bg-white text-[#9E2A2B] font-semibold'
                                    : 'border-[#181818]/20 bg-white/80 text-[#55534D] hover:text-[#181818]'
                                }`}
                              >
                                {op}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {pasoVerbalizacionPanel === 5 && (
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="detalle-verb-observaciones"
                        className="block text-sm font-semibold text-[#181818]"
                      >
                        Observaciones de verbalización
                      </label>
                      <p className="text-xs text-[#55534D] mt-0.5">
                        Matices de la conversación, resistencias o detalles simbólicos relevantes para el diseño.
                      </p>
                    </div>
                    <textarea
                      id="detalle-verb-observaciones"
                      rows={3}
                      value={verbalizacion.Observaciones_verbalizacion}
                      onChange={(e) =>
                        actualizarCampoVerbalizacion({
                          Observaciones_verbalizacion: e.target.value,
                        })
                      }
                      placeholder="Matices de la conversación, resistencias o detalles simbólicos..."
                      className="dinky-input-paper w-full px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="flex items-center justify-between pt-4 mt-4 border-t border-[#181818]/15">
              <DinkyMotionButton
                type="button"
                disabled={pasoVerbalizacionPanel <= 1}
                onClick={() =>
                  setPasoVerbalizacionPanel((p) => Math.max(1, p - 1))
                }
                className="px-3.5 py-1.5 border border-[#181818]/25 bg-white text-xs font-medium text-[#181818] rounded-[4px] hover:bg-[#F4F1EA] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Atrás
              </DinkyMotionButton>

              <DinkyMotionButton
                type="button"
                disabled={pasoVerbalizacionPanel >= 5}
                onClick={() =>
                  setPasoVerbalizacionPanel((p) => Math.min(5, p + 1))
                }
                className="px-4 py-1.5 bg-[#181818] text-[#F5F5F3] text-xs font-medium rounded-[4px] hover:bg-[#232629] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5"
              >
                Siguiente
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </DinkyMotionButton>
            </div>
          </div>
        </div>
          )
        )}

        {/* Múltiples piezas por sesión (CAMBIO 9) */}
        <div className="border-t border-[#181818]/15 pt-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h4 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#181818]">
                Piezas de la sesión ({piezasEditables.length})
              </h4>
              <p className="text-xs text-[#55534D] mt-0.5">
                La suma de centímetros de todas las piezas determina el total de sesiones recomendadas al guardar.
              </p>
            </div>
            {piezasEditables.length < 8 && (
              <DinkyMotionButton
                type="button"
                onClick={agregarPiezaASesion}
                className="px-3 py-1.5 border border-[#181818]/25 bg-[#F4F1EA] hover:bg-white text-xs font-semibold text-[#181818] rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5 text-[#9E2A2B]" aria-hidden="true" />
                Agregar otra pieza
              </DinkyMotionButton>
            )}
          </div>

          {piezasEditables.length > 1 && (
            <div className="p-3 dinky-paper-inset rounded-[4px] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#181818]">
                Total acumulado: <strong className="font-mono tabular-nums">{resumenPiezasPreview.totalCm} cm</strong> entre {piezasEditables.length} piezas
              </span>
              <span className="font-mono font-semibold text-[#9E2A2B] tabular-nums">
                Sesiones recomendadas totales: {resumenPiezasPreview.sesionesRecomendadasTotales || '—'}
              </span>
            </div>
          )}

          {piezasEditables.length > 1 && (
            <div className="space-y-3">
              {piezasEditables.map((pieza, idx) => {
                const diagPieza = resumenPiezasPreview.piezas[idx];
                return (
                  <div
                    key={`pieza-detalle-${idx}`}
                    className="p-4 dinky-paper-inset rounded-[4px] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181818]/10 pb-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-heading text-xs uppercase tracking-wider font-semibold text-[#181818]">
                          Pieza {idx + 1}
                        </span>
                        {diagPieza?.Arquetipo && diagPieza.Arquetipo !== 'No definido' && (
                          <MetalBadge label={diagPieza.Arquetipo} tono="cobre" />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => quitarPiezaDeSesion(idx)}
                        className="text-xs text-[#991B1B] hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                        Quitar
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <ZonaSelectField
                        value={pieza.Zona}
                        onChange={(nuevaZona) =>
                          actualizarPiezaEnIndice(idx, { Zona: nuevaZona })
                        }
                        label="Zona"
                        labelClassName="block text-xs font-medium text-[#55534D] mb-1"
                      />
                      <TamanoSelectField
                        value={pieza.Tamaño}
                        onChange={(nuevoTam) =>
                          actualizarPiezaEnIndice(idx, { Tamaño: nuevoTam })
                        }
                        labelClassName="block text-xs font-medium text-[#55534D] mb-1"
                      />
                      <div>
                        <label className="block text-xs font-medium text-[#55534D] mb-1">
                          Bloque I
                        </label>
                        <select
                          value={pieza.Bloque_I}
                          onChange={(e) =>
                            actualizarPiezaEnIndice(idx, { Bloque_I: e.target.value })
                          }
                          className="dinky-input-paper w-full px-3 py-2 text-xs"
                        >
                          <option value="">Sin definir</option>
                          {BLOQUE_I_OPCIONES.map((op) => (
                            <option key={op} value={op}>
                              {op}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#55534D] mb-1">
                          Bloque II
                        </label>
                        <select
                          value={pieza.Bloque_II}
                          onChange={(e) =>
                            actualizarPiezaEnIndice(idx, { Bloque_II: e.target.value })
                          }
                          className="dinky-input-paper w-full px-3 py-2 text-xs"
                        >
                          <option value="">Sin definir</option>
                          {BLOQUE_II_OPCIONES.map((op) => (
                            <option key={op} value={op}>
                              {op}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#55534D] mb-1">
                          Bloque III
                        </label>
                        <select
                          value={pieza.Bloque_III}
                          onChange={(e) =>
                            actualizarPiezaEnIndice(idx, { Bloque_III: e.target.value })
                          }
                          className="dinky-input-paper w-full px-3 py-2 text-xs"
                        >
                          <option value="">Sin definir</option>
                          {BLOQUE_III_OPCIONES.map((op) => (
                            <option key={op} value={op}>
                              {op}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#55534D] mb-1">
                          Bloque IV
                        </label>
                        <select
                          value={pieza.Bloque_IV}
                          onChange={(e) =>
                            actualizarPiezaEnIndice(idx, { Bloque_IV: e.target.value })
                          }
                          className="dinky-input-paper w-full px-3 py-2 text-xs"
                        >
                          <option value="">Sin definir</option>
                          {BLOQUE_IV_OPCIONES.map((op) => (
                            <option key={op} value={op}>
                              {op}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2 flex items-end">
                        <div className="text-xs text-[#55534D] bg-white/70 border border-[#181818]/15 rounded-[4px] px-3 py-2 w-full">
                          Presupuesto est.:{' '}
                          <span className="font-mono font-semibold text-[#181818]">
                            {diagPieza?.Presupuesto_estimado || '—'}
                          </span>
                          {' · '}Sesiones pieza:{' '}
                          <span className="font-mono font-semibold text-[#181818]">
                            {diagPieza?.Sesiones_recomendadas || '—'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-[#181818]/15 pt-6">
          <div>
            <label className="block text-xs font-medium text-[#55534D] mb-1">
              Fecha de sesión
            </label>
            <input
              type="date"
              value={form.Fecha_sesión}
              onChange={(e) => setForm({ ...form, Fecha_sesión: e.target.value })}
              className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
            />
            {(form.Fecha_sesión || '').trim() !== (sesion.Fecha_sesión || '').trim() && (
              <div className="mt-2 space-y-1">
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.log.Motivo}
                  value={motivoCambioFecha}
                  onChange={(e) => setMotivoCambioFecha(e.target.value)}
                  placeholder="Motivo del cambio (opcional)"
                  aria-label="Motivo del cambio de fecha"
                  className="dinky-input-paper w-full px-2.5 py-1.5 text-xs"
                />
                <p className="text-[11px] text-[#55534D]">
                  Se registrará en el historial al guardar.
                </p>
              </div>
            )}
          </div>
          <div>
            <label
              htmlFor="detalle-hora-sesion"
              className="block text-xs font-medium text-[#55534D] mb-1"
            >
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" aria-hidden="true" />
                Hora de sesión
              </span>
            </label>
            <input
              id="detalle-hora-sesion"
              type="time"
              value={form.Hora_sesión ?? ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  Hora_sesión: e.target.value.slice(
                    0,
                    BLUEPRINT_LIMITS.sesion.Hora_sesión,
                  ),
                })
              }
              className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="detalle-duracion-estimada"
              className="block text-xs font-medium text-[#55534D] mb-1"
            >
              Duración estimada (min)
            </label>
            <input
              id="detalle-duracion-estimada"
              type="number"
              min={0}
              max={1440}
              step={15}
              placeholder="Ej. 120"
              value={
                typeof form.Duracion_estimada === 'number'
                  ? form.Duracion_estimada
                  : ''
              }
              onChange={(e) => {
                const raw = e.target.value.trim();
                if (!raw) {
                  setForm({ ...form, Duracion_estimada: null });
                  return;
                }
                const num = Math.max(0, Math.min(1440, Math.round(Number(raw))));
                setForm({
                  ...form,
                  Duracion_estimada: Number.isFinite(num) ? num : null,
                });
              }}
              className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
            />
          </div>
          {esDueno && (
            <div>
              <label
                htmlFor="detalle-artista-asignado"
                className="block text-xs font-medium text-[#55534D] mb-1"
              >
                <span className="inline-flex items-center gap-1">
                  <User className="w-3 h-3" aria-hidden="true" />
                  Artista asignado
                </span>
              </label>
              <select
                id="detalle-artista-asignado"
                value={form.Artista_ID ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    Artista_ID: e.target.value.slice(
                      0,
                      BLUEPRINT_LIMITS.sesion.Artista_ID,
                    ),
                  })
                }
                className="dinky-input-paper w-full px-3 py-2 text-sm"
              >
                <option value="">Sin asignar</option>
                {artistas.map((art) => (
                  <option key={art.UID} value={art.UID}>
                    {art.Nombre} ({art.Rol}
                    {art.Estado === 'Inactivo' ? ' · Inactivo' : ''})
                  </option>
                ))}
                {form.Artista_ID &&
                  !artistas.some((a) => a.UID === form.Artista_ID) && (
                    <option value={form.Artista_ID}>
                      UID: {form.Artista_ID}
                    </option>
                  )}
              </select>
            </div>
          )}
          <EstiloSelectField
            value={form.Estilo}
            onChange={(nuevoEstilo) => setForm({ ...form, Estilo: nuevoEstilo })}
            labelClassName="block text-xs font-medium text-[#55534D] mb-1"
          />
          <TamanoSelectField
            value={form.Tamaño}
            onChange={(nuevoTamano) =>
              actualizarPiezaEnIndice(0, { Tamaño: nuevoTamano })
            }
            labelClassName="block text-xs font-medium text-[#55534D] mb-1"
          />
          <ZonaSelectField
            value={form.Zona}
            onChange={(nuevaZona) =>
              piezasEditables.length > 1
                ? setForm({ ...form, Zona: nuevaZona })
                : actualizarPiezaEnIndice(0, { Zona: nuevaZona })
            }
            labelClassName="block text-xs font-medium text-[#55534D] mb-1"
          />

          <div>
            <label className="block text-xs font-medium text-[#55534D] mb-1">
              Sesiones estimadas
            </label>
            <input
              type="text"
              value={form.Sesiones_estimadas}
              onChange={(e) =>
                setForm({ ...form, Sesiones_estimadas: e.target.value })
              }
              className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#55534D] mb-1">
              Nivel de detalle
            </label>
            <input
              type="text"
              value={form.Nivel_detalle}
              onChange={(e) =>
                setForm({ ...form, Nivel_detalle: e.target.value })
              }
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#55534D] mb-1">
              Cover up
            </label>
            <select
              value={form.Cover_up}
              onChange={(e) => setForm({ ...form, Cover_up: e.target.value })}
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            >
              <option value="">Sin especificar</option>
              <option value="No">No</option>
              <option value="Sí">Sí</option>
            </select>
          </div>
          {analisisPresupuesto && (
            <div className="sm:col-span-2 lg:col-span-4 p-4 dinky-paper-inset rounded-[4px] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#181818]">
                  Análisis de presupuesto
                </h4>
                {analisisPresupuesto.estado && (
                  <MetalBadge
                    label={analisisPresupuesto.estado}
                    tono={
                      analisisPresupuesto.estado === 'Atípico'
                        ? 'critico'
                        : analisisPresupuesto.estado === 'Bajo' ||
                            analisisPresupuesto.estado === 'Alto'
                          ? 'alerta'
                          : 'ok'
                    }
                  />
                )}
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-[#55534D]">Presupuesto del cliente</dt>
                  <dd className="font-mono font-semibold tabular-nums text-[#181818] mt-0.5">
                    {analisisPresupuesto.presupuestoCliente}
                  </dd>
                </div>
                {analisisPresupuesto.presupuestoArquetipo && (
                  <div>
                    <dt className="text-[#55534D]">Presupuesto del arquetipo</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#181818] mt-0.5">
                      {analisisPresupuesto.presupuestoArquetipo}
                    </dd>
                  </div>
                )}
              </dl>

              {analisisPresupuesto.recomendacion && (
                <p className="text-xs text-[#55534D] leading-relaxed border-t border-[#181818]/15 pt-2">
                  <span className="font-medium text-[#181818]">
                    Recomendación:{' '}
                  </span>
                  {analisisPresupuesto.recomendacion}
                </p>
              )}
            </div>
          )}
          <MontoAcordadoField
            montoAcordado={form.Monto_acordado}
            tipoMonto={form.Tipo_monto}
            notasPago={form.Notas_pago}
            onChange={({ Monto_acordado, Tipo_monto, Notas_pago }) =>
              setForm({
                ...form,
                Monto_acordado,
                Tipo_monto,
                Notas_pago,
              })
            }
            labelClassName="block text-xs font-medium text-[#55534D] mb-1"
          />

          {/* FIN.1 — Control financiero */}
          {(() => {
            const monedaActual = form.Moneda || 'USD';
            const esBs = monedaActual === 'Bs a tasa BCV';
            const acordadoNum = parsearMontoNumerico(form.Monto_acordado);
            const senaNum = parsearMontoNumerico(form.Sena_monto);
            const saldoNum = parsearMontoNumerico(form.Saldo_pendiente);
            const tasaNum = parsearMontoNumerico(form.Tasa_bcv);
            const mostrarEquivalente =
              tasaNum !== null &&
              tasaNum > 0 &&
              (acordadoNum !== null || senaNum !== null || saldoNum !== null);
            const puedeCalcularSaldo = acordadoNum !== null && senaNum !== null;
            const estadoBoceto = form.Boceto_estado || 'Pendiente';
            const tonoBoceto: 'ok' | 'alerta' | 'cobre' | 'critico' =
              estadoBoceto === 'Aprobado'
                ? 'ok'
                : estadoBoceto === 'Enviado'
                  ? 'cobre'
                  : estadoBoceto === 'Rechazado'
                    ? 'critico'
                    : 'alerta';
            const estadoRem = form.Recordatorio_48h_estado || 'Pendiente';
            const tonoRem: 'ok' | 'alerta' | 'cobre' | 'neutral' =
              estadoRem === 'Enviado'
                ? 'ok'
                : estadoRem === 'Programado'
                  ? 'cobre'
                  : estadoRem === 'Omitido'
                    ? 'neutral'
                    : 'alerta';
            return (
              <div className="no-print sm:col-span-2 lg:col-span-4 space-y-4">
                {/* NAV.6 — GRUPO 3: DINERO */}
                <div className="pt-2 border-t-2 border-[#181818]/18 space-y-3">
                  <button
                    type="button"
                    aria-expanded={grupoDineroAbierto}
                    onClick={() => setGrupoDineroAbierto((v) => !v)}
                    className="w-full flex items-center justify-between gap-3 text-left group"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-heading font-semibold uppercase tracking-[0.16em] text-[#55534D] group-hover:text-[#181818] transition-colors">
                        Dinero
                      </span>
                      <span className="text-[11px] text-[#6E7378]">
                        Control financiero · Comparación de tres vías · Condiciones de abono
                      </span>
                    </div>
                    {grupoDineroAbierto ? (
                      <ChevronDown className="w-4 h-4 text-[#55534D] shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#55534D] shrink-0" aria-hidden="true" />
                    )}
                  </button>
                  <div className={grupoDineroAbierto ? 'space-y-4' : 'hidden'}>
                <div
                  id="detalle-presupuesto-seccion"
                  ref={presupuestoSeccionRef}
                  className="p-4 rounded-[4px] border border-[#181818]/15 dinky-paper-inset space-y-4 scroll-mt-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181818]/15 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Wallet
                        className="w-4 h-4 text-[#9E2A2B]"
                        aria-hidden="true"
                      />
                      <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#181818]">
                        Control financiero
                      </h4>
                    </div>
                    <MetalBadge label={monedaActual} tono="neutral" />
                  </div>

                  {/* INV.7 — Pricing real: Horas estimadas y comparación junto al monto acordado */}
                  <div className="p-3.5 rounded-[4px] border border-[#181818]/15 bg-white/75 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Calculator
                          className="w-3.5 h-3.5 text-[#9E2A2B]"
                          aria-hidden="true"
                        />
                        <span className="font-heading text-[11px] font-semibold uppercase tracking-wider text-[#181818]">
                          Pricing real · Comparación
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={cargandoPricing}
                        onClick={() => void cargarDatosPricing()}
                        className="text-[11px] font-medium text-[#55534D] hover:text-[#181818] inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${cargandoPricing ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{cargandoPricing ? 'Actualizando...' : 'Recargar'}</span>
                      </button>
                    </div>

                    {errorPricing && (
                      <p className="text-[11px] text-[#991B1B]" role="alert">
                        {errorPricing}
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-start">
                      <div>
                        <div className="flex items-center justify-between gap-1.5 mb-1">
                          <label
                            htmlFor="fin-horas-estimadas"
                            className="block text-xs font-medium text-[#55534D]"
                          >
                            Horas estimadas (h)
                          </label>
                          {typeof form.Duracion_estimada === 'number' &&
                            form.Duracion_estimada > 0 &&
                            !(
                              typeof form.Horas_estimadas === 'number' &&
                              form.Horas_estimadas > 0
                            ) && (
                              <button
                                type="button"
                                onClick={() => {
                                  const hrs =
                                    Math.round((form.Duracion_estimada! / 60) * 100) /
                                    100;
                                  setHorasEstimadasInput(String(hrs));
                                  setForm((prev) =>
                                    prev ? { ...prev, Horas_estimadas: hrs } : prev,
                                  );
                                }}
                                className="text-[10px] font-medium text-[#9E2A2B] hover:underline whitespace-nowrap"
                              >
                                Usar {formatearHorasPricing(form.Duracion_estimada / 60)}
                              </button>
                            )}
                        </div>
                        <input
                          id="fin-horas-estimadas"
                          type="number"
                          step="any"
                          min={0}
                          max={BLUEPRINT_LIMITS.sesion.maxHorasEstimadas}
                          placeholder="Ej. 2.5"
                          value={horasEstimadasInput}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setHorasEstimadasInput(raw);
                            const limpio = raw.trim();
                            if (!limpio) {
                              setForm((prev) =>
                                prev ? { ...prev, Horas_estimadas: null } : prev,
                              );
                              return;
                            }
                            const num = Number(limpio);
                            if (
                              Number.isFinite(num) &&
                              num >= 0 &&
                              num <= BLUEPRINT_LIMITS.sesion.maxHorasEstimadas
                            ) {
                              setForm((prev) =>
                                prev ? { ...prev, Horas_estimadas: num } : prev,
                              );
                            }
                          }}
                          onBlur={() => {
                            const limpio = horasEstimadasInput.trim();
                            if (!limpio) {
                              setHorasEstimadasInput('');
                              setForm((prev) =>
                                prev ? { ...prev, Horas_estimadas: null } : prev,
                              );
                              return;
                            }
                            const num = Number(limpio);
                            if (!Number.isFinite(num) || num < 0) {
                              setHorasEstimadasInput(
                                typeof form.Horas_estimadas === 'number'
                                  ? String(form.Horas_estimadas)
                                  : '',
                              );
                              return;
                            }
                            const acotado =
                              Math.round(
                                Math.min(
                                  BLUEPRINT_LIMITS.sesion.maxHorasEstimadas,
                                  num,
                                ) * 10000,
                              ) / 10000;
                            setHorasEstimadasInput(String(acotado));
                            setForm((prev) =>
                              prev ? { ...prev, Horas_estimadas: acotado } : prev,
                            );
                          }}
                          className="dinky-input-paper w-full px-3 py-1.5 text-sm font-mono tabular-nums"
                        />
                        <p className="text-[10px] text-[#55534D] mt-1">
                          Se guarda al pulsar Guardar cambios.
                        </p>
                      </div>

                      <div className="p-2.5 rounded-[4px] bg-[#F4F1EA] border border-[#181818]/12 space-y-0.5">
                        <span className="block text-[10px] font-heading uppercase tracking-wider font-semibold text-[#55534D]">
                          Precio sugerido
                        </span>
                        {cargandoPricing && !pricingCargado ? (
                          <span className="block h-5 w-20 bg-[#181818]/10 rounded animate-pulse mt-1" />
                        ) : pricingSesion?.calculable &&
                          pricingSesion.precioSugerido !== null ? (
                          <>
                            <span className="block font-mono text-base font-semibold text-[#181818] tabular-nums">
                              {formatearMontoPricing(
                                pricingSesion.precioSugerido,
                                pricingSesion.monedaBase,
                              )}
                            </span>
                            <span className="block text-[10px] text-[#55534D] tabular-nums leading-snug">
                              Horas:{' '}
                              {formatearMontoPricing(
                                pricingSesion.costoManoObra ?? 0,
                                pricingSesion.monedaBase,
                              )}{' '}
                              + Mat.:{' '}
                              {formatearMontoPricing(
                                pricingSesion.materialEstimado ?? 0,
                                pricingSesion.monedaBase,
                              )}{' '}
                              + {pricingSesion.margenSeguridadPct ?? 0}%
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="block text-[11px] font-medium text-[#55534D] leading-snug">
                              {MENSAJE_FALTAN_DATOS_PRICING}
                            </span>
                            {pricingSesion && pricingSesion.faltantes.length > 0 && (
                              <span className="block text-[10px] text-[#55534D] leading-snug">
                                Falta: {pricingSesion.faltantes.join(', ')}.
                              </span>
                            )}
                          </>
                        )}
                      </div>

                      <div className="p-2.5 rounded-[4px] bg-[#F4F1EA]/70 border border-[#181818]/10 space-y-0.5">
                        <span className="block text-[10px] font-heading uppercase tracking-wider font-semibold text-[#55534D]">
                          Monto acordado
                        </span>
                        <span className="block font-mono text-base font-semibold text-[#181818] tabular-nums">
                          {acordadoNum !== null
                            ? formatearMontoPricing(acordadoNum, monedaActual)
                            : form.Monto_acordado.trim() || '—'}
                        </span>
                        <span className="block text-[10px] text-[#55534D]">
                          {monedaActual}
                        </span>
                      </div>

                      <div className="p-2.5 rounded-[4px] bg-[#F4F1EA]/70 border border-[#181818]/10 space-y-0.5">
                        <span className="block text-[10px] font-heading uppercase tracking-wider font-semibold text-[#55534D]">
                          Diferencia
                        </span>
                        {pricingSesion?.diferencia !== null &&
                        pricingSesion?.diferencia !== undefined ? (
                          <>
                            <span
                              className={`block font-mono text-base font-semibold tabular-nums ${
                                pricingSesion.diferencia >= 0
                                  ? 'text-[#166534]'
                                  : 'text-[#991B1B]'
                              }`}
                            >
                              {formatearDiferenciaPricing(
                                pricingSesion.diferencia,
                                pricingSesion.monedaBase,
                              )}
                            </span>
                            <span className="block text-[10px] text-[#55534D]">
                              Acordado − sugerido
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="block font-mono text-base font-semibold text-[#55534D] tabular-nums">
                              —
                            </span>
                            <span className="block text-[10px] text-[#55534D]">
                              {pricingSesion?.monedaDistinta
                                ? 'Otra moneda'
                                : pricingSesion?.calculable && acordadoNum === null
                                  ? 'Sin monto acordado'
                                  : 'Acordado − sugerido'}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {pricingSesion &&
                      (pricingSesion.hayMonedaBaseNoUsd ||
                        pricingSesion.monedaDistinta ||
                        pricingSesion.hayUnidadesDistintas) && (
                        <div className="text-[11px] text-[#92400E] bg-[#FFFBEB] border border-[#F59E0B]/60 rounded-[4px] px-2.5 py-1.5 space-y-0.5">
                          {pricingSesion.hayMonedaBaseNoUsd && (
                            <p>
                              La moneda base en Parámetros es {pricingSesion.monedaBase}, mientras que los precios de ítems se guardan en USD; no se aplica conversión automática.
                            </p>
                          )}
                          {pricingSesion.monedaDistinta && (
                            <p>
                              La sesión está en {pricingSesion.monedaSesion} y Parámetros en {pricingSesion.monedaBase}; no se calcula la diferencia automáticamente.
                            </p>
                          )}
                          {pricingSesion.hayUnidadesDistintas && (
                            <p>
                              Algún ítem de la receta usa una unidad distinta a su stock; revisa la receta del estilo.
                            </p>
                          )}
                        </div>
                      )}
                  </div>

                  {/* PRIC.1 — Pricing de tres vías (cliente, arquetipo, precio sugerido) */}
                  <div className="p-3.5 rounded-[4px] border border-[#181818]/15 bg-white/75 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Scale
                          className="w-3.5 h-3.5 text-[#9E2A2B]"
                          aria-hidden="true"
                        />
                        <span className="font-heading text-[11px] font-semibold uppercase tracking-wider text-[#181818]">
                          Comparación de tres vías
                        </span>
                      </div>
                      <span className="text-[10px] text-[#55534D]">
                        Presupuesto del cliente · Arquetipo · Precio sugerido
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="p-2.5 rounded-[4px] bg-[#F4F1EA]/80 border border-[#181818]/12 space-y-0.5">
                        <span className="block text-[10px] font-heading uppercase tracking-wider font-semibold text-[#55534D]">
                          Presupuesto del cliente
                        </span>
                        <span className="block font-mono text-base font-semibold text-[#181818] tabular-nums">
                          {comparacionTresVias.presupuestoClienteTexto || '—'}
                        </span>
                        <span className="block text-[10px] text-[#55534D]">
                          {comparacionTresVias.presupuestoClienteTexto
                            ? 'USD referencial'
                            : 'Sin registrar'}
                        </span>
                      </div>

                      <div className="p-2.5 rounded-[4px] bg-[#F4F1EA]/80 border border-[#181818]/12 space-y-0.5">
                        <span className="block text-[10px] font-heading uppercase tracking-wider font-semibold text-[#55534D]">
                          Rango del arquetipo
                        </span>
                        <span className="block font-mono text-base font-semibold text-[#181818] tabular-nums">
                          {comparacionTresVias.rangoArquetipoTexto || '—'}
                        </span>
                        <span className="block text-[10px] text-[#55534D]">
                          {comparacionTresVias.rangoArquetipoTexto
                            ? !esNoDefinido
                              ? `${form.Arquetipo} · USD`
                              : 'USD referencial'
                            : 'Sin definir'}
                        </span>
                      </div>

                      <div className="p-2.5 rounded-[4px] bg-[#F4F1EA] border border-[#181818]/15 space-y-0.5">
                        <span className="block text-[10px] font-heading uppercase tracking-wider font-semibold text-[#55534D]">
                          Precio sugerido
                        </span>
                        {cargandoPricing && !pricingCargado ? (
                          <span className="block h-5 w-20 bg-[#181818]/10 rounded animate-pulse mt-1" />
                        ) : pricingSesion?.calculable &&
                          pricingSesion.precioSugerido !== null ? (
                          <>
                            <span className="block font-mono text-base font-semibold text-[#181818] tabular-nums">
                              {formatearMontoPricing(
                                pricingSesion.precioSugerido,
                                pricingSesion.monedaBase,
                              )}
                            </span>
                            <span className="block text-[10px] text-[#55534D]">
                              {pricingSesion.monedaBase} · cálculo real
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="block font-mono text-base font-semibold text-[#55534D] tabular-nums">
                              —
                            </span>
                            <span className="block text-[10px] text-[#55534D]">
                              Faltan datos de pricing
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {/* 1. Cliente vs. arquetipo */}
                      <div className="p-2.5 rounded-[4px] border border-[#181818]/12 bg-white space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[10px] font-heading uppercase tracking-wider font-semibold text-[#55534D]">
                            Cliente vs. arquetipo
                          </span>
                          {comparacionTresVias.clienteVsArquetipo.estado && (
                            <MetalBadge
                              label={comparacionTresVias.clienteVsArquetipo.estado}
                              tono={
                                comparacionTresVias.clienteVsArquetipo.estado ===
                                'Atípico'
                                  ? 'critico'
                                  : comparacionTresVias.clienteVsArquetipo.estado ===
                                        'Bajo' ||
                                      comparacionTresVias.clienteVsArquetipo.estado ===
                                        'Alto'
                                    ? 'alerta'
                                    : 'ok'
                              }
                            />
                          )}
                        </div>
                        <span
                          className={`block font-mono text-sm font-semibold tabular-nums ${
                            comparacionTresVias.clienteVsArquetipo.estado === 'Atípico'
                              ? 'text-[#991B1B]'
                              : comparacionTresVias.clienteVsArquetipo.estado ===
                                    'Bajo' ||
                                  comparacionTresVias.clienteVsArquetipo.estado ===
                                    'Alto'
                                ? 'text-[#92400E]'
                                : comparacionTresVias.clienteVsArquetipo.estado ===
                                    'Alineado'
                                  ? 'text-[#166534]'
                                  : 'text-[#55534D]'
                          }`}
                        >
                          {comparacionTresVias.clienteVsArquetipo.valorPrincipal}
                        </span>
                        <span className="block text-[10px] text-[#55534D] leading-snug">
                          {comparacionTresVias.clienteVsArquetipo.detalle}
                        </span>
                      </div>

                      {/* 2. Cliente vs. precio sugerido */}
                      <div className="p-2.5 rounded-[4px] border border-[#181818]/12 bg-white space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[10px] font-heading uppercase tracking-wider font-semibold text-[#55534D]">
                            Cliente vs. sugerido
                          </span>
                          {comparacionTresVias.clienteVsSugerido.relacion !==
                            'sin_datos' && (
                            <MetalBadge
                              label={comparacionTresVias.clienteVsSugerido.etiqueta}
                              tono={
                                comparacionTresVias.clienteVsSugerido.relacion ===
                                'sugerido_mayor'
                                  ? 'critico'
                                  : comparacionTresVias.clienteVsSugerido.relacion ===
                                        'sugerido_menor' ||
                                      comparacionTresVias.clienteVsSugerido.relacion ===
                                        'igual'
                                    ? 'ok'
                                    : comparacionTresVias.clienteVsSugerido.relacion ===
                                        'dentro_rango'
                                      ? 'cobre'
                                      : comparacionTresVias.clienteVsSugerido
                                            .relacion === 'moneda_distinta'
                                        ? 'alerta'
                                        : 'neutral'
                              }
                            />
                          )}
                        </div>
                        <span
                          className={`block font-mono text-sm font-semibold tabular-nums ${
                            comparacionTresVias.clienteVsSugerido.relacion ===
                            'sugerido_mayor'
                              ? 'text-[#991B1B]'
                              : comparacionTresVias.clienteVsSugerido.relacion ===
                                    'sugerido_menor' ||
                                  comparacionTresVias.clienteVsSugerido.relacion ===
                                    'igual'
                                ? 'text-[#166534]'
                                : comparacionTresVias.clienteVsSugerido.relacion ===
                                    'dentro_rango'
                                  ? 'text-[#181818]'
                                  : comparacionTresVias.clienteVsSugerido.relacion ===
                                      'moneda_distinta'
                                    ? 'text-[#92400E]'
                                    : 'text-[#55534D]'
                          }`}
                        >
                          {comparacionTresVias.clienteVsSugerido.valorPrincipal}
                        </span>
                        <span className="block text-[10px] text-[#55534D] leading-snug">
                          {comparacionTresVias.clienteVsSugerido.detalle}
                        </span>
                      </div>

                      {/* 3. Arquetipo vs. precio sugerido */}
                      <div className="p-2.5 rounded-[4px] border border-[#181818]/12 bg-white space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[10px] font-heading uppercase tracking-wider font-semibold text-[#55534D]">
                            Arquetipo vs. sugerido
                          </span>
                          {comparacionTresVias.arquetipoVsSugerido.relacion !==
                            'sin_datos' && (
                            <MetalBadge
                              label={comparacionTresVias.arquetipoVsSugerido.etiqueta}
                              tono={
                                comparacionTresVias.arquetipoVsSugerido.relacion ===
                                'sugerido_mayor'
                                  ? 'alerta'
                                  : comparacionTresVias.arquetipoVsSugerido.relacion ===
                                        'sugerido_menor' ||
                                      comparacionTresVias.arquetipoVsSugerido
                                        .relacion === 'igual'
                                    ? 'ok'
                                    : comparacionTresVias.arquetipoVsSugerido
                                          .relacion === 'dentro_rango'
                                      ? 'cobre'
                                      : comparacionTresVias.arquetipoVsSugerido
                                            .relacion === 'moneda_distinta'
                                        ? 'alerta'
                                        : 'neutral'
                              }
                            />
                          )}
                        </div>
                        <span
                          className={`block font-mono text-sm font-semibold tabular-nums ${
                            comparacionTresVias.arquetipoVsSugerido.relacion ===
                            'sugerido_mayor'
                              ? 'text-[#92400E]'
                              : comparacionTresVias.arquetipoVsSugerido.relacion ===
                                    'sugerido_menor' ||
                                  comparacionTresVias.arquetipoVsSugerido.relacion ===
                                    'igual'
                                ? 'text-[#166534]'
                                : comparacionTresVias.arquetipoVsSugerido.relacion ===
                                    'dentro_rango'
                                  ? 'text-[#181818]'
                                  : comparacionTresVias.arquetipoVsSugerido.relacion ===
                                      'moneda_distinta'
                                    ? 'text-[#92400E]'
                                    : 'text-[#55534D]'
                          }`}
                        >
                          {comparacionTresVias.arquetipoVsSugerido.valorPrincipal}
                        </span>
                        <span className="block text-[10px] text-[#55534D] leading-snug">
                          {comparacionTresVias.arquetipoVsSugerido.detalle}
                        </span>
                      </div>
                    </div>

                    {comparacionTresVias.avisoClienteVsSugerido && (
                      <div
                        role={
                          comparacionTresVias.avisoClienteVsSugerido.tipo === 'alerta'
                            ? 'alert'
                            : 'status'
                        }
                        className={`flex items-start gap-2 rounded-[4px] border px-3 py-2 text-xs leading-snug ${
                          comparacionTresVias.avisoClienteVsSugerido.tipo === 'alerta'
                            ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                            : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                        }`}
                      >
                        {comparacionTresVias.avisoClienteVsSugerido.tipo ===
                        'alerta' ? (
                          <AlertTriangle
                            className="w-4 h-4 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <CheckCircle2
                            className="w-4 h-4 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {comparacionTresVias.avisoClienteVsSugerido.texto}
                        </span>
                      </div>
                    )}

                    {comparacionTresVias.clienteVsSugerido.relacion ===
                      'rango_abierto' && (
                      <div
                        role="note"
                        className="flex items-start gap-2 rounded-[4px] border border-[#181818]/15 bg-[#F4F1EA] px-3 py-2 text-[11px] text-[#55534D] leading-snug"
                      >
                        <Info
                          className="w-3.5 h-3.5 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>
                          El cliente indicó un rango abierto ({comparacionTresVias.presupuestoClienteTexto}). Confirma su tope máximo para validar si cubre el precio sugerido.
                        </span>
                      </div>
                    )}

                    {comparacionTresVias.monedaNoCompatibleConUsd &&
                      pricingSesion?.calculable && (
                        <div
                          role="note"
                          className="flex items-start gap-2 rounded-[4px] border border-[#F59E0B]/60 bg-[#FFFBEB] px-3 py-2 text-[11px] text-[#92400E] leading-snug"
                        >
                          <Info
                            className="w-3.5 h-3.5 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>
                            Los presupuestos del cliente y del arquetipo están en USD y Parámetros usa {comparacionTresVias.monedaBase}; las diferencias contra el precio sugerido no se calculan automáticamente.
                          </span>
                        </div>
                      )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div>
                      <label
                        htmlFor="fin-monto-acordado"
                        className="block text-xs font-medium text-[#55534D] mb-1"
                      >
                        Monto acordado
                      </label>
                      <input
                        id="fin-monto-acordado"
                        type="text"
                        maxLength={BLUEPRINT_LIMITS.sesion.Monto_acordado}
                        placeholder={esBs ? 'Ej. 7300' : 'Ej. 200'}
                        value={form.Monto_acordado}
                        onChange={(e) =>
                          setForm({ ...form, Monto_acordado: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="fin-moneda"
                        className="block text-xs font-medium text-[#55534D] mb-1"
                      >
                        Moneda
                      </label>
                      <select
                        id="fin-moneda"
                        value={form.Moneda ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, Moneda: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm"
                      >
                        <option value="">USD (por defecto)</option>
                        {MONEDAS_SESION_OPCIONES.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="fin-tasa-bcv"
                        className="block text-xs font-medium text-[#55534D] mb-1"
                      >
                        Tasa BCV (Bs/USD)
                      </label>
                      <input
                        id="fin-tasa-bcv"
                        type="text"
                        maxLength={BLUEPRINT_LIMITS.sesion.Tasa_bcv}
                        placeholder="Ej. 36.50"
                        value={form.Tasa_bcv ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, Tasa_bcv: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="fin-sena-monto"
                        className="block text-xs font-medium text-[#55534D] mb-1"
                      >
                        Seña pagada (monto)
                      </label>
                      <input
                        id="fin-sena-monto"
                        type="text"
                        maxLength={BLUEPRINT_LIMITS.sesion.Sena_monto}
                        placeholder={esBs ? 'Ej. 1825' : 'Ej. 50'}
                        value={form.Sena_monto ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, Sena_monto: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="fin-sena-fecha"
                        className="block text-xs font-medium text-[#55534D] mb-1"
                      >
                        Seña pagada (fecha)
                      </label>
                      <input
                        id="fin-sena-fecha"
                        type="date"
                        value={form.Sena_fecha ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, Sena_fecha: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="fin-sena-metodo"
                        className="block text-xs font-medium text-[#55534D] mb-1"
                      >
                        Seña pagada (método)
                      </label>
                      <select
                        id="fin-sena-metodo"
                        value={form.Sena_metodo ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, Sena_metodo: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm"
                      >
                        <option value="">Sin especificar</option>
                        {METODOS_PAGO_OPCIONES.map((mp) => (
                          <option key={mp} value={mp}>
                            {mp}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label
                          htmlFor="fin-saldo-pendiente"
                          className="block text-xs font-medium text-[#55534D]"
                        >
                          Saldo pendiente
                        </label>
                        <button
                          type="button"
                          disabled={!puedeCalcularSaldo}
                          onClick={() => {
                            if (acordadoNum === null || senaNum === null) return;
                            const diff = Math.max(
                              0,
                              Math.round((acordadoNum - senaNum) * 100) / 100,
                            );
                            setForm({ ...form, Saldo_pendiente: String(diff) });
                          }}
                          className="text-[11px] font-medium text-[#9E2A2B] hover:underline disabled:opacity-40 disabled:no-underline"
                        >
                          Calcular
                        </button>
                      </div>
                      <input
                        id="fin-saldo-pendiente"
                        type="text"
                        maxLength={BLUEPRINT_LIMITS.sesion.Saldo_pendiente}
                        placeholder={esBs ? 'Ej. 5475' : 'Ej. 150'}
                        value={form.Saldo_pendiente ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, Saldo_pendiente: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="fin-fecha-abono"
                        className="block text-xs font-medium text-[#55534D] mb-1"
                      >
                        Fecha de abono
                      </label>
                      <input
                        id="fin-fecha-abono"
                        type="date"
                        value={form.Fecha_abono ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, Fecha_abono: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="fin-metodo-pago"
                        className="block text-xs font-medium text-[#55534D] mb-1"
                      >
                        Método de pago
                      </label>
                      <select
                        id="fin-metodo-pago"
                        value={form.Metodo_pago ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, Metodo_pago: e.target.value })
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm"
                      >
                        <option value="">Sin especificar</option>
                        {METODOS_PAGO_OPCIONES.map((mp) => (
                          <option key={mp} value={mp}>
                            {mp}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {mostrarEquivalente && tasaNum !== null && (
                    <div className="pt-2.5 border-t border-[#181818]/12 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#55534D]">
                      <span className="font-medium text-[#181818]">
                        Equivalente a tasa BCV ({tasaNum}):
                      </span>
                      {acordadoNum !== null && (
                        <span className="font-mono tabular-nums">
                          Acordado:{' '}
                          {esBs
                            ? formatearMonto(acordadoNum / tasaNum, 'USD')
                            : formatearMonto(acordadoNum * tasaNum, 'Bs a tasa BCV')}
                        </span>
                      )}
                      {senaNum !== null && (
                        <span className="font-mono tabular-nums">
                          Seña:{' '}
                          {esBs
                            ? formatearMonto(senaNum / tasaNum, 'USD')
                            : formatearMonto(senaNum * tasaNum, 'Bs a tasa BCV')}
                        </span>
                      )}
                      {saldoNum !== null && (
                        <span className="font-mono tabular-nums">
                          Saldo:{' '}
                          {esBs
                            ? formatearMonto(saldoNum / tasaNum, 'USD')
                            : formatearMonto(saldoNum * tasaNum, 'Bs a tasa BCV')}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Condiciones de abono dentro de GRUPO 3: DINERO */}
                <div className="p-4 rounded-[4px] border border-[#181818]/15 bg-white/60 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="detalle-condiciones-abono"
                      className="block text-xs font-semibold text-[#181818]"
                    >
                      Condiciones de abono
                    </label>
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        void navigator.clipboard
                          ?.writeText(CONDICIONES_ABONO_TEXTO)
                          .then(() => setCondicionesCopiadas(true))
                          .catch(() => {});
                      }}
                      className="px-2.5 py-1 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-[#E6DEC8] rounded-[4px] text-xs font-medium text-[#181818] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      {condicionesCopiadas ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                          Copiadas
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          Copiar texto
                        </>
                      )}
                    </DinkyMotionButton>
                  </div>
                  <div
                    id="detalle-condiciones-abono"
                    className="p-3.5 dinky-paper-inset rounded-[4px] text-xs text-[#181818] leading-relaxed whitespace-pre-line"
                  >
                    {CONDICIONES_ABONO_TEXTO}
                  </div>
                </div>
                  </div>
                </div>

                {/* NAV.6 — GRUPO 4: SEGUIMIENTO */}
                <div className="pt-3 border-t-2 border-[#181818]/18 space-y-3">
                  <button
                    type="button"
                    aria-expanded={grupoSeguimientoAbierto}
                    onClick={() => setGrupoSeguimientoAbierto((v) => !v)}
                    className="w-full flex items-center justify-between gap-3 text-left group"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-heading font-semibold uppercase tracking-[0.16em] text-[#55534D] group-hover:text-[#181818] transition-colors">
                        Seguimiento
                      </span>
                      <span className="text-[11px] text-[#6E7378]">
                        Diseño · Post-cuidado · Material descontado · Recordatorios
                      </span>
                    </div>
                    {grupoSeguimientoAbierto ? (
                      <ChevronDown className="w-4 h-4 text-[#55534D] shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#55534D] shrink-0" aria-hidden="true" />
                    )}
                  </button>
                  <div className={grupoSeguimientoAbierto ? 'space-y-4' : 'hidden'}>

                {/* MAT.1 — Registro de material usado por sesión */}
                <div className="p-4 rounded-[4px] border border-[#181818]/15 dinky-paper-inset space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181818]/15 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Package
                        className="w-4 h-4 text-[#9E2A2B]"
                        aria-hidden="true"
                      />
                      <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#181818]">
                        Material usado
                      </h4>
                      <MetalBadge
                        label={String(listaMaterialUsado.length)}
                        tono={listaMaterialUsado.length > 0 ? 'cobre' : 'neutral'}
                      />
                    </div>
                    <DinkyMotionButton
                      type="button"
                      disabled={cargandoPricing}
                      onClick={handlePrellenarMaterialDesdeReceta}
                      className="px-3 py-1.5 border border-[#181818]/25 bg-white hover:bg-[#181818] hover:text-[#F5F5F3] text-[#181818] text-[11px] font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                    >
                      Prellenar desde receta
                    </DinkyMotionButton>
                  </div>

                  {form.Estado === 'Finalizada' && (
                    <p className="text-[11px] text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-[4px] px-3 py-2">
                      Sesión finalizada: revisa y ajusta el material realmente utilizado antes de guardar.
                    </p>
                  )}

                  {avisoMaterialUsado && (
                    <div
                      role={avisoMaterialUsado.tipo === 'error' ? 'alert' : 'status'}
                      className={`p-2.5 rounded-[4px] border text-xs ${
                        avisoMaterialUsado.tipo === 'ok'
                          ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                          : avisoMaterialUsado.tipo === 'info'
                            ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                            : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                      }`}
                    >
                      {avisoMaterialUsado.texto}
                    </div>
                  )}

                  {listaMaterialUsado.length === 0 ? (
                    <p className="text-xs text-[#55534D]">
                      Aún no hay material registrado para esta sesión. Agrega ítems manualmente o usa «Prellenar desde receta».
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {listaMaterialUsado.map((m, idx) => {
                        const infoItem = pricingItems.find(
                          (it) => it.ID_item === m.item_id,
                        );
                        return (
                          <li
                            key={`${m.item_id}-${idx}`}
                            className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-white/80 border border-[#181818]/10 rounded-[4px]"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-medium text-[#181818] truncate">
                                {infoItem?.Nombre || m.item_id}
                              </p>
                              <p className="text-[10px] font-mono text-[#55534D]">
                                {m.item_id}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={m.cantidad}
                                aria-label={`Cantidad de ${infoItem?.Nombre || m.item_id}`}
                                onChange={(e) =>
                                  handleActualizarCantidadMaterial(
                                    idx,
                                    e.target.value,
                                  )
                                }
                                className="dinky-input-paper w-20 px-2 py-1 text-xs font-mono text-right"
                              />
                              <span className="text-xs text-[#55534D] min-w-[44px]">
                                {m.unidad}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleEliminarMaterialUsado(idx)}
                                aria-label={`Quitar ${infoItem?.Nombre || m.item_id}`}
                                className="p-1 text-[#991B1B] hover:bg-[#FEF2F2] rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <div className="pt-2 border-t border-[#181818]/10 flex flex-col sm:flex-row sm:items-end gap-2">
                    <div className="flex-1 min-w-0">
                      <label
                        htmlFor="mat-usado-item"
                        className="block text-[11px] font-medium text-[#55534D] mb-1"
                      >
                        Ítem de inventario
                      </label>
                      <select
                        id="mat-usado-item"
                        value={nuevoMaterialItemId}
                        onChange={(e) => setNuevoMaterialItemId(e.target.value)}
                        className="dinky-input-paper w-full px-2.5 py-1.5 text-xs"
                      >
                        <option value="">Seleccionar ítem...</option>
                        {pricingItems.map((it) => (
                          <option key={it.ID_item} value={it.ID_item}>
                            {it.Nombre} ({it.Unidad})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="w-full sm:w-28">
                      <label
                        htmlFor="mat-usado-cantidad"
                        className="block text-[11px] font-medium text-[#55534D] mb-1"
                      >
                        Cantidad
                      </label>
                      <input
                        id="mat-usado-cantidad"
                        type="number"
                        min="0.01"
                        step="any"
                        value={nuevoMaterialCantidad}
                        onChange={(e) => setNuevoMaterialCantidad(e.target.value)}
                        className="dinky-input-paper w-full px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                    <DinkyMotionButton
                      type="button"
                      onClick={handleAgregarMaterialUsado}
                      className="px-3 py-1.5 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs font-medium rounded-[4px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Agregar ítem
                    </DinkyMotionButton>
                  </div>

                  <p className="text-[11px] text-[#55534D]">
                    Los cambios en «Material usado» se guardan al pulsar «Guardar y recalcular».
                  </p>
                </div>

                {/* INV.8 — Material descontado al finalizar */}
                {(form.Estado === 'Finalizada' ||
                  salidasSesion.length > 0 ||
                  resultadoDescuento !== null ||
                  errorMovimientosSesion !== null) && (
                  <div className="p-4 rounded-[4px] border border-[#181818]/15 dinky-paper-inset space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181818]/15 pb-2.5">
                      <div className="flex items-center gap-2">
                        <Package
                          className="w-4 h-4 text-[#9E2A2B]"
                          aria-hidden="true"
                        />
                        <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#181818]">
                          Material descontado
                        </h4>
                        <MetalBadge
                          label={String(salidasSesion.length)}
                          tono={salidasSesion.length > 0 ? 'ok' : 'neutral'}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={cargandoMovimientosSesion}
                        onClick={() =>
                          void cargarMovimientosSesion(form.ID_sesion)
                        }
                        className="text-[11px] font-medium text-[#55534D] hover:text-[#181818] inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${cargandoMovimientosSesion ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>
                          {cargandoMovimientosSesion
                            ? 'Actualizando...'
                            : 'Recargar'}
                        </span>
                      </button>
                    </div>

                    {errorMovimientosSesion && (
                      <p className="text-xs text-[#991B1B]" role="alert">
                        {errorMovimientosSesion}
                      </p>
                    )}

                    {cargandoMovimientosSesion && salidasSesion.length === 0 ? (
                      <div className="space-y-2 animate-pulse">
                        <div className="h-8 bg-[#181818]/10 rounded" />
                        <div className="h-8 bg-[#181818]/10 rounded" />
                      </div>
                    ) : salidasSesion.length === 0 ? (
                      <p className="text-xs text-[#55534D]">
                        {resultadoDescuento?.estado === 'sin_receta'
                          ? resultadoDescuento.mensajeSinReceta ||
                            'Este estilo no tiene receta definida. No se descontó material.'
                          : 'No hay salidas de material registradas para esta sesión.'}
                      </p>
                    ) : (
                      <ul className="border border-[#181818]/15 rounded-[4px] bg-white/70 divide-y divide-[#181818]/10 text-xs">
                        {salidasSesion.map((mov) => {
                          const itemCatalogo = indicePricing.mapaItems.get(
                            mov.Item_ID,
                          );
                          const itemReciente =
                            resultadoDescuento?.descontados.find(
                              (d) =>
                                d.movimientoId === mov.ID_movimiento ||
                                d.itemId === mov.Item_ID,
                            );
                          const nombre =
                            itemCatalogo?.Nombre ||
                            itemReciente?.nombre ||
                            mov.Item_ID;
                          const unidad =
                            itemCatalogo?.Unidad || itemReciente?.unidad || '';
                          return (
                            <li
                              key={mov.ID_movimiento}
                              className="px-3 py-2 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="font-medium text-[#181818] truncate">
                                  {nombre}
                                </p>
                                <p className="text-[11px] text-[#55534D]">
                                  {mov.Motivo} ·{' '}
                                  {formatearFechaHoraLog(mov.Fecha)}
                                </p>
                              </div>
                              <span className="font-mono font-semibold text-[#991B1B] tabular-nums whitespace-nowrap shrink-0">
                                −
                                {mov.Cantidad.toLocaleString('es-VE', {
                                  maximumFractionDigits: 4,
                                })}
                                {unidad ? ` ${unidad}` : ''}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    <p className="text-[11px] text-[#55534D]">
                      Los movimientos de salida son inmutables y no se revierten si la sesión cambia de estado. Para corregir el stock, registra un movimiento de tipo <strong>Ajuste</strong> en Inventario.
                    </p>
                  </div>
                )}

                {/* SEG.1 — Seguimiento de diseño */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-4 rounded-[4px] border border-[#181818]/15 dinky-paper-inset space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181818]/15 pb-2.5">
                      <div className="flex items-center gap-2">
                        <PenTool
                          className="w-4 h-4 text-[#9E2A2B]"
                          aria-hidden="true"
                        />
                        <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#181818]">
                          Seguimiento de diseño
                        </h4>
                      </div>
                      <MetalBadge label={estadoBoceto} tono={tonoBoceto} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="seg-boceto-estado"
                          className="block text-xs font-medium text-[#55534D] mb-1"
                        >
                          Estado del boceto
                        </label>
                        <select
                          id="seg-boceto-estado"
                          value={form.Boceto_estado ?? ''}
                          onChange={(e) => {
                            const nuevo = e.target.value;
                            const fechaAprob =
                              nuevo === 'Aprobado' &&
                              !(form.Boceto_fecha_aprobacion ?? '').trim()
                                ? fechaLocalHoyYYYYMMDD()
                                : (form.Boceto_fecha_aprobacion ?? '');
                            setForm({
                              ...form,
                              Boceto_estado: nuevo,
                              Boceto_fecha_aprobacion: fechaAprob,
                            });
                          }}
                          className="dinky-input-paper w-full px-3 py-2 text-sm"
                        >
                          <option value="">Sin definir</option>
                          {ESTADOS_BOCETO_OPCIONES.map((op) => (
                            <option key={op} value={op}>
                              {op}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="seg-boceto-fecha"
                          className="block text-xs font-medium text-[#55534D] mb-1"
                        >
                          Fecha de aprobación
                        </label>
                        <input
                          id="seg-boceto-fecha"
                          type="date"
                          value={form.Boceto_fecha_aprobacion ?? ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              Boceto_fecha_aprobacion: e.target.value,
                            })
                          }
                          className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="seg-boceto-notas"
                        className="block text-xs font-medium text-[#55534D] mb-1"
                      >
                        Notas de aprobación
                      </label>
                      <textarea
                        id="seg-boceto-notas"
                        rows={2}
                        maxLength={BLUEPRINT_LIMITS.sesion.Boceto_notas}
                        value={form.Boceto_notas ?? ''}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            Boceto_notas: e.target.value.slice(
                              0,
                              BLUEPRINT_LIMITS.sesion.Boceto_notas,
                            ),
                          })
                        }
                        placeholder="Ajustes pedidos por el cliente, referencias aprobadas..."
                        className="dinky-input-paper w-full px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  {/* SEG.1 — Post-cuidado */}
                  <div className="p-4 rounded-[4px] border border-[#181818]/15 dinky-paper-inset space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181818]/15 pb-2.5">
                      <div className="flex items-center gap-2">
                        <ClipboardCheck
                          className="w-4 h-4 text-[#9E2A2B]"
                          aria-hidden="true"
                        />
                        <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#181818]">
                          Post-cuidado
                        </h4>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#181818]">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(form.Curacion_limpieza)}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              Curacion_limpieza: e.target.checked,
                            })
                          }
                          className="rounded border-[#181818]/30 accent-[#9E2A2B]"
                        />
                        <span>Limpieza</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(form.Curacion_crema)}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              Curacion_crema: e.target.checked,
                            })
                          }
                          className="rounded border-[#181818]/30 accent-[#9E2A2B]"
                        />
                        <span>Crema</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(form.Curacion_proteccion)}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              Curacion_proteccion: e.target.checked,
                            })
                          }
                          className="rounded border-[#181818]/30 accent-[#9E2A2B]"
                        />
                        <span>Protección</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <span className="block text-xs font-medium text-[#55534D] mb-1">
                          Fecha de sesión
                        </span>
                        <div className="px-3 py-2 text-sm font-mono tabular-nums bg-white/60 border border-[#181818]/15 rounded-[4px] text-[#55534D]">
                          {form.Fecha_sesión || 'Sin fecha'}
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="seg-fecha-retoque"
                          className="block text-xs font-medium text-[#55534D] mb-1"
                        >
                          Fecha de retoque
                        </label>
                        <input
                          id="seg-fecha-retoque"
                          type="date"
                          value={form.Fecha_retoque ?? ''}
                          onChange={(e) =>
                            setForm({ ...form, Fecha_retoque: e.target.value })
                          }
                          className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="seg-curacion-notas"
                        className="block text-xs font-medium text-[#55534D] mb-1"
                      >
                        Notas de curación
                      </label>
                      <textarea
                        id="seg-curacion-notas"
                        rows={2}
                        maxLength={BLUEPRINT_LIMITS.sesion.Curacion_notas}
                        value={form.Curacion_notas ?? ''}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            Curacion_notas: e.target.value.slice(
                              0,
                              BLUEPRINT_LIMITS.sesion.Curacion_notas,
                            ),
                          })
                        }
                        placeholder="Evolución de la piel, indicaciones entregadas, retoques necesarios..."
                        className="dinky-input-paper w-full px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* REM.1 — Recordatorio automático 48h */}
                {form.Estado === 'Confirmada' && (
                  <div className="p-3.5 rounded-[4px] border border-[#181818]/15 bg-[#F4F1EA]/90 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Bell
                          className="w-4 h-4 text-[#9E2A2B] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-[#181818]">
                          Recordatorio automático 48h
                        </span>
                        <MetalBadge label={estadoRem} tono={tonoRem} />
                        {form.Recordatorio_48h_para && (
                          <span className="text-[11px] font-mono text-[#55534D] tabular-nums">
                            Objetivo:{' '}
                            {formatearFechaHoraLog(form.Recordatorio_48h_para)}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {waRecordatorio24h.whatsappUrl ? (
                          <a
                            href={waRecordatorio24h.whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setAvisoRecordatorio48h(null)}
                            className="px-3 py-1.5 border border-[#166534]/35 bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#166534] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <MessageCircle
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            WhatsApp 24h
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setAvisoRecordatorio48h({
                                tipo: 'info',
                                texto: MENSAJE_SIN_TELEFONO_WHATSAPP,
                              })
                            }
                            className="px-3 py-1.5 border border-[#166534]/35 bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#166534] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <MessageCircle
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            WhatsApp 24h
                          </button>
                        )}
                        <DinkyMotionButton
                          type="button"
                          disabled={
                            enviandoRecordatorio48h ||
                            sendgridConfigurado === false ||
                            !(form.Correo_cliente ?? '').trim()
                          }
                          onClick={() => void handleEnviarRecordatorioAhora()}
                          className="px-3 py-1.5 border border-[#181818]/25 bg-white hover:bg-[#181818] hover:text-[#F5F5F3] text-[#181818] text-xs font-medium rounded-[4px] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Send className="w-3.5 h-3.5" aria-hidden="true" />
                          {enviandoRecordatorio48h
                            ? 'Enviando...'
                            : 'Enviar recordatorio ahora'}
                        </DinkyMotionButton>
                      </div>
                    </div>
                    {sendgridConfigurado === false && (
                      <p className="text-[11px] text-[#92400E]">
                        SendGrid no está configurado. Los recordatorios automáticos no se enviarán.
                      </p>
                    )}
                    {avisoRecordatorio48h && (
                      <p
                        role="status"
                        className={`text-[11px] ${
                          avisoRecordatorio48h.tipo === 'ok'
                            ? 'text-[#166534]'
                            : avisoRecordatorio48h.tipo === 'info'
                              ? 'text-[#92400E]'
                              : 'text-[#991B1B]'
                        }`}
                      >
                        {avisoRecordatorio48h.texto}
                      </p>
                    )}
                  </div>
                )}

                {/* GCAL.1 — Google Calendar */}
                {(() => {
                  const eventIdVinculado = (
                    sesion.Google_calendar_event_id ??
                    form.Google_calendar_event_id ??
                    ''
                  ).trim();
                  const mostrarBloqueGcal =
                    form.Estado === 'Confirmada' || Boolean(eventIdVinculado);
                  if (!mostrarBloqueGcal) return null;
                  const hayCambiosHorarioSinGuardar =
                    (form.Fecha_sesión || '').trim() !==
                      (sesion.Fecha_sesión || '').trim() ||
                    (form.Hora_sesión || '').trim() !==
                      (sesion.Hora_sesión || '').trim() ||
                    (form.Duracion_estimada ?? null) !==
                      (sesion.Duracion_estimada ?? null);
                  const sesionGuardadaParaSync: Sesion = eventIdVinculado
                    ? { ...sesion, Google_calendar_event_id: eventIdVinculado }
                    : sesion;
                  const dispararManual = (
                    tipo: 'crear' | 'actualizar' | 'eliminar',
                  ) => {
                    setAvisoCalendar(null);
                    const res = onSolicitarSyncGoogleCalendar?.({
                      tipo,
                      sesion: sesionGuardadaParaSync,
                      cliente: clienteVinculado,
                      horasEstandar: pricingParams?.Horas_sesion_estandar,
                      onResultado: (r) => setAvisoCalendar(r),
                    });
                    if (res) setAvisoCalendar(res);
                  };
                  return (
                    <div className="p-3.5 rounded-[4px] border border-[#181818]/15 bg-[#F4F1EA]/90 space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <Calendar
                            className="w-4 h-4 text-[#9E2A2B] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="font-semibold text-[#181818]">
                            Google Calendar
                          </span>
                          <MetalBadge
                            label={
                              eventIdVinculado
                                ? 'Evento vinculado'
                                : 'Sin evento'
                            }
                            tono={eventIdVinculado ? 'ok' : 'neutral'}
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {googleCalendarConectado ? (
                            eventIdVinculado ? (
                              <>
                                <DinkyMotionButton
                                  type="button"
                                  disabled={guardando}
                                  onClick={() => dispararManual('actualizar')}
                                  className="px-3 py-1.5 border border-[#181818]/25 bg-white hover:bg-[#181818] hover:text-[#F5F5F3] text-[#181818] text-xs font-medium rounded-[4px] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                                >
                                  <RefreshCw
                                    className="w-3.5 h-3.5"
                                    aria-hidden="true"
                                  />
                                  Actualizar evento
                                </DinkyMotionButton>
                                <DinkyMotionButton
                                  type="button"
                                  disabled={guardando}
                                  onClick={() => dispararManual('eliminar')}
                                  className="px-3 py-1.5 border border-[#991B1B]/35 bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#991B1B] text-xs font-medium rounded-[4px] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                                >
                                  <Trash2
                                    className="w-3.5 h-3.5"
                                    aria-hidden="true"
                                  />
                                  Eliminar de Calendar
                                </DinkyMotionButton>
                              </>
                            ) : (
                              <DinkyMotionButton
                                type="button"
                                disabled={guardando}
                                onClick={() => dispararManual('crear')}
                                className="px-3 py-1.5 border border-[#181818]/25 bg-white hover:bg-[#181818] hover:text-[#F5F5F3] text-[#181818] text-xs font-medium rounded-[4px] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <CalendarPlus
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                Crear evento en Calendar
                              </DinkyMotionButton>
                            )
                          ) : (
                            onIrAIntegraciones && (
                              <DinkyMotionButton
                                type="button"
                                onClick={onIrAIntegraciones}
                                className="px-3 py-1.5 border border-[#D97706]/50 bg-white hover:bg-[#FEF3C7] text-[#92400E] text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap"
                              >
                                Ir a Integraciones
                              </DinkyMotionButton>
                            )
                          )}
                        </div>
                      </div>
                      {!googleCalendarConectado && (
                        <p className="text-[11px] text-[#92400E]">
                          {MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO}
                        </p>
                      )}
                      {googleCalendarConectado && hayCambiosHorarioSinGuardar && (
                        <p className="text-[11px] text-[#55534D]">
                          Tienes cambios de fecha, hora o duración sin guardar. Pulsa «Guardar y recalcular» para sincronizar el nuevo horario.
                        </p>
                      )}
                    </div>
                  );
                })()}

                <p className="text-[11px] text-[#55534D]">
                  Los cambios de horario, artista, control financiero, diseño, post-cuidado y notas internas se guardan con «Guardar y recalcular».
                </p>
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="sm:col-span-2 lg:col-span-4">
            <label className="block text-xs font-medium text-[#55534D] mb-1">
              Notas de la sesión
            </label>
            <textarea
              rows={3}
              value={obtenerNotasGenerales(form.Notas_sesión)}
              onChange={(e) =>
                setForm({
                  ...form,
                  Notas_sesión: actualizarNotasGenerales(
                    form.Notas_sesión,
                    e.target.value,
                  ),
                })
              }
              className="dinky-input-paper w-full px-3 py-2 text-sm"
            />
          </div>

        </div>
      </form>

      {/* NAV.6 — GRUPO 5: HISTORIAL (cerrado por defecto) */}
      <div className="no-print space-y-4 pt-2">
        <button
          type="button"
          aria-expanded={grupoHistorialAbierto}
          onClick={() => setGrupoHistorialAbierto((v) => !v)}
          className="w-full px-4 py-3 rounded-[4px] bg-[#232629] hover:bg-[#1C1F22] border border-[#6E7378]/40 text-left flex items-center justify-between gap-3 transition-colors"
        >
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <span className="text-[11px] font-heading font-semibold uppercase tracking-[0.16em] text-[#D4A373]">
              Historial
            </span>
            <span className="text-[11px] text-[#B8BCC2]">
              {historialEstados.length} estados
              {esDueno ? ` · ${logsSesion.length} cambios` : ''} · Notas internas
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-[#B8BCC2] shrink-0">
            {grupoHistorialAbierto ? 'Ocultar' : 'Mostrar'}
            {grupoHistorialAbierto ? (
              <ChevronDown className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
            )}
          </span>
        </button>

        {grupoHistorialAbierto && (
          <div className="space-y-6">
            <section className="no-print dinky-paper-sheet p-6 space-y-4">
              <BinderClip />
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#181818]/15 pb-3.5">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-[#9E2A2B]" aria-hidden="true" />
                  <h3 className="font-heading text-base font-semibold uppercase tracking-wide text-[#181818]">
                    Historial de estados
                  </h3>
                  <MetalBadge
                    label={String(historialEstados.length)}
                    tono={historialEstados.length > 0 ? 'neutral' : 'ok'}
                  />
                </div>
                {historialEstados.length > 0 && (
                  <span className="text-xs text-[#55534D]">
                    Orden cronológico
                  </span>
                )}
              </div>

              {historialEstados.length === 0 ? (
                <div className="dinky-paper-inset p-4 text-xs text-[#55534D]">
                  Sin historial de estados.
                </div>
              ) : (
                <ol className="relative border-l-2 border-[#181818]/18 ml-2.5 pl-5 space-y-4 py-1">
                  {historialEstados.map((item, idx) => {
                    const esUltimo =
                      idx === historialEstados.length - 1 &&
                      item.estado === form.Estado;
                    return (
                      <li
                        key={`${item.timestamp}-${item.estado}-${idx}`}
                        className="relative"
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute -left-[27px] top-1.5 w-3 h-3 rounded-full ring-4 ring-[#F4F1EA] ${colorPuntoEstado(item.estado)}`}
                        />
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <EstadoMetalBadge estado={item.estado} />
                          {esUltimo && (
                            <span className="text-[11px] font-medium uppercase tracking-wider text-[#9E2A2B]">
                              Actual
                            </span>
                          )}
                          <span className="font-mono text-xs tabular-nums text-[#55534D]">
                            {formatearFechaHoraLog(item.timestamp)}
                          </span>
                        </div>
                        <div className="mt-1 text-xs font-mono text-[#55534D] break-all">
                          {item.usuario === 'público'
                            ? 'Cliente (público)'
                            : item.usuario}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>

            {esDueno && (
              <section className="no-print dinky-paper-sheet p-6 space-y-4">
                <BinderClip />
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#181818]/15 pb-3.5">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-[#9E2A2B]" aria-hidden="true" />
                    <h3 className="font-heading text-base font-semibold uppercase tracking-wide text-[#181818]">
                      Historial de cambios
                    </h3>
                    <MetalBadge
                      label={String(logsSesion.length)}
                      tono={logsSesion.length > 0 ? 'neutral' : 'ok'}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={cargandoLogs}
                    onClick={() => setRecargaLogsTick((t) => t + 1)}
                    className="px-2.5 py-1 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-[#E6DEC8] rounded-[4px] text-xs font-medium text-[#181818] inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${cargandoLogs ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    Actualizar
                  </button>
                </div>

                {errorLogs && (
                  <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
                    {errorLogs}
                  </div>
                )}

                {cargandoLogs ? (
                  <div className="py-4 text-xs text-[#55534D]">
                    {obtenerMensajeCargaAleatorio()}
                  </div>
                ) : logsSesion.length === 0 ? (
                  <div className="dinky-paper-inset p-4 text-xs text-[#55534D]">
                    Aún no hay cambios de fecha o estado registrados para esta sesión.
                  </div>
                ) : (
                  <div className="overflow-x-auto -mx-2 px-2">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#181818]/15 text-[11px] font-heading uppercase tracking-wider text-[#55534D]">
                          <th className="py-2 pr-3 whitespace-nowrap">Fecha</th>
                          <th className="py-2 pr-3 whitespace-nowrap">Campo</th>
                          <th className="py-2 pr-3 whitespace-nowrap">Anterior → Nuevo</th>
                          <th className="py-2 pr-3 whitespace-nowrap">Usuario</th>
                          <th className="py-2 whitespace-nowrap">Motivo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#181818]/12">
                        {logsSesion.map((log) => (
                          <tr key={log.id} className="align-top">
                            <td className="py-2.5 pr-3 font-mono tabular-nums text-[#55534D] whitespace-nowrap">
                              {formatearFechaHoraLog(log.Timestamp)}
                            </td>
                            <td className="py-2.5 pr-3 font-medium text-[#181818] whitespace-nowrap">
                              {etiquetaCampoLog(log.Campo)}
                            </td>
                            <td className="py-2.5 pr-3 text-[#181818]">
                              <span className="font-mono text-[#55534D]">
                                {log.Valor_anterior || '—'}
                              </span>{' '}
                              <span aria-hidden="true" className="text-[#9E2A2B]">
                                →
                              </span>{' '}
                              <span className="font-mono font-semibold text-[#181818]">
                                {log.Valor_nuevo || '—'}
                              </span>
                            </td>
                            <td className="py-2.5 pr-3 font-mono text-[#55534D] break-all">
                              {log.Usuario}
                            </td>
                            <td className="py-2.5 text-[#55534D] max-w-xs break-words">
                              {log.Motivo || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            <section className="no-print dinky-paper-sheet p-6 space-y-3">
              <BinderClip />
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181818]/15 pb-3">
                <label
                  htmlFor="detalle-notas-internas"
                  className="inline-flex items-center gap-1.5 font-heading text-sm font-semibold uppercase tracking-wide text-[#181818]"
                >
                  <Lock className="w-4 h-4 text-[#9E2A2B]" aria-hidden="true" />
                  Notas internas
                </label>
                <span className="text-[11px] font-medium text-[#55534D]">
                  Solo uso interno del tatuador
                </span>
              </div>
              <textarea
                id="detalle-notas-internas"
                rows={3}
                maxLength={BLUEPRINT_LIMITS.sesion.Notas_internas}
                value={form.Notas_internas ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    Notas_internas: e.target.value.slice(
                      0,
                      BLUEPRINT_LIMITS.sesion.Notas_internas,
                    ),
                  })
                }
                placeholder="Observaciones privadas de la sesión, ajustes técnicos, sensibilidades o recordatorios solo para ti..."
                className="dinky-input-paper w-full px-3 py-2 text-sm"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#55534D]">
                <span>
                  No se muestran en la Cédula de Autor, en el formulario público ni al cliente. Se guardan con «Guardar y recalcular».
                </span>
                <span className="font-mono tabular-nums">
                  {(form.Notas_internas ?? '').length}/
                  {BLUEPRINT_LIMITS.sesion.Notas_internas}
                </span>
              </div>
            </section>
          </div>
        )}
      </div>

      {modalEliminarAbierto && (
        <div className="no-print fixed inset-0 z-50 bg-[#141517]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-eliminar-cita-titulo"
            className="dinky-paper-sheet max-w-md w-full p-6 space-y-5"
          >
            <BinderClip />
            <div className="flex items-start gap-3">
              <div className="p-2 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-[#991B1B] shrink-0">
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2
                  id="modal-eliminar-cita-titulo"
                  className="font-heading text-base font-semibold uppercase tracking-wide text-[#181818]"
                >
                  Eliminar cita
                </h2>
                <p className="text-sm text-[#55534D] leading-relaxed">
                  ¿Eliminar la cita{' '}
                  <strong className="font-mono text-[#181818]">{form.ID_sesion}</strong>
                  ? Se borrará también su código de cita{' '}
                  <strong className="font-mono text-[#181818]">{codigoCitaMostrar}</strong>{' '}
                  y no se puede deshacer.
                </p>
              </div>
            </div>

            {errorEliminar && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
                {errorEliminar}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#181818]/15">
              <DinkyMotionButton
                type="button"
                disabled={eliminandoCita}
                onClick={() => {
                  setModalEliminarAbierto(false);
                  setErrorEliminar(null);
                }}
                className="px-4 py-2 border border-[#181818]/20 bg-[#F4F1EA] text-xs sm:text-sm font-medium text-[#181818] hover:bg-[#E6DEC8] rounded-[4px] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                Cancelar
              </DinkyMotionButton>
              <DinkyMotionButton
                type="button"
                disabled={eliminandoCita}
                onClick={() => void handleConfirmarEliminarCita()}
                className="px-4 py-2 bg-[#991B1B] hover:bg-[#7F1D1D] text-[#F5F5F3] text-xs sm:text-sm font-semibold rounded-[4px] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {eliminandoCita ? 'Eliminando...' : 'Eliminar definitivamente'}
              </DinkyMotionButton>
            </div>
          </div>
        </div>
      )}

      <TutorialSesionModal
        abierto={tutorialSesionAbierto}
        onCerrar={() => setTutorialSesionAbierto(false)}
      />

      {clienteVinculado && (
        <CompletarConsultaModal
          abierto={modalConsultaAbierto}
          sesion={form}
          cliente={clienteVinculado}
          guardando={guardandoConsulta}
          onCerrar={() => setModalConsultaAbierto(false)}
          onGuardar={handleGuardarConsultaPresencial}
        />
      )}
    </div>
  );
};
