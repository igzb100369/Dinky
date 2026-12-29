import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatFechaHora, formatMoneda, formatNumero } from '../utils/formatoRegional';
import { useTranslation } from '../i18n';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Calculator,
  CheckCircle2,
  DollarSign,
  Info,
  LayoutDashboard,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Settings,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  cargarCatalogoEstandarInventario,
  cargarPlantillaRecetaEstilo,
  eliminarItemInventario,
  eliminarProveedorInventario,
  eliminarRecetaInventario,
  guardarItemInventario,
  guardarParametrosEstudio,
  guardarProveedorInventario,
  guardarRecetaInventario,
  obtenerCostosOperativos,
  obtenerItemsInventarioUnaVez,
  obtenerParametrosEstudio,
  obtenerRecetasInventarioUnaVez,
  registrarMovimientoInventario,
  restaurarCatalogoEstandarInventario,
  subscribeItemsInventario,
  subscribeMovimientosInventario,
  subscribeProveedoresInventario,
  subscribeRecetasInventario,
} from '../services/dinkyDb';
import { PLANTILLAS_RECETAS_ESTILO } from '../data/catalogoEstandar';
import {
  ALQUILER_ESPACIO_OPCIONES,
  type AlquilerEspacioTipo,
  BLUEPRINT_LIMITS,
  CATEGORIAS_ITEM_INVENTARIO,
  type CategoriaItemInventario,
  type Cliente,
  ESTILO_SESION_OTRO,
  ESTILOS_RECETA_OPCIONES,
  type InventarioItem,
  type ModeloNegocio,
  MODELOS_NEGOCIO,
  type MonedaBaseParametros,
  MONEDAS_BASE_PARAMETROS,
  type MovimientoInventario,
  PARAMETROS_ESTUDIO_INICIAL,
  type ParametrosEstudio,
  type ProveedorInventario,
  type RecetaInventario,
  type Sesion,
  TIPOS_ITEM_INVENTARIO,
  type TipoItemInventario,
  type TipoMaquina,
  TIPOS_MAQUINA,
  TIPOS_MOVIMIENTO_INVENTARIO,
  type TipoMovimientoInventario,
  UNIDADES_INVENTARIO,
  type UnidadInventario,
} from '../types/dinky';
import { formatearMonto } from '../utils/finanzasHelpers';
import {
  calcularCapacidadPorEstilo,
  type CapacidadEstiloResultado,
} from '../utils/inventarioCapacidad';
import { calcularRecomendacionesCompra } from '../utils/inventarioCompras';
import { calcularDashboardInventario } from '../utils/inventarioDashboard';
import {
  calcularComparacionTresVias,
  calcularPricingSesiones,
  formatearDiferenciaPricing,
  formatearHorasPricing,
  formatearMontoPricing,
  indexarInventarioParaPricing,
  MENSAJE_FALTAN_DATOS_PRICING,
  resumenCortoRangoVsSugerido,
} from '../utils/inventarioPricing';
import {
  calcularCostoHoraEstadistico,
  type CostosOperativosConfig,
} from '../utils/costoHoraEstadistico';
import { CostosOperativosCard } from './CostosOperativosCard';
import {
  buscarClienteDeSesion,
  construirMapaClientes,
} from '../utils/panelOperativo';
import { calcularAnalisisMaterial } from '../utils/analisisMaterial';
import { TONO_DINKY } from '../utils/personalidadDinky';
import {
  CODIGO_PAIS_POR_DEFECTO,
  formatearTelefono,
  PAISES_TELEFONO,
  validarTelefonoOpcional,
} from '../utils/telefono';
import { BinderClip, DinkyMotionButton, MetalBadge } from './DinkyMotifs';
import { SelectorAgujaTipPreset } from './SelectorAgujaTipPreset';
import { TelefonoInput } from './TelefonoInput';

type TabInventario =
  | 'dashboard'
  | 'items'
  | 'recetas'
  | 'movimientos'
  | 'capacidad'
  | 'compras'
  | 'pricing'
  | 'analisis-material'
  | 'proveedores'
  | 'parametros';

interface InventarioViewProps {
  esDueno: boolean;
  sesiones: Sesion[];
  clientes?: Cliente[];
  onVerDetalleSesion?: (sesionId: string) => void;
  codigoPais?: string;
  onParametrosActualizados?: (parametros: ParametrosEstudio) => void;
}

interface ConfirmacionEliminar {
  tipo: 'item' | 'receta' | 'proveedor';
  id: string;
  titulo: string;
  detalle: string;
}

const OPCIONES_ESTILO_ESTANDAR = ESTILOS_RECETA_OPCIONES.filter(
  (op) => op !== ESTILO_SESION_OTRO,
) as readonly string[];

function extraerMensajeError(err: unknown, fallback: string): string {
  let raw = '';
  if (err instanceof Error) {
    raw = err.message || '';
  }
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed.error) raw = parsed.error;
    } catch {
      // Mantener mensaje original
    }
  }
  if (!raw) return fallback;
  if (
    raw.toLowerCase().includes('missing or insufficient permissions') ||
    raw.toLowerCase().includes('permission-denied')
  ) {
    return 'No tienes permisos para realizar esta acción o algún campo no cumple las reglas de validación.';
  }
  return raw;
}

function formatearCantidad(valor: number): string {
  const redondeado = Math.round(valor * 10000) / 10000;
  return formatNumero(redondeado, undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  });
}

function formatearPrecioUnitario(valor: number): string {
  const redondeado = Math.round(valor * 10000) / 10000;
  if (redondeado > 0 && redondeado < 0.01) {
    return formatMoneda(redondeado, 'USD', undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    });
  }
  return formatearMonto(redondeado, 'USD');
}

