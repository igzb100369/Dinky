import React, { Suspense, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  FileDown,
  Info,
  Search,
  Sparkles,
  UserPlus,
  XCircle,
} from 'lucide-react';
import {
  calcularConsistenciaValidacion,
  normalizarCorreo,
} from '../engine/archetypeEngine';
import {
  crearCliente,
  crearSesion,
  ResultadoNotificacionCorreo,
} from '../services/dinkyDb';
import {
  ARQUETIPOS_OPCIONES,
  type Artista,
  Cliente,
  ESTADOS_SESION,
  type MarcaCalidadRitual,
  PerfilEstudio,
  Sesion,
  sesionTieneArquetipoPendienteDeAnalizar,
} from '../types/dinky';
import { CapturasInvitadosPanel } from './CapturasInvitadosPanel';
import { ImportarInvitacionModal } from './ImportarInvitacionModal';
import { LazyViewFallback } from './LazyViewFallback';

const CedulaAutorCard = React.lazy(() =>
  import('./CedulaAutorCard').then((m) => ({ default: m.CedulaAutorCard })),
);
import {
  CODIGO_PAIS_POR_DEFECTO,
  validarTelefonoOpcional,
} from '../utils/telefono';
import {
  BinderClip,
  DinkyMotionButton,
  EstadoMetalBadge,
} from './DinkyMotifs';
import { TelefonoInput } from './TelefonoInput';
import { EstiloSelectField } from './EstiloSelectField';
import {
  type ResultadoSyncGoogleCalendar,
  type SolicitudSyncGoogleCalendar,
} from './GoogleCalendarConfirmModal';
import {
  actualizarNotasGenerales,
  MontoAcordadoField,
  obtenerNotasGenerales,
} from './MontoAcordadoField';
import { TamanoSelectField } from './TamanoSelectField';
import { ZonaSelectField } from './ZonaSelectField';
import { TONO_DINKY } from '../utils/personalidadDinky';
import {
  buscarClienteDeSesion,
  construirMapaClientes,
  cumpleFiltroEspecialSesion,
  ETIQUETAS_FILTRO_ESPECIAL_SESION,
  type FiltroEspecialSesion,
  obtenerOrigenesConDiagnosticaAgendada,
  sesionRequiereDiagnosticaActiva,
  sesionTienePresupuestoAtipico,
} from '../utils/panelOperativo';
import { obtenerAnalisisPresupuestoDeSesion } from '../utils/presupuestoAnalisis';
import {
  calcularCalidadResultadoRitual,
  extraerVerbalizacion,
  tieneOrigenesRegistrados,
} from '../utils/verbalizacion';

type SemaforoValidez = 'valido' | 'a_validar' | 'azaroso';
type FiltroSemaforoValidez = 'TODOS' | SemaforoValidez;

interface InfoSemaforoSesion {
  semaforo: SemaforoValidez;
  calidad: MarcaCalidadRitual;
  etiqueta: string;
  claseDot: string;
  claseTexto: string;
}

const INFO_SEMAFORO_POR_CALIDAD: Record<
  MarcaCalidadRitual,
  Omit<InfoSemaforoSesion, 'calidad'>
> = {
  'Resultado sólido': {
    semaforo: 'valido',
    etiqueta: 'Válido',
    claseDot: 'bg-emerald-600',
    claseTexto: 'text-[var(--color-exito)]',
  },
  'Resultado con apoyo': {
    semaforo: 'a_validar',
    etiqueta: 'A validar',
    claseDot: 'bg-amber-500',
    claseTexto: 'text-[var(--color-advertencia)]',
  },
  'Resultado a validar en consulta': {
    semaforo: 'azaroso',
    etiqueta: 'Azaroso',
    claseDot: 'bg-[var(--color-acento-secundario)]',
    claseTexto: 'text-[var(--color-error)]',
  },
};

function obtenerSemaforoValidezSesion(
  sesion: Sesion,
): InfoSemaforoSesion | null {
  const verbalizacion = extraerVerbalizacion(sesion.Notas_sesión);
  const origenes = verbalizacion.Origenes ?? {};
  const calidad: MarcaCalidadRitual | '' =
    verbalizacion.Calidad_resultado ||
    (tieneOrigenesRegistrados(origenes)
      ? calcularCalidadResultadoRitual({
          origenes,
          intento1: verbalizacion.Intento_1,
          intento2: verbalizacion.Intento_2,
          categoria: verbalizacion.Categoria,
        })
      : '');
  if (!calidad) return null;
  return {
    calidad,
    ...INFO_SEMAFORO_POR_CALIDAD[calidad],
  };
}

interface SesionesViewProps {
  clientes: Cliente[];
  sesiones: Sesion[];
  artistas?: Artista[];
  artistaActualUid?: string;
  esDueno?: boolean;
  sesionCodigos?: Record<string, string>;
  perfilEstudio?: PerfilEstudio | null;
  cargando: boolean;
  clientePreseleccionadoId: string | null;
  codigoPais?: string;
  filtroEstadoInicial?: string | null;
  filtroEspecialInicial?: FiltroEspecialSesion | null;
  onLimpiarFiltrosIniciales?: () => void;
  mensajeNotificacion?: string | null;
  onLimpiarMensajeNotificacion?: () => void;
  onLimpiarPreseleccion: () => void;
  onVerDetalleSesion: (
    sesionId: string,
    opciones?: { abrirRecomendaciones?: boolean },
  ) => void;
  onSolicitarSyncGoogleCalendar?: (
    req: SolicitudSyncGoogleCalendar,
  ) => ResultadoSyncGoogleCalendar | null;
  onIrAIntegraciones?: () => void;
}

