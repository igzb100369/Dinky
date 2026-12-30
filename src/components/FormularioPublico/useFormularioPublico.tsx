import React, { useEffect, useRef, useState } from 'react';
import { BRAND_CONFIG } from '../../config/marca';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarSearch,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Image as ImageIcon,
  Mail,
  MessageCircle,
  Plus,
  RefreshCw,
  Share2,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  calcularDiagnosticoPiezas,
  type DiagnosticoCalculado,
  obtenerPerfilArquetipo,
} from '../../engine/archetypeEngine';
import {
  actualizarDatosClienteRecurrentePublico,
  calcularDiagnosticoPublico,
  enviarFormularioPublico,
  type EntradaGuardarCapturaInvitado,
  guardarArquetipoPendienteSinCita,
  guardarCapturaInvitado,
  guardarFiltroDemograficoCliente,
  obtenerPerfilEstudio,
  obtenerPerfilInvitacionPublico,
  type ResumenClienteRecurrente,
  verificarCorreoRegistradoPublico,
  verificarIdentidadClienteRecurrentePublico,
} from '../../services/dinkyDb';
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
  type PerfilEstudio,
  type PerfilInvitacion,
  type PiezaSesion,
  RANGOS_PRESUPUESTO_OPCIONES,
  SI_NO_NO_SE_OPCIONES,
  SI_NO_OPCIONES,
  TAMANO_IDEAL_OPCIONES,
  YA_TATUADO_OPCIONES,
} from '../../types/dinky';
import dinkyMesaInicio from '../../assets/images/dinky_mesa_inicio_1797789205828.jpg';
import {
  ArquetipoIlustracion,
  CartaRitualOpcion,
  CartaRitualVisual,
} from '../../utils/cartasVisuales';
import { analizarPresupuestoCliente } from '../../utils/presupuestoAnalisis';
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
} from '../../utils/narrativaRitual';
import {
  calcularCalidadResultadoRitual,
  calcularSintesisPublica,
  esRespuestaIndefinida,
} from '../../utils/verbalizacion';
import {
  evaluarSesionDiagnosticaQ2,
  MENSAJE_SESION_DIAGNOSTICA_Q2,
} from '../../utils/diagnosticoSesionRegla';
import {
  desbloquearAudioInteraccion,
  habilitarAudioRitual,
  reproducirEfecto,
  reproducirNotificacionSonora,
} from '../../utils/audioRitual';
import {
  construirUrlInvitacion,
  esUrlEnModoInvitado,
  leerCodigoInvitacionUrl,
} from '../../utils/invitacionUrl';
import {
  BotDonationRequiredError,
  type BotDonationRequiredInfo,
} from '../../utils/botProtection';
import { AdSensePlaceholder } from '../AdSensePlaceholder';
import { CartaCeroOverlay } from '../CartaCeroOverlay';
import { CitaQrCard } from '../CitaQrCard';
import { ClientTopBar } from '../ClientTopBar';
import {
  ConsentimientoTutorModal,
  DatosTutorMenor,
} from '../ConsentimientoTutorModal';
import { ConsultaServiciosView } from '../ConsultaServiciosView';
import {
  normalizarNombreCompleto,
  separarNombreCompleto,
  unirNombreCompleto,
} from '../../utils/nombreCliente';
import {
  formatearTelefono,
  MENSAJE_ERROR_TELEFONO,
  normalizarTelefono,
} from '../../utils/telefono';
import { BinderClip, DinkyMotionButton } from '../DinkyMotifs';
import { TelefonoInput } from '../TelefonoInput';
import { MiCitaView } from '../MiCitaView';
import { EscenaRitualId, RitualEscenaLayer } from '../RitualEscenaLayer';
import { TamanoSelectField } from '../TamanoSelectField';
import { ZonaSelectField } from '../ZonaSelectField';
import {
  construirEnlaceMailtoExport,
  construirPaqueteInvitacion,
  descargarArchivoExportInvitacion,
  formatearMensajeExportInvitacion,
  generarIdEnvioInvitacion,
  type PaqueteInvitacionDinky,
} from '../../utils/invitacionExport';

import { TatuadorBannerCard } from '../TatuadorBannerCard';
import {
  construirWhatsAppAutoMensajeCliente,
  construirWhatsAppCedulaSoloArquetipo,
  construirWhatsAppResumenCortoArtista,
  descargarOCompartirImagen,
  FORMATOS_CEDULA_IMAGEN,
  type FormatoCedulaImagen,
  generarImagenEstadoWhatsApp,
  generarImagenHoja1Arquetipo,
  generarImagenHoja2Registro,
  LISTA_FORMATOS_CEDULA,
} from '../../utils/cedulaImagen';
import { DinkyLogo } from '../DinkyLogo';

import {
  esErrorPermisoCliente,
  formatearMensajeErrorPublico,
  ModoPublico,
  PiezaDraftPublica,
  TITULOS_PASO_CITA,
  crearPiezaDraftVacia,
  MENSAJE_DESPEDIDA_ARQUETIPO,
  NumeroBloqueRitual,
  normalizarNumeroBloque,
  obtenerOpcionesBaseBloque,
  barajarOpcionesBloque,
  crearOrdenInicialBloques,
  FormularioPublicoViewProps,
  leerParametrosMiCitaUrl,
  leerPromoSlugUrl,
  limpiarParametrosUrl,
  RITUAL_COMPLETADO_STORAGE_KEY,
  leerRitualCompletadoLocal,
  marcarRitualCompletadoLocal,
  BORRADOR_CITA_STORAGE_KEY_PREFIX,
  BORRADOR_CITA_LEGACY_KEY,
  ENVIO_ACTIVO_STORAGE_KEY_PREFIX,
  BORRADOR_CITA_TTL_MS,
  obtenerClaveBorrador,
  obtenerClaveEnvioActivo,
  leerIdEnvioActivoLocal,
  guardarIdEnvioActivoLocal,
  limpiarIdEnvioActivoLocal,
  obtenerOCrearIdEnvioActivo,
  PasoCitaNumero,
  CampoPersonalConocido,
  BorradorCitaLocal,
  MODOS_RETOMABLES,
  leerBorradorCitaLocal,
  guardarBorradorCitaLocal,
  limpiarBorradorCitaLocal,
  esArquetipoAnteriorValido,
  describirProgresoBorrador,
} from './helpers';

