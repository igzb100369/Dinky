import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarSearch,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  Plus,
  RefreshCw,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  calcularDiagnosticoPiezas,
  type DiagnosticoCalculado,
  obtenerPerfilArquetipo,
} from '../engine/archetypeEngine';
import {
  actualizarDatosClienteRecurrentePublico,
  calcularDiagnosticoPublico,
  enviarFormularioPublico,
  guardarArquetipoPendienteSinCita,
  guardarFiltroDemograficoCliente,
  type ResumenClienteRecurrente,
  verificarCorreoRegistradoPublico,
  verificarIdentidadClienteRecurrentePublico,
} from '../services/dinkyDb';
import {
  ANTICOAGULANTES_OPCIONES,
  BLOQUE_I_OPCIONES,
  BLOQUE_II_OPCIONES,
  BLOQUE_III_OPCIONES,
  BLOQUE_IV_OPCIONES,
  BLUEPRINT_LIMITS,
  CANAL_CAPTACION_OTRO_PREFIX,
  CANAL_CAPTACION_PUBLICO_OPCIONES,
  CANTIDAD_TATUAJES_OPCIONES,
  CATEGORIAS_VERBALIZACION,
  type Cliente,
  COLOR_DESEADO_OPCIONES,
  CONDICION_PIEL_OPCIONES,
  CONDICIONES_ABONO_TEXTO,
  CONSENTIMIENTO_TEXTO,
  EMBARAZO_LACTANCIA_OPCIONES,
  ESTILO_DESEADO_OPCIONES,
  ESTILO_INTERES_OPCIONES,
  GENERO_OPCIONES,
  type MarcaCalidadRitual,
  MODIFICACIONES_OPCIONES,
  NIVEL_DETALLE_DESEADO_OPCIONES,
  type OrigenesRitual,
  type OrigenRespuestaRitual,
  type PiezaSesion,
  RANGOS_PRESUPUESTO_OPCIONES,
  type Sesion,
  SI_NO_NO_SE_OPCIONES,
  SI_NO_OPCIONES,
  YA_TATUADO_OPCIONES,
} from '../types/dinky';
import dinkyMesaInicio from '../assets/images/dinky_mesa_inicio_1797789205828.jpg';
import { CartaRitualOpcion } from '../utils/cartasVisuales';
import { analizarPresupuestoCliente } from '../utils/presupuestoAnalisis';
import {
  AVISO_REFERENCIA_CULTURAL,
  BLOQUE_INTRODUCCIONES,
  elegirIdeaAleatoriaSegura,
  obtenerGuiaTatuajeArquetipo,
  obtenerPersonalidadCarta,
  obtenerRecomendacionesArquetipo,
  PORTADA_NARRATIVA,
  PREGUNTA_BASE_VERBALIZACION_GUIA,
  SUGERENCIAS_VERBALIZACION_1,
  SugerenciaConector,
} from '../utils/narrativaRitual';
import {
  calcularCalidadResultadoRitual,
  calcularSintesisPublica,
  esRespuestaIndefinida,
} from '../utils/verbalizacion';
import {
  evaluarSesionDiagnosticaQ2,
  MENSAJE_SESION_DIAGNOSTICA_Q2,
} from '../utils/diagnosticoSesionRegla';
import {
  habilitarAudioRitual,
  reproducirEfecto,
} from '../utils/audioRitual';
import { CartaCeroOverlay } from './CartaCeroOverlay';
import { CedulaAutorCard } from './CedulaAutorCard';
import { CitaQrCard } from './CitaQrCard';
import { ClientTopBar } from './ClientTopBar';
import {
  ConsentimientoTutorModal,
  DatosTutorMenor,
} from './ConsentimientoTutorModal';
import { ConsultaServiciosView } from './ConsultaServiciosView';
import {
  normalizarNombreCompleto,
  separarNombreCompleto,
  unirNombreCompleto,
} from '../utils/nombreCliente';
import {
  formatearTelefono,
  MENSAJE_ERROR_TELEFONO,
  normalizarTelefono,
} from '../utils/telefono';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';
import { TelefonoInput } from './TelefonoInput';
import { MiCitaView } from './MiCitaView';
import { EscenaRitualId, RitualEscenaLayer } from './RitualEscenaLayer';
import { TamanoSelectField } from './TamanoSelectField';
import { ZonaSelectField } from './ZonaSelectField';

type ModoPublico =
  | 'portada'
  | 'mi_cita'
  | 'consulta_servicios'
  | 'descubrimiento_carta0'
  | 'descubrimiento_datos'
  | 'descubrimiento_bloques'
  | 'descubrimiento_verbalizacion'
  | 'descubrimiento_revelacion'
  | 'descubrimiento_filtro'
  | 'descubrimiento_cedula'
  | 'cita';

interface PiezaDraftPublica {
  id: string;
  Zona: string;
  Tamaño: string;
  Bloque_I: string;
  Bloque_II: string;
  Bloque_III: string;
  Bloque_IV: string;
  editarBloques: boolean;
}

const TITULOS_PASO_CITA: Record<1 | 2 | 3, string> = {
  1: 'Datos de contacto',
  2: 'Pre-cita',
  3: 'Presupuesto',
};

function crearPiezaDraftVacia(prefill?: {
  Bloque_I?: string;
  Bloque_II?: string;
  Bloque_III?: string;
  Bloque_IV?: string;
}): PiezaDraftPublica {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    Zona: '',
    Tamaño: '',
    Bloque_I: prefill?.Bloque_I ?? '',
    Bloque_II: prefill?.Bloque_II ?? '',
    Bloque_III: prefill?.Bloque_III ?? '',
    Bloque_IV: prefill?.Bloque_IV ?? '',
    editarBloques: false,
  };
}

const MENSAJE_DESPEDIDA_ARQUETIPO =
  'Gracias por descubrir tu arquetipo. Si algún día quieres agendar tu cita, aquí estaremos.';

type NumeroBloqueRitual = 1 | 2 | 3 | 4;

function normalizarNumeroBloque(paso: number): NumeroBloqueRitual {
  if (paso <= 1) return 1;
  if (paso === 2) return 2;
  if (paso === 3) return 3;
  return 4;
}

function obtenerOpcionesBaseBloque(
  paso: NumeroBloqueRitual,
): readonly string[] {
  if (paso === 1) return BLOQUE_I_OPCIONES;
  if (paso === 2) return BLOQUE_II_OPCIONES;
  if (paso === 3) return BLOQUE_III_OPCIONES;
  return BLOQUE_IV_OPCIONES;
}

function barajarOpcionesBloque(opciones: readonly string[]): string[] {
  const copia = [...opciones];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copia[i];
    copia[i] = copia[j];
    copia[j] = tmp;
  }
  return copia;
}

function crearOrdenInicialBloques(): Record<NumeroBloqueRitual, string[]> {
  return {
    1: barajarOpcionesBloque(BLOQUE_I_OPCIONES),
    2: barajarOpcionesBloque(BLOQUE_II_OPCIONES),
    3: barajarOpcionesBloque(BLOQUE_III_OPCIONES),
    4: barajarOpcionesBloque(BLOQUE_IV_OPCIONES),
  };
}

interface FormularioPublicoViewProps {
  onIrAAccesoTatuador: () => void;
}

function leerParametrosMiCitaUrl(): {
  abrirMiCita: boolean;
  sesionId: string;
  codigo: string;
} {
  if (typeof window === 'undefined') {
    return { abrirMiCita: false, sesionId: '', codigo: '' };
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const vista = (params.get('vista') ?? '').trim().toLowerCase();
    const sesionId = (params.get('sesion') ?? '').trim().toUpperCase();
    const codigo = (params.get('codigo') ?? '').trim().toUpperCase();
    const abrirMiCita =
      vista === 'mi_cita' || Boolean(sesionId && codigo);
    return { abrirMiCita, sesionId, codigo };
  } catch {
    return { abrirMiCita: false, sesionId: '', codigo: '' };
  }
}

