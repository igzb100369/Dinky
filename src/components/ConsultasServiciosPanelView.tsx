import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarClock,
  CalendarPlus,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  HelpCircle,
  ImagePlus,
  Inbox,
  Link2,
  Mail,
  MessageCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings2,
  ShieldAlert,
  Sliders,
  StickyNote,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { auth } from '../firebase';
import { BRAND_CONFIG } from '../config/marca';
import { translateNow, useTranslation } from '../i18n';
import { formatFechaHora } from '../utils/formatoRegional';
import {
  type CatalogoServiciosEstudio,
  type CategoriaServicioConfig,
  type CategoriaServicioEstudio,
  clonarCatalogoServiciosDefault,
  construirEnlaceWhatsAppPromo,
  construirUrlDirectaServicio,
  evaluarEstadoVigenciaServicio,
  formatearTextoCupos,
  generarSlugUnicoServicio,
  normalizarSlugServicio,
  obtenerCategoriasCatalogo,
  obtenerNombreCategoria,
  obtenerSlugServicio,
  sumarDiasFechaIso,
  type ServicioEstudioItem,
} from '../data/serviciosEstudio';
import {
  buscarClienteIdPorCorreo,
  crearCliente,
  crearSesion,
  guardarCatalogoServiciosEstudio,
  obtenerCatalogoServiciosEstudio,
  SERVICIOS_ESTUDIO_PRINCIPAL_ID,
} from '../services/dinkyDb';
import {
  anotarMontosUsdConBs,
  formatearEquivalenteBsEtiqueta,
  formatearTasaBcv,
} from '../utils/tasaBcv';
import {
  obtenerMensajeCargaAleatorio,
  TONO_DINKY,
} from '../utils/personalidadDinky';
import { BinderClip, DinkyMotionButton, MetalBadge } from './DinkyMotifs';
import { LazyViewFallback } from './LazyViewFallback';

const CategoriasServicioPanel = React.lazy(() =>
  import('./CategoriasServicioPanel').then((m) => ({
    default: m.CategoriasServicioPanel,
  })),
);

const FaqPanel = React.lazy(() =>
  import('./FaqPanel').then((m) => ({
    default: m.FaqPanel,
  })),
);

interface ConsultasServiciosPanelViewProps {
  tasaBcvActual?: number;
  onIrAParametros?: () => void;
  onIrAClientes?: () => void;
  onAbrirSesion?: (sesionId: string) => void;
}

type EstadoConsultaServicio =
  | 'nueva'
  | 'en_conversacion'
  | 'agendada'
  | 'archivada';

interface ConsultaServicioRegistro {
  id: string;
  nombre: string;
  correo: string;
  telefono?: string;
  interes: string;
  servicioInteresId?: string;
  servicioInteresTitulo?: string;
  estado: EstadoConsultaServicio;
  notasPrivadas: string;
  fechaUltimoContacto?: string;
  clienteId?: string;
  sesionId?: string;
  convertidaEn?: string;
  actualizadaEn?: string;
  creadaEn: string;
  correoEnviado: boolean;
}

type PestanaServiciosPanel = 'catalogo' | 'categorias' | 'marca' | 'faq' | 'consultas';
type SubPestanaEditor = 'general' | 'cliente' | 'interna';
type FiltroCategoria = 'todas' | CategoriaServicioEstudio;
type FiltroEstadoServicio = 'todos' | 'visibles' | 'pausados' | 'vencidos' | 'agotados';
type FiltroEstadoConsulta = 'todas' | EstadoConsultaServicio;

const ESTADOS_CONSULTA_CONFIG: ReadonlyArray<{
  id: EstadoConsultaServicio;
  etiqueta: string;
  badgeClass: string;
  acentoFiltro: string;
}> = [
  {
    id: 'nueva',
    etiqueta: 'Nueva',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
    acentoFiltro: 'border-blue-400/60',
  },
  {
    id: 'en_conversacion',
    etiqueta: 'En conversación',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    acentoFiltro: 'border-amber-400/70',
  },
  {
    id: 'agendada',
    etiqueta: 'Agendada',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    acentoFiltro: 'border-emerald-500/60',
  },
  {
    id: 'archivada',
    etiqueta: 'Archivada',
    badgeClass: 'bg-gray-100 text-gray-700 border-gray-300',
    acentoFiltro: 'border-gray-400/60',
  },
];

const MAX_IMAGE_DATA_URL_CHARS = 240_000;

