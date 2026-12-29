import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatFechaHora, formatNumero } from '../../utils/formatoRegional';
import { useTranslation } from '../../i18n';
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
import { auth } from '../../firebase';
import {
  calcularConsistenciaValidacion,
  calcularDiagnosticoPiezas,
  obtenerPerfilArquetipo,
} from '../../engine/archetypeEngine';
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
  obtenerCostosOperativos,
  obtenerItemsInventarioUnaVez,
  obtenerLogsSesion,
  obtenerMovimientosPorSesion,
  obtenerParametrosEstudio,
  obtenerRecetasInventarioUnaVez,
  obtenerSesionesRecientesParaPricing,
  type ResultadoDescuentoInventarioSesion,
  ResultadoNotificacionCorreo,
  sesionRequiereMigracionCamposLimpios,
} from '../../services/dinkyDb';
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
} from '../../types/dinky';
import { CitaQrCard, construirUrlMiCita } from '../CitaQrCard';
import { LazyViewFallback } from '../LazyViewFallback';


export const CedulaAutorCard = React.lazy(() =>
  import('../CedulaAutorCard').then((m) => ({ default: m.CedulaAutorCard })),
);
import {
  CompletarConsultaModal,
  FirmaDigitalCanvas,
  FotoCedulaCapture,
  type PayloadConsultaPresencial,
} from '../DocumentosConsultaFields';
import {
  detectarEsMenorDeEdad,
  obtenerCamposPendientesConsulta,
  sesionTieneCamposPendientesConsulta,
} from '../../utils/imagenConsulta';
import { RitualCartasSelector } from '../RitualCartasSelector';
import {
  BinderClip,
  DinkyMotionButton,
  EstadoMetalBadge,
  MetalBadge,
} from '../DinkyMotifs';
import { EstiloSelectField } from '../EstiloSelectField';
import {
  formatearResumenHorarioSesion,
  type ResultadoSyncGoogleCalendar,
  type SolicitudSyncGoogleCalendar,
} from '../GoogleCalendarConfirmModal';
import {
  actualizarNotasGenerales,
  MontoAcordadoField,
  obtenerNotasGenerales,
} from '../MontoAcordadoField';
import { RitualBloqueVModal, ValoresBloqueV } from '../RitualBloqueVModal';
import { TamanoSelectField } from '../TamanoSelectField';
import { TutorialSesionModal } from '../TutorialesModals';
import { ZonaSelectField } from '../ZonaSelectField';
import {
  obtenerMensajeCargaAleatorio,
  TONO_DINKY,
} from '../../utils/personalidadDinky';
import { obtenerAnalisisPresupuestoDeSesion } from '../../utils/presupuestoAnalisis';
import {
  AVISO_REFERENCIA_CULTURAL,
  BLOQUE_INTRODUCCIONES,
  elegirIdeaAleatoriaSegura,
  obtenerFraseSecundariaArquetipo,
  obtenerPersonalidadCarta,
  obtenerRecomendacionesArquetipo,
  PREGUNTA_BASE_VERBALIZACION_GUIA,
  SUGERENCIAS_VERBALIZACION_1,
} from '../../utils/narrativaRitual';
import {
  construirCorreoEnvioCedula,
  construirMensajeEnvioArquetipo,
  construirMensajeWhatsAppSesion,
  MENSAJE_SIN_TELEFONO_WHATSAPP,
} from '../../utils/perfilEstudioHelpers';
import {
  actualizarVerbalizacionEnNotas,
  calcularCalidadResultadoRitual,
  esRespuestaIndefinida,
  evaluarInconsistenciaVerbalizacion,
  extraerVerbalizacion,
  tieneOrigenesRegistrados,
} from '../../utils/verbalizacion';
import { evaluarSesionDiagnosticaQ2 } from '../../utils/diagnosticoSesionRegla';
import {
  formatearMonto,
  parsearMontoNumerico,
} from '../../utils/finanzasHelpers';
import {
  calcularComparacionTresVias,
  calcularPricingSesion,
  formatearDiferenciaPricing,
  formatearHorasPricing,
  formatearMontoPricing,
  indexarInventarioParaPricing,
  MENSAJE_FALTAN_DATOS_PRICING,
} from '../../utils/inventarioPricing';
import {
  calcularCostoHoraEstadistico,
  type CostosOperativosConfig,
} from '../../utils/costoHoraEstadistico';
import { MENSAJE_GOOGLE_CALENDAR_NO_CONECTADO } from '../../services/googleCalendar';
import {
  extraerHoraDeSesion,
  fechaLocalHoyYYYYMMDD,
} from '../../utils/panelOperativo';
import { formatearTelefono } from '../../utils/telefono';