function limpiarParametrosUrl() {
  if (typeof window === 'undefined' || !window.location.search) return;
  try {
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.hash}`,
    );
  } catch {
    // Ignorar si history.replaceState no está disponible
  }
}

const RITUAL_COMPLETADO_STORAGE_KEY = 'dinky_ritual_completado_v1';

function leerRitualCompletadoLocal(): boolean {
  try {
    return window.localStorage.getItem(RITUAL_COMPLETADO_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function marcarRitualCompletadoLocal(): void {
  try {
    window.localStorage.setItem(RITUAL_COMPLETADO_STORAGE_KEY, '1');
  } catch {
    // Ignorar si localStorage no está disponible
  }
}

const BORRADOR_CITA_STORAGE_KEY = 'dinky_borrador_cita_v1';
const BORRADOR_CITA_TTL_MS = 7 * 24 * 60 * 60 * 1000;

type PasoCitaNumero = 1 | 2 | 3;
type CampoPersonalConocido =
  | 'nombre'
  | 'correo'
  | 'mayorDeEdad'
  | 'edad'
  | 'telefono'
  | 'cedula'
  | 'genero'
  | 'canalCaptacion'
  | 'alergias';

interface BorradorCitaLocal {
  pasoCita: PasoCitaNumero;
  nombre: string;
  correo: string;
  mayorDeEdad: string;
  telefono: string;
  cedula: string;
  edad: string;
  genero: string;
  canalCaptacion: string;
  canalCaptacionOtro: string;
  alergias: string;
  anticoagulantes: string;
  condicionPiel: string;
  enfermedadSanguinea: string;
  medicamentos: string;
  medicamentosDetalle: string;
  embarazoLactancia: string;
  diabetes: string;
  epilepsia: string;
  fechaTentativa: string;
  zonaCuerpo: string;
  piezasCita: PiezaDraftPublica[];
  ideaFrase: string;
  estiloDeseado: string;
  colorDeseado: string;
  nivelDetalleDeseado: string;
  imagenReferenciaUrl: string;
  rangoPresupuesto: string;
  observacionesCliente: string;
  guardadoEn: string;
}

function leerBorradorCitaLocal(): BorradorCitaLocal | null {
  try {
    const raw = window.localStorage.getItem(BORRADOR_CITA_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BorradorCitaLocal> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const guardadoMs =
      typeof parsed.guardadoEn === 'string' ? Date.parse(parsed.guardadoEn) : NaN;
    if (!Number.isNaN(guardadoMs) && Date.now() - guardadoMs > BORRADOR_CITA_TTL_MS) {
      window.localStorage.removeItem(BORRADOR_CITA_STORAGE_KEY);
      return null;
    }
    const pasoNum = Number(parsed.pasoCita);
    const pasoCita: PasoCitaNumero =
      pasoNum >= 1 && pasoNum <= 3
        ? (pasoNum as PasoCitaNumero)
        : pasoNum === 4
          ? 2
          : pasoNum >= 5
            ? 3
            : 1;
    const str = (val: unknown) => (typeof val === 'string' ? val : '');
    const piezasRaw = Array.isArray(parsed.piezasCita) ? parsed.piezasCita : [];
    const piezasCita: PiezaDraftPublica[] =
      piezasRaw.length > 0
        ? piezasRaw.map((p, idx) => ({
            id: str(p?.id) || `draft-${idx}-${Date.now()}`,
            Zona: str(p?.Zona),
            Tamaño: str(p?.Tamaño),
            Bloque_I: str(p?.Bloque_I),
            Bloque_II: str(p?.Bloque_II),
            Bloque_III: str(p?.Bloque_III),
            Bloque_IV: str(p?.Bloque_IV),
            editarBloques: Boolean(p?.editarBloques),
          }))
        : [crearPiezaDraftVacia()];

    return {
      pasoCita,
      nombre: str(parsed.nombre),
      correo: str(parsed.correo),
      mayorDeEdad: str(parsed.mayorDeEdad),
      telefono: str(parsed.telefono),
      cedula: str(parsed.cedula),
      edad: str(parsed.edad),
      genero: str(parsed.genero),
      canalCaptacion: str(parsed.canalCaptacion),
      canalCaptacionOtro: str(parsed.canalCaptacionOtro),
      alergias: str(parsed.alergias),
      anticoagulantes: str(parsed.anticoagulantes),
      condicionPiel: str(parsed.condicionPiel),
      enfermedadSanguinea: str(parsed.enfermedadSanguinea),
      medicamentos: str(parsed.medicamentos),
      medicamentosDetalle: str(parsed.medicamentosDetalle),
      embarazoLactancia: str(parsed.embarazoLactancia),
      diabetes: str(parsed.diabetes),
      epilepsia: str(parsed.epilepsia),
      fechaTentativa: str(parsed.fechaTentativa),
      zonaCuerpo: str(parsed.zonaCuerpo),
      piezasCita,
      ideaFrase: str(parsed.ideaFrase),
      estiloDeseado: str(parsed.estiloDeseado),
      colorDeseado: str(parsed.colorDeseado),
      nivelDetalleDeseado: str(parsed.nivelDetalleDeseado),
      imagenReferenciaUrl: str(parsed.imagenReferenciaUrl),
      rangoPresupuesto: str(parsed.rangoPresupuesto),
      observacionesCliente: str(parsed.observacionesCliente),
      guardadoEn: str(parsed.guardadoEn) || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function guardarBorradorCitaLocal(borrador: BorradorCitaLocal): void {
  try {
    window.localStorage.setItem(
      BORRADOR_CITA_STORAGE_KEY,
      JSON.stringify(borrador),
    );
  } catch {
    // Ignorar si localStorage no está disponible o sin cuota
  }
}

function limpiarBorradorCitaLocal(): void {
  try {
    window.localStorage.removeItem(BORRADOR_CITA_STORAGE_KEY);
  } catch {
    // Ignorar si localStorage no está disponible
  }
}

function esArquetipoAnteriorValido(valor?: string | null): boolean {
  const limpio = (valor ?? '').trim();
  return Boolean(limpio && limpio !== 'No definido' && limpio !== 'Por definir');
}

export const FormularioPublicoView: React.FC<FormularioPublicoViewProps> = ({
  onIrAAccesoTatuador,
}) => {
  const reducedMotion = useReducedMotion();
  const [modo, setModo] = useState<ModoPublico>(() =>
    leerParametrosMiCitaUrl().abrirMiCita ? 'mi_cita' : 'portada',
  );
  const [pasoBloque, setPasoBloque] = useState<number>(1);
  const [bloqueRevelado, setBloqueRevelado] = useState(false);
  const [ordenCartasBloques, setOrdenCartasBloques] = useState<
    Record<NumeroBloqueRitual, string[]>
  >(() => crearOrdenInicialBloques());
  const [pasoVerbalizacion, setPasoVerbalizacion] = useState<0 | 1 | 2 | 3>(0);
  const [ayudaPantalla1Abierta, setAyudaPantalla1Abierta] = useState(false);
  const [ayudaPantalla2Abierta, setAyudaPantalla2Abierta] = useState(false);
  const [sugerenciaConectorId, setSugerenciaConectorId] = useState<string | null>(
    null,
  );
  const [continuacionConector, setContinuacionConector] = useState('');
  const [ideaSorpresa1, setIdeaSorpresa1] = useState<string | null>(null);
  const [ideaSorpresa2, setIdeaSorpresa2] = useState<string | null>(null);
  const [sacudirSorpresa1, setSacudirSorpresa1] = useState(false);
  const [sacudirSorpresa2, setSacudirSorpresa2] = useState(false);
  const inputIntento1Ref = useRef<HTMLInputElement | null>(null);
  const inputIntento2Ref = useRef<HTMLInputElement | null>(null);
  const inputConector1Ref = useRef<HTMLInputElement | null>(null);
  const yaReveloEnSesionRef = useRef(false);
  const [esPrimeraRevelacionActual, setEsPrimeraRevelacionActual] = useState(true);
  const [esRitualRepetido, setEsRitualRepetido] = useState(false);
  const [bloqueI, setBloqueI] = useState('');
  const [bloqueII, setBloqueII] = useState('');
  const [bloqueIII, setBloqueIII] = useState('');
  const [matizIII, setMatizIII] = useState('');
  const [bloqueIV, setBloqueIV] = useState('');
  const [intento1, setIntento1] = useState('');
  const [intento2, setIntento2] = useState('');
  const [categoriaVerbalizacion, setCategoriaVerbalizacion] = useState('');
  const [origenesBloques, setOrigenesBloques] = useState<{
    I: OrigenRespuestaRitual | '';
    II: OrigenRespuestaRitual | '';
    III: OrigenRespuestaRitual | '';
    IV: OrigenRespuestaRitual | '';
  }>({ I: '', II: '', III: '', IV: '' });
  const [origenIntento1, setOrigenIntento1] = useState<OrigenRespuestaRitual | ''>('');
  const [origenIntento2, setOrigenIntento2] = useState<OrigenRespuestaRitual | ''>('');
  const [origenCategoria, setOrigenCategoria] = useState<OrigenRespuestaRitual | ''>('');
  const [ideaAceptada1, setIdeaAceptada1] = useState('');
  const [ideaAceptada2, setIdeaAceptada2] = useState('');
  const inicioPasoBloqueRef = useRef<number>(Date.now());
  const exploroBloqueRef = useRef<Record<number, boolean>>({});
  const [rangoPresupuesto, setRangoPresupuesto] = useState('');
  const [calculandoArquetipo, setCalculandoArquetipo] = useState(false);
  const [resultadoDescubrimiento, setResultadoDescubrimiento] =
    useState<DiagnosticoCalculado | null>(null);
  const [calidadResultadoRitual, setCalidadResultadoRitual] =
    useState<MarcaCalidadRitual | ''>('');
  const [mensajeDespedida, setMensajeDespedida] = useState<string | null>(null);
  const [errorDescubrimiento, setErrorDescubrimiento] = useState<string | null>(null);
  const errorDescubrimientoPrevRef = useRef<string | null>(null);
  const ultimoPencilAudioRef = useRef<number>(0);
  const [modalSalirRitualAbierto, setModalSalirRitualAbierto] = useState(false);

  const reproducirLapizSuave = () => {
    const ahora = Date.now();
    if (ahora - ultimoPencilAudioRef.current < 1600) return;
    ultimoPencilAudioRef.current = ahora;
    reproducirEfecto('pencil');
  };

  useEffect(() => {
    const previo = errorDescubrimientoPrevRef.current;
    errorDescubrimientoPrevRef.current = errorDescubrimiento;
    if (errorDescubrimiento && errorDescubrimiento !== previo) {
      reproducirEfecto('error');
    }
  }, [errorDescubrimiento]);

  const [mostrarFormCorreoArquetipo, setMostrarFormCorreoArquetipo] =
    useState(false);
  const [correoArquetipoInput, setCorreoArquetipoInput] = useState('');
  const [nombreArquetipoInput, setNombreArquetipoInput] = useState('');
  const [consentimientoArquetipo, setConsentimientoArquetipo] = useState(true);
  const [enviandoCorreoArquetipo, setEnviandoCorreoArquetipo] = useState(false);
  const [errorCorreoArquetipo, setErrorCorreoArquetipo] = useState<string | null>(
    null,
  );
  const [correoArquetipoEnviado, setCorreoArquetipoEnviado] = useState<
    string | null
  >(null);

  const [nombre, setNombre] = useState('');
  const [nombrePilaRitual, setNombrePilaRitual] = useState('');
  const [apellidoRitual, setApellidoRitual] = useState('');
  const [correoYaDadoInicio, setCorreoYaDadoInicio] = useState(false);
  const [ritualGuardado, setRitualGuardado] = useState<{
    clienteId: string;
    sesionId: string;
    codigoCita: string;
  } | null>(null);
  const [yaTatuado, setYaTatuado] = useState('');
  const [cantidadTatuajes, setCantidadTatuajes] = useState('');
  const [modificaciones, setModificaciones] = useState('');
  const [estiloInteres, setEstiloInteres] = useState('');
  const [guardandoFiltro, setGuardandoFiltro] = useState(false);
  const [correo, setCorreo] = useState('');
  const [mayorDeEdad, setMayorDeEdad] = useState('');
  const [tutorConsentimiento, setTutorConsentimiento] =
    useState<DatosTutorMenor | null>(null);
  const [modalTutorAbierto, setModalTutorAbierto] = useState(false);
  const [telefono, setTelefono] = useState('');
  const [cedula, setCedula] = useState('');
  const [edad, setEdad] = useState('');
  const [genero, setGenero] = useState('');
  const [canalCaptacion, setCanalCaptacion] = useState('');
  const [canalCaptacionOtro, setCanalCaptacionOtro] = useState('');
  const [alergias, setAlergias] = useState('');
  const [anticoagulantes, setAnticoagulantes] = useState('');
  const [condicionPiel, setCondicionPiel] = useState('');
  const [enfermedadSanguinea, setEnfermedadSanguinea] = useState('');
  const [medicamentos, setMedicamentos] = useState('');
  const [medicamentosDetalle, setMedicamentosDetalle] = useState('');
  const [embarazoLactancia, setEmbarazoLactancia] = useState('');
  const [diabetes, setDiabetes] = useState('');
  const [epilepsia, setEpilepsia] = useState('');
  const [consentimiento, setConsentimiento] = useState(false);
  const [fechaTentativa, setFechaTentativa] = useState('');
  const [zonaCuerpo, setZonaCuerpo] = useState('');
  const [piezasCita, setPiezasCita] = useState<PiezaDraftPublica[]>(() => [
    crearPiezaDraftVacia(),
  ]);
  const [pasoCita, setPasoCita] = useState<PasoCitaNumero>(1);

  // Preguntas 15-19 y observaciones
  const [ideaFrase, setIdeaFrase] = useState('');
  const [estiloDeseado, setEstiloDeseado] = useState('');
  const [colorDeseado, setColorDeseado] = useState('');
  const [nivelDetalleDeseado, setNivelDetalleDeseado] = useState('');
  const [imagenReferenciaUrl, setImagenReferenciaUrl] = useState('');
  const [observacionesCliente, setObservacionesCliente] = useState('');

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmacion, setConfirmacion] = useState<{
    nombre: string;
    clienteExistente: boolean;
    codigoCita: string;
    sesionId: string;
  } | null>(null);
  const [codigoCopiado, setCodigoCopiado] = useState(false);
  const [sesionIdCopiado, setSesionIdCopiado] = useState(false);
  const [miCitaPrefill, setMiCitaPrefill] = useState<{
    sesionId: string;
    codigo: string;
  }>(() => {
    const inicial = leerParametrosMiCitaUrl();
    return { sesionId: inicial.sesionId, codigo: inicial.codigo };
  });

  // Q.3 — Cliente recurrente con doble validación en portada
  const [correoPortada, setCorreoPortada] = useState('');
  const [pasoPortadaRecurrente, setPasoPortadaRecurrente] = useState<
    'correo' | 'validar' | 'resumen'
  >('correo');
  const [cedulaValidacion, setCedulaValidacion] = useState('');
  const [telefonoValidacion, setTelefonoValidacion] = useState('');
  const [cargandoPortadaRecurrente, setCargandoPortadaRecurrente] =
    useState(false);
  const [errorPortadaRecurrente, setErrorPortadaRecurrente] = useState<
    string | null
  >(null);
  const [falloPermisoPortada, setFalloPermisoPortada] = useState(false);
  const [resumenRecurrente, setResumenRecurrente] =
    useState<ResumenClienteRecurrente | null>(null);
  const [editandoDatosRecurrente, setEditandoDatosRecurrente] = useState(false);
  const [nombreEditRecurrente, setNombreEditRecurrente] = useState('');
  const [telefonoEditRecurrente, setTelefonoEditRecurrente] = useState('');
  const [alergiasEditRecurrente, setAlergiasEditRecurrente] = useState('');
  const [guardandoDatosRecurrente, setGuardandoDatosRecurrente] =
    useState(false);
  const [avisoDatosRecurrente, setAvisoDatosRecurrente] = useState<
    string | null
  >(null);
  const [borradorDisponible, setBorradorDisponible] =
    useState<BorradorCitaLocal | null>(() => leerBorradorCitaLocal());
  const [borradorRetomado, setBorradorRetomado] = useState(false);
  const [camposConocidosRecurrente, setCamposConocidosRecurrente] = useState<
    Partial<Record<CampoPersonalConocido, boolean>>
  >({});
  const [editarDatosConocidos, setEditarDatosConocidos] = useState(false);

  useEffect(() => {
    if (modo !== 'cita' || confirmacion) return;
    const hayContenido = Boolean(
      pasoCita > 1 ||
        nombre.trim() ||
        correo.trim() ||
        mayorDeEdad ||
        telefono.trim() ||
        cedula.trim() ||
        edad.trim() ||
        genero ||
        canalCaptacion ||
        canalCaptacionOtro.trim() ||
        alergias.trim() ||
        anticoagulantes ||
        condicionPiel ||
        enfermedadSanguinea ||
        medicamentos ||
        medicamentosDetalle.trim() ||
        embarazoLactancia ||
        diabetes ||
        epilepsia ||
        fechaTentativa ||
        zonaCuerpo.trim() ||
        piezasCita.length > 1 ||
        piezasCita.some((p) => p.Zona.trim() || p.Tamaño.trim()) ||
        ideaFrase.trim() ||
        estiloDeseado ||
        colorDeseado ||
        nivelDetalleDeseado ||
        imagenReferenciaUrl.trim() ||
        rangoPresupuesto ||
        observacionesCliente.trim(),
    );
    if (!hayContenido) return;

    const timer = window.setTimeout(() => {
      const borrador: BorradorCitaLocal = {
        pasoCita,
        nombre,
        correo,
        mayorDeEdad,
        telefono,
        cedula,
        edad,
        genero,
        canalCaptacion,
        canalCaptacionOtro,
        alergias,
        anticoagulantes,
        condicionPiel,
        enfermedadSanguinea,
        medicamentos,
        medicamentosDetalle,
        embarazoLactancia,
        diabetes,
        epilepsia,
        fechaTentativa,
        zonaCuerpo,
        piezasCita,
        ideaFrase,
        estiloDeseado,
        colorDeseado,
        nivelDetalleDeseado,
        imagenReferenciaUrl,
        rangoPresupuesto,
        observacionesCliente,
        guardadoEn: new Date().toISOString(),
      };
      guardarBorradorCitaLocal(borrador);
      setBorradorDisponible(borrador);
    }, 400);

    return () => window.clearTimeout(timer);
  }, [
    modo,
    confirmacion,
    pasoCita,
    nombre,
    correo,
    mayorDeEdad,
    telefono,
    cedula,
    edad,
    genero,
    canalCaptacion,
    canalCaptacionOtro,
    alergias,
    anticoagulantes,
    condicionPiel,
    enfermedadSanguinea,
    medicamentos,
    medicamentosDetalle,
    embarazoLactancia,
    diabetes,
    epilepsia,
    fechaTentativa,
    zonaCuerpo,
    piezasCita,
    ideaFrase,
    estiloDeseado,
    colorDeseado,
    nivelDetalleDeseado,
    imagenReferenciaUrl,
    rangoPresupuesto,
    observacionesCliente,
  ]);

  const tieneDescubrimientoPreseleccionado = Boolean(
    bloqueI && bloqueII && bloqueIII && bloqueIV && resultadoDescubrimiento,
  );

  const edadParsed = Number(edad);
  const edadValida =
    edad.trim() !== '' &&
    !Number.isNaN(edadParsed) &&
    edadParsed >= 1 &&
    edadParsed <= 130
      ? edadParsed
      : null;
  const incongruenciaEdad =
    mayorDeEdad === 'Sí' && edadValida !== null && edadValida < 19;
  const requiereTutor = mayorDeEdad === 'No' || incongruenciaEdad;
  const mensajeTutorRequerido = incongruenciaEdad
    ? `Detectamos una incongruencia: indicaste ser mayor de 18, pero tu edad es ${edad.trim()}. Para continuar, necesitamos el consentimiento de un adulto responsable.`
    : 'Para agendar necesitas el consentimiento de un adulto responsable. Completa la autorización de consentimiento para menores.';

  const piezasCalculoPreview = calcularDiagnosticoPiezas(
    piezasCita.map((p, idx) => ({
      Bloque_I:
        p.Bloque_I || (idx === 0 && tieneDescubrimientoPreseleccionado ? bloqueI : ''),
      Bloque_II:
        p.Bloque_II || (idx === 0 && tieneDescubrimientoPreseleccionado ? bloqueII : ''),
      Bloque_III:
        p.Bloque_III || (idx === 0 && tieneDescubrimientoPreseleccionado ? bloqueIII : ''),
      Bloque_IV:
        p.Bloque_IV || (idx === 0 && tieneDescubrimientoPreseleccionado ? bloqueIV : ''),
      Zona: p.Zona,
      Tamaño: p.Tamaño,
    })),
  );

  const canalCaptacionFinal =
    canalCaptacion === 'Otro'
      ? `${CANAL_CAPTACION_OTRO_PREFIX}${canalCaptacionOtro.trim()}`.slice(
          0,
          BLUEPRINT_LIMITS.cliente.Canal_captacion,
        )
      : canalCaptacion;

  const validarPasoCita = (paso: PasoCitaNumero): string | null => {
    if (paso === 1) {
      if (!nombre.trim()) return 'El nombre completo es obligatorio.';
      const correoLimpio = correo.trim().toLowerCase();
      if (!correoLimpio || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
        return 'Ingresa un correo electrónico válido.';
      }
      if (!tieneDescubrimientoPreseleccionado) {
        if (!mayorDeEdad) return 'Indica si eres mayor de 18 años.';
        if (edadValida === null) return 'Ingresa una edad numérica válida.';
      }
      if (!telefono.trim()) return 'El teléfono es obligatorio.';
      if (!normalizarTelefono(telefono)) return MENSAJE_ERROR_TELEFONO;
      return null;
    }

    if (paso === 2) {
      if (!fechaTentativa) {
        return 'Selecciona una fecha tentativa para la sesión.';
      }
      const zonaPrincipal = (piezasCita[0]?.Zona ?? zonaCuerpo).trim();
      if (!zonaPrincipal || zonaPrincipal === 'Otro') {
        return 'Indica o especifica la zona del cuerpo.';
      }
      if (!ideaFrase.trim()) {
        return 'Cuéntame tu idea en una frase.';
      }
      return null;
    }

    if (paso === 3) {
      if (!rangoPresupuesto) {
        return 'Selecciona un rango de presupuesto aproximado para continuar.';
      }
      return null;
    }

    return null;
  };

  const handleSiguientePasoCita = () => {
    const err = validarPasoCita(pasoCita);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    if (pasoCita < 3) {
      setPasoCita((prev) => (prev + 1) as PasoCitaNumero);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pasoCita < 3) {
      handleSiguientePasoCita();
      return;
    }

    setError(null);
    for (const paso of [1, 2, 3] as const) {
      const err = validarPasoCita(paso);
      if (err) {
        setPasoCita(paso);
        setError(err);
        return;
      }
    }

    const correoLimpio = correo.trim().toLowerCase();
    const zonaPrincipal =
      piezasCita[0]?.Zona.trim() || zonaCuerpo.trim();
    const piezasParaEnviar: PiezaSesion[] | undefined =
      piezasCita.length > 1 ? piezasCalculoPreview.piezas : undefined;

    setEnviando(true);
    try {
      const telefonoNormalizado = normalizarTelefono(telefono) ?? telefono.trim();
      const res = await enviarFormularioPublico({
        nombre,
        correo: correoLimpio,
        mayorDeEdad,
        tutorConsentimiento: null,
        telefono: telefonoNormalizado,
        cedula: '',
        edad,
        genero: '',
        canalCaptacion: '',
        alergias: '',
        anticoagulantes: '',
        condicionPiel: '',
        enfermedadSanguinea: '',
        medicamentos: '',
        medicamentosDetalle: '',
        embarazoLactancia: '',
        diabetes: '',
        epilepsia: '',
        consentimiento: false,
        timestampConsentimiento: '',
        fechaTentativa,
        zonaCuerpo: zonaPrincipal,
        ideaFrase,
        estiloDeseado: '',
        colorDeseado: '',
        nivelDetalleDeseado: '',
        imagenReferenciaUrl: '',
        rangoPresupuesto,
        observacionesCliente: '',
        piezas: piezasParaEnviar,
        pendienteConsulta: true,
        ...(tieneDescubrimientoPreseleccionado && resultadoDescubrimiento
          ? {
              bloqueI,
              bloqueII,
              bloqueIII,
              bloqueIV,
              matizIII,
              diagnostico: resultadoDescubrimiento,
              intento1: intento1.trim(),
              intento2: intento2.trim(),
              categoriaVerbalizacion,
              sintesisFigura: calcularSintesisPublica({ intento1, intento2 }),
              origenesRitual: construirOrigenesRitualActual(),
              calidadResultado: calidadResultadoRitual || undefined,
            }
          : {}),
      });
      limpiarBorradorCitaLocal();
      setBorradorDisponible(null);
      setBorradorRetomado(false);
      setConfirmacion({
        nombre: res.nombre,
        clienteExistente: res.clienteExistente,
        codigoCita: res.codigoCita,
        sesionId: res.sesionId,
      });
      setCodigoCopiado(false);
      setSesionIdCopiado(false);
    } catch (err) {
      let msg = 'No pudimos registrar tu solicitud. Intenta de nuevo.';
      if (err instanceof Error) {
        if (err.message.startsWith('{')) {
          msg = 'No pudimos registrar tu solicitud. Intenta de nuevo.';
        } else {
          msg = err.message;
        }
      }
      setError(msg);
    } finally {
      setEnviando(false);
    }
  };

  const limpiarDescubrimiento = () => {
    setBloqueI('');
    setBloqueII('');
    setBloqueIII('');
    setMatizIII('');
    setBloqueIV('');
    setIntento1('');
    setIntento2('');
    setCategoriaVerbalizacion('');
    setOrigenesBloques({ I: '', II: '', III: '', IV: '' });
    setOrigenIntento1('');
    setOrigenIntento2('');
    setOrigenCategoria('');
    setIdeaAceptada1('');
    setIdeaAceptada2('');
    exploroBloqueRef.current = {};
    setCalidadResultadoRitual('');
    setRangoPresupuesto('');
    setOrdenCartasBloques(crearOrdenInicialBloques());
    setPasoBloque(1);
    setPasoVerbalizacion(0);
    setAyudaPantalla1Abierta(false);
    setAyudaPantalla2Abierta(false);
    setSugerenciaConectorId(null);
    setContinuacionConector('');
    setIdeaSorpresa1(null);
    setIdeaSorpresa2(null);
    setResultadoDescubrimiento(null);
    setErrorDescubrimiento(null);
    setCalculandoArquetipo(false);
    setModalSalirRitualAbierto(false);
    setMostrarFormCorreoArquetipo(false);
    setErrorCorreoArquetipo(null);
    setCorreoArquetipoEnviado(null);
    setEnviandoCorreoArquetipo(false);
    setRitualGuardado(null);
    setYaTatuado('');
    setCantidadTatuajes('');
    setModificaciones('');
    setEstiloInteres('');
    setGuardandoFiltro(false);
  };

  const sugerenciaConectorActiva: SugerenciaConector | null =
    SUGERENCIAS_VERBALIZACION_1.find((s) => s.id === sugerenciaConectorId) ?? null;

  const puedeContinuarPantalla1 = sugerenciaConectorActiva
    ? continuacionConector.trim().length > 0
    : intento1.trim().length > 0;

  const hayProgresoRitual = Boolean(
    bloqueI ||
      bloqueII ||
      bloqueIII ||
      bloqueIV ||
      intento1.trim() ||
      intento2.trim() ||
      categoriaVerbalizacion,
  );

  const enFlujoRitual =
    modo === 'descubrimiento_carta0' ||
    modo === 'descubrimiento_datos' ||
    modo === 'descubrimiento_bloques' ||
    modo === 'descubrimiento_verbalizacion' ||
    modo === 'descubrimiento_revelacion' ||
    modo === 'descubrimiento_filtro' ||
    modo === 'descubrimiento_cedula';

  const solicitarVolverInicioRitual = () => {
    if (calculandoArquetipo) return;
    if (enFlujoRitual && hayProgresoRitual && !correoArquetipoEnviado) {
      setModalSalirRitualAbierto(true);
      return;
    }
    limpiarParametrosUrl();
    limpiarDescubrimiento();
    setConfirmacion(null);
    setError(null);
    setMensajeDespedida(null);
    setMiCitaPrefill({ sesionId: '', codigo: '' });
    setModo('portada');
  };

  const reiniciarFlujoRecurrentePortada = () => {
    setPasoPortadaRecurrente('correo');
    setCedulaValidacion('');
    setTelefonoValidacion('');
    setErrorPortadaRecurrente(null);
    setFalloPermisoPortada(false);
    setResumenRecurrente(null);
    setEditandoDatosRecurrente(false);
    setAvisoDatosRecurrente(null);
    setCamposConocidosRecurrente({});
    setEditarDatosConocidos(false);
  };

  const prellenarFormularioDesdeResumen = (
    resumen: ResumenClienteRecurrente,
    conservarExistentes = false,
  ) => {
    const cli = resumen.clienteCompleto;
    const conocidos: Partial<Record<CampoPersonalConocido, boolean>> = {};

    const nombreResuelto =
      (conservarExistentes ? nombre.trim() : '') ||
      nombreEditRecurrente.trim() ||
      resumen.nombre ||
      cli?.Nombre ||
      '';
    setNombre(nombreResuelto);
    if (nombreResuelto) conocidos.nombre = true;

    const correoResuelto =
      (conservarExistentes ? correo.trim() : '') ||
      resumen.correo ||
      cli?.Correo ||
      correoPortada.trim().toLowerCase();
    setCorreo(correoResuelto);
    if (correoResuelto) {
      conocidos.correo = true;
      setCorreoYaDadoInicio(true);
    }
    if (nombreResuelto && !nombrePilaRitual && !apellidoRitual) {
      const partes = separarNombreCompleto(nombreResuelto);
      setNombrePilaRitual(partes.nombre);
      setApellidoRitual(partes.apellido);
    }

    const telefonoResuelto =
      (conservarExistentes ? telefono.trim() : '') ||
      telefonoEditRecurrente.trim() ||
      telefonoValidacion.trim() ||
      cli?.Teléfono ||
      '';
    setTelefono(telefonoResuelto);
    if (telefonoResuelto) conocidos.telefono = true;

    const cedulaResuelta =
      (conservarExistentes ? cedula.trim() : '') ||
      cedulaValidacion.trim() ||
      cli?.Nro_cedula ||
      '';
    setCedula(cedulaResuelta);
    if (cedulaResuelta) conocidos.cedula = true;

    if (cli?.Edad !== null && cli?.Edad !== undefined) {
      if (!conservarExistentes || !edad.trim()) {
        setEdad(String(cli.Edad));
      }
      if (!conservarExistentes || !mayorDeEdad) {
        setMayorDeEdad(cli.Edad >= 18 ? 'Sí' : 'No');
      }
      conocidos.edad = true;
      conocidos.mayorDeEdad = true;
    }

    if (cli?.Género) {
      if (!conservarExistentes || !genero) setGenero(cli.Género);
      conocidos.genero = true;
    }

    const canalBruto = (cli?.Canal_captacion ?? '').trim();
    if (canalBruto && (!conservarExistentes || !canalCaptacion)) {
      if (canalBruto.startsWith(CANAL_CAPTACION_OTRO_PREFIX)) {
        const detalle = canalBruto.slice(CANAL_CAPTACION_OTRO_PREFIX.length).trim();
        setCanalCaptacion('Otro');
        setCanalCaptacionOtro(detalle);
        if (detalle) conocidos.canalCaptacion = true;
      } else if (
        (CANAL_CAPTACION_PUBLICO_OPCIONES as readonly string[]).includes(
          canalBruto,
        )
      ) {
        setCanalCaptacion(canalBruto);
        setCanalCaptacionOtro('');
        if (canalBruto !== 'Otro') conocidos.canalCaptacion = true;
      } else {
        setCanalCaptacion('Otro');
        setCanalCaptacionOtro(canalBruto);
        conocidos.canalCaptacion = true;
      }
    } else if (
      conservarExistentes &&
      canalCaptacion &&
      (canalCaptacion !== 'Otro' || canalCaptacionOtro.trim())
    ) {
      conocidos.canalCaptacion = true;
    }

    const alergiasResueltas =
      (conservarExistentes ? alergias.trim() : '') ||
      alergiasEditRecurrente.trim() ||
      (cli?.Alergias ?? '').trim();
    if (alergiasResueltas) {
      setAlergias(alergiasResueltas);
      conocidos.alergias = true;
    }

    if (cli?.Estilo_deseado && (!conservarExistentes || !estiloDeseado)) {
      setEstiloDeseado(cli.Estilo_deseado);
    }
    if (cli?.Color_deseado && (!conservarExistentes || !colorDeseado)) {
      setColorDeseado(cli.Color_deseado);
    }
    if (
      cli?.Nivel_detalle_deseado &&
      (!conservarExistentes || !nivelDetalleDeseado)
    ) {
      setNivelDetalleDeseado(cli.Nivel_detalle_deseado);
    }

    setCamposConocidosRecurrente(conocidos);
    setEditarDatosConocidos(false);
  };

  const handleBuscarCorreoPortada = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensajeDespedida(null);
    setErrorPortadaRecurrente(null);
    setFalloPermisoPortada(false);
    setAvisoDatosRecurrente(null);
    setCargandoPortadaRecurrente(true);
    try {
      const res = await verificarCorreoRegistradoPublico(correoPortada);
      setCorreoPortada(res.correoNormalizado);
      if (res.existe) {
        setCedulaValidacion('');
        setTelefonoValidacion('');
        setResumenRecurrente(null);
        setPasoPortadaRecurrente('validar');
      } else {
        limpiarDescubrimiento();
        setCamposConocidosRecurrente({});
        setEditarDatosConocidos(false);
        setBorradorRetomado(false);
        setCorreo(res.correoNormalizado);
        setPiezasCita([crearPiezaDraftVacia()]);
        setPasoCita(1);
        setModo('cita');
      }
    } catch (err) {
      setErrorPortadaRecurrente(
        err instanceof Error
          ? err.message
          : 'No pudimos verificar tu correo. Intenta de nuevo.',
      );
    } finally {
      setCargandoPortadaRecurrente(false);
    }
  };

  const handleValidarIdentidadPortada = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorPortadaRecurrente(null);
    setFalloPermisoPortada(false);
    setAvisoDatosRecurrente(null);
    setCargandoPortadaRecurrente(true);
    try {
      const res = await verificarIdentidadClienteRecurrentePublico({
        correo: correoPortada,
        cedula: cedulaValidacion,
        telefono: telefonoValidacion,
      });
      if (res.estado === 'verificado') {
        setResumenRecurrente(res.resumen);
        setNombreEditRecurrente(res.resumen.nombre || '');
        setTelefonoEditRecurrente(
          telefonoValidacion.trim() || res.resumen.clienteCompleto?.Teléfono || '',
        );
        setAlergiasEditRecurrente(res.resumen.clienteCompleto?.Alergias || '');
        setEditandoDatosRecurrente(false);
        setPasoPortadaRecurrente('resumen');
      } else {
        setFalloPermisoPortada(Boolean(res.motivoPermisoReglas));
        setErrorPortadaRecurrente(res.mensaje);
      }
    } catch (err) {
      setErrorPortadaRecurrente(
        err instanceof Error
          ? err.message
          : 'No pudimos verificar tu identidad. Si crees que es un error, contacta al estudio.',
      );
    } finally {
      setCargandoPortadaRecurrente(false);
    }
  };

  const handleGuardarDatosRecurrente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumenRecurrente) return;
    setErrorPortadaRecurrente(null);
    setAvisoDatosRecurrente(null);
    setGuardandoDatosRecurrente(true);
    try {
      const res = await actualizarDatosClienteRecurrentePublico({
        clienteId: resumenRecurrente.clienteId,
        nombre: normalizarNombreCompleto(nombreEditRecurrente),
        telefono: telefonoEditRecurrente.trim(),
        alergias: alergiasEditRecurrente.trim(),
      });
      const nombreActualizado = normalizarNombreCompleto(
        res.nombre || nombreEditRecurrente,
      );
      setResumenRecurrente({
        ...resumenRecurrente,
        nombre: nombreActualizado || resumenRecurrente.nombre,
      });
      setNombreEditRecurrente(nombreActualizado);
      if (nombreActualizado) {
        const partes = separarNombreCompleto(nombreActualizado);
        setNombre(nombreActualizado);
        setNombrePilaRitual(partes.nombre);
        setApellidoRitual(partes.apellido);
      }
      setTelefonoEditRecurrente(res.telefono);
      setAlergiasEditRecurrente(res.alergias);
      setEditandoDatosRecurrente(false);
      setAvisoDatosRecurrente(
        res.actualizadoEnBase
          ? 'Tus datos fueron actualizados correctamente.'
          : 'Datos preparados para tu próxima solicitud de cita (se registrarán al enviarla).',
      );
    } catch (err) {
      setErrorPortadaRecurrente(
        err instanceof Error
          ? err.message
          : 'No se pudieron actualizar tus datos.',
      );
    } finally {
      setGuardandoDatosRecurrente(false);
    }
  };

  const confirmarSalirRitual = () => {
    limpiarParametrosUrl();
    setNombre('');
    setTelefono('');
    limpiarDescubrimiento();
    setError(null);
    setModo('portada');
  };

  const reiniciar = () => {
    setNombre('');
    setCorreo('');
    setMayorDeEdad('');
    setTutorConsentimiento(null);
    setModalTutorAbierto(false);
    setTelefono('');
    setCedula('');
    setEdad('');
    setGenero('');
    setCanalCaptacion('');
    setCanalCaptacionOtro('');
    setAlergias('');
    setAnticoagulantes('');
    setCondicionPiel('');
    setEnfermedadSanguinea('');
    setMedicamentos('');
    setMedicamentosDetalle('');
    setEmbarazoLactancia('');
    setDiabetes('');
    setEpilepsia('');
    setConsentimiento(false);
    setFechaTentativa('');
    setZonaCuerpo('');
    setPiezasCita([crearPiezaDraftVacia()]);
    setPasoCita(1);
    setIdeaFrase('');
    setEstiloDeseado('');
    setColorDeseado('');
    setNivelDetalleDeseado('');
    setImagenReferenciaUrl('');
    setObservacionesCliente('');
    limpiarDescubrimiento();
    setCorreoPortada('');
    reiniciarFlujoRecurrentePortada();
    setCorreoArquetipoInput('');
    setNombreArquetipoInput('');
    setConsentimientoArquetipo(true);
    setMensajeDespedida(null);
    setError(null);
    limpiarBorradorCitaLocal();
    setBorradorDisponible(null);
    setBorradorRetomado(false);
    setConfirmacion(null);
    setCodigoCopiado(false);
    setSesionIdCopiado(false);
    limpiarParametrosUrl();
    setMiCitaPrefill({ sesionId: '', codigo: '' });
    setModo('portada');
  };

  const aplicarBorradorCita = (borrador: BorradorCitaLocal) => {
    setNombre(borrador.nombre);
    setCorreo(borrador.correo);
    setMayorDeEdad(borrador.mayorDeEdad);
    setTutorConsentimiento(null);
    setTelefono(borrador.telefono);
    setCedula(borrador.cedula);
    setEdad(borrador.edad);
    setGenero(borrador.genero);
    setCanalCaptacion(borrador.canalCaptacion);
    setCanalCaptacionOtro(borrador.canalCaptacionOtro);
    setAlergias(borrador.alergias);
    setAnticoagulantes(borrador.anticoagulantes);
    setCondicionPiel(borrador.condicionPiel);
    setEnfermedadSanguinea(borrador.enfermedadSanguinea);
    setMedicamentos(borrador.medicamentos);
    setMedicamentosDetalle(borrador.medicamentosDetalle);
    setEmbarazoLactancia(borrador.embarazoLactancia);
    setDiabetes(borrador.diabetes);
    setEpilepsia(borrador.epilepsia);
    setConsentimiento(false);
    setFechaTentativa(borrador.fechaTentativa);
    setZonaCuerpo(borrador.zonaCuerpo);
    setPiezasCita(
      borrador.piezasCita.length > 0
        ? borrador.piezasCita
        : [crearPiezaDraftVacia()],
    );
    setIdeaFrase(borrador.ideaFrase);
    setEstiloDeseado(borrador.estiloDeseado);
    setColorDeseado(borrador.colorDeseado);
    setNivelDetalleDeseado(borrador.nivelDetalleDeseado);
    setImagenReferenciaUrl(borrador.imagenReferenciaUrl);
    setRangoPresupuesto(borrador.rangoPresupuesto);
    setObservacionesCliente(borrador.observacionesCliente);
    setPasoCita(borrador.pasoCita);
    setCamposConocidosRecurrente({});
    setEditarDatosConocidos(false);
    setError(null);
    setMensajeDespedida(null);
    setBorradorRetomado(true);
    setModo('cita');
  };

  const descartarBorradorCita = (reiniciarCampos = false) => {
    limpiarBorradorCitaLocal();
    setBorradorDisponible(null);
    setBorradorRetomado(false);
    if (reiniciarCampos) {
      setNombre('');
      setCorreo('');
      setMayorDeEdad('');
      setTutorConsentimiento(null);
      setTelefono('');
      setCedula('');
      setEdad('');
      setGenero('');
      setCanalCaptacion('');
      setCanalCaptacionOtro('');
      setAlergias('');
      setAnticoagulantes('');
      setCondicionPiel('');
      setEnfermedadSanguinea('');
      setMedicamentos('');
      setMedicamentosDetalle('');
      setEmbarazoLactancia('');
      setDiabetes('');
      setEpilepsia('');
      setConsentimiento(false);
      setFechaTentativa('');
      setZonaCuerpo('');
      setPiezasCita([crearPiezaDraftVacia()]);
      setIdeaFrase('');
      setEstiloDeseado('');
      setColorDeseado('');
      setNivelDetalleDeseado('');
      setImagenReferenciaUrl('');
      setRangoPresupuesto('');
      setObservacionesCliente('');
      setCamposConocidosRecurrente({});
      setEditarDatosConocidos(false);
      setPasoCita(1);
      setError(null);
    }
  };

  const finalizarSalidaSoloDescubrir = () => {
    setNombre('');
    setCorreo('');
    setTelefono('');
    limpiarDescubrimiento();
    setError(null);
    setMensajeDespedida(MENSAJE_DESPEDIDA_ARQUETIPO);
    setModo('portada');
  };

  const handleSoloQueriaDescubrir = async () => {
    if (ritualGuardado || correoArquetipoEnviado || !resultadoDescubrimiento) {
      finalizarSalidaSoloDescubrir();
      return;
    }

    const correoExistente =
      correo.trim().toLowerCase() ||
      (resumenRecurrente?.correo ?? '').trim().toLowerCase();
    const tieneCorreoValido = Boolean(
      correoExistente && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoExistente),
    );

    setErrorCorreoArquetipo(null);
    setEnviandoCorreoArquetipo(true);
    try {
      await guardarArquetipoPendienteSinCita({
        correo: tieneCorreoValido ? correoExistente : '',
        nombre: tieneCorreoValido
          ? nombre.trim() || resumenRecurrente?.nombre || ''
          : '',
        telefono: tieneCorreoValido ? telefono.trim() : '',
        bloqueI,
        bloqueII,
        bloqueIII,
        bloqueIV,
        rangoPresupuesto,
        diagnostico: resultadoDescubrimiento,
        intento1: intento1.trim(),
        intento2: intento2.trim(),
        categoriaVerbalizacion,
        sintesisFigura: calcularSintesisPublica({ intento1, intento2 }),
        origenesRitual: construirOrigenesRitualActual(),
        calidadResultado: calidadResultadoRitual || undefined,
        permitirSinContacto: !tieneCorreoValido,
        soloDescubrimiento: true,
      });
      finalizarSalidaSoloDescubrir();
    } catch (err) {
      const msg =
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'No pudimos guardar tu resultado. Intenta de nuevo.';
      setErrorCorreoArquetipo(msg);
    } finally {
      setEnviandoCorreoArquetipo(false);
    }
  };

  const abrirFormularioCitaConArquetipo = () => {
    setError(null);
    setErrorDescubrimiento(null);
    setMensajeDespedida(null);
    setBorradorRetomado(false);
    const tieneContactoCompleto = Boolean(
      nombre.trim() &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim().toLowerCase()) &&
        normalizarTelefono(telefono),
    );
    setPasoCita(tieneContactoCompleto ? 2 : 1);
    setPiezasCita((prev) => {
      if (prev.length === 0) {
        return [
          crearPiezaDraftVacia({
            Bloque_I: bloqueI,
            Bloque_II: bloqueII,
            Bloque_III: bloqueIII,
            Bloque_IV: bloqueIV,
          }),
        ];
      }
      const primera = prev[0];
      return [
        {
          ...primera,
          Bloque_I: primera.Bloque_I || bloqueI,
          Bloque_II: primera.Bloque_II || bloqueII,
          Bloque_III: primera.Bloque_III || bloqueIII,
          Bloque_IV: primera.Bloque_IV || bloqueIV,
        },
        ...prev.slice(1),
      ];
    });
    setModo('cita');
  };

  const handleAgendarConArquetipo = () => {
    setError(null);
    setErrorDescubrimiento(null);
    setMensajeDespedida(null);

    if (resumenRecurrente) {
      prellenarFormularioDesdeResumen(resumenRecurrente, true);
    }

    const nombreActual =
      nombre.trim() ||
      nombreEditRecurrente.trim() ||
      resumenRecurrente?.nombre ||
      resumenRecurrente?.clienteCompleto?.Nombre ||
      '';
    const telefonoActual =
      telefono.trim() ||
      telefonoEditRecurrente.trim() ||
      telefonoValidacion.trim() ||
      resumenRecurrente?.clienteCompleto?.Teléfono ||
      '';

    if (!nombreActual || !telefonoActual) {
      setModo('descubrimiento_datos');
      return;
    }

    abrirFormularioCitaConArquetipo();
  };

  const ejecutarEnvioCorreoArquetipo = async (
    correoObjetivo: string,
    nombreObjetivo?: string,
    salirDespues?: boolean,
  ) => {
    if (!resultadoDescubrimiento) return;
    const correoLimpio = correoObjetivo.trim().toLowerCase();
    if (!correoLimpio || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      setErrorCorreoArquetipo('Ingresa un correo electrónico válido.');
      return;
    }
    if (!consentimientoArquetipo) {
      setErrorCorreoArquetipo(
        'Autoriza el envío para poder guardar tu arquetipo y enviártelo.',
      );
      return;
    }

    setErrorCorreoArquetipo(null);
    setEnviandoCorreoArquetipo(true);
    try {
      const res = await guardarArquetipoPendienteSinCita({
        correo: correoLimpio,
        nombre: (nombreObjetivo ?? nombre).trim(),
        telefono: telefono.trim(),
        bloqueI,
        bloqueII,
        bloqueIII,
        bloqueIV,
        rangoPresupuesto,
        diagnostico: resultadoDescubrimiento,
        intento1: intento1.trim(),
        intento2: intento2.trim(),
        categoriaVerbalizacion,
        sintesisFigura: calcularSintesisPublica({ intento1, intento2 }),
        origenesRitual: construirOrigenesRitualActual(),
        calidadResultado: calidadResultadoRitual || undefined,
      });
      if (salirDespues) {
        finalizarSalidaSoloDescubrir();
        return;
      }
      setCorreo(res.correo);
      if (nombreObjetivo?.trim() && !nombre.trim()) {
        setNombre(nombreObjetivo.trim());
      }
      setCorreoArquetipoEnviado(res.correo);
      setMostrarFormCorreoArquetipo(false);
    } catch (err) {
      const msg =
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'No pudimos registrar tu solicitud. Intenta de nuevo.';
      setErrorCorreoArquetipo(msg);
    } finally {
      setEnviandoCorreoArquetipo(false);
    }
  };

  const handleClickEnviarArquetipoCorreo = () => {
    setErrorCorreoArquetipo(null);
    const correoExistente = correo.trim().toLowerCase();
    if (correoExistente && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoExistente)) {
      void ejecutarEnvioCorreoArquetipo(correoExistente, nombre);
      return;
    }
    setCorreoArquetipoInput(correoExistente);
    setNombreArquetipoInput(nombre);
    setMostrarFormCorreoArquetipo(true);
  };

  const handleContinuarDatosRitual = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorDescubrimiento(null);
    const nombrePilaLimpio = nombrePilaRitual.trim();
    const apellidoLimpio = apellidoRitual.trim();
    const telefonoLimpio = telefono.trim();
    const correoLimpio = correo.trim().toLowerCase();

    if (!nombrePilaLimpio || !apellidoLimpio || !telefonoLimpio) {
      setErrorDescubrimiento(
        'Completa tu nombre, apellido y teléfono para continuar.',
      );
      return;
    }
    if (!correoLimpio || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      setErrorDescubrimiento('Ingresa un correo electrónico válido.');
      return;
    }
    const telNorm = normalizarTelefono(telefonoLimpio);
    if (!telNorm) {
      setErrorDescubrimiento(MENSAJE_ERROR_TELEFONO);
      return;
    }
    const nombreCompleto = unirNombreCompleto(nombrePilaLimpio, apellidoLimpio);
    setNombre(nombreCompleto);
    setTelefono(telNorm);
    setCorreo(correoLimpio);

    if (resultadoDescubrimiento && ritualGuardado) {
      setModo('descubrimiento_revelacion');
      return;
    }
    void handleRevelarArquetipo({
      nombreCompleto,
      telefonoNorm: telNorm,
      correoLimpio,
    });
  };

  const handleRevelarArquetipo = async (contacto?: {
    nombreCompleto: string;
    telefonoNorm: string;
    correoLimpio: string;
  }) => {
    if (!bloqueIV) {
      setErrorDescubrimiento('Elige una opción del bloque 4.');
      return;
    }
    const esPrimeraVezEnPantalla = !yaReveloEnSesionRef.current;
    const esRepetido =
      yaReveloEnSesionRef.current || leerRitualCompletadoLocal();
    const pausaMs = esPrimeraVezEnPantalla ? 2500 : 1200;
    setEsPrimeraRevelacionActual(esPrimeraVezEnPantalla);
    setEsRitualRepetido(esRepetido);
    setErrorDescubrimiento(null);
    setCalculandoArquetipo(true);
    try {
      const [diag] = await Promise.all([
        calcularDiagnosticoPublico({
          Bloque_I: bloqueI,
          Bloque_II: bloqueII,
          Bloque_III: bloqueIII,
          Bloque_IV: bloqueIV,
          Matiz_III: matizIII,
        }),
        new Promise<void>((resolve) => {
          setTimeout(resolve, pausaMs);
        }),
      ]);
      const origenesFinales = construirOrigenesRitualActual();
      const calidadFinal = calcularCalidadResultadoRitual({
        origenes: origenesFinales,
        intento1,
        intento2,
        categoria: categoriaVerbalizacion,
      });

      const nombreGuardar = (contacto?.nombreCompleto ?? nombre).trim();
      const telGuardar = (contacto?.telefonoNorm ?? telefono).trim();
      const correoGuardar = (contacto?.correoLimpio ?? correo).trim().toLowerCase();

      if (correoGuardar && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoGuardar)) {
        const resGuardado = await guardarArquetipoPendienteSinCita({
          correo: correoGuardar,
          nombre: nombreGuardar,
          telefono: telGuardar,
          bloqueI,
          bloqueII,
          bloqueIII,
          bloqueIV,
          rangoPresupuesto,
          diagnostico: diag,
          intento1: intento1.trim(),
          intento2: intento2.trim(),
          categoriaVerbalizacion,
          sintesisFigura: calcularSintesisPublica({ intento1, intento2 }),
          origenesRitual: origenesFinales,
          calidadResultado: calidadFinal || undefined,
          soloDescubrimiento: true,
        });
        setRitualGuardado({
          clienteId: resGuardado.clienteId,
          sesionId: resGuardado.sesionId,
          codigoCita: resGuardado.codigoCita,
        });
        setCorreoArquetipoEnviado(resGuardado.correo);
      }

      yaReveloEnSesionRef.current = true;
      marcarRitualCompletadoLocal();
      setCalidadResultadoRitual(calidadFinal);
      setResultadoDescubrimiento(diag);
      setModo('descubrimiento_revelacion');
      reproducirEfecto('reveal');
    } catch (err) {
      setErrorDescubrimiento(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'No pudimos guardar tus datos y revelar tu arquetipo. Intenta de nuevo.',
      );
    } finally {
      setCalculandoArquetipo(false);
    }
  };

  const handleGuardarFiltroDemografico = async (saltar: boolean) => {
    setGuardandoFiltro(true);
    try {
      if (!saltar && ritualGuardado?.clienteId) {
        await guardarFiltroDemograficoCliente({
          clienteId: ritualGuardado.clienteId,
          yaTatuado,
          cantidadTatuajes: yaTatuado === 'Sí' ? cantidadTatuajes : '',
          modificaciones,
          estiloInteres,
        }).catch(() => {});
      }
      if (saltar) {
        setYaTatuado('');
        setCantidadTatuajes('');
        setModificaciones('');
        setEstiloInteres('');
      }
      setModo('descubrimiento_cedula');
    } finally {
      setGuardandoFiltro(false);
    }
  };

  const bloqueActualValor =
    pasoBloque === 1
      ? bloqueI
      : pasoBloque === 2
        ? bloqueII
        : pasoBloque === 3
          ? bloqueIII
          : bloqueIV;

  const entrarABloqueRitual = (
    paso: number,
    activarModo = false,
    opts?: { silenciarWhoosh?: boolean },
  ) => {
    const bloque = normalizarNumeroBloque(paso);
    setOrdenCartasBloques((prev) => ({
      ...prev,
      [bloque]: barajarOpcionesBloque(obtenerOpcionesBaseBloque(bloque)),
    }));
    setPasoBloque(bloque);
    if (activarModo) {
      setModo('descubrimiento_bloques');
    }
    if (!opts?.silenciarWhoosh) {
      reproducirEfecto('whoosh');
    }
  };

  const obtenerOpcionesVisiblesBloque = (paso: number): readonly string[] => {
    const bloque = normalizarNumeroBloque(paso);
    return ordenCartasBloques[bloque] ?? obtenerOpcionesBaseBloque(bloque);
  };

  const bloqueActualOpciones = obtenerOpcionesVisiblesBloque(pasoBloque);

  const construirOrigenesRitualActual = (): OrigenesRitual => {
    const i1Norm = intento1.trim();
    const i2Norm = intento2.trim();
    const origenI1: OrigenRespuestaRitual | '' = esRespuestaIndefinida(i1Norm)
      ? 'Azar'
      : origenIntento1 || (i1Norm ? 'Original' : 'Azar');
    const origenI2: OrigenRespuestaRitual | '' = i2Norm
      ? esRespuestaIndefinida(i2Norm)
        ? 'Azar'
        : origenIntento2 || 'Original'
      : esRespuestaIndefinida(i1Norm)
        ? 'Azar'
        : '';

    return {
      Bloque_I: origenesBloques.I || (bloqueI ? 'Original' : ''),
      Bloque_II: origenesBloques.II || (bloqueII ? 'Original' : ''),
      Bloque_III: origenesBloques.III || (bloqueIII ? 'Original' : ''),
      Bloque_IV: origenesBloques.IV || (bloqueIV ? 'Original' : ''),
      Intento_1: origenI1,
      Intento_2: origenI2,
      Categoria: categoriaVerbalizacion ? origenCategoria || 'Categoría' : '',
    };
  };

  useEffect(() => {
    if (modo === 'descubrimiento_bloques') {
      inicioPasoBloqueRef.current = Date.now();
      exploroBloqueRef.current[pasoBloque] = false;
      if (reducedMotion) {
        setBloqueRevelado(true);
        return;
      }
      setBloqueRevelado(false);
      const timer = window.setTimeout(() => {
        setBloqueRevelado(true);
      }, 480);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [modo, pasoBloque, reducedMotion]);

  const setBloqueActualValor = (valor: string) => {
    setBloqueRevelado(true);
    const esPrimeraOpcion = valor === bloqueActualOpciones[0];
    if (!esPrimeraOpcion) {
      exploroBloqueRef.current[pasoBloque] = true;
    }
    const elapsedMs = Date.now() - inicioPasoBloqueRef.current;
    const origenDetectado: OrigenRespuestaRitual =
      esPrimeraOpcion && !exploroBloqueRef.current[pasoBloque] && elapsedMs < 2000
        ? 'Azar'
        : 'Original';

    if (pasoBloque === 1) {
      setBloqueI(valor);
      setOrigenesBloques((prev) => ({ ...prev, I: origenDetectado }));
    } else if (pasoBloque === 2) {
      setBloqueII(valor);
      setOrigenesBloques((prev) => ({ ...prev, II: origenDetectado }));
    } else if (pasoBloque === 3) {
      setBloqueIII(valor);
      setMatizIII('');
      setOrigenesBloques((prev) => ({ ...prev, III: origenDetectado }));
    } else {
      setBloqueIV(valor);
      setOrigenesBloques((prev) => ({ ...prev, IV: origenDetectado }));
    }
    setErrorDescubrimiento(null);
    reproducirEfecto('select');
  };

  const confirmarOrigenBloqueAlAvanzar = (paso: number) => {
    const valor =
      paso === 1
        ? bloqueI
        : paso === 2
          ? bloqueII
          : paso === 3
            ? bloqueIII
            : bloqueIV;
    const opciones = obtenerOpcionesVisiblesBloque(paso);
    const esPrimera = valor === opciones[0];
    const totalMs = Date.now() - inicioPasoBloqueRef.current;
    const clave =
      paso === 1 ? 'I' : paso === 2 ? 'II' : paso === 3 ? 'III' : 'IV';

    if (esPrimera && !exploroBloqueRef.current[paso] && totalMs < 2400) {
      setOrigenesBloques((prev) => ({ ...prev, [clave]: 'Azar' }));
    } else if (!esPrimera || totalMs >= 2400 || exploroBloqueRef.current[paso]) {
      setOrigenesBloques((prev) => ({ ...prev, [clave]: 'Original' }));
    }
  };

  const escenaActiva: EscenaRitualId = confirmacion
    ? 'cita'
    : modo === 'mi_cita'
      ? 'mi_cita'
      : modo === 'consulta_servicios'
        ? 'consulta_servicios'
        : modo === 'descubrimiento_carta0'
          ? 'carta0'
          : modo === 'descubrimiento_bloques'
            ? 'bloques'
            : modo === 'descubrimiento_verbalizacion'
              ? 'verbalizacion'
              : modo === 'descubrimiento_datos'
                ? 'datos'
                : modo === 'descubrimiento_revelacion' ||
                    modo === 'descubrimiento_filtro' ||
                    modo === 'descubrimiento_cedula'
                  ? 'revelacion'
                  : modo === 'cita'
                    ? 'cita'
                    : 'portada';

  const pasoKey = `${confirmacion ? 'confirmacion' : modo}-${pasoBloque}-${pasoVerbalizacion}-${pasoCita}`;

  const screenMotionProps = {
    initial: reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 },
    animate: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reducedMotion ? 0.25 : 0.85,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    },
    exit: reducedMotion
      ? { opacity: 0, transition: { duration: 0.25 } }
      : {
          opacity: 0,
          y: -16,
          transition: {
            duration: 0.45,
            ease: [0.22, 1, 0.36, 1] as const,
          },
        },
  };

  const renderPausaRevelacion = (textoPrincipal: string) => {
    const duracionLuz = esPrimeraRevelacionActual ? 2.0 : 1.0;
    return (
      <div
        role="status"
        aria-live="polite"
        className="relative overflow-hidden rounded-[4px] bg-[#141517] border border-[#6E7378]/60 text-[#F5F5F3] py-16 px-6 text-center flex flex-col items-center justify-center min-h-[280px]"
      >
        {!reducedMotion && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute w-56 h-56 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(244,241,234,0.78) 0%, rgba(212,163,115,0.44) 38%, rgba(158,42,43,0.18) 66%, rgba(20,21,23,0) 78%)',
            }}
            initial={{ scale: 0.1, opacity: 0.2 }}
            animate={{ scale: 2.4, opacity: [0.2, 1, 0.8] }}
            transition={{ duration: duracionLuz, ease: [0.16, 1, 0.3, 1] }}
          />
        )}

        <div className="relative z-10 mb-5" style={{ perspective: '900px' }}>
          <motion.div
            aria-hidden="true"
            className="w-16 h-24 rounded-[4px] border border-[#D4A373]/70 bg-gradient-to-b from-[#232629] to-[#141517] shadow-[0_12px_24px_rgba(0,0,0,0.65)] flex items-center justify-center"
            initial={reducedMotion ? { opacity: 0 } : { rotateY: 0, opacity: 0.85 }}
            animate={
              reducedMotion
                ? { opacity: 1 }
                : { rotateY: 180, opacity: 1 }
            }
            transition={{
              duration: reducedMotion ? 0.2 : duracionLuz,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            <svg viewBox="0 0 40 56" className="w-8 h-11" fill="none">
              <rect
                x="4"
                y="4"
                width="32"
                height="48"
                rx="2"
                stroke="#D4A373"
                strokeWidth="1.2"
                strokeOpacity="0.65"
              />
              <path
                d="M20 14L27 28L20 42L13 28L20 14Z"
                stroke="#F5F5F3"
                strokeWidth="1.2"
                strokeOpacity="0.85"
              />
              <circle cx="20" cy="28" r="2.2" fill="#D4A373" />
            </svg>
          </motion.div>
        </div>

        <p className="relative z-10 font-display text-2xl font-bold uppercase tracking-wider text-[#F5F5F3]">
          {textoPrincipal}
        </p>
        <p className="relative z-10 text-xs text-[#B8BCC2] mt-2">
          Un instante antes de revelar tu arquetipo.
        </p>
      </div>
    );
  };

  return (
    <div className="relative min-h-screen dinky-bg-slate text-[#F5F5F3] flex flex-col">
      <RitualEscenaLayer escena={escenaActiva} pasoKey={pasoKey} />

      <div className="relative z-20">
        <ClientTopBar
          variant="dark"
          onIrInicio={solicitarVolverInicioRitual}
          onIrAAccesoTatuador={onIrAAccesoTatuador}
        />
      </div>

      <main className="relative z-10 flex-1 px-4 sm:px-6 py-8 sm:py-10 max-w-3xl w-full mx-auto">
        <AnimatePresence mode="wait">
          {confirmacion ? (
            <motion.section
              key="confirmacion"
              {...screenMotionProps}
              className="dinky-paper-sheet p-8 sm:p-10 text-center space-y-5"
            >
              <BinderClip align="right" />
              <CheckCircle2
                className="w-10 h-10 text-[#9E2A2B] mx-auto"
                aria-hidden="true"
              />
              <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-[#181818] leading-snug">
                {confirmacion.clienteExistente
                  ? 'Ya tienes una cita registrada con este correo. Hemos creado una nueva sesión pendiente para ti.'
                  : `Gracias, ${confirmacion.nombre}. Hemos recibido tu solicitud. Nos pondremos en contacto contigo pronto.`}
              </h1>
              <div className="max-w-md mx-auto p-5 dinky-paper-inset space-y-4">
                <p className="text-sm font-semibold text-[#181818] leading-relaxed">
                  Tu código de cita es{' '}
                  <span className="font-mono text-[#9E2A2B] tracking-wider">
                    {confirmacion.codigoCita}
                  </span>
                  . Guárdalo para consultar o reagendar.
                </p>

                <div className="space-y-2.5 pt-2 border-t border-[#181818]/15">
                  <div className="flex items-center justify-between gap-2 bg-[#F4F1EA] border border-[#181818]/15 rounded-[4px] px-3.5 py-2.5">
                    <div className="text-left">
                      <div className="text-[11px] text-[#55534D]">
                        Código de cita
                      </div>
                      <div className="font-mono text-base font-bold tracking-wider text-[#181818] tabular-nums">
                        {confirmacion.codigoCita}
                      </div>
                    </div>
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        void navigator.clipboard
                          ?.writeText(confirmacion.codigoCita)
                          .then(() => {
                            setCodigoCopiado(true);
                          })
                          .catch(() => {});
                      }}
                      className="px-2.5 py-1.5 border border-[#181818]/20 bg-white hover:bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                    >
                      {codigoCopiado ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          Copiar código
                        </>
                      )}
                    </DinkyMotionButton>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-[#F4F1EA] border border-[#181818]/15 rounded-[4px] px-3.5 py-2.5">
                    <div className="text-left">
                      <div className="text-[11px] text-[#55534D]">
                        ID de la sesión
                      </div>
                      <div className="font-mono text-base font-bold tracking-wider text-[#181818] tabular-nums">
                        {confirmacion.sesionId}
                      </div>
                    </div>
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        void navigator.clipboard
                          ?.writeText(confirmacion.sesionId)
                          .then(() => {
                            setSesionIdCopiado(true);
                          })
                          .catch(() => {});
                      }}
                      className="px-2.5 py-1.5 border border-[#181818]/20 bg-white hover:bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                    >
                      {sesionIdCopiado ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          Copiar ID
                        </>
                      )}
                    </DinkyMotionButton>
                  </div>
                </div>

                <CitaQrCard
                  sesionId={confirmacion.sesionId}
                  codigoCita={confirmacion.codigoCita}
                />

                <p className="text-xs text-[#55534D] leading-relaxed">
                  Necesitarás tanto tu <strong className="text-[#181818]">ID de la sesión</strong> como tu <strong className="text-[#181818]">código de cita</strong> para consultar o reagendar en <strong className="text-[#181818]">Mi cita</strong>.
                </p>
              </div>

              <div className="max-w-lg mx-auto p-5 dinky-paper-inset text-left space-y-2.5">
                <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#181818]">
                  Condiciones de abono
                </h2>
                <p className="text-xs sm:text-sm text-[#181818] leading-relaxed whitespace-pre-line">
                  {CONDICIONES_ABONO_TEXTO}
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <DinkyMotionButton
                  type="button"
                  onClick={() => {
                    const sesionGuardada = confirmacion.sesionId;
                    const codigoGuardado = confirmacion.codigoCita;
                    setConfirmacion(null);
                    setMiCitaPrefill({
                      sesionId: sesionGuardada,
                      codigo: codigoGuardado,
                    });
                    setModo('mi_cita');
                  }}
                  className="px-5 py-2.5 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <CalendarSearch className="w-4 h-4" aria-hidden="true" />
                  Ver en Mi cita
                </DinkyMotionButton>
                <DinkyMotionButton
                  type="button"
                  onClick={reiniciar}
                  className="px-5 py-2.5 border border-[#181818]/25 text-sm font-medium text-[#181818] rounded-[4px] hover:bg-[#F4F1EA] transition-colors whitespace-nowrap"
                >
                  Volver al inicio
                </DinkyMotionButton>
              </div>
            </motion.section>
          ) : modo === 'mi_cita' ? (
            <motion.div key="mi_cita" {...screenMotionProps}>
              <MiCitaView
                sesionIdInicial={miCitaPrefill.sesionId}
                codigoInicial={miCitaPrefill.codigo}
              />
            </motion.div>
          ) : modo === 'consulta_servicios' ? (
            <motion.div key="consulta_servicios" {...screenMotionProps}>
              <ConsultaServiciosView />
            </motion.div>
          ) : modo === 'portada' ? (
            <motion.section
              key="portada"
              {...screenMotionProps}
              className="space-y-6"
            >
              {mensajeDespedida && (
                <div
                  role="status"
                  className="dinky-paper-sheet p-5 flex items-start justify-between gap-4"
                >
                  <p className="text-sm text-[#181818] leading-relaxed">
                    {mensajeDespedida}
                  </p>
                  <button
                    type="button"
                    onClick={() => setMensajeDespedida(null)}
                    className="text-xs font-medium text-[#55534D] hover:text-[#181818] whitespace-nowrap shrink-0"
                  >
                    Cerrar
                  </button>
                </div>
              )}

              {borradorDisponible && (
                <div
                  role="status"
                  className="dinky-paper-sheet p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-l-4 border-l-[#9E2A2B]"
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#181818]">
                      Tienes una solicitud en curso. ¿Quieres retomarla?
                    </p>
                    <p className="text-xs text-[#55534D]">
                      Guardada en la Sección {borradorDisponible.pasoCita} de 3 en este navegador.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => descartarBorradorCita(false)}
                      className="px-3.5 py-2 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#55534D] hover:text-[#181818] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                    >
                      Descartar
                    </button>
                    <DinkyMotionButton
                      type="button"
                      onClick={() => aplicarBorradorCita(borradorDisponible)}
                      className="px-4 py-2 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      Retomar
                    </DinkyMotionButton>
                  </div>
                </div>
              )}

              <div className="dinky-paper-sheet overflow-hidden p-6 sm:p-10 space-y-6">
                <BinderClip align="right" />

                <div className="overflow-hidden rounded-[6px] border border-[#8C6D46]/40 shadow-[0_12px_28px_rgba(24,24,24,0.18)]">
                  <img
                    src={dinkyMesaInicio}
                    alt="Mazo de cartas DINKY sobre mesa de madera junto a bocetos de tatuaje de distintos estilos"
                    referrerPolicy="no-referrer"
                    className="w-full aspect-[16/9] object-cover block"
                  />
                </div>

                <div className="space-y-3">
                  <div className="font-script text-2xl sm:text-3xl text-[#9E2A2B] leading-none">
                    Tatuajes de Autor
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-wide text-[#181818] leading-tight">
                    {PORTADA_NARRATIVA.titulo}
                  </h1>
                  <p className="text-sm sm:text-base text-[#55534D] leading-relaxed max-w-xl">
                    {PORTADA_NARRATIVA.subtitulo}
                  </p>
                </div>

                <div className="pt-2 space-y-4">
                  <div className="space-y-2">
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        setMensajeDespedida(null);
                        setErrorDescubrimiento(null);
                        setModo('descubrimiento_carta0');
                      }}
                      className="w-full py-5 px-6 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] rounded-[4px] shadow-[0_8px_18px_rgba(158,42,43,0.32)] transition-colors flex items-center justify-between gap-4 text-left"
                    >
                      <div className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wider">
                        {PORTADA_NARRATIVA.boton}
                      </div>
                      <ArrowRight className="w-6 h-6 shrink-0" aria-hidden="true" />
                    </DinkyMotionButton>
                    <p className="text-xs sm:text-sm text-[#55534D]">
                      {PORTADA_NARRATIVA.bajoBoton}
                    </p>
                  </div>

                  <div className="pt-4 flex flex-col gap-4 border-t border-[#181818]/15">
                    <div className="p-4 sm:p-5 dinky-paper-inset rounded-[4px] space-y-3">
                      <div className="space-y-1">
                        <div className="font-heading text-xs uppercase tracking-wider font-semibold text-[#181818]">
                          Agendar con tu correo
                        </div>
                        <p className="text-xs text-[#55534D]">
                          {PORTADA_NARRATIVA.enlaceSecundario} Si ya viniste antes, validamos tu identidad antes de mostrar tu historial.
                        </p>
                      </div>

                      {pasoPortadaRecurrente === 'correo' && (
                        <form
                          onSubmit={handleBuscarCorreoPortada}
                          className="flex flex-col sm:flex-row gap-2.5"
                        >
                          <label htmlFor="portada-correo-input" className="sr-only">
                            Correo electrónico
                          </label>
                          <input
                            id="portada-correo-input"
                            type="email"
                            required
                            value={correoPortada}
                            onChange={(e) => {
                              setCorreoPortada(e.target.value);
                              setErrorPortadaRecurrente(null);
                            }}
                            placeholder="Ingresa tu correo electrónico"
                            className="dinky-input-paper flex-1 px-3.5 py-2.5 text-sm"
                          />
                          <DinkyMotionButton
                            type="submit"
                            disabled={cargandoPortadaRecurrente}
                            className="px-4 py-2.5 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs sm:text-sm font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-60"
                          >
                            <Calendar className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                            {cargandoPortadaRecurrente
                              ? 'Verificando...'
                              : 'Continuar'}
                          </DinkyMotionButton>
                        </form>
                      )}

                      {pasoPortadaRecurrente === 'validar' && (
                        <form
                          onSubmit={handleValidarIdentidadPortada}
                          className="space-y-3"
                        >
                          <div
                            role="status"
                            className="p-3 bg-[#FFFBEB] border border-[#D97706] rounded-[4px] text-xs sm:text-sm font-medium text-[#92400E]"
                          >
                            Ya tenemos tu correo registrado. Para ver tu resumen, ingresa tu cédula y tu teléfono.
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label
                                htmlFor="portada-validacion-cedula"
                                className="block text-xs font-medium text-[#181818] mb-1"
                              >
                                Número de cédula *
                              </label>
                              <input
                                id="portada-validacion-cedula"
                                type="text"
                                required
                                value={cedulaValidacion}
                                onChange={(e) =>
                                  setCedulaValidacion(e.target.value)
                                }
                                placeholder="Tu cédula registrada"
                                className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="portada-validacion-telefono"
                                className="block text-xs font-medium text-[#181818] mb-1"
                              >
                                Teléfono / WhatsApp *
                              </label>
                              <input
                                id="portada-validacion-telefono"
                                type="text"
                                required
                                value={telefonoValidacion}
                                onChange={(e) =>
                                  setTelefonoValidacion(e.target.value)
                                }
                                placeholder="Tu teléfono registrado"
                                className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                              />
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={reiniciarFlujoRecurrentePortada}
                              className="text-xs font-medium text-[#55534D] hover:text-[#181818] underline underline-offset-4"
                            >
                              Usar otro correo
                            </button>
                            <DinkyMotionButton
                              type="submit"
                              disabled={cargandoPortadaRecurrente}
                              className="px-4 py-2 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors disabled:opacity-60 whitespace-nowrap"
                            >
                              {cargandoPortadaRecurrente
                                ? 'Validando...'
                                : 'Ver mi resumen'}
                            </DinkyMotionButton>
                          </div>
                        </form>
                      )}

                      {pasoPortadaRecurrente === 'resumen' && resumenRecurrente && (
                        <div className="space-y-4">
                          <div className="border-b border-[#181818]/15 pb-2.5 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="text-[11px] font-heading uppercase tracking-wider text-[#55534D]">
                                Identidad verificada
                              </div>
                              <div className="text-base font-bold text-[#181818]">
                                {resumenRecurrente.nombre}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={reiniciarFlujoRecurrentePortada}
                              className="text-xs text-[#55534D] hover:text-[#181818] underline underline-offset-4"
                            >
                              Cerrar resumen
                            </button>
                          </div>

                          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                              <dt className="text-[#55534D]">
                                Arquetipo de la última sesión
                              </dt>
                              <dd className="font-semibold text-[#9E2A2B] mt-0.5">
                                {resumenRecurrente.ultimoArquetipo}
                                {resumenRecurrente.fechaUltimaSesion
                                  ? ` · ${resumenRecurrente.fechaUltimaSesion}`
                                  : ''}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[#55534D]">
                                Correo registrado
                              </dt>
                              <dd className="font-medium text-[#181818] mt-0.5 break-all">
                                {resumenRecurrente.correo}
                              </dd>
                            </div>
                          </dl>

                          <div className="space-y-1.5">
                            <div className="text-xs font-medium text-[#55534D]">
                              Citas pendientes ({resumenRecurrente.citasPendientes.length})
                            </div>
                            {resumenRecurrente.citasPendientes.length === 0 ? (
                              <p className="text-xs text-[#55534D]">
                                No tienes citas pendientes por ahora.
                              </p>
                            ) : (
                              <ul className="space-y-1.5">
                                {resumenRecurrente.citasPendientes.map((c) => (
                                  <li
                                    key={c.ID_sesion}
                                    className="px-3 py-2 bg-[#F4F1EA] border border-[#181818]/15 rounded-[4px] text-xs flex flex-wrap items-center justify-between gap-2"
                                  >
                                    <span className="font-mono text-[#181818]">
                                      {c.Fecha_sesión || 'Por definir'} · {c.Zona}
                                    </span>
                                    <span className="font-semibold text-[#9E2A2B]">
                                      {c.Estado}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          {avisoDatosRecurrente && (
                            <div
                              role="status"
                              className="p-2.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-[4px] text-xs text-[#166534]"
                            >
                              {avisoDatosRecurrente}
                            </div>
                          )}

                          {editandoDatosRecurrente ? (
                            <form
                              onSubmit={handleGuardarDatosRecurrente}
                              className="p-3.5 bg-[#F4F1EA] border border-[#181818]/20 rounded-[4px] space-y-3"
                            >
                              <div className="text-xs font-semibold text-[#181818]">
                                Actualizar mis datos
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <div>
                                  <label className="block text-[11px] text-[#55534D] mb-1">
                                    Nombre completo
                                  </label>
                                  <input
                                    type="text"
                                    required
                                    value={nombreEditRecurrente}
                                    onChange={(e) =>
                                      setNombreEditRecurrente(e.target.value)
                                    }
                                    className="dinky-input-paper w-full px-2.5 py-1.5 text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#55534D] mb-1">
                                    Teléfono / WhatsApp
                                  </label>
                                  <input
                                    type="text"
                                    required
                                    value={telefonoEditRecurrente}
                                    onChange={(e) =>
                                      setTelefonoEditRecurrente(e.target.value)
                                    }
                                    className="dinky-input-paper w-full px-2.5 py-1.5 text-xs font-mono"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#55534D] mb-1">
                                    Alergias
                                  </label>
                                  <input
                                    type="text"
                                    value={alergiasEditRecurrente}
                                    onChange={(e) =>
                                      setAlergiasEditRecurrente(e.target.value)
                                    }
                                    placeholder="Ninguna"
                                    className="dinky-input-paper w-full px-2.5 py-1.5 text-xs"
                                  />
                                </div>
                              </div>
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditandoDatosRecurrente(false)
                                  }
                                  className="px-3 py-1.5 text-xs text-[#55534D] hover:text-[#181818]"
                                >
                                  Cancelar
                                </button>
                                <DinkyMotionButton
                                  type="submit"
                                  disabled={guardandoDatosRecurrente}
                                  className="px-3.5 py-1.5 bg-[#181818] text-[#F5F5F3] text-xs font-semibold rounded-[4px] disabled:opacity-60"
                                >
                                  {guardandoDatosRecurrente
                                    ? 'Guardando...'
                                    : 'Guardar datos'}
                                </DinkyMotionButton>
                              </div>
                            </form>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2.5 pt-1">
                              <DinkyMotionButton
                                type="button"
                                onClick={() => {
                                  limpiarDescubrimiento();
                                  prellenarFormularioDesdeResumen(
                                    resumenRecurrente,
                                  );
                                  setBorradorRetomado(false);
                                  setPiezasCita([crearPiezaDraftVacia()]);
                                  const cliR = resumenRecurrente.clienteCompleto;
                                  const tieneContactoMinimo = Boolean(
                                    (nombreEditRecurrente.trim() || resumenRecurrente.nombre || cliR?.Nombre) &&
                                    (resumenRecurrente.correo || cliR?.Correo) &&
                                    (telefonoEditRecurrente.trim() || telefonoValidacion.trim() || cliR?.Teléfono) &&
                                    cliR?.Edad !== null &&
                                    cliR?.Edad !== undefined,
                                  );
                                  setPasoCita(tieneContactoMinimo ? 2 : 1);
                                  setModo('cita');
                                }}
                                className="px-4 py-2 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5"
                              >
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                Confirmar que mis datos son correctos
                              </DinkyMotionButton>
                              <DinkyMotionButton
                                type="button"
                                onClick={() => {
                                  setAvisoDatosRecurrente(null);
                                  setEditandoDatosRecurrente(true);
                                }}
                                className="px-4 py-2 border border-[#181818]/30 bg-[#F4F1EA] hover:bg-white text-[#181818] text-xs font-semibold rounded-[4px] transition-colors"
                              >
                                Actualizar mis datos
                              </DinkyMotionButton>
                            </div>
                          )}
                        </div>
                      )}

                      {errorPortadaRecurrente && (
                        <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B] space-y-2">
                          <p>{errorPortadaRecurrente}</p>
                          {falloPermisoPortada && (
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#FECACA]">
                              <span className="text-[11px] text-[#7F1D1D]">
                                Por privacidad, el historial completo solo se consulta en sesión del estudio.
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  limpiarDescubrimiento();
                                  setCorreo(correoPortada.trim().toLowerCase());
                                  setPiezasCita([crearPiezaDraftVacia()]);
                                  setPasoCita(1);
                                  setModo('cita');
                                }}
                                className="px-3 py-1.5 bg-[#181818] text-[#F5F5F3] text-[11px] font-semibold rounded-[4px] whitespace-nowrap"
                              >
                                Continuar a agendar con este correo
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <DinkyMotionButton
                        type="button"
                        onClick={() => {
                          setMensajeDespedida(null);
                          limpiarDescubrimiento();
                          setPiezasCita([crearPiezaDraftVacia()]);
                          setPasoCita(1);
                          setModo('cita');
                        }}
                        className="px-4 py-2 border border-[#181818]/30 bg-[#F4F1EA] text-xs font-semibold text-[#181818] hover:bg-white rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Calendar className="w-3.5 h-3.5 text-[#9E2A2B]" aria-hidden="true" />
                        Agendar directamente
                      </DinkyMotionButton>
                      <DinkyMotionButton
                        type="button"
                        onClick={() => {
                          setMensajeDespedida(null);
                          setMiCitaPrefill({ sesionId: '', codigo: '' });
                          setModo('mi_cita');
                        }}
                        className="px-4 py-2 border border-[#181818]/30 bg-[#F4F1EA] text-xs font-semibold text-[#181818] hover:bg-white rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <CalendarSearch className="w-3.5 h-3.5" aria-hidden="true" />
                        Mi cita
                      </DinkyMotionButton>
                      <DinkyMotionButton
                        type="button"
                        onClick={() => {
                          setMensajeDespedida(null);
                          setModo('consulta_servicios');
                        }}
                        className="px-4 py-2 border border-[#181818]/20 bg-[#F4F1EA] text-xs font-semibold text-[#181818] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                      >
                        Consulta de servicios
                      </DinkyMotionButton>
                    </div>
                  </div>
                </div>
              </div>
            </motion.section>
          ) : modo === 'descubrimiento_carta0' ? (
            <motion.div
              key="carta0"
              initial={{ opacity: 0 }}
              animate={{
                opacity: 1,
                transition: { duration: reducedMotion ? 0.2 : 0.35 },
              }}
              exit={{
                opacity: 0,
                transition: { duration: reducedMotion ? 0.2 : 0.25 },
              }}
            >
              <CartaCeroOverlay
                onComenzar={() => {
                  habilitarAudioRitual();
                  reproducirEfecto('card-flip');
                  window.setTimeout(() => {
                    reproducirEfecto('match-strike');
                  }, 160);
                  setErrorDescubrimiento(null);
                  entrarABloqueRitual(1, true, { silenciarWhoosh: true });
                }}
                onVolver={solicitarVolverInicioRitual}
                onIrAAccesoTatuador={onIrAAccesoTatuador}
              />
            </motion.div>
          ) : modo === 'descubrimiento_datos' ? (
            <motion.section
              key="datos-ritual"
              {...screenMotionProps}
              className="dinky-paper-sheet p-6 sm:p-8 space-y-6"
            >
              <BinderClip align="right" />
              <div className="space-y-2 border-b border-[#181818]/15 pb-4">
                <div className="font-heading text-xs uppercase tracking-wider text-[#55534D] tabular-nums">
                  Paso previo a tu revelación
                </div>
                <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-[#181818]">
                  Un paso más...
                </h1>
                <p className="text-sm text-[#55534D] leading-relaxed">
                  Necesitamos tus datos básicos para guardar tu resultado y mostrarte tu arquetipo.
                </p>
              </div>

              {calculandoArquetipo ? (
                renderPausaRevelacion('Guardando tu perfil y revelando tu arquetipo...')
              ) : (
                <form onSubmit={handleContinuarDatosRitual} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="ritual-datos-nombre"
                        className="block text-sm font-medium text-[#181818] mb-1.5"
                      >
                        Nombre *
                      </label>
                      <input
                        id="ritual-datos-nombre"
                        type="text"
                        required
                        value={nombrePilaRitual}
                        onChange={(e) => {
                          setNombrePilaRitual(e.target.value);
                          setErrorDescubrimiento(null);
                        }}
                        placeholder="Tu nombre"
                        className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="ritual-datos-apellido"
                        className="block text-sm font-medium text-[#181818] mb-1.5"
                      >
                        Apellido *
                      </label>
                      <input
                        id="ritual-datos-apellido"
                        type="text"
                        required
                        value={apellidoRitual}
                        onChange={(e) => {
                          setApellidoRitual(e.target.value);
                          setErrorDescubrimiento(null);
                        }}
                        placeholder="Tu apellido"
                        className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-[#55534D] -mt-3">
                    Se guarda y exporta unificado como <strong>Nombre completo</strong> junto a tu correo y teléfono (y tu cédula si agendas).
                  </p>

                  <div>
                    <label
                      htmlFor="ritual-datos-whatsapp"
                      className="block text-sm font-medium text-[#181818] mb-1.5"
                    >
                      Teléfono *
                    </label>
                    <TelefonoInput
                      id="ritual-datos-whatsapp"
                      required
                      value={telefono}
                      onChange={(val) => {
                        setTelefono(val);
                        setErrorDescubrimiento(null);
                      }}
                      inputClassName="px-3 py-2.5 text-sm"
                    />
                  </div>

                  {correoYaDadoInicio &&
                  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim().toLowerCase()) ? (
                    <div className="p-3.5 dinky-paper-inset rounded-[4px] text-xs text-[#55534D]">
                      Usaremos el correo que indicaste al inicio:{' '}
                      <strong className="text-[#181818] font-medium">
                        {correo.trim().toLowerCase()}
                      </strong>
                    </div>
                  ) : (
                    <div>
                      <label
                        htmlFor="ritual-datos-correo"
                        className="block text-sm font-medium text-[#181818] mb-1.5"
                      >
                        Correo electrónico *
                      </label>
                      <input
                        id="ritual-datos-correo"
                        type="email"
                        required
                        value={correo}
                        onChange={(e) => {
                          setCorreo(e.target.value);
                          setErrorDescubrimiento(null);
                        }}
                        placeholder="tu@correo.com"
                        className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  )}

                  {errorDescubrimiento && (
                    <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
                      {errorDescubrimiento}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-[#181818]/15">
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        setErrorDescubrimiento(null);
                        setPasoVerbalizacion(3);
                        setModo('descubrimiento_verbalizacion');
                      }}
                      className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      Atrás
                    </DinkyMotionButton>
                    <DinkyMotionButton
                      type="submit"
                      disabled={
                        !nombrePilaRitual.trim() ||
                        !apellidoRitual.trim() ||
                        !telefono.trim() ||
                        !correo.trim()
                      }
                      className="px-6 py-2.5 bg-[#9E2A2B] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#822223] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Continuar
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </DinkyMotionButton>
                  </div>
                </form>
              )}
            </motion.section>
          ) : modo === 'descubrimiento_bloques' ? (
            <motion.section
              key={`bloques-${pasoBloque}`}
              {...screenMotionProps}
              className="dinky-paper-sheet p-6 sm:p-8 space-y-6"
            >
              <BinderClip align="right" />
              <div className="space-y-3 border-b border-[#181818]/15 pb-4">
                <div className="font-heading text-xs uppercase tracking-wider text-[#55534D] tabular-nums">
                  Bloque {pasoBloque} de 4
                </div>

                <div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wide text-[#181818]">
                    {BLOQUE_INTRODUCCIONES[pasoBloque] ||
                      'Elige la carta que más resuena contigo'}
                  </h1>
                </div>

                <div
                  className="w-full h-1.5 bg-[#181818]/15 rounded-full overflow-hidden"
                  aria-hidden="true"
                >
                  <div
                    className="h-full bg-[#9E2A2B] transition-all duration-200"
                    style={{ width: `${(pasoBloque / 4) * 100}%` }}
                  />
                </div>
              </div>

              {calculandoArquetipo ? (
                renderPausaRevelacion('Interpretando tus cuatro elecciones...')
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-5 py-2">
                  {bloqueActualOpciones.map((op, idx) => {
                    const seleccionado = bloqueActualValor === op;
                    const haySeleccion = Boolean(bloqueActualValor);
                    const atenuada = haySeleccion && !seleccionado;
                    const personalidad = obtenerPersonalidadCarta(op);
                    const indicadorBloque =
                      pasoBloque === 1
                        ? `Trazo · Contraste ${op.startsWith('I.A') || op.startsWith('I.B') ? 'I' : 'II'}`
                        : pasoBloque === 2
                          ? 'Vínculo · Relación'
                          : pasoBloque === 3
                            ? 'Construcción · Escala'
                            : 'Motor · Prioridad interior';
                    const pieBloque =
                      pasoBloque === 3
                        ? op.startsWith('III.A')
                          ? 'Escala sugerida: 15-20 cm'
                          : op.startsWith('III.B')
                            ? 'Escala sugerida: 5-10 cm'
                            : op.startsWith('III.C')
                              ? 'Escala sugerida: 10-15 cm'
                              : 'Escala sugerida: Variable'
                        : undefined;
                    return (
                      <motion.button
                        key={op}
                        type="button"
                        onClick={() => setBloqueActualValor(op)}
                        initial={
                          reducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 0.95 }
                        }
                        animate={
                          reducedMotion
                            ? { opacity: atenuada ? 0.5 : 1 }
                            : {
                                opacity: atenuada ? 0.5 : 1,
                                scale: seleccionado ? [1, 1.08, 1.05] : 1,
                              }
                        }
                        whileHover={
                          reducedMotion
                            ? undefined
                            : {
                                y: -4,
                                transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] },
                              }
                        }
                        transition={
                          reducedMotion
                            ? { duration: 0.25 }
                            : {
                                duration: seleccionado ? 0.55 : 0.65,
                                delay: idx * 0.14,
                                ease: [0.22, 1, 0.36, 1],
                              }
                        }
                        className="text-left flex"
                      >
                        <CartaRitualOpcion
                          opcion={op}
                          descripcion={personalidad}
                          seleccionado={seleccionado}
                          indicadorSuperior={indicadorBloque}
                          pieContenido={pieBloque}
                          revelada={bloqueRevelado || haySeleccion}
                          delayVolteoMs={reducedMotion || haySeleccion ? 0 : idx * 550}
                        />
                      </motion.button>
                    );
                  })}
                </div>
              )}

              {errorDescubrimiento && (
                <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
                  {errorDescubrimiento}
                </div>
              )}

              {!calculandoArquetipo && (
                <div className="flex items-center justify-between pt-4 border-t border-[#181818]/15">
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      if (pasoBloque === 1) {
                        solicitarVolverInicioRitual();
                      } else {
                        entrarABloqueRitual(pasoBloque - 1);
                      }
                    }}
                    className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Atrás
                  </DinkyMotionButton>

                  {pasoBloque < 4 ? (
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        if (!bloqueActualValor) {
                          setErrorDescubrimiento('Elige una opción para continuar.');
                          return;
                        }
                        confirmarOrigenBloqueAlAvanzar(pasoBloque);
                        setErrorDescubrimiento(null);
                        entrarABloqueRitual(pasoBloque + 1);
                      }}
                      className="px-5 py-2.5 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Siguiente
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </DinkyMotionButton>
                  ) : (
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        if (!bloqueIV) {
                          setErrorDescubrimiento('Elige una opción para continuar.');
                          return;
                        }
                        confirmarOrigenBloqueAlAvanzar(4);
                        setErrorDescubrimiento(null);
                        setPasoVerbalizacion(0);
                        setAyudaPantalla1Abierta(false);
                        setAyudaPantalla2Abierta(false);
                        setSugerenciaConectorId(null);
                        setContinuacionConector('');
                        setIdeaSorpresa1(null);
                        setIdeaSorpresa2(null);
                        setModo('descubrimiento_verbalizacion');
                        reproducirEfecto('whoosh');
                      }}
                      className="px-5 py-2.5 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Siguiente
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </DinkyMotionButton>
                  )}
                </div>
              )}
            </motion.section>
          ) : modo === 'descubrimiento_verbalizacion' ? (
            <motion.section
              key={`verbalizacion-${pasoVerbalizacion}`}
              {...screenMotionProps}
              className="dinky-paper-sheet p-6 sm:p-8 space-y-6"
            >
              <BinderClip align="right" />
            {pasoVerbalizacion === 0 && (
              <div className="space-y-6">
                <div className="space-y-3 border-b border-[#181818]/15 pb-4">
                  <div className="font-heading text-xs uppercase tracking-wider text-[#55534D] tabular-nums">
                    Verbalización · Antes de comenzar
                  </div>
                  <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-[#181818]">
                    Una imagen que te represente
                  </h1>
                  <p className="text-sm text-[#55534D] leading-relaxed">
                    Cuanto más me cuentes, más preciso será tu resultado. No hay respuestas correctas: solo lo que sientas.
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      entrarABloqueRitual(4, true);
                    }}
                    className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Atrás
                  </DinkyMotionButton>

                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      setAyudaPantalla1Abierta(false);
                      setPasoVerbalizacion(1);
                      ultimoPencilAudioRef.current = Date.now();
                      reproducirEfecto('pencil');
                    }}
                    className="px-6 py-2.5 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    Comenzar
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </DinkyMotionButton>
                </div>
              </div>
            )}

            {pasoVerbalizacion === 1 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const valorFinal = sugerenciaConectorActiva
                    ? continuacionConector.trim()
                      ? `${sugerenciaConectorActiva.prefijoGuardado} ${continuacionConector.trim()}`
                      : ''
                    : intento1.trim();
                  if (!valorFinal) return;
                  setIntento1(valorFinal);
                  if (esRespuestaIndefinida(valorFinal)) {
                    setOrigenIntento1('Azar');
                  } else if (sugerenciaConectorActiva) {
                    setOrigenIntento1('Guiada');
                  } else if (
                    ideaAceptada1 &&
                    valorFinal === ideaAceptada1.trim()
                  ) {
                    setOrigenIntento1('Recomendada');
                  } else {
                    setOrigenIntento1('Original');
                  }
                  setSugerenciaConectorId(null);
                  setContinuacionConector('');
                  setIdeaSorpresa1(null);
                  setIdeaSorpresa2(null);
                  setAyudaPantalla1Abierta(false);
                  setAyudaPantalla2Abierta(false);
                  setErrorDescubrimiento(null);
                  setPasoVerbalizacion(2);
                }}
                className="space-y-6"
              >
                <div className="space-y-3 border-b border-[#181818]/15 pb-4">
                  <div className="font-heading text-xs uppercase tracking-wider text-[#55534D] tabular-nums">
                    Verbalización · Paso 1 de 3
                  </div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wide text-[#181818]">
                    Una imagen que te represente
                  </h1>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="publico-verbalizacion-intento1"
                      className="block text-sm font-medium text-[#181818]"
                    >
                      ¿Hay algún animal, planta, objeto o símbolo que sientas que te representa?
                    </label>
                    <p className="text-xs text-[#55534D] leading-relaxed">
                      {PREGUNTA_BASE_VERBALIZACION_GUIA}
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      ref={inputIntento1Ref}
                      id="publico-verbalizacion-intento1"
                      type="text"
                      value={intento1}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSugerenciaConectorId(null);
                        setContinuacionConector('');
                        setIntento1(val);
                        if (ideaAceptada1 && val.trim() === ideaAceptada1.trim()) {
                          setOrigenIntento1('Recomendada');
                        } else {
                          setIdeaAceptada1('');
                          setOrigenIntento1(
                            esRespuestaIndefinida(val) ? 'Azar' : 'Original',
                          );
                        }
                        setErrorDescubrimiento(null);
                        if (val.trim()) {
                          reproducirLapizSuave();
                        }
                      }}
                      placeholder="Ej. Un colibrí, una brújula, un roble..."
                      className="dinky-input-paper flex-1 px-3.5 py-2.5 text-sm"
                    />
                    <motion.button
                      type="button"
                      animate={
                        sacudirSorpresa1 && !reducedMotion
                          ? { rotate: [0, -3, 3, -2, 0] }
                          : { rotate: 0 }
                      }
                      transition={{ duration: 0.35 }}
                      onAnimationComplete={() => setSacudirSorpresa1(false)}
                      whileHover={
                        reducedMotion
                          ? undefined
                          : { scale: 1.02, transition: { duration: 0.2 } }
                      }
                      whileTap={
                        reducedMotion
                          ? undefined
                          : { scale: 0.98, transition: { duration: 0.1 } }
                      }
                      onClick={() => {
                        setSacudirSorpresa1(true);
                        setIdeaSorpresa1((prev) => elegirIdeaAleatoriaSegura(prev));
                        setErrorDescubrimiento(null);
                      }}
                      className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] hover:border-[#C87D55] hover:bg-white text-xs sm:text-sm font-medium text-[#181818] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-[#9E2A2B]" aria-hidden="true" />
                      Sorpréndeme
                    </motion.button>
                  </div>

                  {ideaSorpresa1 && (
                    <div
                      role="region"
                      aria-label="Idea sugerida"
                      className="p-4 dinky-paper-inset space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#55534D]">
                          Idea para inspirarte
                        </span>
                        <button
                          type="button"
                          onClick={() => setIdeaSorpresa1(null)}
                          className="text-xs text-[#55534D] hover:text-[#181818]"
                        >
                          Cerrar
                        </button>
                      </div>
                      <p className="font-serif italic text-base sm:text-lg text-[#181818]">
                        &ldquo;{ideaSorpresa1}&rdquo;
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <DinkyMotionButton
                          type="button"
                          onClick={() => {
                            setSugerenciaConectorId(null);
                            setContinuacionConector('');
                            setIntento1(ideaSorpresa1);
                            setIdeaAceptada1(ideaSorpresa1);
                            setOrigenIntento1('Recomendada');
                            setIdeaSorpresa1(null);
                            setErrorDescubrimiento(null);
                          }}
                          className="px-3.5 py-2 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Aceptar
                        </DinkyMotionButton>
                        <DinkyMotionButton
                          type="button"
                          onClick={() => {
                            setIdeaSorpresa1((prev) =>
                              elegirIdeaAleatoriaSegura(prev),
                            );
                          }}
                          className="px-3.5 py-2 border border-[#181818]/20 bg-white hover:border-[#181818] text-xs font-medium text-[#181818] rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                          Otra idea
                        </DinkyMotionButton>
                        <DinkyMotionButton
                          type="button"
                          onClick={() => {
                            setSugerenciaConectorId(null);
                            setContinuacionConector('');
                            setIntento1(ideaSorpresa1);
                            setIdeaAceptada1(ideaSorpresa1);
                            setOrigenIntento1('Recomendada');
                            setIdeaSorpresa1(null);
                            setErrorDescubrimiento(null);
                            setTimeout(() => {
                              inputIntento1Ref.current?.focus();
                            }, 0);
                          }}
                          className="px-3.5 py-2 border border-[#181818]/20 bg-white hover:border-[#181818] text-xs font-medium text-[#55534D] hover:text-[#181818] rounded-[4px] transition-colors whitespace-nowrap"
                        >
                          Editar
                        </DinkyMotionButton>
                      </div>
                    </div>
                  )}
                </div>

                {ayudaPantalla1Abierta && (
                  <div className="p-4 sm:p-5 dinky-paper-inset space-y-4">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#181818]">
                        Te ayudo a empezar
                      </div>
                      <p className="text-xs text-[#55534D] leading-relaxed">
                        Elige una dirección para recibir un inicio de frase:
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {SUGERENCIAS_VERBALIZACION_1.map((sugerencia) => {
                        const activa = sugerenciaConectorId === sugerencia.id;
                        return (
                          <DinkyMotionButton
                            key={sugerencia.id}
                            type="button"
                              onClick={() => {
                              setSugerenciaConectorId(sugerencia.id);
                              setIdeaSorpresa1(null);
                              setIdeaAceptada1('');
                              setOrigenIntento1('Guiada');
                              setIntento1(
                                continuacionConector.trim()
                                  ? `${sugerencia.prefijoGuardado} ${continuacionConector.trim()}`
                                  : '',
                              );
                              setErrorDescubrimiento(null);
                              setTimeout(() => {
                                inputConector1Ref.current?.focus();
                              }, 0);
                            }}
                            className={`px-3.5 py-2 text-xs font-medium border rounded-[4px] transition-colors ${
                              activa
                                ? 'border-[#9E2A2B] bg-white text-[#9E2A2B] font-semibold'
                                : 'border-[#181818]/20 bg-white text-[#181818] hover:border-[#C87D55]'
                            }`}
                          >
                            {sugerencia.label}
                          </DinkyMotionButton>
                        );
                      })}
                    </div>

                    {sugerenciaConectorActiva ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="publico-verbalizacion-intento1-conector"
                            className="block text-xs font-medium text-[#55534D]"
                          >
                            Completa la frase que empieza con tu elección:
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setSugerenciaConectorId(null);
                              setContinuacionConector('');
                              setIntento1('');
                              setOrigenIntento1('');
                            }}
                            className="text-xs text-[#55534D] hover:text-[#181818] underline underline-offset-4 whitespace-nowrap"
                          >
                            Escribir libre
                          </button>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <div className="dinky-input-paper flex-1 flex items-center overflow-hidden">
                            <span className="px-3 py-2 bg-[#E6DEC8] border-r border-[#181818]/15 text-xs sm:text-sm font-medium text-[#181818] whitespace-nowrap shrink-0 select-none">
                              {sugerenciaConectorActiva.conector}
                            </span>
                            <input
                              ref={inputConector1Ref}
                              id="publico-verbalizacion-intento1-conector"
                              type="text"
                              value={continuacionConector}
                              onChange={(e) => {
                                const resto = e.target.value;
                                setContinuacionConector(resto);
                                setIdeaAceptada1('');
                                setOrigenIntento1(
                                  esRespuestaIndefinida(resto) ? 'Azar' : 'Guiada',
                                );
                                setIntento1(
                                  resto.trim()
                                    ? `${sugerenciaConectorActiva.prefijoGuardado} ${resto.trim()}`
                                    : '',
                                );
                                setErrorDescubrimiento(null);
                              }}
                              placeholder="escribe aquí lo que sigue..."
                              className="w-full px-3 py-2 bg-transparent text-sm text-[#181818] focus:outline-none"
                            />
                          </div>
                          <span className="text-xs text-[#55534D] whitespace-nowrap shrink-0">
                            (completar idea)
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <label
                          htmlFor="publico-verbalizacion-intento1-ayuda"
                          className="block text-xs font-medium text-[#55534D] mb-1.5"
                        >
                          O escribe libremente lo primero que te venga:
                        </label>
                        <input
                          id="publico-verbalizacion-intento1-ayuda"
                          type="text"
                          value={intento1}
                          onChange={(e) => {
                            const val = e.target.value;
                            setIntento1(val);
                            setIdeaAceptada1('');
                            setOrigenIntento1(
                              esRespuestaIndefinida(val) ? 'Azar' : 'Original',
                            );
                            setErrorDescubrimiento(null);
                          }}
                          placeholder="Ej. Un animal nocturno, unas llaves viejas..."
                          className="dinky-input-paper w-full px-3.5 py-2 text-sm"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[#181818]/15">
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      setIdeaSorpresa1(null);
                      setPasoVerbalizacion(0);
                    }}
                    className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Atrás
                  </DinkyMotionButton>

                  <div className="flex flex-wrap items-center justify-end gap-2.5">
                    {!ayudaPantalla1Abierta && (
                      <DinkyMotionButton
                        type="button"
                        onClick={() => {
                          setAyudaPantalla1Abierta(true);
                          setErrorDescubrimiento(null);
                        }}
                        className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs sm:text-sm font-medium text-[#55534D] hover:text-[#181818] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                      >
                        No sé, ayúdame
                      </DinkyMotionButton>
                    )}
                    <DinkyMotionButton
                      type="submit"
                      disabled={!puedeContinuarPantalla1}
                      className="px-5 py-2.5 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Continuar
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </DinkyMotionButton>
                  </div>
                </div>
              </form>
            )}

            {pasoVerbalizacion === 2 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const valor = intento2.trim();
                  if (!valor) return;
                  setIntento2(valor);
                  if (esRespuestaIndefinida(valor)) {
                    setOrigenIntento2('Azar');
                  } else if (ideaAceptada2 && valor === ideaAceptada2.trim()) {
                    setOrigenIntento2('Recomendada');
                  } else {
                    setOrigenIntento2('Original');
                  }
                  setIdeaSorpresa2(null);
                  setAyudaPantalla2Abierta(false);
                  setErrorDescubrimiento(null);
                  setPasoVerbalizacion(3);
                }}
                className="space-y-6"
              >
                <div className="space-y-3 border-b border-[#181818]/15 pb-4">
                  <div className="font-heading text-xs uppercase tracking-wider text-[#55534D] tabular-nums">
                    Verbalización · Paso 2 de 3
                  </div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wide text-[#181818]">
                    Otra forma de mirarlo
                  </h1>
                  <p className="text-xs sm:text-sm text-[#55534D] leading-relaxed">
                    A veces la imagen no llega como un objeto, sino como una escena.
                  </p>
                </div>

                <div className="space-y-3">
                  {(() => {
                    const eleccionesPrevias = [bloqueI, bloqueII, bloqueIII]
                      .map((v) => v.trim())
                      .filter(Boolean);
                    const preguntaPantalla2 =
                      eleccionesPrevias.length === 3
                        ? `Elegiste: ${eleccionesPrevias.join(', ')}. ¿Qué imagen te viene a la mente cuando piensas en esas tres juntas?`
                        : eleccionesPrevias.length > 0
                          ? `Elegiste: ${eleccionesPrevias.join(', ')}. ¿Qué imagen te viene a la mente cuando piensas en esas opciones juntas?`
                          : '¿Qué imagen te viene a la mente cuando piensas en las tres opciones juntas?';
                    return (
                      <label
                        htmlFor="publico-verbalizacion-intento2"
                        className="block text-sm font-medium text-[#181818] leading-relaxed"
                      >
                        {preguntaPantalla2}
                      </label>
                    );
                  })()}
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      ref={inputIntento2Ref}
                      id="publico-verbalizacion-intento2"
                      type="text"
                      value={intento2}
                      onChange={(e) => {
                        const val = e.target.value;
                        setIntento2(val);
                        if (ideaAceptada2 && val.trim() === ideaAceptada2.trim()) {
                          setOrigenIntento2('Recomendada');
                        } else {
                          setIdeaAceptada2('');
                          setOrigenIntento2(
                            esRespuestaIndefinida(val) ? 'Azar' : 'Original',
                          );
                        }
                        setErrorDescubrimiento(null);
                        if (val.trim()) {
                          reproducirLapizSuave();
                        }
                      }}
                      placeholder="Ej. Un camino entre montañas, fuego..."
                      className="dinky-input-paper flex-1 px-3.5 py-2.5 text-sm"
                    />
                    <motion.button
                      type="button"
                      animate={
                        sacudirSorpresa2 && !reducedMotion
                          ? { rotate: [0, -3, 3, -2, 0] }
                          : { rotate: 0 }
                      }
                      transition={{ duration: 0.35 }}
                      onAnimationComplete={() => setSacudirSorpresa2(false)}
                      whileHover={
                        reducedMotion
                          ? undefined
                          : { scale: 1.02, transition: { duration: 0.2 } }
                      }
                      whileTap={
                        reducedMotion
                          ? undefined
                          : { scale: 0.98, transition: { duration: 0.1 } }
                      }
                      onClick={() => {
                        setSacudirSorpresa2(true);
                        setIdeaSorpresa2((prev) => elegirIdeaAleatoriaSegura(prev));
                        setErrorDescubrimiento(null);
                      }}
                      className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] hover:border-[#C87D55] hover:bg-white text-xs sm:text-sm font-medium text-[#181818] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-[#9E2A2B]" aria-hidden="true" />
                      Sorpréndeme
                    </motion.button>
                  </div>

                  {ideaSorpresa2 && (
                    <div
                      role="region"
                      aria-label="Idea de escena sugerida"
                      className="p-4 dinky-paper-inset space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#55534D]">
                          Idea para inspirarte
                        </span>
                        <button
                          type="button"
                          onClick={() => setIdeaSorpresa2(null)}
                          className="text-xs text-[#55534D] hover:text-[#181818]"
                        >
                          Cerrar
                        </button>
                      </div>
                      <p className="font-serif italic text-base sm:text-lg text-[#181818]">
                        &ldquo;{ideaSorpresa2}&rdquo;
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <DinkyMotionButton
                          type="button"
                          onClick={() => {
                            setIntento2(ideaSorpresa2);
                            setIdeaAceptada2(ideaSorpresa2);
                            setOrigenIntento2('Recomendada');
                            setIdeaSorpresa2(null);
                            setErrorDescubrimiento(null);
                          }}
                          className="px-3.5 py-2 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Aceptar
                        </DinkyMotionButton>
                        <DinkyMotionButton
                          type="button"
                          onClick={() => {
                            setIdeaSorpresa2((prev) =>
                              elegirIdeaAleatoriaSegura(prev),
                            );
                          }}
                          className="px-3.5 py-2 border border-[#181818]/20 bg-white hover:border-[#181818] text-xs font-medium text-[#181818] rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                          Otra idea
                        </DinkyMotionButton>
                        <DinkyMotionButton
                          type="button"
                          onClick={() => {
                            setIntento2(ideaSorpresa2);
                            setIdeaAceptada2(ideaSorpresa2);
                            setOrigenIntento2('Recomendada');
                            setIdeaSorpresa2(null);
                            setErrorDescubrimiento(null);
                            setTimeout(() => {
                              inputIntento2Ref.current?.focus();
                            }, 0);
                          }}
                          className="px-3.5 py-2 border border-[#181818]/20 bg-white hover:border-[#181818] text-xs font-medium text-[#55534D] hover:text-[#181818] rounded-[4px] transition-colors whitespace-nowrap"
                        >
                          Editar
                        </DinkyMotionButton>
                      </div>
                    </div>
                  )}
                </div>

                {ayudaPantalla2Abierta && (
                  <div className="p-4 sm:p-5 dinky-paper-inset space-y-4">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#181818]">
                        Ejemplo para inspirarte
                      </div>
                      <p className="text-xs text-[#55534D] leading-relaxed">
                        Por ejemplo: &ldquo;Una fogata encendida bajo la lluvia&rdquo;, &ldquo;Un puente colgante entre dos rocas&rdquo; o simplemente &ldquo;calma antes de una tormenta&rdquo;.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="publico-verbalizacion-intento2-ayuda"
                        className="block text-xs font-medium text-[#55534D] mb-1.5"
                      >
                        Escribe cualquier escena, lugar o sensación que te aparezca:
                      </label>
                      <input
                        id="publico-verbalizacion-intento2-ayuda"
                        type="text"
                        value={intento2}
                        onChange={(e) => {
                          const val = e.target.value;
                          setIntento2(val);
                          setIdeaAceptada2('');
                          setOrigenIntento2(
                            esRespuestaIndefinida(val) ? 'Azar' : 'Original',
                          );
                          setErrorDescubrimiento(null);
                        }}
                        placeholder="Ej. Un faro en la niebla..."
                        className="dinky-input-paper w-full px-3.5 py-2 text-sm"
                      />
                    </div>

                    <div className="pt-1 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setIntento2('');
                          setIdeaAceptada2('');
                          setOrigenIntento2(
                            esRespuestaIndefinida(intento1) ? 'Azar' : '',
                          );
                          setIdeaSorpresa2(null);
                          setAyudaPantalla2Abierta(false);
                          setErrorDescubrimiento(null);
                          setPasoVerbalizacion(3);
                        }}
                        className="text-xs font-medium text-[#55534D] hover:text-[#181818] underline underline-offset-4"
                      >
                        Sigo sin imaginar una escena, pasar a categorías
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[#181818]/15">
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      setIdeaSorpresa2(null);
                      setPasoVerbalizacion(1);
                    }}
                    className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Atrás
                  </DinkyMotionButton>

                  <div className="flex flex-wrap items-center justify-end gap-2.5">
                    {!ayudaPantalla2Abierta && (
                      <DinkyMotionButton
                        type="button"
                        onClick={() => {
                          setAyudaPantalla2Abierta(true);
                          setErrorDescubrimiento(null);
                        }}
                        className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs sm:text-sm font-medium text-[#55534D] hover:text-[#181818] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                      >
                        No sé, ayúdame
                      </DinkyMotionButton>
                    )}
                    <DinkyMotionButton
                      type="submit"
                      disabled={!intento2.trim()}
                      className="px-5 py-2.5 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Continuar
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </DinkyMotionButton>
                  </div>
                </div>
              </form>
            )}

            {pasoVerbalizacion === 3 && (() => {
              const i1 = intento1.trim();
              const i2 = intento2.trim();
              const abreboca =
                i1 && i2
                  ? `Elegiste ${i1} y ${i2}. Con eso en mente, ¿qué categoría te representa más?`
                  : i1 || i2
                    ? `Elegiste ${i1 || i2}. Con eso en mente, ¿qué categoría te representa más?`
                    : '';

              return (
                <div className="space-y-6">
                  <div className="space-y-3 border-b border-[#181818]/15 pb-4">
                    <div className="font-heading text-xs uppercase tracking-wider text-[#55534D] tabular-nums">
                      Verbalización · Paso 3 de 3
                    </div>
                    <h1 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wide text-[#181818]">
                      Una última pista
                    </h1>
                    {!abreboca && (
                      <p className="text-xs sm:text-sm text-[#55534D] leading-relaxed">
                        Si aún no hay una figura, elige la categoría que más te llame. Con eso trabajamos en consulta.
                      </p>
                    )}
                  </div>

                  {calculandoArquetipo ? (
                    renderPausaRevelacion('Interpretando tus elecciones...')
                  ) : (
                    <>
                  <fieldset className="space-y-3">
                    {abreboca ? (
                      <>
                        <legend className="sr-only">
                          ¿Qué categoría te representa más?
                        </legend>
                        <motion.p
                          initial={
                            reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: reducedMotion ? 0.2 : 0.3,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="text-sm font-medium text-[#181818] leading-relaxed"
                        >
                          {abreboca}
                        </motion.p>
                      </>
                    ) : (
                      <legend className="block text-sm font-medium text-[#181818]">
                        ¿Qué categoría te representa más?
                      </legend>
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 py-1">
                      {CATEGORIAS_VERBALIZACION.map((cat, idx) => {
                        const seleccionada = categoriaVerbalizacion === cat;
                        const atenuada = Boolean(categoriaVerbalizacion) && !seleccionada;
                        return (
                          <motion.button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setCategoriaVerbalizacion(cat);
                              setOrigenCategoria('Categoría');
                              setErrorDescubrimiento(null);
                              reproducirEfecto('select');
                            }}
                            initial={
                              reducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, scale: 0.96 }
                            }
                            animate={
                              reducedMotion
                                ? { opacity: atenuada ? 0.55 : 1 }
                                : {
                                    opacity: atenuada ? 0.55 : 1,
                                    scale: seleccionada ? [1, 1.05, 1.02] : 1,
                                  }
                            }
                            whileHover={
                              reducedMotion
                                ? undefined
                                : { y: -3, transition: { duration: 0.2 } }
                            }
                            transition={
                              reducedMotion
                                ? { duration: 0.2 }
                                : {
                                    duration: 0.3,
                                    delay: idx * 0.05,
                                    ease: [0.16, 1, 0.3, 1],
                                  }
                            }
                            className={`p-4 text-left border rounded-[4px] text-sm transition-shadow ${
                              seleccionada
                                ? 'border-[#9E2A2B] bg-white font-semibold text-[#181818] shadow-[0_8px_20px_rgba(158,42,43,0.18)]'
                                : 'border-[#181818]/20 bg-[#F4F1EA] font-medium text-[#55534D] hover:border-[#C87D55] hover:text-[#181818]'
                            }`}
                          >
                            {cat}
                          </motion.button>
                        );
                      })}
                    </div>
                  </fieldset>

                  {errorDescubrimiento && (
                    <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
                      {errorDescubrimiento}
                    </div>
                  )}

                  <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[#181818]/15">
                    <DinkyMotionButton
                      type="button"
                      onClick={() => {
                        setErrorDescubrimiento(null);
                        setPasoVerbalizacion(2);
                      }}
                      className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      Atrás
                    </DinkyMotionButton>

                    <DinkyMotionButton
                      type="button"
                      disabled={!categoriaVerbalizacion || calculandoArquetipo}
                      onClick={() => {
                        if (!categoriaVerbalizacion || calculandoArquetipo) return;
                        setErrorDescubrimiento(null);
                        if (nombre.trim() && !nombrePilaRitual && !apellidoRitual) {
                          const partes = separarNombreCompleto(nombre);
                          setNombrePilaRitual(partes.nombre);
                          setApellidoRitual(partes.apellido);
                        }
                        setModo('descubrimiento_datos');
                      }}
                      className="px-5 py-2.5 bg-[#9E2A2B] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#822223] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Continuar
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </DinkyMotionButton>
                  </div>
                    </>
                  )}
                </div>
              );
            })()}
          </motion.section>
        ) : modo === 'descubrimiento_revelacion' && resultadoDescubrimiento ? (
          <motion.section
            key="revelacion"
            {...screenMotionProps}
            className="bg-[#232629]/95 text-[#F5F5F3] border border-[#6E7378] rounded-[4px] shadow-[0_14px_28px_rgba(0,0,0,0.55)] p-8 sm:p-12 space-y-8"
          >
            <div className="space-y-3 border-b border-white/15 pb-7">
              <div className="text-xs text-[#B8BCC2] flex items-center gap-2">
                <span>{nombre.trim() || 'Ritual DINKY'}</span>
                <span aria-hidden="true">·</span>
                <span>Resultado de tus cuatro elecciones</span>
              </div>
              <motion.h1
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reducedMotion ? 0.2 : 0.8,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-wide text-[#F5F5F3] leading-tight pt-1"
              >
                Tu arquetipo es {resultadoDescubrimiento.Arquetipo}
              </motion.h1>
            </div>

            {resultadoDescubrimiento.Frase_autor && (
              <motion.blockquote
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reducedMotion ? 0.2 : 0.7,
                  delay: reducedMotion ? 0 : 0.2,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="text-lg sm:text-2xl italic text-[#F4F1EA] leading-relaxed font-serif"
              >
                {resultadoDescubrimiento.Frase_autor}
              </motion.blockquote>
            )}

            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reducedMotion ? 0.2 : 0.6,
                delay: reducedMotion ? 0 : 0.4,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="pt-2 border-t border-white/15 space-y-6"
            >
              <div>
                <div className="text-xs text-[#B8BCC2]">Estilo recomendado</div>
                <div className="text-lg font-semibold text-[#D4A373] mt-1">
                  {resultadoDescubrimiento.Estilo_recomendado || 'Personalizado en estudio'}
                </div>
              </div>

              {(() => {
                const arquetipoAnteriorSesiones = esArquetipoAnteriorValido(
                  resumenRecurrente?.ultimoArquetipo,
                )
                  ? resumenRecurrente!.ultimoArquetipo.trim()
                  : '';
                if (arquetipoAnteriorSesiones) {
                  return (
                    <div
                      role="status"
                      className="p-3.5 sm:p-4 bg-[#141517] border border-[#D4A373]/60 rounded-[4px] text-xs sm:text-sm text-[#E2B48A] leading-relaxed"
                    >
                      Este cliente ya tiene un arquetipo ({arquetipoAnteriorSesiones}). Este nuevo resultado es una fotografía del momento. Si es distinto, es porque el cliente está en un momento distinto.
                    </div>
                  );
                }
                if (esRitualRepetido) {
                  return (
                    <p className="text-xs sm:text-sm text-[#E2B48A] border-t border-white/10 pt-4 leading-relaxed">
                      Los arquetipos son fotografías del momento. Si vuelves a hacer el ritual en otro momento, puede salir otro.
                    </p>
                  );
                }
                return null;
              })()}

              {(() => {
                const guiaTatuaje = obtenerGuiaTatuajeArquetipo(
                  resultadoDescubrimiento.Arquetipo,
                );
                return (
                  <div className="bg-[#141517] border border-white/15 rounded-[4px] p-5 sm:p-7 space-y-6">
                    <div className="border-b border-white/15 pb-3">
                      <h2 className="font-display text-lg sm:text-xl font-semibold uppercase tracking-wide text-[#F5F5F3]">
                        ¿Qué significa esto para tu tatuaje?
                      </h2>
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-heading text-xs uppercase tracking-wider text-[#D4A373]">
                        Qué te va a representar (cualidades)
                      </h3>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm text-[#F4F1EA]/90 pt-1">
                        {guiaTatuaje.cualidadesSi.map((cualidad) => (
                          <li key={cualidad} className="flex items-start gap-2.5 leading-relaxed">
                            <span
                              aria-hidden="true"
                              className="text-[#D4A373] select-none shrink-0"
                            >
                              —
                            </span>
                            <span>{cualidad}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2 border-t border-white/10 pt-4">
                      <h3 className="font-heading text-xs uppercase tracking-wider text-[#B8BCC2]">
                        Qué NO te va a representar (cualidades)
                      </h3>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm text-[#F4F1EA]/80 pt-1">
                        {guiaTatuaje.cualidadesNo.map((cualidad) => (
                          <li key={cualidad} className="flex items-start gap-2.5 leading-relaxed">
                            <span
                              aria-hidden="true"
                              className="text-[#6E7378] select-none shrink-0"
                            >
                              —
                            </span>
                            <span>{cualidad}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5 border-t border-white/10 pt-4">
                      <h3 className="font-heading text-xs uppercase tracking-wider text-[#D4A373]">
                        Por qué
                      </h3>
                      <p className="text-sm text-[#F4F1EA]/90 leading-relaxed">
                        {guiaTatuaje.porQue}
                      </p>
                    </div>

                    {resultadoDescubrimiento.Frase_autor && (
                      <div className="space-y-1.5 border-t border-white/10 pt-4">
                        <h3 className="font-heading text-xs uppercase tracking-wider text-[#B8BCC2]">
                          Una frase para recordar
                        </h3>
                        <p className="text-sm sm:text-base italic font-serif text-[#F4F1EA] leading-relaxed">
                          {resultadoDescubrimiento.Frase_autor}
                        </p>
                      </div>
                    )}

                    <div className="space-y-1.5 border-t border-white/10 pt-4">
                      <h3 className="font-heading text-xs uppercase tracking-wider text-[#D4A373]">
                        Un paso siguiente
                      </h3>
                      <p className="text-sm text-[#F5F5F3] leading-relaxed">
                        Si quieres, agenda tu cita y trabajamos juntos el diseño. El arquetipo es una guía, no una sentencia.
                      </p>
                    </div>
                  </div>
                );
              })()}

              {(() => {
                const perfilEtapa = obtenerPerfilArquetipo(
                  resultadoDescubrimiento.Arquetipo,
                );
                const figuraRitual = calcularSintesisPublica({
                  intento1,
                  intento2,
                });
                const recTatuaje = obtenerRecomendacionesArquetipo({
                  arquetipo: resultadoDescubrimiento.Arquetipo,
                  estilo: resultadoDescubrimiento.Estilo_recomendado,
                  tamano: resultadoDescubrimiento.Tamaño_recomendado,
                  zona: zonaCuerpo,
                  etapaEmocional: perfilEtapa?.Etapa_proceso,
                  figuraVerbalizada: figuraRitual,
                });
                if (!recTatuaje) return null;

                return (
                  <div className="bg-[#141517] border border-[#D4A373]/45 rounded-[4px] p-5 sm:p-6 space-y-4">
                    <div className="border-b border-white/15 pb-3">
                      <h3 className="font-display text-base sm:text-lg font-semibold uppercase tracking-wide text-[#F5F5F3]">
                        Lo que te recomendamos
                      </h3>
                    </div>

                    <p className="text-xs sm:text-sm font-medium text-[#D4A373] leading-relaxed">
                      {recTatuaje.tradicion}
                    </p>

                    <div className="space-y-3.5 text-sm text-[#F4F1EA]/92 leading-relaxed">
                      <p>{recTatuaje.narrativa.parrafo1}</p>
                      <p>{recTatuaje.narrativa.parrafo2}</p>
                      <p>{recTatuaje.narrativa.parrafo3}</p>
                      <p className="text-[#F5F5F3] font-medium border-t border-white/10 pt-3">
                        {recTatuaje.narrativa.parrafo4}
                      </p>
                    </div>

                    <p className="text-xs text-[#B8BCC2] italic border-t border-white/10 pt-3 leading-relaxed">
                      {AVISO_REFERENCIA_CULTURAL}
                    </p>

                    <div className="pt-1">
                      <DinkyMotionButton
                        type="button"
                        onClick={handleAgendarConArquetipo}
                        className="w-full sm:w-auto px-5 py-2.5 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs sm:text-sm font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        <Calendar className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                        Agendar sesión diagnóstica
                      </DinkyMotionButton>
                    </div>
                  </div>
                );
              })()}

              {(() => {
                const origenesActuales = construirOrigenesRitualActual();
                const calidadActual: MarcaCalidadRitual =
                  calidadResultadoRitual ||
                  calcularCalidadResultadoRitual({
                    origenes: origenesActuales,
                    intento1,
                    intento2,
                    categoria: categoriaVerbalizacion,
                  });
                const descripcionCalidad =
                  calidadActual === 'Resultado sólido'
                    ? 'Tus elecciones y descripciones surgieron de forma propia o guiada con sentido claro.'
                    : calidadActual === 'Resultado con apoyo'
                      ? 'Usaste sugerencias o apoyos guiados para dar forma a tu idea; lo profundizaremos en consulta.'
                      : 'Algunas respuestas quedaron abiertas o rápidas; validaremos juntos tus elecciones en consulta.';
                const colorMarca =
                  calidadActual === 'Resultado sólido'
                    ? 'text-emerald-300 border-emerald-400/35'
                    : calidadActual === 'Resultado con apoyo'
                      ? 'text-[#E2B48A] border-[#D4A373]/40'
                      : 'text-amber-300 border-amber-400/40';

                return (
                  <div className={`bg-[#141517] border rounded-[4px] p-5 space-y-2 ${colorMarca}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-heading text-xs uppercase tracking-wider text-[#B8BCC2]">
                        Validación del resultado
                      </span>
                      <span className="font-heading text-sm font-semibold uppercase tracking-wide">
                        {calidadActual}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#F4F1EA]/85 leading-relaxed">
                      {descripcionCalidad}
                    </p>
                  </div>
                );
              })()}

              {(() => {
                const diagQ2Revelacion = evaluarSesionDiagnosticaQ2({
                  piezas: piezasCita.some((p) => p.Tamaño.trim())
                    ? piezasCita
                    : undefined,
                  tamanoRecomendado: resultadoDescubrimiento.Tamaño_recomendado,
                  bloqueIII,
                  estiloRecomendado: resultadoDescubrimiento.Estilo_recomendado,
                  estiloDeseado,
                  nivelDetalleDeseado,
                });
                if (!diagQ2Revelacion.requiere) return null;
                return (
                  <div
                    role="status"
                    className="bg-[#141517] border border-[#D4A373]/55 rounded-[4px] p-5 space-y-1.5"
                  >
                    <div className="font-heading text-xs uppercase tracking-wider text-[#D4A373]">
                      Sesión diagnóstica recomendada
                    </div>
                    <p className="text-sm text-[#F5F5F3] leading-relaxed">
                      {diagQ2Revelacion.mensajeCliente}
                    </p>
                  </div>
                );
              })()}
            </motion.div>

            <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="text-xs text-[#B8BCC2]">
                Tu arquetipo quedó asociado a{' '}
                <strong className="text-[#F5F5F3] font-medium">
                  {correo.trim().toLowerCase() || 'tu perfil'}
                </strong>
                . Ahora te entregaremos tu Cédula de Autor.
              </div>
              <DinkyMotionButton
                type="button"
                onClick={() => {
                  setErrorDescubrimiento(null);
                  setModo('descubrimiento_filtro');
                }}
                className="px-6 py-3 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-sm font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                Continuar a mi Cédula de Autor
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </DinkyMotionButton>
            </div>
          </motion.section>
        ) : modo === 'descubrimiento_filtro' && resultadoDescubrimiento ? (
          <motion.section
            key="filtro-demografico"
            {...screenMotionProps}
            className="dinky-paper-sheet p-6 sm:p-8 space-y-6"
          >
            <BinderClip align="right" />
            <div className="space-y-2 border-b border-[#181818]/15 pb-4">
              <div className="font-heading text-xs uppercase tracking-wider text-[#9E2A2B]">
                Opcional · Menos de 10 segundos
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[#181818] leading-tight">
                Un último paso antes de entregarte tu Cédula
              </h1>
              <p className="text-sm text-[#55534D]">
                Solo 4 preguntas rápidas. Puedes saltarlas si prefieres.
              </p>
            </div>

            <div className="space-y-6">
              <fieldset className="space-y-2.5">
                <legend className="text-sm font-medium text-[#181818]">
                  1. ¿Ya te has tatuado?
                </legend>
                <div className="grid grid-cols-2 gap-3">
                  {YA_TATUADO_OPCIONES.map((op) => {
                    const activo = yaTatuado === op;
                    return (
                      <button
                        key={op}
                        type="button"
                        onClick={() => {
                          setYaTatuado(op);
                          if (op === 'No') setCantidadTatuajes('');
                        }}
                        className={`p-3.5 text-sm border rounded-[4px] transition-colors font-medium ${
                          activo
                            ? 'border-[#9E2A2B] bg-white text-[#181818] shadow-[0_8px_16px_rgba(158,42,43,0.16)]'
                            : 'border-[#181818]/20 bg-[#F4F1EA] text-[#55534D] hover:border-[#C87D55] hover:text-[#181818]'
                        }`}
                      >
                        {op}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {yaTatuado === 'Sí' && (
                <fieldset className="space-y-2.5">
                  <legend className="text-sm font-medium text-[#181818]">
                    2. ¿Cuántos aproximadamente?
                  </legend>
                  <div className="grid grid-cols-3 gap-2.5">
                    {CANTIDAD_TATUAJES_OPCIONES.map((op) => {
                      const activo = cantidadTatuajes === op;
                      return (
                        <button
                          key={op}
                          type="button"
                          onClick={() => setCantidadTatuajes(op)}
                          className={`p-3 text-sm border rounded-[4px] transition-colors font-medium ${
                            activo
                              ? 'border-[#9E2A2B] bg-white text-[#181818] shadow-[0_8px_16px_rgba(158,42,43,0.16)]'
                              : 'border-[#181818]/20 bg-[#F4F1EA] text-[#55534D] hover:border-[#C87D55] hover:text-[#181818]'
                          }`}
                        >
                          {op}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              <fieldset className="space-y-2.5">
                <legend className="text-sm font-medium text-[#181818]">
                  {yaTatuado === 'Sí' ? '3.' : '2.'} ¿Tienes alguna modificación corporal?
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {MODIFICACIONES_OPCIONES.map((op) => {
                    const activo = modificaciones === op;
                    return (
                      <button
                        key={op}
                        type="button"
                        onClick={() => setModificaciones(op)}
                        className={`p-3 text-sm border rounded-[4px] transition-colors font-medium ${
                          activo
                            ? 'border-[#9E2A2B] bg-white text-[#181818] shadow-[0_8px_16px_rgba(158,42,43,0.16)]'
                            : 'border-[#181818]/20 bg-[#F4F1EA] text-[#55534D] hover:border-[#C87D55] hover:text-[#181818]'
                        }`}
                      >
                        {op}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="space-y-2.5">
                <legend className="text-sm font-medium text-[#181818]">
                  {yaTatuado === 'Sí' ? '4.' : '3.'} ¿Qué te interesa más para tu próximo tatuaje?
                </legend>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {ESTILO_INTERES_OPCIONES.map((op) => {
                    const activo = estiloInteres === op;
                    return (
                      <button
                        key={op}
                        type="button"
                        onClick={() => setEstiloInteres(op)}
                        className={`p-3 text-sm border rounded-[4px] transition-colors font-medium ${
                          activo
                            ? 'border-[#9E2A2B] bg-white text-[#181818] shadow-[0_8px_16px_rgba(158,42,43,0.16)]'
                            : 'border-[#181818]/20 bg-[#F4F1EA] text-[#55534D] hover:border-[#C87D55] hover:text-[#181818]'
                        }`}
                      >
                        {op}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>

            <div className="pt-5 border-t border-[#181818]/15 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
              <DinkyMotionButton
                type="button"
                disabled={guardandoFiltro}
                onClick={() => void handleGuardarFiltroDemografico(true)}
                className="px-5 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] hover:bg-white text-xs sm:text-sm font-medium text-[#181818] rounded-[4px] transition-colors whitespace-nowrap disabled:opacity-50"
              >
                Prefiero no responder
              </DinkyMotionButton>

              <DinkyMotionButton
                type="button"
                disabled={guardandoFiltro}
                onClick={() => void handleGuardarFiltroDemografico(false)}
                className="px-6 py-2.5 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-sm font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50"
              >
                {guardandoFiltro ? 'Guardando...' : 'Ver mi Cédula de Autor'}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </DinkyMotionButton>
            </div>
          </motion.section>
        ) : modo === 'descubrimiento_cedula' && resultadoDescubrimiento ? (
          <motion.section
            key="cedula-autor-publica"
            {...screenMotionProps}
            className="space-y-6"
          >
            {(() => {
              const correoLimpioCedula = correo.trim().toLowerCase();
              const sintesis = calcularSintesisPublica({ intento1, intento2 });
              const notasPreview = [
                sintesis ? `Síntesis figura: ${sintesis}` : '',
                intento1.trim() ? `Intento 1: ${intento1.trim()}` : '',
                intento2.trim() ? `Intento 2: ${intento2.trim()}` : '',
                categoriaVerbalizacion ? `Categoría: ${categoriaVerbalizacion}` : '',
              ]
                .filter(Boolean)
                .join('\n');
              const sesionCedulaPreview: Sesion = {
                ID_sesion: ritualGuardado?.sesionId || 'RITUAL',
                Cliente_ID: ritualGuardado?.clienteId || 'CLI-RITUAL',
                Correo_cliente: correoLimpioCedula,
                Fecha_sesión: fechaTentativa || new Date().toISOString().slice(0, 10),
                Bloque_I: bloqueI,
                Bloque_II: bloqueII,
                Bloque_III: bloqueIII,
                Bloque_IV: bloqueIV,
                Matiz_III: matizIII,
                Detalle_V: '',
                Origen_V: '',
                Transformación_V: '',
                Nombre_V: sintesis,
                Notas_sesión: notasPreview,
                Estilo: resultadoDescubrimiento.Estilo_recomendado,
                Tamaño: resultadoDescubrimiento.Tamaño_recomendado,
                Zona: piezasCita[0]?.Zona || zonaCuerpo || 'Por definir',
                Sesiones_estimadas: resultadoDescubrimiento.Sesiones_recomendadas,
                Nivel_detalle: '',
                Cover_up: '',
                Monto_acordado: '',
                Tipo_monto: '',
                Notas_pago: '',
                Presupuesto_cliente: rangoPresupuesto,
                Analisis_presupuesto: '',
                Estado: 'Pendiente',
                Arquetipo: resultadoDescubrimiento.Arquetipo,
                Consistencia: resultadoDescubrimiento.Consistencia,
                Estilo_recomendado: resultadoDescubrimiento.Estilo_recomendado,
                Tamaño_recomendado: resultadoDescubrimiento.Tamaño_recomendado,
                Sesiones_recomendadas: resultadoDescubrimiento.Sesiones_recomendadas,
                Presupuesto_estimado: resultadoDescubrimiento.Presupuesto_estimado,
                Frase_autor: resultadoDescubrimiento.Frase_autor,
                Codigo_cita: ritualGuardado?.codigoCita,
              };
              const clienteCedulaPreview: Cliente = {
                ID_cliente: ritualGuardado?.clienteId || 'CLI-RITUAL',
                Nombre: nombre.trim() || correoLimpioCedula,
                Correo: correoLimpioCedula,
                Teléfono: telefono.trim(),
                Nro_cedula: '',
                Edad: edadValida,
                Género: '',
                Canal_captacion: '',
                Alergias: '',
                Consentimiento: true,
                Timestamp_consentimiento: new Date().toISOString(),
                Tipo_cliente: 'Nuevo',
                Notas: '',
                Estilo_deseado: resultadoDescubrimiento.Estilo_recomendado,
                Color_deseado: '',
                Nivel_detalle_deseado: '',
                Imagen_referencia_url: '',
                Fecha_registro: new Date().toISOString(),
                Ya_tatuado: yaTatuado || undefined,
                Cantidad_tatuajes: yaTatuado === 'Sí' ? cantidadTatuajes || undefined : undefined,
                Modificaciones: modificaciones || undefined,
                Estilo_interes: estiloInteres || undefined,
              };
              return (
                <CedulaAutorCard
                  sesion={sesionCedulaPreview}
                  cliente={clienteCedulaPreview}
                />
              );
            })()}

            <div className="bg-[#232629]/95 text-[#F5F5F3] border border-[#6E7378] rounded-[4px] p-5 sm:p-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <DinkyMotionButton
                type="button"
                disabled={enviandoCorreoArquetipo}
                onClick={() => void handleSoloQueriaDescubrir()}
                className="px-5 py-3 border border-white/25 text-xs sm:text-sm font-medium text-[#F5F5F3] hover:bg-white/10 rounded-[4px] transition-colors whitespace-nowrap disabled:opacity-60"
              >
                Solo quería descubrir
              </DinkyMotionButton>

              <DinkyMotionButton
                type="button"
                onClick={handleAgendarConArquetipo}
                className="px-6 py-3 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-sm font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                Quiero agendar
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </DinkyMotionButton>
            </div>
          </motion.section>
        ) : (
          <motion.section
            key="cita-form"
            {...screenMotionProps}
            className="dinky-paper-sheet p-6 sm:p-8 space-y-8"
          >
            <BinderClip align="right" />
            <div className="border-b border-[#181818]/15 pb-5">
              <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-[#181818]">
                Solicitud de cita — DINKY Estudio de Tatuajes
              </h1>
              <p className="text-sm text-[#55534D] mt-1.5">
                Completa tus datos personales, información de bioseguridad y detalles de tu idea para coordinar tu sesión.
              </p>
            </div>

            {tieneDescubrimientoPreseleccionado && resultadoDescubrimiento && (
              <div className="p-5 dinky-paper-inset space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#E5E3DD] pb-3">
                  <div>
                    <div className="text-xs text-[#5C5B57]">
                      Arquetipo descubierto preseleccionado
                    </div>
                    <div className="text-base font-bold text-[#9E2A2B] mt-0.5">
                      {resultadoDescubrimiento.Arquetipo} ·{' '}
                      <span className="text-[#141413] font-medium text-sm">
                        {resultadoDescubrimiento.Estilo_recomendado}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      entrarABloqueRitual(1, true);
                    }}
                    className="text-xs font-medium text-[#5C5B57] hover:text-[#141413] self-start sm:self-auto whitespace-nowrap"
                  >
                    Modificar bloques
                  </button>
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <dt className="text-[#5C5B57]">Bloque I</dt>
                    <dd className="font-medium text-[#141413] mt-0.5">{bloqueI}</dd>
                  </div>
                  <div>
                    <dt className="text-[#5C5B57]">Bloque II</dt>
                    <dd className="font-medium text-[#141413] mt-0.5">{bloqueII}</dd>
                  </div>
                  <div>
                    <dt className="text-[#5C5B57]">Bloque III</dt>
                    <dd className="font-medium text-[#141413] mt-0.5">
                      {bloqueIII}
                      {matizIII ? ` (${matizIII})` : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#5C5B57]">Bloque IV</dt>
                    <dd className="font-medium text-[#141413] mt-0.5">{bloqueIV}</dd>
                  </div>
                </dl>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#55534D]">
                <span className="font-heading uppercase tracking-wider font-semibold text-[#181818]">
                  Sección {pasoCita} de 3 · {TITULOS_PASO_CITA[pasoCita]}
                </span>
                <span className="font-mono tabular-nums">
                  {Math.round((pasoCita / 3) * 100)}%
                </span>
              </div>
              <div
                className="w-full h-1.5 bg-[#181818]/15 rounded-full overflow-hidden"
                aria-hidden="true"
              >
                <div
                  className="h-full bg-[#9E2A2B] transition-all duration-300"
                  style={{ width: `${(pasoCita / 3) * 100}%` }}
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as const).map((num) => (
                  <button
                    key={num}
                    type="button"
                    disabled={num > pasoCita && !(resumenRecurrente && num === 2)}
                    onClick={() => {
                      if (num < pasoCita || (resumenRecurrente && num === 2)) {
                        setError(null);
                        setPasoCita(num);
                      }
                    }}
                    className={`py-2 px-2 text-[11px] font-heading uppercase tracking-wider rounded-[3px] border text-center truncate transition-colors ${
                      num === pasoCita
                        ? 'border-[#9E2A2B] bg-[#9E2A2B] text-[#F5F5F3] font-semibold'
                        : num < pasoCita
                          ? 'border-[#181818]/25 bg-[#F4F1EA] text-[#181818] hover:bg-white cursor-pointer'
                          : 'border-[#181818]/10 bg-transparent text-[#55534D]/60 cursor-default'
                    }`}
                  >
                    {num}. {TITULOS_PASO_CITA[num]}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#55534D]">
                <span>
                  {borradorRetomado
                    ? 'Solicitud retomada. Tu avance se guarda automáticamente en este navegador.'
                    : 'Reserva rápida en 3 pasos. Bioseguridad, cédula, consentimiento y firma se completan en consulta.'}
                </span>
                {(borradorDisponible || borradorRetomado) && (
                  <button
                    type="button"
                    onClick={() => descartarBorradorCita(true)}
                    className="font-medium text-[#55534D] hover:text-[#9E2A2B] underline underline-offset-4 whitespace-nowrap"
                  >
                    Descartar
                  </button>
                )}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {pasoCita === 1 && (() => {
                const itemsConocidos: Array<{
                  clave: CampoPersonalConocido;
                  etiqueta: string;
                  valor: string;
                }> = [];
                if (camposConocidosRecurrente.nombre && nombre.trim()) {
                  itemsConocidos.push({
                    clave: 'nombre',
                    etiqueta: 'Nombre',
                    valor: nombre.trim(),
                  });
                }
                if (camposConocidosRecurrente.correo && correo.trim()) {
                  itemsConocidos.push({
                    clave: 'correo',
                    etiqueta: 'Correo',
                    valor: correo.trim(),
                  });
                }
                if (camposConocidosRecurrente.telefono && telefono.trim()) {
                  itemsConocidos.push({
                    clave: 'telefono',
                    etiqueta: 'Teléfono',
                    valor: telefono.trim(),
                  });
                }
                if (camposConocidosRecurrente.mayorDeEdad && mayorDeEdad) {
                  itemsConocidos.push({
                    clave: 'mayorDeEdad',
                    etiqueta: 'Mayor de 18',
                    valor: mayorDeEdad,
                  });
                }
                if (camposConocidosRecurrente.edad && edad.trim()) {
                  itemsConocidos.push({
                    clave: 'edad',
                    etiqueta: 'Edad',
                    valor: `${edad.trim()} años`,
                  });
                }
                const hayCamposConocidos = Boolean(
                  resumenRecurrente && itemsConocidos.length > 0,
                );
                const ocultarConocido = (clave: CampoPersonalConocido) =>
                  hayCamposConocidos &&
                  !editarDatosConocidos &&
                  itemsConocidos.some((item) => item.clave === clave);

                return (
                <div className="space-y-4">
                  <h2 className="font-heading text-base font-semibold uppercase tracking-wider text-[#181818] border-b border-[#181818]/15 pb-2">
                    Sección 1: Datos de contacto
                  </h2>

                  {hayCamposConocidos && (
                    <div className="p-4 dinky-paper-inset rounded-[4px] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-semibold text-[#181818]">
                          Datos conocidos prellenados desde tu ficha
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setEditarDatosConocidos((prev) => !prev)
                          }
                          className="text-xs font-medium text-[#9E2A2B] hover:underline underline-offset-4 whitespace-nowrap"
                        >
                          {editarDatosConocidos
                            ? 'Ocultar datos conocidos'
                            : 'Editar datos'}
                        </button>
                      </div>
                      {!editarDatosConocidos && (
                        <>
                          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                            {itemsConocidos.map((item) => (
                              <div key={item.clave} className="min-w-0">
                                <dt className="text-[#55534D]">{item.etiqueta}</dt>
                                <dd className="font-medium text-[#181818] break-words">
                                  {item.valor}
                                </dd>
                              </div>
                            ))}
                          </dl>
                          <p className="text-[11px] text-[#55534D]">
                            {itemsConocidos.length < 5
                              ? 'Completa solo los campos faltantes abajo para continuar.'
                              : 'Todos tus datos de contacto están listos. Pulsa Siguiente.'}
                          </p>
                        </>
                      )}
                    </div>
                  )}

                  {!ocultarConocido('nombre') && (
                  <div>
                    <label className="block text-sm font-medium text-[#181818] mb-1.5">
                      1. Nombre completo *
                    </label>
                    <input
                      type="text"
                      required
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  )}

                  {!ocultarConocido('correo') && (
                  <div>
                    <label className="block text-sm font-medium text-[#181818] mb-1.5">
                      2. Correo electrónico *
                    </label>
                    <input
                      type="email"
                      required
                      value={correo}
                      onChange={(e) => setCorreo(e.target.value)}
                      className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  )}

                  {!ocultarConocido('telefono') && (
                  <div>
                    <label className="block text-sm font-medium text-[#181818] mb-1.5">
                      3. Teléfono / WhatsApp *
                    </label>
                    <TelefonoInput
                      required
                      value={telefono}
                      onChange={setTelefono}
                      inputClassName="px-3 py-2.5 text-sm"
                    />
                  </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    {!ocultarConocido('mayorDeEdad') && (
                    <fieldset>
                      <legend className="block text-sm font-medium text-[#181818] mb-2">
                        4. ¿Eres mayor de 18 años? *
                      </legend>
                      <div className="flex flex-wrap gap-3">
                        {SI_NO_OPCIONES.map((op) => (
                          <label
                            key={op}
                            className={`px-4 py-2 border rounded-[4px] text-sm cursor-pointer transition-colors flex items-center gap-2 ${
                              mayorDeEdad === op
                                ? 'border-[#181818] bg-[#E6DEC8] font-medium text-[#181818]'
                                : 'border-[#181818]/20 bg-[#F4F1EA] text-[#55534D] hover:border-[#181818]/50'
                            }`}
                          >
                            <input
                              type="radio"
                              name="mayorDeEdad"
                              value={op}
                              checked={mayorDeEdad === op}
                              onChange={(e) => setMayorDeEdad(e.target.value)}
                              className="accent-[#9E2A2B]"
                            />
                            <span>{op}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    )}

                    {!ocultarConocido('edad') && (
                    <div>
                      <label className="block text-sm font-medium text-[#181818] mb-1.5">
                        5. Edad *
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={130}
                        required
                        value={edad}
                        onChange={(e) => setEdad(e.target.value)}
                        className="dinky-input-paper w-full px-3.5 py-2.5 text-sm font-mono tabular-nums"
                      />
                    </div>
                    )}
                  </div>

                  {requiereTutor && (
                    <div
                      role="status"
                      className="p-3.5 bg-[#FFFBEB] border border-[#D97706] rounded-[4px] text-xs text-[#92400E]"
                    >
                      Si eres menor de edad, los datos, foto de cédula y firma del representante legal se completarán presencialmente el día de la consulta.
                    </div>
                  )}
                </div>
                );
              })()}

              {pasoCita === 2 && (
                <div className="space-y-5">
                  <h2 className="font-heading text-base font-semibold uppercase tracking-wider text-[#181818] border-b border-[#181818]/15 pb-2">
                    Sección 2: Pre-cita
                  </h2>

                  {(resumenRecurrente || tieneDescubrimientoPreseleccionado) && (
                    <div className="p-3.5 dinky-paper-inset rounded-[4px] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#181818]">
                        Contacto listo: <strong>{nombre}</strong> · {correo}
                        {telefono.trim() ? ` · ${formatearTelefono(telefono)}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPasoCita(1)}
                        className="text-[#9E2A2B] font-medium hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        Editar contacto
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[#181818] mb-1.5">
                        Fecha tentativa de la sesión *
                      </label>
                      <input
                        type="date"
                        required
                        value={fechaTentativa}
                        onChange={(e) => setFechaTentativa(e.target.value)}
                        className="dinky-input-paper w-full px-3.5 py-2.5 text-sm font-mono tabular-nums"
                      />
                    </div>

                    <ZonaSelectField
                      value={piezasCita[0]?.Zona ?? zonaCuerpo}
                      onChange={(nuevoValor) => {
                        setZonaCuerpo(nuevoValor);
                        setPiezasCita((prev) =>
                          prev.length > 0
                            ? [{ ...prev[0], Zona: nuevoValor }, ...prev.slice(1)]
                            : [{ ...crearPiezaDraftVacia(), Zona: nuevoValor }],
                        );
                      }}
                      label="Zona del cuerpo *"
                      required
                      labelClassName="block text-sm font-medium text-[#181818] mb-1.5"
                      selectClassName="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                      inputClassName="dinky-input-paper w-full px-3.5 py-2.5 text-sm mt-2"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#181818] mb-1.5">
                      Cuéntame tu idea en una frase *
                    </label>
                    <input
                      type="text"
                      required
                      value={ideaFrase}
                      onChange={(e) => setIdeaFrase(e.target.value)}
                      placeholder="Ej. Una polilla minimalista en línea fina en el antebrazo"
                      className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <p className="text-[11px] text-[#55534D]">
                    Estilo, color, nivel de detalle, referencias y observaciones los conversamos y registramos el día de tu consulta.
                  </p>
                </div>
              )}

              {pasoCita === 3 && (
                <div className="space-y-5">
                  <div className="border-b border-[#181818]/15 pb-2">
                    <h2 className="font-heading text-base font-semibold uppercase tracking-wider text-[#181818]">
                      Sección 3: Presupuesto
                    </h2>
                    <p className="text-xs text-[#55534D] mt-1">
                      ¿Cuánto tienes pensado invertir en tu sesión? *
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {RANGOS_PRESUPUESTO_OPCIONES.map((op) => {
                      const seleccionado = rangoPresupuesto === op;
                      return (
                        <DinkyMotionButton
                          key={op}
                          type="button"
                          onClick={() => {
                            setRangoPresupuesto(op);
                            setError(null);
                          }}
                          className={`p-4 text-left border rounded-[4px] transition-colors ${
                            seleccionado
                              ? 'border-[#9E2A2B] bg-white text-[#181818] shadow-[0_8px_18px_rgba(158,42,43,0.16)]'
                              : 'border-[#181818]/20 bg-[#F4F1EA] text-[#55534D] hover:border-[#C87D55] hover:text-[#181818]'
                          }`}
                        >
                          <div className="font-semibold text-sm font-mono tabular-nums text-[#181818]">
                            {op}
                          </div>
                        </DinkyMotionButton>
                      );
                    })}
                  </div>

                  <div className="p-4 dinky-paper-inset rounded-[4px] space-y-2 text-xs">
                    <div className="font-heading uppercase tracking-wider font-semibold text-[#181818]">
                      Resumen rápido de tu solicitud
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <dt className="text-[#55534D]">Contacto</dt>
                        <dd className="font-medium text-[#181818]">
                          {nombre} · {formatearTelefono(telefono)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#55534D]">Fecha y zona</dt>
                        <dd className="font-medium text-[#181818]">
                          {fechaTentativa} · {piezasCita[0]?.Zona || zonaCuerpo}
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-[#55534D]">Idea</dt>
                        <dd className="font-medium text-[#181818]">{ideaFrase}</dd>
                      </div>
                    </dl>
                    <p className="text-[11px] text-[#55534D] pt-1 border-t border-[#181818]/10">
                      Bioseguridad, consentimiento legal, foto de cédula y firma digital se completarán presencialmente el día de tu cita.
                    </p>
                  </div>
                </div>
              )}

              {error && (
                <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[#181818]/15">
                {pasoCita > 1 ? (
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setError(null);
                      setPasoCita((prev) => (prev - 1) as PasoCitaNumero);
                    }}
                    className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Atrás
                  </DinkyMotionButton>
                ) : tieneDescubrimientoPreseleccionado ? (
                  <DinkyMotionButton
                    type="button"
                    onClick={() => {
                      setError(null);
                      setModo('descubrimiento_cedula');
                    }}
                    className="px-4 py-2.5 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Volver a mi Cédula
                  </DinkyMotionButton>
                ) : (
                  <div />
                )}

                {pasoCita < 3 ? (
                  <DinkyMotionButton
                    type="button"
                    onClick={handleSiguientePasoCita}
                    className="px-6 py-2.5 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    Siguiente
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </DinkyMotionButton>
                ) : (
                  <DinkyMotionButton
                    type="submit"
                    disabled={enviando}
                    className="px-6 py-3 bg-[#9E2A2B] text-[#F5F5F3] text-sm font-semibold rounded-[4px] hover:bg-[#822223] disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                  >
                    {enviando ? 'Enviando solicitud...' : 'Enviar solicitud'}
                  </DinkyMotionButton>
                )}
              </div>
            </form>

            <ConsentimientoTutorModal
              abierto={modalTutorAbierto}
              nombreMenor={nombre}
              datosIniciales={tutorConsentimiento}
              onCerrar={() => setModalTutorAbierto(false)}
              onConfirmar={(datos) => {
                setTutorConsentimiento(datos);
                setModalTutorAbierto(false);
                setError(null);
              }}
            />
          </motion.section>
        )}
        </AnimatePresence>

        {modalSalirRitualAbierto && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="salir-ritual-titulo"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#141517]/75 backdrop-blur-sm p-4"
          >
            <div className="dinky-paper-sheet max-w-md w-full p-6 space-y-4">
              <BinderClip align="right" />
              <h2
                id="salir-ritual-titulo"
                className="font-heading text-base font-semibold uppercase tracking-wide text-[#181818]"
              >
                ¿Salir del ritual? Perderás las respuestas que ya elegiste.
              </h2>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <DinkyMotionButton
                  type="button"
                  onClick={() => setModalSalirRitualAbierto(false)}
                  className="px-4 py-2 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                >
                  Cancelar
                </DinkyMotionButton>
                <DinkyMotionButton
                  type="button"
                  onClick={confirmarSalirRitual}
                  className="px-4 py-2 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap"
                >
                  Salir
                </DinkyMotionButton>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
};