async function comprimirImagenFlyer(file: File): Promise<string> {
  if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
    throw new Error('Selecciona una imagen JPG, PNG o WebP.');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error('No se pudo leer la imagen seleccionada.'));
      el.src = objectUrl;
    });

    const maxAncho = 880;
    const escalaInicial = Math.min(1, maxAncho / Math.max(1, img.naturalWidth));
    let w = Math.max(1, Math.round(img.naturalWidth * escalaInicial));
    let h = Math.max(1, Math.round(img.naturalHeight * escalaInicial));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas no disponible para optimizar la imagen.');

    for (let intento = 0; intento < 5; intento++) {
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = '#141517';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      const calidad = Math.max(0.5, 0.82 - intento * 0.08);
      const dataUrl = canvas.toDataURL('image/jpeg', calidad);
      if (dataUrl.length <= MAX_IMAGE_DATA_URL_CHARS) {
        return dataUrl;
      }
      w = Math.max(320, Math.round(w * 0.82));
      h = Math.max(320, Math.round(h * 0.82));
    }

    throw new Error(
      'La imagen sigue siendo demasiado pesada. Intenta con una captura o archivo más liviano.',
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function crearNuevoServicio(
  categoria: CategoriaServicioEstudio = 'promocion',
): ServicioEstudioItem {
  const id = `srv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
  return {
    id,
    categoria,
    codigo: categoria === 'lienzo' ? 'LIENZO' : 'NUEVO',
    titulo:
      categoria === 'lienzo'
        ? 'Nueva convocatoria de lienzo'
        : 'Nueva promoción o servicio',
    subtitulo: 'Describe brevemente esta modalidad',
    destacado: false,
    activo: true,
    precioEtiqueta: 'A convenir',
    explicacionCliente:
      'Explica de forma clara y sin prisas qué incluye esta propuesta para tus clientes.',
    incluyeCliente: ['Punto incluido 1', 'Punto incluido 2'],
    condicionesCliente: 'Condiciones de apartado, tamaño, zona o vigencia.',
    guiaTatuador: 'Nota interna privada para tu flujo de trabajo y validación.',
    checklistTatuador: ['Confirmar disponibilidad', 'Confirmar apartado/seña'],
    mensajeWhatsApp: 'HOLA + ME INTERESA ESTA MODALIDAD',
    variables: [
      {
        clave: 'precio',
        etiqueta: 'Precio',
        valor: 'A convenir',
        placeholder: '$0',
      },
      {
        clave: 'condicion',
        etiqueta: 'Condición',
        valor: 'Por cupo',
        placeholder: 'Según agenda',
      },
    ],
  };
}

function normalizarCatalogoSnapshot(cat: CatalogoServiciosEstudio): string {
  return JSON.stringify({
    condicionesGenerales: cat.condicionesGenerales,
    servicios: cat.servicios,
  });
}

function normalizarNumeroWa(tel?: string): string {
  return (tel ?? '').replace(/[^0-9]/g, '');
}

export const ConsultasServiciosPanelView: React.FC<
  ConsultasServiciosPanelViewProps
> = ({ tasaBcvActual, onIrAParametros, onIrAClientes, onAbrirSesion }) => {
  const { regionLocale } = useTranslation();
  const [pestana, setPestana] = useState<PestanaServiciosPanel>('catalogo');
  const [consultas, setConsultas] = useState<ConsultaServicioRegistro[]>([]);
  const [cargandoConsultas, setCargandoConsultas] = useState(true);
  const [errorConsultas, setErrorConsultas] = useState<string | null>(null);
  const [avisoConsultas, setAvisoConsultas] = useState<string | null>(null);
  const [busquedaConsultas, setBusquedaConsultas] = useState('');
  const [filtroEstadoConsulta, setFiltroEstadoConsulta] =
    useState<FiltroEstadoConsulta>('todas');
  const [correoCopiadoId, setCorreoCopiadoId] = useState<string | null>(null);
  const [enlaceCopiadoId, setEnlaceCopiadoId] = useState<string | null>(null);
  const [igCopiadoId, setIgCopiadoId] = useState<string | null>(null);
  const [notasDraft, setNotasDraft] = useState<Record<string, string>>({});
  const [telefonoDraft, setTelefonoDraft] = useState<Record<string, string>>({});
  const [notasExpandidas, setNotasExpandidas] = useState<Record<string, boolean>>({});
  const [actualizandoConsultaId, setActualizandoConsultaId] = useState<string | null>(null);
  const [convirtiendoConsultaId, setConvirtiendoConsultaId] = useState<string | null>(null);
  const [convirtiendoSesionId, setConvirtiendoSesionId] = useState<string | null>(null);
  const [categoriasExisteEnDb, setCategoriasExisteEnDb] = useState(false);

  const [catalogo, setCatalogo] = useState<CatalogoServiciosEstudio>(
    clonarCatalogoServiciosDefault,
  );
  const [snapshotGuardado, setSnapshotGuardado] = useState<string>(() =>
    normalizarCatalogoSnapshot(clonarCatalogoServiciosDefault()),
  );
  const [cargandoCatalogo, setCargandoCatalogo] = useState(true);
  const [guardandoCatalogo, setGuardandoCatalogo] = useState(false);
  const [avisoCatalogo, setAvisoCatalogo] = useState<string | null>(null);
  const [errorCatalogo, setErrorCatalogo] = useState<string | null>(null);
  const [subiendoImagenId, setSubiendoImagenId] = useState<string | null>(null);

  // Estado del selector Master-Detail
  const [servicioSeleccionadoId, setServicioSeleccionadoId] = useState<
    string | null
  >(null);
  const [editorMovilAbierto, setEditorMovilAbierto] = useState(false);
  const [subPestana, setSubPestana] = useState<SubPestanaEditor>('general');
  const [filtroCategoria, setFiltroCategoria] =
    useState<FiltroCategoria>('todas');
  const [filtroEstadoServicio, setFiltroEstadoServicio] =
    useState<FiltroEstadoServicio>('todos');
  const [reactivarFechaDraft, setReactivarFechaDraft] = useState<string>(() =>
    sumarDiasFechaIso(30),
  );
  const [reactivarCupoDraft, setReactivarCupoDraft] = useState<string>('5');
  const [busquedaServicio, setBusquedaServicio] = useState('');
  const [confirmarEliminarId, setConfirmarEliminarId] = useState<string | null>(
    null,
  );
  const [confirmarRestaurar, setConfirmarRestaurar] = useState(false);
  const [mostrarVistaPrevia, setMostrarVistaPrevia] = useState(false);

  // Generador visual de cartel Se Busca Lienzo
  const [disenoLienzoUrl, setDisenoLienzoUrl] = useState<string | null>(null);
  const [generandoCartel, setGenerandoCartel] = useState(false);
  const [cartelGeneradoUrl, setCartelGeneradoUrl] = useState<string | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const cargarConsultas = useCallback(async () => {
    setCargandoConsultas(true);
    setErrorConsultas(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        throw new Error('Sesión de tatuador no disponible.');
      }
      const response = await fetch('/api/consultas-servicios', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await response.json().catch(() => ({}))) as {
        consultas?: ConsultaServicioRegistro[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(
          data.error || 'No pudimos cargar las consultas de servicios.',
        );
      }
      const lista = Array.isArray(data.consultas)
        ? data.consultas.map((c) => ({
            ...c,
            estado:
              c.estado === 'en_conversacion' ||
              c.estado === 'agendada' ||
              c.estado === 'archivada'
                ? c.estado
                : ('nueva' as EstadoConsultaServicio),
            notasPrivadas: typeof c.notasPrivadas === 'string' ? c.notasPrivadas : '',
          }))
        : [];
      setConsultas(lista);
      setNotasDraft((prev) => {
        const next = { ...prev };
        for (const c of lista) {
          if (next[c.id] === undefined) next[c.id] = c.notasPrivadas;
        }
        return next;
      });
      setTelefonoDraft((prev) => {
        const next = { ...prev };
        for (const c of lista) {
          if (next[c.id] === undefined) next[c.id] = c.telefono ?? '';
        }
        return next;
      });
    } catch (err) {
      setErrorConsultas(
        err instanceof Error
          ? err.message
          : 'No pudimos cargar las consultas de servicios.',
      );
    } finally {
      setCargandoConsultas(false);
    }
  }, []);

  const cargarCatalogo = useCallback(async () => {
    setCargandoCatalogo(true);
    setErrorCatalogo(null);
    try {
      const { catalogo: remoto, categoriasExisteEnDb: catsEnDb } =
        await obtenerCatalogoServiciosEstudio({
          soloActivos: false,
        });
      setCatalogo(remoto);
      setCategoriasExisteEnDb(catsEnDb);
      setSnapshotGuardado(normalizarCatalogoSnapshot(remoto));
      setServicioSeleccionadoId((prev) =>
        prev && remoto.servicios.some((s) => s.id === prev)
          ? prev
          : (remoto.servicios[0]?.id ?? null),
      );
    } catch (err) {
      setErrorCatalogo(
        err instanceof Error
          ? err.message
          : 'No pudimos cargar el catálogo desde Firestore.',
      );
      const base = clonarCatalogoServiciosDefault();
      setCatalogo(base);
      setCategoriasExisteEnDb(false);
      setSnapshotGuardado(normalizarCatalogoSnapshot(base));
      setServicioSeleccionadoId(base.servicios[0]?.id ?? null);
    } finally {
      setCargandoCatalogo(false);
    }
  }, []);

  useEffect(() => {
    void cargarConsultas();
    void cargarCatalogo();
  }, [cargarConsultas, cargarCatalogo]);

  useEffect(() => {
    return () => {
      if (cartelGeneradoUrl) URL.revokeObjectURL(cartelGeneradoUrl);
    };
  }, [cartelGeneradoUrl]);

  const tasaBcvUnificada =
    typeof tasaBcvActual === 'number' &&
    Number.isFinite(tasaBcvActual) &&
    tasaBcvActual > 0
      ? tasaBcvActual
      : typeof catalogo.tasaBcvPublica === 'number' &&
          Number.isFinite(catalogo.tasaBcvPublica) &&
          catalogo.tasaBcvPublica > 0
        ? catalogo.tasaBcvPublica
        : 0;

  const snapshotActual = useMemo(
    () => normalizarCatalogoSnapshot(catalogo),
    [catalogo],
  );
  const hayCambiosSinGuardar = snapshotActual !== snapshotGuardado;
  const tamanoCatalogoKb = useMemo(
    () => Math.round(JSON.stringify(catalogo).length / 1024),
    [catalogo],
  );

  const serviciosFiltrados = useMemo(() => {
    const q = busquedaServicio.trim().toLowerCase();
    return catalogo.servicios.filter((s) => {
      if (filtroCategoria !== 'todas' && s.categoria !== filtroCategoria) {
        return false;
      }
      if (filtroEstadoServicio !== 'todos') {
        const vig = evaluarEstadoVigenciaServicio(s);
        if (filtroEstadoServicio === 'visibles' && vig.estado !== 'activo') return false;
        if (filtroEstadoServicio === 'pausados' && vig.estado !== 'pausado') return false;
        if (filtroEstadoServicio === 'vencidos' && vig.estado !== 'vencido') return false;
        if (filtroEstadoServicio === 'agotados' && vig.estado !== 'agotado') return false;
      }
      if (!q) return true;
      return (
        s.titulo.toLowerCase().includes(q) ||
        s.codigo.toLowerCase().includes(q) ||
        s.subtitulo.toLowerCase().includes(q) ||
        s.precioEtiqueta.toLowerCase().includes(q)
      );
    });
  }, [catalogo.servicios, filtroCategoria, filtroEstadoServicio, busquedaServicio]);

  const servicioActivo = useMemo(
    () =>
      catalogo.servicios.find((s) => s.id === servicioSeleccionadoId) ??
      serviciosFiltrados[0] ??
      catalogo.servicios[0] ??
      null,
    [catalogo.servicios, servicioSeleccionadoId, serviciosFiltrados],
  );

  const indiceServicioActivo = useMemo(
    () =>
      servicioActivo
        ? catalogo.servicios.findIndex((s) => s.id === servicioActivo.id)
        : -1,
    [catalogo.servicios, servicioActivo],
  );

  const categorias = useMemo(
    () => obtenerCategoriasCatalogo(catalogo),
    [catalogo],
  );

  const conteosVigencia = useMemo(() => {
    let activos = 0;
    let vencidos = 0;
    let agotados = 0;
    let pausados = 0;
    for (const s of catalogo.servicios) {
      const ev = evaluarEstadoVigenciaServicio(s);
      if (ev.estado === 'activo') activos += 1;
      else if (ev.estado === 'vencido') vencidos += 1;
      else if (ev.estado === 'agotado') agotados += 1;
      else pausados += 1;
    }
    return { activos, vencidos, agotados, pausados };
  }, [catalogo.servicios]);

  const conteosEmbudo = useMemo(() => {
    const base: Record<FiltroEstadoConsulta, number> = {
      todas: consultas.length,
      nueva: 0,
      en_conversacion: 0,
      agendada: 0,
      archivada: 0,
    };
    for (const c of consultas) {
      const est = c.estado ?? 'nueva';
      base[est] = (base[est] ?? 0) + 1;
    }
    return base;
  }, [consultas]);

  const consultasFiltradas = useMemo(() => {
    const q = busquedaConsultas.trim().toLowerCase();
    return consultas.filter((c) => {
      if (
        filtroEstadoConsulta !== 'todas' &&
        (c.estado ?? 'nueva') !== filtroEstadoConsulta
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.nombre.toLowerCase().includes(q) ||
        c.correo.toLowerCase().includes(q) ||
        (c.telefono ?? '').toLowerCase().includes(q) ||
        c.interes.toLowerCase().includes(q) ||
        (c.servicioInteresTitulo ?? '').toLowerCase().includes(q) ||
        (c.notasPrivadas ?? '').toLowerCase().includes(q)
      );
    });
  }, [consultas, filtroEstadoConsulta, busquedaConsultas]);

  const actualizarServicio = (
    id: string,
    patch: Partial<ServicioEstudioItem>,
  ) => {
    setAvisoCatalogo(null);
    setCatalogo((prev) => ({
      ...prev,
      servicios: prev.servicios.map((s) =>
        s.id === id ? { ...s, ...patch } : s,
      ),
    }));
  };

  const moverServicio = (id: string, direccion: -1 | 1) => {
    setAvisoCatalogo(null);
    setCatalogo((prev) => {
      const idx = prev.servicios.findIndex((s) => s.id === id);
      const destino = idx + direccion;
      if (idx < 0 || destino < 0 || destino >= prev.servicios.length) {
        return prev;
      }
      const copia = [...prev.servicios];
      const [movido] = copia.splice(idx, 1);
      copia.splice(destino, 0, movido);
      return { ...prev, servicios: copia };
    });
  };

  const duplicarServicio = (item: ServicioEstudioItem) => {
    setAvisoCatalogo(null);
    const nuevoId = `srv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const nuevoTitulo = `${item.titulo} (copia)`;
    const copia: ServicioEstudioItem = {
      ...JSON.parse(JSON.stringify(item)),
      id: nuevoId,
      slug: generarSlugUnicoServicio(nuevoTitulo, nuevoId),
      titulo: nuevoTitulo,
      activo: false,
      destacado: false,
    };
    setCatalogo((prev) => {
      const idx = prev.servicios.findIndex((s) => s.id === item.id);
      const next = [...prev.servicios];
      next.splice(idx >= 0 ? idx + 1 : next.length, 0, copia);
      return { ...prev, servicios: next };
    });
    setServicioSeleccionadoId(copia.id);
    setSubPestana('general');
    setEditorMovilAbierto(true);
    setAvisoCatalogo(
      'Copia creada en modo pausado. Ajusta los detalles y pulsa Guardar cambios.',
    );
  };

  const eliminarServicio = (id: string) => {
    setAvisoCatalogo(null);
    setConfirmarEliminarId(null);
    setCatalogo((prev) => {
      const restantes = prev.servicios.filter((s) => s.id !== id);
      if (servicioSeleccionadoId === id) {
        setServicioSeleccionadoId(restantes[0]?.id ?? null);
        setEditorMovilAbierto(false);
      }
      return { ...prev, servicios: restantes };
    });
  };

  const agregarServicio = (categoria?: CategoriaServicioEstudio) => {
    setAvisoCatalogo(null);
    const catFinal = categoria || categorias[0]?.id || 'promocion';
    const nuevo = crearNuevoServicio(catFinal);
    nuevo.slug = generarSlugUnicoServicio(nuevo.titulo, nuevo.id);
    setCatalogo((prev) => ({
      ...prev,
      servicios: [...prev.servicios, nuevo],
    }));
    setFiltroCategoria('todas');
    setBusquedaServicio('');
    setServicioSeleccionadoId(nuevo.id);
    setSubPestana('general');
    setEditorMovilAbierto(true);
  };

  const handleCategoriasActualizadas = (
    siguientes: CategoriaServicioConfig[],
    existeEnDb: boolean,
  ) => {
    setCategoriasExisteEnDb(existeEnDb);
    setCatalogo((prev) => ({ ...prev, categorias: siguientes }));
    if (
      filtroCategoria !== 'todas' &&
      !siguientes.some((c) => c.id === filtroCategoria)
    ) {
      setFiltroCategoria('todas');
    }
  };

  const descartarCambios = () => {
    try {
      const previo = JSON.parse(snapshotGuardado) as Pick<
        CatalogoServiciosEstudio,
        'condicionesGenerales' | 'servicios'
      >;
      setCatalogo((curr) => ({
        ...curr,
        condicionesGenerales: previo.condicionesGenerales,
        servicios: previo.servicios,
      }));
      setAvisoCatalogo('Cambios descartados.');
      setErrorCatalogo(null);
      setConfirmarEliminarId(null);
    } catch {
      void cargarCatalogo();
    }
  };

  const actualizarVariable = (
    id: string,
    idx: number,
    patch: { etiqueta?: string; valor?: string },
  ) => {
    setAvisoCatalogo(null);
    setCatalogo((prev) => ({
      ...prev,
      servicios: prev.servicios.map((s) =>
        s.id === id
          ? {
              ...s,
              variables: s.variables.map((v, i) =>
                i === idx ? { ...v, ...patch } : v,
              ),
            }
          : s,
      ),
    }));
  };

  const agregarVariable = (id: string) => {
    setAvisoCatalogo(null);
    setCatalogo((prev) => ({
      ...prev,
      servicios: prev.servicios.map((s) =>
        s.id === id && s.variables.length < 14
          ? {
              ...s,
              variables: [
                ...s.variables,
                {
                  clave: `var_${Date.now().toString(36)}`,
                  etiqueta: 'Nueva variable',
                  valor: '',
                  placeholder: 'Valor visible',
                },
              ],
            }
          : s,
      ),
    }));
  };

  const eliminarVariable = (id: string, idx: number) => {
    setAvisoCatalogo(null);
    setCatalogo((prev) => ({
      ...prev,
      servicios: prev.servicios.map((s) =>
        s.id === id
          ? {
              ...s,
              variables: s.variables.filter((_, i) => i !== idx),
            }
          : s,
      ),
    }));
  };

  const handleSubirImagenServicio = async (
    id: string,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorCatalogo(null);
    setAvisoCatalogo(null);
    setSubiendoImagenId(id);
    try {
      const dataUrl = await comprimirImagenFlyer(file);
      actualizarServicio(id, { imagenUrl: dataUrl });
      setAvisoCatalogo(
        'Imagen cargada y optimizada. Pulsa Guardar cambios para publicarla.',
      );
    } catch (err) {
      setErrorCatalogo(
        err instanceof Error ? err.message : 'No se pudo procesar la imagen.',
      );
    } finally {
      setSubiendoImagenId(null);
    }
  };

  const handleGuardarCatalogo = async () => {
    setErrorCatalogo(null);
    setAvisoCatalogo(null);

    const hayFlyerExcesivo = catalogo.servicios.some(
      (s) => (s.imagenUrl?.length ?? 0) > 280_000,
    );
    if (hayFlyerExcesivo) {
      setErrorCatalogo(
        'Una de las imágenes supera el límite de tamaño por flyer (280 KB). Vuelve a subirla o usa un enlace https://.',
      );
      return;
    }

    setGuardandoCatalogo(true);
    try {
      const guardado = await guardarCatalogoServiciosEstudio(catalogo);
      setCatalogo(guardado);
      setSnapshotGuardado(normalizarCatalogoSnapshot(guardado));
      setAvisoCatalogo(
        'Catálogo y flyers guardados directamente en Firestore y publicados para tus clientes.',
      );
    } catch (err) {
      setErrorCatalogo(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar el catálogo en Firestore.',
      );
    } finally {
      setGuardandoCatalogo(false);
    }
  };

  const generarPosterLienzo = useCallback(
    async (imgDataUrl: string, itemLienzo: ServicioEstudioItem) => {
      setGenerandoCartel(true);
      setErrorCatalogo(null);
      try {
        const cargar = (src: string) =>
          new Promise<HTMLImageElement>((resolve, reject) => {
            const im = new Image();
            if (/^https?:\/\//i.test(src)) {
              im.crossOrigin = 'anonymous';
            }
            im.onload = () => resolve(im);
            im.onerror = () =>
              reject(new Error('No se pudo cargar la imagen para el cartel.'));
            im.src = src;
          });

        const diseno = await cargar(imgDataUrl);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas no disponible.');

        const plantillaCustom = (itemLienzo.imagenUrl ?? '').trim();
        let usoPlantillaPersonalizada = false;

        if (plantillaCustom) {
          try {
            const plantilla = await cargar(plantillaCustom);
            canvas.width = plantilla.naturalWidth || 1080;
            canvas.height = plantilla.naturalHeight || 1920;
            ctx.drawImage(plantilla, 0, 0, canvas.width, canvas.height);

            const W = canvas.width;
            const H = canvas.height;
            const cx = W * 0.495;
            const cy = H * 0.475;
            const sheetW = W * 0.46;
            const sheetH = H * 0.425;
            const angle = (4.8 * Math.PI) / 180;

            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.rect(-sheetW / 2, -sheetH / 2, sheetW, sheetH);
            ctx.clip();

            const ratio =
              diseno.naturalWidth / Math.max(1, diseno.naturalHeight);
            let drawW = sheetW * 0.88;
            let drawH = drawW / ratio;
            if (drawH > sheetH * 0.88) {
              drawH = sheetH * 0.88;
              drawW = drawH * ratio;
            }
            ctx.globalCompositeOperation = 'multiply';
            ctx.drawImage(diseno, -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.restore();
            usoPlantillaPersonalizada = true;
          } catch {
            // Si la imagen externa no permite CORS o falla, genera el cartel neutro de respaldo
          }
        }

        if (!usoPlantillaPersonalizada) {
          const W = 1080;
          const H = 1350;
          canvas.width = W;
          canvas.height = H;
          ctx.fillStyle = '#141517';
          ctx.fillRect(0, 0, W, H);

          ctx.strokeStyle = 'rgba(212, 163, 115, 0.35)';
          ctx.lineWidth = 3;
          ctx.strokeRect(42, 42, W - 84, H - 84);

          ctx.fillStyle = '#D4A373';
          ctx.font = 'bold 58px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillText(itemLienzo.titulo.toUpperCase(), W / 2, 145);

          ctx.fillStyle = '#E6E2DA';
          ctx.font = '28px sans-serif';
          ctx.fillText(
            itemLienzo.subtitulo || itemLienzo.precioEtiqueta,
            W / 2,
            196,
          );

          const sheetW = 760;
          const sheetH = 820;
          const sx = (W - sheetW) / 2;
          const sy = 250;
          ctx.fillStyle = '#F4F1EA';
          ctx.fillRect(sx, sy, sheetW, sheetH);

          const ratio =
            diseno.naturalWidth / Math.max(1, diseno.naturalHeight);
          let drawW = sheetW * 0.86;
          let drawH = drawW / ratio;
          if (drawH > sheetH * 0.86) {
            drawH = sheetH * 0.86;
            drawW = drawH * ratio;
          }
          ctx.save();
          ctx.globalCompositeOperation = 'multiply';
          ctx.drawImage(
            diseno,
            sx + (sheetW - drawW) / 2,
            sy + (sheetH - drawH) / 2,
            drawW,
            drawH,
          );
          ctx.restore();

          ctx.fillStyle = '#D4A373';
          ctx.font = '24px monospace';
          const contacto = [
            catalogo.condicionesGenerales.instagramPublico,
            catalogo.condicionesGenerales.whatsappPublico,
            catalogo.condicionesGenerales.ciudad,
          ]
            .filter(Boolean)
            .join(' · ');
          ctx.fillText(contacto || 'Consulta disponibilidad', W / 2, 1185);

          ctx.fillStyle = '#B8BCC2';
          ctx.font = '22px sans-serif';
          ctx.fillText(
            itemLienzo.precioEtiqueta || 'Aporte único de mesa',
            W / 2,
            1235,
          );
        }

        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/png'),
        );
        if (!blob) throw new Error('No se pudo exportar la imagen.');
        setCartelGeneradoUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
      } catch (err) {
        setErrorCatalogo(
          err instanceof Error ? err.message : 'No se pudo generar el cartel.',
        );
      } finally {
        setGenerandoCartel(false);
      }
    },
    [catalogo.condicionesGenerales],
  );

  const handleSeleccionarDiseno = (
    e: React.ChangeEvent<HTMLInputElement>,
    itemLienzo: ServicioEstudioItem,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDisenoLienzoUrl(reader.result);
        void generarPosterLienzo(reader.result, itemLienzo);
      }
    };
    reader.readAsDataURL(file);
  };

  const copiarCorreoConsulta = async (item: ConsultaServicioRegistro) => {
    try {
      await navigator.clipboard.writeText(item.correo);
      setCorreoCopiadoId(item.id);
      window.setTimeout(() => setCorreoCopiadoId(null), 1800);
    } catch {
      // Ignorar si el navegador bloquea el portapapeles
    }
  };

  const copiarEnlaceServicio = async (item: ServicioEstudioItem) => {
    try {
      const url = construirUrlDirectaServicio(item);
      await navigator.clipboard.writeText(url);
      setEnlaceCopiadoId(item.id);
      setIgCopiadoId(null);
      window.setTimeout(() => setEnlaceCopiadoId(null), 2000);
    } catch {
      // Ignorar si el navegador bloquea el portapapeles
    }
  };

  const copiarEnlaceParaInstagram = async (item: ServicioEstudioItem) => {
    try {
      const url = construirUrlDirectaServicio(item);
      await navigator.clipboard.writeText(url);
      setIgCopiadoId(item.id);
      setEnlaceCopiadoId(null);
      setAvisoCatalogo(
        'Enlace copiado. Pega este enlace en tu historia de Instagram.',
      );
      window.setTimeout(() => setIgCopiadoId(null), 3500);
    } catch {
      // Ignorar si el navegador bloquea el portapapeles
    }
  };

  const actualizarConsultaRemota = async (
    id: string,
    patch: Partial<
      Pick<
        ConsultaServicioRegistro,
        | 'estado'
        | 'notasPrivadas'
        | 'telefono'
        | 'clienteId'
        | 'sesionId'
        | 'convertidaEn'
        | 'fechaUltimoContacto'
      >
    > & { marcarUltimoContacto?: boolean },
    mensajeOk?: string,
  ): Promise<ConsultaServicioRegistro | null> => {
    setErrorConsultas(null);
    if (mensajeOk) setAvisoConsultas(null);
    setActualizandoConsultaId(id);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Sesión de tatuador no disponible.');
      const res = await fetch(`/api/consultas-servicios/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      const data = (await res.json().catch(() => ({}))) as {
        consulta?: Partial<ConsultaServicioRegistro>;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo actualizar la consulta.');
      }
      const { marcarUltimoContacto, ...patchLocal } = patch;
      let actualizadaFinal: ConsultaServicioRegistro | null = null;
      setConsultas((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          const merged: ConsultaServicioRegistro = {
            ...c,
            ...patchLocal,
            ...(marcarUltimoContacto && !data.consulta?.fechaUltimoContacto
              ? { fechaUltimoContacto: new Date().toISOString() }
              : {}),
            ...(data.consulta ?? {}),
          };
          actualizadaFinal = merged;
          return merged;
        }),
      );
      if (mensajeOk) {
        setAvisoConsultas(mensajeOk);
        window.setTimeout(() => setAvisoConsultas(null), 3500);
      }
      return actualizadaFinal;
    } catch (err) {
      setErrorConsultas(
        err instanceof Error ? err.message : 'No se pudo actualizar la consulta.',
      );
      return null;
    } finally {
      setActualizandoConsultaId(null);
    }
  };

  const asegurarClienteDesdeConsulta = async (
    item: ConsultaServicioRegistro,
  ): Promise<{ clienteId: string; eraExistente: boolean; tel: string; notaPriv: string }> => {
    const tel = (telefonoDraft[item.id] ?? item.telefono ?? '').trim();
    const notaPriv = (notasDraft[item.id] ?? item.notasPrivadas ?? '').trim();

    let clienteId = item.clienteId || (await buscarClienteIdPorCorreo(item.correo));
    let eraExistente = Boolean(clienteId);

    if (!clienteId) {
      const notaPartes = [
        `Origen: Consulta de servicios (${item.id})`,
        ...(item.servicioInteresTitulo ? [`Oferta: ${item.servicioInteresTitulo}`] : []),
        item.interes,
        ...(notaPriv ? [`Nota privada: ${notaPriv}`] : []),
      ];
      const nuevo = await crearCliente({
        Nombre: item.nombre.trim().slice(0, 160) || 'Cliente',
        Correo: item.correo.trim().toLowerCase(),
        Teléfono: tel.slice(0, 40),
        Nro_cedula: '',
        Edad: null,
        Género: '',
        Canal_captacion: 'Consulta de servicios',
        Alergias: '',
        Consentimiento: false,
        Tipo_cliente: 'Nuevo',
        Notas: notaPartes.join('\n').slice(0, 2000),
        Estilo_deseado: '',
        Color_deseado: '',
        Nivel_detalle_deseado: '',
        Imagen_referencia_url: '',
      });
      clienteId = nuevo.ID_cliente;
      eraExistente = false;
    }

    return { clienteId, eraExistente, tel, notaPriv };
  };

  const convertirConsultaACliente = async (item: ConsultaServicioRegistro) => {
    setErrorConsultas(null);
    setAvisoConsultas(null);
    setConvirtiendoConsultaId(item.id);
    try {
      const { clienteId, eraExistente, tel, notaPriv } =
        await asegurarClienteDesdeConsulta(item);

      const ahoraIso = new Date().toISOString();
      await actualizarConsultaRemota(
        item.id,
        {
          clienteId,
          convertidaEn: ahoraIso,
          estado: item.estado === 'archivada' ? 'archivada' : 'agendada',
          ...(tel ? { telefono: tel } : {}),
          notasPrivadas: notaPriv,
          marcarUltimoContacto: true,
        },
        eraExistente
          ? `Vinculada al cliente existente (${clienteId}) y marcada como Agendada.`
          : `Ficha de cliente creada (${clienteId}) y consulta marcada como Agendada.`,
      );
    } catch (err) {
      setErrorConsultas(
        err instanceof Error
          ? err.message
          : 'No se pudo convertir la consulta en ficha de cliente.',
      );
    } finally {
      setConvirtiendoConsultaId(null);
    }
  };

  const convertirConsultaASesion = async (item: ConsultaServicioRegistro) => {
    setErrorConsultas(null);
    setAvisoConsultas(null);
    setConvirtiendoSesionId(item.id);
    try {
      const { clienteId, tel, notaPriv } = await asegurarClienteDesdeConsulta(item);

      const notasSesion = [
        `Origen: Consulta de servicios (${item.id})`,
        ...(item.servicioInteresTitulo
          ? [`Oferta de interés: ${item.servicioInteresTitulo}`]
          : []),
        item.interes,
      ]
        .join('\n')
        .slice(0, 4000);

      const sesionCreada = await crearSesion(
        {
          Cliente_ID: clienteId,
          Correo_cliente: item.correo.trim().toLowerCase(),
          Fecha_sesión: '',
          Bloque_I: '',
          Bloque_II: '',
          Bloque_III: '',
          Bloque_IV: '',
          Matiz_III: '',
          Detalle_V: '',
          Origen_V: '',
          Transformación_V: '',
          Nombre_V: '',
          Notas_sesión: notasSesion,
          ...(notaPriv ? { Notas_internas: notaPriv.slice(0, 4000) } : {}),
          Estilo: '',
          Tamaño: '',
          Zona: '',
          Sesiones_estimadas: '',
          Nivel_detalle: '',
          Cover_up: 'No',
          Monto_acordado: '',
          Tipo_monto: '',
          Notas_pago: '',
          Presupuesto_cliente: '',
          Analisis_presupuesto: '',
          Estado: 'Pendiente',
          Pendiente_consulta: true,
        },
        { nombreCliente: item.nombre.trim().slice(0, 160) || 'Cliente' },
      );

      const ahoraIso = new Date().toISOString();
      await actualizarConsultaRemota(
        item.id,
        {
          clienteId,
          sesionId: sesionCreada.ID_sesion,
          convertidaEn: ahoraIso,
          estado: 'agendada',
          ...(tel ? { telefono: tel } : {}),
          notasPrivadas: notaPriv,
          marcarUltimoContacto: true,
        },
        `Sesión creada (${sesionCreada.ID_sesion}) y consulta marcada como Agendada.`,
      );

      onAbrirSesion?.(sesionCreada.ID_sesion);
    } catch (err) {
      setErrorConsultas(
        err instanceof Error
          ? err.message
          : 'No se pudo convertir la consulta en sesión.',
      );
    } finally {
      setConvirtiendoSesionId(null);
    }
  };

  return (
    <section className="space-y-4">
      {/* Cabecera compacta con pestañas claras */}
      <div className="dinky-paper-sheet p-4 sm:p-5 space-y-3">
        <BinderClip />
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-heading text-base sm:text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              Servicios, flyers y consultas
            </h2>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
              Selecciona una modalidad de la lista para editarla sin recorrer toda la página.{' '}
              <span className="font-mono text-[11px] text-[var(--color-tinta-acento)]">
                {conteosVigencia.activos}/{catalogo.servicios.length} visibles
                {conteosVigencia.vencidos > 0
                  ? ` · ${conteosVigencia.vencidos} vencido${conteosVigencia.vencidos === 1 ? '' : 's'}`
                  : ''}
                {conteosVigencia.agotados > 0
                  ? ` · ${conteosVigencia.agotados} agotado${conteosVigencia.agotados === 1 ? '' : 's'}`
                  : ''}
                {' '}· {tamanoCatalogoKb} KB
              </span>
            </p>
          </div>

          <div className="flex flex-wrap rounded-[4px] border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] p-1 gap-1 w-full lg:w-auto">
            <button
              type="button"
              onClick={() => setPestana('catalogo')}
              className={`px-2.5 sm:px-3 py-1.5 rounded-[3px] text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors flex-1 sm:flex-none ${
                pestana === 'catalogo'
                  ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)]'
                  : 'text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Catálogo
            </button>
            <button
              type="button"
              onClick={() => setPestana('categorias')}
              className={`px-2.5 sm:px-3 py-1.5 rounded-[3px] text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors flex-1 sm:flex-none ${
                pestana === 'categorias'
                  ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)]'
                  : 'text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Categorías ({categorias.length})
            </button>
            <button
              type="button"
              onClick={() => setPestana('marca')}
              className={`px-2.5 sm:px-3 py-1.5 rounded-[3px] text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors flex-1 sm:flex-none ${
                pestana === 'marca'
                  ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)]'
                  : 'text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Marca
            </button>
            <button
              type="button"
              onClick={() => setPestana('faq')}
              className={`px-2.5 sm:px-3 py-1.5 rounded-[3px] text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors flex-1 sm:flex-none ${
                pestana === 'faq'
                  ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)]'
                  : 'text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              FAQ
            </button>
            <button
              type="button"
              onClick={() => setPestana('consultas')}
              className={`px-2.5 sm:px-3 py-1.5 rounded-[3px] text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors flex-1 sm:flex-none ${
                pestana === 'consultas'
                  ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)]'
                  : 'text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]'
              }`}
            >
              <Inbox className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Consultas ({consultas.length})
            </button>
          </div>
        </div>
      </div>

      {/* Avisos de estado */}
      {pestana !== 'consultas' && pestana !== 'faq' && errorCatalogo && (
        <div className="p-3.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)] flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorCatalogo}</span>
        </div>
      )}
      {pestana !== 'consultas' && pestana !== 'faq' && avisoCatalogo && (
        <div className="p-3 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] text-xs text-[var(--color-exito)] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{avisoCatalogo}</span>
        </div>
      )}

      {/* Barra fija de cambios sin guardar */}
      {pestana !== 'consultas' && pestana !== 'faq' && hayCambiosSinGuardar && (
        <div className="sticky top-2 z-20 rounded-[5px] border border-[var(--color-acento)]/70 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] px-4 py-2.5 shadow-[0_10px_24px_rgba(0,0,0,0.38)] flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--color-acento-suave)]">
            Tienes cambios sin guardar en el catálogo.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={guardandoCatalogo}
              onClick={descartarCambios}
              className="px-3 py-1.5 rounded-[4px] border border-white/20 text-xs text-[var(--color-borde-claro)] hover:text-white hover:border-white/40 transition-colors"
            >
              Descartar
            </button>
            <DinkyMotionButton
              type="button"
              disabled={guardandoCatalogo}
              onClick={() => void handleGuardarCatalogo()}
              className="px-4 py-1.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              {guardandoCatalogo ? 'Guardando...' : 'Guardar cambios'}
            </DinkyMotionButton>
          </div>
        </div>
      )}

      {pestana === 'catalogo' ? (
        cargandoCatalogo ? (
          <div className="dinky-paper-sheet p-10 text-center text-sm text-[var(--color-texto-oscuro-suave)]">
            <BinderClip />
            {obtenerMensajeCargaAleatorio()}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* COLUMNA IZQUIERDA: Lista compacta seleccionable */}
            <aside
              className={`lg:col-span-4 dinky-paper-sheet p-3.5 sm:p-4 space-y-3 ${
                editorMovilAbierto ? 'hidden lg:block' : 'block'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                  Modalidades ({serviciosFiltrados.length})
                </h3>
                <button
                  type="button"
                  onClick={() => agregarServicio('promocion')}
                  className="px-2.5 py-1.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-[11px] font-semibold rounded-[4px] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 text-[var(--color-acento)]" aria-hidden="true" />
                  Nuevo
                </button>
              </div>

              {/* Buscador */}
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[var(--color-superficie-media)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  aria-label="Buscar servicio o promoción"
                  value={busquedaServicio}
                  onChange={(e) => setBusquedaServicio(e.target.value)}
                  placeholder="Buscar servicio o promo..."
                  className="dinky-input-paper w-full pl-8 pr-3 py-1.5 text-xs"
                />
              </div>

              {/* Filtros por estado de vigencia */}
              <div className="flex flex-wrap gap-2 items-center">
                {(
                  [
                    { id: 'todos', label: 'Todos', count: catalogo.servicios.length },
                    { id: 'visibles', label: 'Visibles', count: conteosVigencia.activos },
                    { id: 'pausados', label: 'Pausados', count: conteosVigencia.pausados },
                    { id: 'vencidos', label: 'Vencidos', count: conteosVigencia.vencidos },
                    { id: 'agotados', label: 'Agotados', count: conteosVigencia.agotados },
                  ] as const
                ).map((est) => (
                  <button
                    key={est.id}
                    type="button"
                    onClick={() => setFiltroEstadoServicio(est.id)}
                    className={`px-2 py-1 rounded-[3px] text-[10px] font-medium border transition-colors ${
                      filtroEstadoServicio === est.id
                        ? est.id === 'vencidos'
                          ? 'bg-red-700 border-red-700 text-white'
                          : est.id === 'agotados'
                            ? 'bg-amber-600 border-amber-600 text-white'
                            : 'bg-[var(--color-acento-secundario)] border-[var(--color-acento-secundario)] text-[var(--color-texto-claro)]'
                        : 'bg-white/70 border-[var(--color-texto-oscuro)]/15 text-[var(--color-texto-oscuro-suave)] hover:border-[var(--color-tinta-acento-claro)]'
                    }`}
                  >
                    {est.label} ({est.count})
                  </button>
                ))}
              </div>

              {/* Filtros dinámicos por categoría */}
              <div className="flex flex-wrap gap-2 items-center">
                <button
                  type="button"
                  onClick={() => setFiltroCategoria('todas')}
                  className={`px-2 py-1 rounded-[3px] text-[10px] font-medium border transition-colors ${
                    filtroCategoria === 'todas'
                      ? 'bg-[var(--color-texto-oscuro)] border-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)]'
                      : 'bg-white/60 border-[var(--color-texto-oscuro)]/15 text-[var(--color-texto-oscuro-suave)] hover:border-[var(--color-tinta-acento-claro)]'
                  }`}
                >
                  Todas
                </button>
                {categorias.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFiltroCategoria(cat.id)}
                    className={`px-2 py-1 rounded-[3px] text-[10px] font-medium border transition-colors ${
                      filtroCategoria === cat.id
                        ? 'bg-[var(--color-texto-oscuro)] border-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)]'
                        : cat.activa === false
                          ? 'bg-[var(--color-papel-crema)] border-[var(--color-texto-oscuro)]/15 text-[var(--color-texto-terciario)] hover:border-[var(--color-tinta-acento-claro)]'
                          : 'bg-white/60 border-[var(--color-texto-oscuro)]/15 text-[var(--color-texto-oscuro-suave)] hover:border-[var(--color-tinta-acento-claro)]'
                    }`}
                  >
                    {cat.nombre}
                    {cat.activa === false ? ' (oculta)' : ''}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPestana('categorias')}
                  title="Gestionar categorías"
                  className="px-2 py-1 min-h-[28px] rounded-[3px] text-[10px] font-medium border border-dashed border-[var(--color-tinta-acento)]/60 text-[var(--color-tinta-acento)] hover:bg-[var(--color-acento-fondo)] transition-colors"
                >
                  + Editar
                </button>
              </div>

              {/* Lista de ítems */}
              {serviciosFiltrados.length === 0 ? (
                <div className="dinky-paper-inset p-5 text-center space-y-2 rounded-[4px]">
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                    {catalogo.servicios.length === 0
                      ? 'Aún no tienes servicios ni promociones cargadas.'
                      : 'Ninguna modalidad coincide con tu filtro.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => agregarServicio(categorias[0]?.id)}
                    className="px-3 py-1.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Crear primera modalidad
                  </button>
                </div>
              ) : (
                <ul className="space-y-1.5 max-h-[62vh] overflow-y-auto pr-0.5">
                  {serviciosFiltrados.map((item) => {
                    const seleccionado = servicioActivo?.id === item.id;
                    const vig = evaluarEstadoVigenciaServicio(item);
                    const dotColor =
                      vig.estado === 'activo'
                        ? 'bg-emerald-500'
                        : vig.estado === 'vencido'
                          ? 'bg-red-600'
                          : vig.estado === 'agotado'
                            ? 'bg-amber-500'
                            : 'bg-[var(--color-texto-meta)]';
                    return (
                      <li key={item.id}>
                        <div
                          className={`w-full p-2 rounded-[5px] border transition-all flex items-center gap-2 ${
                            seleccionado
                              ? 'bg-[var(--color-papel-suave)] border-[var(--color-acento-secundario)] shadow-[0_3px_10px_rgba(158,42,43,0.12)]'
                              : 'bg-white/60 border-[var(--color-texto-oscuro)]/12 hover:border-[var(--color-tinta-acento-claro)]/70 hover:bg-white'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setServicioSeleccionadoId(item.id);
                              setConfirmarEliminarId(null);
                              setEditorMovilAbierto(true);
                            }}
                            className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                          >
                            <div className="w-10 h-12 rounded-[3px] bg-[var(--color-fondo-oscuro)] border border-[var(--color-texto-oscuro)]/20 overflow-hidden shrink-0 flex items-center justify-center">
                              {item.imagenUrl ? (
                                <img
                                  src={item.imagenUrl}
                                  alt={`Flyer de ${item.titulo}`}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <FileText
                                  className="w-4 h-4 text-[var(--color-texto-meta)]"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[9px] font-mono uppercase tracking-wider text-[var(--color-tinta-acento)] truncate">
                                  {obtenerNombreCategoria(catalogo, item.categoria)}
                                  {item.codigo ? ` · ${item.codigo}` : ''}
                                </span>
                                <span
                                  title={vig.etiqueta}
                                  className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`}
                                />
                              </div>
                              <p className="text-xs font-semibold text-[var(--color-texto-oscuro)] truncate leading-tight">
                                {item.titulo}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                                <span className="text-[var(--color-texto-oscuro-suave)] truncate">
                                  {item.precioEtiqueta || item.subtitulo || 'Sin etiqueta'}
                                </span>
                                {(vig.vencido || vig.agotado) && (
                                  <span
                                    className={`px-1.5 py-0.5 rounded-[2px] font-mono uppercase font-semibold ${
                                      vig.vencido
                                        ? 'bg-red-100 text-red-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {vig.etiqueta}
                                  </span>
                                )}
                                {!vig.vencido &&
                                  !vig.agotado &&
                                  typeof item.cupoDisponible === 'number' && (
                                    <span className="px-1.5 py-0.5 rounded-[2px] bg-[var(--color-acento-fondo)] text-[var(--color-tinta-acento)] font-mono">
                                      {typeof item.cupoTotal === 'number' && item.cupoTotal > 0
                                        ? `${item.cupoDisponible}/${item.cupoTotal} cup.`
                                        : `${item.cupoDisponible} cup.`}
                                    </span>
                                  )}
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => void copiarEnlaceServicio(item)}
                            title="Copiar enlace directo para compartir"
                            aria-label={`Copiar enlace de ${item.titulo}`}
                            className="p-1.5 min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-[4px] border border-[var(--color-texto-oscuro)]/20 bg-white hover:border-[var(--color-tinta-acento)] text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] shrink-0"
                          >
                            {enlaceCopiadoId === item.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                            ) : (
                              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </aside>

            {/* COLUMNA DERECHA: Editor enfocado solo en el ítem seleccionado */}
            <div
              className={`lg:col-span-8 space-y-4 ${
                editorMovilAbierto ? 'block' : 'hidden lg:block'
              }`}
            >
              {!servicioActivo ? (
                <div className="dinky-paper-sheet p-10 text-center space-y-3">
                  <BinderClip />
                  <p className="text-sm text-[var(--color-texto-oscuro-suave)]">
                    Selecciona una modalidad de la lista o crea una nueva para editarla aquí.
                  </p>
                  <button
                    type="button"
                    onClick={() => agregarServicio('promocion')}
                    className="px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5 text-[var(--color-acento)]" aria-hidden="true" />
                    Agregar promoción o servicio
                  </button>
                </div>
              ) : (
                <article className="dinky-paper-sheet p-4 sm:p-6 space-y-4">
                  {/* Volver a lista en móvil */}
                  <div className="lg:hidden">
                    <button
                      type="button"
                      onClick={() => setEditorMovilAbierto(false)}
                      className="text-xs font-medium text-[var(--color-acento-secundario)] inline-flex items-center gap-1 hover:underline"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      Volver a la lista
                    </button>
                  </div>

                  {/* Barra superior del ítem seleccionado */}
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {(() => {
                          const vig = evaluarEstadoVigenciaServicio(servicioActivo);
                          return (
                            <MetalBadge
                              label={vig.etiqueta}
                              tono={
                                vig.estado === 'activo'
                                  ? 'ok'
                                  : vig.estado === 'vencido'
                                    ? 'alerta'
                                    : vig.estado === 'agotado'
                                      ? 'cobre'
                                      : 'neutral'
                              }
                            />
                          );
                        })()}
                        {servicioActivo.destacado && (
                          <MetalBadge label="Destacado" tono="cobre" />
                        )}
                      </div>
                      {(() => {
                        const vig = evaluarEstadoVigenciaServicio(servicioActivo);
                        if (!vig.vencido && !vig.agotado) return null;
                        return (
                          <div
                            className={`mt-2 p-2.5 rounded-[5px] border flex flex-col gap-2 ${
                              vig.vencido
                                ? 'bg-red-50 border-red-200 text-red-900'
                                : 'bg-amber-50 border-amber-200 text-amber-900'
                            }`}
                          >
                            <p className="text-[11px] font-medium">
                              {vig.vencido
                                ? `Este servicio venció${vig.detalleFecha ? ` el ${vig.detalleFecha}` : ''} y no aparece en el portal público.`
                                : 'Este servicio no tiene cupos disponibles (0) y está oculto en el portal público.'}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {vig.vencido && (
                                <>
                                  <input
                                    type="date"
                                    value={reactivarFechaDraft}
                                    onChange={(e) => setReactivarFechaDraft(e.target.value)}
                                    className="dinky-input-paper bg-white px-2 py-1 text-[11px] font-mono"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setReactivarFechaDraft(sumarDiasFechaIso(30))}
                                    className="px-2 py-1 rounded-[3px] border border-red-300 bg-white text-[10px] font-semibold hover:bg-red-100"
                                  >
                                    +30 días
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      actualizarServicio(servicioActivo.id, {
                                        fechaVencimiento: reactivarFechaDraft || sumarDiasFechaIso(30),
                                        activo: true,
                                        ...(vig.agotado
                                          ? { cupoDisponible: servicioActivo.cupoTotal && servicioActivo.cupoTotal > 0 ? servicioActivo.cupoTotal : 5 }
                                          : {}),
                                      });
                                      setAvisoCatalogo(
                                        'Servicio reactivado. Pulsa Guardar cambios para publicarlo en Firestore.',
                                      );
                                    }}
                                    className="px-2.5 py-1 rounded-[3px] bg-red-700 hover:bg-red-800 text-white text-[10px] font-semibold"
                                  >
                                    Reactivar fecha
                                  </button>
                                </>
                              )}
                              {!vig.vencido && vig.agotado && (
                                <>
                                  <input
                                    type="number"
                                    min="1"
                                    max="10000"
                                    step="1"
                                    value={reactivarCupoDraft}
                                    onChange={(e) => setReactivarCupoDraft(e.target.value)}
                                    placeholder={
                                      servicioActivo.cupoTotal
                                        ? String(servicioActivo.cupoTotal)
                                        : '5'
                                    }
                                    className="dinky-input-paper bg-white w-20 px-2 py-1 text-[11px] font-mono text-center"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const parsed = Math.max(
                                        1,
                                        Math.min(
                                          10000,
                                          Math.floor(
                                            Number(reactivarCupoDraft) ||
                                              servicioActivo.cupoTotal ||
                                              5,
                                          ),
                                        ),
                                      );
                                      actualizarServicio(servicioActivo.id, {
                                        cupoDisponible: parsed,
                                        ...(typeof servicioActivo.cupoTotal === 'number' &&
                                        servicioActivo.cupoTotal > 0
                                          ? {
                                              cupoTotal: Math.max(
                                                servicioActivo.cupoTotal,
                                                parsed,
                                              ),
                                            }
                                          : {}),
                                        activo: true,
                                      });
                                      setAvisoCatalogo(
                                        `Servicio reactivado con ${parsed} ${parsed === 1 ? 'cupo' : 'cupos'}. Pulsa Guardar cambios.`,
                                      );
                                    }}
                                    className="px-2.5 py-1 rounded-[3px] bg-amber-700 hover:bg-amber-800 text-white text-[10px] font-semibold"
                                  >
                                    Reactivar cupo
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                      <h3 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)] leading-snug">
                        {servicioActivo.titulo}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void copiarEnlaceServicio(servicioActivo)}
                        title="Copiar enlace directo para compartir"
                        className="px-2.5 py-1.5 min-h-[32px] rounded-[4px] border border-[var(--color-tinta-acento)]/50 bg-[var(--color-acento-fondo)] hover:bg-[var(--color-acento-suave)] text-[11px] font-semibold text-[var(--color-tinta-acento)] inline-flex items-center gap-1"
                      >
                        {enlaceCopiadoId === servicioActivo.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Link2 className="w-3 h-3" aria-hidden="true" />
                            Copiar enlace
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={indiceServicioActivo <= 0}
                        onClick={() => moverServicio(servicioActivo.id, -1)}
                        title="Subir en el orden"
                        aria-label="Subir servicio en el orden"
                        className="p-1.5 min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-[4px] border border-[var(--color-texto-oscuro)]/25 bg-white hover:border-[var(--color-tinta-acento)] disabled:opacity-35 text-[var(--color-texto-oscuro)]"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={
                          indiceServicioActivo < 0 ||
                          indiceServicioActivo >= catalogo.servicios.length - 1
                        }
                        onClick={() => moverServicio(servicioActivo.id, 1)}
                        title="Bajar en el orden"
                        aria-label="Bajar servicio en el orden"
                        className="p-1.5 min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-[4px] border border-[var(--color-texto-oscuro)]/25 bg-white hover:border-[var(--color-tinta-acento)] disabled:opacity-35 text-[var(--color-texto-oscuro)]"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicarServicio(servicioActivo)}
                        title="Duplicar modalidad"
                        className="px-2.5 py-1.5 min-h-[32px] rounded-[4px] border border-[var(--color-texto-oscuro)]/25 bg-white hover:border-[var(--color-tinta-acento)] text-[11px] font-medium text-[var(--color-texto-oscuro)] inline-flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" aria-hidden="true" />
                        Duplicar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          actualizarServicio(servicioActivo.id, {
                            activo: !servicioActivo.activo,
                          })
                        }
                        className="px-2.5 py-1.5 min-h-[32px] rounded-[4px] border border-[var(--color-texto-oscuro)]/25 bg-white hover:border-[var(--color-acento-secundario)] text-[11px] font-medium text-[var(--color-texto-oscuro)] inline-flex items-center gap-1"
                      >
                        {servicioActivo.activo ? (
                          <>
                            <EyeOff className="w-3 h-3" aria-hidden="true" />
                            Pausar
                          </>
                        ) : (
                          <>
                            <Eye className="w-3 h-3" aria-hidden="true" />
                            Publicar
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Sub-pestañas dentro del editor para evitar scroll largo */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex rounded-[4px] border border-[var(--color-texto-oscuro)]/18 bg-[var(--color-papel-claro)] p-0.5">
                      {(
                        [
                          ['general', 'General y flyer'],
                          ['cliente', 'Vista cliente'],
                          ['interna', 'Guía interna'],
                        ] as const
                      ).map(([clave, etiqueta]) => (
                        <button
                          key={clave}
                          type="button"
                          onClick={() => setSubPestana(clave)}
                          className={`px-3 py-1.5 rounded-[3px] text-xs font-medium transition-colors whitespace-nowrap ${
                            subPestana === clave
                              ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)]'
                              : 'text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]'
                          }`}
                        >
                          {etiqueta}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setMostrarVistaPrevia((prev) => !prev)}
                      className="text-[11px] font-medium text-[var(--color-tinta-acento)] hover:text-[var(--color-texto-oscuro)] inline-flex items-center gap-1 underline underline-offset-4 min-h-[28px]"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      {mostrarVistaPrevia ? 'Ocultar vista previa' : 'Ver cómo lo ve el cliente'}
                    </button>
                  </div>

                  {/* Vista previa instantánea opcional */}
                  {mostrarVistaPrevia && (
                    <div className="dinky-paper-inset p-4 rounded-[6px] border-[var(--color-acento-secundario)]/35 space-y-2.5 bg-[var(--color-papel-suave)]">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-acento-secundario)]">
                        Vista previa aproximada en el portal del cliente
                      </div>
                      <div className="flex flex-col sm:flex-row gap-3 items-start">
                        {servicioActivo.imagenUrl && (
                          <img
                            src={servicioActivo.imagenUrl}
                            alt={`Flyer de ${servicioActivo.titulo}`}
                            className="w-24 h-30 rounded-[4px] object-cover border border-[var(--color-texto-oscuro)]/20 shrink-0"
                          />
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[10px] font-mono uppercase text-[var(--color-tinta-acento)]">
                                {servicioActivo.codigo}
                              </p>
                              <h4 className="font-heading text-sm font-bold uppercase text-[var(--color-texto-oscuro)]">
                                {servicioActivo.titulo}
                              </h4>
                              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                                {servicioActivo.subtitulo}
                              </p>
                            </div>
                            {servicioActivo.precioEtiqueta && (() => {
                              const eqBs = formatearEquivalenteBsEtiqueta(
                                servicioActivo.precioEtiqueta,
                                servicioActivo.precioUsd,
                                tasaBcvUnificada,
                              );
                              return (
                                <div className="flex flex-col items-end gap-0.5 shrink-0">
                                  <span className="px-2 py-0.5 rounded-[3px] bg-[var(--color-texto-oscuro)] text-[var(--color-acento)] font-display text-xs font-bold">
                                    {servicioActivo.precioEtiqueta}
                                  </span>
                                  {eqBs && (
                                    <span className="text-[10px] font-mono text-[var(--color-texto-oscuro-suave)]">
                                      {eqBs}
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                          <p className="text-xs text-[var(--color-texto-oscuro)] leading-relaxed">
                            {servicioActivo.explicacionCliente}
                          </p>
                          {servicioActivo.variables.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {servicioActivo.variables.slice(0, 4).map((v, i) => (
                                <span
                                  key={`${v.clave}-${i}`}
                                  className="text-[10px] font-mono px-1.5 py-0.5 rounded-[3px] border border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-crema)] text-[var(--color-superficie-media)]"
                                >
                                  {v.etiqueta}: {anotarMontosUsdConBs(v.valor, tasaBcvUnificada)}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-PESTAÑA 1: General y flyer */}
                  {subPestana === 'general' && (
                    <div className="space-y-4">
                      {/* Flyer / imagen editable */}
                      <div className="dinky-paper-inset p-3.5 rounded-[5px] flex flex-col sm:flex-row gap-4 items-start">
                        <div className="w-full sm:w-[120px] shrink-0 aspect-[4/5] rounded-[4px] border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-fondo-oscuro)] overflow-hidden flex items-center justify-center">
                          {servicioActivo.imagenUrl ? (
                            <img
                              src={servicioActivo.imagenUrl}
                              alt={`Flyer de ${servicioActivo.titulo}`}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="text-[10px] font-mono uppercase text-[var(--color-texto-meta)] px-2 text-center">
                              Solo texto
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 space-y-2.5 w-full">
                          <div>
                            <div className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                              Flyer o imagen (opcional)
                            </div>
                            <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                              Sube tu propio diseño, pega un enlace público o déjalo vacío para una tarjeta sin foto.
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              id={`flyer-upload-${servicioActivo.id}`}
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={(e) =>
                                void handleSubirImagenServicio(
                                  servicioActivo.id,
                                  e,
                                )
                              }
                              className="hidden"
                            />
                            <label
                              htmlFor={`flyer-upload-${servicioActivo.id}`}
                              className="px-3 py-1.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <Upload
                                className="w-3.5 h-3.5 text-[var(--color-acento)]"
                                aria-hidden="true"
                              />
                              {subiendoImagenId === servicioActivo.id
                                ? 'Optimizando...'
                                : servicioActivo.imagenUrl
                                  ? 'Reemplazar'
                                  : 'Subir imagen'}
                            </label>
                            {servicioActivo.imagenUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  actualizarServicio(servicioActivo.id, {
                                    imagenUrl: undefined,
                                  })
                                }
                                className="px-2.5 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-white hover:border-[var(--color-acento-secundario)] hover:text-[var(--color-acento-secundario)] text-[var(--color-texto-oscuro-suave)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1"
                              >
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                                Quitar
                              </button>
                            )}
                          </div>

                          <input
                            type="text"
                            value={
                              servicioActivo.imagenUrl &&
                              !servicioActivo.imagenUrl.startsWith('data:')
                                ? servicioActivo.imagenUrl
                                : ''
                            }
                            placeholder={
                              servicioActivo.imagenUrl?.startsWith('data:')
                                ? 'Imagen cargada desde tu dispositivo (puedes reemplazarla o pegar URL)'
                                : 'O pega un enlace https://tusitio.com/flyer.jpg'
                            }
                            onChange={(e) =>
                              actualizarServicio(servicioActivo.id, {
                                imagenUrl: e.target.value.trim() || undefined,
                              })
                            }
                            className="dinky-input-paper w-full px-3 py-1.5 text-xs bg-white"
                          />
                        </div>
                      </div>

                      {/* Campos principales */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-mono uppercase text-[var(--color-texto-oscuro-suave)] mb-1">
                            Título visible
                          </label>
                          <input
                            type="text"
                            value={servicioActivo.titulo}
                            onChange={(e) =>
                              actualizarServicio(servicioActivo.id, {
                                titulo: e.target.value,
                              })
                            }
                            className="dinky-input-paper w-full px-3 py-2 text-xs sm:text-sm font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-mono uppercase text-[var(--color-texto-oscuro-suave)] mb-1">
                            Categoría
                          </label>
                          <select
                            value={servicioActivo.categoria}
                            onChange={(e) =>
                              actualizarServicio(servicioActivo.id, {
                                categoria: e.target.value,
                              })
                            }
                            className="dinky-input-paper w-full px-3 py-2 text-xs"
                          >
                            {categorias.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.nombre}
                                {cat.activa === false ? ' (Oculta)' : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-mono uppercase text-[var(--color-texto-oscuro-suave)] mb-1">
                            Código / Etiqueta
                          </label>
                          <input
                            type="text"
                            value={servicioActivo.codigo}
                            onChange={(e) =>
                              actualizarServicio(servicioActivo.id, {
                                codigo: e.target.value,
                              })
                            }
                            className="dinky-input-paper w-full px-3 py-2 text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-mono uppercase text-[var(--color-texto-oscuro-suave)] mb-1">
                            Precio / Etiqueta destacada
                          </label>
                          <input
                            type="text"
                            value={servicioActivo.precioEtiqueta}
                            onChange={(e) =>
                              actualizarServicio(servicioActivo.id, {
                                precioEtiqueta: e.target.value,
                              })
                            }
                            className="dinky-input-paper w-full px-3 py-2 text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-mono uppercase text-[var(--color-texto-oscuro-suave)] mb-1">
                            Monto USD (cálculo automático Bs)
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={
                                typeof servicioActivo.precioUsd === 'number'
                                  ? servicioActivo.precioUsd
                                  : ''
                              }
                              placeholder="Opcional ej. 18"
                              onChange={(e) => {
                                const raw = e.target.value.trim();
                                if (!raw) {
                                  actualizarServicio(servicioActivo.id, {
                                    precioUsd: undefined,
                                  });
                                  return;
                                }
                                const num = Number(raw);
                                if (Number.isFinite(num) && num >= 0) {
                                  actualizarServicio(servicioActivo.id, {
                                    precioUsd: num,
                                  });
                                }
                              }}
                              className="dinky-input-paper w-full px-3 py-2 text-xs font-mono"
                            />
                            {(() => {
                              const eqBs = formatearEquivalenteBsEtiqueta(
                                servicioActivo.precioEtiqueta,
                                servicioActivo.precioUsd,
                                tasaBcvUnificada,
                              );
                              return eqBs ? (
                                <span className="text-[10px] font-mono text-[var(--color-tinta-acento)] whitespace-nowrap">
                                  {eqBs}
                                </span>
                              ) : null;
                            })()}
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-mono uppercase text-[var(--color-texto-oscuro-suave)] mb-1">
                            Mensaje WhatsApp
                          </label>
                          <input
                            type="text"
                            value={servicioActivo.mensajeWhatsApp}
                            onChange={(e) =>
                              actualizarServicio(servicioActivo.id, {
                                mensajeWhatsApp: e.target.value,
                              })
                            }
                            className="dinky-input-paper w-full px-3 py-2 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-mono uppercase text-[var(--color-texto-oscuro-suave)] mb-1">
                            Subtítulo
                          </label>
                          <input
                            type="text"
                            value={servicioActivo.subtitulo}
                            onChange={(e) =>
                              actualizarServicio(servicioActivo.id, {
                                subtitulo: e.target.value,
                              })
                            }
                            className="dinky-input-paper w-full px-3 py-2 text-xs"
                          />
                        </div>

                        {/* Vigencia (fecha vencimiento), Cupo disponible, Cupo total */}
                        <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-[5px] border border-[var(--color-texto-oscuro)]/12 bg-[var(--color-papel-suave)]">
                          <div>
                            <label className="flex items-center gap-1 text-[11px] font-mono uppercase text-[var(--color-texto-oscuro-suave)] mb-1">
                              <CalendarClock className="w-3 h-3 text-[var(--color-tinta-acento)]" aria-hidden="true" />
                              Vence el (opcional)
                            </label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="date"
                                value={servicioActivo.fechaVencimiento ?? ''}
                                onChange={(e) =>
                                  actualizarServicio(servicioActivo.id, {
                                    fechaVencimiento: e.target.value || undefined,
                                  })
                                }
                                className="dinky-input-paper w-full px-2.5 py-2 text-xs font-mono bg-white"
                              />
                              {servicioActivo.fechaVencimiento && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    actualizarServicio(servicioActivo.id, {
                                      fechaVencimiento: undefined,
                                    })
                                  }
                                  title="Quitar vencimiento"
                                  className="p-2 border border-[var(--color-texto-oscuro)]/20 rounded-[4px] bg-white hover:border-[var(--color-acento-secundario)] text-[var(--color-texto-oscuro-suave)]"
                                >
                                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div>
                            <label className="flex items-center gap-1 text-[11px] font-mono uppercase text-[var(--color-texto-oscuro-suave)] mb-1">
                              <Users className="w-3 h-3 text-[var(--color-tinta-acento)]" aria-hidden="true" />
                              Cupo disponible
                            </label>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const actual = servicioActivo.cupoDisponible ?? 1;
                                  actualizarServicio(servicioActivo.id, {
                                    cupoDisponible: Math.max(0, actual - 1),
                                  });
                                }}
                                className="px-2 py-2 border border-[var(--color-texto-oscuro)]/20 rounded-[4px] bg-white hover:border-[var(--color-tinta-acento-claro)] text-xs font-bold"
                                title="Restar 1 cupo"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                min="0"
                                max="10000"
                                step="1"
                                value={
                                  typeof servicioActivo.cupoDisponible === 'number'
                                    ? servicioActivo.cupoDisponible
                                    : ''
                                }
                                placeholder="Sin límite"
                                onChange={(e) => {
                                  const raw = e.target.value.trim();
                                  if (!raw) {
                                    actualizarServicio(servicioActivo.id, {
                                      cupoDisponible: undefined,
                                    });
                                    return;
                                  }
                                  const n = Math.max(0, Math.min(10000, Math.floor(Number(raw))));
                                  if (Number.isFinite(n)) {
                                    actualizarServicio(servicioActivo.id, {
                                      cupoDisponible: n,
                                    });
                                  }
                                }}
                                className="dinky-input-paper w-full px-2 py-2 text-xs font-mono text-center bg-white"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const actual = servicioActivo.cupoDisponible ?? 0;
                                  actualizarServicio(servicioActivo.id, {
                                    cupoDisponible: Math.min(10000, actual + 1),
                                  });
                                }}
                                className="px-2 py-2 border border-[var(--color-texto-oscuro)]/20 rounded-[4px] bg-white hover:border-[var(--color-tinta-acento-claro)] text-xs font-bold"
                                title="Sumar 1 cupo"
                              >
                                +
                              </button>
                              {typeof servicioActivo.cupoDisponible === 'number' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    actualizarServicio(servicioActivo.id, {
                                      cupoDisponible: undefined,
                                    })
                                  }
                                  title="Dejar cupos ilimitados"
                                  className="p-2 border border-[var(--color-texto-oscuro)]/20 rounded-[4px] bg-white hover:border-[var(--color-acento-secundario)] text-[var(--color-texto-oscuro-suave)]"
                                >
                                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div>
                            <label className="flex items-center gap-1 text-[11px] font-mono uppercase text-[var(--color-texto-oscuro-suave)] mb-1">
                              Cupo total (opcional)
                            </label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min="0"
                                max="10000"
                                step="1"
                                value={
                                  typeof servicioActivo.cupoTotal === 'number'
                                    ? servicioActivo.cupoTotal
                                    : ''
                                }
                                placeholder="Ej. 10"
                                onChange={(e) => {
                                  const raw = e.target.value.trim();
                                  if (!raw) {
                                    actualizarServicio(servicioActivo.id, {
                                      cupoTotal: undefined,
                                    });
                                    return;
                                  }
                                  const n = Math.max(0, Math.min(10000, Math.floor(Number(raw))));
                                  if (Number.isFinite(n)) {
                                    actualizarServicio(servicioActivo.id, {
                                      cupoTotal: n,
                                    });
                                  }
                                }}
                                className="dinky-input-paper w-full px-2.5 py-2 text-xs font-mono text-center bg-white"
                              />
                              {typeof servicioActivo.cupoTotal === 'number' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    actualizarServicio(servicioActivo.id, {
                                      cupoTotal: undefined,
                                    })
                                  }
                                  title="Quitar cupo total"
                                  className="p-2 border border-[var(--color-texto-oscuro)]/20 rounded-[4px] bg-white hover:border-[var(--color-acento-secundario)] text-[var(--color-texto-oscuro-suave)]"
                                >
                                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>

                          {typeof servicioActivo.cupoDisponible === 'number' && (
                            <p className="sm:col-span-3 text-[11px] text-[var(--color-texto-oscuro-suave)]">
                              Vista pública:{' '}
                              <strong className="text-[var(--color-texto-oscuro)]">
                                {formatearTextoCupos(
                                  servicioActivo.cupoDisponible,
                                  servicioActivo.cupoTotal,
                                )}
                              </strong>
                            </p>
                          )}
                        </div>

                        <div className="sm:col-span-2 space-y-2">
                          <label className="flex items-center gap-1 text-[11px] font-mono uppercase text-[var(--color-texto-oscuro-suave)]">
                            <Link2 className="w-3 h-3 text-[var(--color-tinta-acento)]" aria-hidden="true" />
                            Enlace directo para compartir (WhatsApp / Instagram)
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <div className="flex items-center flex-1 min-w-0 dinky-input-paper bg-white px-2.5 py-1.5 gap-1">
                              <span className="text-[11px] font-mono text-[var(--color-tinta-acento)] shrink-0">
                                /promo/
                              </span>
                              <input
                                type="text"
                                value={
                                  servicioActivo.slug ??
                                  obtenerSlugServicio(servicioActivo)
                                }
                                onChange={(e) =>
                                  actualizarServicio(servicioActivo.id, {
                                    slug: e.target.value
                                      .toLowerCase()
                                      .replace(/[^a-z0-9-]+/g, '-')
                                      .slice(0, 64),
                                  })
                                }
                                onBlur={(e) => {
                                  const limpio = normalizarSlugServicio(
                                    e.target.value,
                                    generarSlugUnicoServicio(
                                      servicioActivo.titulo,
                                      servicioActivo.id,
                                    ),
                                  );
                                  if (limpio !== servicioActivo.slug) {
                                    actualizarServicio(servicioActivo.id, { slug: limpio });
                                  }
                                }}
                                placeholder="mi-promocion"
                                className="w-full min-w-0 bg-transparent text-xs font-mono text-[var(--color-texto-oscuro)] outline-none"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => void copiarEnlaceServicio(servicioActivo)}
                              className="px-3.5 py-2 rounded-[4px] bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                            >
                              {enlaceCopiadoId === servicioActivo.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                                  Enlace copiado
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5 text-[var(--color-acento)]" aria-hidden="true" />
                                  Copiar enlace
                                </>
                              )}
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <a
                              href={construirEnlaceWhatsAppPromo(servicioActivo)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-[4px] bg-[var(--color-exito-oscuro)] hover:bg-[var(--color-exito-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                            >
                              <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              Compartir en WhatsApp
                            </a>
                            <button
                              type="button"
                              onClick={() => void copiarEnlaceParaInstagram(servicioActivo)}
                              className="px-3 py-1.5 rounded-[4px] border border-[var(--color-acento-secundario)]/35 bg-[var(--color-error-fondo)] hover:bg-[var(--color-acento-secundario-fondo)] text-[var(--color-acento-secundario-oscuro)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                            >
                              {igCopiadoId === servicioActivo.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                                  Listo para historia
                                </>
                              ) : (
                                <>
                                  <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  Compartir en Instagram
                                </>
                              )}
                            </button>
                          </div>

                          {igCopiadoId === servicioActivo.id && (
                            <p className="text-[11px] font-medium text-[var(--color-acento-secundario-oscuro)]">
                              Enlace copiado. Pega este enlace en tu historia de Instagram.
                            </p>
                          )}

                          <p className="text-[10px] text-[var(--color-texto-oscuro-suave)] font-mono break-all">
                            {construirUrlDirectaServicio(servicioActivo)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--color-texto-oscuro)]/12">
                        <label className="inline-flex items-center gap-2 text-xs text-[var(--color-texto-oscuro)] cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={Boolean(servicioActivo.destacado)}
                            onChange={(e) =>
                              actualizarServicio(servicioActivo.id, {
                                destacado: e.target.checked,
                              })
                            }
                            className="h-4 w-4 accent-[var(--color-tinta-acento-claro)]"
                          />
                          Resaltar como modalidad destacada
                        </label>

                        {confirmarEliminarId === servicioActivo.id ? (
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-[var(--color-error)] font-medium">
                              ¿Eliminar esta modalidad?
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                eliminarServicio(servicioActivo.id)
                              }
                              className="px-2.5 py-1 bg-[var(--color-error)] text-white text-[11px] font-semibold rounded-[3px]"
                            >
                              Sí, quitar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmarEliminarId(null)}
                              className="px-2.5 py-1 border border-[var(--color-texto-oscuro)]/20 text-[11px] rounded-[3px] text-[var(--color-texto-oscuro-suave)]"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmarEliminarId(servicioActivo.id)
                            }
                            className="px-2.5 py-1 text-[11px] font-medium text-[var(--color-error)] border border-[var(--color-error-borde)] bg-[var(--color-error-fondo)] hover:bg-[var(--color-error-borde)] rounded-[3px] inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            Eliminar modalidad
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* SUB-PESTAÑA 2: Vista cliente y variables */}
                  {subPestana === 'cliente' && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)] mb-1">
                          Explicación para el cliente
                        </label>
                        <textarea
                          rows={3}
                          value={servicioActivo.explicacionCliente}
                          onChange={(e) =>
                            actualizarServicio(servicioActivo.id, {
                              explicacionCliente: e.target.value,
                            })
                          }
                          className="dinky-input-paper w-full px-3 py-2 text-xs leading-relaxed"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                            Qué incluye (una línea por punto)
                          </label>
                          <textarea
                            rows={4}
                            value={servicioActivo.incluyeCliente.join('\n')}
                            onChange={(e) =>
                              actualizarServicio(servicioActivo.id, {
                                incluyeCliente: e.target.value.split('\n'),
                              })
                            }
                            className="dinky-input-paper w-full px-3 py-2 text-xs leading-relaxed"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                            Condiciones visibles
                          </label>
                          <textarea
                            rows={4}
                            value={servicioActivo.condicionesCliente}
                            onChange={(e) =>
                              actualizarServicio(servicioActivo.id, {
                                condicionesCliente: e.target.value,
                              })
                            }
                            className="dinky-input-paper w-full px-3 py-2 text-xs leading-relaxed"
                          />
                        </div>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-[var(--color-texto-oscuro)]/12">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                            Variables visibles ({servicioActivo.variables.length})
                          </span>
                          <button
                            type="button"
                            onClick={() => agregarVariable(servicioActivo.id)}
                            className="text-[11px] font-medium text-[var(--color-acento-secundario)] hover:underline inline-flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" aria-hidden="true" />
                            Agregar variable
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {servicioActivo.variables.map((v, idx) => (
                            <div
                              key={`${servicioActivo.id}-var-${idx}`}
                              className="bg-white/75 border border-[var(--color-texto-oscuro)]/12 rounded-[4px] p-2 space-y-1.5"
                            >
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={v.etiqueta}
                                  aria-label="Etiqueta de variable"
                                  onChange={(e) =>
                                    actualizarVariable(servicioActivo.id, idx, {
                                      etiqueta: e.target.value,
                                    })
                                  }
                                  className="dinky-input-paper flex-1 px-2 py-1 text-[10px] font-mono uppercase"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    eliminarVariable(servicioActivo.id, idx)
                                  }
                                  aria-label="Quitar variable"
                                  className="p-1.5 min-w-[28px] min-h-[28px] inline-flex items-center justify-center rounded-[3px] text-[var(--color-superficie-media)] hover:text-[var(--color-error)]"
                                >
                                  <X className="w-3 h-3" aria-hidden="true" />
                                </button>
                              </div>
                              <input
                                type="text"
                                value={v.valor}
                                placeholder={v.placeholder}
                                onChange={(e) =>
                                  actualizarVariable(servicioActivo.id, idx, {
                                    valor: e.target.value,
                                  })
                                }
                                className="dinky-input-paper w-full px-2 py-1 text-xs"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-PESTAÑA 3: Guía interna y generador de cartel */}
                  {subPestana === 'interna' && (
                    <div className="space-y-4">
                      <div className="dinky-paper-inset p-4 rounded-[5px] space-y-3">
                        <div className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-acento-secundario)]">
                          Guía privada del tatuador (no visible para clientes)
                        </div>
                        <textarea
                          rows={4}
                          value={servicioActivo.guiaTatuador}
                          onChange={(e) =>
                            actualizarServicio(servicioActivo.id, {
                              guiaTatuador: e.target.value,
                            })
                          }
                          className="dinky-input-paper w-full px-3 py-2 text-xs leading-relaxed bg-white"
                        />
                        <div>
                          <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                            Checklist interno (una línea por paso)
                          </label>
                          <textarea
                            rows={5}
                            value={servicioActivo.checklistTatuador.join('\n')}
                            onChange={(e) =>
                              actualizarServicio(servicioActivo.id, {
                                checklistTatuador: e.target.value.split('\n'),
                              })
                            }
                            className="dinky-input-paper w-full px-3 py-2 text-xs leading-relaxed bg-white"
                          />
                        </div>
                      </div>

                      {servicioActivo.categoria === 'lienzo' && (
                        <div className="pt-2 border-t border-[var(--color-texto-oscuro)]/15 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                                Generador de cartel de lienzo
                              </div>
                              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                                {servicioActivo.imagenUrl
                                  ? 'Sube un boceto para incrustarlo sobre la plantilla configurada en esta modalidad.'
                                  : 'Sube un boceto para generar una lámina limpia con los datos de tu estudio.'}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={(e) =>
                                  handleSeleccionarDiseno(e, servicioActivo)
                                }
                                className="hidden"
                              />
                              <DinkyMotionButton
                                type="button"
                                disabled={generandoCartel}
                                onClick={() => fileInputRef.current?.click()}
                                className="px-3.5 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <ImagePlus
                                  className="w-3.5 h-3.5 text-[var(--color-acento)]"
                                  aria-hidden="true"
                                />
                                {disenoLienzoUrl
                                  ? 'Cambiar boceto'
                                  : 'Subir boceto al cartel'}
                              </DinkyMotionButton>
                              {cartelGeneradoUrl && (
                                <a
                                  href={cartelGeneradoUrl}
                                  download={`${servicioActivo.id}-cartel.png`}
                                  className="px-3.5 py-2 bg-[var(--color-exito-oscuro)] hover:bg-[var(--color-exito-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
                                >
                                  <Download
                                    className="w-3.5 h-3.5"
                                    aria-hidden="true"
                                  />
                                  Descargar PNG
                                </a>
                              )}
                            </div>
                          </div>
                          {cartelGeneradoUrl && (
                            <div className="flex justify-center pt-1">
                              <img
                                src={cartelGeneradoUrl}
                                alt="Vista previa del cartel de lienzo generado"
                                className="max-w-[240px] w-full rounded-[6px] border border-[var(--color-texto-oscuro)]/25 shadow-[0_10px_24px_rgba(24,24,24,0.22)]"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Pie de acción del editor */}
                  <div className="pt-3 border-t border-[var(--color-texto-oscuro)]/15 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      {hayCambiosSinGuardar
                        ? 'Recuerda guardar para publicar tus cambios.'
                        : 'Todo está al día y publicado.'}
                    </span>
                    <DinkyMotionButton
                      type="button"
                      disabled={guardandoCatalogo}
                      onClick={() => void handleGuardarCatalogo()}
                      className="px-4 py-2 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      {guardandoCatalogo ? 'Guardando...' : 'Guardar cambios'}
                    </DinkyMotionButton>
                  </div>
                </article>
              )}
            </div>
          </div>
        )
      ) : pestana === 'categorias' ? (
        /* PESTAÑA 2: Gestión de categorías personalizadas (colección Firestore categorias_servicio) */
        <Suspense fallback={<LazyViewFallback variant="card" />}>
          <CategoriasServicioPanel
            estudioId={SERVICIOS_ESTUDIO_PRINCIPAL_ID}
            categorias={categorias}
            existeEnDb={categoriasExisteEnDb}
            servicios={catalogo.servicios}
            onCategoriasChange={handleCategoriasActualizadas}
            onRecargar={cargarCatalogo}
          />
        </Suspense>
      ) : pestana === 'marca' ? (
        /* PESTAÑA 3: Marca y condiciones generales */
        <div className="dinky-paper-sheet p-5 sm:p-6 space-y-5 max-w-4xl">
          <BinderClip />
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
            <div>
              <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                Condiciones generales y firma del estudio
              </h3>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
                Estos datos se muestran al pie de tus servicios y permiten adaptar la app a cualquier artista o marca.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {confirmarRestaurar ? (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-[var(--color-error)] font-medium">
                    ¿Restaurar base?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const base = clonarCatalogoServiciosDefault();
                      setCatalogo(base);
                      setServicioSeleccionadoId(base.servicios[0]?.id ?? null);
                      setConfirmarRestaurar(false);
                      setAvisoCatalogo(
                        'Valores base restaurados (pulsa Guardar cambios para publicar).',
                      );
                    }}
                    className="px-2.5 py-1 bg-[var(--color-error)] text-white text-[11px] font-semibold rounded-[3px]"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmarRestaurar(false)}
                    className="px-2.5 py-1 border border-[var(--color-texto-oscuro)]/20 text-[11px] rounded-[3px] text-[var(--color-texto-oscuro-suave)]"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmarRestaurar(true)}
                  className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-white text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Restaurar base
                </button>
              )}
              <DinkyMotionButton
                type="button"
                disabled={guardandoCatalogo}
                onClick={() => void handleGuardarCatalogo()}
                className="px-4 py-1.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                {guardandoCatalogo ? 'Guardando...' : 'Guardar cambios'}
              </DinkyMotionButton>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2 dinky-paper-inset p-4 rounded-[5px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                  Tasa BCV unificada (solo lectura aquí)
                </div>
                <p className="text-sm font-mono font-bold text-[var(--color-acento-secundario)]">
                  {tasaBcvUnificada > 0
                    ? formatearTasaBcv(tasaBcvUnificada)
                    : 'Sin configurar aún (0 Bs / USD)'}
                </p>
                <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                  Para evitar duplicados, la tasa BCV se edita únicamente como número en <strong>Inventario → Parámetros del estudio</strong>. Todas las promociones calculan su equivalente en Bs automáticamente con este valor.
                </p>
              </div>
              {onIrAParametros && (
                <button
                  type="button"
                  onClick={onIrAParametros}
                  className="px-3.5 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  Editar en Parámetros
                </button>
              )}
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                Nota de garantía / invitación en promociones
              </label>
              <input
                type="text"
                value={catalogo.condicionesGenerales.notaGarantia}
                onChange={(e) =>
                  setCatalogo((prev) => ({
                    ...prev,
                    condicionesGenerales: {
                      ...prev.condicionesGenerales,
                      notaGarantia: e.target.value,
                    },
                  }))
                }
                className="dinky-input-paper w-full px-3 py-2 text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                WhatsApp visible
              </label>
              <input
                type="text"
                value={catalogo.condicionesGenerales.whatsappPublico}
                onChange={(e) =>
                  setCatalogo((prev) => ({
                    ...prev,
                    condicionesGenerales: {
                      ...prev.condicionesGenerales,
                      whatsappPublico: e.target.value,
                    },
                  }))
                }
                className="dinky-input-paper w-full px-3 py-2 text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                Instagram del estudio
              </label>
              <input
                type="text"
                value={catalogo.condicionesGenerales.instagramPublico}
                onChange={(e) =>
                  setCatalogo((prev) => ({
                    ...prev,
                    condicionesGenerales: {
                      ...prev.condicionesGenerales,
                      instagramPublico: e.target.value,
                    },
                  }))
                }
                className="dinky-input-paper w-full px-3 py-2 text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                Usuario / firma del artista
              </label>
              <input
                type="text"
                value={catalogo.condicionesGenerales.autorHandle}
                onChange={(e) =>
                  setCatalogo((prev) => ({
                    ...prev,
                    condicionesGenerales: {
                      ...prev.condicionesGenerales,
                      autorHandle: e.target.value,
                    },
                  }))
                }
                placeholder="@tuusuario"
                className="dinky-input-paper w-full px-3 py-2 text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                Ciudad
              </label>
              <input
                type="text"
                value={catalogo.condicionesGenerales.ciudad}
                onChange={(e) =>
                  setCatalogo((prev) => ({
                    ...prev,
                    condicionesGenerales: {
                      ...prev.condicionesGenerales,
                      ciudad: e.target.value,
                    },
                  }))
                }
                placeholder="Caracas"
                className="dinky-input-paper w-full px-3 py-2 text-xs sm:text-sm"
              />
            </div>
          </div>
        </div>
      ) : pestana === 'faq' ? (
        /* PESTAÑA FAQ: Gestión de preguntas frecuentes (colección Firestore preguntas_frecuentes) */
        <Suspense fallback={<LazyViewFallback variant="card" />}>
          <FaqPanel estudioId={SERVICIOS_ESTUDIO_PRINCIPAL_ID} />
        </Suspense>
      ) : (
        /* PESTAÑA 4: Embudo de consultas con estados, notas privadas, WhatsApp y conversión en 1 clic */
        <div className="space-y-4">
          {/* Embudo visual por estado */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {(
              [
                { id: 'todas' as FiltroEstadoConsulta, etiqueta: 'Todos', acento: 'border-[var(--color-texto-oscuro)]/25' },
                ...ESTADOS_CONSULTA_CONFIG.map((cfg) => ({
                  id: cfg.id as FiltroEstadoConsulta,
                  etiqueta: cfg.etiqueta,
                  acento: cfg.acentoFiltro,
                })),
              ]
            ).map((etapa) => {
              const activo = filtroEstadoConsulta === etapa.id;
              return (
                <button
                  key={etapa.id}
                  type="button"
                  onClick={() => setFiltroEstadoConsulta(etapa.id)}
                  className={`p-3 rounded-[5px] border text-left transition-all ${
                    activo
                      ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] border-[var(--color-texto-oscuro)] shadow-[0_6px_16px_rgba(0,0,0,0.2)]'
                      : `bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro)] hover:bg-white ${etapa.acento}`
                  }`}
                >
                  <div
                    className={`text-[10px] font-mono uppercase tracking-wider ${
                      activo ? 'text-[var(--color-acento)]' : 'text-[var(--color-texto-oscuro-suave)]'
                    }`}
                  >
                    {etapa.etiqueta}
                  </div>
                  <div className="font-display text-xl sm:text-2xl font-bold mt-0.5 tabular-nums">
                    {conteosEmbudo[etapa.id]}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="dinky-paper-sheet p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 min-w-0 w-full">
              <Search
                className="w-3.5 h-3.5 text-[var(--color-superficie-media)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="Buscar consultas por nombre, correo, WhatsApp, oferta o notas"
                value={busquedaConsultas}
                onChange={(e) => setBusquedaConsultas(e.target.value)}
                placeholder="Buscar por nombre, correo, WhatsApp, oferta o notas..."
                className="dinky-input-paper w-full pl-8 pr-3 py-1.5 text-xs"
              />
            </div>

            <DinkyMotionButton
              type="button"
              disabled={cargandoConsultas}
              onClick={() => void cargarConsultas()}
              className="px-3.5 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-60 whitespace-nowrap self-start sm:self-auto"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${cargandoConsultas ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Actualizar
            </DinkyMotionButton>
          </div>

          {errorConsultas && (
            <div
              role="alert"
              className="p-4 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]"
            >
              {errorConsultas}
            </div>
          )}
          {avisoConsultas && (
            <div
              role="status"
              aria-live="polite"
              className="p-3 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] text-xs text-[var(--color-exito)] flex flex-wrap items-center justify-between gap-2"
            >
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                {avisoConsultas}
              </span>
              {onIrAClientes && (
                <button
                  type="button"
                  onClick={onIrAClientes}
                  className="text-xs font-semibold underline underline-offset-4"
                >
                  Abrir Clientes
                </button>
              )}
            </div>
          )}

          {cargandoConsultas ? (
            <div className="dinky-paper-sheet p-10 text-center text-sm text-[var(--color-texto-oscuro-suave)]">
              <BinderClip />
              {obtenerMensajeCargaAleatorio()}
            </div>
          ) : consultasFiltradas.length === 0 ? (
            <div className="dinky-paper-sheet p-10 text-center text-sm text-[var(--color-texto-oscuro-suave)]">
              <BinderClip />
              {TONO_DINKY.sinDatos}{' '}
              {consultas.length === 0
                ? 'Aún no hay consultas registradas desde Consulta de servicios.'
                : 'No hay consultas en esta etapa o que coincidan con tu búsqueda.'}
            </div>
          ) : (
            <div className="space-y-3" aria-live="polite">
              {consultasFiltradas.map((item) => {
                const fechaTexto = formatFechaHora(item.creadaEn, regionLocale, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                });
                const fechaUltimoContactoTexto = (() => {
                  if (!item.fechaUltimoContacto) return null;
                  const formatted = formatFechaHora(
                    item.fechaUltimoContacto,
                    regionLocale,
                    {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    },
                  );
                  return formatted === item.fechaUltimoContacto ? null : formatted;
                })();
                const estadoActual: EstadoConsultaServicio = item.estado ?? 'nueva';
                const configEstado =
                  ESTADOS_CONSULTA_CONFIG.find((e) => e.id === estadoActual) ??
                  ESTADOS_CONSULTA_CONFIG[0];
                const telValor = telefonoDraft[item.id] ?? item.telefono ?? '';
                const waDigits = normalizarNumeroWa(telValor);
                const servicioLabel =
                  item.servicioInteresTitulo?.trim() || 'nuestros servicios';
                const mensajeWa = `Hola ${item.nombre}, gracias por tu consulta sobre ${servicioLabel}. Te respondo:`;
                const notaValor = notasDraft[item.id] ?? item.notasPrivadas ?? '';
                const notaCambiada = notaValor !== (item.notasPrivadas ?? '');
                const telCambiado = telValor.trim() !== (item.telefono ?? '').trim();
                const tieneNotas = Boolean(notaValor.trim());
                const panelNotasAbierto = Boolean(notasExpandidas[item.id]);
                const ocupado = actualizandoConsultaId === item.id;
                const convirtiendo = convirtiendoConsultaId === item.id;
                const creandoSesion = convirtiendoSesionId === item.id;

                return (
                  <article
                    key={item.id}
                    className="dinky-paper-sheet p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-2.5 border-b border-[var(--color-texto-oscuro)]/12 pb-2.5">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-[var(--color-texto-oscuro)]">
                            {item.nombre}
                          </h3>
                          <span
                            className={`text-[10px] font-mono uppercase tracking-wider font-semibold px-2 py-0.5 rounded-[3px] border ${configEstado.badgeClass}`}
                          >
                            {configEstado.etiqueta}
                          </span>
                          {item.clienteId && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-[3px] bg-emerald-50 text-emerald-800 border border-emerald-200">
                              Cliente: {item.clienteId}
                            </span>
                          )}
                          {item.sesionId && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-[3px] bg-blue-50 text-blue-800 border border-blue-200">
                              Sesión: {item.sesionId}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[var(--color-texto-oscuro-suave)] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="truncate">{item.correo}</span>
                          {item.telefono && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-[11px]">{item.telefono}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-[11px]">
                            {fechaTexto}
                          </span>
                          {fechaUltimoContactoTexto && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums text-[11px] text-[var(--color-tinta-acento)]">
                                Último contacto: {fechaUltimoContactoTexto}
                              </span>
                            </>
                          )}
                        </div>
                        {item.servicioInteresTitulo && (
                          <div className="text-[11px] text-[var(--color-tinta-acento)] font-medium">
                            Oferta de interés: {item.servicioInteresTitulo}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          aria-label={`Estado de consulta de ${item.nombre}`}
                          value={estadoActual}
                          disabled={ocupado}
                          onChange={(e) =>
                            void actualizarConsultaRemota(
                              item.id,
                              { estado: e.target.value as EstadoConsultaServicio },
                              `Consulta movida a "${ESTADOS_CONSULTA_CONFIG.find((x) => x.id === e.target.value)?.etiqueta ?? e.target.value}".`,
                            )
                          }
                          className="dinky-input-paper px-2 py-1 text-[11px] font-medium bg-white"
                        >
                          {ESTADOS_CONSULTA_CONFIG.map((est) => (
                            <option key={est.id} value={est.id}>
                              {est.etiqueta}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => void copiarCorreoConsulta(item)}
                          className="px-2.5 py-1.5 min-h-[28px] border border-[var(--color-texto-oscuro)]/25 bg-white hover:border-[var(--color-tinta-acento)] rounded-[3px] text-[11px] font-medium text-[var(--color-texto-oscuro)] inline-flex items-center gap-1"
                        >
                          {correoCopiadoId === item.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                              Copiado
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" aria-hidden="true" />
                              Correo
                            </>
                          )}
                        </button>

                        {waDigits ? (
                          <a
                            href={`https://wa.me/${waDigits}?text=${encodeURIComponent(mensajeWa)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() =>
                              void actualizarConsultaRemota(item.id, {
                                marcarUltimoContacto: true,
                              })
                            }
                            className="px-2.5 py-1 bg-[var(--color-exito-oscuro)] hover:bg-[var(--color-exito-oscuro)] text-[var(--color-texto-claro)] rounded-[3px] text-[11px] font-medium inline-flex items-center gap-1"
                          >
                            <MessageCircle className="w-3 h-3" aria-hidden="true" />
                            Responder por WhatsApp
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setNotasExpandidas((prev) => ({
                                ...prev,
                                [item.id]: true,
                              }))
                            }
                            className="px-2.5 py-1 border border-[var(--color-exito-oscuro)]/40 bg-emerald-50/70 hover:bg-emerald-100/80 text-[var(--color-exito-oscuro)] rounded-[3px] text-[11px] font-medium inline-flex items-center gap-1"
                          >
                            <MessageCircle className="w-3 h-3" aria-hidden="true" />
                            Agregar WhatsApp
                          </button>
                        )}

                        <a
                          href={`mailto:${encodeURIComponent(item.correo)}?subject=${encodeURIComponent(
                            translateNow('email.inquiryReplySubject', {
                              studio: catalogo.condicionesGenerales.instagramPublico || BRAND_CONFIG.nombreCorto,
                            }),
                          )}`}
                          onClick={() =>
                            void actualizarConsultaRemota(item.id, {
                              marcarUltimoContacto: true,
                            })
                          }
                          className="px-2.5 py-1 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] rounded-[3px] text-[11px] font-medium inline-flex items-center gap-1"
                        >
                          <Mail className="w-3 h-3 text-[var(--color-acento)]" aria-hidden="true" />
                          Email
                        </a>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-[var(--color-texto-oscuro)] leading-relaxed whitespace-pre-line">
                      {item.interes}
                    </p>

                    {/* Acciones de conversión y panel expandible de notas privadas */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--color-texto-oscuro)]/10">
                      <div className="flex flex-wrap items-center gap-2">
                        {item.clienteId ? (
                          onIrAClientes && (
                            <button
                              type="button"
                              onClick={onIrAClientes}
                              className="px-2.5 py-1 border border-emerald-700/40 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 rounded-[3px] text-[11px] font-semibold inline-flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              Ver cliente
                            </button>
                          )
                        ) : (
                          <button
                            type="button"
                            disabled={convirtiendo || creandoSesion}
                            onClick={() => void convertirConsultaACliente(item)}
                            className="px-2.5 py-1 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] disabled:opacity-60 text-[var(--color-texto-claro)] rounded-[3px] text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <UserPlus className="w-3 h-3" aria-hidden="true" />
                            {convirtiendo ? 'Convirtiendo...' : 'Convertir en cliente'}
                          </button>
                        )}

                        {item.sesionId ? (
                          onAbrirSesion && (
                            <button
                              type="button"
                              onClick={() => onAbrirSesion(item.sesionId!)}
                              className="px-2.5 py-1 border border-blue-700/35 bg-blue-50 hover:bg-blue-100 text-blue-900 rounded-[3px] text-[11px] font-semibold inline-flex items-center gap-1"
                            >
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              Ver sesión
                            </button>
                          )
                        ) : (
                          <button
                            type="button"
                            disabled={creandoSesion || convirtiendo}
                            onClick={() => void convertirConsultaASesion(item)}
                            className="px-2.5 py-1 bg-[var(--color-info)] hover:bg-[var(--color-info-oscuro)] disabled:opacity-60 text-[var(--color-texto-claro)] rounded-[3px] text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <CalendarPlus className="w-3 h-3" aria-hidden="true" />
                            {creandoSesion ? 'Creando sesión...' : 'Convertir en sesión'}
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        aria-expanded={panelNotasAbierto}
                        onClick={() =>
                          setNotasExpandidas((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                          }))
                        }
                        className={`px-2.5 py-1 rounded-[3px] border text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                          panelNotasAbierto
                            ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] border-[var(--color-texto-oscuro)]'
                            : tieneNotas || notaCambiada || telCambiado
                              ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                              : 'bg-white text-[var(--color-texto-oscuro-suave)] border-[var(--color-texto-oscuro)]/20 hover:border-[var(--color-tinta-acento-claro)]'
                        }`}
                      >
                        <StickyNote className="w-3 h-3" aria-hidden="true" />
                        <span>
                          Notas privadas
                          {notaCambiada || telCambiado
                            ? ' (sin guardar)'
                            : tieneNotas
                              ? ' (1)'
                              : ''}
                        </span>
                        {panelNotasAbierto ? (
                          <ChevronUp className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-3 h-3" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    {panelNotasAbierto && (
                      <div className="dinky-paper-inset p-3 rounded-[4px] space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div className="sm:col-span-2">
                            <label
                              htmlFor={`notas-privadas-${item.id}`}
                              className="block text-[10px] font-mono uppercase text-[var(--color-tinta-acento)] mb-1"
                            >
                              Notas internas del tatuador (solo visibles en el panel)
                            </label>
                            <textarea
                              id={`notas-privadas-${item.id}`}
                              rows={3}
                              value={notaValor}
                              onChange={(e) =>
                                setNotasDraft((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value,
                                }))
                              }
                              placeholder="Ej. Quiere brazo derecho, presupuesto estimado $80, pendiente confirmar fecha..."
                              className="dinky-input-paper w-full px-2.5 py-1.5 text-xs bg-white"
                            />
                          </div>
                          <div className="flex flex-col justify-between gap-2">
                            <div>
                              <label
                                htmlFor={`whatsapp-consulta-${item.id}`}
                                className="block text-[10px] font-mono uppercase text-[var(--color-tinta-acento)] mb-1"
                              >
                                WhatsApp del cliente
                              </label>
                              <input
                                id={`whatsapp-consulta-${item.id}`}
                                type="tel"
                                value={telValor}
                                onChange={(e) =>
                                  setTelefonoDraft((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.value,
                                  }))
                                }
                                placeholder="+58 412 000 0000"
                                className="dinky-input-paper w-full px-2.5 py-1.5 text-xs bg-white font-mono"
                              />
                            </div>
                            <button
                              type="button"
                              disabled={ocupado || (!notaCambiada && !telCambiado)}
                              onClick={() =>
                                void actualizarConsultaRemota(
                                  item.id,
                                  {
                                    notasPrivadas: notaValor,
                                    telefono: telValor.trim(),
                                  },
                                  'Notas privadas y contacto guardados.',
                                )
                              }
                              className="w-full px-2.5 py-1.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] disabled:opacity-45 text-[var(--color-texto-claro)] text-[11px] font-semibold rounded-[3px] inline-flex items-center justify-center gap-1"
                            >
                              <Save className="w-3 h-3 text-[var(--color-acento)]" aria-hidden="true" />
                              {ocupado ? 'Guardando...' : 'Guardar notas'}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
