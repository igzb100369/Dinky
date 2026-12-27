import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  ImagePlus,
  Inbox,
  Mail,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings2,
  ShieldAlert,
  Sliders,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { auth } from '../firebase';
import {
  type CatalogoServiciosEstudio,
  type CategoriaServicioEstudio,
  clonarCatalogoServiciosDefault,
  type ServicioEstudioItem,
} from '../data/serviciosEstudio';
import {
  guardarCatalogoServiciosEstudio,
  obtenerCatalogoServiciosEstudio,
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

interface ConsultasServiciosPanelViewProps {
  tasaBcvActual?: number;
  onIrAParametros?: () => void;
}

interface ConsultaServicioRegistro {
  id: string;
  nombre: string;
  correo: string;
  interes: string;
  creadaEn: string;
  correoEnviado: boolean;
}

type PestanaServiciosPanel = 'catalogo' | 'marca' | 'consultas';
type SubPestanaEditor = 'general' | 'cliente' | 'interna';
type FiltroCategoria = 'todas' | CategoriaServicioEstudio;
type FiltroConsulta = 'todas' | 'correo' | 'registro';

const CATEGORIA_LABEL: Record<CategoriaServicioEstudio, string> = {
  promocion: 'Promoción',
  lienzo: 'Lienzo',
  referido: 'Beneficio',
  personalizado: 'Personalizado',
};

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

export const ConsultasServiciosPanelView: React.FC<
  ConsultasServiciosPanelViewProps
> = ({ tasaBcvActual, onIrAParametros }) => {
  const [pestana, setPestana] = useState<PestanaServiciosPanel>('catalogo');
  const [consultas, setConsultas] = useState<ConsultaServicioRegistro[]>([]);
  const [cargandoConsultas, setCargandoConsultas] = useState(true);
  const [errorConsultas, setErrorConsultas] = useState<string | null>(null);
  const [busquedaConsultas, setBusquedaConsultas] = useState('');
  const [filtroConsultas, setFiltroConsultas] =
    useState<FiltroConsulta>('todas');
  const [correoCopiadoId, setCorreoCopiadoId] = useState<string | null>(null);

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
      setConsultas(Array.isArray(data.consultas) ? data.consultas : []);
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
      const { catalogo: remoto } = await obtenerCatalogoServiciosEstudio({
        soloActivos: false,
      });
      setCatalogo(remoto);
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
      if (!q) return true;
      return (
        s.titulo.toLowerCase().includes(q) ||
        s.codigo.toLowerCase().includes(q) ||
        s.subtitulo.toLowerCase().includes(q) ||
        s.precioEtiqueta.toLowerCase().includes(q)
      );
    });
  }, [catalogo.servicios, filtroCategoria, busquedaServicio]);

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

  const consultasFiltradas = useMemo(() => {
    const q = busquedaConsultas.trim().toLowerCase();
    return consultas.filter((c) => {
      if (filtroConsultas === 'correo' && !c.correoEnviado) return false;
      if (filtroConsultas === 'registro' && c.correoEnviado) return false;
      if (!q) return true;
      return (
        c.nombre.toLowerCase().includes(q) ||
        c.correo.toLowerCase().includes(q) ||
        c.interes.toLowerCase().includes(q)
      );
    });
  }, [consultas, filtroConsultas, busquedaConsultas]);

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
    const copia: ServicioEstudioItem = {
      ...JSON.parse(JSON.stringify(item)),
      id: `srv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      titulo: `${item.titulo} (copia)`,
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

  const agregarServicio = (categoria: CategoriaServicioEstudio = 'promocion') => {
    setAvisoCatalogo(null);
    const nuevo = crearNuevoServicio(categoria);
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

  const totalActivos = useMemo(
    () => catalogo.servicios.filter((s) => s.activo).length,
    [catalogo.servicios],
  );

  return (
    <section className="space-y-4">
      {/* Cabecera compacta con pestañas claras */}
      <div className="dinky-paper-sheet p-4 sm:p-5 space-y-3">
        <BinderClip />
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-heading text-base sm:text-lg font-semibold uppercase tracking-wide text-[#181818]">
              Servicios, flyers y consultas
            </h2>
            <p className="text-xs text-[#55534D] mt-0.5">
              Selecciona una modalidad de la lista para editarla sin recorrer toda la página.{' '}
              <span className="font-mono text-[11px] text-[#8C6D46]">
                {totalActivos}/{catalogo.servicios.length} visibles · {tamanoCatalogoKb} KB
              </span>
            </p>
          </div>

          <div className="flex flex-wrap rounded-[4px] border border-[#181818]/20 bg-[#F4F1EA] p-1 gap-1 w-full lg:w-auto">
            <button
              type="button"
              onClick={() => setPestana('catalogo')}
              className={`px-2.5 sm:px-3 py-1.5 rounded-[3px] text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors flex-1 sm:flex-none ${
                pestana === 'catalogo'
                  ? 'bg-[#181818] text-[#F5F5F3]'
                  : 'text-[#55534D] hover:text-[#181818]'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Catálogo y flyers
            </button>
            <button
              type="button"
              onClick={() => setPestana('marca')}
              className={`px-2.5 sm:px-3 py-1.5 rounded-[3px] text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors flex-1 sm:flex-none ${
                pestana === 'marca'
                  ? 'bg-[#181818] text-[#F5F5F3]'
                  : 'text-[#55534D] hover:text-[#181818]'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Marca y condiciones
            </button>
            <button
              type="button"
              onClick={() => setPestana('consultas')}
              className={`px-2.5 sm:px-3 py-1.5 rounded-[3px] text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors flex-1 sm:flex-none ${
                pestana === 'consultas'
                  ? 'bg-[#181818] text-[#F5F5F3]'
                  : 'text-[#55534D] hover:text-[#181818]'
              }`}
            >
              <Inbox className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Consultas ({consultas.length})
            </button>
          </div>
        </div>
      </div>

      {/* Avisos de estado */}
      {pestana !== 'consultas' && errorCatalogo && (
        <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B] flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorCatalogo}</span>
        </div>
      )}
      {pestana !== 'consultas' && avisoCatalogo && (
        <div className="p-3 bg-[#F0FDF4] border border-[#BBF7D0] rounded-[4px] text-xs text-[#166534] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{avisoCatalogo}</span>
        </div>
      )}

      {/* Barra fija de cambios sin guardar */}
      {pestana !== 'consultas' && hayCambiosSinGuardar && (
        <div className="sticky top-2 z-20 rounded-[5px] border border-[#D4A373]/70 bg-[#181818] text-[#F5F5F3] px-4 py-2.5 shadow-[0_10px_24px_rgba(0,0,0,0.38)] flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#E8D5BA]">
            Tienes cambios sin guardar en el catálogo.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={guardandoCatalogo}
              onClick={descartarCambios}
              className="px-3 py-1.5 rounded-[4px] border border-white/20 text-xs text-[#D5D7DB] hover:text-white hover:border-white/40 transition-colors"
            >
              Descartar
            </button>
            <DinkyMotionButton
              type="button"
              disabled={guardandoCatalogo}
              onClick={() => void handleGuardarCatalogo()}
              className="px-4 py-1.5 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              {guardandoCatalogo ? 'Guardando...' : 'Guardar cambios'}
            </DinkyMotionButton>
          </div>
        </div>
      )}

      {pestana === 'catalogo' ? (
        cargandoCatalogo ? (
          <div className="dinky-paper-sheet p-10 text-center text-sm text-[#55534D]">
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
                <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#181818]">
                  Modalidades ({serviciosFiltrados.length})
                </h3>
                <button
                  type="button"
                  onClick={() => agregarServicio('promocion')}
                  className="px-2.5 py-1.5 bg-[#181818] hover:bg-[#2A2C30] text-[#F5F5F3] text-[11px] font-semibold rounded-[4px] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
                  Nuevo
                </button>
              </div>

              {/* Buscador */}
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[#8D929A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={busquedaServicio}
                  onChange={(e) => setBusquedaServicio(e.target.value)}
                  placeholder="Buscar servicio o promo..."
                  className="dinky-input-paper w-full pl-8 pr-3 py-1.5 text-xs"
                />
              </div>

              {/* Filtros por categoría */}
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['todas', 'Todas'],
                    ['promocion', 'Promos'],
                    ['lienzo', 'Lienzos'],
                    ['referido', 'Beneficio'],
                    ['personalizado', 'Autor'],
                  ] as const
                ).map(([clave, etiqueta]) => (
                  <button
                    key={clave}
                    type="button"
                    onClick={() => setFiltroCategoria(clave)}
                    className={`px-2 py-1 rounded-[3px] text-[10px] font-medium border transition-colors ${
                      filtroCategoria === clave
                        ? 'bg-[#181818] border-[#181818] text-[#F5F5F3]'
                        : 'bg-white/60 border-[#181818]/15 text-[#55534D] hover:border-[#8C6D46]'
                    }`}
                  >
                    {etiqueta}
                  </button>
                ))}
              </div>

              {/* Lista de ítems */}
              {serviciosFiltrados.length === 0 ? (
                <div className="dinky-paper-inset p-5 text-center space-y-2 rounded-[4px]">
                  <p className="text-xs text-[#55534D]">
                    {catalogo.servicios.length === 0
                      ? 'Aún no tienes servicios ni promociones cargadas.'
                      : 'Ninguna modalidad coincide con tu filtro.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => agregarServicio('promocion')}
                    className="px-3 py-1.5 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Crear primera modalidad
                  </button>
                </div>
              ) : (
                <ul className="space-y-1.5 max-h-[62vh] overflow-y-auto pr-0.5">
                  {serviciosFiltrados.map((item) => {
                    const seleccionado = servicioActivo?.id === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setServicioSeleccionadoId(item.id);
                            setConfirmarEliminarId(null);
                            setEditorMovilAbierto(true);
                          }}
                          className={`w-full text-left p-2 rounded-[5px] border transition-all flex items-center gap-2.5 ${
                            seleccionado
                              ? 'bg-[#FFFDF8] border-[#9E2A2B] shadow-[0_3px_10px_rgba(158,42,43,0.12)]'
                              : 'bg-white/60 border-[#181818]/12 hover:border-[#8C6D46]/70 hover:bg-white'
                          }`}
                        >
                          <div className="w-10 h-12 rounded-[3px] bg-[#141517] border border-[#181818]/20 overflow-hidden shrink-0 flex items-center justify-center">
                            {item.imagenUrl ? (
                              <img
                                src={item.imagenUrl}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <FileText
                                className="w-4 h-4 text-[#8D929A]"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[9px] font-mono uppercase tracking-wider text-[#8C6D46] truncate">
                                {CATEGORIA_LABEL[item.categoria]}
                                {item.codigo ? ` · ${item.codigo}` : ''}
                              </span>
                              <span
                                title={item.activo ? 'Visible' : 'Pausado'}
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  item.activo ? 'bg-emerald-500' : 'bg-[#9CA3AF]'
                                }`}
                              />
                            </div>
                            <p className="text-xs font-semibold text-[#181818] truncate leading-tight">
                              {item.titulo}
                            </p>
                            <p className="text-[11px] text-[#55534D] truncate">
                              {item.precioEtiqueta || item.subtitulo || 'Sin etiqueta'}
                            </p>
                          </div>
                        </button>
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
                  <p className="text-sm text-[#55534D]">
                    Selecciona una modalidad de la lista o crea una nueva para editarla aquí.
                  </p>
                  <button
                    type="button"
                    onClick={() => agregarServicio('promocion')}
                    className="px-4 py-2 bg-[#181818] hover:bg-[#2A2C30] text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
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
                      className="text-xs font-medium text-[#9E2A2B] inline-flex items-center gap-1 hover:underline"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      Volver a la lista
                    </button>
                  </div>

                  {/* Barra superior del ítem seleccionado */}
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-[#181818]/15 pb-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <MetalBadge
                          label={servicioActivo.activo ? 'Visible' : 'Pausado'}
                          tono={servicioActivo.activo ? 'ok' : 'neutral'}
                        />
                        {servicioActivo.destacado && (
                          <MetalBadge label="Destacado" tono="cobre" />
                        )}
                      </div>
                      <h3 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-[#181818] leading-snug">
                        {servicioActivo.titulo}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={indiceServicioActivo <= 0}
                        onClick={() => moverServicio(servicioActivo.id, -1)}
                        title="Subir en el orden"
                        className="p-1.5 rounded-[4px] border border-[#181818]/20 bg-white hover:border-[#8C6D46] disabled:opacity-35 text-[#181818]"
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
                        className="p-1.5 rounded-[4px] border border-[#181818]/20 bg-white hover:border-[#8C6D46] disabled:opacity-35 text-[#181818]"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicarServicio(servicioActivo)}
                        title="Duplicar modalidad"
                        className="px-2.5 py-1.5 rounded-[4px] border border-[#181818]/20 bg-white hover:border-[#8C6D46] text-[11px] font-medium text-[#181818] inline-flex items-center gap-1"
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
                        className="px-2.5 py-1.5 rounded-[4px] border border-[#181818]/20 bg-white hover:border-[#9E2A2B] text-[11px] font-medium text-[#181818] inline-flex items-center gap-1"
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
                    <div className="inline-flex rounded-[4px] border border-[#181818]/18 bg-[#F4F1EA] p-0.5">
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
                              ? 'bg-[#181818] text-[#F5F5F3]'
                              : 'text-[#55534D] hover:text-[#181818]'
                          }`}
                        >
                          {etiqueta}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setMostrarVistaPrevia((prev) => !prev)}
                      className="text-[11px] font-medium text-[#8C6D46] hover:text-[#181818] inline-flex items-center gap-1 underline underline-offset-4"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      {mostrarVistaPrevia ? 'Ocultar vista previa' : 'Ver cómo lo ve el cliente'}
                    </button>
                  </div>

                  {/* Vista previa instantánea opcional */}
                  {mostrarVistaPrevia && (
                    <div className="dinky-paper-inset p-4 rounded-[6px] border-[#9E2A2B]/35 space-y-2.5 bg-[#FFFDF8]">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-[#9E2A2B]">
                        Vista previa aproximada en el portal del cliente
                      </div>
                      <div className="flex flex-col sm:flex-row gap-3 items-start">
                        {servicioActivo.imagenUrl && (
                          <img
                            src={servicioActivo.imagenUrl}
                            alt=""
                            className="w-24 h-30 rounded-[4px] object-cover border border-[#181818]/20 shrink-0"
                          />
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[10px] font-mono uppercase text-[#8C6D46]">
                                {servicioActivo.codigo}
                              </p>
                              <h4 className="font-heading text-sm font-bold uppercase text-[#181818]">
                                {servicioActivo.titulo}
                              </h4>
                              <p className="text-[11px] text-[#55534D]">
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
                                  <span className="px-2 py-0.5 rounded-[3px] bg-[#181818] text-[#D4A373] font-display text-xs font-bold">
                                    {servicioActivo.precioEtiqueta}
                                  </span>
                                  {eqBs && (
                                    <span className="text-[10px] font-mono text-[#55534D]">
                                      {eqBs}
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                          <p className="text-xs text-[#181818] leading-relaxed">
                            {servicioActivo.explicacionCliente}
                          </p>
                          {servicioActivo.variables.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {servicioActivo.variables.slice(0, 4).map((v, i) => (
                                <span
                                  key={`${v.clave}-${i}`}
                                  className="text-[10px] font-mono px-1.5 py-0.5 rounded-[3px] border border-[#181818]/15 bg-[#F7F3EA] text-[#45433E]"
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
                        <div className="w-full sm:w-[120px] shrink-0 aspect-[4/5] rounded-[4px] border border-[#181818]/20 bg-[#141517] overflow-hidden flex items-center justify-center">
                          {servicioActivo.imagenUrl ? (
                            <img
                              src={servicioActivo.imagenUrl}
                              alt={`Flyer de ${servicioActivo.titulo}`}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="text-[10px] font-mono uppercase text-[#8D929A] px-2 text-center">
                              Solo texto
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 space-y-2.5 w-full">
                          <div>
                            <div className="text-xs font-heading uppercase tracking-wider font-semibold text-[#181818]">
                              Flyer o imagen (opcional)
                            </div>
                            <p className="text-[11px] text-[#55534D]">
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
                              className="px-3 py-1.5 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <Upload
                                className="w-3.5 h-3.5 text-[#D4A373]"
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
                                className="px-2.5 py-1.5 border border-[#181818]/20 bg-white hover:border-[#9E2A2B] hover:text-[#9E2A2B] text-[#55534D] text-xs font-medium rounded-[4px] inline-flex items-center gap-1"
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
                          <label className="block text-[11px] font-mono uppercase text-[#55534D] mb-1">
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
                          <label className="block text-[11px] font-mono uppercase text-[#55534D] mb-1">
                            Categoría
                          </label>
                          <select
                            value={servicioActivo.categoria}
                            onChange={(e) =>
                              actualizarServicio(servicioActivo.id, {
                                categoria: e.target
                                  .value as CategoriaServicioEstudio,
                              })
                            }
                            className="dinky-input-paper w-full px-3 py-2 text-xs"
                          >
                            <option value="promocion">Promoción</option>
                            <option value="lienzo">
                              Convocatoria de lienzo
                            </option>
                            <option value="referido">
                              Beneficio / Referido
                            </option>
                            <option value="personalizado">
                              Pieza personalizada
                            </option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-mono uppercase text-[#55534D] mb-1">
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
                          <label className="block text-[11px] font-mono uppercase text-[#55534D] mb-1">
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
                          <label className="block text-[11px] font-mono uppercase text-[#55534D] mb-1">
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
                                <span className="text-[10px] font-mono text-[#8C6D46] whitespace-nowrap">
                                  {eqBs}
                                </span>
                              ) : null;
                            })()}
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-mono uppercase text-[#55534D] mb-1">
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
                          <label className="block text-[11px] font-mono uppercase text-[#55534D] mb-1">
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
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#181818]/12">
                        <label className="inline-flex items-center gap-2 text-xs text-[#181818] cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={Boolean(servicioActivo.destacado)}
                            onChange={(e) =>
                              actualizarServicio(servicioActivo.id, {
                                destacado: e.target.checked,
                              })
                            }
                            className="h-4 w-4 accent-[#8C6D46]"
                          />
                          Resaltar como modalidad destacada
                        </label>

                        {confirmarEliminarId === servicioActivo.id ? (
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-[#991B1B] font-medium">
                              ¿Eliminar esta modalidad?
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                eliminarServicio(servicioActivo.id)
                              }
                              className="px-2.5 py-1 bg-[#991B1B] text-white text-[11px] font-semibold rounded-[3px]"
                            >
                              Sí, quitar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmarEliminarId(null)}
                              className="px-2.5 py-1 border border-[#181818]/20 text-[11px] rounded-[3px] text-[#55534D]"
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
                            className="px-2.5 py-1 text-[11px] font-medium text-[#991B1B] border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] rounded-[3px] inline-flex items-center gap-1"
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
                        <label className="block text-xs font-heading uppercase tracking-wider font-semibold text-[#181818] mb-1">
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
                          <label className="block text-[11px] font-medium text-[#55534D] mb-1">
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
                          <label className="block text-[11px] font-medium text-[#55534D] mb-1">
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

                      <div className="space-y-2 pt-2 border-t border-[#181818]/12">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[#181818]">
                            Variables visibles ({servicioActivo.variables.length})
                          </span>
                          <button
                            type="button"
                            onClick={() => agregarVariable(servicioActivo.id)}
                            className="text-[11px] font-medium text-[#9E2A2B] hover:underline inline-flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" aria-hidden="true" />
                            Agregar variable
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {servicioActivo.variables.map((v, idx) => (
                            <div
                              key={`${servicioActivo.id}-var-${idx}`}
                              className="bg-white/75 border border-[#181818]/12 rounded-[4px] p-2 space-y-1.5"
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
                                  className="p-1 text-[#8D929A] hover:text-[#991B1B]"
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
                        <div className="text-xs font-heading uppercase tracking-wider font-semibold text-[#9E2A2B]">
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
                          <label className="block text-[11px] font-medium text-[#55534D] mb-1">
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
                        <div className="pt-2 border-t border-[#181818]/15 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="text-xs font-heading uppercase tracking-wider font-semibold text-[#181818]">
                                Generador de cartel de lienzo
                              </div>
                              <p className="text-[11px] text-[#55534D]">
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
                                className="px-3.5 py-2 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <ImagePlus
                                  className="w-3.5 h-3.5 text-[#D4A373]"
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
                                  className="px-3.5 py-2 bg-[#2F5E3B] hover:bg-[#244A2E] text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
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
                                className="max-w-[240px] w-full rounded-[6px] border border-[#181818]/25 shadow-[0_10px_24px_rgba(24,24,24,0.22)]"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Pie de acción del editor */}
                  <div className="pt-3 border-t border-[#181818]/15 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-[#55534D]">
                      {hayCambiosSinGuardar
                        ? 'Recuerda guardar para publicar tus cambios.'
                        : 'Todo está al día y publicado.'}
                    </span>
                    <DinkyMotionButton
                      type="button"
                      disabled={guardandoCatalogo}
                      onClick={() => void handleGuardarCatalogo()}
                      className="px-4 py-2 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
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
      ) : pestana === 'marca' ? (
        /* PESTAÑA 2: Marca y condiciones generales */
        <div className="dinky-paper-sheet p-5 sm:p-6 space-y-5 max-w-4xl">
          <BinderClip />
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#181818]/15 pb-3">
            <div>
              <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#181818]">
                Condiciones generales y firma del estudio
              </h3>
              <p className="text-xs text-[#55534D] mt-0.5">
                Estos datos se muestran al pie de tus servicios y permiten adaptar la app a cualquier artista o marca.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {confirmarRestaurar ? (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-[#991B1B] font-medium">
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
                    className="px-2.5 py-1 bg-[#991B1B] text-white text-[11px] font-semibold rounded-[3px]"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmarRestaurar(false)}
                    className="px-2.5 py-1 border border-[#181818]/20 text-[11px] rounded-[3px] text-[#55534D]"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmarRestaurar(true)}
                  className="px-3 py-1.5 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-white text-xs font-medium text-[#181818] rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Restaurar base
                </button>
              )}
              <DinkyMotionButton
                type="button"
                disabled={guardandoCatalogo}
                onClick={() => void handleGuardarCatalogo()}
                className="px-4 py-1.5 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                {guardandoCatalogo ? 'Guardando...' : 'Guardar cambios'}
              </DinkyMotionButton>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2 dinky-paper-inset p-4 rounded-[5px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-heading uppercase tracking-wider font-semibold text-[#181818]">
                  Tasa BCV unificada (solo lectura aquí)
                </div>
                <p className="text-sm font-mono font-bold text-[#9E2A2B]">
                  {tasaBcvUnificada > 0
                    ? formatearTasaBcv(tasaBcvUnificada)
                    : 'Sin configurar aún (0 Bs / USD)'}
                </p>
                <p className="text-[11px] text-[#55534D]">
                  Para evitar duplicados, la tasa BCV se edita únicamente como número en <strong>Inventario → Parámetros del estudio</strong>. Todas las promociones calculan su equivalente en Bs automáticamente con este valor.
                </p>
              </div>
              {onIrAParametros && (
                <button
                  type="button"
                  onClick={onIrAParametros}
                  className="px-3.5 py-2 bg-[#181818] hover:bg-[#2A2C30] text-[#F5F5F3] text-xs font-semibold rounded-[4px] whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  Editar en Parámetros
                </button>
              )}
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#181818] mb-1">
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
              <label className="block text-xs font-medium text-[#181818] mb-1">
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
              <label className="block text-xs font-medium text-[#181818] mb-1">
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
              <label className="block text-xs font-medium text-[#181818] mb-1">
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
              <label className="block text-xs font-medium text-[#181818] mb-1">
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
      ) : (
        /* PESTAÑA 3: Bandeja de consultas con búsqueda, filtros y acciones rápidas */
        <div className="space-y-4">
          <div className="dinky-paper-sheet p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
              <div className="relative flex-1 min-w-0 w-full sm:w-auto sm:min-w-[200px]">
                <Search
                  className="w-3.5 h-3.5 text-[#8D929A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={busquedaConsultas}
                  onChange={(e) => setBusquedaConsultas(e.target.value)}
                  placeholder="Buscar por nombre, correo o interés..."
                  className="dinky-input-paper w-full pl-8 pr-3 py-1.5 text-xs"
                />
              </div>
              <div className="flex flex-wrap rounded-[4px] border border-[#181818]/18 bg-[#F4F1EA] p-0.5 max-w-full">
                {(
                  [
                    ['todas', 'Todas'],
                    ['correo', 'Correo enviado'],
                    ['registro', 'Solo registro'],
                  ] as const
                ).map(([clave, etiqueta]) => (
                  <button
                    key={clave}
                    type="button"
                    onClick={() => setFiltroConsultas(clave)}
                    className={`px-2.5 py-1 rounded-[3px] text-[11px] font-medium transition-colors whitespace-nowrap ${
                      filtroConsultas === clave
                        ? 'bg-[#181818] text-[#F5F5F3]'
                        : 'text-[#55534D] hover:text-[#181818]'
                    }`}
                  >
                    {etiqueta}
                  </button>
                ))}
              </div>
            </div>

            <DinkyMotionButton
              type="button"
              disabled={cargandoConsultas}
              onClick={() => void cargarConsultas()}
              className="px-3.5 py-1.5 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-[#E6DEC8] text-xs font-medium text-[#181818] rounded-[4px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-60 whitespace-nowrap self-start sm:self-auto"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${cargandoConsultas ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Actualizar
            </DinkyMotionButton>
          </div>

          {errorConsultas && (
            <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
              {errorConsultas}
            </div>
          )}

          {cargandoConsultas ? (
            <div className="dinky-paper-sheet p-10 text-center text-sm text-[#55534D]">
              <BinderClip />
              {obtenerMensajeCargaAleatorio()}
            </div>
          ) : consultasFiltradas.length === 0 ? (
            <div className="dinky-paper-sheet p-10 text-center text-sm text-[#55534D]">
              <BinderClip />
              {TONO_DINKY.sinDatos}{' '}
              {consultas.length === 0
                ? 'Aún no hay consultas registradas desde Consulta de servicios.'
                : 'No hay consultas que coincidan con tu búsqueda.'}
            </div>
          ) : (
            <div className="space-y-3">
              {consultasFiltradas.map((item) => {
                const fechaTexto = (() => {
                  try {
                    return new Date(item.creadaEn).toLocaleString('es-VE', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    });
                  } catch {
                    return item.creadaEn;
                  }
                })();

                return (
                  <article
                    key={item.id}
                    className="dinky-paper-sheet p-4 sm:p-5 space-y-2.5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#181818]/12 pb-2.5">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#181818]">
                          {item.nombre}
                        </h3>
                        <div className="text-xs text-[#55534D] flex flex-wrap items-center gap-2 mt-0.5">
                          <span className="truncate">{item.correo}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-[11px]">
                            {fechaTexto}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <MetalBadge
                          label={
                            item.correoEnviado
                              ? 'Correo enviado'
                              : 'Solo registro'
                          }
                          tono={item.correoEnviado ? 'ok' : 'cobre'}
                        />
                        <button
                          type="button"
                          onClick={() => void copiarCorreoConsulta(item)}
                          className="px-2 py-1 border border-[#181818]/20 bg-white hover:border-[#8C6D46] rounded-[3px] text-[11px] font-medium text-[#181818] inline-flex items-center gap-1"
                        >
                          {correoCopiadoId === item.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                              Copiado
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" aria-hidden="true" />
                              Copiar
                            </>
                          )}
                        </button>
                        <a
                          href={`mailto:${encodeURIComponent(item.correo)}?subject=${encodeURIComponent(`Respuesta a tu consulta — ${catalogo.condicionesGenerales.instagramPublico || 'Estudio'}`)}`}
                          className="px-2.5 py-1 bg-[#181818] hover:bg-[#2A2C30] text-[#F5F5F3] rounded-[3px] text-[11px] font-medium inline-flex items-center gap-1"
                        >
                          <Mail className="w-3 h-3 text-[#D4A373]" aria-hidden="true" />
                          Responder
                        </a>
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm text-[#181818] leading-relaxed whitespace-pre-line">
                      {item.interes}
                    </p>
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