export function useFormularioPublico({
  onIrAAccesoTatuador,
  invitacionCodigoInicial = '',
  esModoInvitado = false,
}: FormularioPublicoViewProps) {
  const reducedMotion = useReducedMotion();
  const invitacionCodigo = (
    invitacionCodigoInicial || leerCodigoInvitacionUrl()
  ).trim();
  const enModoInvitado = Boolean(
    esModoInvitado || esUrlEnModoInvitado() || invitacionCodigo,
  );
  const [invitacionPerfil, setInvitacionPerfil] =
    useState<PerfilInvitacion | null>(null);
  const [invitacionEstado, setInvitacionEstado] = useState<
    'ninguna' | 'cargando' | 'activa' | 'inactiva'
  >(() => (invitacionCodigo ? 'cargando' : 'ninguna'));
  const [perfilEstudioPublico, setPerfilEstudioPublico] =
    useState<PerfilEstudio | null>(null);
  const invitacionActivaCodigo =
    invitacionEstado === 'activa' && invitacionPerfil
      ? invitacionPerfil.Codigo
      : '';
  const invitacionActivaArtistaId =
    invitacionEstado === 'activa' && invitacionPerfil
      ? invitacionPerfil.Artista_ID
      : '';

  useEffect(() => {
    let cancelado = false;
    void obtenerPerfilEstudio()
      .then((perfil) => {
        if (!cancelado) setPerfilEstudioPublico(perfil);
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, []);

  // Destino estricto del tatuador que comparte el enlace (o estudio si es enlace general)
  const esInvitacionArtistaIndividual = Boolean(invitacionPerfil?.Artista_ID);
  const whatsappArtistaDestino = (
    invitacionPerfil?.WhatsApp_publico?.trim() ||
    (!esInvitacionArtistaIndividual
      ? perfilEstudioPublico?.whatsapp?.trim() ||
        perfilEstudioPublico?.telefono?.trim() ||
        ''
      : '')
  ).trim();
  const correoArtistaDestino = (
    invitacionPerfil?.Correo_publico?.trim() ||
    (!esInvitacionArtistaIndividual
      ? perfilEstudioPublico?.correo?.trim() || ''
      : '')
  ).trim();
  const nombreArtistaDestino = (
    invitacionPerfil?.Nombre_publico?.trim() ||
    perfilEstudioPublico?.nombreTatuador?.trim() ||
    BRAND_CONFIG.nombreEstudio
  ).trim();
  const instagramArtistaDestino = (
    invitacionPerfil?.Instagram?.trim() ||
    (!esInvitacionArtistaIndividual ? perfilEstudioPublico?.instagram?.trim() || '' : '')
  ).trim();
  const ubicacionArtistaDestino = (
    invitacionPerfil?.Ubicacion_publica?.trim() ||
    perfilEstudioPublico?.direccion?.trim() ||
    ''
  ).trim();
  const portafolioArtistaDestino = (invitacionPerfil?.Portafolio_url?.trim() || '').trim();
  const horariosArtistaDestino =
    invitacionPerfil?.Hora_inicio && invitacionPerfil?.Hora_fin
      ? `${invitacionPerfil.Hora_inicio}–${invitacionPerfil.Hora_fin}`
      : perfilEstudioPublico?.horarios?.trim() || '';
  const modalidadesArtistaDestino = invitacionPerfil?.Modalidades_servicio ?? [];
  const condicionesArtistaDestino = (invitacionPerfil?.Condiciones_publicas?.trim() || '').trim();
  const construirUrlConsultaCita = (sesionId?: string, codigo?: string): string => {
    if (typeof window === 'undefined' || !sesionId || !codigo) return '';
    const base = `${window.location.origin}${window.location.pathname}`;
    const q = new URLSearchParams({ vista: 'mi_cita', sesion: sesionId, codigo });
    return `${base}?${q.toString()}`;
  };
  const construirUrlAgendaActual = (): string => {
    if (typeof window === 'undefined') return '';
    return invitacionActivaCodigo
      ? construirUrlInvitacion(invitacionActivaCodigo)
      : `${window.location.origin}${window.location.pathname}`;
  };

  useEffect(() => {
    if (!invitacionCodigo) {
      setInvitacionPerfil(null);
      setInvitacionEstado('ninguna');
      return;
    }
    let cancelado = false;
    setInvitacionEstado('cargando');
    void obtenerPerfilInvitacionPublico(invitacionCodigo).then((perfil) => {
      if (cancelado) return;
      if (perfil && perfil.Activo) {
        setInvitacionPerfil(perfil);
        setInvitacionEstado('activa');
      } else {
        setInvitacionPerfil(perfil);
        setInvitacionEstado('inactiva');
      }
    });
    return () => {
      cancelado = true;
    };
  }, [invitacionCodigo]);

  const [promoSlugInicial, setPromoSlugInicial] = useState<string>(() =>
    leerPromoSlugUrl(),
  );
  const [modo, setModo] = useState<ModoPublico>(() => {
    if (leerParametrosMiCitaUrl().abrirMiCita) return 'mi_cita';
    if (leerPromoSlugUrl()) return 'consulta_servicios';
    return 'portada';
  });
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
  const [estiloInteresOtro, setEstiloInteresOtro] = useState('');
  const [tamanoIdeal, setTamanoIdeal] = useState('');
  const [cartaMazoActiva, setCartaMazoActiva] = useState<1 | 2 | 3 | 4>(2);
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
  const [honeypot, setHoneypot] = useState('');
  const [donacionAntiBot, setDonacionAntiBot] =
    useState<BotDonationRequiredInfo | null>(null);
  const formLoadedAtRef = useRef<number>(Date.now());
  useEffect(() => {
    if (modo === 'cita') {
      formLoadedAtRef.current = Date.now();
    }
  }, [modo]);
  const [confirmacion, setConfirmacion] = useState<{
    nombre: string;
    clienteExistente: boolean;
    codigoCita: string;
    sesionId: string;
    guardadoDirecto?: boolean;
    paqueteExport?: PaqueteInvitacionDinky;
  } | null>(null);
  const [modoExportRitual, setModoExportRitual] = useState(false);
  const [idEnvioActual, setIdEnvioActual] = useState(() =>
    leerIdEnvioActivoLocal(invitacionCodigo),
  );
  const hitosSincronizadosRef = useRef<Set<string>>(new Set());
  const [whatsappRitualEnviado, setWhatsappRitualEnviado] = useState(false);
  const [whatsappCitaEnviado, setWhatsappCitaEnviado] = useState(false);
  const [resumenCopiado, setResumenCopiado] = useState(false);
  const [codigoSoloCopiado, setCodigoSoloCopiado] = useState(false);
  const [codigoCopiado, setCodigoCopiado] = useState(false);
  const [sesionIdCopiado, setSesionIdCopiado] = useState(false);
  const [generandoImagen, setGenerandoImagen] = useState<
    'hoja1' | 'hoja2' | 'ambas' | 'estado_wa' | null
  >(null);
  const [avisoImagen, setAvisoImagen] = useState<string | null>(null);
  const [formatoCedulaImagen, setFormatoCedulaImagen] =
    useState<FormatoCedulaImagen>('historia');
  const [vistaPreviaPapiro, setVistaPreviaPapiro] = useState<{
    url: string;
    formato: FormatoCedulaImagen;
    tipo: 'hoja1' | 'hoja2';
  } | null>(null);
  const [generandoVistaPrevia, setGenerandoVistaPrevia] = useState(false);

  useEffect(() => {
    return () => {
      if (vistaPreviaPapiro?.url) {
        URL.revokeObjectURL(vistaPreviaPapiro.url);
      }
    };
  }, [vistaPreviaPapiro]);

  const construirDatosImagenActual = (
    paquete: PaqueteInvitacionDinky,
    formatoUso: FormatoCedulaImagen,
    codigoCita?: string,
  ) => ({
    paquete,
    nombreArtista: nombreArtistaDestino,
    nombreEstudio:
      invitacionPerfil?.Nombre_estudio ||
      perfilEstudioPublico?.nombreTatuador ||
      BRAND_CONFIG.nombreEstudio,
    instagram: instagramArtistaDestino,
    whatsapp: whatsappArtistaDestino,
    telefono:
      (!esInvitacionArtistaIndividual
        ? perfilEstudioPublico?.telefono
        : '') || '',
    correo: correoArtistaDestino,
    ubicacion: ubicacionArtistaDestino,
    portafolioUrl: portafolioArtistaDestino,
    horarios: horariosArtistaDestino,
    codigoCita: codigoCita || undefined,
    formato: formatoUso,
    condicionesPersonalizadas: condicionesArtistaDestino,
    modalidadesServicio: modalidadesArtistaDestino,
  });

  const handleVerVistaPreviaPapiro = async (
    paquete: PaqueteInvitacionDinky,
    tipo: 'hoja1' | 'hoja2',
    codigoCita?: string,
    formatoOverride?: FormatoCedulaImagen,
  ) => {
    const formatoUso = formatoOverride || formatoCedulaImagen;
    setGenerandoVistaPrevia(true);
    setAvisoImagen(null);
    desbloquearAudioInteraccion();
    reproducirEfecto('papyrus-write', { forzar: true });
    try {
      await document.fonts?.ready?.catch(() => {});
      const datos = construirDatosImagenActual(paquete, formatoUso, codigoCita);
      const blob =
        tipo === 'hoja1'
          ? await generarImagenHoja1Arquetipo(datos)
          : await generarImagenHoja2Registro(datos);
      const url = URL.createObjectURL(blob);
      setVistaPreviaPapiro({ url, formato: formatoUso, tipo });
    } catch {
      setAvisoImagen('No se pudo generar la vista previa en este dispositivo.');
    } finally {
      setGenerandoVistaPrevia(false);
    }
  };

  const handleCompartirEstadoWhatsApp = async (
    paquete: PaqueteInvitacionDinky,
    codigoCita?: string,
  ) => {
    setGenerandoImagen('estado_wa');
    setAvisoImagen(null);
    desbloquearAudioInteraccion();
    reproducirEfecto('papyrus-write', { forzar: true });
    try {
      await document.fonts?.ready?.catch(() => {});
      const datos = construirDatosImagenActual(paquete, 'historia', codigoCita);
      const slug = (paquete.idEnvio || paquete.cliente.nombre || BRAND_CONFIG.slugInvitacion)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .slice(0, 32);
      const blobWa = await generarImagenEstadoWhatsApp(datos);
      setVistaPreviaPapiro({
        url: URL.createObjectURL(blobWa),
        formato: 'historia',
        tipo: 'hoja1',
      });
      const arqNombre = paquete.diagnostico?.arquetipo || BRAND_CONFIG.nombreCorto;
      const resultado = await descargarOCompartirImagen(
        blobWa,
        `${BRAND_CONFIG.prefijoArchivo}-EstadoWA-${slug}.jpg`,
        `Mi arquetipo ${BRAND_CONFIG.nombreCorto} · ${arqNombre}`,
        `Mi arquetipo revelado en ${BRAND_CONFIG.nombreCorto}: ${arqNombre}`,
      );
      setAvisoImagen(
        resultado === 'compartido'
          ? 'Imagen 1080×1920 nítida enviada al menú para publicar en tu Estado de WhatsApp.'
          : 'Imagen 1080×1920 optimizada guardada. Súbela directo a tu Estado de WhatsApp para conservar toda su nitidez.',
      );
    } catch {
      setAvisoImagen('No se pudo preparar la imagen para WhatsApp en este dispositivo.');
    } finally {
      setGenerandoImagen(null);
    }
  };

  const handleDescargarHojaCedula = async (
    paquete: PaqueteInvitacionDinky,
    tipo: 'hoja1' | 'hoja2' | 'ambas',
    codigoCita?: string,
    formatoOverride?: FormatoCedulaImagen,
  ) => {
    const formatoUso = formatoOverride || formatoCedulaImagen;
    const sufijo = FORMATOS_CEDULA_IMAGEN[formatoUso].sufijoArchivo;
    setGenerandoImagen(tipo);
    setAvisoImagen(null);
    desbloquearAudioInteraccion();
    reproducirEfecto(tipo === 'hoja2' ? 'wax-seal' : 'papyrus-write', { forzar: true });
    try {
      await document.fonts?.ready?.catch(() => {});
      const datos = construirDatosImagenActual(paquete, formatoUso, codigoCita);
      const slug = (paquete.idEnvio || paquete.cliente.nombre || BRAND_CONFIG.slugInvitacion)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .slice(0, 32);
      if (tipo === 'hoja1' || tipo === 'ambas') {
        const b1 = await generarImagenHoja1Arquetipo(datos);
        setVistaPreviaPapiro({
          url: URL.createObjectURL(b1),
          formato: formatoUso,
          tipo: 'hoja1',
        });
        await descargarOCompartirImagen(
          b1,
          `${BRAND_CONFIG.prefijoArchivo}-Arquetipo-${slug}-${sufijo}.png`,
          `Cédula de Arquetipo · ${BRAND_CONFIG.nombreCorto}`,
        );
      }
      if (tipo === 'hoja2' || tipo === 'ambas') {
        const b2 = await generarImagenHoja2Registro(datos);
        if (tipo === 'hoja2') {
          setVistaPreviaPapiro({
            url: URL.createObjectURL(b2),
            formato: formatoUso,
            tipo: 'hoja2',
          });
        }
        await descargarOCompartirImagen(
          b2,
          `${BRAND_CONFIG.prefijoArchivo}-Registro-${slug}-${sufijo}.png`,
          `Registro Histórico · ${BRAND_CONFIG.nombreCorto}`,
        );
      }
      setAvisoImagen(
        tipo === 'ambas'
          ? 'Tu cédula completa y comprobante están listos en imagen. Puedes adjuntarlos en tu chat de WhatsApp.'
          : tipo === 'hoja1'
            ? 'Tu lámina de arquetipo está lista en imagen.'
            : 'Tu comprobante de registro está listo en imagen.',
      );
    } catch {
      setAvisoImagen('No se pudo generar la imagen en este dispositivo.');
    } finally {
      setGenerandoImagen(null);
    }
  };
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
    useState<BorradorCitaLocal | null>(() =>
      leerBorradorCitaLocal(invitacionCodigo),
    );
  const [borradorRetomado, setBorradorRetomado] = useState(false);
  const [camposConocidosRecurrente, setCamposConocidosRecurrente] = useState<
    Partial<Record<CampoPersonalConocido, boolean>>
  >({});
  const [editarDatosConocidos, setEditarDatosConocidos] = useState(false);

  useEffect(() => {
    setBorradorDisponible(leerBorradorCitaLocal(invitacionCodigo));
    const existente = leerIdEnvioActivoLocal(invitacionCodigo);
    if (existente) {
      setIdEnvioActual(existente);
    }
    hitosSincronizadosRef.current.clear();
  }, [invitacionCodigo]);

  useEffect(() => {
    if (!MODOS_RETOMABLES.includes(modo) || confirmacion) return;
    const hayContenido = Boolean(
      bloqueI ||
        bloqueII ||
        bloqueIII ||
        bloqueIV ||
        intento1.trim() ||
        intento2.trim() ||
        categoriaVerbalizacion ||
        nombrePilaRitual.trim() ||
        apellidoRitual.trim() ||
        yaTatuado ||
        cantidadTatuajes ||
        modificaciones ||
        estiloInteres ||
        estiloInteresOtro.trim() ||
        tamanoIdeal ||
        resultadoDescubrimiento ||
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
        modoGuardado: modo,
        pasoBloque,
        pasoVerbalizacion,
        bloqueI,
        bloqueII,
        bloqueIII,
        matizIII,
        bloqueIV,
        intento1,
        intento2,
        categoriaVerbalizacion,
        origenesBloques,
        nombrePilaRitual,
        apellidoRitual,
        yaTatuado,
        cantidadTatuajes,
        modificaciones,
        estiloInteres,
        estiloInteresOtro,
        tamanoIdeal,
        resultadoDescubrimiento,
        calidadResultadoRitual,
        ritualGuardado,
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
        idEnvio: idEnvioActual || undefined,
        whatsappRitualEnviado,
        guardadoEn: new Date().toISOString(),
      };
      guardarBorradorCitaLocal(borrador, invitacionCodigo);
      setBorradorDisponible(borrador);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [
    invitacionCodigo,
    modo,
    confirmacion,
    pasoBloque,
    pasoVerbalizacion,
    bloqueI,
    bloqueII,
    bloqueIII,
    matizIII,
    bloqueIV,
    intento1,
    intento2,
    categoriaVerbalizacion,
    origenesBloques,
    nombrePilaRitual,
    apellidoRitual,
    yaTatuado,
    cantidadTatuajes,
    modificaciones,
    estiloInteres,
    estiloInteresOtro,
    tamanoIdeal,
    resultadoDescubrimiento,
    calidadResultadoRitual,
    ritualGuardado,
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
    idEnvioActual,
    whatsappRitualEnviado,
  ]);

  const asegurarIdEnvio = (): string => {
    if (idEnvioActual && /^SOL-[A-Z0-9]{8,20}$/.test(idEnvioActual)) {
      guardarIdEnvioActivoLocal(idEnvioActual, invitacionCodigo);
      return idEnvioActual;
    }
    const nuevo = obtenerOCrearIdEnvioActivo(invitacionCodigo);
    setIdEnvioActual(nuevo);
    return nuevo;
  };

  const sincronizarCaptura = (
    estado: EntradaGuardarCapturaInvitado['Estado'],
    overrides?: Partial<EntradaGuardarCapturaInvitado>,
  ) => {
    if (invitacionEstado === 'cargando') return;
    const idEnvio = overrides?.ID_envio || asegurarIdEnvio();
    const codigoValido =
      invitacionEstado === 'activa' ? invitacionActivaCodigo : '';
    const artistaIdValido =
      invitacionEstado === 'activa' ? invitacionActivaArtistaId : '';
    const zonaActual =
      overrides?.Zona !== undefined
        ? overrides.Zona
        : piezasCita[0]?.Zona.trim() || zonaCuerpo.trim();
    const payload: EntradaGuardarCapturaInvitado = {
      ID_envio: idEnvio,
      Invitacion_codigo: codigoValido,
      Artista_ID: artistaIdValido,
      Artista_nombre: nombreArtistaDestino,
      Estado: estado,
      Nombre: nombre.trim(),
      Correo: correo.trim().toLowerCase(),
      Telefono: telefono.trim(),
      Edad: edad.trim(),
      Mayor_de_edad:
        mayorDeEdad === 'Sí' || mayorDeEdad === 'No' ? mayorDeEdad : '',
      Ya_tatuado: yaTatuado,
      Cantidad_tatuajes: yaTatuado === 'Sí' ? cantidadTatuajes : '',
      Modificaciones: modificaciones,
      Estilo_interes: estiloInteres,
      Estilo_interes_otro:
        estiloInteres === 'Otro' ? estiloInteresOtro.trim() : '',
      Tamano_ideal: tamanoIdeal,
      Bloque_I: bloqueI,
      Bloque_II: bloqueII,
      Bloque_III: bloqueIII,
      Bloque_IV: bloqueIV,
      Matiz_III: matizIII,
      Intento_1: intento1.trim(),
      Intento_2: intento2.trim(),
      Categoria_verbalizacion: categoriaVerbalizacion,
      Arquetipo: resultadoDescubrimiento?.Arquetipo || '',
      Estilo_recomendado: resultadoDescubrimiento?.Estilo_recomendado || '',
      Fecha_tentativa: fechaTentativa,
      Zona: zonaActual,
      Idea: ideaFrase.trim(),
      Presupuesto: rangoPresupuesto,
      WhatsApp_abierto: Boolean(whatsappRitualEnviado || whatsappCitaEnviado),
      ...overrides,
    };
    void guardarCapturaInvitado(payload);
  };

  // Registrar automáticamente la entrada al enlace cuando termina de validar el perfil de invitación
  useEffect(() => {
    if (invitacionEstado === 'cargando') return;
    if (!enModoInvitado && !invitacionCodigo) return;
    if (confirmacion) return;
    const idEnvio = asegurarIdEnvio();
    const claveEntrada = `entrada:${idEnvio}`;
    if (hitosSincronizadosRef.current.has(claveEntrada)) return;
    hitosSincronizadosRef.current.add(claveEntrada);
    const yaHayProgreso = Boolean(
      bloqueI ||
        bloqueII ||
        bloqueIII ||
        bloqueIV ||
        nombre.trim() ||
        correo.trim() ||
        resultadoDescubrimiento,
    );
    if (!yaHayProgreso) {
      sincronizarCaptura('entrada', { ID_envio: idEnvio });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invitacionEstado, invitacionCodigo, enModoInvitado, confirmacion]);

  // Registrar hitos de avance (sin escrituras por tecla)
  useEffect(() => {
    if (invitacionEstado === 'cargando') return;
    if (confirmacion) return;
    let claveHito = '';
    if (modo === 'descubrimiento_bloques' && pasoBloque >= 2) {
      claveHito = `bloque:${pasoBloque}`;
    } else if (modo === 'descubrimiento_verbalizacion') {
      claveHito = 'verbalizacion';
    } else if (modo === 'descubrimiento_datos') {
      claveHito = 'datos';
    } else if (modo === 'descubrimiento_filtro') {
      claveHito = 'filtro';
    } else if (modo === 'cita') {
      claveHito = `cita:${pasoCita}`;
    }
    if (!claveHito) return;
    const idEnvio = idEnvioActual || leerIdEnvioActivoLocal(invitacionCodigo);
    if (!idEnvio) return;
    const claveCompleta = `${idEnvio}:${claveHito}`;
    if (hitosSincronizadosRef.current.has(claveCompleta)) return;
    hitosSincronizadosRef.current.add(claveCompleta);
    sincronizarCaptura('en_progreso', { ID_envio: idEnvio });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invitacionEstado, modo, pasoBloque, pasoCita, confirmacion]);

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

  const ejecutarEnvioCita = async (donationPassToken?: string) => {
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
    const telefonoNormalizado = normalizarTelefono(telefono) ?? telefono.trim();
    const idEnvioCita = asegurarIdEnvio();
    const esActualizacionDeRitual = Boolean(
      whatsappRitualEnviado || tieneDescubrimientoPreseleccionado,
    );
    const paqueteCitaActual = construirPaqueteInvitacion({
      tipo: 'cita',
      idEnvio: idEnvioCita,
      actualizacion: esActualizacionDeRitual,
      invitacionCodigo: invitacionActivaCodigo || invitacionCodigo,
      artistaId: invitacionActivaArtistaId,
      artistaNombre: nombreArtistaDestino,
      nombre,
      correo: correoLimpio,
      telefono: telefonoNormalizado,
      edad,
      mayorDeEdad:
        mayorDeEdad === 'Sí' ? true : mayorDeEdad === 'No' ? false : null,
      yaTatuado,
      cantidadTatuajes: yaTatuado === 'Sí' ? cantidadTatuajes : '',
      modificaciones,
      estiloInteres,
      estiloInteresOtro:
        estiloInteres === 'Otro' ? estiloInteresOtro.trim() : '',
      tamanoIdeal,
      bloqueI,
      bloqueII,
      bloqueIII,
      bloqueIV,
      matizIII,
      intento1: intento1.trim(),
      intento2: intento2.trim(),
      categoriaVerbalizacion,
      sintesisFigura: calcularSintesisPublica({ intento1, intento2 }),
      origenesRitual: construirOrigenesRitualActual(),
      calidadResultado: calidadResultadoRitual || undefined,
      diagnostico: resultadoDescubrimiento,
      fechaTentativa,
      zona: zonaPrincipal,
      idea: ideaFrase,
      rangoPresupuesto,
      piezas: piezasParaEnviar,
    });

    setEnviando(true);
    try {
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
        honeypot,
        formLoadedAt: formLoadedAtRef.current,
        ...(donationPassToken ? { donationPassToken } : {}),
        ...(invitacionActivaCodigo
          ? {
              invitacionCodigo: invitacionActivaCodigo,
              artistaId: invitacionActivaArtistaId || undefined,
            }
          : {}),
        yaTatuado,
        cantidadTatuajes: yaTatuado === 'Sí' ? cantidadTatuajes : '',
        modificaciones,
        estiloInteres,
        estiloInteresOtro:
          estiloInteres === 'Otro' ? estiloInteresOtro.trim() : '',
        tamanoIdeal,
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
      // Solo sincronizar la captura final después de superar el filtro anti-bot y guardar la sesión
      sincronizarCaptura('cita_solicitada', {
        ID_envio: idEnvioCita,
        Nombre: nombre.trim(),
        Correo: correoLimpio,
        Telefono: telefonoNormalizado,
        Fecha_tentativa: fechaTentativa,
        Zona: zonaPrincipal,
        Idea: ideaFrase.trim(),
        Presupuesto: rangoPresupuesto,
        WhatsApp_abierto: Boolean(whatsappRitualEnviado || whatsappCitaEnviado),
      });
      setDonacionAntiBot(null);
      limpiarBorradorCitaLocal(invitacionCodigo);
      limpiarIdEnvioActivoLocal(invitacionCodigo);
      setBorradorDisponible(null);
      setBorradorRetomado(false);
      const hizoArquetipoEnCita = Boolean(
        (paqueteCitaActual.diagnostico?.arquetipo || '').trim() &&
          paqueteCitaActual.diagnostico?.arquetipo !== 'No definido',
      );
      reproducirNotificacionSonora(
        hizoArquetipoEnCita ? 'arquetipo_agenda' : 'agendado',
        { forzar: true },
      );
      setConfirmacion({
        nombre: res.nombre,
        clienteExistente: res.clienteExistente,
        codigoCita: res.codigoCita,
        sesionId: res.sesionId,
        guardadoDirecto: true,
        paqueteExport: paqueteCitaActual,
      });
      setCodigoCopiado(false);
      setSesionIdCopiado(false);
      setResumenCopiado(false);
    } catch (err) {
      if (err instanceof BotDonationRequiredError) {
        setDonacionAntiBot(err.info);
        setError(err.info.message);
        return;
      }
      if (esErrorPermisoCliente(err)) {
        limpiarBorradorCitaLocal(invitacionCodigo);
        limpiarIdEnvioActivoLocal(invitacionCodigo);
        setBorradorDisponible(null);
        setBorradorRetomado(false);
        const hizoArquetipoEnCita = Boolean(
          (paqueteCitaActual.diagnostico?.arquetipo || '').trim() &&
            paqueteCitaActual.diagnostico?.arquetipo !== 'No definido',
        );
        reproducirNotificacionSonora(
          hizoArquetipoEnCita ? 'arquetipo_agenda' : 'agendado',
          { forzar: true },
        );
        setConfirmacion({
          nombre: nombre.trim() || 'Invitado',
          clienteExistente: false,
          codigoCita: '',
          sesionId: '',
          guardadoDirecto: false,
          paqueteExport: paqueteCitaActual,
        });
        setResumenCopiado(false);
        setCodigoCopiado(false);
        setSesionIdCopiado(false);
        return;
      }
      setError(
        formatearMensajeErrorPublico(
          err,
          'No pudimos registrar tu solicitud. Intenta de nuevo.',
        ),
      );
    } finally {
      setEnviando(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pasoCita < 3) {
      handleSiguientePasoCita();
      return;
    }
    await ejecutarEnvioCita();
  };

  const reintentarEnvioConPaseDonacion = (donationPassToken: string) => {
    setDonacionAntiBot(null);
    void ejecutarEnvioCita(donationPassToken);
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
    setEstiloInteresOtro('');
    setTamanoIdeal('');
    setCartaMazoActiva(2);
    setGuardandoFiltro(false);
    setModoExportRitual(false);
    setWhatsappRitualEnviado(false);
    setWhatsappCitaEnviado(false);
    setResumenCopiado(false);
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
    modo === 'descubrimiento_filtro' ||
    modo === 'descubrimiento_revelacion';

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
    limpiarBorradorCitaLocal(invitacionCodigo);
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
    setBloqueI(borrador.bloqueI);
    setBloqueII(borrador.bloqueII);
    setBloqueIII(borrador.bloqueIII);
    setMatizIII(borrador.matizIII);
    setBloqueIV(borrador.bloqueIV);
    setIntento1(borrador.intento1);
    setIntento2(borrador.intento2);
    setCategoriaVerbalizacion(borrador.categoriaVerbalizacion);
    setOrigenesBloques(borrador.origenesBloques);
    setNombrePilaRitual(borrador.nombrePilaRitual);
    setApellidoRitual(borrador.apellidoRitual);
    setYaTatuado(borrador.yaTatuado);
    setCantidadTatuajes(borrador.cantidadTatuajes);
    setModificaciones(borrador.modificaciones);
    setEstiloInteres(borrador.estiloInteres);
    setEstiloInteresOtro(borrador.estiloInteresOtro);
    setTamanoIdeal(borrador.tamanoIdeal);
    setResultadoDescubrimiento(borrador.resultadoDescubrimiento);
    setCalidadResultadoRitual(borrador.calidadResultadoRitual);
    setRitualGuardado(borrador.ritualGuardado);
    setPasoBloque(borrador.pasoBloque);
    setPasoVerbalizacion(borrador.pasoVerbalizacion);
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
    setErrorDescubrimiento(null);
    setMensajeDespedida(null);
    if (borrador.idEnvio) {
      setIdEnvioActual(borrador.idEnvio);
      guardarIdEnvioActivoLocal(borrador.idEnvio, invitacionCodigo);
    }
    if (borrador.whatsappRitualEnviado) {
      setWhatsappRitualEnviado(true);
    }
    setBorradorRetomado(true);
    setModo(borrador.modoGuardado || 'cita');
  };

  const descartarBorradorCita = (reiniciarCampos = false) => {
    limpiarBorradorCitaLocal(invitacionCodigo);
    limpiarIdEnvioActivoLocal(invitacionCodigo);
    hitosSincronizadosRef.current.clear();
    const nuevoId = generarIdEnvioInvitacion();
    setIdEnvioActual(nuevoId);
    guardarIdEnvioActivoLocal(nuevoId, invitacionCodigo);
    setWhatsappRitualEnviado(false);
    setWhatsappCitaEnviado(false);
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
    limpiarBorradorCitaLocal(invitacionCodigo);
    limpiarIdEnvioActivoLocal(invitacionCodigo);
    hitosSincronizadosRef.current.clear();
    setIdEnvioActual('');
    setBorradorDisponible(null);
    setBorradorRetomado(false);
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

    // Registrar arquetipo listo antes de salir sin abrir WhatsApp abruptamente
    if (resultadoDescubrimiento) {
      const idRef = asegurarIdEnvio();
      sincronizarCaptura('arquetipo_listo', {
        ID_envio: idRef,
        Arquetipo: resultadoDescubrimiento.Arquetipo,
        Estilo_recomendado: resultadoDescubrimiento.Estilo_recomendado,
        WhatsApp_abierto: Boolean(whatsappRitualEnviado),
      });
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
        ...(invitacionActivaCodigo
          ? {
              invitacionCodigo: invitacionActivaCodigo,
              artistaId: invitacionActivaArtistaId || undefined,
            }
          : {}),
        yaTatuado,
        cantidadTatuajes: yaTatuado === 'Sí' ? cantidadTatuajes : '',
        modificaciones,
        estiloInteres,
        estiloInteresOtro:
          estiloInteres === 'Otro' ? estiloInteresOtro.trim() : '',
        tamanoIdeal,
      });
      finalizarSalidaSoloDescubrir();
    } catch (err) {
      if (esErrorPermisoCliente(err)) {
        if (whatsappRitualEnviado) {
          finalizarSalidaSoloDescubrir();
          return;
        }
        setModoExportRitual(true);
        setErrorCorreoArquetipo(
          `Envía primero tu resumen a ${nombreArtistaDestino} por WhatsApp, correo o descarga el archivo para que no se pierda tu resultado.`,
        );
        return;
      }
      setErrorCorreoArquetipo(
        formatearMensajeErrorPublico(
          err,
          'No pudimos guardar tu resultado. Intenta de nuevo.',
        ),
      );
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
        ...(invitacionActivaCodigo
          ? {
              invitacionCodigo: invitacionActivaCodigo,
              artistaId: invitacionActivaArtistaId || undefined,
            }
          : {}),
        yaTatuado,
        cantidadTatuajes: yaTatuado === 'Sí' ? cantidadTatuajes : '',
        modificaciones,
        estiloInteres,
        estiloInteresOtro:
          estiloInteres === 'Otro' ? estiloInteresOtro.trim() : '',
        tamanoIdeal,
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
      if (esErrorPermisoCliente(err)) {
        setModoExportRitual(true);
        setMostrarFormCorreoArquetipo(false);
        setErrorCorreoArquetipo(
          `No pudimos guardarlo en línea en este momento. Usa los botones de WhatsApp, correo o descarga para enviarlo directo a ${nombreArtistaDestino}.`,
        );
        return;
      }
      setErrorCorreoArquetipo(
        formatearMensajeErrorPublico(
          err,
          'No pudimos registrar tu solicitud. Intenta de nuevo.',
        ),
      );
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
      setModo('descubrimiento_filtro');
      return;
    }
    void handleRevelarArquetipo();
  };

  const handleRevelarArquetipo = async () => {
    if (!bloqueIV) {
      setErrorDescubrimiento('Elige una opción del bloque 4.');
      return;
    }
    const esPrimeraVezEnPantalla = !yaReveloEnSesionRef.current;
    const esRepetido =
      yaReveloEnSesionRef.current || leerRitualCompletadoLocal();
    const pausaMs = esPrimeraVezEnPantalla ? 2200 : 1000;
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

      yaReveloEnSesionRef.current = true;
      marcarRitualCompletadoLocal();
      setCalidadResultadoRitual(calidadFinal);
      setResultadoDescubrimiento(diag);
      setModo('descubrimiento_filtro');
    } catch (err) {
      setErrorDescubrimiento(
        formatearMensajeErrorPublico(
          err,
          'No pudimos preparar tu resultado. Intenta de nuevo.',
        ),
      );
    } finally {
      setCalculandoArquetipo(false);
    }
  };

  const handleGuardarFiltroDemografico = async (saltar: boolean) => {
    setGuardandoFiltro(true);
    setErrorDescubrimiento(null);
    try {
      if (saltar) {
        setYaTatuado('');
        setCantidadTatuajes('');
        setModificaciones('');
        setEstiloInteres('');
        setEstiloInteresOtro('');
        setTamanoIdeal('');
      }
      const filtroParaGuardar = saltar
        ? {
            yaTatuado: '',
            cantidadTatuajes: '',
            modificaciones: '',
            estiloInteres: '',
            estiloInteresOtro: '',
            tamanoIdeal: '',
          }
        : {
            yaTatuado,
            cantidadTatuajes: yaTatuado === 'Sí' ? cantidadTatuajes : '',
            modificaciones,
            estiloInteres,
            estiloInteresOtro:
              estiloInteres === 'Otro' ? estiloInteresOtro.trim() : '',
            tamanoIdeal,
          };

      const correoGuardar = correo.trim().toLowerCase();

      const idRefRitual = asegurarIdEnvio();
      // Guardar el arquetipo y datos del invitado automáticamente en la base de datos principal (sin abrir WhatsApp de golpe)
      if (resultadoDescubrimiento) {
        sincronizarCaptura('arquetipo_listo', {
          ID_envio: idRefRitual,
          Correo: correoGuardar,
          Ya_tatuado: filtroParaGuardar.yaTatuado,
          Cantidad_tatuajes: filtroParaGuardar.cantidadTatuajes,
          Modificaciones: filtroParaGuardar.modificaciones,
          Estilo_interes: filtroParaGuardar.estiloInteres,
          Estilo_interes_otro: filtroParaGuardar.estiloInteresOtro,
          Tamano_ideal: filtroParaGuardar.tamanoIdeal,
          Arquetipo: resultadoDescubrimiento.Arquetipo,
          Estilo_recomendado: resultadoDescubrimiento.Estilo_recomendado,
          WhatsApp_abierto: Boolean(whatsappRitualEnviado),
        });
      }
      if (
        resultadoDescubrimiento &&
        !ritualGuardado &&
        correoGuardar &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoGuardar)
      ) {
        const resGuardado = await guardarArquetipoPendienteSinCita({
          correo: correoGuardar,
          nombre: nombre.trim(),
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
          soloDescubrimiento: true,
          ...(invitacionActivaCodigo
            ? {
                invitacionCodigo: invitacionActivaCodigo,
                artistaId: invitacionActivaArtistaId || undefined,
              }
            : {}),
          ...filtroParaGuardar,
        });
        setRitualGuardado({
          clienteId: resGuardado.clienteId,
          sesionId: resGuardado.sesionId,
          codigoCita: resGuardado.codigoCita,
        });
        setCorreoArquetipoEnviado(resGuardado.correo);
      } else if (!saltar && ritualGuardado?.clienteId) {
        await guardarFiltroDemograficoCliente({
          clienteId: ritualGuardado.clienteId,
          ...filtroParaGuardar,
        }).catch(() => {});
      }

      setCartaMazoActiva(2);
      setModo('descubrimiento_revelacion');
      reproducirEfecto('reveal');
      window.setTimeout(() => {
        reproducirNotificacionSonora('arquetipo_listo');
      }, 280);
    } catch (err) {
      if (esErrorPermisoCliente(err) && resultadoDescubrimiento) {
        setModoExportRitual(true);
        setErrorDescubrimiento(null);
        setCartaMazoActiva(2);
        setModo('descubrimiento_revelacion');
        reproducirEfecto('reveal');
        window.setTimeout(() => {
          reproducirNotificacionSonora('arquetipo_listo');
        }, 280);
        return;
      }
      setErrorDescubrimiento(
        formatearMensajeErrorPublico(
          err,
          'No pudimos guardar tus respuestas. Intenta de nuevo.',
        ),
      );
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

  const tieneConfirmacion = Boolean(confirmacion);
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    const raf = window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    });
    return () => window.cancelAnimationFrame(raf);
  }, [modo, pasoBloque, pasoVerbalizacion, pasoCita, tieneConfirmacion]);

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
                : modo === 'descubrimiento_filtro'
                  ? 'datos'
                  : modo === 'descubrimiento_revelacion'
                    ? 'revelacion'
                  : modo === 'cita'
                    ? 'cita'
                    : 'portada';

  const pasoKey = `${confirmacion ? 'confirmacion' : modo}-${pasoBloque}-${pasoVerbalizacion}-${pasoCita}`;
  const esPantallaRitualCentrada =
    modo === 'descubrimiento_carta0' ||
    modo === 'descubrimiento_bloques' ||
    modo === 'descubrimiento_verbalizacion' ||
    modo === 'descubrimiento_datos' ||
    modo === 'descubrimiento_filtro';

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
        className="relative overflow-hidden rounded-[4px] bg-[var(--color-fondo-oscuro)] border border-[var(--color-acento)]/45 text-[var(--color-texto-claro)] py-16 px-6 text-center flex flex-col items-center justify-center min-h-[300px]"
      >
        {!reducedMotion && (
          <>
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute w-64 h-64 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(244,241,234,0.72) 0%, rgba(212,163,115,0.42) 38%, rgba(158,42,43,0.18) 66%, rgba(20,21,23,0) 78%)',
              }}
              initial={{ scale: 0.15, opacity: 0.18 }}
              animate={{ scale: 2.5, opacity: [0.18, 0.95, 0.72] }}
              transition={{ duration: duracionLuz, ease: [0.16, 1, 0.3, 1] }}
            />
            <motion.svg
              aria-hidden="true"
              viewBox="0 0 220 220"
              fill="none"
              className="pointer-events-none absolute w-56 h-56 opacity-45"
              animate={{ rotate: 360 }}
              transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
            >
              <motion.circle
                cx="110"
                cy="110"
                r="96"
                stroke="#D4A373"
                strokeWidth="0.9"
                strokeDasharray="4 7"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: duracionLuz * 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.polygon
                points="110,22 198,110 110,198 22,110"
                stroke="#E6DEC8"
                strokeWidth="0.7"
                strokeOpacity="0.6"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: duracionLuz, ease: [0.22, 1, 0.36, 1] }}
              />
            </motion.svg>
          </>
        )}

        <div className="relative z-10 mb-5" style={{ perspective: '900px' }}>
          <motion.div
            aria-hidden="true"
            className="w-16 h-24 rounded-[4px] border border-[var(--color-acento)]/80 bg-gradient-to-b from-[var(--color-superficie-borde)] to-[var(--color-fondo-oscuro)] shadow-[0_14px_28px_rgba(0,0,0,0.68)] flex items-center justify-center dinky-shimmer-card"
            initial={reducedMotion ? { opacity: 0 } : { rotateY: 0, opacity: 0.85, scale: 0.92 }}
            animate={
              reducedMotion
                ? { opacity: 1 }
                : { rotateY: 180, opacity: 1, scale: 1 }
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
                strokeOpacity="0.7"
              />
              <path
                d="M20 14L27 28L20 42L13 28L20 14Z"
                stroke="#F5F5F3"
                strokeWidth="1.2"
                strokeOpacity="0.9"
              />
              <circle cx="20" cy="28" r="2.2" fill="#D4A373" />
            </svg>
          </motion.div>
        </div>

        <motion.p
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 font-display text-2xl font-bold uppercase tracking-wider text-[var(--color-texto-claro)]"
        >
          {textoPrincipal}
        </motion.p>
        <motion.p
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.25 }}
          className="relative z-10 text-xs text-[var(--color-acento)] font-serif italic mt-2.5"
        >
          Trazando la silueta de tu arquetipo sobre el papiro…
        </motion.p>
      </div>
    );
  };


  return {
    abrirFormularioCitaConArquetipo,
    alergias,
    alergiasEditRecurrente,
    anticoagulantes,
    apellidoRitual,
    aplicarBorradorCita,
    asegurarIdEnvio,
    avisoDatosRecurrente,
    avisoImagen,
    ayudaPantalla1Abierta,
    ayudaPantalla2Abierta,
    bloqueActualOpciones,
    bloqueActualValor,
    bloqueI,
    bloqueII,
    bloqueIII,
    bloqueIV,
    bloqueRevelado,
    borradorDisponible,
    borradorRetomado,
    calculandoArquetipo,
    calidadResultadoRitual,
    camposConocidosRecurrente,
    canalCaptacion,
    canalCaptacionFinal,
    canalCaptacionOtro,
    cantidadTatuajes,
    cargandoPortadaRecurrente,
    cartaMazoActiva,
    categoriaVerbalizacion,
    cedula,
    cedulaValidacion,
    codigoCopiado,
    codigoSoloCopiado,
    colorDeseado,
    condicionPiel,
    condicionesArtistaDestino,
    confirmacion,
    confirmarOrigenBloqueAlAvanzar,
    confirmarSalirRitual,
    consentimiento,
    consentimientoArquetipo,
    construirDatosImagenActual,
    construirOrigenesRitualActual,
    construirUrlAgendaActual,
    construirUrlConsultaCita,
    continuacionConector,
    correo,
    correoArquetipoEnviado,
    correoArquetipoInput,
    correoArtistaDestino,
    correoPortada,
    correoYaDadoInicio,
    descartarBorradorCita,
    diabetes,
    edad,
    edadParsed,
    edadValida,
    editandoDatosRecurrente,
    editarDatosConocidos,
    ejecutarEnvioCorreoArquetipo,
    embarazoLactancia,
    enFlujoRitual,
    enModoInvitado,
    enfermedadSanguinea,
    entrarABloqueRitual,
    enviando,
    enviandoCorreoArquetipo,
    epilepsia,
    error,
    errorCorreoArquetipo,
    errorDescubrimiento,
    errorDescubrimientoPrevRef,
    errorPortadaRecurrente,
    esInvitacionArtistaIndividual,
    esModoInvitado,
    esPantallaRitualCentrada,
    esPrimeraRevelacionActual,
    esRitualRepetido,
    escenaActiva,
    estiloDeseado,
    estiloInteres,
    estiloInteresOtro,
    exploroBloqueRef,
    falloPermisoPortada,
    fechaTentativa,
    finalizarSalidaSoloDescubrir,
    formatoCedulaImagen,
    generandoImagen,
    generandoVistaPrevia,
    genero,
    guardandoDatosRecurrente,
    guardandoFiltro,
    handleAgendarConArquetipo,
    handleBuscarCorreoPortada,
    handleClickEnviarArquetipoCorreo,
    handleCompartirEstadoWhatsApp,
    handleContinuarDatosRitual,
    handleDescargarHojaCedula,
    handleGuardarDatosRecurrente,
    handleGuardarFiltroDemografico,
    handleRevelarArquetipo,
    handleSiguientePasoCita,
    handleSoloQueriaDescubrir,
    handleSubmit,
    handleValidarIdentidadPortada,
    handleVerVistaPreviaPapiro,
    hayProgresoRitual,
    hitosSincronizadosRef,
    horariosArtistaDestino,
    idEnvioActual,
    ideaAceptada1,
    ideaAceptada2,
    ideaFrase,
    ideaSorpresa1,
    ideaSorpresa2,
    imagenReferenciaUrl,
    incongruenciaEdad,
    inicioPasoBloqueRef,
    inputConector1Ref,
    inputIntento1Ref,
    inputIntento2Ref,
    instagramArtistaDestino,
    intento1,
    intento2,
    invitacionActivaArtistaId,
    invitacionActivaCodigo,
    invitacionCodigo,
    invitacionCodigoInicial,
    invitacionEstado,
    invitacionPerfil,
    limpiarDescubrimiento,
    matizIII,
    mayorDeEdad,
    medicamentos,
    medicamentosDetalle,
    mensajeDespedida,
    mensajeTutorRequerido,
    miCitaPrefill,
    modalSalirRitualAbierto,
    modalTutorAbierto,
    modalidadesArtistaDestino,
    modificaciones,
    modo,
    modoExportRitual,
    mostrarFormCorreoArquetipo,
    nivelDetalleDeseado,
    nombre,
    nombreArquetipoInput,
    nombreArtistaDestino,
    nombreEditRecurrente,
    nombrePilaRitual,
    observacionesCliente,
    obtenerOpcionesVisiblesBloque,
    onIrAAccesoTatuador,
    ordenCartasBloques,
    origenCategoria,
    origenIntento1,
    origenIntento2,
    origenesBloques,
    pasoBloque,
    pasoCita,
    pasoKey,
    pasoPortadaRecurrente,
    pasoVerbalizacion,
    perfilEstudioPublico,
    piezasCalculoPreview,
    piezasCita,
    portafolioArtistaDestino,
    prellenarFormularioDesdeResumen,
    promoSlugInicial,
    puedeContinuarPantalla1,
    rangoPresupuesto,
    reducedMotion,
    reiniciar,
    reiniciarFlujoRecurrentePortada,
    renderPausaRevelacion,
    reproducirLapizSuave,
    requiereTutor,
    resultadoDescubrimiento,
    resumenCopiado,
    resumenRecurrente,
    ritualGuardado,
    sacudirSorpresa1,
    sacudirSorpresa2,
    screenMotionProps,
    sesionIdCopiado,
    setAlergias,
    setAlergiasEditRecurrente,
    setAnticoagulantes,
    setApellidoRitual,
    setAvisoDatosRecurrente,
    setAvisoImagen,
    setAyudaPantalla1Abierta,
    setAyudaPantalla2Abierta,
    setBloqueActualValor,
    setBloqueI,
    setBloqueII,
    setBloqueIII,
    setBloqueIV,
    setBloqueRevelado,
    setBorradorDisponible,
    setBorradorRetomado,
    setCalculandoArquetipo,
    setCalidadResultadoRitual,
    setCamposConocidosRecurrente,
    setCanalCaptacion,
    setCanalCaptacionOtro,
    setCantidadTatuajes,
    setCargandoPortadaRecurrente,
    setCartaMazoActiva,
    setCategoriaVerbalizacion,
    setCedula,
    setCedulaValidacion,
    setCodigoCopiado,
    setCodigoSoloCopiado,
    setColorDeseado,
    setCondicionPiel,
    setConfirmacion,
    setConsentimiento,
    setConsentimientoArquetipo,
    setContinuacionConector,
    setCorreo,
    setCorreoArquetipoEnviado,
    setCorreoArquetipoInput,
    setCorreoPortada,
    setCorreoYaDadoInicio,
    setDiabetes,
    setEdad,
    setEditandoDatosRecurrente,
    setEditarDatosConocidos,
    setEmbarazoLactancia,
    setEnfermedadSanguinea,
    setEnviando,
    setEnviandoCorreoArquetipo,
    setEpilepsia,
    setError,
    setErrorCorreoArquetipo,
    setErrorDescubrimiento,
    setErrorPortadaRecurrente,
    setEsPrimeraRevelacionActual,
    setEsRitualRepetido,
    setEstiloDeseado,
    setEstiloInteres,
    setEstiloInteresOtro,
    setFalloPermisoPortada,
    setFechaTentativa,
    setFormatoCedulaImagen,
    setGenerandoImagen,
    setGenerandoVistaPrevia,
    setGenero,
    setGuardandoDatosRecurrente,
    setGuardandoFiltro,
    setIdEnvioActual,
    setIdeaAceptada1,
    setIdeaAceptada2,
    setIdeaFrase,
    setIdeaSorpresa1,
    setIdeaSorpresa2,
    setImagenReferenciaUrl,
    setIntento1,
    setIntento2,
    setInvitacionEstado,
    setInvitacionPerfil,
    setMatizIII,
    setMayorDeEdad,
    setMedicamentos,
    setMedicamentosDetalle,
    setMensajeDespedida,
    setMiCitaPrefill,
    setModalSalirRitualAbierto,
    setModalTutorAbierto,
    setModificaciones,
    setModo,
    setModoExportRitual,
    setMostrarFormCorreoArquetipo,
    setNivelDetalleDeseado,
    setNombre,
    setNombreArquetipoInput,
    setNombreEditRecurrente,
    setNombrePilaRitual,
    setObservacionesCliente,
    setOrdenCartasBloques,
    setOrigenCategoria,
    setOrigenIntento1,
    setOrigenIntento2,
    setOrigenesBloques,
    setPasoBloque,
    setPasoCita,
    setPasoPortadaRecurrente,
    setPasoVerbalizacion,
    setPerfilEstudioPublico,
    setPiezasCita,
    setPromoSlugInicial,
    setRangoPresupuesto,
    setResultadoDescubrimiento,
    setResumenCopiado,
    setResumenRecurrente,
    setRitualGuardado,
    setSacudirSorpresa1,
    setSacudirSorpresa2,
    setSesionIdCopiado,
    setSugerenciaConectorId,
    setTamanoIdeal,
    setTelefono,
    setTelefonoEditRecurrente,
    setTelefonoValidacion,
    setTutorConsentimiento,
    setVistaPreviaPapiro,
    setWhatsappCitaEnviado,
    setWhatsappRitualEnviado,
    setYaTatuado,
    setZonaCuerpo,
    sincronizarCaptura,
    solicitarVolverInicioRitual,
    sugerenciaConectorActiva,
    sugerenciaConectorId,
    tamanoIdeal,
    telefono,
    telefonoEditRecurrente,
    telefonoValidacion,
    tieneConfirmacion,
    tieneDescubrimientoPreseleccionado,
    tutorConsentimiento,
    ubicacionArtistaDestino,
    ultimoPencilAudioRef,
    validarPasoCita,
    vistaPreviaPapiro,
    whatsappArtistaDestino,
    whatsappCitaEnviado,
    whatsappRitualEnviado,
    yaReveloEnSesionRef,
    yaTatuado,
    zonaCuerpo,
    honeypot,
    setHoneypot,
    donacionAntiBot,
    setDonacionAntiBot,
    reintentarEnvioConPaseDonacion,
  };
}

export type FormularioPublicoCtx = ReturnType<typeof useFormularioPublico>;