function formatearFechaHoraCorta(iso: string): string {
  if (!iso) return '—';
  return formatFechaHora(iso, undefined, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function fechaLocalDesdeIso(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatearFechaYmdCorta(ymd: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : ymd;
}

function parsearNumeroEstricto(raw: string): number {
  const limpio = raw.trim();
  if (!limpio) return Number.NaN;
  return Number(limpio);
}

export const InventarioView: React.FC<InventarioViewProps> = ({
  esDueno,
  sesiones,
  clientes = [],
  onVerDetalleSesion,
  codigoPais = CODIGO_PAIS_POR_DEFECTO,
  onParametrosActualizados,
}) => {
  const { regionLocale } = useTranslation();
  const [tab, setTab] = useState<TabInventario>('dashboard');

  const [items, setItems] = useState<InventarioItem[]>([]);
  const [recetas, setRecetas] = useState<RecetaInventario[]>([]);
  const [movimientos, setMovimientos] = useState<MovimientoInventario[]>([]);
  const [proveedores, setProveedores] = useState<ProveedorInventario[]>([]);

  const [cargandoItems, setCargandoItems] = useState(true);
  const [cargandoRecetas, setCargandoRecetas] = useState(true);
  const [cargandoMovimientos, setCargandoMovimientos] = useState(true);
  const [cargandoProveedores, setCargandoProveedores] = useState(true);

  const [errorSync, setErrorSync] = useState<string | null>(null);
  const [avisoOk, setAvisoOk] = useState<string | null>(null);

  // Filtros
  const [filtroCategoria, setFiltroCategoria] = useState<string>('Todas');
  const [filtroTipoItem, setFiltroTipoItem] = useState<string>('Todos');
  const [filtroEstilo, setFiltroEstilo] = useState<string>('Todos');
  const [filtroTipoMov, setFiltroTipoMov] = useState<string>('Todos');
  const [filtroDesde, setFiltroDesde] = useState<string>('');
  const [filtroHasta, setFiltroHasta] = useState<string>('');
  const [cargandoCatalogo, setCargandoCatalogo] = useState(false);
  const [cargandoPlantilla, setCargandoPlantilla] = useState<string | null>(null);

  // Modal ítem
  const [modalItemAbierto, setModalItemAbierto] = useState(false);
  const [itemEditando, setItemEditando] = useState<InventarioItem | null>(null);
  const [itemNombre, setItemNombre] = useState('');
  const [itemCategoria, setItemCategoria] =
    useState<CategoriaItemInventario>('Tinta');
  const [itemTipo, setItemTipo] = useState<TipoItemInventario>('Consumible');
  const [itemUnidad, setItemUnidad] = useState<UnidadInventario>('Unidad');
  const [itemStockActual, setItemStockActual] = useState('0');
  const [itemStockMinimo, setItemStockMinimo] = useState('0');
  const [itemPrecio, setItemPrecio] = useState('0');
  const [itemProveedor, setItemProveedor] = useState('');
  const [itemNotas, setItemNotas] = useState('');
  const [errorItem, setErrorItem] = useState<string | null>(null);
  const [guardandoItem, setGuardandoItem] = useState(false);

  // INV.10 — Edición inline en tabla de ítems y restauración de catálogo estándar
  const [inlineEdit, setInlineEdit] = useState<{
    itemId: string;
    campo: 'precio' | 'stockMinimo';
    valor: string;
  } | null>(null);
  const [guardandoInlineId, setGuardandoInlineId] = useState<string | null>(null);
  const [confirmRestaurarCatalogo, setConfirmRestaurarCatalogo] = useState(false);
  const [restaurandoCatalogo, setRestaurandoCatalogo] = useState(false);

  // Modal receta
  const [modalRecetaAbierto, setModalRecetaAbierto] = useState(false);
  const [recetaEditando, setRecetaEditando] = useState<RecetaInventario | null>(
    null,
  );
  const [recetaEstiloSelect, setRecetaEstiloSelect] = useState<string>(
    ESTILOS_RECETA_OPCIONES[0],
  );
  const [recetaEstiloOtro, setRecetaEstiloOtro] = useState('');
  const [recetaItemId, setRecetaItemId] = useState('');
  const [recetaCantidad, setRecetaCantidad] = useState('1');
  const [recetaUnidad, setRecetaUnidad] = useState<string>('Unidad');
  const [errorReceta, setErrorReceta] = useState<string | null>(null);
  const [guardandoReceta, setGuardandoReceta] = useState(false);

  // Modal movimiento
  const [modalMovAbierto, setModalMovAbierto] = useState(false);
  const [movItemId, setMovItemId] = useState('');
  const [movTipo, setMovTipo] = useState<TipoMovimientoInventario>('Entrada');
  const [movCantidad, setMovCantidad] = useState('');
  const [movMotivo, setMovMotivo] = useState('');
  const [movSesionId, setMovSesionId] = useState('');
  const [errorMov, setErrorMov] = useState<string | null>(null);
  const [guardandoMov, setGuardandoMov] = useState(false);

  // Modal proveedor (INV.4)
  const [modalProvAbierto, setModalProvAbierto] = useState(false);
  const [provEditando, setProvEditando] = useState<ProveedorInventario | null>(
    null,
  );
  const [provNombre, setProvNombre] = useState('');
  const [provContacto, setProvContacto] = useState('');
  const [provTelefono, setProvTelefono] = useState('');
  const [provCorreo, setProvCorreo] = useState('');
  const [provDireccion, setProvDireccion] = useState('');
  const [provNotas, setProvNotas] = useState('');
  const [errorProv, setErrorProv] = useState<string | null>(null);
  const [guardandoProv, setGuardandoProv] = useState(false);

  // Confirmación eliminar (solo dueño)
  const [confirmEliminar, setConfirmEliminar] =
    useState<ConfirmacionEliminar | null>(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null);

  // INV.2 — Capacidad por estilo (cálculo puntual al abrir la pestaña, no en tiempo real)
  const [capacidadFilas, setCapacidadFilas] = useState<
    CapacidadEstiloResultado[]
  >([]);
  const [capacidadCalculadaEn, setCapacidadCalculadaEn] = useState<
    string | null
  >(null);
  const [capacidadTruncada, setCapacidadTruncada] = useState(false);
  const [cargandoCapacidad, setCargandoCapacidad] = useState(false);
  const [errorCapacidad, setErrorCapacidad] = useState<string | null>(null);
  const capacidadReqIdRef = useRef(0);

  const ejecutarCalculoCapacidad = useCallback(async () => {
    const reqId = ++capacidadReqIdRef.current;
    setCargandoCapacidad(true);
    setErrorCapacidad(null);
    try {
      const [itemsSnap, recetasSnap] = await Promise.all([
        obtenerItemsInventarioUnaVez(),
        obtenerRecetasInventarioUnaVez(),
      ]);
      if (reqId !== capacidadReqIdRef.current) return;
      setCapacidadFilas(calcularCapacidadPorEstilo(itemsSnap, recetasSnap));
      setCapacidadCalculadaEn(new Date().toISOString());
      setCapacidadTruncada(itemsSnap.length >= 500 || recetasSnap.length >= 500);
    } catch (err) {
      if (reqId !== capacidadReqIdRef.current) return;
      setErrorCapacidad(
        extraerMensajeError(
          err,
          'No pudimos calcular la capacidad por estilo. Intenta de nuevo.',
        ),
      );
    } finally {
      if (reqId === capacidadReqIdRef.current) {
        setCargandoCapacidad(false);
      }
    }
  }, []);

  useEffect(() => {
    if (tab !== 'capacidad') return;
    void ejecutarCalculoCapacidad();
    return () => {
      capacidadReqIdRef.current += 1;
    };
  }, [tab, ejecutarCalculoCapacidad]);

  const resumenCapacidad = useMemo(() => {
    let disponibles = 0;
    let sinStock = 0;
    let sinReceta = 0;
    for (const fila of capacidadFilas) {
      if (fila.estado === 'disponible') disponibles += 1;
      else if (fila.estado === 'sin_stock') sinStock += 1;
      else sinReceta += 1;
    }
    return { disponibles, sinStock, sinReceta };
  }, [capacidadFilas]);

  // INV.3 — Recomendaciones de compra (calculadas solo al mostrar la pestaña, sin lecturas extra)
  const comprasData = useMemo(() => {
    if (tab !== 'compras') return null;
    return calcularRecomendacionesCompra(items, recetas, sesiones);
  }, [tab, items, recetas, sesiones]);

  // INV.6 — Dashboard de inventario (calculado en memoria solo al mostrar la pestaña, sin lecturas extra)
  const cargandoDashboard =
    cargandoItems || cargandoRecetas || cargandoProveedores;
  const sinDatosInventario =
    !cargandoDashboard &&
    items.length === 0 &&
    recetas.length === 0 &&
    proveedores.length === 0;

  // INV.5 — Parámetros del estudio (lectura puntual al abrir la pestaña, sin auto-escritura)
  const [paramCostoHora, setParamCostoHora] = useState(
    String(PARAMETROS_ESTUDIO_INICIAL.Costo_hora),
  );
  const [paramMargen, setParamMargen] = useState(
    String(PARAMETROS_ESTUDIO_INICIAL.Margen_seguridad),
  );
  const [paramMoneda, setParamMoneda] = useState<MonedaBaseParametros>(
    PARAMETROS_ESTUDIO_INICIAL.Moneda_base,
  );
  const [paramTasaBcv, setParamTasaBcv] = useState(
    String(PARAMETROS_ESTUDIO_INICIAL.Tasa_bcv),
  );
  const [paramHorasSesion, setParamHorasSesion] = useState(
    String(PARAMETROS_ESTUDIO_INICIAL.Horas_sesion_estandar),
  );
  const [paramNotas, setParamNotas] = useState('');
  const [paramCodigoPais, setParamCodigoPais] = useState(
    CODIGO_PAIS_POR_DEFECTO,
  );
  const [paramModeloNegocio, setParamModeloNegocio] = useState<ModeloNegocio>(
    PARAMETROS_ESTUDIO_INICIAL.Modelo_negocio ?? 'independiente',
  );
  const [paramTipoMaquina, setParamTipoMaquina] = useState<TipoMaquina>(
    PARAMETROS_ESTUDIO_INICIAL.Tipo_maquina ?? 'rotativa',
  );
  const [paramAlquilerEspacio, setParamAlquilerEspacio] =
    useState<AlquilerEspacioTipo>(
      PARAMETROS_ESTUDIO_INICIAL.Alquiler_espacio ?? 'no',
    );
  const [paramAlquilerMonto, setParamAlquilerMonto] = useState(
    String(PARAMETROS_ESTUDIO_INICIAL.Alquiler_monto ?? 0),
  );
  const [paramMargenGanancia, setParamMargenGanancia] = useState(
    String(PARAMETROS_ESTUDIO_INICIAL.Margen_ganancia_estandar ?? 30),
  );
  const [paramReinversion, setParamReinversion] = useState(
    String(PARAMETROS_ESTUDIO_INICIAL.Reinversion_materiales ?? 15),
  );
  const [parametrosGuardados, setParametrosGuardados] =
    useState<ParametrosEstudio | null>(null);
  const [paramExisteEnDb, setParamExisteEnDb] = useState<boolean | null>(null);
  const [costosOperativos, setCostosOperativos] =
    useState<CostosOperativosConfig | null>(null);
  const [costosOperativosExiste, setCostosOperativosExiste] = useState(false);
  const [paramActualizadoEn, setParamActualizadoEn] = useState('');
  const [paramActualizadoPor, setParamActualizadoPor] = useState('');
  const codigoPaisEfectivo = paramCodigoPais || codigoPais || CODIGO_PAIS_POR_DEFECTO;
  const [cargandoParam, setCargandoParam] = useState(false);
  const [guardandoParam, setGuardandoParam] = useState(false);
  const [errorParam, setErrorParam] = useState<string | null>(null);
  const [incluirCanceladasPricing, setIncluirCanceladasPricing] =
    useState(false);
  const paramReqIdRef = useRef(0);

  const dashboardData = useMemo(() => {
    if (tab !== 'dashboard') return null;
    return calcularDashboardInventario(
      items,
      recetas,
      proveedores,
      sesiones,
      new Date(),
      parametrosGuardados,
    );
  }, [tab, items, recetas, proveedores, sesiones, parametrosGuardados]);

  const cargarParametros = useCallback(async () => {
    const reqId = ++paramReqIdRef.current;
    setCargandoParam(true);
    setErrorParam(null);
    try {
      const [{ parametros, existeEnDb }, costosRes] = await Promise.all([
        obtenerParametrosEstudio(),
        obtenerCostosOperativos().catch(() => null),
      ]);
      if (reqId !== paramReqIdRef.current) return;
      if (costosRes) {
        setCostosOperativos(costosRes.config);
        setCostosOperativosExiste(costosRes.existeEnDb);
      }
      setParamCostoHora(String(parametros.Costo_hora));
      setParamMargen(String(parametros.Margen_seguridad));
      setParamMoneda(parametros.Moneda_base);
      setParamTasaBcv(String(parametros.Tasa_bcv));
      setParamHorasSesion(String(parametros.Horas_sesion_estandar));
      setParamNotas(parametros.Notas ?? '');
      setParamCodigoPais(parametros.Codigo_pais ?? CODIGO_PAIS_POR_DEFECTO);
      setParamModeloNegocio(parametros.Modelo_negocio ?? 'independiente');
      setParamTipoMaquina(parametros.Tipo_maquina ?? 'rotativa');
      setParamAlquilerEspacio(parametros.Alquiler_espacio ?? 'no');
      setParamAlquilerMonto(String(parametros.Alquiler_monto ?? 0));
      setParamMargenGanancia(String(parametros.Margen_ganancia_estandar ?? 30));
      setParamReinversion(String(parametros.Reinversion_materiales ?? 15));
      setParametrosGuardados(parametros);
      setParamExisteEnDb(existeEnDb);
      setParamActualizadoEn(parametros.Actualizado_en ?? '');
      setParamActualizadoPor(parametros.Actualizado_por ?? '');
    } catch (err) {
      if (reqId !== paramReqIdRef.current) return;
      setErrorParam(
        extraerMensajeError(
          err,
          'No pudimos cargar los parámetros del estudio. Intenta de nuevo.',
        ),
      );
    } finally {
      if (reqId === paramReqIdRef.current) {
        setCargandoParam(false);
      }
    }
  }, []);

  useEffect(() => {
    if (
      tab !== 'parametros' &&
      tab !== 'pricing' &&
      tab !== 'dashboard' &&
      tab !== 'analisis-material'
    ) {
      return;
    }
    void cargarParametros();
    return () => {
      paramReqIdRef.current += 1;
    };
  }, [tab, cargarParametros]);

  const mapaClientes = useMemo(
    () => construirMapaClientes(clientes),
    [clientes],
  );

  const desgloseCostoHoraPricing = useMemo(() => {
    if (!costosOperativosExiste || !costosOperativos) return null;
    const indice = indexarInventarioParaPricing(items, recetas);
    return calcularCostoHoraEstadistico({
      sesiones,
      indice,
      costosOperativos,
      maxSesiones: costosOperativos.sesionesMuestra,
      horasEstandar: parametrosGuardados?.Horas_sesion_estandar ?? 2,
    });
  }, [costosOperativosExiste, costosOperativos, items, recetas, sesiones, parametrosGuardados]);

  // INV.7 — Pricing real (calculado solo al mostrar la pestaña Pricing)
  const pricingData = useMemo(() => {
    if (tab !== 'pricing') return null;
    let canceladasCount = 0;
    for (const s of sesiones) {
      if (s.Estado === 'Cancelada') canceladasCount += 1;
    }
    const filtradas = incluirCanceladasPricing
      ? sesiones
      : sesiones.filter((s) => s.Estado !== 'Cancelada');
    const filas = calcularPricingSesiones(
      filtradas,
      items,
      recetas,
      parametrosGuardados,
      paramExisteEnDb === true,
      desgloseCostoHoraPricing && desgloseCostoHoraPricing.costoHoraCalculado > 0
        ? {
            costoHoraCalculado: desgloseCostoHoraPricing.costoHoraCalculado,
            desgloseCostoHora: desgloseCostoHoraPricing,
          }
        : undefined,
    );
    let calculables = 0;
    let incompletas = 0;
    let hayMonedaDistinta = false;
    let hayUnidadesDistintas = false;
    for (const f of filas) {
      if (f.pricing.calculable) calculables += 1;
      else incompletas += 1;
      if (f.pricing.monedaDistinta) hayMonedaDistinta = true;
      if (f.pricing.hayUnidadesDistintas) hayUnidadesDistintas = true;
    }
    const hayMonedaBaseNoUsd = Boolean(
      paramExisteEnDb &&
        parametrosGuardados &&
        parametrosGuardados.Moneda_base !== 'USD',
    );
    return {
      filas,
      canceladasCount,
      calculables,
      incompletas,
      hayMonedaDistinta,
      hayUnidadesDistintas,
      hayMonedaBaseNoUsd,
    };
  }, [
    tab,
    sesiones,
    incluirCanceladasPricing,
    items,
    recetas,
    parametrosGuardados,
    paramExisteEnDb,
    desgloseCostoHoraPricing,
  ]);

  const analisisMaterial = useMemo(() => {
    if (tab !== 'analisis-material') return null;
    return calcularAnalisisMaterial({
      sesiones,
      recetas,
      items,
      parametros: parametrosGuardados,
    });
  }, [tab, sesiones, recetas, items, parametrosGuardados]);

  const handleGuardarParametros = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();
    if (guardandoParam) return;
    setErrorParam(null);

    const lim = BLUEPRINT_LIMITS.parametros;
    const costoHora = parsearNumeroEstricto(paramCostoHora);
    if (!Number.isFinite(costoHora) || costoHora < 0 || costoHora > lim.maxCostoHora) {
      setErrorParam(
        `Ingresa un costo por hora válido entre 0 y ${formatNumero(lim.maxCostoHora, regionLocale)}.`,
      );
      return;
    }

    const margen = parsearNumeroEstricto(paramMargen);
    if (!Number.isFinite(margen) || margen < 0 || margen > lim.maxMargenSeguridad) {
      setErrorParam(
        `Ingresa un margen de seguridad válido entre 0% y ${lim.maxMargenSeguridad}%.`,
      );
      return;
    }

    if (!(MONEDAS_BASE_PARAMETROS as readonly string[]).includes(paramMoneda)) {
      setErrorParam('Selecciona una moneda base válida.');
      return;
    }

    const tasaBcv = parsearNumeroEstricto(paramTasaBcv);
    if (!Number.isFinite(tasaBcv) || tasaBcv < 0 || tasaBcv > lim.maxTasaBcv) {
      setErrorParam(
        `Ingresa una tasa BCV válida entre 0 y ${formatNumero(lim.maxTasaBcv, regionLocale)}.`,
      );
      return;
    }

    const horasSesion = parsearNumeroEstricto(paramHorasSesion);
    if (!Number.isFinite(horasSesion) || horasSesion <= 0 || horasSesion > lim.maxHorasSesion) {
      setErrorParam(
        `Las horas por sesión estándar deben ser mayores a 0 y como máximo ${lim.maxHorasSesion}.`,
      );
      return;
    }

    const notasLimpias = paramNotas.trim();
    if (notasLimpias.length > lim.Notas) {
      setErrorParam(`Las notas no pueden superar ${lim.Notas} caracteres.`);
      return;
    }

    const alquilerMonto = parsearNumeroEstricto(paramAlquilerMonto);
    if (
      !Number.isFinite(alquilerMonto) ||
      alquilerMonto < 0 ||
      alquilerMonto > lim.maxAlquilerMonto
    ) {
      setErrorParam(
        `Ingresa un monto/porcentaje de alquiler válido entre 0 y ${formatNumero(lim.maxAlquilerMonto, regionLocale)}.`,
      );
      return;
    }

    const margenGanancia = parsearNumeroEstricto(paramMargenGanancia);
    if (
      !Number.isFinite(margenGanancia) ||
      margenGanancia < 0 ||
      margenGanancia > lim.maxMargenGanancia
    ) {
      setErrorParam(
        `Ingresa un margen de ganancia estándar entre 0% y ${lim.maxMargenGanancia}%.`,
      );
      return;
    }

    const reinversion = parsearNumeroEstricto(paramReinversion);
    if (
      !Number.isFinite(reinversion) ||
      reinversion < 0 ||
      reinversion > lim.maxReinversionMateriales
    ) {
      setErrorParam(
        `Ingresa una reinversión de materiales entre 0% y ${lim.maxReinversionMateriales}%.`,
      );
      return;
    }

    setGuardandoParam(true);
    try {
      const guardado = await guardarParametrosEstudio({
        Costo_hora: costoHora,
        Margen_seguridad: margen,
        Moneda_base: paramMoneda,
        Tasa_bcv: tasaBcv,
        Horas_sesion_estandar: horasSesion,
        Notas: notasLimpias,
        Codigo_pais: paramCodigoPais,
        Modelo_negocio: paramModeloNegocio,
        Tipo_maquina: paramTipoMaquina,
        Alquiler_espacio: paramAlquilerEspacio,
        Alquiler_monto: alquilerMonto,
        Margen_ganancia_estandar: margenGanancia,
        Reinversion_materiales: reinversion,
      });
      setParamCostoHora(String(guardado.Costo_hora));
      setParamMargen(String(guardado.Margen_seguridad));
      setParamMoneda(guardado.Moneda_base);
      setParamTasaBcv(String(guardado.Tasa_bcv));
      setParamHorasSesion(String(guardado.Horas_sesion_estandar));
      setParamNotas(guardado.Notas ?? '');
      setParamCodigoPais(guardado.Codigo_pais ?? CODIGO_PAIS_POR_DEFECTO);
      setParamModeloNegocio(guardado.Modelo_negocio ?? 'independiente');
      setParamTipoMaquina(guardado.Tipo_maquina ?? 'rotativa');
      setParamAlquilerEspacio(guardado.Alquiler_espacio ?? 'no');
      setParamAlquilerMonto(String(guardado.Alquiler_monto ?? 0));
      setParamMargenGanancia(String(guardado.Margen_ganancia_estandar ?? 30));
      setParamReinversion(String(guardado.Reinversion_materiales ?? 15));
      setParametrosGuardados(guardado);
      setParamExisteEnDb(true);
      setParamActualizadoEn(guardado.Actualizado_en ?? '');
      setParamActualizadoPor(guardado.Actualizado_por ?? '');
      onParametrosActualizados?.(guardado);
      setAvisoOk('Parámetros del estudio guardados correctamente.');
    } catch (err) {
      setErrorParam(
        extraerMensajeError(
          err,
          'No pudimos guardar los parámetros del estudio. Intenta de nuevo.',
        ),
      );
    } finally {
      setGuardandoParam(false);
    }
  };

  useEffect(() => {
    setErrorSync(null);
    setCargandoItems(true);
    setCargandoRecetas(true);
    setCargandoMovimientos(true);
    setCargandoProveedores(true);

    const unsubItems = subscribeItemsInventario(
      (data) => {
        setItems(data);
        setCargandoItems(false);
      },
      (err) => {
        setErrorSync(
          extraerMensajeError(err, 'No pudimos cargar los ítems del inventario.'),
        );
        setCargandoItems(false);
      },
    );

    const unsubRecetas = subscribeRecetasInventario(
      (data) => {
        setRecetas(data);
        setCargandoRecetas(false);
      },
      (err) => {
        setErrorSync(
          extraerMensajeError(err, 'No pudimos cargar las recetas.'),
        );
        setCargandoRecetas(false);
      },
    );

    const unsubMovs = subscribeMovimientosInventario(
      (data) => {
        setMovimientos(data);
        setCargandoMovimientos(false);
      },
      (err) => {
        setErrorSync(
          extraerMensajeError(err, 'No pudimos cargar los movimientos.'),
        );
        setCargandoMovimientos(false);
      },
    );

    const unsubProveedores = subscribeProveedoresInventario(
      (data) => {
        setProveedores(data);
        setCargandoProveedores(false);
      },
      (err) => {
        setErrorSync(
          extraerMensajeError(err, 'No pudimos cargar los proveedores.'),
        );
        setCargandoProveedores(false);
      },
    );

    return () => {
      unsubItems();
      unsubRecetas();
      unsubMovs();
      unsubProveedores();
    };
  }, []);

  useEffect(() => {
    if (!avisoOk) return;
    const timer = window.setTimeout(() => setAvisoOk(null), 4500);
    return () => window.clearTimeout(timer);
  }, [avisoOk]);

  useEffect(() => {
    const hayModal =
      modalItemAbierto ||
      modalRecetaAbierto ||
      modalMovAbierto ||
      modalProvAbierto ||
      confirmEliminar !== null ||
      confirmRestaurarCatalogo;
    if (!hayModal) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (confirmRestaurarCatalogo && !restaurandoCatalogo) {
        setConfirmRestaurarCatalogo(false);
      } else if (confirmEliminar && !eliminando) {
        setConfirmEliminar(null);
        setErrorEliminar(null);
      } else if (modalItemAbierto && !guardandoItem) {
        setModalItemAbierto(false);
      } else if (modalRecetaAbierto && !guardandoReceta) {
        setModalRecetaAbierto(false);
      } else if (modalMovAbierto && !guardandoMov) {
        setModalMovAbierto(false);
      } else if (modalProvAbierto && !guardandoProv) {
        setModalProvAbierto(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    modalItemAbierto,
    modalRecetaAbierto,
    modalMovAbierto,
    modalProvAbierto,
    confirmEliminar,
    confirmRestaurarCatalogo,
    guardandoItem,
    guardandoReceta,
    guardandoMov,
    guardandoProv,
    eliminando,
    restaurandoCatalogo,
  ]);

  const mapaItems = useMemo(() => {
    const mapa = new Map<string, InventarioItem>();
    for (const it of items) {
      mapa.set(it.ID_item, it);
    }
    return mapa;
  }, [items]);

  const mapaProveedores = useMemo(() => {
    const mapa = new Map<string, ProveedorInventario>();
    for (const p of proveedores) {
      mapa.set(p.ID_proveedor, p);
    }
    return mapa;
  }, [proveedores]);

  const resumenStock = useMemo(() => {
    let stockBajo = 0;
    let sinStock = 0;
    for (const it of items) {
      if (it.Stock_actual <= 0) sinStock += 1;
      if (it.Stock_actual <= it.Stock_minimo) stockBajo += 1;
    }
    return { stockBajo, sinStock };
  }, [items]);

  const itemsFiltrados = useMemo(() => {
    return items.filter((it) => {
      if (filtroCategoria !== 'Todas' && it['Categoría'] !== filtroCategoria) {
        return false;
      }
      if (filtroTipoItem !== 'Todos') {
        const tipoItem = it.Tipo ?? 'Consumible';
        if (tipoItem !== filtroTipoItem) return false;
      }
      return true;
    });
  }, [items, filtroCategoria, filtroTipoItem]);

  const estilosDisponibles = useMemo(() => {
    const set = new Set<string>();
    for (const r of recetas) {
      if (r.Estilo.trim()) set.add(r.Estilo.trim());
    }
    return Array.from(set).sort((a, b) =>
      a.localeCompare(b, 'es', { sensitivity: 'base' }),
    );
  }, [recetas]);

  const recetasAgrupadas = useMemo(() => {
    const filtradas =
      filtroEstilo === 'Todos'
        ? recetas
        : recetas.filter((r) => r.Estilo === filtroEstilo);
    const grupos = new Map<string, RecetaInventario[]>();
    for (const r of filtradas) {
      const clave = r.Estilo || 'Sin estilo';
      const actual = grupos.get(clave);
      if (actual) {
        actual.push(r);
      } else {
        grupos.set(clave, [r]);
      }
    }
    return Array.from(grupos.entries())
      .sort(([a], [b]) => a.localeCompare(b, 'es', { sensitivity: 'base' }))
      .map(([estilo, lista]) => ({
        estilo,
        recetas: [...lista].sort((a, b) => {
          const nomA = mapaItems.get(a.Item_ID)?.Nombre ?? a.Item_ID;
          const nomB = mapaItems.get(b.Item_ID)?.Nombre ?? b.Item_ID;
          return nomA.localeCompare(nomB, 'es', { sensitivity: 'base' });
        }),
      }));
  }, [recetas, filtroEstilo, mapaItems]);

  const movimientosFiltrados = useMemo(() => {
    return movimientos.filter((m) => {
      if (filtroTipoMov !== 'Todos' && m.Tipo !== filtroTipoMov) return false;
      if (filtroDesde || filtroHasta) {
        const ymd = fechaLocalDesdeIso(m.Fecha);
        if (!ymd) return false;
        if (filtroDesde && ymd < filtroDesde) return false;
        if (filtroHasta && ymd > filtroHasta) return false;
      }
      return true;
    });
  }, [movimientos, filtroTipoMov, filtroDesde, filtroHasta]);

  const hayFiltrosMov =
    filtroTipoMov !== 'Todos' || Boolean(filtroDesde) || Boolean(filtroHasta);

  const sesionesOrdenadas = useMemo(() => {
    return [...sesiones]
      .sort((a, b) => {
        const fa = a.Fecha_sesión || '';
        const fb = b.Fecha_sesión || '';
        if (fa !== fb) return fb.localeCompare(fa);
        return b.ID_sesion.localeCompare(a.ID_sesion);
      })
      .slice(0, 150);
  }, [sesiones]);

  const itemSeleccionadoMov = movItemId ? mapaItems.get(movItemId) ?? null : null;

  const vistaPreviaStockMov = useMemo(() => {
    if (!itemSeleccionadoMov) return null;
    const cant = parsearNumeroEstricto(movCantidad);
    if (!Number.isFinite(cant)) return null;
    if (movTipo === 'Entrada') {
      return cant > 0 ? Math.round((itemSeleccionadoMov.Stock_actual + cant) * 10000) / 10000 : null;
    }
    if (movTipo === 'Salida') {
      return cant > 0 ? Math.round((itemSeleccionadoMov.Stock_actual - cant) * 10000) / 10000 : null;
    }
    return cant >= 0 ? Math.round(cant * 10000) / 10000 : null;
  }, [itemSeleccionadoMov, movCantidad, movTipo]);

  // --- Handlers INV.9 ---
  const handleCargarCatalogoEstandar = async () => {
    setErrorSync(null);
    setAvisoOk(null);
    setCargandoCatalogo(true);
    try {
      const res = await cargarCatalogoEstandarInventario(items);
      setAvisoOk(
        `Catálogo estándar cargado: ${res.creados} ítems creados${res.omitidos > 0 ? `, ${res.omitidos} ya existían` : ''}. Todos inician con stock 0.`,
      );
    } catch (err) {
      setErrorSync(
        extraerMensajeError(
          err,
          'No pudimos cargar el catálogo estándar. Intenta de nuevo.',
        ),
      );
    } finally {
      setCargandoCatalogo(false);
    }
  };

  const handleCargarPlantillaReceta = async (estilo: string) => {
    setErrorSync(null);
    setAvisoOk(null);
    setCargandoPlantilla(estilo);
    try {
      const res = await cargarPlantillaRecetaEstilo(estilo, items, recetas);
      if (res.creadas === 0 && res.faltantes.length === 0) {
        setAvisoOk(
          `La plantilla "${estilo}" ya está cargada con todos sus materiales.`,
        );
      } else if (res.faltantes.length > 0) {
        setAvisoOk(
          `Plantilla "${estilo}": ${res.creadas} materiales agregados. Faltan en catálogo: ${res.faltantes.join(', ')}.`,
        );
      } else {
        setAvisoOk(
          `Plantilla "${estilo}" cargada con ${res.creadas} materiales.`,
        );
      }
    } catch (err) {
      setErrorSync(
        extraerMensajeError(
          err,
          `No pudimos cargar la plantilla "${estilo}".`,
        ),
      );
    } finally {
      setCargandoPlantilla(null);
    }
  };

  // --- Handlers INV.10: Restaurar catálogo estándar y edición inline ---
  const handleConfirmarRestaurarCatalogo = async () => {
    if (restaurandoCatalogo) return;
    setErrorSync(null);
    setAvisoOk(null);
    setRestaurandoCatalogo(true);
    try {
      const res = await restaurarCatalogoEstandarInventario(items);
      setConfirmRestaurarCatalogo(false);
      setInlineEdit(null);
      setAvisoOk(
        `Catálogo estándar restaurado: ${res.restaurados} ítems cargados (${res.eliminados} anteriores reemplazados).`,
      );
    } catch (err) {
      setErrorSync(
        extraerMensajeError(
          err,
          'No pudimos restaurar el catálogo estándar. Intenta de nuevo.',
        ),
      );
    } finally {
      setRestaurandoCatalogo(false);
    }
  };

  const iniciarEdicionInline = (
    item: InventarioItem,
    campo: 'precio' | 'stockMinimo',
  ) => {
    setErrorSync(null);
    setInlineEdit({
      itemId: item.ID_item,
      campo,
      valor:
        campo === 'precio'
          ? String(item.Precio_unitario)
          : String(item.Stock_minimo),
    });
  };

  const guardarEdicionInline = async (item: InventarioItem) => {
    if (!inlineEdit || inlineEdit.itemId !== item.ID_item) return;
    const num = parsearNumeroEstricto(inlineEdit.valor);
    if (!Number.isFinite(num) || num < 0) {
      setErrorSync(
        inlineEdit.campo === 'precio'
          ? 'El precio unitario debe ser un número mayor o igual a 0.'
          : 'El stock mínimo debe ser un número mayor o igual a 0.',
      );
      return;
    }
    const campo = inlineEdit.campo;
    setGuardandoInlineId(item.ID_item);
    setErrorSync(null);
    try {
      await guardarItemInventario(
        {
          Nombre: item.Nombre,
          Categoría: item['Categoría'],
          Tipo: item.Tipo ?? 'Consumible',
          Unidad: item.Unidad,
          Stock_actual: item.Stock_actual,
          Stock_minimo: campo === 'stockMinimo' ? num : item.Stock_minimo,
          Precio_unitario: campo === 'precio' ? num : item.Precio_unitario,
          Proveedor_ID: item.Proveedor_ID ?? '',
          Notas: item.Notas ?? '',
        },
        item.ID_item,
      );
      setInlineEdit(null);
      setAvisoOk(
        campo === 'precio'
          ? `Precio de "${item.Nombre}" actualizado.`
          : `Stock mínimo de "${item.Nombre}" actualizado.`,
      );
    } catch (err) {
      setErrorSync(
        extraerMensajeError(err, 'No pudimos guardar el cambio en el ítem.'),
      );
    } finally {
      setGuardandoInlineId(null);
    }
  };

  // --- Handlers Modal Ítem ---
  const abrirNuevoItem = () => {
    setItemEditando(null);
    setItemNombre('');
    setItemCategoria('Tinta');
    setItemTipo('Consumible');
    setItemUnidad('Unidad');
    setItemStockActual('0');
    setItemStockMinimo('0');
    setItemPrecio('0');
    setItemProveedor('');
    setItemNotas('');
    setErrorItem(null);
    setModalItemAbierto(true);
  };

  const abrirEditarItem = (item: InventarioItem) => {
    setItemEditando(item);
    setItemNombre(item.Nombre);
    setItemCategoria(item['Categoría']);
    setItemTipo(item.Tipo ?? 'Consumible');
    setItemUnidad(item.Unidad);
    setItemStockActual(String(item.Stock_actual));
    setItemStockMinimo(String(item.Stock_minimo));
    setItemPrecio(String(item.Precio_unitario));
    setItemProveedor(item.Proveedor_ID ?? '');
    setItemNotas(item.Notas ?? '');
    setErrorItem(null);
    setModalItemAbierto(true);
  };

  const handleGuardarItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorItem(null);

    const stockActual = parsearNumeroEstricto(itemStockActual);
    const stockMinimo = parsearNumeroEstricto(itemStockMinimo);
    const precioUnitario = parsearNumeroEstricto(itemPrecio);

    if (!itemNombre.trim()) {
      setErrorItem('Ingresa el nombre del ítem.');
      return;
    }
    if (!Number.isFinite(stockActual) || stockActual < 0) {
      setErrorItem('El stock actual debe ser un número mayor o igual a 0.');
      return;
    }
    if (!Number.isFinite(stockMinimo) || stockMinimo < 0) {
      setErrorItem('El stock mínimo debe ser un número mayor o igual a 0.');
      return;
    }
    if (!Number.isFinite(precioUnitario) || precioUnitario < 0) {
      setErrorItem('El precio unitario debe ser un número mayor o igual a 0.');
      return;
    }

    setGuardandoItem(true);
    try {
      const guardado = await guardarItemInventario(
        {
          Nombre: itemNombre,
          Categoría: itemCategoria,
          Tipo: itemTipo,
          Unidad: itemUnidad,
          Stock_actual: stockActual,
          Stock_minimo: stockMinimo,
          Precio_unitario: precioUnitario,
          Proveedor_ID: itemProveedor,
          Notas: itemNotas,
        },
        itemEditando?.ID_item ?? null,
      );
      setModalItemAbierto(false);
      setAvisoOk(
        itemEditando
          ? `Ítem "${guardado.Nombre}" actualizado.`
          : `Ítem "${guardado.Nombre}" agregado al inventario.`,
      );
    } catch (err) {
      setErrorItem(
        extraerMensajeError(err, 'No pudimos guardar el ítem. Intenta de nuevo.'),
      );
    } finally {
      setGuardandoItem(false);
    }
  };

  // --- Handlers Modal Receta ---
  const abrirNuevaReceta = () => {
    setRecetaEditando(null);
    setRecetaEstiloSelect(ESTILOS_RECETA_OPCIONES[0]);
    setRecetaEstiloOtro('');
    const primero = items[0] ?? null;
    setRecetaItemId(primero?.ID_item ?? '');
    setRecetaUnidad(primero?.Unidad ?? 'Unidad');
    setRecetaCantidad('1');
    setErrorReceta(null);
    setModalRecetaAbierto(true);
  };

  const abrirEditarReceta = (receta: RecetaInventario) => {
    setRecetaEditando(receta);
    if (OPCIONES_ESTILO_ESTANDAR.includes(receta.Estilo)) {
      setRecetaEstiloSelect(receta.Estilo);
      setRecetaEstiloOtro('');
    } else {
      setRecetaEstiloSelect(ESTILO_SESION_OTRO);
      setRecetaEstiloOtro(receta.Estilo);
    }
    setRecetaItemId(receta.Item_ID);
    setRecetaCantidad(String(receta.Cantidad_necesaria));
    setRecetaUnidad(receta.Unidad);
    setErrorReceta(null);
    setModalRecetaAbierto(true);
  };

  const handleGuardarReceta = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorReceta(null);

    const estiloFinal =
      recetaEstiloSelect === ESTILO_SESION_OTRO
        ? recetaEstiloOtro.trim()
        : recetaEstiloSelect;
    const cantidad = parsearNumeroEstricto(recetaCantidad);

    if (!estiloFinal) {
      setErrorReceta('Selecciona o escribe el estilo de la receta.');
      return;
    }
    if (!recetaItemId) {
      setErrorReceta('Selecciona un ítem del inventario.');
      return;
    }
    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      setErrorReceta('La cantidad necesaria debe ser mayor que 0.');
      return;
    }

    setGuardandoReceta(true);
    try {
      await guardarRecetaInventario(
        {
          Estilo: estiloFinal,
          Item_ID: recetaItemId,
          Cantidad_necesaria: cantidad,
          Unidad: recetaUnidad,
        },
        recetaEditando?.ID_receta ?? null,
      );
      setModalRecetaAbierto(false);
      setAvisoOk(
        recetaEditando
          ? `Receta de "${estiloFinal}" actualizada.`
          : `Receta agregada al estilo "${estiloFinal}".`,
      );
    } catch (err) {
      setErrorReceta(
        extraerMensajeError(
          err,
          'No pudimos guardar la receta. Intenta de nuevo.',
        ),
      );
    } finally {
      setGuardandoReceta(false);
    }
  };

  // --- Handlers Modal Movimiento ---
  const abrirNuevoMovimiento = () => {
    const primero = items[0] ?? null;
    setMovItemId(primero?.ID_item ?? '');
    setMovTipo('Entrada');
    setMovCantidad('');
    setMovMotivo('');
    setMovSesionId('');
    setErrorMov(null);
    setModalMovAbierto(true);
  };

  const handleRegistrarMovimiento = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMov(null);

    const cantidad = parsearNumeroEstricto(movCantidad);
    if (!movItemId) {
      setErrorMov('Selecciona un ítem del inventario.');
      return;
    }
    if (!Number.isFinite(cantidad)) {
      setErrorMov('Ingresa una cantidad válida.');
      return;
    }
    if (movTipo === 'Ajuste') {
      if (cantidad < 0) {
        setErrorMov('El nuevo stock total no puede ser negativo.');
        return;
      }
    } else if (cantidad <= 0) {
      setErrorMov('La cantidad debe ser mayor que 0.');
      return;
    }
    if (!movMotivo.trim()) {
      setErrorMov('Indica el motivo del movimiento.');
      return;
    }

    setGuardandoMov(true);
    try {
      const resultado = await registrarMovimientoInventario({
        Item_ID: movItemId,
        Tipo: movTipo,
        Cantidad: cantidad,
        Motivo: movMotivo,
        Sesion_ID: movSesionId || undefined,
      });
      const itemRef = mapaItems.get(movItemId);
      setModalMovAbierto(false);
      setAvisoOk(
        `Movimiento registrado (${movTipo}). Stock actualizado de ${itemRef?.Nombre ?? movItemId}: ${formatearCantidad(resultado.nuevoStock)}${itemRef ? ` ${itemRef.Unidad}` : ''}.`,
      );
    } catch (err) {
      setErrorMov(
        extraerMensajeError(
          err,
          'No pudimos registrar el movimiento. Intenta de nuevo.',
        ),
      );
    } finally {
      setGuardandoMov(false);
    }
  };

  // --- Handlers Modal Proveedor (INV.4) ---
  const abrirNuevoProveedor = () => {
    setProvEditando(null);
    setProvNombre('');
    setProvContacto('');
    setProvTelefono('');
    setProvCorreo('');
    setProvDireccion('');
    setProvNotas('');
    setErrorProv(null);
    setModalProvAbierto(true);
  };

  const abrirEditarProveedor = (prov: ProveedorInventario) => {
    setProvEditando(prov);
    setProvNombre(prov.Nombre);
    setProvContacto(prov.Contacto);
    setProvTelefono(prov['Teléfono']);
    setProvCorreo(prov.Correo);
    setProvDireccion(prov['Dirección'] ?? '');
    setProvNotas(prov.Notas ?? '');
    setErrorProv(null);
    setModalProvAbierto(true);
  };

  const handleGuardarProveedor = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorProv(null);
    if (!provNombre.trim()) {
      setErrorProv('Ingresa el nombre del proveedor.');
      return;
    }
    const correoLimpio = provCorreo.trim();
    if (correoLimpio && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      setErrorProv('Ingresa un correo electrónico válido (o déjalo vacío).');
      return;
    }
    const telCheck = validarTelefonoOpcional(provTelefono, codigoPaisEfectivo);
    if (!telCheck.valido) {
      setErrorProv(telCheck.error ?? 'Número de teléfono inválido.');
      return;
    }
    setGuardandoProv(true);
    try {
      const guardado = await guardarProveedorInventario(
        {
          Nombre: provNombre,
          Contacto: provContacto,
          Teléfono: telCheck.valor,
          Correo: correoLimpio,
          Dirección: provDireccion,
          Notas: provNotas,
        },
        provEditando?.ID_proveedor ?? null,
      );
      setModalProvAbierto(false);
      setAvisoOk(
        provEditando
          ? `Proveedor "${guardado.Nombre}" actualizado.`
          : `Proveedor "${guardado.Nombre}" agregado al catálogo.`,
      );
    } catch (err) {
      setErrorProv(
        extraerMensajeError(
          err,
          'No pudimos guardar el proveedor. Intenta de nuevo.',
        ),
      );
    } finally {
      setGuardandoProv(false);
    }
  };

  // --- Handler Eliminar (solo dueño) ---
  const handleConfirmarEliminar = async () => {
    if (!confirmEliminar || !esDueno) return;
    setEliminando(true);
    setErrorEliminar(null);
    try {
      if (confirmEliminar.tipo === 'item') {
        await eliminarItemInventario(confirmEliminar.id);
        setAvisoOk('Ítem eliminado del inventario.');
      } else if (confirmEliminar.tipo === 'receta') {
        await eliminarRecetaInventario(confirmEliminar.id);
        setAvisoOk('Receta eliminada.');
      } else {
        await eliminarProveedorInventario(confirmEliminar.id);
        setAvisoOk('Proveedor eliminado del catálogo.');
      }
      setConfirmEliminar(null);
    } catch (err) {
      setErrorEliminar(
        extraerMensajeError(err, 'No pudimos completar la eliminación.'),
      );
    } finally {
      setEliminando(false);
    }
  };

  type PestanaInventarioDef = {
    id: TabInventario;
    label: string;
    count?: number;
    icon: React.ReactNode;
  };

  const gruposPestanas: Array<{
    id: string;
    titulo: string;
    items: PestanaInventarioDef[];
  }> = [
    {
      id: 'catalogo',
      titulo: 'Catálogo',
      items: [
        {
          id: 'items',
          label: 'Items',
          count: items.length,
          icon: <Package className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        },
        {
          id: 'recetas',
          label: 'Recetas',
          count: recetas.length,
          icon: <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        },
        {
          id: 'proveedores',
          label: 'Proveedores',
          count: proveedores.length,
          icon: <Truck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        },
      ],
    },
    {
      id: 'operacion',
      titulo: 'Operación',
      items: [
        {
          id: 'movimientos',
          label: 'Movimientos',
          count: movimientos.length,
          icon: (
            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ),
        },
        {
          id: 'capacidad',
          label: 'Capacidad',
          icon: (
            <Calculator className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ),
        },
        {
          id: 'compras',
          label: 'Compras',
          icon: (
            <ShoppingCart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ),
        },
      ],
    },
    {
      id: 'analisis',
      titulo: 'Análisis',
      items: [
        {
          id: 'dashboard',
          label: 'Dashboard',
          icon: (
            <LayoutDashboard
              className="w-3.5 h-3.5 shrink-0"
              aria-hidden="true"
            />
          ),
        },
        {
          id: 'parametros',
          label: 'Parámetros',
          icon: <Settings className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
        },
        {
          id: 'pricing',
          label: 'Pricing',
          icon: (
            <DollarSign className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ),
        },
        {
          id: 'analisis-material',
          label: 'Análisis de material',
          icon: (
            <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ),
        },
      ],
    },
  ];

  const recetaItemFaltante = Boolean(
    recetaEditando && recetaItemId && !mapaItems.has(recetaItemId),
  );

  return (
    <div className="space-y-6">
      <section className="dinky-paper-sheet p-5 sm:p-6 space-y-6">
        <BinderClip />

        <div className="border-b border-[var(--color-texto-oscuro)]/15 pb-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Package
              className="w-5 h-5 text-[var(--color-acento-secundario)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-heading text-xl font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                Inventario y recetario
              </h2>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                Catálogo de materiales, recetas base por estilo y registro de entradas, salidas y ajustes.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <MetalBadge
              label={`${items.length} ${items.length === 1 ? 'ítem' : 'ítems'}`}
              tono="neutral"
            />
            {resumenStock.stockBajo > 0 && (
              <MetalBadge
                label={`${resumenStock.stockBajo} en stock bajo`}
                tono={resumenStock.sinStock > 0 ? 'critico' : 'alerta'}
              />
            )}
          </div>
        </div>

        {avisoOk && (
          <div
            role="status"
            className="p-3 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] flex items-center justify-between gap-3 text-xs text-[var(--color-exito)]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{avisoOk}</span>
            </div>
            <button
              type="button"
              onClick={() => setAvisoOk(null)}
              aria-label="Cerrar aviso"
              className="p-1 hover:bg-[var(--color-exito-borde)] rounded shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {errorSync && (
          <div
            role="alert"
            className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] flex items-center gap-2 text-xs text-[var(--color-error)]"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorSync}</span>
          </div>
        )}

        <div
          role="tablist"
          aria-label="Secciones de inventario"
          className="grid grid-cols-1 lg:grid-cols-3 gap-3"
        >
          {gruposPestanas.map((grupo) => (
            <div
              key={grupo.id}
              role="group"
              aria-labelledby={`inv-group-${grupo.id}`}
              className="p-3 rounded-[4px] dinky-paper-inset border border-[var(--color-texto-oscuro)]/12 space-y-2"
            >
              <div
                id={`inv-group-${grupo.id}`}
                className="text-[10px] font-heading font-semibold uppercase tracking-[0.14em] text-[var(--color-texto-oscuro-suave)]"
              >
                {grupo.titulo}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {grupo.items.map((p) => {
                  const activo = tab === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="tab"
                      aria-selected={activo}
                      onClick={() => setTab(p.id)}
                      className={`px-3 py-1.5 rounded-[4px] border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        activo
                          ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] border-[var(--color-texto-oscuro)]'
                          : 'bg-white/85 text-[var(--color-texto-oscuro)] border-[var(--color-texto-oscuro)]/20 hover:bg-[var(--color-papel)]'
                      }`}
                    >
                      {p.icon}
                      <span>{p.label}</span>
                      {typeof p.count === 'number' && (
                        <span
                          className={`font-mono text-[10px] px-1.5 py-0.5 rounded tabular-nums ${
                            activo
                              ? 'bg-white/15 text-white'
                              : 'bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro)]'
                          }`}
                        >
                          {p.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* --- PESTAÑA DASHBOARD (INV.6) --- */}
        {tab === 'dashboard' && (
          <div className="space-y-5">
            {cargandoDashboard || !dashboardData ? (
              <div className="space-y-5 animate-pulse">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <div
                      key={n}
                      className="dinky-paper-inset p-4 border border-[var(--color-texto-oscuro)]/15 space-y-2.5"
                    >
                      <div className="h-3 w-24 bg-[var(--color-texto-oscuro)]/10 rounded" />
                      <div className="h-7 w-16 bg-[var(--color-texto-oscuro)]/15 rounded" />
                      <div className="h-2.5 w-28 bg-[var(--color-texto-oscuro)]/10 rounded" />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-7 h-56 bg-[var(--color-papel-claro)] rounded-[4px] border border-[var(--color-texto-oscuro)]/15" />
                  <div className="lg:col-span-5 h-56 bg-[var(--color-papel-claro)] rounded-[4px] border border-[var(--color-texto-oscuro)]/15" />
                </div>
              </div>
            ) : sinDatosInventario ? (
              <div className="dinky-paper-inset p-8 sm:p-10 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] text-center space-y-3">
                <Package
                  className="w-7 h-7 text-[var(--color-texto-oscuro-suave)] mx-auto"
                  aria-hidden="true"
                />
                <p className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                  Aún no hay datos de inventario.
                </p>
                <p className="text-xs text-[var(--color-texto-oscuro-suave)] max-w-md mx-auto leading-relaxed">
                  Registra tus primeros materiales, recetas por estilo o proveedores para ver aquí los indicadores, la capacidad estimada y las alertas de reposición.
                </p>
                <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
                  <DinkyMotionButton
                    type="button"
                    onClick={() => setTab('items')}
                    className="px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] transition-colors"
                  >
                    Ir a Items
                  </DinkyMotionButton>
                  <button
                    type="button"
                    onClick={() => setTab('proveedores')}
                    className="px-4 py-2 border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-papel)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors"
                  >
                    Ir a Proveedores
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                    Resumen general calculado con los ítems, recetas y proveedores actuales; el costo estimado de compra usa las sesiones no canceladas de los últimos 30 días (
                    <span className="font-mono text-[var(--color-texto-oscuro)]">
                      {formatearFechaYmdCorta(dashboardData.fechaDesdeCompras)}
                    </span>{' '}
                    al{' '}
                    <span className="font-mono text-[var(--color-texto-oscuro)]">
                      {formatearFechaYmdCorta(dashboardData.fechaHastaCompras)}
                    </span>
                    ).
                  </p>
                  {!esDueno && (
                    <div
                      role="note"
                      className="p-3 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] text-xs text-[var(--color-advertencia)]"
                    >
                      El costo estimado de compra se calcula únicamente con tus sesiones asignadas de los últimos 30 días.
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <button
                    type="button"
                    onClick={() => setTab('items')}
                    className="group text-left dinky-paper-inset p-3.5 sm:p-4 border border-[var(--color-texto-oscuro)]/15 hover:border-[var(--color-texto-oscuro)]/45 rounded-[4px] flex flex-col justify-between gap-2 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                        Ítems registrados
                      </span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 text-[var(--color-texto-oscuro-suave)] group-hover:text-[var(--color-texto-oscuro)] shrink-0 transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="font-mono text-2xl font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                      {formatNumero(dashboardData.totalItems, regionLocale)}
                    </div>
                    <span className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      Materiales en catálogo
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab('items')}
                    className={`group text-left p-3.5 sm:p-4 border rounded-[4px] flex flex-col justify-between gap-2 transition-colors ${
                      dashboardData.totalStockBajo > 0
                        ? 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-media)]/70 hover:border-[var(--color-advertencia)]'
                        : 'dinky-paper-inset border-[var(--color-texto-oscuro)]/15 hover:border-[var(--color-texto-oscuro)]/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                        Stock bajo
                      </span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 text-[var(--color-texto-oscuro-suave)] group-hover:text-[var(--color-texto-oscuro)] shrink-0 transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                    <div
                      className={`font-mono text-2xl font-semibold tabular-nums ${
                        dashboardData.totalStockBajo > 0
                          ? 'text-[var(--color-advertencia)]'
                          : 'text-[var(--color-texto-oscuro)]'
                      }`}
                    >
                      {formatNumero(dashboardData.totalStockBajo, regionLocale)}
                    </div>
                    <span className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      Stock actual &lt; stock mínimo
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab('items')}
                    className={`group text-left p-3.5 sm:p-4 border rounded-[4px] flex flex-col justify-between gap-2 transition-colors ${
                      dashboardData.totalSinStock > 0
                        ? 'bg-[var(--color-error-fondo)] border-[var(--color-error-borde)] hover:border-[var(--color-acento-secundario)]'
                        : 'dinky-paper-inset border-[var(--color-texto-oscuro)]/15 hover:border-[var(--color-texto-oscuro)]/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                        Sin stock
                      </span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 text-[var(--color-texto-oscuro-suave)] group-hover:text-[var(--color-texto-oscuro)] shrink-0 transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                    <div
                      className={`font-mono text-2xl font-semibold tabular-nums ${
                        dashboardData.totalSinStock > 0
                          ? 'text-[var(--color-error)]'
                          : 'text-[var(--color-texto-oscuro)]'
                      }`}
                    >
                      {formatNumero(dashboardData.totalSinStock, regionLocale)}
                    </div>
                    <span className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      Stock actual = 0
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab('recetas')}
                    className="group text-left dinky-paper-inset p-3.5 sm:p-4 border border-[var(--color-texto-oscuro)]/15 hover:border-[var(--color-texto-oscuro)]/45 rounded-[4px] flex flex-col justify-between gap-2 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                        Recetas registradas
                      </span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 text-[var(--color-texto-oscuro-suave)] group-hover:text-[var(--color-texto-oscuro)] shrink-0 transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="font-mono text-2xl font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                      {formatNumero(dashboardData.totalRecetas, regionLocale)}
                    </div>
                    <span className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      En{' '}
                      {dashboardData.estilosConCapacidad +
                        dashboardData.estilosSinCapacidad}{' '}
                      {dashboardData.estilosConCapacidad +
                        dashboardData.estilosSinCapacidad ===
                      1
                        ? 'estilo definido'
                        : 'estilos definidos'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab('proveedores')}
                    className="group text-left dinky-paper-inset p-3.5 sm:p-4 border border-[var(--color-texto-oscuro)]/15 hover:border-[var(--color-texto-oscuro)]/45 rounded-[4px] flex flex-col justify-between gap-2 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                        Proveedores
                      </span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 text-[var(--color-texto-oscuro-suave)] group-hover:text-[var(--color-texto-oscuro)] shrink-0 transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="font-mono text-2xl font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                      {formatNumero(dashboardData.totalProveedores, regionLocale)}
                    </div>
                    <span className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      Registrados en catálogo
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab('compras')}
                    className="group text-left dinky-paper-inset p-3.5 sm:p-4 border border-[var(--color-texto-oscuro)]/15 hover:border-[var(--color-texto-oscuro)]/45 rounded-[4px] flex flex-col justify-between gap-2 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                        Costo est. de compra
                      </span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 text-[var(--color-texto-oscuro-suave)] group-hover:text-[var(--color-texto-oscuro)] shrink-0 transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="font-mono text-xl sm:text-2xl font-semibold text-[var(--color-texto-oscuro)] tabular-nums break-words">
                      {formatearPrecioUnitario(
                        dashboardData.costoTotalEstimadoCompra,
                      )}
                    </div>
                    <span className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      {dashboardData.totalItemsAComprar}{' '}
                      {dashboardData.totalItemsAComprar === 1
                        ? 'ítem sugerido'
                        : 'ítems sugeridos'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab('capacidad')}
                    className="group text-left dinky-paper-inset p-3.5 sm:p-4 border border-[var(--color-texto-oscuro)]/15 hover:border-[var(--color-texto-oscuro)]/45 rounded-[4px] flex flex-col justify-between gap-2 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                        Estilos con capacidad
                      </span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 text-[var(--color-texto-oscuro-suave)] group-hover:text-[var(--color-texto-oscuro)] shrink-0 transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                    <div
                      className={`font-mono text-2xl font-semibold tabular-nums ${
                        dashboardData.estilosConCapacidad > 0
                          ? 'text-[var(--color-exito)]'
                          : 'text-[var(--color-texto-oscuro)]'
                      }`}
                    >
                      {formatNumero(dashboardData.estilosConCapacidad, regionLocale)}
                    </div>
                    <span className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      Al menos 1 tatuaje posible
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab('capacidad')}
                    className={`group text-left p-3.5 sm:p-4 border rounded-[4px] flex flex-col justify-between gap-2 transition-colors ${
                      dashboardData.estilosSinCapacidad > 0
                        ? 'bg-[var(--color-error-fondo)] border-[var(--color-error-borde)] hover:border-[var(--color-acento-secundario)]'
                        : 'dinky-paper-inset border-[var(--color-texto-oscuro)]/15 hover:border-[var(--color-texto-oscuro)]/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                        Estilos sin capacidad
                      </span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 text-[var(--color-texto-oscuro-suave)] group-hover:text-[var(--color-texto-oscuro)] shrink-0 transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                    <div
                      className={`font-mono text-2xl font-semibold tabular-nums ${
                        dashboardData.estilosSinCapacidad > 0
                          ? 'text-[var(--color-error)]'
                          : 'text-[var(--color-texto-oscuro)]'
                      }`}
                    >
                      {formatNumero(dashboardData.estilosSinCapacidad, regionLocale)}
                    </div>
                    <span className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      0 tatuajes posibles
                      {dashboardData.estilosSinReceta > 0
                        ? ` · ${dashboardData.estilosSinReceta} sin receta`
                        : ''}
                    </span>
                  </button>
                </div>

                {/* FIN.2 — Bloque de Reinversión y Resumen Financiero del mes */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                  <div className="lg:col-span-6 dinky-paper-inset p-4 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <DollarSign
                          className="w-4 h-4 text-[var(--color-acento-secundario)]"
                          aria-hidden="true"
                        />
                        <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                          Reinversión ({dashboardData.finanzasMes.mesActual})
                        </h3>
                      </div>
                      <MetalBadge
                        label={`${dashboardData.finanzasMes.reinversionPctConfig}%`}
                        tono={
                          dashboardData.finanzasMes.deficitReinversionMes
                            ? 'critico'
                            : 'cobre'
                        }
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="bg-white/70 border border-[var(--color-texto-oscuro)]/10 rounded-[4px] p-2.5">
                        <span className="block text-[10px] uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                          Reinversión del mes
                        </span>
                        <span className="font-mono text-sm font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                          {formatearMontoPricing(
                            dashboardData.finanzasMes.reinversionMes,
                            parametrosGuardados?.Moneda_base,
                          )}
                        </span>
                      </div>
                      <div className="bg-white/70 border border-[var(--color-texto-oscuro)]/10 rounded-[4px] p-2.5">
                        <span className="block text-[10px] uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                          Costo de material
                        </span>
                        <span className="font-mono text-sm font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                          {formatearMontoPricing(
                            dashboardData.finanzasMes.costoMaterialMes,
                            parametrosGuardados?.Moneda_base,
                          )}
                        </span>
                      </div>
                      <div className="bg-white/70 border border-[var(--color-texto-oscuro)]/10 rounded-[4px] p-2.5">
                        <span className="block text-[10px] uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                          Diferencia
                        </span>
                        <span
                          className={`font-mono text-sm font-semibold tabular-nums ${
                            dashboardData.finanzasMes.deficitReinversionMes
                              ? 'text-[var(--color-error)]'
                              : 'text-[var(--color-exito)]'
                          }`}
                        >
                          {formatearDiferenciaPricing(
                            dashboardData.finanzasMes.diferenciaReinversionMes,
                            parametrosGuardados?.Moneda_base,
                          )}
                        </span>
                      </div>
                    </div>

                    {dashboardData.finanzasMes.deficitReinversionMes ? (
                      <div
                        role="alert"
                        className="p-2.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-[11px] text-[var(--color-error)] flex items-start gap-2"
                      >
                        <AlertTriangle
                          className="w-3.5 h-3.5 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>
                          La reinversión no cubre el costo de material del mes. Considerar ajustar el porcentaje de reinversión o el precio.
                        </span>
                      </div>
                    ) : (
                      <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                        Calculado con {dashboardData.finanzasMes.sesionesFinalizadasMes}{' '}
                        {dashboardData.finanzasMes.sesionesFinalizadasMes === 1
                          ? 'sesión finalizada'
                          : 'sesiones finalizadas'}{' '}
                        del mes (ingresos:{' '}
                        <span className="font-mono text-[var(--color-texto-oscuro)]">
                          {formatearMontoPricing(
                            dashboardData.finanzasMes.ingresosMes,
                            parametrosGuardados?.Moneda_base,
                          )}
                        </span>
                        ).
                      </p>
                    )}
                  </div>

                  <div className="lg:col-span-6 dinky-paper-inset p-4 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                        Resumen financiero del mes
                      </h3>
                      <button
                        type="button"
                        onClick={() => setTab('parametros')}
                        className="text-[11px] font-medium text-[var(--color-acento-secundario)] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Ajustar parámetros</span>
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="bg-white/70 border border-[var(--color-texto-oscuro)]/10 rounded-[4px] p-2.5">
                        <span className="block text-[10px] uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                          Margen de ganancia prom.
                        </span>
                        <span className="font-mono text-sm font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                          {formatearMontoPricing(
                            dashboardData.finanzasMes.margenGananciaPromedio,
                            parametrosGuardados?.Moneda_base,
                          )}
                        </span>
                        <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                          {dashboardData.finanzasMes.margenGananciaPctConfig}% estándar
                        </span>
                      </div>
                      <div className="bg-white/70 border border-[var(--color-texto-oscuro)]/10 rounded-[4px] p-2.5">
                        <span className="block text-[10px] uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                          Reinversión mat. prom.
                        </span>
                        <span className="font-mono text-sm font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                          {formatearMontoPricing(
                            dashboardData.finanzasMes.reinversionPromedio,
                            parametrosGuardados?.Moneda_base,
                          )}
                        </span>
                        <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                          por sesión finalizada
                        </span>
                      </div>
                      {dashboardData.finanzasMes.modeloNegocio === 'estudio' &&
                        dashboardData.finanzasMes.alquilerEspacioTipo !== 'no' && (
                          <div className="bg-white/70 border border-[var(--color-texto-oscuro)]/10 rounded-[4px] p-2.5">
                            <span className="block text-[10px] uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                              Costo alquiler del mes
                            </span>
                            <span className="font-mono text-sm font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                              {formatearMontoPricing(
                                dashboardData.finanzasMes.costoAlquilerMes,
                                parametrosGuardados?.Moneda_base,
                              )}
                            </span>
                          </div>
                        )}
                      <div
                        className={`bg-white/70 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] p-2.5 ${
                          dashboardData.finanzasMes.modeloNegocio === 'estudio' &&
                          dashboardData.finanzasMes.alquilerEspacioTipo !== 'no'
                            ? ''
                            : 'col-span-2'
                        }`}
                      >
                        <span className="block text-[10px] uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                          Ingreso neto del mes
                        </span>
                        <span
                          className={`font-mono text-sm font-semibold tabular-nums ${
                            dashboardData.finanzasMes.ingresoNetoMes < 0
                              ? 'text-[var(--color-error)]'
                              : 'text-[var(--color-exito)]'
                          }`}
                        >
                          {formatearMontoPricing(
                            dashboardData.finanzasMes.ingresoNetoMes,
                            parametrosGuardados?.Moneda_base,
                          )}
                        </span>
                        <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                          ingresos − material − alquiler − reinversión
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div className="lg:col-span-7 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Calculator
                          className="w-4 h-4 text-[var(--color-texto-oscuro-suave)]"
                          aria-hidden="true"
                        />
                        <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                          Estilos y capacidad
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab('capacidad')}
                        className="text-xs font-medium text-[var(--color-acento-secundario)] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Ver detalle</span>
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="overflow-x-auto border border-[var(--color-texto-oscuro)]/15 rounded-[4px] bg-white/60">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[var(--color-papel-claro)] border-b border-[var(--color-texto-oscuro)]/15 text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                            <th className="py-2.5 px-3 font-semibold">Estilo</th>
                            <th className="py-2.5 px-3 font-semibold">
                              Ítem limitante
                            </th>
                            <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                              Tatuajes posibles
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--color-texto-oscuro)]/10">
                          {dashboardData.capacidadPorEstilo.map((fila) => (
                            <tr
                              key={fila.estilo}
                              className={
                                fila.estado === 'sin_stock'
                                  ? 'bg-[var(--color-error-fondo)]/60'
                                  : fila.estado === 'sin_receta'
                                    ? 'text-[var(--color-texto-oscuro-suave)]'
                                    : ''
                              }
                            >
                              <td
                                className={`py-2.5 px-3 ${
                                  fila.estado === 'sin_receta'
                                    ? 'font-medium text-[var(--color-texto-oscuro-suave)]'
                                    : 'font-semibold text-[var(--color-texto-oscuro)]'
                                }`}
                              >
                                {fila.estilo}
                              </td>
                              <td className="py-2.5 px-3 text-[var(--color-texto-oscuro-suave)]">
                                {fila.limitante ? (
                                  <span
                                    className={
                                      fila.limitante.itemFaltante
                                        ? 'text-[var(--color-error)] font-medium'
                                        : ''
                                    }
                                  >
                                    {fila.limitante.nombre}
                                    {fila.empatados.length > 0
                                      ? ` (+${fila.empatados.length})`
                                      : ''}
                                  </span>
                                ) : (
                                  '—'
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                {fila.estado === 'sin_receta' ? (
                                  <span className="text-[var(--color-texto-oscuro-suave)]">
                                    Sin receta definida.
                                  </span>
                                ) : fila.estado === 'sin_stock' ? (
                                  <span className="inline-flex items-center gap-1.5">
                                    <span className="font-mono font-semibold text-[var(--color-error)] tabular-nums">
                                      0
                                    </span>
                                    <MetalBadge label="Sin stock" tono="critico" />
                                  </span>
                                ) : (
                                  <span className="font-mono font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                                    {formatearCantidad(fila.tatuajesPosibles ?? 0)}
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <AlertTriangle
                          className="w-4 h-4 text-[var(--color-acento-secundario)]"
                          aria-hidden="true"
                        />
                        <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                          5 ítems con más stock bajo
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab('items')}
                        className="text-xs font-medium text-[var(--color-acento-secundario)] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Ver ítems</span>
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>

                    {dashboardData.topStockBajo.length === 0 ? (
                      <div className="dinky-paper-inset p-4 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] text-xs text-[var(--color-texto-oscuro-suave)] space-y-1">
                        <p className="font-medium text-[var(--color-texto-oscuro)]">
                          No hay ítems por debajo del stock mínimo.
                        </p>
                        {dashboardData.totalSinStock > 0 && (
                          <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                            Hay {dashboardData.totalSinStock}{' '}
                            {dashboardData.totalSinStock === 1 ? 'ítem' : 'ítems'}{' '}
                            con stock en 0 cuyo stock mínimo también es 0.
                          </p>
                        )}
                      </div>
                    ) : (
                      <>
                        <ol className="border border-[var(--color-texto-oscuro)]/15 rounded-[4px] bg-white/60 divide-y divide-[var(--color-texto-oscuro)]/10">
                          {dashboardData.topStockBajo.map((entry, idx) => (
                            <li
                              key={entry.item.ID_item}
                              className={`p-3 flex items-start justify-between gap-3 ${
                                entry.sinStock ? 'bg-[var(--color-error-fondo)]/60' : ''
                              }`}
                            >
                              <div className="flex items-start gap-2.5 min-w-0">
                                <span className="font-mono text-[11px] text-[var(--color-texto-oscuro-suave)] tabular-nums pt-0.5 shrink-0">
                                  {String(idx + 1).padStart(2, '0')}
                                </span>
                                <div className="min-w-0 space-y-1">
                                  <p className="text-xs font-semibold text-[var(--color-texto-oscuro)] truncate">
                                    {entry.item.Nombre}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                                      {entry.item['Categoría']}
                                    </span>
                                    <MetalBadge
                                      label={
                                        entry.sinStock
                                          ? 'Sin stock'
                                          : `${entry.porcentajeCobertura}% del mínimo`
                                      }
                                      tono={entry.sinStock ? 'critico' : 'alerta'}
                                    />
                                  </div>
                                </div>
                              </div>

                              <div className="text-right shrink-0 space-y-0.5">
                                <p className="font-mono text-xs font-semibold text-[var(--color-texto-oscuro)] tabular-nums whitespace-nowrap">
                                  {formatearCantidad(entry.stockActual)} /{' '}
                                  {formatearCantidad(entry.stockMinimo)}{' '}
                                  <span className="font-sans font-normal text-[11px] text-[var(--color-texto-oscuro-suave)]">
                                    {entry.item.Unidad}
                                  </span>
                                </p>
                                <p
                                  className={`text-[11px] font-medium tabular-nums whitespace-nowrap ${
                                    entry.sinStock
                                      ? 'text-[var(--color-error)]'
                                      : 'text-[var(--color-advertencia)]'
                                  }`}
                                >
                                  Faltan {formatearCantidad(entry.faltante)}{' '}
                                  {entry.item.Unidad}
                                </p>
                              </div>
                            </li>
                          ))}
                        </ol>
                        {dashboardData.totalStockBajo > 5 && (
                          <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                            Mostrando 5 de {dashboardData.totalStockBajo} ítems con stock bajo, ordenados por menor cobertura respecto al mínimo.
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {(items.length >= 500 ||
                  recetas.length >= 500 ||
                  proveedores.length >= 500) && (
                  <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                    Algunas colecciones alcanzaron el límite de visualización de 500 registros; los totales mostrados corresponden a los registros cargados.
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {/* --- PESTAÑA ITEMS --- */}
        {tab === 'items' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="inv-filtro-categoria"
                    className="text-xs font-medium text-[var(--color-texto-oscuro-suave)] whitespace-nowrap"
                  >
                    Categoría
                  </label>
                  <select
                    id="inv-filtro-categoria"
                    value={filtroCategoria}
                    onChange={(e) => setFiltroCategoria(e.target.value)}
                    className="dinky-input-paper px-3 py-1.5 text-xs"
                  >
                    <option value="Todas">Todas</option>
                    {CATEGORIAS_ITEM_INVENTARIO.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="inv-filtro-tipo-item"
                    className="text-xs font-medium text-[var(--color-texto-oscuro-suave)] whitespace-nowrap"
                  >
                    Tipo
                  </label>
                  <select
                    id="inv-filtro-tipo-item"
                    value={filtroTipoItem}
                    onChange={(e) => setFiltroTipoItem(e.target.value)}
                    className="dinky-input-paper px-3 py-1.5 text-xs"
                  >
                    <option value="Todos">Todos</option>
                    {TIPOS_ITEM_INVENTARIO.map((tipo) => (
                      <option key={tipo} value={tipo}>
                        {tipo}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {items.length === 0 ? (
                  <DinkyMotionButton
                    type="button"
                    disabled={cargandoCatalogo}
                    onClick={() => void handleCargarCatalogoEstandar()}
                    className="px-4 py-2 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors disabled:opacity-60"
                  >
                    <Package className="w-4 h-4" aria-hidden="true" />
                    {cargandoCatalogo ? 'Cargando catálogo...' : 'Cargar catálogo estándar'}
                  </DinkyMotionButton>
                ) : (
                  esDueno && (
                    <button
                      type="button"
                      disabled={restaurandoCatalogo}
                      onClick={() => setConfirmRestaurarCatalogo(true)}
                      className="px-3.5 py-2 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors disabled:opacity-60"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      Restaurar catálogo estándar
                    </button>
                  )
                )}
                <DinkyMotionButton
                  type="button"
                  onClick={abrirNuevoItem}
                  className="self-start sm:self-auto px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Nuevo ítem
                </DinkyMotionButton>
              </div>
            </div>

            {itemsFiltrados.length > 0 && (
              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                Doble clic en <strong>Stock mínimo</strong> o <strong>Precio unitario</strong> para editar en línea (<kbd className="font-mono px-1 py-0.5 bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/20 rounded-[2px]">Enter</kbd> guarda en Firestore, <kbd className="font-mono px-1 py-0.5 bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/20 rounded-[2px]">Esc</kbd> cancela).
              </p>
            )}

            {cargandoItems ? (
              <div className="space-y-2.5">
                <div className="h-14 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
                <div className="h-14 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
                <div className="h-14 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
              </div>
            ) : itemsFiltrados.length === 0 ? (
              <div className="dinky-paper-inset p-8 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] text-center space-y-3">
                <div className="space-y-1.5">
                  <p className="text-sm font-medium text-[var(--color-texto-oscuro)]">
                    {items.length === 0
                      ? 'Aún no hay ítems registrados en el inventario.'
                      : 'No hay ítems con los filtros seleccionados.'}
                  </p>
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                    {items.length === 0
                      ? 'Puedes precargar el catálogo estándar con todas las categorías (stock inicial en 0) o crear un ítem manual.'
                      : 'Prueba cambiando los filtros de categoría o tipo.'}
                  </p>
                </div>
                {items.length === 0 && (
                  <DinkyMotionButton
                    type="button"
                    disabled={cargandoCatalogo}
                    onClick={() => void handleCargarCatalogoEstandar()}
                    className="px-4 py-2 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
                  >
                    <Package className="w-4 h-4" aria-hidden="true" />
                    {cargandoCatalogo ? 'Cargando catálogo...' : 'Cargar catálogo estándar'}
                  </DinkyMotionButton>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto border border-[var(--color-texto-oscuro)]/15 rounded-[4px] bg-white/60">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[var(--color-papel-claro)] border-b border-[var(--color-texto-oscuro)]/15 text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                      <th className="py-2.5 px-3 font-semibold">Ítem</th>
                      <th className="py-2.5 px-3 font-semibold">Categoría</th>
                      <th className="py-2.5 px-3 font-semibold">Tipo</th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Stock actual
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Stock mínimo
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Precio unitario
                      </th>
                      <th className="py-2.5 px-3 font-semibold">Actualizado</th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-texto-oscuro)]/10">
                    {itemsFiltrados.map((item) => {
                      const sinStock = item.Stock_actual <= 0;
                      const stockBajo = item.Stock_actual <= item.Stock_minimo;
                      const tipoItem = item.Tipo ?? 'Consumible';
                      return (
                        <tr
                          key={item.ID_item}
                          className={
                            stockBajo && tipoItem !== 'Equipo'
                              ? 'bg-[var(--color-advertencia-fondo)]/60 hover:bg-[var(--color-advertencia-fondo)]/45 transition-colors'
                              : 'hover:bg-[var(--color-papel-claro)]/50 transition-colors'
                          }
                        >
                          <td className="py-3 px-3 align-top">
                            <div className="font-semibold text-[var(--color-texto-oscuro)] flex flex-wrap items-center gap-2">
                              <span>{item.Nombre}</span>
                              {stockBajo && tipoItem !== 'Equipo' && (
                                <MetalBadge
                                  label={sinStock ? 'Sin stock' : 'Stock bajo'}
                                  tono={sinStock ? 'critico' : 'alerta'}
                                />
                              )}
                            </div>
                            <div className="text-[11px] text-[var(--color-texto-oscuro-suave)] mt-0.5 flex flex-wrap items-center gap-2">
                              <span className="font-mono">{item.ID_item}</span>
                              {item.Proveedor_ID && (
                                <>
                                  <span>·</span>
                                  <span>
                                    Proveedor:{' '}
                                    {mapaProveedores.get(item.Proveedor_ID)
                                      ?.Nombre ?? item.Proveedor_ID}
                                  </span>
                                </>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top text-[var(--color-texto-oscuro)] whitespace-nowrap">
                            {item['Categoría']}
                          </td>
                          <td className="py-3 px-3 align-top whitespace-nowrap">
                            <MetalBadge
                              label={tipoItem}
                              tono={tipoItem === 'Equipo' ? 'cobre' : 'neutral'}
                            />
                          </td>
                          <td className="py-3 px-3 align-top text-right font-mono font-semibold text-[var(--color-texto-oscuro)] tabular-nums whitespace-nowrap">
                            {formatearCantidad(item.Stock_actual)} {item.Unidad}
                          </td>
                          <td
                            className="py-3 px-3 align-top text-right font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums whitespace-nowrap cursor-pointer hover:bg-[var(--color-papel)]/45"
                            title="Doble clic para editar stock mínimo"
                            onDoubleClick={() => iniciarEdicionInline(item, 'stockMinimo')}
                          >
                            {inlineEdit?.itemId === item.ID_item &&
                            inlineEdit.campo === 'stockMinimo' ? (
                              <input
                                type="number"
                                step="any"
                                min="0"
                                autoFocus
                                disabled={guardandoInlineId === item.ID_item}
                                value={inlineEdit.valor}
                                onChange={(e) =>
                                  setInlineEdit({
                                    ...inlineEdit,
                                    valor: e.target.value,
                                  })
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    void guardarEdicionInline(item);
                                  } else if (e.key === 'Escape') {
                                    e.preventDefault();
                                    setInlineEdit(null);
                                  }
                                }}
                                onBlur={() => setInlineEdit(null)}
                                className="dinky-input-paper w-20 px-1.5 py-0.5 text-right text-xs font-mono text-[var(--color-texto-oscuro)]"
                              />
                            ) : (
                              <span>
                                {formatearCantidad(item.Stock_minimo)} {item.Unidad}
                              </span>
                            )}
                          </td>
                          <td
                            className="py-3 px-3 align-top text-right font-mono text-[var(--color-texto-oscuro)] tabular-nums whitespace-nowrap cursor-pointer hover:bg-[var(--color-papel)]/45"
                            title="Doble clic para editar precio unitario"
                            onDoubleClick={() => iniciarEdicionInline(item, 'precio')}
                          >
                            {inlineEdit?.itemId === item.ID_item &&
                            inlineEdit.campo === 'precio' ? (
                              <input
                                type="number"
                                step="any"
                                min="0"
                                autoFocus
                                disabled={guardandoInlineId === item.ID_item}
                                value={inlineEdit.valor}
                                onChange={(e) =>
                                  setInlineEdit({
                                    ...inlineEdit,
                                    valor: e.target.value,
                                  })
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    void guardarEdicionInline(item);
                                  } else if (e.key === 'Escape') {
                                    e.preventDefault();
                                    setInlineEdit(null);
                                  }
                                }}
                                onBlur={() => setInlineEdit(null)}
                                className="dinky-input-paper w-24 px-1.5 py-0.5 text-right text-xs font-mono text-[var(--color-texto-oscuro)]"
                              />
                            ) : (
                              <span>{formatearPrecioUnitario(item.Precio_unitario)}</span>
                            )}
                          </td>
                          <td className="py-3 px-3 align-top text-[var(--color-texto-oscuro-suave)] whitespace-nowrap">
                            {formatearFechaHoraCorta(item.Fecha_actualizacion)}
                          </td>
                          <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => abrirEditarItem(item)}
                                aria-label={`Editar ${item.Nombre}`}
                                className="px-2 py-1 border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1 transition-colors"
                              >
                                <Pencil className="w-3 h-3" aria-hidden="true" />
                                <span>Editar</span>
                              </button>
                              {esDueno && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setErrorEliminar(null);
                                    setConfirmEliminar({
                                      tipo: 'item',
                                      id: item.ID_item,
                                      titulo: `¿Eliminar "${item.Nombre}"?`,
                                      detalle:
                                        'Esta acción quita el ítem del catálogo. Las recetas y movimientos históricos que ya lo referencian no se eliminan automáticamente.',
                                    });
                                  }}
                                  aria-label={`Eliminar ${item.Nombre}`}
                                  className="px-2 py-1 border border-[var(--color-acento-secundario)]/30 bg-white hover:bg-[var(--color-acento-secundario)] hover:text-white text-[var(--color-acento-secundario)] rounded-[4px] inline-flex items-center gap-1 transition-colors"
                                >
                                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                                  <span>Eliminar</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {items.length >= 500 && (
              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                Mostrando hasta los primeros 500 ítems registrados.
              </p>
            )}
          </div>
        )}

        {/* --- PESTAÑA RECETAS --- */}
        {tab === 'recetas' && (
          <div className="space-y-4">
            <div className="dinky-paper-inset p-4 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <span className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                  Plantillas de recetas por estilo
                </span>
                <span className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                  Usa los nombres del catálogo estándar para crear materiales base con un clic.
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {PLANTILLAS_RECETAS_ESTILO.map((tpl) => (
                  <button
                    key={tpl.estilo}
                    type="button"
                    disabled={cargandoPlantilla !== null || items.length === 0}
                    onClick={() => void handleCargarPlantillaReceta(tpl.estilo)}
                    title={tpl.descripcion}
                    className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    {cargandoPlantilla === tpl.estilo
                      ? `Cargando ${tpl.estilo}...`
                      : `Cargar ${tpl.estilo}`}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="inv-filtro-estilo"
                  className="text-xs font-medium text-[var(--color-texto-oscuro-suave)] whitespace-nowrap"
                >
                  Estilo
                </label>
                <select
                  id="inv-filtro-estilo"
                  value={filtroEstilo}
                  onChange={(e) => setFiltroEstilo(e.target.value)}
                  className="dinky-input-paper px-3 py-1.5 text-xs"
                >
                  <option value="Todos">Todos los estilos</option>
                  {estilosDisponibles.map((est) => (
                    <option key={est} value={est}>
                      {est}
                    </option>
                  ))}
                </select>
              </div>

              <DinkyMotionButton
                type="button"
                onClick={abrirNuevaReceta}
                className="self-start sm:self-auto px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Nueva receta
              </DinkyMotionButton>
            </div>

            {cargandoRecetas ? (
              <div className="space-y-3">
                <div className="h-24 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
                <div className="h-24 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
              </div>
            ) : recetasAgrupadas.length === 0 ? (
              <div className="dinky-paper-inset p-8 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] text-center space-y-1.5">
                <p className="text-sm font-medium text-[var(--color-texto-oscuro)]">
                  {recetas.length === 0
                    ? 'Aún no hay recetas cargadas.'
                    : 'No hay recetas para el estilo seleccionado.'}
                </p>
                <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                  {items.length === 0
                    ? 'Primero agrega ítems en la pestaña "Items" y luego define los materiales necesarios por estilo.'
                    : 'Usa el botón "Nueva receta" para asociar materiales y cantidades a un estilo de tatuaje.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {recetasAgrupadas.map((grupo) => (
                  <div
                    key={grupo.estilo}
                    className="dinky-paper-inset border border-[var(--color-texto-oscuro)]/15 rounded-[4px] overflow-hidden"
                  >
                    <div className="px-4 py-2.5 bg-[var(--color-papel)]/60 border-b border-[var(--color-texto-oscuro)]/15 flex items-center justify-between gap-2">
                      <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                        {grupo.estilo}
                      </h3>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white/80 border border-[var(--color-texto-oscuro)]/15 text-[var(--color-texto-oscuro)] tabular-nums">
                        {grupo.recetas.length}{' '}
                        {grupo.recetas.length === 1 ? 'material' : 'materiales'}
                      </span>
                    </div>

                    <ul className="divide-y divide-[var(--color-texto-oscuro)]/10 bg-white/55">
                      {grupo.recetas.map((rec) => {
                        const itemRef = mapaItems.get(rec.Item_ID);
                        return (
                          <li
                            key={rec.ID_receta}
                            className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="font-semibold text-[var(--color-texto-oscuro)] flex flex-wrap items-center gap-2">
                                <span>
                                  {itemRef
                                    ? itemRef.Nombre
                                    : `Ítem no encontrado (${rec.Item_ID})`}
                                </span>
                                {itemRef && (
                                  <span className="text-[11px] font-normal text-[var(--color-texto-oscuro-suave)]">
                                    · {itemRef['Categoría']}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[var(--color-texto-oscuro-suave)] font-mono">
                                {rec.ID_receta}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                              <span className="font-mono font-semibold text-[var(--color-texto-oscuro)] bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/15 px-2.5 py-1 rounded tabular-nums whitespace-nowrap">
                                {formatearCantidad(rec.Cantidad_necesaria)}{' '}
                                {rec.Unidad}
                              </span>

                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => abrirEditarReceta(rec)}
                                  aria-label={`Editar receta de ${grupo.estilo}`}
                                  className="px-2 py-1 border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1 transition-colors"
                                >
                                  <Pencil className="w-3 h-3" aria-hidden="true" />
                                  <span>Editar</span>
                                </button>
                                {esDueno && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setErrorEliminar(null);
                                      setConfirmEliminar({
                                        tipo: 'receta',
                                        id: rec.ID_receta,
                                        titulo: `¿Eliminar material de "${grupo.estilo}"?`,
                                        detalle: `Se quitará ${itemRef?.Nombre ?? rec.Item_ID} (${formatearCantidad(rec.Cantidad_necesaria)} ${rec.Unidad}) de esta receta. El stock del inventario no cambia.`,
                                      });
                                    }}
                                    aria-label={`Eliminar receta de ${grupo.estilo}`}
                                    className="px-2 py-1 border border-[var(--color-acento-secundario)]/30 bg-white hover:bg-[var(--color-acento-secundario)] hover:text-white text-[var(--color-acento-secundario)] rounded-[4px] inline-flex items-center gap-1 transition-colors"
                                  >
                                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                                    <span>Eliminar</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {recetas.length >= 500 && (
              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                Mostrando hasta las primeras 500 recetas registradas.
              </p>
            )}
          </div>
        )}

        {/* --- PESTAÑA MOVIMIENTOS --- */}
        {tab === 'movimientos' && (
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
              <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="inv-filtro-tipo-mov"
                    className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)]"
                  >
                    Tipo
                  </label>
                  <select
                    id="inv-filtro-tipo-mov"
                    value={filtroTipoMov}
                    onChange={(e) => setFiltroTipoMov(e.target.value)}
                    className="dinky-input-paper px-3 py-1.5 text-xs"
                  >
                    <option value="Todos">Todos</option>
                    {TIPOS_MOVIMIENTO_INVENTARIO.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="inv-filtro-desde"
                    className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)]"
                  >
                    Desde
                  </label>
                  <input
                    id="inv-filtro-desde"
                    type="date"
                    value={filtroDesde}
                    onChange={(e) => setFiltroDesde(e.target.value)}
                    className="dinky-input-paper px-2.5 py-1.5 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="inv-filtro-hasta"
                    className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)]"
                  >
                    Hasta
                  </label>
                  <input
                    id="inv-filtro-hasta"
                    type="date"
                    value={filtroHasta}
                    onChange={(e) => setFiltroHasta(e.target.value)}
                    className="dinky-input-paper px-2.5 py-1.5 text-xs"
                  />
                </div>

                {hayFiltrosMov && (
                  <button
                    type="button"
                    onClick={() => {
                      setFiltroTipoMov('Todos');
                      setFiltroDesde('');
                      setFiltroHasta('');
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] border border-[var(--color-texto-oscuro)]/20 bg-white rounded-[4px] transition-colors"
                  >
                    Limpiar
                  </button>
                )}
              </div>

              <DinkyMotionButton
                type="button"
                onClick={abrirNuevoMovimiento}
                className="self-start lg:self-auto px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Nuevo movimiento
              </DinkyMotionButton>
            </div>

            {cargandoMovimientos ? (
              <div className="space-y-2.5">
                <div className="h-12 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
                <div className="h-12 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
              </div>
            ) : movimientosFiltrados.length === 0 ? (
              <div className="dinky-paper-inset p-8 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] text-center space-y-1.5">
                <p className="text-sm font-medium text-[var(--color-texto-oscuro)]">
                  {movimientos.length === 0
                    ? 'Aún no hay movimientos registrados.'
                    : 'No hay movimientos que coincidan con los filtros.'}
                </p>
                <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                  {movimientos.length === 0
                    ? 'Registra una entrada, salida o ajuste con "Nuevo movimiento" para actualizar el stock y conservar historial.'
                    : 'Ajusta el tipo o el rango de fechas para ver otros registros.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto border border-[var(--color-texto-oscuro)]/15 rounded-[4px] bg-white/60">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[var(--color-papel-claro)] border-b border-[var(--color-texto-oscuro)]/15 text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                      <th className="py-2.5 px-3 font-semibold">Fecha</th>
                      <th className="py-2.5 px-3 font-semibold">Ítem</th>
                      <th className="py-2.5 px-3 font-semibold">Tipo</th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Cantidad
                      </th>
                      <th className="py-2.5 px-3 font-semibold">Motivo</th>
                      <th className="py-2.5 px-3 font-semibold">Sesión</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-texto-oscuro)]/10">
                    {movimientosFiltrados.map((mov) => {
                      const itemRef = mapaItems.get(mov.Item_ID);
                      const tono =
                        mov.Tipo === 'Entrada'
                          ? 'ok'
                          : mov.Tipo === 'Salida'
                            ? 'cobre'
                            : 'alerta';
                      const prefijo =
                        mov.Tipo === 'Entrada'
                          ? '+'
                          : mov.Tipo === 'Salida'
                            ? '−'
                            : '=';
                      return (
                        <tr
                          key={mov.ID_movimiento}
                          className="hover:bg-[var(--color-papel-claro)]/50 transition-colors"
                        >
                          <td className="py-3 px-3 align-top text-[var(--color-texto-oscuro-suave)] whitespace-nowrap">
                            {formatearFechaHoraCorta(mov.Fecha)}
                          </td>
                          <td className="py-3 px-3 align-top">
                            <div className="font-semibold text-[var(--color-texto-oscuro)]">
                              {itemRef ? itemRef.Nombre : mov.Item_ID}
                            </div>
                            <div className="text-[11px] text-[var(--color-texto-oscuro-suave)] font-mono">
                              {mov.ID_movimiento}
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top whitespace-nowrap">
                            <MetalBadge label={mov.Tipo} tono={tono} />
                          </td>
                          <td className="py-3 px-3 align-top text-right font-mono font-semibold text-[var(--color-texto-oscuro)] tabular-nums whitespace-nowrap">
                            {prefijo}
                            {formatearCantidad(mov.Cantidad)}
                            {itemRef ? ` ${itemRef.Unidad}` : ''}
                          </td>
                          <td className="py-3 px-3 align-top text-[var(--color-texto-oscuro)] max-w-xs break-words">
                            {mov.Motivo}
                          </td>
                          <td className="py-3 px-3 align-top font-mono text-[var(--color-texto-oscuro-suave)] whitespace-nowrap">
                            {mov.Sesion_ID || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {movimientos.length >= 300 && (
              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                Mostrando los 300 movimientos más recientes.
              </p>
            )}
          </div>
        )}

        {/* --- PESTAÑA CAPACIDAD (INV.2) --- */}
        {tab === 'capacidad' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                  Cálculo estimado al abrir esta pestaña (no en tiempo real), según el mínimo de{' '}
                  <span className="font-mono text-[var(--color-texto-oscuro)]">
                    Stock actual / Cantidad necesaria
                  </span>{' '}
                  de cada receta.
                </p>
                {capacidadCalculadaEn && (
                  <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                    Último cálculo:{' '}
                    <span className="font-mono text-[var(--color-texto-oscuro)]">
                      {formatearFechaHoraCorta(capacidadCalculadaEn)}
                    </span>
                  </p>
                )}
              </div>

              <DinkyMotionButton
                type="button"
                disabled={cargandoCapacidad}
                onClick={() => void ejecutarCalculoCapacidad()}
                className="self-start sm:self-auto px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 transition-colors"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${cargandoCapacidad ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                {cargandoCapacidad ? 'Calculando...' : 'Recalcular'}
              </DinkyMotionButton>
            </div>

            {errorCapacidad && (
              <div
                role="alert"
                className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] flex items-center gap-2 text-xs text-[var(--color-error)]"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{errorCapacidad}</span>
              </div>
            )}

            {capacidadCalculadaEn && !cargandoCapacidad && (
              <div className="flex flex-wrap items-center gap-2">
                <MetalBadge
                  label={`${resumenCapacidad.disponibles} con stock`}
                  tono="ok"
                />
                {resumenCapacidad.sinStock > 0 && (
                  <MetalBadge
                    label={`${resumenCapacidad.sinStock} sin stock suficiente`}
                    tono="critico"
                  />
                )}
                <MetalBadge
                  label={`${resumenCapacidad.sinReceta} sin receta`}
                  tono="neutral"
                />
              </div>
            )}

            {cargandoCapacidad && capacidadFilas.length === 0 ? (
              <div className="space-y-2.5">
                <div className="h-12 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
                <div className="h-12 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
                <div className="h-12 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
              </div>
            ) : capacidadFilas.length === 0 ? (
              <div className="dinky-paper-inset p-8 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] text-center text-xs text-[var(--color-texto-oscuro-suave)]">
                Aún no hay resultados de capacidad disponibles.
              </div>
            ) : (
              <div className="overflow-x-auto border border-[var(--color-texto-oscuro)]/15 rounded-[4px] bg-white/60">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[var(--color-papel-claro)] border-b border-[var(--color-texto-oscuro)]/15 text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                      <th className="py-2.5 px-3 font-semibold">
                        Estilo de tatuaje
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Tatuajes posibles
                      </th>
                      <th className="py-2.5 px-3 font-semibold">
                        Ítem limitante
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Stock actual
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Cantidad necesaria
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-texto-oscuro)]/10">
                    {capacidadFilas.map((fila) => {
                      const rowClass =
                        fila.estado === 'sin_stock'
                          ? 'bg-[var(--color-error-fondo)]/60 hover:bg-[var(--color-error-borde)]/45 transition-colors'
                          : fila.estado === 'sin_receta'
                            ? 'text-[var(--color-texto-oscuro-suave)] hover:bg-[var(--color-papel-claro)]/40 transition-colors'
                            : 'hover:bg-[var(--color-papel-claro)]/50 transition-colors';

                      return (
                        <tr key={fila.estilo} className={rowClass}>
                          <td className="py-3 px-3 align-top">
                            <div
                              className={
                                fila.estado === 'sin_receta'
                                  ? 'font-medium text-[var(--color-texto-oscuro-suave)]'
                                  : 'font-semibold text-[var(--color-texto-oscuro)]'
                              }
                            >
                              {fila.estilo}
                            </div>
                            {fila.totalMaterialesReceta > 0 && (
                              <div className="text-[11px] text-[var(--color-texto-oscuro-suave)] mt-0.5">
                                {fila.totalMaterialesReceta}{' '}
                                {fila.totalMaterialesReceta === 1
                                  ? 'material en receta'
                                  : 'materiales en receta'}
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                            {fila.estado === 'sin_receta' ? (
                              <span className="text-[var(--color-texto-oscuro-suave)]">
                                Sin receta definida.
                              </span>
                            ) : fila.estado === 'sin_stock' ? (
                              <div className="inline-flex flex-col items-end gap-1">
                                <span className="font-mono font-semibold text-[var(--color-error)] tabular-nums">
                                  0
                                </span>
                                <MetalBadge
                                  label="Sin stock suficiente."
                                  tono="critico"
                                />
                              </div>
                            ) : (
                              <span className="font-mono font-semibold text-sm text-[var(--color-texto-oscuro)] tabular-nums">
                                {formatearCantidad(fila.tatuajesPosibles ?? 0)}
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-3 align-top">
                            {fila.limitante ? (
                              <div className="space-y-0.5">
                                <div
                                  className={
                                    fila.limitante.itemFaltante
                                      ? 'font-semibold text-[var(--color-error)]'
                                      : 'font-semibold text-[var(--color-texto-oscuro)]'
                                  }
                                >
                                  {fila.limitante.nombre}
                                </div>
                                {fila.empatados.length > 0 && (
                                  <div className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                                    Empate con: {fila.empatados.join(', ')}
                                  </div>
                                )}
                                {fila.limitante.unidadesDistintas ? (
                                  <div className="text-[11px] text-[var(--color-advertencia)]">
                                    Unidades distintas ({fila.limitante.unidadStock} vs.{' '}
                                    {fila.limitante.unidadReceta}): sin conversión automática.
                                  </div>
                                ) : fila.hayUnidadesDistintas ? (
                                  <div className="text-[11px] text-[var(--color-advertencia)]">
                                    Otro material de la receta usa una unidad distinta.
                                  </div>
                                ) : null}
                              </div>
                            ) : (
                              <span className="text-[var(--color-texto-oscuro-suave)]">—</span>
                            )}
                          </td>

                          <td className="py-3 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                            {fila.limitante ? (
                              <span
                                className={
                                  fila.estado === 'sin_stock'
                                    ? 'font-semibold text-[var(--color-error)]'
                                    : 'text-[var(--color-texto-oscuro)]'
                                }
                              >
                                {formatearCantidad(fila.limitante.stockActual)}
                                {fila.limitante.unidadStock
                                  ? ` ${fila.limitante.unidadStock}`
                                  : ''}
                              </span>
                            ) : (
                              <span className="text-[var(--color-texto-oscuro-suave)]">—</span>
                            )}
                          </td>

                          <td className="py-3 px-3 align-top text-right font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums whitespace-nowrap">
                            {fila.limitante ? (
                              <span>
                                {formatearCantidad(
                                  fila.limitante.cantidadNecesaria,
                                )}{' '}
                                {fila.limitante.unidadReceta}
                              </span>
                            ) : (
                              <span>—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {capacidadTruncada && (
              <p className="text-[11px] text-[var(--color-advertencia)]">
                El cálculo consideró hasta los primeros 500 ítems y 500 recetas registrados.
              </p>
            )}
          </div>
        )}

        {/* --- PESTAÑA COMPRAS (INV.3) --- */}
        {tab === 'compras' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                  Recomendaciones calculadas con{' '}
                  <span className="font-mono text-[var(--color-texto-oscuro)]">
                    (demanda estimada × cantidad necesaria) − stock actual + stock mínimo
                  </span>{' '}
                  (solo ítems con cantidad positiva).
                </p>
                {comprasData && (
                  <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                    Ventana de 30 días: del{' '}
                    <span className="font-mono text-[var(--color-texto-oscuro)]">
                      {formatearFechaYmdCorta(comprasData.fechaDesde)}
                    </span>{' '}
                    al{' '}
                    <span className="font-mono text-[var(--color-texto-oscuro)]">
                      {formatearFechaYmdCorta(comprasData.fechaHasta)}
                    </span>{' '}
                    ({comprasData.totalSesionesEvaluadas}{' '}
                    {comprasData.totalSesionesEvaluadas === 1
                      ? 'sesión no cancelada'
                      : 'sesiones no canceladas'}
                    ).
                  </p>
                )}
              </div>

              {comprasData &&
                !cargandoItems &&
                !cargandoRecetas &&
                comprasData.recomendaciones.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <MetalBadge
                      label={`${comprasData.recomendaciones.length} ${
                        comprasData.recomendaciones.length === 1
                          ? 'ítem a comprar'
                          : 'ítems a comprar'
                      }`}
                      tono="alerta"
                    />
                    <MetalBadge
                      label={`Total: ${formatearPrecioUnitario(
                        comprasData.costoTotalEstimado,
                      )}`}
                      tono="cobre"
                    />
                  </div>
                )}
            </div>

            {!esDueno && (
              <div className="p-3 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] text-xs text-[var(--color-advertencia)]">
                La demanda estimada de los últimos 30 días se calcula únicamente con tus sesiones asignadas.
              </div>
            )}

            {cargandoItems || cargandoRecetas || !comprasData ? (
              <div className="space-y-2.5">
                <div className="h-12 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
                <div className="h-12 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
                <div className="h-12 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
              </div>
            ) : comprasData.recomendaciones.length === 0 ? (
              <div className="p-8 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] flex items-center gap-3 text-sm text-[var(--color-exito)]">
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>No hay compras recomendadas por ahora.</span>
              </div>
            ) : (
              <div className="overflow-x-auto border border-[var(--color-texto-oscuro)]/15 rounded-[4px] bg-white/60">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[var(--color-papel-claro)] border-b border-[var(--color-texto-oscuro)]/15 text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                      <th className="py-2.5 px-3 font-semibold">Ítem</th>
                      <th className="py-2.5 px-3 font-semibold">Categoría</th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Stock actual
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Stock mínimo
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Demanda estimada (30 d)
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Cantidad recomendada
                      </th>
                      <th className="py-2.5 px-3 font-semibold">Proveedor</th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Precio unitario
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Costo estimado
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-texto-oscuro)]/10">
                    {comprasData.recomendaciones.map((rec) => {
                      const { item } = rec;
                      const sinStock = item.Stock_actual <= 0;
                      const stockBajo = item.Stock_actual <= item.Stock_minimo;
                      return (
                        <tr
                          key={item.ID_item}
                          className={
                            sinStock
                              ? 'bg-[var(--color-error-fondo)]/55 hover:bg-[var(--color-error-borde)]/40 transition-colors'
                              : stockBajo
                                ? 'bg-[var(--color-advertencia-fondo)]/50 hover:bg-[var(--color-advertencia-fondo)]/40 transition-colors'
                                : 'hover:bg-[var(--color-papel-claro)]/50 transition-colors'
                          }
                        >
                          <td className="py-3 px-3 align-top">
                            <div className="font-semibold text-[var(--color-texto-oscuro)]">
                              {item.Nombre}
                            </div>
                            <div className="text-[11px] text-[var(--color-texto-oscuro-suave)] font-mono mt-0.5">
                              {item.ID_item}
                            </div>
                            {rec.unidadesDistintas.length > 0 && (
                              <div className="text-[11px] text-[var(--color-advertencia)] mt-0.5">
                                Receta en {rec.unidadesDistintas.join(', ')} vs.{' '}
                                {item.Unidad}: sin conversión automática.
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 align-top text-[var(--color-texto-oscuro)] whitespace-nowrap">
                            {item['Categoría']}
                          </td>
                          <td
                            className={`py-3 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap ${
                              sinStock
                                ? 'font-semibold text-[var(--color-error)]'
                                : 'text-[var(--color-texto-oscuro)]'
                            }`}
                          >
                            {formatearCantidad(item.Stock_actual)} {item.Unidad}
                          </td>
                          <td className="py-3 px-3 align-top text-right font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums whitespace-nowrap">
                            {formatearCantidad(item.Stock_minimo)} {item.Unidad}
                          </td>
                          <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                            <div className="font-mono text-[var(--color-texto-oscuro)] tabular-nums">
                              {rec.demandaSesiones}{' '}
                              {rec.demandaSesiones === 1
                                ? 'sesión'
                                : 'sesiones'}
                            </div>
                            {rec.consumoEstimado > 0 && (
                              <div className="text-[11px] text-[var(--color-texto-oscuro-suave)] font-mono tabular-nums mt-0.5">
                                {formatearCantidad(rec.consumoEstimado)}{' '}
                                {item.Unidad}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                            <span className="font-mono font-semibold text-[var(--color-texto-oscuro)] bg-[var(--color-papel)]/70 border border-[var(--color-texto-oscuro)]/20 px-2 py-0.5 rounded tabular-nums">
                              {formatearCantidad(rec.cantidadRecomendada)}{' '}
                              {item.Unidad}
                            </span>
                          </td>
                          <td className="py-3 px-3 align-top text-[var(--color-texto-oscuro-suave)] whitespace-nowrap">
                            {item.Proveedor_ID ? (
                              mapaProveedores.get(item.Proveedor_ID)?.Nombre ?? (
                                <span className="font-mono">
                                  {item.Proveedor_ID}
                                </span>
                              )
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-3 px-3 align-top text-right font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums whitespace-nowrap">
                            {formatearPrecioUnitario(item.Precio_unitario)}
                          </td>
                          <td className="py-3 px-3 align-top text-right font-mono font-semibold text-[var(--color-texto-oscuro)] tabular-nums whitespace-nowrap">
                            {formatearPrecioUnitario(rec.costoEstimado)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[var(--color-papel)]/65 border-t-2 border-[var(--color-texto-oscuro)]/25">
                      <td
                        colSpan={8}
                        className="py-3 px-3 text-right font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]"
                      >
                        Costo total estimado de compra
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-sm font-bold text-[var(--color-texto-oscuro)] tabular-nums whitespace-nowrap">
                        {formatearPrecioUnitario(comprasData.costoTotalEstimado)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {(items.length >= 500 ||
              recetas.length >= 500 ||
              sesiones.length >= 300) && (
              <p className="text-[11px] text-[var(--color-advertencia)]">
                El cálculo considera los registros cargados en el panel (hasta 500 ítems, 500 recetas y 300 sesiones).
              </p>
            )}
          </div>
        )}

        {/* --- PESTAÑA PROVEEDORES (INV.4) --- */}
        {tab === 'proveedores' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                Catálogo de proveedores disponibles para asignar a los ítems del inventario.
              </p>

              <DinkyMotionButton
                type="button"
                onClick={abrirNuevoProveedor}
                className="self-start sm:self-auto px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Nuevo proveedor
              </DinkyMotionButton>
            </div>

            {cargandoProveedores ? (
              <div className="space-y-2.5">
                <div className="h-14 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
                <div className="h-14 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
              </div>
            ) : proveedores.length === 0 ? (
              <div className="dinky-paper-inset p-8 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] text-center space-y-1.5">
                <p className="text-sm font-medium text-[var(--color-texto-oscuro)]">
                  Aún no hay proveedores registrados.
                </p>
                <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                  Usa el botón &ldquo;Nuevo proveedor&rdquo; para guardar tus distribuidores de tintas, agujas y materiales.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto border border-[var(--color-texto-oscuro)]/15 rounded-[4px] bg-white/60">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[var(--color-papel-claro)] border-b border-[var(--color-texto-oscuro)]/15 text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                      <th className="py-2.5 px-3 font-semibold">Nombre</th>
                      <th className="py-2.5 px-3 font-semibold">Contacto</th>
                      <th className="py-2.5 px-3 font-semibold">Teléfono</th>
                      <th className="py-2.5 px-3 font-semibold">Correo</th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-texto-oscuro)]/10">
                    {proveedores.map((prov) => (
                      <tr
                        key={prov.ID_proveedor}
                        className="hover:bg-[var(--color-papel-claro)]/50 transition-colors"
                      >
                        <td className="py-3 px-3 align-top">
                          <div className="font-semibold text-[var(--color-texto-oscuro)]">
                            {prov.Nombre}
                          </div>
                          <div className="text-[11px] text-[var(--color-texto-oscuro-suave)] font-mono mt-0.5">
                            {prov.ID_proveedor}
                          </div>
                          {prov['Dirección'] && (
                            <div className="text-[11px] text-[var(--color-texto-oscuro-suave)] mt-0.5">
                              {prov['Dirección']}
                            </div>
                          )}
                          {prov.Notas && (
                            <div className="text-[11px] text-[var(--color-texto-oscuro-suave)] mt-0.5 line-clamp-2 max-w-xs">
                              {prov.Notas}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 align-top text-[var(--color-texto-oscuro)] whitespace-nowrap">
                          {prov.Contacto || '—'}
                        </td>
                        <td className="py-3 px-3 align-top font-mono text-[var(--color-texto-oscuro)] whitespace-nowrap tabular-nums">
                          {formatearTelefono(prov['Teléfono'], codigoPaisEfectivo) || '—'}
                        </td>
                        <td className="py-3 px-3 align-top text-[var(--color-texto-oscuro-suave)] break-all">
                          {prov.Correo || '—'}
                        </td>
                        <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => abrirEditarProveedor(prov)}
                              aria-label={`Editar proveedor ${prov.Nombre}`}
                              className="px-2 py-1 border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1 transition-colors"
                            >
                              <Pencil className="w-3 h-3" aria-hidden="true" />
                              <span>Editar</span>
                            </button>
                            {esDueno && (
                              <button
                                type="button"
                                onClick={() => {
                                  setErrorEliminar(null);
                                  setConfirmEliminar({
                                    tipo: 'proveedor',
                                    id: prov.ID_proveedor,
                                    titulo: `¿Eliminar "${prov.Nombre}"?`,
                                    detalle:
                                      'Esta acción quita el proveedor del catálogo. Los ítems que ya lo tienen asignado conservarán su identificador anterior hasta que los edites.',
                                  });
                                }}
                                aria-label={`Eliminar proveedor ${prov.Nombre}`}
                                className="px-2 py-1 border border-[var(--color-acento-secundario)]/30 bg-white hover:bg-[var(--color-acento-secundario)] hover:text-white text-[var(--color-acento-secundario)] rounded-[4px] inline-flex items-center gap-1 transition-colors"
                              >
                                <Trash2 className="w-3 h-3" aria-hidden="true" />
                                <span>Eliminar</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {proveedores.length >= 500 && (
              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                Mostrando hasta los primeros 500 proveedores registrados.
              </p>
            )}
          </div>
        )}

        {/* --- PESTAÑA PRICING (INV.7) --- */}
        {tab === 'pricing' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                  Precio sugerido por sesión:{' '}
                  <span className="font-mono text-[var(--color-texto-oscuro)]">
                    (Costo/h × Horas) + Material + Margen% × ((Costo/h × Horas) + Material)
                  </span>
                  . Edita las horas estimadas en el detalle de cada sesión.
                </p>
                {paramExisteEnDb &&
                  parametrosGuardados &&
                  parametrosGuardados.Costo_hora > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <MetalBadge
                        label={`Costo/h: ${formatearMontoPricing(
                          parametrosGuardados.Costo_hora,
                          parametrosGuardados.Moneda_base,
                        )}`}
                        tono="neutral"
                      />
                      <MetalBadge
                        label={`Margen: ${parametrosGuardados.Margen_seguridad}%`}
                        tono="neutral"
                      />
                      {pricingData && pricingData.filas.length > 0 && (
                        <>
                          <MetalBadge
                            label={`${pricingData.calculables} ${
                              pricingData.calculables === 1
                                ? 'calculada'
                                : 'calculadas'
                            }`}
                            tono="ok"
                          />
                          {pricingData.incompletas > 0 && (
                            <MetalBadge
                              label={`${pricingData.incompletas} sin datos completos`}
                              tono="alerta"
                            />
                          )}
                        </>
                      )}
                    </div>
                  )}
              </div>

              <div className="flex flex-wrap items-center gap-3 self-start shrink-0">
                {pricingData && pricingData.canceladasCount > 0 && (
                  <label className="inline-flex items-center gap-1.5 text-xs text-[var(--color-texto-oscuro-suave)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={incluirCanceladasPricing}
                      onChange={(e) =>
                        setIncluirCanceladasPricing(e.target.checked)
                      }
                      className="rounded border-[var(--color-texto-oscuro)]/30 accent-[var(--color-texto-oscuro)]"
                    />
                    <span>
                      Incluir canceladas ({pricingData.canceladasCount})
                    </span>
                  </label>
                )}

                <DinkyMotionButton
                  type="button"
                  disabled={cargandoParam}
                  onClick={() => void cargarParametros()}
                  className="px-3.5 py-2 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 transition-colors"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${cargandoParam ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  {cargandoParam ? 'Actualizando...' : 'Recargar'}
                </DinkyMotionButton>
              </div>
            </div>

            {errorParam && (
              <div
                role="alert"
                className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] flex items-center gap-2 text-xs text-[var(--color-error)]"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{errorParam}</span>
              </div>
            )}

            {!cargandoParam &&
              paramExisteEnDb !== null &&
              (!paramExisteEnDb ||
                !parametrosGuardados ||
                parametrosGuardados.Costo_hora <= 0) && (
                <div
                  role="note"
                  className="p-3.5 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs text-[var(--color-advertencia)]"
                >
                  <div className="flex items-start gap-2">
                    <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      Configura un <strong>Costo por hora</strong> mayor a 0 en la pestaña <strong>Parámetros</strong> para calcular el precio sugerido de las sesiones.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('parametros')}
                    className="self-start sm:self-auto px-3 py-1.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] whitespace-nowrap transition-colors"
                  >
                    Ir a Parámetros
                  </button>
                </div>
              )}

            {!esDueno && (
              <div
                role="note"
                className="p-3 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)]/70 rounded-[4px] text-xs text-[var(--color-advertencia)]"
              >
                Se muestran únicamente las sesiones asignadas a tu cuenta.
              </div>
            )}

            {pricingData &&
              (pricingData.hayMonedaBaseNoUsd ||
                pricingData.hayUnidadesDistintas) && (
                <div
                  role="note"
                  className="p-3 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)]/70 rounded-[4px] text-xs text-[var(--color-advertencia)] space-y-1"
                >
                  {pricingData.hayMonedaBaseNoUsd && parametrosGuardados && (
                    <p>
                      La moneda base en Parámetros es{' '}
                      <strong>{parametrosGuardados.Moneda_base}</strong>, mientras que los precios unitarios de los ítems y los presupuestos de cliente y arquetipo se registran en USD; no se aplica conversión automática.
                    </p>
                  )}
                  {pricingData.hayUnidadesDistintas && (
                    <p>
                      Algunas recetas tienen una unidad distinta a la del stock de su ítem; el material estimado se calcula multiplicando directamente cantidad × precio unitario.
                    </p>
                  )}
                </div>
              )}

            {cargandoItems ||
            cargandoRecetas ||
            (paramExisteEnDb === null && !errorParam) ||
            !pricingData ? (
              <div className="space-y-2.5 animate-pulse">
                <div className="h-10 bg-[var(--color-papel-claro)] rounded-[4px] border border-[var(--color-texto-oscuro)]/15" />
                <div className="h-12 bg-[var(--color-papel-claro)] rounded-[4px] border border-[var(--color-texto-oscuro)]/10" />
                <div className="h-12 bg-[var(--color-papel-claro)] rounded-[4px] border border-[var(--color-texto-oscuro)]/10" />
              </div>
            ) : pricingData.filas.length === 0 ? (
              <div className="dinky-paper-inset p-8 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] text-center space-y-1.5">
                <p className="text-sm font-medium text-[var(--color-texto-oscuro)]">
                  {pricingData.canceladasCount > 0
                    ? 'No hay sesiones activas para calcular pricing.'
                    : 'Aún no hay sesiones registradas para calcular pricing.'}
                </p>
                {pricingData.canceladasCount > 0 && (
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                    Activa &quot;Incluir canceladas&quot; si deseas revisar las sesiones canceladas.
                  </p>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto border border-[var(--color-texto-oscuro)]/15 rounded-[4px] bg-white/60">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[var(--color-papel-claro)] border-b border-[var(--color-texto-oscuro)]/15 text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                      <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                        Sesión
                      </th>
                      <th className="py-2.5 px-3 font-semibold">Cliente</th>
                      <th className="py-2.5 px-3 font-semibold">Estilo</th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                        Horas est.
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                        Costo de material
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                        Costo de hora
                      </th>
                      {(parametrosGuardados?.Modelo_negocio === 'estudio' ||
                        pricingData.filas.some(
                          (f) => (f.pricing.alquilerEspacio ?? 0) > 0,
                        )) && (
                        <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                          Alquiler de espacio
                        </th>
                      )}
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                        Margen de ganancia
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                        Reinversión de materiales
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                        Presupuesto del cliente
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                        Rango del arquetipo
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                        Precio sugerido
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                        Monto acordado
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                        Diferencia
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-texto-oscuro)]/10">
                    {pricingData.filas.map(({ sesion, pricing }) => {
                      const cliente = buscarClienteDeSesion(sesion, mapaClientes);
                      const nombreCliente =
                        cliente?.Nombre?.trim() ||
                        sesion.Correo_cliente?.trim() ||
                        sesion.Cliente_ID ||
                        'Sin cliente';
                      const fecha = (sesion['Fecha_sesión'] ?? '').trim();
                      const comparacion = calcularComparacionTresVias({
                        presupuestoCliente: sesion.Presupuesto_cliente,
                        presupuestoArquetipo: sesion.Presupuesto_estimado,
                        analisisPresupuesto: sesion.Analisis_presupuesto,
                        notasCliente: cliente?.Notas,
                        pricing,
                      });
                      const resumenClienteSug = resumenCortoRangoVsSugerido(
                        comparacion.clienteVsSugerido,
                      );
                      const resumenArquetipoSug = resumenCortoRangoVsSugerido(
                        comparacion.arquetipoVsSugerido,
                      );
                      return (
                        <tr
                          key={sesion.ID_sesion}
                          className={`transition-colors ${
                            sesion.Estado === 'Cancelada'
                              ? 'bg-[var(--color-papel-claro)]/40 text-[var(--color-texto-oscuro-suave)]'
                              : 'hover:bg-[var(--color-papel-claro)]/50'
                          }`}
                        >
                          <td className="py-2.5 px-3 align-top whitespace-nowrap">
                            {onVerDetalleSesion ? (
                              <button
                                type="button"
                                onClick={() => onVerDetalleSesion(sesion.ID_sesion)}
                                className="font-mono font-semibold text-[var(--color-texto-oscuro)] hover:text-[var(--color-acento-secundario)] hover:underline inline-flex items-center gap-1"
                              >
                                <span>{sesion.ID_sesion}</span>
                                <ArrowUpRight
                                  className="w-3 h-3 shrink-0"
                                  aria-hidden="true"
                                />
                              </button>
                            ) : (
                              <span className="font-mono font-semibold text-[var(--color-texto-oscuro)]">
                                {sesion.ID_sesion}
                              </span>
                            )}
                            <div className="text-[10px] text-[var(--color-texto-oscuro-suave)] mt-0.5">
                              {fecha ? formatearFechaYmdCorta(fecha.slice(0, 10)) : 'Sin fecha'} ·{' '}
                              {sesion.Estado}
                            </div>
                          </td>

                          <td className="py-2.5 px-3 align-top text-[var(--color-texto-oscuro)] max-w-[160px] truncate">
                            {nombreCliente}
                          </td>

                          <td className="py-2.5 px-3 align-top text-[var(--color-texto-oscuro)]">
                            {sesion.Estilo?.trim() || (
                              <span className="text-[var(--color-texto-oscuro-suave)]">Sin estilo</span>
                            )}
                          </td>

                          <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                            {pricing.horasEstimadas !== null ? (
                              formatearHorasPricing(pricing.horasEstimadas)
                            ) : (
                              <span className="text-[var(--color-texto-oscuro-suave)]">—</span>
                            )}
                          </td>

                          <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                            {pricing.materialEstimado !== null ? (
                              <div>
                                <span>
                                  {formatearMontoPricing(
                                    pricing.materialEstimado,
                                    pricing.monedaBase,
                                  )}
                                </span>
                                {pricing.hayUnidadesDistintas && (
                                  <div className="font-sans text-[10px] text-[var(--color-advertencia)]">
                                    Revisar unidad
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-[var(--color-texto-oscuro-suave)]">—</span>
                            )}
                          </td>

                          <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                            {pricing.costoManoObra !== null ? (
                              <div>
                                <span>
                                  {formatearMontoPricing(
                                    pricing.costoManoObra,
                                    pricing.monedaBase,
                                  )}
                                </span>
                                {pricing.costoHora !== null && (
                                  <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">
                                    {formatearMontoPricing(
                                      pricing.costoHora,
                                      pricing.monedaBase,
                                    )}
                                    /h
                                  </div>
                                )}
                              </div>
                            ) : pricing.costoHora !== null ? (
                              <span className="text-[var(--color-texto-oscuro-suave)]">
                                {formatearMontoPricing(
                                  pricing.costoHora,
                                  pricing.monedaBase,
                                )}
                                /h
                              </span>
                            ) : (
                              <span className="text-[var(--color-texto-oscuro-suave)]">—</span>
                            )}
                          </td>

                          {(parametrosGuardados?.Modelo_negocio === 'estudio' ||
                            pricingData.filas.some(
                              (f) => (f.pricing.alquilerEspacio ?? 0) > 0,
                            )) && (
                            <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                              {pricing.alquilerEspacio !== null ? (
                                <div>
                                  <span>
                                    {formatearMontoPricing(
                                      pricing.alquilerEspacio,
                                      pricing.monedaBase,
                                    )}
                                  </span>
                                  {pricing.alquilerEspacioTipo === 'por_dia' &&
                                    pricing.sesionesDelDia > 1 && (
                                      <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">
                                        1/{pricing.sesionesDelDia} día
                                      </div>
                                    )}
                                </div>
                              ) : (
                                <span className="text-[var(--color-texto-oscuro-suave)]">—</span>
                              )}
                            </td>
                          )}

                          <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                            {pricing.margenGananciaPct !== null ? (
                              <div>
                                <span>{pricing.margenGananciaPct}%</span>
                                {pricing.calculable &&
                                  pricing.margenGananciaMonto !== null && (
                                    <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">
                                      +
                                      {formatearMontoPricing(
                                        pricing.margenGananciaMonto,
                                        pricing.monedaBase,
                                      )}
                                    </div>
                                  )}
                              </div>
                            ) : (
                              <span className="text-[var(--color-texto-oscuro-suave)]">—</span>
                            )}
                          </td>

                          <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                            {pricing.reinversionPct !== null ? (
                              <div>
                                <span>{pricing.reinversionPct}%</span>
                                {pricing.calculable &&
                                  pricing.reinversionMonto !== null && (
                                    <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">
                                      +
                                      {formatearMontoPricing(
                                        pricing.reinversionMonto,
                                        pricing.monedaBase,
                                      )}
                                    </div>
                                  )}
                              </div>
                            ) : (
                              <span className="text-[var(--color-texto-oscuro-suave)]">—</span>
                            )}
                          </td>

                          <td className="py-2.5 px-3 align-top text-right whitespace-nowrap">
                            {comparacion.presupuestoClienteTexto ? (
                              <div className="space-y-0.5">
                                <span className="block font-mono tabular-nums text-[var(--color-texto-oscuro)] font-medium">
                                  {comparacion.presupuestoClienteTexto}
                                </span>
                                {resumenClienteSug && (
                                  <span
                                    title={
                                      comparacion.avisoClienteVsSugerido?.texto ??
                                      comparacion.clienteVsSugerido.detalle
                                    }
                                    className={`block text-[10px] font-medium ${
                                      comparacion.clienteVsSugerido.relacion ===
                                      'sugerido_mayor'
                                        ? 'text-[var(--color-error)]'
                                        : comparacion.clienteVsSugerido.relacion ===
                                              'sugerido_menor' ||
                                            comparacion.clienteVsSugerido.relacion ===
                                              'igual'
                                          ? 'text-[var(--color-exito)]'
                                          : comparacion.clienteVsSugerido.relacion ===
                                              'moneda_distinta'
                                            ? 'text-[var(--color-advertencia)]'
                                            : 'text-[var(--color-texto-oscuro-suave)]'
                                    }`}
                                  >
                                    {resumenClienteSug}
                                  </span>
                                )}
                                {comparacion.clienteVsArquetipo.estado && (
                                  <span
                                    className={`block text-[10px] ${
                                      comparacion.clienteVsArquetipo.estado ===
                                      'Atípico'
                                        ? 'text-[var(--color-error)]'
                                        : comparacion.clienteVsArquetipo.estado ===
                                              'Bajo' ||
                                            comparacion.clienteVsArquetipo.estado ===
                                              'Alto'
                                          ? 'text-[var(--color-advertencia)]'
                                          : 'text-[var(--color-exito)]'
                                    }`}
                                  >
                                    Arq.: {comparacion.clienteVsArquetipo.estado}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-[var(--color-texto-oscuro-suave)]">—</span>
                            )}
                          </td>

                          <td className="py-2.5 px-3 align-top text-right whitespace-nowrap">
                            {comparacion.rangoArquetipoTexto ? (
                              <div className="space-y-0.5">
                                <span className="block font-mono tabular-nums text-[var(--color-texto-oscuro)]">
                                  {comparacion.rangoArquetipoTexto}
                                </span>
                                {resumenArquetipoSug && (
                                  <span
                                    title={comparacion.arquetipoVsSugerido.detalle}
                                    className={`block text-[10px] ${
                                      comparacion.arquetipoVsSugerido.relacion ===
                                        'sugerido_mayor' ||
                                      comparacion.arquetipoVsSugerido.relacion ===
                                        'moneda_distinta'
                                        ? 'text-[var(--color-advertencia)]'
                                        : comparacion.arquetipoVsSugerido.relacion ===
                                              'sugerido_menor' ||
                                            comparacion.arquetipoVsSugerido.relacion ===
                                              'igual'
                                          ? 'text-[var(--color-exito)]'
                                          : 'text-[var(--color-texto-oscuro-suave)]'
                                    }`}
                                  >
                                    {resumenArquetipoSug}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-[var(--color-texto-oscuro-suave)]">—</span>
                            )}
                          </td>

                          <td className="py-2.5 px-3 align-top text-right min-w-[170px]">
                            {pricing.calculable &&
                            pricing.precioSugerido !== null ? (
                              <div className="space-y-0.5 text-right">
                                <span className="block font-mono font-semibold text-sm text-[var(--color-texto-oscuro)] tabular-nums whitespace-nowrap">
                                  {formatearMontoPricing(
                                    pricing.precioSugerido,
                                    pricing.monedaBase,
                                  )}
                                </span>
                                {pricing.origenCostoHora === 'estadistico' && (
                                  <span className="block text-[10px] font-medium text-[var(--color-tinta-acento)] whitespace-nowrap">
                                    Costo/h estadístico
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="space-y-0.5 text-right">
                                <span className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)]">
                                  {MENSAJE_FALTAN_DATOS_PRICING}
                                </span>
                                {pricing.faltantes.length > 0 && (
                                  <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)] leading-snug">
                                    Falta: {pricing.faltantes.join(', ')}.
                                  </span>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                            {pricing.montoAcordadoNum !== null ? (
                              <div>
                                <span>
                                  {formatearMontoPricing(
                                    pricing.montoAcordadoNum,
                                    pricing.monedaSesion,
                                  )}
                                </span>
                                {pricing.monedaDistinta && (
                                  <div className="font-sans text-[10px] text-[var(--color-advertencia)]">
                                    {pricing.monedaSesion}
                                  </div>
                                )}
                              </div>
                            ) : pricing.montoAcordadoRaw ? (
                              <span className="font-sans text-[var(--color-texto-oscuro-suave)]">
                                {pricing.montoAcordadoRaw}
                              </span>
                            ) : (
                              <span className="text-[var(--color-texto-oscuro-suave)]">—</span>
                            )}
                          </td>

                          <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                            {pricing.diferencia !== null ? (
                              <span
                                className={`font-semibold ${
                                  pricing.diferencia >= 0
                                    ? 'text-[var(--color-exito)]'
                                    : 'text-[var(--color-error)]'
                                }`}
                              >
                                {formatearDiferenciaPricing(
                                  pricing.diferencia,
                                  pricing.monedaBase,
                                )}
                              </span>
                            ) : pricing.monedaDistinta &&
                              pricing.calculable &&
                              pricing.montoAcordadoNum !== null ? (
                              <span className="font-sans text-[10px] text-[var(--color-advertencia)]">
                                Otra moneda
                              </span>
                            ) : (
                              <span className="text-[var(--color-texto-oscuro-suave)]">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {(items.length >= 500 || recetas.length >= 500) && (
              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                El catálogo de ítems o recetas alcanzó el límite de visualización de 500 registros; el material estimado se calcula con los registros cargados.
              </p>
            )}
          </div>
        )}

        {/* --- PESTAÑA ANÁLISIS DE MATERIAL (MAT.2) --- */}
        {tab === 'analisis-material' && analisisMaterial && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
              <div>
                <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                  Análisis de material: receta vs. consumo real
                </h3>
                <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
                  Compara el material esperado según las recetas con el promedio real registrado en sesiones <strong>Finalizadas</strong>. Ordenado por mayor % de desviación.
                </p>
              </div>
              <MetalBadge
                label={`${analisisMaterial.totalSesionesConMaterial} ${
                  analisisMaterial.totalSesionesConMaterial === 1
                    ? 'sesión analizada'
                    : 'sesiones analizadas'
                }`}
                tono={
                  analisisMaterial.totalSesionesConMaterial > 0
                    ? 'cobre'
                    : 'neutral'
                }
              />
            </div>

            {/* FIN.2 — Reinversión estimada y promedios reales vs receta */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="dinky-paper-inset p-3 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] space-y-1">
                <span className="block text-[10px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                  Reinversión estimada
                </span>
                <span className="font-mono text-lg font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                  {analisisMaterial.reinversionEstimadaPct}%
                </span>
                <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                  del ingreso a materiales
                </span>
              </div>

              <div className="dinky-paper-inset p-3 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] space-y-1">
                <span className="block text-[10px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                  Material real prom. / sesión
                </span>
                <span className="font-mono text-lg font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                  {analisisMaterial.totalSesionesConMaterial > 0
                    ? analisisMaterial.materialRealPromedioPorSesion
                    : '—'}
                </span>
                <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                  Receta:{' '}
                  {analisisMaterial.sesionesConRecetaAnalizadas > 0
                    ? analisisMaterial.materialRecetaPromedioPorSesion
                    : '—'}
                </span>
              </div>

              <div className="dinky-paper-inset p-3 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] space-y-1">
                <span className="block text-[10px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                  Dif. material real vs receta
                </span>
                <span
                  className={`font-mono text-lg font-semibold tabular-nums ${
                    analisisMaterial.sesionesConRecetaAnalizadas === 0
                      ? 'text-[var(--color-texto-oscuro-suave)]'
                      : analisisMaterial.diferenciaMaterialPromedio > 0
                        ? 'text-[var(--color-error)]'
                        : 'text-[var(--color-exito)]'
                  }`}
                >
                  {analisisMaterial.sesionesConRecetaAnalizadas > 0
                    ? `${analisisMaterial.diferenciaMaterialPromedio > 0 ? '+' : ''}${analisisMaterial.diferenciaMaterialPromedio}`
                    : '—'}
                </span>
                <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                  en {analisisMaterial.sesionesConRecetaAnalizadas} sesiones con receta
                </span>
              </div>

              <div className="dinky-paper-inset p-3 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] space-y-1">
                <span className="block text-[10px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                  Costo real prom. / sesión
                </span>
                <span className="font-mono text-lg font-semibold text-[var(--color-texto-oscuro)] tabular-nums">
                  {analisisMaterial.totalSesionesConMaterial > 0
                    ? formatearMontoPricing(
                        analisisMaterial.costoRealPromedioPorSesion,
                        parametrosGuardados?.Moneda_base,
                      )
                    : '—'}
                </span>
                <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                  Receta:{' '}
                  {analisisMaterial.sesionesConRecetaAnalizadas > 0
                    ? `${formatearMontoPricing(
                        analisisMaterial.costoRecetaPromedioPorSesion,
                        parametrosGuardados?.Moneda_base,
                      )} (${formatearDiferenciaPricing(
                        analisisMaterial.diferenciaCostoPromedio,
                        parametrosGuardados?.Moneda_base,
                      )})`
                    : '—'}
                </span>
              </div>
            </div>

            {analisisMaterial.alertasDesviacion.length > 0 && (
              <div className="space-y-2" role="alert">
                {analisisMaterial.alertasDesviacion.map((alerta) => (
                  <div
                    key={alerta.estilo}
                    className="p-3.5 rounded-[4px] border border-[var(--color-advertencia-media)] bg-[var(--color-advertencia-fondo)] text-xs text-[var(--color-advertencia)] flex items-start gap-2.5"
                  >
                    <AlertTriangle
                      className="w-4 h-4 text-[var(--color-advertencia-media)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span className="font-medium">
                      El estilo <strong>{alerta.estilo}</strong> usa un{' '}
                      <strong>
                        {Math.round(alerta.porcentajeDesviacion)}%
                      </strong>{' '}
                      más de material del que dice la receta. Considerar ajustar
                      la receta.
                    </span>
                  </div>
                ))}
              </div>
            )}

            {analisisMaterial.filasPorEstilo.length === 0 ? (
              <div className="dinky-paper-inset p-6 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 text-xs text-[var(--color-texto-oscuro-suave)]">
                Aún no hay recetas ni sesiones finalizadas con material
                registrado. Cuando configures recetas y guardes el «Material
                usado» en sesiones finalizadas, verás el análisis aquí.
              </div>
            ) : (
              <div className="overflow-x-auto border border-[var(--color-texto-oscuro)]/15 rounded-[4px]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[var(--color-papel-claro)] border-b border-[var(--color-texto-oscuro)]/15 text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                      <th className="py-2.5 px-3">Estilo</th>
                      <th className="py-2.5 px-3 text-right">Sesiones</th>
                      <th className="py-2.5 px-3 text-right">
                        Material esperado (receta)
                      </th>
                      <th className="py-2.5 px-3 text-right">
                        Material real (promedio)
                      </th>
                      <th className="py-2.5 px-3 text-right">
                        Diferencia (real − esperado)
                      </th>
                      <th className="py-2.5 px-3 text-right">% desviación</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-texto-oscuro)]/10 bg-white">
                    {analisisMaterial.filasPorEstilo.map((fila) => (
                      <tr
                        key={fila.estilo}
                        className={
                          fila.superaUmbral20 ? 'bg-[var(--color-advertencia-fondo)]/60' : undefined
                        }
                      >
                        <td className="py-2.5 px-3 font-semibold text-[var(--color-texto-oscuro)]">
                          {fila.estilo}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--color-texto-oscuro-suave)]">
                          {fila.sesionesAnalizadas}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--color-texto-oscuro)]">
                          {fila.esperadoTotal}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--color-texto-oscuro)]">
                          {fila.sesionesAnalizadas > 0
                            ? fila.realPromedioTotal
                            : '—'}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono tabular-nums font-medium ${
                            fila.sesionesAnalizadas === 0
                              ? 'text-[var(--color-texto-oscuro-suave)]'
                              : fila.diferencia > 0
                                ? 'text-[var(--color-error)]'
                                : fila.diferencia < 0
                                  ? 'text-[var(--color-exito)]'
                                  : 'text-[var(--color-texto-oscuro)]'
                          }`}
                        >
                          {fila.sesionesAnalizadas > 0
                            ? `${fila.diferencia > 0 ? '+' : ''}${fila.diferencia}`
                            : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {fila.sesionesAnalizadas > 0 ? (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-[4px] font-semibold ${
                                fila.superaUmbral20
                                  ? 'bg-[var(--color-advertencia-fondo)] text-[var(--color-advertencia)] border border-[var(--color-advertencia-media)]/50'
                                  : fila.porcentajeDesviacion > 0
                                    ? 'text-[var(--color-error)]'
                                    : 'text-[var(--color-exito)]'
                              }`}
                            >
                              {fila.porcentajeDesviacion > 0 ? '+' : ''}
                              {fila.porcentajeDesviacion}%
                            </span>
                          ) : (
                            <span className="text-[var(--color-texto-oscuro-suave)]">{TONO_DINKY.sinDatos}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
              Nota: Los totales de la tabla suman cantidades numéricas de los ítems de cada receta/sesión sin convertir entre unidades distintas (ml, Unidad, Par, Caja). Úsalo como señal de desviación para revisar las recetas ítem por ítem.
            </p>

            {/* Resumen mensual de material usado */}
            <div className="pt-4 border-t border-[var(--color-texto-oscuro)]/15 space-y-3">
              <div>
                <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                  Total de material usado por mes
                </h4>
                <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] mt-0.5">
                  Útil para comparar el consumo real mensual contra tus compras registradas.
                </p>
              </div>

              {analisisMaterial.resumenMensual.length === 0 ? (
                <div className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 text-xs text-[var(--color-texto-oscuro-suave)]">
                  No hay consumo mensual registrado en sesiones finalizadas todavía.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {analisisMaterial.resumenMensual.map((m) => (
                    <div
                      key={m.mes}
                      className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/10 pb-2">
                        <span className="font-mono text-sm font-semibold text-[var(--color-texto-oscuro)]">
                          {m.mes}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                            {m.sesionesFinalizadas}{' '}
                            {m.sesionesFinalizadas === 1 ? 'sesión' : 'sesiones'}
                          </span>
                          <MetalBadge
                            label={`Total: ${m.totalCantidad}`}
                            tono="cobre"
                          />
                        </div>
                      </div>
                      <ul className="space-y-1 text-xs">
                        {m.porItem.map((it) => (
                          <li
                            key={it.itemId}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-[var(--color-texto-oscuro)] truncate">
                              {it.nombre}
                            </span>
                            <span className="font-mono tabular-nums text-[var(--color-texto-oscuro-suave)] whitespace-nowrap">
                              {it.cantidadTotal} {it.unidad}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* --- PESTAÑA PARÁMETROS (INV.5) --- */}
        {tab === 'parametros' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                  Valores base de referencia del estudio guardados en el registro único{' '}
                  <span className="font-mono text-[var(--color-texto-oscuro)]">parametros/dinky</span>.
                  Se consultan al abrir esta pestaña.
                </p>
              </div>

              <DinkyMotionButton
                type="button"
                disabled={cargandoParam || guardandoParam}
                onClick={() => void cargarParametros()}
                className="self-start sm:self-auto px-3.5 py-2 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 transition-colors"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${cargandoParam ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                {cargandoParam ? TONO_DINKY.cargando : 'Recargar'}
              </DinkyMotionButton>
            </div>

            {errorParam && (
              <div
                role="alert"
                className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] flex items-center gap-2 text-xs text-[var(--color-error)]"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{errorParam}</span>
              </div>
            )}

            {paramExisteEnDb === false && !cargandoParam && (
              <div
                role="note"
                className="p-3.5 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] flex items-start gap-2.5 text-xs text-[var(--color-advertencia)]"
              >
                <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Aún no hay parámetros guardados en Firestore. Se muestran valores sugeridos iniciales; pulsa{' '}
                  <strong>Guardar parámetros</strong> para crear la configuración del estudio.
                </span>
              </div>
            )}

            {paramExisteEnDb === null && errorParam ? (
              <div className="dinky-paper-inset p-5 border border-[var(--color-texto-oscuro)]/15 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[var(--color-texto-oscuro-suave)]">
                <span>
                  No pudimos leer los parámetros actuales. Reintenta antes de editar para evitar sobrescribir valores guardados.
                </span>
                <DinkyMotionButton
                  type="button"
                  disabled={cargandoParam}
                  onClick={() => void cargarParametros()}
                  className="self-start sm:self-auto px-3.5 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reintentar
                </DinkyMotionButton>
              </div>
            ) : paramExisteEnDb === null ? (
              <div className="dinky-paper-inset p-5 border border-[var(--color-texto-oscuro)]/15 space-y-4 animate-pulse">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div key={n} className="space-y-2">
                      <div className="h-3 w-32 bg-[var(--color-texto-oscuro)]/10 rounded" />
                      <div className="h-9 w-full bg-[var(--color-texto-oscuro)]/10 rounded" />
                    </div>
                  ))}
                </div>
                <div className="h-16 w-full bg-[var(--color-texto-oscuro)]/10 rounded" />
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleGuardarParametros(e)}
                className="dinky-paper-inset p-4 sm:p-5 border border-[var(--color-texto-oscuro)]/15 space-y-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label
                      htmlFor="inv-param-costo-hora"
                      className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                    >
                      Costo por hora ({paramMoneda}) *
                    </label>
                    <input
                      id="inv-param-costo-hora"
                      type="number"
                      step="any"
                      min="0"
                      max={BLUEPRINT_LIMITS.parametros.maxCostoHora}
                      required
                      disabled={cargandoParam || guardandoParam}
                      value={paramCostoHora}
                      onChange={(e) => setParamCostoHora(e.target.value)}
                      placeholder="Ej. 40"
                      className="dinky-input-paper w-full px-3 py-2 text-sm tabular-nums"
                    />
                    <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      Costo base por hora de trabajo del tatuador.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="inv-param-margen"
                      className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                    >
                      Margen de seguridad (%) *
                    </label>
                    <input
                      id="inv-param-margen"
                      type="number"
                      step="any"
                      min="0"
                      max={BLUEPRINT_LIMITS.parametros.maxMargenSeguridad}
                      required
                      disabled={cargandoParam || guardandoParam}
                      value={paramMargen}
                      onChange={(e) => setParamMargen(e.target.value)}
                      placeholder="Ej. 15"
                      className="dinky-input-paper w-full px-3 py-2 text-sm tabular-nums"
                    />
                    <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      Porcentaje de respaldo para imprevistos o variaciones (ej. 15).
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="inv-param-moneda"
                      className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                    >
                      Moneda base *
                    </label>
                    <select
                      id="inv-param-moneda"
                      disabled={cargandoParam || guardandoParam}
                      value={paramMoneda}
                      onChange={(e) =>
                        setParamMoneda(e.target.value as MonedaBaseParametros)
                      }
                      className="dinky-input-paper w-full px-3 py-2 text-sm"
                    >
                      {MONEDAS_BASE_PARAMETROS.map((moneda) => (
                        <option key={moneda} value={moneda}>
                          {moneda}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      Divisa de referencia principal del estudio.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="inv-param-tasa-bcv"
                      className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                    >
                      Tasa BCV (manual) *
                    </label>
                    <input
                      id="inv-param-tasa-bcv"
                      type="number"
                      step="any"
                      min="0"
                      max={BLUEPRINT_LIMITS.parametros.maxTasaBcv}
                      required
                      disabled={cargandoParam || guardandoParam}
                      value={paramTasaBcv}
                      onChange={(e) => setParamTasaBcv(e.target.value)}
                      placeholder="Ej. 52.45"
                      className="dinky-input-paper w-full px-3 py-2 text-sm tabular-nums"
                    />
                    <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      Tasa BCV actual editable manualmente (Bs por USD).
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="inv-param-horas-sesion"
                      className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                    >
                      Horas por sesión estándar *
                    </label>
                    <input
                      id="inv-param-horas-sesion"
                      type="number"
                      step="any"
                      min="0.1"
                      max={BLUEPRINT_LIMITS.parametros.maxHorasSesion}
                      required
                      disabled={cargandoParam || guardandoParam}
                      value={paramHorasSesion}
                      onChange={(e) => setParamHorasSesion(e.target.value)}
                      placeholder="Ej. 2"
                      className="dinky-input-paper w-full px-3 py-2 text-sm tabular-nums"
                    />
                    <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      Duración estimada en horas para una sesión estándar (ej. 2).
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="inv-param-codigo-pais"
                      className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                    >
                      Código de país por defecto (teléfonos)
                    </label>
                    <select
                      id="inv-param-codigo-pais"
                      disabled={cargandoParam || guardandoParam}
                      value={paramCodigoPais}
                      onChange={(e) => setParamCodigoPais(e.target.value)}
                      className="dinky-input-paper w-full px-3 py-2 text-sm"
                    >
                      {PAISES_TELEFONO.map((pais) => (
                        <option key={pais.iso} value={pais.iso}>
                          {pais.nombre} ({pais.prefijo})
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      Se aplica al normalizar y formatear números sin prefijo internacional.
                    </p>
                  </div>
                </div>

                {/* FIN.2 — Modelo de negocio, máquina, alquiler, margen y reinversión */}
                <div className="pt-4 border-t border-[var(--color-texto-oscuro)]/15 space-y-3">
                  <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                    Costes, margen y reinversión (FIN.2)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label
                        htmlFor="inv-param-modelo-negocio"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                      >
                        Modelo de negocio
                      </label>
                      <select
                        id="inv-param-modelo-negocio"
                        disabled={cargandoParam || guardandoParam}
                        value={paramModeloNegocio}
                        onChange={(e) =>
                          setParamModeloNegocio(e.target.value as ModeloNegocio)
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm"
                      >
                        {MODELOS_NEGOCIO.map((m) => (
                          <option key={m} value={m}>
                            {m === 'independiente' ? 'Independiente' : 'Estudio'}
                          </option>
                        ))}
                      </select>
                      <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                        En modo Estudio se suma el alquiler de espacio si aplica.
                      </p>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="inv-param-tipo-maquina"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                      >
                        Tipo de máquina
                      </label>
                      <select
                        id="inv-param-tipo-maquina"
                        disabled={cargandoParam || guardandoParam}
                        value={paramTipoMaquina}
                        onChange={(e) =>
                          setParamTipoMaquina(e.target.value as TipoMaquina)
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm"
                      >
                        {TIPOS_MAQUINA.map((tm) => (
                          <option key={tm} value={tm}>
                            {tm.charAt(0).toUpperCase() + tm.slice(1)}
                          </option>
                        ))}
                      </select>
                      <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                        Referencia operativa del equipo principal.
                      </p>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="inv-param-margen-ganancia"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                      >
                        Margen de ganancia estándar (%)
                      </label>
                      <input
                        id="inv-param-margen-ganancia"
                        type="number"
                        step="any"
                        min="0"
                        max={BLUEPRINT_LIMITS.parametros.maxMargenGanancia}
                        disabled={cargandoParam || guardandoParam}
                        value={paramMargenGanancia}
                        onChange={(e) => setParamMargenGanancia(e.target.value)}
                        placeholder="Ej. 30"
                        className="dinky-input-paper w-full px-3 py-2 text-sm tabular-nums"
                      />
                      <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                        Aplicado sobre (costo hora × horas + material).
                      </p>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="inv-param-reinversion"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                      >
                        Reinversión de materiales (%)
                      </label>
                      <input
                        id="inv-param-reinversion"
                        type="number"
                        step="any"
                        min="0"
                        max={BLUEPRINT_LIMITS.parametros.maxReinversionMateriales}
                        disabled={cargandoParam || guardandoParam}
                        value={paramReinversion}
                        onChange={(e) => setParamReinversion(e.target.value)}
                        placeholder="Ej. 15"
                        className="dinky-input-paper w-full px-3 py-2 text-sm tabular-nums"
                      />
                      <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                        % destinado a reposición de materiales (ej. 15).
                      </p>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="inv-param-alquiler-espacio"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                      >
                        Alquiler de espacio
                      </label>
                      <select
                        id="inv-param-alquiler-espacio"
                        disabled={cargandoParam || guardandoParam}
                        value={paramAlquilerEspacio}
                        onChange={(e) =>
                          setParamAlquilerEspacio(
                            e.target.value as AlquilerEspacioTipo,
                          )
                        }
                        className="dinky-input-paper w-full px-3 py-2 text-sm"
                      >
                        {ALQUILER_ESPACIO_OPCIONES.map((op) => (
                          <option key={op} value={op}>
                            {op === 'no'
                              ? 'No aplica'
                              : op === 'por_dia'
                                ? 'Por día'
                                : op === 'por_cliente'
                                  ? 'Por cliente'
                                  : 'Porcentaje (%)'}
                          </option>
                        ))}
                      </select>
                      <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                        Se calcula automáticamente cuando el modelo es Estudio.
                      </p>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="inv-param-alquiler-monto"
                        className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                      >
                        {paramAlquilerEspacio === 'porcentaje'
                          ? 'Porcentaje de alquiler (%)'
                          : `Monto de alquiler (${paramMoneda})`}
                      </label>
                      <input
                        id="inv-param-alquiler-monto"
                        type="number"
                        step="any"
                        min="0"
                        max={BLUEPRINT_LIMITS.parametros.maxAlquilerMonto}
                        disabled={
                          cargandoParam ||
                          guardandoParam ||
                          paramAlquilerEspacio === 'no'
                        }
                        value={paramAlquilerMonto}
                        onChange={(e) => setParamAlquilerMonto(e.target.value)}
                        placeholder="Ej. 20"
                        className="dinky-input-paper w-full px-3 py-2 text-sm tabular-nums disabled:opacity-60"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="inv-param-notas"
                      className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                    >
                      Notas (opcional)
                    </label>
                    <span className="text-[11px] font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums">
                      {paramNotas.length}/{BLUEPRINT_LIMITS.parametros.Notas}
                    </span>
                  </div>
                  <textarea
                    id="inv-param-notas"
                    rows={2}
                    maxLength={BLUEPRINT_LIMITS.parametros.Notas}
                    disabled={cargandoParam || guardandoParam}
                    value={paramNotas}
                    onChange={(e) => setParamNotas(e.target.value)}
                    placeholder="Ej. Criterios internos de actualización o referencia de fecha de tasa..."
                    className="dinky-input-paper w-full px-3 py-2 text-sm resize-y"
                  />
                </div>

                <div className="pt-4 border-t border-[var(--color-texto-oscuro)]/15 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="text-[11px] text-[var(--color-texto-oscuro-suave)] space-y-0.5">
                    {paramActualizadoEn ? (
                      <p>
                        Última actualización:{' '}
                        <span className="font-mono text-[var(--color-texto-oscuro)]">
                          {formatearFechaHoraCorta(paramActualizadoEn)}
                        </span>
                        {paramActualizadoPor ? (
                          <>
                            {' '}
                            por{' '}
                            <span className="font-mono text-[var(--color-texto-oscuro)]">
                              {paramActualizadoPor}
                            </span>
                          </>
                        ) : null}
                      </p>
                    ) : (
                      <p>Sin registro guardado todavía.</p>
                    )}
                    <p>
                      Estos parámetros no modifican automáticamente presupuestos, sesiones ni cálculos previos.
                    </p>
                  </div>

                  <DinkyMotionButton
                    type="submit"
                    disabled={cargandoParam || guardandoParam}
                    className="self-start sm:self-auto px-5 py-2.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-60 transition-colors"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    {guardandoParam ? 'Guardando...' : 'Guardar parámetros'}
                  </DinkyMotionButton>
                </div>
              </form>
            )}

            <CostosOperativosCard
              sesiones={sesiones}
              items={items}
              recetas={recetas}
              horasEstandar={
                Number.isFinite(Number(paramHorasSesion)) && Number(paramHorasSesion) > 0
                  ? Number(paramHorasSesion)
                  : (parametrosGuardados?.Horas_sesion_estandar ?? 2)
              }
              configActual={costosOperativos}
              existeEnDb={costosOperativosExiste}
              onGuardado={(guardado) => {
                setCostosOperativos(guardado);
                setCostosOperativosExiste(true);
              }}
            />
          </div>
        )}
      </section>

      {/* --- MODAL ÍTEM --- */}
      {modalItemAbierto && (
        <div
          className="fixed inset-0 z-50 bg-[var(--color-fondo-oscuro)]/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => {
            if (!guardandoItem) setModalItemAbierto(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-item-titulo"
            className="dinky-paper-sheet w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
              <h3
                id="modal-item-titulo"
                className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
              >
                {itemEditando ? 'Editar ítem' : 'Nuevo ítem'}
              </h3>
              <button
                type="button"
                disabled={guardandoItem}
                onClick={() => setModalItemAbierto(false)}
                aria-label="Cerrar modal"
                className="p-1 text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] rounded disabled:opacity-50"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {errorItem && (
              <div
                role="alert"
                className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]"
              >
                {errorItem}
              </div>
            )}

            <form onSubmit={(e) => void handleGuardarItem(e)} className="space-y-4">
              {(itemCategoria === 'Aguja' ||
                itemCategoria === 'Cartucho' ||
                itemCategoria === 'Maquinaria') && (
                <SelectorAgujaTipPreset
                  categoriaActual={itemCategoria}
                  notasActuales={itemNotas}
                  onAplicarPreset={({ nombre, categoria, unidadSugerida, notas }) => {
                    setItemNombre(nombre);
                    setItemCategoria(categoria);
                    if (unidadSugerida && !itemEditando) {
                      setItemUnidad(unidadSugerida);
                    }
                    setItemNotas(notas);
                  }}
                />
              )}

              <div className="space-y-1">
                <label
                  htmlFor="inv-item-nombre"
                  className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                >
                  Nombre *
                </label>
                <input
                  id="inv-item-nombre"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.inventarioItem.Nombre}
                  value={itemNombre}
                  onChange={(e) => setItemNombre(e.target.value)}
                  placeholder="Ej. Tinta negra Dynamic Triple Black"
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="inv-item-categoria"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                  >
                    Categoría *
                  </label>
                  <select
                    id="inv-item-categoria"
                    value={itemCategoria}
                    onChange={(e) =>
                      setItemCategoria(e.target.value as CategoriaItemInventario)
                    }
                    className="dinky-input-paper w-full px-3 py-2 text-sm"
                  >
                    {CATEGORIAS_ITEM_INVENTARIO.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="inv-item-tipo"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                  >
                    Tipo *
                  </label>
                  <select
                    id="inv-item-tipo"
                    value={itemTipo}
                    onChange={(e) =>
                      setItemTipo(e.target.value as TipoItemInventario)
                    }
                    className="dinky-input-paper w-full px-3 py-2 text-sm"
                  >
                    {TIPOS_ITEM_INVENTARIO.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="inv-item-unidad"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                  >
                    Unidad *
                  </label>
                  <select
                    id="inv-item-unidad"
                    value={itemUnidad}
                    onChange={(e) =>
                      setItemUnidad(e.target.value as UnidadInventario)
                    }
                    className="dinky-input-paper w-full px-3 py-2 text-sm"
                  >
                    {UNIDADES_INVENTARIO.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {itemTipo === 'Equipo' && (
                <p className="text-[11px] text-[var(--color-advertencia)] bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)]/50 rounded-[4px] px-3 py-1.5">
                  Los ítems de tipo <strong>Equipo</strong> son reutilizables y no se descuentan automáticamente al finalizar una sesión.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="inv-item-stock"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                  >
                    Stock actual *
                  </label>
                  <input
                    id="inv-item-stock"
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={itemStockActual}
                    onChange={(e) => setItemStockActual(e.target.value)}
                    className="dinky-input-paper w-full px-3 py-2 text-sm font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="inv-item-minimo"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                  >
                    Stock mínimo *
                  </label>
                  <input
                    id="inv-item-minimo"
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={itemStockMinimo}
                    onChange={(e) => setItemStockMinimo(e.target.value)}
                    className="dinky-input-paper w-full px-3 py-2 text-sm font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="inv-item-precio"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                  >
                    Precio unitario (USD) *
                  </label>
                  <input
                    id="inv-item-precio"
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={itemPrecio}
                    onChange={(e) => setItemPrecio(e.target.value)}
                    className="dinky-input-paper w-full px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              {itemEditando && (
                <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/15 rounded-[4px] px-3 py-2">
                  Para conservar el historial, te recomendamos registrar cambios de stock desde la pestaña &ldquo;Movimientos&rdquo;.
                </p>
              )}

              <div className="space-y-1">
                <label
                  htmlFor="inv-item-proveedor"
                  className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                >
                  Proveedor (opcional)
                </label>
                <select
                  id="inv-item-proveedor"
                  value={itemProveedor}
                  onChange={(e) => setItemProveedor(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Sin proveedor</option>
                  {itemProveedor && !mapaProveedores.has(itemProveedor) && (
                    <option value={itemProveedor}>
                      {itemProveedor} (no encontrado en catálogo)
                    </option>
                  )}
                  {proveedores.map((prov) => (
                    <option key={prov.ID_proveedor} value={prov.ID_proveedor}>
                      {prov.Nombre}
                    </option>
                  ))}
                </select>
                {proveedores.length === 0 && (
                  <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                    Aún no hay proveedores cargados. Puedes crearlos en la pestaña &ldquo;Proveedores&rdquo;.
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="inv-item-notas"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                  >
                    Notas (opcional)
                  </label>
                  <span className="text-[11px] font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums">
                    {itemNotas.length}/{BLUEPRINT_LIMITS.inventarioItem.Notas}
                  </span>
                </div>
                <textarea
                  id="inv-item-notas"
                  rows={2}
                  maxLength={BLUEPRINT_LIMITS.inventarioItem.Notas}
                  value={itemNotas}
                  onChange={(e) => setItemNotas(e.target.value)}
                  placeholder="Presentación, marca preferida o observaciones..."
                  className="dinky-input-paper w-full px-3 py-2 text-sm resize-y"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--color-texto-oscuro)]/15">
                <button
                  type="button"
                  disabled={guardandoItem}
                  onClick={() => setModalItemAbierto(false)}
                  className="px-4 py-2 text-xs font-medium text-[var(--color-texto-oscuro)] border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-papel-claro)] rounded-[4px] disabled:opacity-50"
                >
                  Cancelar
                </button>
                <DinkyMotionButton
                  type="submit"
                  disabled={guardandoItem}
                  className="px-4 py-2 text-xs font-medium bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] rounded-[4px] disabled:opacity-60"
                >
                  {guardandoItem
                    ? 'Guardando...'
                    : itemEditando
                      ? 'Guardar cambios'
                      : 'Crear ítem'}
                </DinkyMotionButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL RECETA --- */}
      {modalRecetaAbierto && (
        <div
          className="fixed inset-0 z-50 bg-[var(--color-fondo-oscuro)]/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => {
            if (!guardandoReceta) setModalRecetaAbierto(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-receta-titulo"
            className="dinky-paper-sheet w-full max-w-md max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
              <h3
                id="modal-receta-titulo"
                className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
              >
                {recetaEditando ? 'Editar receta' : 'Nueva receta'}
              </h3>
              <button
                type="button"
                disabled={guardandoReceta}
                onClick={() => setModalRecetaAbierto(false)}
                aria-label="Cerrar modal"
                className="p-1 text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] rounded disabled:opacity-50"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {items.length === 0 && !recetaEditando && (
              <div className="p-3 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] text-xs text-[var(--color-advertencia)]">
                Primero debes crear al menos un ítem en la pestaña &ldquo;Items&rdquo; para poder agregar una receta.
              </div>
            )}

            {errorReceta && (
              <div
                role="alert"
                className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]"
              >
                {errorReceta}
              </div>
            )}

            <form
              onSubmit={(e) => void handleGuardarReceta(e)}
              className="space-y-4"
            >
              <div className="space-y-1">
                <label
                  htmlFor="inv-receta-estilo"
                  className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                >
                  Estilo *
                </label>
                <select
                  id="inv-receta-estilo"
                  value={recetaEstiloSelect}
                  onChange={(e) => setRecetaEstiloSelect(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  {ESTILOS_RECETA_OPCIONES.map((est) => (
                    <option key={est} value={est}>
                      {est}
                    </option>
                  ))}
                </select>
              </div>

              {recetaEstiloSelect === ESTILO_SESION_OTRO && (
                <div className="space-y-1">
                  <label
                    htmlFor="inv-receta-estilo-otro"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                  >
                    Especificar estilo *
                  </label>
                  <input
                    id="inv-receta-estilo-otro"
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.receta.Estilo}
                    value={recetaEstiloOtro}
                    onChange={(e) => setRecetaEstiloOtro(e.target.value)}
                    placeholder="Ej. Microrealismo"
                    className="dinky-input-paper w-full px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label
                  htmlFor="inv-receta-item"
                  className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                >
                  Ítem *
                </label>
                <select
                  id="inv-receta-item"
                  required
                  value={recetaItemId}
                  disabled={items.length === 0 && !recetaItemFaltante}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setRecetaItemId(nextId);
                    if (!recetaEditando) {
                      const found = mapaItems.get(nextId);
                      if (found) setRecetaUnidad(found.Unidad);
                    }
                  }}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  {recetaItemFaltante && (
                    <option value={recetaItemId}>
                      Ítem eliminado ({recetaItemId})
                    </option>
                  )}
                  {items.map((it) => (
                    <option key={it.ID_item} value={it.ID_item}>
                      {it.Nombre} ({it.Unidad})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="inv-receta-cantidad"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                  >
                    Cantidad necesaria *
                  </label>
                  <input
                    id="inv-receta-cantidad"
                    type="number"
                    step="any"
                    min="0.0001"
                    required
                    value={recetaCantidad}
                    onChange={(e) => setRecetaCantidad(e.target.value)}
                    className="dinky-input-paper w-full px-3 py-2 text-sm font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="inv-receta-unidad"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                  >
                    Unidad *
                  </label>
                  <input
                    id="inv-receta-unidad"
                    type="text"
                    required
                    list="inv-receta-unidades-list"
                    maxLength={BLUEPRINT_LIMITS.receta.Unidad}
                    value={recetaUnidad}
                    onChange={(e) => setRecetaUnidad(e.target.value)}
                    placeholder="Ej. Unidad, ml, Par..."
                    className="dinky-input-paper w-full px-3 py-2 text-sm"
                  />
                  <datalist id="inv-receta-unidades-list">
                    {UNIDADES_INVENTARIO.map((u) => (
                      <option key={u} value={u} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--color-texto-oscuro)]/15">
                <button
                  type="button"
                  disabled={guardandoReceta}
                  onClick={() => setModalRecetaAbierto(false)}
                  className="px-4 py-2 text-xs font-medium text-[var(--color-texto-oscuro)] border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-papel-claro)] rounded-[4px] disabled:opacity-50"
                >
                  Cancelar
                </button>
                <DinkyMotionButton
                  type="submit"
                  disabled={
                    guardandoReceta || (items.length === 0 && !recetaEditando)
                  }
                  className="px-4 py-2 text-xs font-medium bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] rounded-[4px] disabled:opacity-60"
                >
                  {guardandoReceta
                    ? 'Guardando...'
                    : recetaEditando
                      ? 'Guardar cambios'
                      : 'Guardar receta'}
                </DinkyMotionButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL MOVIMIENTO --- */}
      {modalMovAbierto && (
        <div
          className="fixed inset-0 z-50 bg-[var(--color-fondo-oscuro)]/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => {
            if (!guardandoMov) setModalMovAbierto(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-mov-titulo"
            className="dinky-paper-sheet w-full max-w-md max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
              <h3
                id="modal-mov-titulo"
                className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
              >
                Nuevo movimiento
              </h3>
              <button
                type="button"
                disabled={guardandoMov}
                onClick={() => setModalMovAbierto(false)}
                aria-label="Cerrar modal"
                className="p-1 text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] rounded disabled:opacity-50"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {items.length === 0 && (
              <div className="p-3 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] text-xs text-[var(--color-advertencia)]">
                Primero debes crear al menos un ítem en la pestaña &ldquo;Items&rdquo; para registrar movimientos.
              </div>
            )}

            {errorMov && (
              <div
                role="alert"
                className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]"
              >
                {errorMov}
              </div>
            )}

            <form
              onSubmit={(e) => void handleRegistrarMovimiento(e)}
              className="space-y-4"
            >
              <div className="space-y-1">
                <label
                  htmlFor="inv-mov-item"
                  className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                >
                  Ítem *
                </label>
                <select
                  id="inv-mov-item"
                  required
                  value={movItemId}
                  disabled={items.length === 0}
                  onChange={(e) => setMovItemId(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  {items.map((it) => (
                    <option key={it.ID_item} value={it.ID_item}>
                      {it.Nombre} — Stock: {formatearCantidad(it.Stock_actual)}{' '}
                      {it.Unidad}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="inv-mov-tipo"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                  >
                    Tipo *
                  </label>
                  <select
                    id="inv-mov-tipo"
                    value={movTipo}
                    onChange={(e) =>
                      setMovTipo(e.target.value as TipoMovimientoInventario)
                    }
                    className="dinky-input-paper w-full px-3 py-2 text-sm"
                  >
                    {TIPOS_MOVIMIENTO_INVENTARIO.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="inv-mov-cantidad"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                  >
                    {movTipo === 'Ajuste' ? 'Nuevo stock total *' : 'Cantidad *'}
                  </label>
                  <input
                    id="inv-mov-cantidad"
                    type="number"
                    step="any"
                    min={movTipo === 'Ajuste' ? '0' : '0.0001'}
                    required
                    value={movCantidad}
                    onChange={(e) => setMovCantidad(e.target.value)}
                    placeholder={
                      movTipo === 'Ajuste' && itemSeleccionadoMov
                        ? String(itemSeleccionadoMov.Stock_actual)
                        : '0'
                    }
                    className="dinky-input-paper w-full px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              {itemSeleccionadoMov && (
                <div
                  className={`text-[11px] rounded-[4px] px-3 py-2 border ${
                    vistaPreviaStockMov !== null && vistaPreviaStockMov < 0
                      ? 'bg-[var(--color-error-fondo)] border-[var(--color-error-borde)] text-[var(--color-error)]'
                      : 'bg-[var(--color-papel-claro)] border-[var(--color-texto-oscuro)]/15 text-[var(--color-texto-oscuro-suave)]'
                  }`}
                >
                  <span>
                    Stock actual:{' '}
                    <strong className="font-mono text-[var(--color-texto-oscuro)]">
                      {formatearCantidad(itemSeleccionadoMov.Stock_actual)}{' '}
                      {itemSeleccionadoMov.Unidad}
                    </strong>
                    .
                  </span>{' '}
                  {movTipo === 'Ajuste' ? (
                    <span>
                      Este ajuste reemplaza el stock actual por el nuevo total indicado.
                    </span>
                  ) : vistaPreviaStockMov !== null ? (
                    vistaPreviaStockMov < 0 ? (
                      <span className="font-semibold">
                        La salida supera el stock disponible.
                      </span>
                    ) : (
                      <span>
                        Stock resultante:{' '}
                        <strong className="font-mono text-[var(--color-texto-oscuro)]">
                          {formatearCantidad(vistaPreviaStockMov)}{' '}
                          {itemSeleccionadoMov.Unidad}
                        </strong>
                        .
                      </span>
                    )
                  ) : null}
                </div>
              )}

              <div className="space-y-1">
                <label
                  htmlFor="inv-mov-motivo"
                  className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                >
                  Motivo *
                </label>
                <input
                  id="inv-mov-motivo"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.movimiento.Motivo}
                  value={movMotivo}
                  onChange={(e) => setMovMotivo(e.target.value)}
                  placeholder={
                    movTipo === 'Entrada'
                      ? 'Ej. Compra a proveedor'
                      : movTipo === 'Salida'
                        ? 'Ej. Consumo en sesión'
                        : 'Ej. Corrección por conteo físico'
                  }
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inv-mov-sesion"
                  className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                >
                  Sesión (opcional)
                </label>
                <select
                  id="inv-mov-sesion"
                  value={movSesionId}
                  onChange={(e) => setMovSesionId(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Sin sesión asociada</option>
                  {sesionesOrdenadas.map((s) => (
                    <option key={s.ID_sesion} value={s.ID_sesion}>
                      {s.ID_sesion} — {s.Fecha_sesión || 'Sin fecha'} —{' '}
                      {s.Zona || s.Arquetipo || 'Sin detalle'} ({s.Estado})
                    </option>
                  ))}
                </select>
              </div>

              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                El stock del ítem se actualiza automáticamente al guardar. Los movimientos no se pueden editar después de registrarse.
              </p>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--color-texto-oscuro)]/15">
                <button
                  type="button"
                  disabled={guardandoMov}
                  onClick={() => setModalMovAbierto(false)}
                  className="px-4 py-2 text-xs font-medium text-[var(--color-texto-oscuro)] border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-papel-claro)] rounded-[4px] disabled:opacity-50"
                >
                  Cancelar
                </button>
                <DinkyMotionButton
                  type="submit"
                  disabled={
                    guardandoMov ||
                    items.length === 0 ||
                    (vistaPreviaStockMov !== null && vistaPreviaStockMov < 0)
                  }
                  className="px-4 py-2 text-xs font-medium bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] rounded-[4px] disabled:opacity-60"
                >
                  {guardandoMov ? 'Registrando...' : 'Registrar movimiento'}
                </DinkyMotionButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL PROVEEDOR (INV.4) --- */}
      {modalProvAbierto && (
        <div
          className="fixed inset-0 z-50 bg-[var(--color-fondo-oscuro)]/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => {
            if (!guardandoProv) setModalProvAbierto(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-prov-titulo"
            className="dinky-paper-sheet w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
              <h3
                id="modal-prov-titulo"
                className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
              >
                {provEditando ? 'Editar proveedor' : 'Nuevo proveedor'}
              </h3>
              <button
                type="button"
                disabled={guardandoProv}
                onClick={() => setModalProvAbierto(false)}
                aria-label="Cerrar modal"
                className="p-1 text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] rounded disabled:opacity-50"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {errorProv && (
              <div
                role="alert"
                className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]"
              >
                {errorProv}
              </div>
            )}

            <form
              onSubmit={(e) => void handleGuardarProveedor(e)}
              className="space-y-4"
            >
              <div className="space-y-1">
                <label
                  htmlFor="inv-prov-nombre"
                  className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                >
                  Nombre *
                </label>
                <input
                  id="inv-prov-nombre"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.proveedor.Nombre}
                  value={provNombre}
                  onChange={(e) => setProvNombre(e.target.value)}
                  placeholder="Ej. Distribuidora Ink Supply"
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inv-prov-contacto"
                  className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                >
                  Contacto
                </label>
                <input
                  id="inv-prov-contacto"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.proveedor.Contacto}
                  value={provContacto}
                  onChange={(e) => setProvContacto(e.target.value)}
                  placeholder="Nombre de la persona de contacto"
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="inv-prov-telefono"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                  >
                    Teléfono
                  </label>
                  <TelefonoInput
                    id="inv-prov-telefono"
                    value={provTelefono}
                    codigoPais={codigoPaisEfectivo}
                    onChange={setProvTelefono}
                    maxLength={BLUEPRINT_LIMITS.proveedor['Teléfono']}
                    inputClassName="px-3 py-2 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="inv-prov-correo"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                  >
                    Correo
                  </label>
                  <input
                    id="inv-prov-correo"
                    type="email"
                    maxLength={BLUEPRINT_LIMITS.proveedor.Correo}
                    value={provCorreo}
                    onChange={(e) => setProvCorreo(e.target.value)}
                    placeholder="ventas@proveedor.com"
                    className="dinky-input-paper w-full px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inv-prov-direccion"
                  className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                >
                  Dirección (opcional)
                </label>
                <input
                  id="inv-prov-direccion"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.proveedor['Dirección']}
                  value={provDireccion}
                  onChange={(e) => setProvDireccion(e.target.value)}
                  placeholder="Ciudad, sector o dirección"
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inv-prov-notas"
                  className="block text-xs font-medium text-[var(--color-texto-oscuro)]"
                >
                  Notas (opcional)
                </label>
                <textarea
                  id="inv-prov-notas"
                  rows={3}
                  maxLength={BLUEPRINT_LIMITS.proveedor.Notas}
                  value={provNotas}
                  onChange={(e) => setProvNotas(e.target.value)}
                  placeholder="Horarios, tiempos de entrega, condiciones o enlaces"
                  className="dinky-input-paper w-full px-3 py-2 text-sm resize-y"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--color-texto-oscuro)]/15">
                <button
                  type="button"
                  disabled={guardandoProv}
                  onClick={() => setModalProvAbierto(false)}
                  className="px-4 py-2 text-xs font-medium text-[var(--color-texto-oscuro)] border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-papel-claro)] rounded-[4px] disabled:opacity-50"
                >
                  Cancelar
                </button>
                <DinkyMotionButton
                  type="submit"
                  disabled={guardandoProv}
                  className="px-4 py-2 text-xs font-medium bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] rounded-[4px] disabled:opacity-60"
                >
                  {guardandoProv
                    ? 'Guardando...'
                    : provEditando
                      ? 'Guardar cambios'
                      : 'Crear proveedor'}
                </DinkyMotionButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL CONFIRMAR ELIMINACIÓN --- */}
      {confirmEliminar && esDueno && (
        <div
          className="fixed inset-0 z-50 bg-[var(--color-fondo-oscuro)]/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => {
            if (!eliminando) {
              setConfirmEliminar(null);
              setErrorEliminar(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-eliminar-inv-titulo"
            className="dinky-paper-sheet w-full max-w-sm p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h3
                id="modal-eliminar-inv-titulo"
                className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
              >
                {confirmEliminar.titulo}
              </h3>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                {confirmEliminar.detalle}
              </p>
            </div>

            {errorEliminar && (
              <div
                role="alert"
                className="p-2.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]"
              >
                {errorEliminar}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--color-texto-oscuro)]/15">
              <button
                type="button"
                disabled={eliminando}
                onClick={() => {
                  setConfirmEliminar(null);
                  setErrorEliminar(null);
                }}
                className="px-3.5 py-1.5 text-xs font-medium text-[var(--color-texto-oscuro)] border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-papel-claro)] rounded-[4px] disabled:opacity-50"
              >
                Cancelar
              </button>
              <DinkyMotionButton
                type="button"
                disabled={eliminando}
                onClick={() => void handleConfirmarEliminar()}
                className="px-3.5 py-1.5 text-xs font-medium bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-white rounded-[4px] disabled:opacity-60"
              >
                {eliminando ? 'Eliminando...' : 'Eliminar'}
              </DinkyMotionButton>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL CONFIRMAR RESTAURAR CATÁLOGO ESTÁNDAR (INV.10) --- */}
      {confirmRestaurarCatalogo && esDueno && (
        <div
          className="fixed inset-0 z-50 bg-[var(--color-fondo-oscuro)]/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => {
            if (!restaurandoCatalogo) setConfirmRestaurarCatalogo(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-restaurar-catalogo-titulo"
            className="dinky-paper-sheet w-full max-w-sm p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h3
                id="modal-restaurar-catalogo-titulo"
                className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
              >
                Restaurar catálogo estándar
              </h3>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                Esto reemplazará los ítems actuales por el catálogo estándar. ¿Continuar?
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--color-texto-oscuro)]/15">
              <button
                type="button"
                disabled={restaurandoCatalogo}
                onClick={() => setConfirmRestaurarCatalogo(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-[var(--color-texto-oscuro)] border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-papel-claro)] rounded-[4px] disabled:opacity-50"
              >
                Cancelar
              </button>
              <DinkyMotionButton
                type="button"
                disabled={restaurandoCatalogo}
                onClick={() => void handleConfirmarRestaurarCatalogo()}
                className="px-3.5 py-1.5 text-xs font-medium bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-white rounded-[4px] disabled:opacity-60"
              >
                {restaurandoCatalogo ? 'Restaurando...' : 'Restaurar'}
              </DinkyMotionButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