import {

  fechaSugeridaDiagnostica,
  formatearFechaHoraLog,
  etiquetaCampoLog,
  colorPuntoEstado,
  CONECTORES_ESCENA_INTENTO_2,
  PASOS_VERBALIZACION_PANEL,
  crearPiezaVaciaDesdeSesion,
  DetalleSesionViewProps,
} from './helpers';

export function useDetalleSesion({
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
}: DetalleSesionViewProps & { sesion: Sesion }) {
  const { regionLocale } = useTranslation();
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
  const [nuevoMaterialPlaneadoItemId, setNuevoMaterialPlaneadoItemId] = useState('');
  const [nuevoMaterialPlaneadoCantidad, setNuevoMaterialPlaneadoCantidad] = useState('1');
  const [avisoMaterialPlaneado, setAvisoMaterialPlaneado] = useState<{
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
  const [pricingCostosOp, setPricingCostosOp] =
    useState<CostosOperativosConfig | null>(null);
  const [pricingCostosOpExiste, setPricingCostosOpExiste] = useState(false);
  const [pricingSesionesRecientes, setPricingSesionesRecientes] = useState<Sesion[]>([]);
  const [cargandoPricing, setCargandoPricing] = useState(false);
  const [pricingCargado, setPricingCargado] = useState(false);
  const [errorPricing, setErrorPricing] = useState<string | null>(null);
  const pricingReqIdRef = useRef(0);

  const cargarDatosPricing = useCallback(async () => {
    const reqId = ++pricingReqIdRef.current;
    setCargandoPricing(true);
    setErrorPricing(null);
    try {
      const [paramsRes, itemsRes, recetasRes, costosRes, sesionesRes] = await Promise.all([
        obtenerParametrosEstudio(),
        obtenerItemsInventarioUnaVez(),
        obtenerRecetasInventarioUnaVez(),
        obtenerCostosOperativos().catch(() => null),
        obtenerSesionesRecientesParaPricing(40).catch(() => []),
      ]);
      if (reqId !== pricingReqIdRef.current) return;
      setPricingParams(paramsRes.parametros);
      setPricingParamsExiste(paramsRes.existeEnDb);
      setPricingItems(itemsRes);
      setPricingRecetas(recetasRes);
      if (costosRes) {
        setPricingCostosOp(costosRes.config);
        setPricingCostosOpExiste(costosRes.existeEnDb);
      }
      setPricingSesionesRecientes(sesionesRes);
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

  const desgloseCostoHoraEstadistico = useMemo(() => {
    if (!pricingCargado || !pricingCostosOpExiste || !pricingCostosOp) return null;
    return calcularCostoHoraEstadistico({
      sesiones: pricingSesionesRecientes,
      indice: indicePricing,
      costosOperativos: pricingCostosOp,
      maxSesiones: pricingCostosOp.sesionesMuestra,
      horasEstandar: pricingParams?.Horas_sesion_estandar ?? 2,
    });
  }, [
    pricingCargado,
    pricingCostosOpExiste,
    pricingCostosOp,
    pricingSesionesRecientes,
    indicePricing,
    pricingParams?.Horas_sesion_estandar,
  ]);

  const pricingSesion = useMemo(() => {
    if (!form || !pricingCargado) return null;
    const usarEstadistico =
      desgloseCostoHoraEstadistico !== null &&
      desgloseCostoHoraEstadistico.costoHoraCalculado > 0;
    return calcularPricingSesion({
      estilo: form.Estilo,
      horasEstimadas: form.Horas_estimadas,
      montoAcordado: form.Monto_acordado,
      monedaSesion: form.Moneda,
      parametros: pricingParams,
      parametrosExiste: pricingParamsExiste,
      indice: indicePricing,
      costoHoraCalculado: usarEstadistico
        ? desgloseCostoHoraEstadistico.costoHoraCalculado
        : null,
      desgloseCostoHora: usarEstadistico ? desgloseCostoHoraEstadistico : null,
    });
  }, [
    form,
    pricingCargado,
    pricingParams,
    pricingParamsExiste,
    indicePricing,
    desgloseCostoHoraEstadistico,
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

  const sinSesion = !sesion || !form;
  const formSeguro: Sesion = form ?? sesion;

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
        formSeguro.Google_calendar_event_id ??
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
    await guardarSesionCompleta(formSeguro);
  };

  const handleGuardarRitualBloqueV = async (valores: ValoresBloqueV) => {
    const sesionConBloqueV: Sesion = {
      ...formSeguro,
      Detalle_V: valores.Detalle_V,
      Origen_V: valores.Origen_V,
      Transformación_V: valores.Transformación_V,
      Nombre_V: valores.Nombre_V,
    };

    const sesionPrevia: Sesion = {
      ...sesion,
      Google_calendar_event_id: (
        sesion.Google_calendar_event_id ??
        formSeguro.Google_calendar_event_id ??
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
    if (nuevoEstado === formSeguro.Estado) {
      setEstadoPendienteCambio(null);
      setMotivoCambioEstado('');
      return;
    }
    setEstadoPendienteCambio(nuevoEstado);
    setMotivoCambioEstado('');
  };

  const handleConfirmarCambioEstado = async () => {
    if (!estadoPendienteCambio) return;
    const estadoPrevio = formSeguro.Estado;
    const actualizada = {
      ...formSeguro,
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
    formSeguro.Historial_estados,
  )
    ? formSeguro.Historial_estados
    : [];
  const esNoDefinido = formSeguro.Arquetipo === 'No definido' || !formSeguro.Arquetipo;
  const pendienteAnalizarBloqueV = sesionTieneArquetipoPendienteDeAnalizar(formSeguro);
  const analisisPresupuesto = obtenerAnalisisPresupuestoDeSesion({
    analisisPresupuesto: formSeguro.Analisis_presupuesto,
    presupuestoCliente: formSeguro.Presupuesto_cliente,
    presupuestoArquetipo: formSeguro.Presupuesto_estimado,
    notasCliente: clienteVinculado?.Notas,
  });
  const comparacionTresVias = calcularComparacionTresVias({
    presupuestoCliente: formSeguro.Presupuesto_cliente,
    presupuestoArquetipo: formSeguro.Presupuesto_estimado,
    analisisPresupuesto: formSeguro.Analisis_presupuesto,
    notasCliente: clienteVinculado?.Notas,
    pricing: pricingSesion,
  });
  const esTatuadorAutenticado = Boolean(esDueno && auth.currentUser?.emailVerified);

  const handleEnviarRecordatorioAhora = async () => {
    setEnviandoRecordatorio48h(true);
    setAvisoRecordatorio48h(null);
    try {
      const res = await enviarOProgramarRecordatorio48h(formSeguro, {
        nombreCliente: clienteVinculado?.Nombre,
        enviarAhora: true,
      });
      setForm((prev) => {
        if (!prev) return prev;
        return {
    sinSesion,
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
  const codigoCitaActual = (formSeguro.Codigo_cita || codigoCita || '').trim();
  const codigoCitaMostrar = codigoCitaActual || 'Sin código';
  const verbalizacion = extraerVerbalizacion(formSeguro.Notas_sesión);
  const clienteHizoRitual = Boolean(
    (formSeguro.Bloque_I ?? '').trim() ||
      (formSeguro.Bloque_II ?? '').trim() ||
      (formSeguro.Bloque_III ?? '').trim() ||
      (formSeguro.Bloque_IV ?? '').trim(),
  );
  const verbalizacionCompleta = Boolean(
    verbalizacion.Intento_1.trim() ||
      verbalizacion.Intento_2.trim() ||
      verbalizacion.Intento_3.trim() ||
      verbalizacion.Sintesis_figura.trim() ||
      verbalizacion.Observaciones_verbalizacion.trim(),
  );
  const bloquesVCompletos = Boolean(
    (formSeguro.Detalle_V ?? '').trim() &&
      (formSeguro.Origen_V ?? '').trim() &&
      (formSeguro.Transformación_V ?? '').trim() &&
      (formSeguro.Nombre_V ?? '').trim(),
  );
  const mostrarSeccionBloquesV =
    clienteHizoRitual && (bloquesVCompletos || mostrarBloquesVManual);
  const mostrarSeccionVerbalizacion =
    clienteHizoRitual && (verbalizacionCompleta || mostrarVerbalizacionManual);

  const listaMaterialUsado: MaterialUsadoItem[] = Array.isArray(
    formSeguro.Material_usado,
  )
    ? formSeguro.Material_usado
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
    setForm({ ...formSeguro, Material_usado: siguiente });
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
    setForm({ ...formSeguro, Material_usado: siguiente });
  };

  const handleEliminarMaterialUsado = (idx: number) => {
    setForm({
      ...formSeguro,
      Material_usado: listaMaterialUsado.filter((_, i) => i !== idx),
    });
  };

  const handlePrellenarMaterialDesdeReceta = () => {
    setAvisoMaterialUsado(null);
    const estiloClave = (formSeguro.Estilo ?? '').trim().toLowerCase();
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
        texto: `No hay recetas configuradas para el estilo «${formSeguro.Estilo}». Puedes agregar los ítems manualmente.`,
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
    setForm({ ...formSeguro, Material_usado: prellenado });
    setAvisoMaterialUsado({
      tipo: 'ok',
      texto: `Se cargaron ${prellenado.length} ítems de la receta de «${formSeguro.Estilo}». Revísalos o ajústalos antes de guardar.`,
    });
  };

  const listaMaterialPlaneado: MaterialUsadoItem[] = Array.isArray(
    formSeguro.Material_planeado,
  )
    ? formSeguro.Material_planeado
    : [];

  const handleAgregarMaterialPlaneado = () => {
    setAvisoMaterialPlaneado(null);
    if (!nuevoMaterialPlaneadoItemId) {
      setAvisoMaterialPlaneado({
        tipo: 'error',
        texto: 'Selecciona un ítem de inventario para planear.',
      });
      return;
    }
    const cantNum = Number(nuevoMaterialPlaneadoCantidad.replace(',', '.'));
    if (
      !Number.isFinite(cantNum) ||
      cantNum <= 0 ||
      cantNum > BLUEPRINT_LIMITS.sesion.maxMaterialUsadoCantidad
    ) {
      setAvisoMaterialPlaneado({
        tipo: 'error',
        texto: 'Ingresa una cantidad válida mayor a 0.',
      });
      return;
    }
    if (
      listaMaterialPlaneado.length >=
      BLUEPRINT_LIMITS.sesion.maxMaterialUsadoItems
    ) {
      setAvisoMaterialPlaneado({
        tipo: 'error',
        texto: `Solo se pueden planear hasta ${BLUEPRINT_LIMITS.sesion.maxMaterialUsadoItems} ítems por sesión.`,
      });
      return;
    }
    const item = pricingItems.find(
      (it) => it.ID_item === nuevoMaterialPlaneadoItemId,
    );
    if (!item) {
      setAvisoMaterialPlaneado({
        tipo: 'error',
        texto: 'No se encontró el ítem seleccionado en inventario.',
      });
      return;
    }
    const redondeado = Math.round(cantNum * 1000) / 1000;
    const existenteIdx = listaMaterialPlaneado.findIndex(
      (m) => m.item_id === item.ID_item,
    );
    const siguiente: MaterialUsadoItem[] =
      existenteIdx >= 0
        ? listaMaterialPlaneado.map((m, idx) =>
            idx === existenteIdx
              ? {
                  ...m,
                  cantidad:
                    Math.round((m.cantidad + redondeado) * 1000) / 1000,
                }
              : m,
          )
        : [
            ...listaMaterialPlaneado,
            {
              item_id: item.ID_item,
              cantidad: redondeado,
              unidad: item.Unidad,
            },
          ];
    setForm({ ...formSeguro, Material_planeado: siguiente });
    setNuevoMaterialPlaneadoItemId('');
    setNuevoMaterialPlaneadoCantidad('1');
    setAvisoMaterialPlaneado({
      tipo: 'ok',
      texto: `Planeado «${item.Nombre}». Pulsa «Guardar y recalcular» para guardar.`,
    });
  };

  const handleActualizarCantidadMaterialPlaneado = (idx: number, raw: string) => {
    const val = Number(raw.replace(',', '.'));
    if (
      !Number.isFinite(val) ||
      val < 0 ||
      val > BLUEPRINT_LIMITS.sesion.maxMaterialUsadoCantidad
    ) {
      return;
    }
    const siguiente = listaMaterialPlaneado.map((m, i) =>
      i === idx ? { ...m, cantidad: Math.round(val * 1000) / 1000 } : m,
    );
    setForm({ ...formSeguro, Material_planeado: siguiente });
  };

  const handleEliminarMaterialPlaneado = (idx: number) => {
    setForm({
      ...formSeguro,
      Material_planeado: listaMaterialPlaneado.filter((_, i) => i !== idx),
    });
  };

  const handlePrellenarPlaneadoDesdeReceta = () => {
    setAvisoMaterialPlaneado(null);
    const estiloClave = (formSeguro.Estilo ?? '').trim().toLowerCase();
    if (!estiloClave) {
      setAvisoMaterialPlaneado({
        tipo: 'info',
        texto: 'Esta sesión no tiene un estilo definido para buscar su receta.',
      });
      return;
    }
    const recetasEstilo = pricingRecetas.filter(
      (r) => (r.Estilo ?? '').trim().toLowerCase() === estiloClave,
    );
    if (recetasEstilo.length === 0) {
      setAvisoMaterialPlaneado({
        tipo: 'info',
        texto: `No hay recetas configuradas para el estilo «${formSeguro.Estilo}».`,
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
    setForm({ ...formSeguro, Material_planeado: prellenado });
    setAvisoMaterialPlaneado({
      tipo: 'ok',
      texto: `Se cargaron ${prellenado.length} ítems planeados de la receta de «${formSeguro.Estilo}».`,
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

  const tonoCalidadResultado: "neutral" | "ok" | "alerta" | "critico" | "cobre" =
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
    if (origen === 'Recomendada') return 'text-[var(--color-acento-secundario)] font-semibold';
    if (origen === 'Guiada') return 'text-[var(--color-advertencia)] font-semibold';
    if (origen === 'Azar') return 'text-[var(--color-error)] font-semibold';
    if (origen === 'Original') return 'text-[var(--color-exito)] font-semibold';
    return 'text-[var(--color-texto-oscuro-suave)] font-medium';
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
      ...formSeguro,
      Notas_sesión: actualizarVerbalizacionEnNotas(formSeguro.Notas_sesión, siguiente),
    });
  };
  const inconsistencia = evaluarInconsistenciaVerbalizacion({
    Bloque_I: formSeguro.Bloque_I,
    Bloque_II: formSeguro.Bloque_II,
    Bloque_III: formSeguro.Bloque_III,
    Bloque_IV: formSeguro.Bloque_IV,
    Arquetipo: formSeguro.Arquetipo,
    Consistencia: formSeguro.Consistencia,
    Nombre_V: formSeguro.Nombre_V,
    verbalizacion,
  });
  const fraseSecundaria = obtenerFraseSecundariaArquetipo(formSeguro.Arquetipo);
  const perfilArquetipoActual = !esNoDefinido
    ? obtenerPerfilArquetipo(formSeguro.Arquetipo)
    : null;
  const recomendacionConsulta = !esNoDefinido
    ? obtenerRecomendacionesArquetipo({
        arquetipo: formSeguro.Arquetipo,
        estilo: formSeguro.Estilo_recomendado || formSeguro.Estilo,
        tamano: formSeguro.Tamaño_recomendado || formSeguro.Tamaño,
        zona: formSeguro.Zona || formSeguro.Piezas?.[0]?.Zona,
        etapaEmocional: perfilArquetipoActual?.Etapa_proceso,
        figuraVerbalizada:
          formSeguro.Nombre_V ||
          verbalizacion.Sintesis_figura ||
          verbalizacion.Intento_1 ||
          verbalizacion.Intento_2,
      })
    : null;
  const piezasEditables: PiezaSesion[] =
    formSeguro.Piezas && formSeguro.Piezas.length > 0
      ? formSeguro.Piezas
      : [
          {
            Bloque_I: formSeguro.Bloque_I,
            Bloque_II: formSeguro.Bloque_II,
            Bloque_III: formSeguro.Bloque_III,
            Bloque_IV: formSeguro.Bloque_IV,
            Zona: formSeguro.Zona,
            Tamaño: formSeguro.Tamaño,
            Arquetipo: formSeguro.Arquetipo,
            Presupuesto_estimado: formSeguro.Presupuesto_estimado,
            Sesiones_recomendadas: formSeguro.Sesiones_recomendadas,
          },
        ];

  const diagQ2 = evaluarSesionDiagnosticaQ2({
    piezas: piezasEditables,
    tamano: formSeguro.Tamaño,
    tamanoRecomendado: formSeguro.Tamaño_recomendado,
    bloqueIII: formSeguro.Bloque_III,
    estiloRecomendado: formSeguro.Estilo_recomendado,
    estilo: formSeguro.Estilo,
    estiloDeseado: clienteVinculado?.Estilo_deseado,
    nivelDetalle: formSeguro.Nivel_detalle,
    nivelDetalleDeseado: clienteVinculado?.Nivel_detalle_deseado,
  });

  const consistenciaBaja =
    formSeguro.Consistencia === 'Baja' ||
    (typeof formSeguro.Consistencia_puntaje === 'number' &&
      formSeguro.Consistencia_puntaje <= 1);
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
  const matchAlergiaNotas = (formSeguro.Notas_sesión ?? '').match(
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

  const notasCombinadasAlertas = `${clienteVinculado?.Notas ?? ''}\n${formSeguro.Notas_sesión ?? ''}`;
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
          Cliente_ID: formSeguro.Cliente_ID,
          Correo_cliente: formSeguro.Correo_cliente,
          Fecha_sesión: fechaDiagnostica.trim(),
          Bloque_I: formSeguro.Bloque_I,
          Bloque_II: formSeguro.Bloque_II,
          Bloque_III: formSeguro.Bloque_III,
          Bloque_IV: formSeguro.Bloque_IV,
          Detalle_V: formSeguro.Detalle_V,
          Origen_V: formSeguro.Origen_V,
          Transformación_V: formSeguro.Transformación_V,
          Nombre_V: formSeguro.Nombre_V,
          Notas_sesión: `Sesión diagnóstica previa al tatuaje (origen: ${formSeguro.ID_sesion}). ${motivoSesionDiagnostica}`,
          Estilo: formSeguro.Estilo || formSeguro.Estilo_recomendado,
          Tamaño: formSeguro.Tamaño || formSeguro.Tamaño_recomendado,
          Zona: formSeguro.Zona || 'Por definir',
          Sesiones_estimadas: '1 (Sesión diagnóstica)',
          Nivel_detalle: formSeguro.Nivel_detalle,
          Cover_up: formSeguro.Cover_up,
          Monto_acordado: '',
          Tipo_monto: '',
          Notas_pago: '',
          Presupuesto_cliente: '',
          Analisis_presupuesto: '',
          Estado: estadoDiagnostica,
          Matiz_III: formSeguro.Matiz_III,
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
        sesion: formSeguro,
        cliente: clienteVinculado,
        perfil: perfilEstudio,
      })
    : null;

  const enlaceMiCitaActual = codigoCitaActual
    ? construirUrlMiCita(formSeguro.ID_sesion, codigoCitaActual)
    : '';
  const waConfirmacion = construirMensajeWhatsAppSesion({
    tipo: 'confirmacion',
    sesion: formSeguro,
    cliente: clienteVinculado,
    perfil: perfilEstudio,
    artistas,
  });
  const waRecordatorio24h = construirMensajeWhatsAppSesion({
    tipo: 'recordatorio_24h',
    sesion: formSeguro,
    cliente: clienteVinculado,
    perfil: perfilEstudio,
    artistas,
  });
  const waCambioEstado = construirMensajeWhatsAppSesion({
    tipo: 'cambio_estado',
    sesion: formSeguro,
    cliente: clienteVinculado,
    perfil: perfilEstudio,
    artistas,
    estadoNuevo: ultimoEstadoCambiado || formSeguro.Estado,
  });
  const waCedula = construirMensajeWhatsAppSesion({
    tipo: 'cedula',
    sesion: formSeguro,
    cliente: clienteVinculado,
    perfil: perfilEstudio,
    artistas,
    enlaceCita: enlaceMiCitaActual,
    codigoCita: codigoCitaActual,
  });

  const handleEnviarCedulaPorCorreo = () => {
    const enlaceCita = enlaceMiCitaActual;
    const correo = construirCorreoEnvioCedula({
      sesion: formSeguro,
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
    Nombre_V: formSeguro.Nombre_V,
    Consistencia_peso: formSeguro.Consistencia_peso,
    Consistencia_ritmo: formSeguro.Consistencia_ritmo,
    Consistencia_vacio: formSeguro.Consistencia_vacio,
    Consistencia_puntaje: formSeguro.Consistencia_puntaje,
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
      ...formSeguro,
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
      Bloque_I: formSeguro.Bloque_I,
      Bloque_II: formSeguro.Bloque_II,
      Bloque_III: formSeguro.Bloque_III,
      Bloque_IV: formSeguro.Bloque_IV,
      Tamaño: formSeguro.Tamaño || piezasEditables[0]?.Tamaño || '',
      Zona:
        piezasEditables[0]?.Zona ||
        (formSeguro.Piezas && formSeguro.Piezas.length > 0 ? piezasEditables[0].Zona : formSeguro.Zona),
    };
    setForm({
      ...formSeguro,
      Piezas: [primera, ...piezasEditables.slice(1), crearPiezaVaciaDesdeSesion(formSeguro)],
    });
  };

  const quitarPiezaDeSesion = (idx: number) => {
    if (piezasEditables.length <= 1) return;
    const restantes = piezasEditables.filter((_, j) => j !== idx);
    const primera = restantes[0];
    setForm({
      ...formSeguro,
      Bloque_I: primera.Bloque_I,
      Bloque_II: primera.Bloque_II,
      Bloque_III: primera.Bloque_III,
      Bloque_IV: primera.Bloque_IV,
      Tamaño: primera.Tamaño,
      Zona: restantes.length === 1 ? primera.Zona : formSeguro.Zona,
      Piezas: restantes.length > 1 ? restantes : undefined,
    });
  };

  const eleccionesPreviasVerb = [formSeguro.Bloque_I, formSeguro.Bloque_II, formSeguro.Bloque_III]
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
      formSeguro.Google_calendar_event_id ??
      ''
    ).trim();
    const sesionEliminadaSnapshot: Sesion = {
      ...formSeguro,
      Google_calendar_event_id: eventIdEliminar,
    };
    const clienteSnapshot = clienteVinculado;
    try {
      await eliminarSesion(formSeguro, codigoCitaActual);
      setModalEliminarAbierto(false);
      onSesionEliminada?.(formSeguro.ID_sesion);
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


  return {
    abrirRecomendacionesInicial,
    actualizarCampoVerbalizacion,
    actualizarPiezaEnIndice,
    agendandoDiagnostica,
    agregarPiezaASesion,
    alergiaDeclarada,
    alergiaFicha,
    alergiaNotas,
    alertasCriticas,
    analisisPresupuesto,
    artistas,
    avisoCalendar,
    avisoCorreo,
    avisoDocumentos,
    avisoEnvioCedula,
    avisoMaterialUsado,
    avisoMigracionSesion,
    avisoRecordatorio48h,
    avisoWhatsApp,
    bloquesVCompletos,
    bloquesVSeccionRef,
    calidadResultado,
    cargandoLogs,
    cargandoMovimientosSesion,
    cargandoPricing,
    cargarDatosPricing,
    cargarMovimientosSesion,
    claseTextoOrigen,
    clienteHizoRitual,
    clienteOverrideConsulta,
    clienteVinculado,
    clientes,
    codigoCita,
    codigoCitaActual,
    codigoCitaMostrar,
    codigoCopiado,
    comparacionTresVias,
    condicionesCopiadas,
    consistenciaBaja,
    descontandoRef,
    diagQ2,
    editandoFirmaAutor,
    ejecutarDescuentoSiFinalizo,
    eleccionesPreviasVerb,
    eliminandoCita,
    enlaceMiCitaActual,
    enviandoRecordatorio48h,
    envioArquetipo,
    error,
    errorDiagnostica,
    errorEliminar,
    errorLogs,
    errorMovimientosSesion,
    errorPricing,
    esDueno,
    esMenorConTutor,
    esNoDefinido,
    esTatuadorAutenticado,
    estadoDiagnostica,
    estadoPendienteCambio,
    estadoSeccionRef,
    evaluarSyncCalendarTrasGuardado,
    fechaDiagnostica,
    form,
    formatearOrigenEtiqueta,
    fraseSecundaria,
    googleCalendarConectado,
    grupoDineroAbierto,
    grupoHistorialAbierto,
    grupoSeguimientoAbierto,
    guardadoOk,
    guardando,
    guardandoConsulta,
    guardandoFirmaAutor,
    guardarSesionCompleta,
    guiaPreparacionConsulta,
    avisoMaterialPlaneado,
    handleActualizarCantidadMaterial,
    handleActualizarCantidadMaterialPlaneado,
    handleActualizarFotoCedulaRapida,
    handleAgendarSesionDiagnostica,
    handleAgregarMaterialPlaneado,
    handleAgregarMaterialUsado,
    handleCambioEstado,
    handleConfirmarCambioEstado,
    handleConfirmarEliminarCita,
    handleEliminarMaterialPlaneado,
    handleEliminarMaterialUsado,
    handleEnviarCedulaPorCorreo,
    handleEnviarRecordatorioAhora,
    handleGuardarCambios,
    handleGuardarConsultaPresencial,
    handleGuardarFirmaTatuador,
    handleGuardarRitualBloqueV,
    handlePrellenarMaterialDesdeReceta,
    handlePrellenarPlaneadoDesdeReceta,
    hayAlertaCriticaRoja,
    hayOrigenes,
    historialEstados,
    horasEstimadasInput,
    ideaSorpresaPanel1,
    ideaSorpresaPanel2,
    inconsistencia,
    indicePricing,
    inputIntento1PanelRef,
    inputIntento2PanelRef,
    listaMaterialPlaneado,
    listaMaterialUsado,
    logsSesion,
    matchAlergiaNotas,
    matchAnticoagulantes,
    mensajeArquetipoCopiado,
    modalConsultaAbierto,
    modalEliminarAbierto,
    mostrarAgendarDiagnostica,
    mostrarBloquesVManual,
    mostrarSeccionBloquesV,
    mostrarSeccionVerbalizacion,
    mostrarVerbalizacionManual,
    motivoCambioEstado,
    motivoCambioFecha,
    motivoSesionDiagnostica,
    movimientosSesion,
    movsSesionReqIdRef,
    normalizarAlergia,
    notasCombinadasAlertas,
    nuevoMaterialCantidad,
    nuevoMaterialItemId,
    nuevoMaterialPlaneadoCantidad,
    nuevoMaterialPlaneadoItemId,
    setNuevoMaterialPlaneadoCantidad,
    setNuevoMaterialPlaneadoItemId,
    onAbrirManualSesion,
    onIrAIntegraciones,
    onRecomendacionesAbiertas,
    onRecomendacionesAbiertasRef,
    onSeccionEnfoqueAplicada,
    onSeccionEnfoqueAplicadaRef,
    onSesionEliminada,
    onSolicitarSyncGoogleCalendar,
    origenesRitual,
    pasoVerbalizacionPanel,
    pendienteAnalizarBloqueV,
    perfilArquetipoActual,
    perfilEstudio,
    piezasEditables,
    preguntaPaso2Panel,
    presupuestoSeccionRef,
    pricingCargado,
    pricingItems,
    pricingParams,
    pricingParamsExiste,
    pricingRecetas,
    pricingReqIdRef,
    pricingSesion,
    quitarPiezaDeSesion,
    recargaLogsTick,
    recomendacionConsulta,
    recomendacionesRef,
    reducedMotion,
    requiereSesionDiagnostica,
    resaltarRecomendaciones,
    resultadoDescuento,
    resumenPiezasPreview,
    ritualAbierto,
    ritualSeccionRef,
    sacudirSorpresaPanel1,
    salidasSesion,
    seccionEnfoqueInicial,
    sendgridConfigurado,
    sesion,
    sesionDiagnosticaCreada,
    sesionesMigradasEnVistaRef,
    setAgendandoDiagnostica,
    setAvisoCalendar,
    setAvisoCorreo,
    setAvisoDocumentos,
    setAvisoEnvioCedula,
    setAvisoMaterialUsado,
    setAvisoMigracionSesion,
    setAvisoRecordatorio48h,
    setAvisoWhatsApp,
    setCargandoLogs,
    setCargandoMovimientosSesion,
    setCargandoPricing,
    setClienteOverrideConsulta,
    setCodigoCopiado,
    setCondicionesCopiadas,
    setEditandoFirmaAutor,
    setEliminandoCita,
    setEnviandoRecordatorio48h,
    setError,
    setErrorDiagnostica,
    setErrorEliminar,
    setErrorLogs,
    setErrorMovimientosSesion,
    setErrorPricing,
    setEstadoDiagnostica,
    setEstadoPendienteCambio,
    setFechaDiagnostica,
    setForm,
    setGrupoDineroAbierto,
    setGrupoHistorialAbierto,
    setGrupoSeguimientoAbierto,
    setGuardadoOk,
    setGuardando,
    setGuardandoConsulta,
    setGuardandoFirmaAutor,
    setHorasEstimadasInput,
    setIdeaSorpresaPanel1,
    setIdeaSorpresaPanel2,
    setLogsSesion,
    setMensajeArquetipoCopiado,
    setModalConsultaAbierto,
    setModalEliminarAbierto,
    setMostrarAgendarDiagnostica,
    setMostrarBloquesVManual,
    setMostrarVerbalizacionManual,
    setMotivoCambioEstado,
    setMotivoCambioFecha,
    setMovimientosSesion,
    setNuevoMaterialCantidad,
    setNuevoMaterialItemId,
    setPasoVerbalizacionPanel,
    setPricingCargado,
    setPricingItems,
    setPricingParams,
    setPricingParamsExiste,
    setPricingRecetas,
    setRecargaLogsTick,
    setResaltarRecomendaciones,
    setResultadoDescuento,
    setRitualAbierto,
    setSacudirSorpresaPanel1,
    setSesionDiagnosticaCreada,
    setTutorialSesionAbierto,
    setUltimoEstadoCambiado,
    tieneForm,
    tonoCalidadResultado,
    tutorialSesionAbierto,
    ultimoEstadoCambiado,
    valoresSinAlergias,
    verbalizacion,
    verbalizacionCompleta,
    verbalizacionSeccionRef,
    waCambioEstado,
    waCedula,
    waConfirmacion,
    waRecordatorio24h,
  };
}

export type DetalleSesionCtx = ReturnType<typeof useDetalleSesion>;