export const SesionesView: React.FC<SesionesViewProps> = ({
  clientes,
  sesiones,
  artistas = [],
  artistaActualUid = '',
  esDueno = false,
  sesionCodigos = {},
  perfilEstudio,
  cargando,
  clientePreseleccionadoId,
  codigoPais = CODIGO_PAIS_POR_DEFECTO,
  filtroEstadoInicial = null,
  filtroEspecialInicial = null,
  onLimpiarFiltrosIniciales,
  mensajeNotificacion,
  onLimpiarMensajeNotificacion,
  onLimpiarPreseleccion,
  onVerDetalleSesion,
  onSolicitarSyncGoogleCalendar,
  onIrAIntegraciones,
}) => {
  const [modalImportarAbierto, setModalImportarAbierto] = useState(false);
  const [pasoNueva, setPasoNueva] = useState<1 | 2 | 3>(1);
  const [modoRitualNueva, setModoRitualNueva] = useState<
    'si_hecho' | 'hacer_ahora' | 'sin_ritual' | null
  >(null);
  const [busquedaClienteNueva, setBusquedaClienteNueva] = useState<string>('');
  const [sesionRitualCargadaId, setSesionRitualCargadaId] = useState<
    string | null
  >(null);
  const [mostrarCrearClienteInline, setMostrarCrearClienteInline] =
    useState(false);
  const [nuevoCliNombre, setNuevoCliNombre] = useState('');
  const [nuevoCliCorreo, setNuevoCliCorreo] = useState('');
  const [nuevoCliTelefono, setNuevoCliTelefono] = useState('');
  const [nuevoCliEdad, setNuevoCliEdad] = useState('');
  const [nuevoCliConsentimiento, setNuevoCliConsentimiento] = useState(false);
  const [creandoCliente, setCreandoCliente] = useState(false);
  const [errorCrearCliente, setErrorCrearCliente] = useState<string | null>(
    null,
  );
  const [clienteCreadoLocal, setClienteCreadoLocal] = useState<Cliente | null>(
    null,
  );

  const [clienteId, setClienteId] = useState<string>('');
  const [fechaSesion, setFechaSesion] = useState<string>(
    new Date().toISOString().slice(0, 10),
  );
  const [bloqueI, setBloqueI] = useState<string>('');
  const [bloqueII, setBloqueII] = useState<string>('');
  const [bloqueIII, setBloqueIII] = useState<string>('');
  const [matizIII, setMatizIII] = useState<string>('');
  const [bloqueIV, setBloqueIV] = useState<string>('');
  const [consistenciaPeso, setConsistenciaPeso] = useState<string>('');
  const [consistenciaRitmo, setConsistenciaRitmo] = useState<string>('');
  const [consistenciaVacio, setConsistenciaVacio] = useState<string>('');
  const [detalleV, setDetalleV] = useState<string>('');
  const [origenV, setOrigenV] = useState<string>('');
  const [transformacionV, setTransformacionV] = useState<string>('');
  const [nombreV, setNombreV] = useState<string>('');
  const [zona, setZona] = useState<string>('');
  const [estilo, setEstilo] = useState<string>('');
  const [tamano, setTamano] = useState<string>('');
  const [sesionesEstimadas, setSesionesEstimadas] = useState<string>('');
  const [nivelDetalle, setNivelDetalle] = useState<string>('');
  const [coverUp, setCoverUp] = useState<string>('No');
  const [montoAcordado, setMontoAcordado] = useState<string>('');
  const [tipoMonto, setTipoMonto] = useState<string>('Fijo');
  const [notasPago, setNotasPago] = useState<string>('');
  const [estado, setEstado] = useState<string>('Pendiente');
  const [notasSesion, setNotasSesion] = useState<string>('');

  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [avisoCorreo, setAvisoCorreo] =
    useState<ResultadoNotificacionCorreo | null>(null);
  const [avisoCalendar, setAvisoCalendar] =
    useState<ResultadoSyncGoogleCalendar | null>(null);
  const [ultimaSesionGuardada, setUltimaSesionGuardada] = useState<Sesion | null>(
    null,
  );

  // Filtros: código de cita, cliente, estado, arquetipo, semáforo de validez
  const [busquedaCodigo, setBusquedaCodigo] = useState<string>('');
  const [filtroClienteId, setFiltroClienteId] = useState<string>('TODOS');
  const [filtroEstado, setFiltroEstado] = useState<string>('TODOS');
  const [filtroArquetipo, setFiltroArquetipo] = useState<string>('TODOS');
  const [filtroSemaforo, setFiltroSemaforo] =
    useState<FiltroSemaforoValidez>('TODOS');
  const [filtroEspecial, setFiltroEspecial] =
    useState<FiltroEspecialSesion | null>(null);

  useEffect(() => {
    if (clientePreseleccionadoId) {
      setClienteId(clientePreseleccionadoId);
      setFiltroClienteId(clientePreseleccionadoId);
      onLimpiarPreseleccion();
    }
  }, [clientePreseleccionadoId, onLimpiarPreseleccion]);

  useEffect(() => {
    if (filtroEstadoInicial || filtroEspecialInicial) {
      setBusquedaCodigo('');
      setFiltroClienteId('TODOS');
      setFiltroArquetipo('TODOS');
      setFiltroSemaforo('TODOS');
      setFiltroEstado(filtroEstadoInicial || 'TODOS');
      setFiltroEspecial(filtroEspecialInicial ?? null);
      onLimpiarFiltrosIniciales?.();
    }
  }, [filtroEstadoInicial, filtroEspecialInicial, onLimpiarFiltrosIniciales]);

  const mapaClientesIndice = useMemo(
    () => construirMapaClientes(clientes),
    [clientes],
  );
  const mapaClientes = mapaClientesIndice.porId;

  const origenesConDiagnostica = useMemo(
    () => obtenerOrigenesConDiagnosticaAgendada(sesiones),
    [sesiones],
  );

  const semaforoPorSesion = useMemo(() => {
    const mapa = new Map<string, InfoSemaforoSesion | null>();
    for (const s of sesiones) {
      mapa.set(s.ID_sesion, obtenerSemaforoValidezSesion(s));
    }
    return mapa;
  }, [sesiones]);

  const diagnosticaPorSesion = useMemo(() => {
    const mapa = new Map<
      string,
      { requiere: boolean; motivo: string; totalCm: number }
    >();
    for (const s of sesiones) {
      const cliSesion = buscarClienteDeSesion(s, mapaClientesIndice);
      mapa.set(
        s.ID_sesion,
        sesionRequiereDiagnosticaActiva(s, cliSesion, origenesConDiagnostica),
      );
    }
    return mapa;
  }, [sesiones, mapaClientesIndice, origenesConDiagnostica]);

  const presupuestoAtipicoPorSesion = useMemo(() => {
    const mapa = new Map<string, string>();
    for (const s of sesiones) {
      const cliSesion = buscarClienteDeSesion(s, mapaClientesIndice);
      if (!sesionTienePresupuestoAtipico(s, cliSesion)) continue;
      const analisis = obtenerAnalisisPresupuestoDeSesion({
        analisisPresupuesto: s.Analisis_presupuesto,
        presupuestoCliente: s.Presupuesto_cliente,
        presupuestoArquetipo: s.Presupuesto_estimado,
        notasCliente: cliSesion?.Notas,
      });
      const partes = [
        analisis?.presupuestoCliente
          ? `Cliente: ${analisis.presupuestoCliente}`
          : '',
        analisis?.presupuestoArquetipo
          ? `Arquetipo: ${analisis.presupuestoArquetipo}`
          : '',
        analisis?.recomendacion ?? '',
      ].filter(Boolean);
      mapa.set(
        s.ID_sesion,
        partes.length > 0
          ? partes.join(' · ')
          : 'Análisis de presupuesto marcado como Atípico.',
      );
    }
    return mapa;
  }, [sesiones, mapaClientesIndice]);

  const clienteSeleccionado = useMemo(() => {
    if (clienteCreadoLocal && clienteCreadoLocal.ID_cliente === clienteId) {
      return clienteCreadoLocal;
    }
    return mapaClientes.get(clienteId) ?? null;
  }, [mapaClientes, clienteId, clienteCreadoLocal]);

  const clientesFiltradosNueva = useMemo(() => {
    const listaBase =
      clienteCreadoLocal &&
      !clientes.some((c) => c.ID_cliente === clienteCreadoLocal.ID_cliente)
        ? [clienteCreadoLocal, ...clientes]
        : clientes;
    const q = busquedaClienteNueva.trim().toLowerCase();
    if (!q) return listaBase;
    return listaBase.filter(
      (c) =>
        (c.Nombre ?? '').toLowerCase().includes(q) ||
        (c.Correo ?? '').toLowerCase().includes(q) ||
        (c.ID_cliente ?? '').toLowerCase().includes(q),
    );
  }, [clientes, clienteCreadoLocal, busquedaClienteNueva]);

  const sesionesFiltradas = useMemo(() => {
    const codigoFiltro = busquedaCodigo.trim().toUpperCase();
    const ahora = new Date();
    return sesiones.filter((s) => {
      if (codigoFiltro) {
        const codigoSesion = (
          s.Codigo_cita ||
          sesionCodigos[s.ID_sesion] ||
          ''
        )
          .trim()
          .toUpperCase();
        if (!codigoSesion.includes(codigoFiltro)) {
          return false;
        }
      }
      if (filtroClienteId !== 'TODOS') {
        const cli = mapaClientes.get(filtroClienteId);
        const coincideId = s.Cliente_ID === filtroClienteId;
        const coincideCorreo =
          cli && normalizarCorreo(s.Correo_cliente) === normalizarCorreo(cli.Correo);
        if (!coincideId && !coincideCorreo) return false;
      }
      if (filtroEstado !== 'TODOS' && s.Estado !== filtroEstado) {
        return false;
      }
      if (filtroArquetipo !== 'TODOS' && (s.Arquetipo || 'No definido') !== filtroArquetipo) {
        return false;
      }
      if (filtroSemaforo !== 'TODOS') {
        const infoSemaforo = semaforoPorSesion.get(s.ID_sesion) ?? null;
        if (!infoSemaforo || infoSemaforo.semaforo !== filtroSemaforo) {
          return false;
        }
      }
      if (filtroEspecial) {
        const cliSesion = buscarClienteDeSesion(s, mapaClientesIndice);
        if (
          !cumpleFiltroEspecialSesion(
            s,
            filtroEspecial,
            cliSesion,
            origenesConDiagnostica,
            ahora,
          )
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    sesiones,
    sesionCodigos,
    busquedaCodigo,
    filtroClienteId,
    filtroEstado,
    filtroArquetipo,
    filtroSemaforo,
    filtroEspecial,
    semaforoPorSesion,
    mapaClientes,
    mapaClientesIndice,
    origenesConDiagnostica,
  ]);

  const sesionesPendientesAnalizar = useMemo(
    () => sesionesFiltradas.filter(sesionTieneArquetipoPendienteDeAnalizar),
    [sesionesFiltradas],
  );

  const consistenciaPreview = useMemo(
    () =>
      calcularConsistenciaValidacion({
        Consistencia_peso: consistenciaPeso,
        Consistencia_ritmo: consistenciaRitmo,
        Consistencia_vacio: consistenciaVacio,
      }),
    [consistenciaPeso, consistenciaRitmo, consistenciaVacio],
  );

  const limpiarBloquesRitual = () => {
    setBloqueI('');
    setBloqueII('');
    setBloqueIII('');
    setMatizIII('');
    setBloqueIV('');
    setConsistenciaPeso('');
    setConsistenciaRitmo('');
    setConsistenciaVacio('');
    setDetalleV('');
    setOrigenV('');
    setTransformacionV('');
    setNombreV('');
    setNotasSesion('');
    setSesionRitualCargadaId(null);
  };

  const cargarRitualDeCliente = (cli: Cliente) => {
    const correoCli = normalizarCorreo(cli.Correo);
    const candidatas = sesiones
      .filter((s) => {
        const mismoId = s.Cliente_ID === cli.ID_cliente;
        const mismoCorreo =
          correoCli && normalizarCorreo(s.Correo_cliente) === correoCli;
        if (!mismoId && !mismoCorreo) return false;
        const v = extraerVerbalizacion(s.Notas_sesión ?? '');
        const tieneBloques = Boolean(
          (s.Bloque_I ?? '').trim() ||
            (s.Bloque_II ?? '').trim() ||
            (s.Bloque_III ?? '').trim() ||
            (s.Bloque_IV ?? '').trim(),
        );
        const tieneVerb = Boolean(
          v.Intento_1.trim() ||
            v.Intento_2.trim() ||
            v.Intento_3.trim() ||
            v.Sintesis_figura.trim() ||
            v.Observaciones_verbalizacion.trim(),
        );
        return tieneBloques || tieneVerb;
      })
      .sort((a, b) =>
        (b.Fecha_sesión ?? '').localeCompare(a.Fecha_sesión ?? ''),
      );

    const ultima = candidatas[0];
    if (!ultima) {
      limpiarBloquesRitual();
      return;
    }
    setBloqueI(ultima.Bloque_I ?? '');
    setBloqueII(ultima.Bloque_II ?? '');
    setBloqueIII(ultima.Bloque_III ?? '');
    setMatizIII(ultima.Matiz_III ?? '');
    setBloqueIV(ultima.Bloque_IV ?? '');
    setConsistenciaPeso(ultima.Consistencia_peso ?? '');
    setConsistenciaRitmo(ultima.Consistencia_ritmo ?? '');
    setConsistenciaVacio(ultima.Consistencia_vacio ?? '');
    setDetalleV(ultima.Detalle_V ?? '');
    setOrigenV(ultima.Origen_V ?? '');
    setTransformacionV(ultima.Transformación_V ?? '');
    setNombreV(ultima.Nombre_V ?? '');
    setNotasSesion(ultima.Notas_sesión ?? '');
    setSesionRitualCargadaId(ultima.ID_sesion);
  };

  useEffect(() => {
    if (!clienteSeleccionado) {
      setSesionRitualCargadaId(null);
      return;
    }
    if (modoRitualNueva === 'sin_ritual') {
      limpiarBloquesRitual();
      return;
    }
    if (
      modoRitualNueva === 'si_hecho' ||
      modoRitualNueva === 'hacer_ahora'
    ) {
      cargarRitualDeCliente(clienteSeleccionado);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clienteId, modoRitualNueva]);

  const verbalizacionCargada = useMemo(
    () => extraerVerbalizacion(notasSesion),
    [notasSesion],
  );
  const tieneRitualCargado = Boolean(
    bloqueI.trim() ||
      bloqueII.trim() ||
      bloqueIII.trim() ||
      bloqueIV.trim() ||
      verbalizacionCargada.Intento_1.trim() ||
      verbalizacionCargada.Intento_2.trim() ||
      verbalizacionCargada.Intento_3.trim() ||
      verbalizacionCargada.Sintesis_figura.trim() ||
      verbalizacionCargada.Observaciones_verbalizacion.trim(),
  );

  const limpiarFormulario = () => {
    limpiarBloquesRitual();
    setZona('');
    setEstilo('');
    setTamano('');
    setSesionesEstimadas('');
    setNivelDetalle('');
    setCoverUp('No');
    setMontoAcordado('');
    setTipoMonto('Fijo');
    setNotasPago('');
    setEstado('Pendiente');
    setBusquedaClienteNueva('');
    setMostrarCrearClienteInline(false);
    setNuevoCliConsentimiento(false);
    setErrorCrearCliente(null);
    setErrorForm(null);
    setPasoNueva(1);
    setModoRitualNueva(null);
  };

  const handleCrearClienteInline = async () => {
    setErrorCrearCliente(null);
    const nombreLimpio = nuevoCliNombre.trim();
    const correoLimpio = normalizarCorreo(nuevoCliCorreo);
    if (!nombreLimpio) {
      setErrorCrearCliente('Ingresa el nombre del cliente.');
      return;
    }
    if (!correoLimpio || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      setErrorCrearCliente('Ingresa un correo electrónico válido.');
      return;
    }
    const edadNum = nuevoCliEdad.trim() ? Number(nuevoCliEdad.trim()) : null;
    if (edadNum !== null && (!Number.isInteger(edadNum) || edadNum < 1 || edadNum > 120)) {
      setErrorCrearCliente('Ingresa una edad válida (o déjala vacía).');
      return;
    }
    const telCheck = validarTelefonoOpcional(nuevoCliTelefono, codigoPais);
    if (!telCheck.valido) {
      setErrorCrearCliente(telCheck.error ?? 'Número de teléfono inválido.');
      return;
    }
    setCreandoCliente(true);
    try {
      const nuevo = await crearCliente({
        Nombre: nombreLimpio,
        Correo: correoLimpio,
        Teléfono: telCheck.valor,
        Nro_cedula: '',
        Edad: edadNum,
        Género: '',
        Canal_captacion: 'Estudio',
        Alergias: '',
        Consentimiento: nuevoCliConsentimiento,
        Tipo_cliente: 'Nuevo',
        Notas: '',
        Estilo_deseado: '',
        Color_deseado: '',
        Nivel_detalle_deseado: '',
        Imagen_referencia_url: '',
      });
      setClienteCreadoLocal(nuevo);
      setClienteId(nuevo.ID_cliente);
      setMostrarCrearClienteInline(false);
      setNuevoCliNombre('');
      setNuevoCliCorreo('');
      setNuevoCliTelefono('');
      setNuevoCliEdad('');
      setNuevoCliConsentimiento(false);
    } catch (err) {
      setErrorCrearCliente(
        err instanceof Error
          ? err.message
          : 'No se pudo crear el cliente. Intenta de nuevo.',
      );
    } finally {
      setCreandoCliente(false);
    }
  };

  const handleAvanzarPaso = () => {
    setErrorForm(null);
    if (pasoNueva === 1) {
      if (!modoRitualNueva) {
        setErrorForm('Elige una opción para continuar.');
        return;
      }
      setPasoNueva(2);
      return;
    }
    if (pasoNueva === 2) {
      if (!clienteSeleccionado) {
        setErrorForm('Selecciona o crea un cliente antes de continuar.');
        return;
      }
      setPasoNueva(3);
    }
  };

  const handleGuardarSesion = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorForm(null);
    setAvisoCorreo(null);
    setAvisoCalendar(null);

    if (!clienteSeleccionado) {
      setErrorForm('No se puede crear una sesión sin un cliente existente.');
      return;
    }

    const sinRitual = modoRitualNueva === 'sin_ritual';
    setGuardando(true);
    try {
      const creada = await crearSesion(
        {
          Cliente_ID: clienteSeleccionado.ID_cliente,
          Correo_cliente: normalizarCorreo(clienteSeleccionado.Correo),
          Fecha_sesión: fechaSesion,
          Bloque_I: sinRitual ? '' : bloqueI,
          Bloque_II: sinRitual ? '' : bloqueII,
          Bloque_III: sinRitual ? '' : bloqueIII,
          Matiz_III: sinRitual ? '' : matizIII,
          Bloque_IV: sinRitual ? '' : bloqueIV,
          Consistencia_peso: sinRitual ? '' : consistenciaPeso,
          Consistencia_ritmo: sinRitual ? '' : consistenciaRitmo,
          Consistencia_vacio: sinRitual ? '' : consistenciaVacio,
          Consistencia_puntaje: sinRitual ? null : consistenciaPreview.puntaje,
          Detalle_V: sinRitual ? '' : detalleV,
          Origen_V: sinRitual ? '' : origenV,
          Transformación_V: sinRitual ? '' : transformacionV,
          Nombre_V: sinRitual ? '' : nombreV,
          Notas_sesión: sinRitual
            ? actualizarNotasGenerales('', obtenerNotasGenerales(notasSesion))
            : notasSesion,
          Estilo: estilo,
          Tamaño: tamano,
          Zona: zona,
          Sesiones_estimadas: sesionesEstimadas,
          Nivel_detalle: nivelDetalle,
          Cover_up: coverUp,
          Monto_acordado: montoAcordado,
          Tipo_monto: tipoMonto,
          Notas_pago: notasPago,
          Presupuesto_cliente: '',
          Analisis_presupuesto: '',
          Estado: estado,
        },
        {
          nombreCliente: clienteSeleccionado.Nombre,
          onNotificacion: (res) => setAvisoCorreo(res),
        },
      );

      setUltimaSesionGuardada(creada);
      setFiltroClienteId(clienteSeleccionado.ID_cliente);
      limpiarFormulario();
      if ((creada.Estado || '').trim() === 'Confirmada') {
        const resInmediato = onSolicitarSyncGoogleCalendar?.({
          tipo: 'crear',
          sesion: creada,
          cliente: clienteSeleccionado,
          onResultado: (res) => setAvisoCalendar(res),
        });
        if (resInmediato) {
          setAvisoCalendar(resInmediato);
        }
      }
    } catch (err) {
      setErrorForm(
        err instanceof Error ? err.message : 'No se pudo guardar la sesión.',
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="w-full max-w-full min-w-0 overflow-x-clip space-y-6 sm:space-y-8">
      <ImportarInvitacionModal
        abierto={modalImportarAbierto}
        onCerrar={() => setModalImportarAbierto(false)}
        clientes={clientes}
        sesiones={sesiones}
        artistas={artistas}
        artistaActualUid={artistaActualUid}
        esDueno={esDueno}
        onImportado={(sesionCreada) => {
          setUltimaSesionGuardada(sesionCreada);
          setAvisoCorreo(null);
          setAvisoCalendar(null);
        }}
      />
      {mensajeNotificacion && (
        <div className="no-print dinky-paper-sheet px-4 py-3 text-sm text-[var(--color-texto-oscuro)] flex items-center justify-between gap-3">
          <span>{mensajeNotificacion}</span>
          {onLimpiarMensajeNotificacion && (
            <button
              type="button"
              onClick={onLimpiarMensajeNotificacion}
              className="text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] whitespace-nowrap"
            >
              Cerrar
            </button>
          )}
        </div>
      )}
      {/* Resultado automático + Cédula de Autor tras guardar */}
      {ultimaSesionGuardada && (
        <section
          aria-live="polite"
          className="space-y-4"
        >
          <div className="no-print dinky-paper-sheet p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <BinderClip />
            <div className="flex items-start gap-3">
              {ultimaSesionGuardada.Arquetipo === 'No definido' ? (
                <Info className="w-5 h-5 text-[var(--color-texto-oscuro-suave)] shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <CheckCircle2
                  className="w-5 h-5 text-[var(--color-acento-secundario)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              <div>
                <div className="text-sm font-semibold text-[var(--color-texto-oscuro)]">
                  Sesión {ultimaSesionGuardada.ID_sesion} guardada
                </div>
                <div className="text-xs text-[var(--color-texto-oscuro-suave)]">
                  {ultimaSesionGuardada.Arquetipo === 'No definido'
                    ? 'Falta uno o más bloques (I–IV): el arquetipo quedó sin definir y el diagnóstico automático vacío.'
                    : 'Cálculo determinista completado en el servidor.'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <DinkyMotionButton
                type="button"
                onClick={() => onVerDetalleSesion(ultimaSesionGuardada.ID_sesion)}
                className="px-3.5 py-2 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                Ver detalle completo
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </DinkyMotionButton>
              <button
                type="button"
                onClick={() => {
                  setUltimaSesionGuardada(null);
                  setAvisoCalendar(null);
                }}
                className="text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] whitespace-nowrap"
              >
                Cerrar
              </button>
            </div>
          </div>

          {avisoCorreo?.mensaje && (
            <div
              className={`no-print p-3 border rounded-[4px] text-xs ${
                avisoCorreo.enviado
                  ? 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)] text-[var(--color-exito)]'
                  : 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-media)] text-[var(--color-advertencia)]'
              }`}
            >
              {avisoCorreo.mensaje}
            </div>
          )}

          {avisoCalendar && (
            <div
              role={avisoCalendar.tipo === 'ok' ? 'status' : 'alert'}
              className={`no-print p-3 border rounded-[4px] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                avisoCalendar.tipo === 'ok'
                  ? 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)] text-[var(--color-exito)]'
                  : avisoCalendar.tipo === 'error'
                    ? 'bg-[var(--color-error-fondo)] border-[var(--color-error-borde)] text-[var(--color-error)]'
                    : 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-media)] text-[var(--color-advertencia)]'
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

          {sesionTieneArquetipoPendienteDeAnalizar(ultimaSesionGuardada) && (
            <div
              role="status"
              className="no-print p-4 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] flex items-start gap-3"
            >
              <AlertTriangle
                className="w-5 h-5 text-[var(--color-advertencia)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-[var(--color-advertencia)]">
                Arquetipo pendiente de analizar. Este cliente hizo el descubrimiento. Completa los bloques V en la sesión.
              </p>
            </div>
          )}

          <Suspense fallback={<LazyViewFallback variant="card" />}>
            <CedulaAutorCard
              sesion={ultimaSesionGuardada}
              cliente={mapaClientes.get(ultimaSesionGuardada.Cliente_ID) ?? null}
              perfilEstudio={perfilEstudio}
            />
          </Suspense>
        </section>
      )}

      {/* Capturas automáticas de visitantes del enlace de invitación */}
      <CapturasInvitadosPanel
        clientes={clientes}
        sesiones={sesiones}
        artistaActualUid={artistaActualUid}
        esDueno={esDueno}
        onImportado={(sesionCreada) => {
          setUltimaSesionGuardada(sesionCreada);
          setAvisoCorreo(null);
          setAvisoCalendar(null);
        }}
        onVerDetalleSesion={(sesionId) => onVerDetalleSesion(sesionId)}
      />

      {/* NUEVA.1 — Asistente paso a paso de nueva sesión con ramas */}
      <section className="no-print dinky-paper-sheet p-5 sm:p-6">
        <BinderClip />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/15 pb-4 mb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-acento-secundario)]">
                Paso {pasoNueva} de 3
              </span>
              {modoRitualNueva && (
                <span className="text-[11px] px-2 py-0.5 rounded-[4px] bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/15 text-[var(--color-texto-oscuro)] font-medium">
                  {modoRitualNueva === 'si_hecho'
                    ? 'Ya hizo el ritual'
                    : modoRitualNueva === 'hacer_ahora'
                      ? 'Hacer ritual ahora'
                      : 'Sin ritual'}
                </span>
              )}
            </div>
            <h2 className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)] mt-1">
              Nueva sesión
            </h2>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
              Responde si el cliente ya realizó el ritual para mostrar solo los pasos que aplican.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <DinkyMotionButton
              type="button"
              onClick={() => setModalImportarAbierto(true)}
              className="px-3.5 py-2 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-papel-claro)] text-xs font-semibold text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
              Importar de WhatsApp / Correo
            </DinkyMotionButton>
            <CalendarPlus className="w-5 h-5 text-[var(--color-texto-oscuro-suave)] shrink-0 hidden sm:block" aria-hidden="true" />
          </div>
        </div>

        {/* Barra de progreso del asistente */}
        <div className="flex gap-1.5 mb-6" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                n <= pasoNueva ? 'bg-[var(--color-acento-secundario)]' : 'bg-[var(--color-texto-oscuro)]/15'
              }`}
            />
          ))}
        </div>

        <form onSubmit={handleGuardarSesion} className="space-y-6">
          {/* PASO 1 — PREGUNTA CON RAMAS */}
          {pasoNueva === 1 && (
            <div className="space-y-4">
              <div>
                <h3 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                  ¿El cliente ya hizo el ritual?
                </h3>
                {clienteSeleccionado && (
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-1">
                    Cliente preseleccionado:{' '}
                    <strong className="text-[var(--color-texto-oscuro)]">
                      {clienteSeleccionado.Nombre}
                    </strong>{' '}
                    ({normalizarCorreo(clienteSeleccionado.Correo)})
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <button
                  type="button"
                  onClick={() => {
                    setErrorForm(null);
                    setModoRitualNueva('si_hecho');
                  }}
                  className={`p-4 rounded-[4px] border-2 text-left transition-all space-y-2 ${
                    modoRitualNueva === 'si_hecho'
                      ? 'border-[var(--color-acento-secundario)] bg-[var(--color-acento-secundario-fondo)]'
                      : 'border-[var(--color-texto-oscuro)]/15 bg-white/75 hover:border-[var(--color-texto-oscuro)]/35'
                  }`}
                >
                  <CheckCircle2
                    className={`w-5 h-5 ${
                      modoRitualNueva === 'si_hecho'
                        ? 'text-[var(--color-acento-secundario)]'
                        : 'text-[var(--color-texto-oscuro-suave)]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                    Sí, ya lo hizo
                  </div>
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                    Busca al cliente, revisa sus bloques I–IV y verbalización en lectura y pasa a los datos operativos.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setErrorForm(null);
                    setModoRitualNueva('hacer_ahora');
                  }}
                  className={`p-4 rounded-[4px] border-2 text-left transition-all space-y-2 ${
                    modoRitualNueva === 'hacer_ahora'
                      ? 'border-[var(--color-acento-secundario)] bg-[var(--color-acento-secundario-fondo)]'
                      : 'border-[var(--color-texto-oscuro)]/15 bg-white/75 hover:border-[var(--color-texto-oscuro)]/35'
                  }`}
                >
                  <Sparkles
                    className={`w-5 h-5 ${
                      modoRitualNueva === 'hacer_ahora'
                        ? 'text-[var(--color-acento-secundario)]'
                        : 'text-[var(--color-texto-oscuro-suave)]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                    No, lo haremos ahora
                  </div>
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                    Abre el ritual público en el móvil o tablet del estudio y luego selecciona al cliente creado.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setErrorForm(null);
                    setModoRitualNueva('sin_ritual');
                    limpiarBloquesRitual();
                  }}
                  className={`p-4 rounded-[4px] border-2 text-left transition-all space-y-2 ${
                    modoRitualNueva === 'sin_ritual'
                      ? 'border-[var(--color-acento-secundario)] bg-[var(--color-acento-secundario-fondo)]'
                      : 'border-[var(--color-texto-oscuro)]/15 bg-white/75 hover:border-[var(--color-texto-oscuro)]/35'
                  }`}
                >
                  <XCircle
                    className={`w-5 h-5 ${
                      modoRitualNueva === 'sin_ritual'
                        ? 'text-[var(--color-acento-secundario)]'
                        : 'text-[var(--color-texto-oscuro-suave)]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                    No, no se hará ritual
                  </div>
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                    Elige o crea un cliente y registra solo los datos operativos. El arquetipo quedará como «No definido».
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* PASO 2 — SEGÚN LA RAMA ELEGIDA */}
          {pasoNueva === 2 && (
            <div className="space-y-5">
              {modoRitualNueva === 'hacer_ahora' && (
                <div className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-acento)]/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                      Paso guiado: abre el ritual con el cliente
                    </h3>
                    <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                      Se abrirá el formulario público en una pestaña nueva para completarlo en el móvil o tablet del estudio. Al terminar, regresa aquí y selecciona al cliente.
                    </p>
                  </div>
                  <a
                    href="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="self-start sm:self-auto px-4 py-2.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    Abrir el ritual
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}

              {modoRitualNueva === 'sin_ritual' && (
                <div
                  role="note"
                  className="p-3.5 rounded-[4px] border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] text-xs text-[var(--color-texto-oscuro-suave)] flex items-start gap-2.5"
                >
                  <Info
                    className="w-4 h-4 text-[var(--color-acento-secundario)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Esta sesión se creará sin ritual: el arquetipo quedará como{' '}
                    <strong className="text-[var(--color-texto-oscuro)]">«No definido»</strong> y no se mostrarán bloques I–IV ni verbalización.
                  </span>
                </div>
              )}

              {/* Selector con búsqueda por nombre o correo */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <label
                    htmlFor="nueva-sesion-buscar-cliente"
                    className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
                  >
                    Selecciona al cliente
                  </label>
                  {modoRitualNueva === 'sin_ritual' && (
                    <button
                      type="button"
                      onClick={() => {
                        setErrorCrearCliente(null);
                        setMostrarCrearClienteInline((v) => !v);
                      }}
                      className="self-start sm:self-auto px-3 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      {mostrarCrearClienteInline
                        ? 'Cancelar nuevo cliente'
                        : 'Crear cliente nuevo'}
                    </button>
                  )}
                </div>

                {mostrarCrearClienteInline && modoRitualNueva === 'sin_ritual' ? (
                  <div className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/20 space-y-3">
                    <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                      Crear cliente nuevo
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                          Nombre *
                        </label>
                        <input
                          type="text"
                          value={nuevoCliNombre}
                          onChange={(e) => setNuevoCliNombre(e.target.value)}
                          placeholder="Ej. Ana Pérez"
                          className="dinky-input-paper w-full px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                          Correo *
                        </label>
                        <input
                          type="email"
                          value={nuevoCliCorreo}
                          onChange={(e) => setNuevoCliCorreo(e.target.value)}
                          placeholder="ana@correo.com"
                          className="dinky-input-paper w-full px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                          Teléfono
                        </label>
                        <TelefonoInput
                          value={nuevoCliTelefono}
                          codigoPais={codigoPais}
                          onChange={setNuevoCliTelefono}
                          inputClassName="px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                          Edad (opcional)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={120}
                          value={nuevoCliEdad}
                          onChange={(e) => setNuevoCliEdad(e.target.value)}
                          className="dinky-input-paper w-full px-3 py-2 text-sm font-mono"
                        />
                      </div>
                    </div>
                    <label
                      htmlFor="nuevo-cli-consentimiento"
                      className="flex items-start gap-2.5 cursor-pointer pt-1"
                    >
                      <input
                        id="nuevo-cli-consentimiento"
                        type="checkbox"
                        checked={nuevoCliConsentimiento}
                        onChange={(e) =>
                          setNuevoCliConsentimiento(e.target.checked)
                        }
                        className="mt-0.5 w-4 h-4 accent-[var(--color-acento-secundario)] rounded-[2px] cursor-pointer"
                      />
                      <span className="text-xs text-[var(--color-texto-oscuro)] leading-snug">
                        <span className="font-semibold">
                          Consentimiento aceptado
                        </span>
                        <span className="block text-[11px] text-[var(--color-texto-oscuro-suave)]">
                          Márcalo si el cliente otorgó su consentimiento en
                          persona.
                        </span>
                      </span>
                    </label>
                    {errorCrearCliente && (
                      <p className="text-xs text-[var(--color-error)]" role="alert">
                        {errorCrearCliente}
                      </p>
                    )}
                    <div className="flex justify-end">
                      <DinkyMotionButton
                        type="button"
                        disabled={creandoCliente}
                        onClick={() => void handleCrearClienteInline()}
                        className="px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] disabled:opacity-60"
                      >
                        {creandoCliente
                          ? TONO_DINKY.cargando
                          : 'Guardar y seleccionar cliente'}
                      </DinkyMotionButton>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="relative">
                      <Search
                        className="w-4 h-4 text-[var(--color-texto-oscuro-suave)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="nueva-sesion-buscar-cliente"
                        type="search"
                        value={busquedaClienteNueva}
                        onChange={(e) =>
                          setBusquedaClienteNueva(e.target.value)
                        }
                        placeholder="Buscar cliente por nombre o correo..."
                        className="dinky-input-paper w-full pl-9 pr-3 py-2 text-sm"
                      />
                    </div>
                    <select
                      value={clienteId}
                      onChange={(e) => setClienteId(e.target.value)}
                      className="dinky-input-paper w-full px-3 py-2.5 text-sm"
                    >
                      <option value="">
                        Seleccionar cliente ({clientesFiltradosNueva.length})...
                      </option>
                      {clientesFiltradosNueva.map((c) => (
                        <option key={c.ID_cliente} value={c.ID_cliente}>
                          {c.Nombre} — {c.Correo} ({c.ID_cliente})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {clienteSeleccionado && (
                  <p className="text-xs font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums">
                    Cliente seleccionado:{' '}
                    <strong className="text-[var(--color-texto-oscuro)] font-sans">
                      {clienteSeleccionado.Nombre}
                    </strong>{' '}
                    · {normalizarCorreo(clienteSeleccionado.Correo)}
                  </p>
                )}
              </div>

              {/* Resumen de bloques I–IV y verbalización en MODO LECTURA (solo si hizo o hizo ahora el ritual) */}
              {clienteSeleccionado &&
                (modoRitualNueva === 'si_hecho' ||
                  modoRitualNueva === 'hacer_ahora') && (
                  <div className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/10 pb-2">
                      <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                        Lectura del ritual (solo lectura)
                      </h4>
                      {sesionRitualCargadaId && (
                        <span className="font-mono text-[11px] text-[var(--color-acento-secundario)]">
                          Cargado desde {sesionRitualCargadaId}
                        </span>
                      )}
                    </div>

                    {!tieneRitualCargado ? (
                      <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                        Este cliente todavía no tiene bloques I–IV ni verbalización registrados. Puedes continuar y completarlos luego en el Detalle de Sesión (o esperar a que termine el ritual público).
                      </p>
                    ) : (
                      <div className="space-y-3">
                        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                          <div className="p-2.5 bg-white rounded-[4px] border border-[var(--color-texto-oscuro)]/10">
                            <dt className="text-[10px] uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                              Bloque I
                            </dt>
                            <dd className="font-medium text-[var(--color-texto-oscuro)] mt-0.5">
                              {bloqueI || '—'}
                            </dd>
                          </div>
                          <div className="p-2.5 bg-white rounded-[4px] border border-[var(--color-texto-oscuro)]/10">
                            <dt className="text-[10px] uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                              Bloque II
                            </dt>
                            <dd className="font-medium text-[var(--color-texto-oscuro)] mt-0.5">
                              {bloqueII || '—'}
                            </dd>
                          </div>
                          <div className="p-2.5 bg-white rounded-[4px] border border-[var(--color-texto-oscuro)]/10">
                            <dt className="text-[10px] uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                              Bloque III
                            </dt>
                            <dd className="font-medium text-[var(--color-texto-oscuro)] mt-0.5">
                              {bloqueIII || '—'}
                            </dd>
                          </div>
                          <div className="p-2.5 bg-white rounded-[4px] border border-[var(--color-texto-oscuro)]/10">
                            <dt className="text-[10px] uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                              Bloque IV
                            </dt>
                            <dd className="font-medium text-[var(--color-texto-oscuro)] mt-0.5">
                              {bloqueIV || '—'}
                            </dd>
                          </div>
                        </dl>

                        {(verbalizacionCargada.Intento_1 ||
                          verbalizacionCargada.Intento_2 ||
                          verbalizacionCargada.Intento_3 ||
                          verbalizacionCargada.Sintesis_figura) && (
                          <div className="p-3 bg-white rounded-[4px] border border-[var(--color-texto-oscuro)]/10 text-xs space-y-1">
                            <span className="block text-[10px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)] font-semibold">
                              Verbalización registrada
                            </span>
                            {verbalizacionCargada.Sintesis_figura && (
                              <p className="text-[var(--color-texto-oscuro)]">
                                <strong>Síntesis:</strong>{' '}
                                {verbalizacionCargada.Sintesis_figura}
                              </p>
                            )}
                            {verbalizacionCargada.Intento_1 && (
                              <p className="text-[var(--color-texto-oscuro-suave)]">
                                <strong>Intento 1:</strong>{' '}
                                {verbalizacionCargada.Intento_1}
                              </p>
                            )}
                            {verbalizacionCargada.Intento_2 && (
                              <p className="text-[var(--color-texto-oscuro-suave)]">
                                <strong>Intento 2:</strong>{' '}
                                {verbalizacionCargada.Intento_2}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
            </div>
          )}

          {/* PASO 3 — DATOS OPERATIVOS */}
          {pasoNueva === 3 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--color-texto-oscuro)]/10">
                <div>
                  <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                    Datos operativos de la sesión
                  </h3>
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                    Cliente:{' '}
                    <strong className="text-[var(--color-texto-oscuro)]">
                      {clienteSeleccionado?.Nombre || '—'}
                    </strong>
                    {modoRitualNueva === 'sin_ritual'
                      ? ' · Sin ritual (arquetipo: No definido)'
                      : sesionRitualCargadaId
                        ? ` · Ritual cargado desde ${sesionRitualCargadaId}`
                        : ' · Ritual pendiente de completar en detalle'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                    Fecha de sesión
                  </label>
                  <input
                    type="date"
                    value={fechaSesion}
                    onChange={(e) => setFechaSesion(e.target.value)}
                    className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </div>
                <ZonaSelectField value={zona} onChange={setZona} />
                <EstiloSelectField value={estilo} onChange={setEstilo} />
                <TamanoSelectField value={tamano} onChange={setTamano} />

                <div>
                  <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                    Sesiones estimadas
                  </label>
                  <input
                    type="text"
                    value={sesionesEstimadas}
                    onChange={(e) => setSesionesEstimadas(e.target.value)}
                    className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                    Nivel de detalle
                  </label>
                  <input
                    type="text"
                    value={nivelDetalle}
                    onChange={(e) => setNivelDetalle(e.target.value)}
                    className="dinky-input-paper w-full px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                    Cover up
                  </label>
                  <select
                    value={coverUp}
                    onChange={(e) => setCoverUp(e.target.value)}
                    className="dinky-input-paper w-full px-3 py-2 text-sm"
                  >
                    <option value="No">No</option>
                    <option value="Sí">Sí</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                    Estado
                  </label>
                  <select
                    value={estado}
                    onChange={(e) => setEstado(e.target.value)}
                    className="dinky-input-paper w-full px-3 py-2 text-sm"
                  >
                    {ESTADOS_SESION.map((est) => (
                      <option key={est} value={est}>
                        {est}
                      </option>
                    ))}
                  </select>
                </div>

                <MontoAcordadoField
                  montoAcordado={montoAcordado}
                  tipoMonto={tipoMonto}
                  notasPago={notasPago}
                  onChange={({ Monto_acordado, Tipo_monto, Notas_pago }) => {
                    setMontoAcordado(Monto_acordado);
                    setTipoMonto(Tipo_monto);
                    setNotasPago(Notas_pago);
                  }}
                />

                <div className="sm:col-span-2 lg:col-span-4">
                  <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                    Notas de la sesión
                  </label>
                  <textarea
                    rows={2}
                    value={obtenerNotasGenerales(notasSesion)}
                    onChange={(e) =>
                      setNotasSesion(
                        actualizarNotasGenerales(notasSesion, e.target.value),
                      )
                    }
                    className="dinky-input-paper w-full px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {errorForm && (
            <div
              role="alert"
              className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]"
            >
              {errorForm}
            </div>
          )}

          {/* Navegación del asistente */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--color-texto-oscuro)]/15">
            <div className="flex items-center gap-2">
              {pasoNueva > 1 && (
                <DinkyMotionButton
                  type="button"
                  disabled={guardando}
                  onClick={() => {
                    setErrorForm(null);
                    setPasoNueva((p) => (p === 3 ? 2 : 1));
                  }}
                  className="px-4 py-2 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro)] text-xs sm:text-sm font-medium rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  Atrás
                </DinkyMotionButton>
              )}
              <button
                type="button"
                onClick={limpiarFormulario}
                className="px-3 py-2 text-xs sm:text-sm font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] whitespace-nowrap"
              >
                Reiniciar
              </button>
            </div>

            {pasoNueva < 3 ? (
              <DinkyMotionButton
                type="button"
                onClick={handleAvanzarPaso}
                className="px-5 py-2.5 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-xs sm:text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                Siguiente
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </DinkyMotionButton>
            ) : (
              <DinkyMotionButton
                type="submit"
                disabled={guardando || !clienteSeleccionado}
                className="px-5 py-2.5 bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] text-xs sm:text-sm font-semibold rounded-[4px] hover:bg-[var(--color-acento-secundario-oscuro)] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {guardando ? TONO_DINKY.cargando : 'Guardar sesión y calcular'}
              </DinkyMotionButton>
            )}
          </div>
        </form>
      </section>

      {/* Historial de sesiones filtrable por cliente, estado o arquetipo */}
      <section className="no-print dinky-paper-sheet w-full max-w-full min-w-0 overflow-x-clip">
        <BinderClip />
        <div className="px-3.5 sm:px-6 py-3.5 sm:py-4 border-b border-[var(--color-texto-oscuro)]/15 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              Todas las sesiones
            </h2>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5 tabular-nums">
              {sesionesFiltradas.length} sesiones mostradas
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0 w-full lg:w-auto">
            <div className="relative w-full sm:w-auto min-w-0">
              <Search
                className="w-3.5 h-3.5 text-[var(--color-texto-oscuro-suave)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={busquedaCodigo}
                onChange={(e) => setBusquedaCodigo(e.target.value)}
                placeholder="Código de cita (ej. BGRR63)"
                aria-label="Buscar por código de cita"
                className="dinky-input-paper w-full sm:w-56 pl-8 pr-3 py-2 text-xs font-mono uppercase placeholder:normal-case placeholder:font-sans"
              />
            </div>

            <select
              value={filtroClienteId}
              onChange={(e) => setFiltroClienteId(e.target.value)}
              aria-label="Filtrar por cliente"
              className="dinky-input-paper w-full sm:w-auto px-3 py-2 text-xs"
            >
              <option value="TODOS">Todos los clientes</option>
              {clientes.map((c) => (
                <option key={c.ID_cliente} value={c.ID_cliente}>
                  {c.Nombre} ({c.Correo})
                </option>
              ))}
            </select>

            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              aria-label="Filtrar por estado"
              className="dinky-input-paper px-3 py-2 text-xs"
            >
              <option value="TODOS">Todos los estados</option>
              {ESTADOS_SESION.map((est) => (
                <option key={est} value={est}>
                  {est}
                </option>
              ))}
            </select>

            <select
              value={filtroArquetipo}
              onChange={(e) => setFiltroArquetipo(e.target.value)}
              aria-label="Filtrar por arquetipo"
              className="dinky-input-paper px-3 py-2 text-xs"
            >
              <option value="TODOS">Todos los arquetipos</option>
              {ARQUETIPOS_OPCIONES.map((arq) => (
                <option key={arq} value={arq}>
                  {arq}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              <label
                htmlFor="filtro-semaforo-validez"
                className="text-xs font-medium text-[var(--color-texto-oscuro-suave)] whitespace-nowrap"
              >
                Semáforo de validez
              </label>
              <select
                id="filtro-semaforo-validez"
                value={filtroSemaforo}
                onChange={(e) =>
                  setFiltroSemaforo(e.target.value as FiltroSemaforoValidez)
                }
                className="dinky-input-paper px-3 py-2 text-xs"
              >
                <option value="TODOS">Todos</option>
                <option value="valido">Válido</option>
                <option value="a_validar">A validar</option>
                <option value="azaroso">Azaroso</option>
              </select>
            </div>
          </div>
        </div>

        {filtroEspecial && (
          <div
            role="status"
            className="mx-6 mt-4 px-4 py-2.5 bg-[var(--color-papel)]/65 border border-[var(--color-texto-oscuro)]/20 rounded-[4px] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-texto-oscuro)]"
          >
            <span className="font-medium">
              Filtro activo: {ETIQUETAS_FILTRO_ESPECIAL_SESION[filtroEspecial]}
            </span>
            <button
              type="button"
              onClick={() => setFiltroEspecial(null)}
              className="font-medium text-[var(--color-acento-secundario)] hover:underline whitespace-nowrap"
            >
              Quitar filtro
            </button>
          </div>
        )}

        {sesionesPendientesAnalizar.length > 0 && (
          <div
            role="status"
            className="mx-6 mt-4 p-4 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="w-5 h-5 text-[var(--color-advertencia)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-[var(--color-advertencia)]">
                Arquetipo pendiente de analizar. Este cliente hizo el descubrimiento. Completa los bloques V en la sesión.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0 pl-8 sm:pl-0">
              {sesionesPendientesAnalizar.slice(0, 4).map((s) => (
                <button
                  key={s.ID_sesion}
                  type="button"
                  onClick={() => onVerDetalleSesion(s.ID_sesion)}
                  className="px-2.5 py-1 bg-[var(--color-papel-claro)] border border-[var(--color-advertencia-media)] text-[var(--color-advertencia)] hover:bg-[var(--color-advertencia-fondo)] rounded-[4px] font-mono text-xs tabular-nums transition-colors whitespace-nowrap"
                >
                  {s.ID_sesion}
                </button>
              ))}
              {sesionesPendientesAnalizar.length > 4 && (
                <span className="text-xs font-medium text-[var(--color-advertencia)] tabular-nums">
                  +{sesionesPendientesAnalizar.length - 4} más
                </span>
              )}
            </div>
          </div>
        )}

        {cargando ? (
          <div className="p-8 space-y-3">
            <div className="h-10 bg-[var(--color-papel-claro)] rounded animate-pulse" />
            <div className="h-10 bg-[var(--color-papel-claro)] rounded animate-pulse" />
          </div>
        ) : sesionesFiltradas.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--color-texto-oscuro-suave)]">
            {filtroSemaforo !== 'TODOS'
              ? 'No hay sesiones con ese semáforo.'
              : 'No hay sesiones que coincidan con los filtros seleccionados.'}
          </div>
        ) : (
          <div className="w-full max-w-full overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)]/70 text-xs font-medium text-[var(--color-texto-oscuro-suave)]">
                  <th className="py-3 px-4 whitespace-nowrap">Sesión</th>
                  <th className="py-3 px-4 whitespace-nowrap">Cliente</th>
                  <th className="py-3 px-4 whitespace-nowrap">Fecha</th>
                  <th className="py-3 px-4 whitespace-nowrap">Estado</th>
                  <th className="py-3 px-4 whitespace-nowrap">Arquetipo</th>
                  <th className="py-3 px-4 whitespace-nowrap">Consistencia</th>
                  <th className="py-3 px-4 whitespace-nowrap">Presupuesto est.</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-texto-oscuro)]/12 text-sm">
                {sesionesFiltradas.map((s) => {
                  const cli = buscarClienteDeSesion(s, mapaClientesIndice);
                  const infoSemaforo = semaforoPorSesion.get(s.ID_sesion) ?? null;
                  const diagInfo = diagnosticaPorSesion.get(s.ID_sesion) ?? null;
                  const tooltipPresupuestoAtipico =
                    presupuestoAtipicoPorSesion.get(s.ID_sesion) ?? null;
                  const codigoSesion = (
                    s.Codigo_cita ||
                    sesionCodigos[s.ID_sesion] ||
                    ''
                  ).trim();
                  return (
                    <tr
                      key={s.ID_sesion}
                      onClick={() => onVerDetalleSesion(s.ID_sesion)}
                      className="cursor-pointer hover:bg-[var(--color-papel-claro)]/65 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-mono text-xs text-[var(--color-texto-oscuro)] tabular-nums flex items-center gap-1.5">
                          <span>{s.ID_sesion}</span>
                          {codigoSesion && (
                            <span className="px-1.5 py-0.5 bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/20 rounded-[4px] text-[11px] text-[var(--color-texto-oscuro-suave)]">
                              {codigoSesion}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[var(--color-texto-oscuro-suave)] truncate max-w-[200px]">
                          {s.Zona || 'Zona sin definir'}
                          {s.Piezas && s.Piezas.length > 1
                            ? ` (${s.Piezas.length} piezas)`
                            : ''}
                        </div>
                        {diagInfo?.requiere && (
                          <div className="mt-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onVerDetalleSesion(s.ID_sesion, {
                                  abrirRecomendaciones: true,
                                });
                              }}
                              title={`${diagInfo.motivo} Haz clic para ver las recomendaciones de consulta.`}
                              className="inline-flex items-center gap-1 px-2 py-0.5 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] hover:bg-[var(--color-advertencia-fondo)] text-[var(--color-advertencia)] rounded-[4px] text-[11px] font-semibold transition-colors whitespace-nowrap"
                            >
                              <AlertTriangle
                                className="w-3 h-3 text-[var(--color-advertencia)] shrink-0"
                                aria-hidden="true"
                              />
                              <span>Sesión diagnóstica</span>
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[var(--color-texto-oscuro)]">
                          {cli?.Nombre ?? 'Cliente'}
                        </div>
                        <div className="text-xs font-mono text-[var(--color-texto-oscuro-suave)]">
                          {s.Correo_cliente}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-[var(--color-texto-oscuro-suave)] whitespace-nowrap">
                        {s.Fecha_sesión || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <EstadoMetalBadge estado={s.Estado} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-sm font-medium text-[var(--color-texto-oscuro)] whitespace-nowrap">
                          {s.Arquetipo || 'No definido'}
                        </div>
                        {!s.Fecha_sesión && s.Arquetipo && s.Arquetipo !== 'No definido' && (
                          <div className="mt-0.5 text-[11px] font-medium text-[var(--color-acento-secundario)] whitespace-nowrap">
                            Sin fecha · Enviar arquetipo
                          </div>
                        )}
                        {sesionTieneArquetipoPendienteDeAnalizar(s) && (
                          <div
                            className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-advertencia)] whitespace-nowrap"
                            title="Arquetipo pendiente de analizar. Este cliente hizo el descubrimiento. Completa los bloques V en la sesión."
                          >
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Completar bloques V</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--color-texto-oscuro-suave)] whitespace-nowrap">
                        <div>{s.Consistencia || '—'}</div>
                        {infoSemaforo && (
                          <div
                            className={`mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium ${infoSemaforo.claseTexto}`}
                            title={`Calidad del ritual: ${infoSemaforo.calidad}`}
                          >
                            <span
                              aria-hidden="true"
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${infoSemaforo.claseDot}`}
                            />
                            <span>{infoSemaforo.etiqueta}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-[var(--color-texto-oscuro)] whitespace-nowrap">
                        <div>{s.Presupuesto_estimado || '—'}</div>
                        {tooltipPresupuestoAtipico && (
                          <div className="mt-1">
                            <span
                              title={tooltipPresupuestoAtipico}
                              className="inline-flex items-center gap-1 px-2 py-0.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-claro)] text-[var(--color-error)] rounded-[4px] font-sans text-[11px] font-semibold whitespace-nowrap"
                            >
                              <AlertTriangle
                                className="w-3 h-3 text-[var(--color-error)] shrink-0"
                                aria-hidden="true"
                              />
                              <span>Presupuesto atípico</span>
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className="text-xs font-medium text-[var(--color-acento-secundario)] hover:underline">
                          Ver diagnóstico
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
