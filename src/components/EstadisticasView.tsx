import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Lightbulb,
  Receipt,
  RefreshCw,
  TrendingUp,
  X,
} from 'lucide-react';
import { normalizarCorreo } from '../engine/archetypeEngine';
import { formatHora } from '../utils/formatoRegional';
import { useTranslation } from '../i18n';
import {
  obtenerCapturasInvitadosUnaVez,
  obtenerDatosParaEstadisticas,
  obtenerItemsInventarioUnaVez,
  obtenerMovimientosInventarioUnaVez,
  obtenerRecetasInventarioUnaVez,
  obtenerTurnosTrabajo,
} from '../services/dinkyDb';
import {
  type CapturaInvitado,
  Cliente,
  type InventarioItem,
  type MovimientoInventario,
  RANGOS_PRESUPUESTO_OPCIONES,
  type RecetaInventario,
  Sesion,
  type TurnoTrabajo,
} from '../types/dinky';
import {
  calcularMonitoreoOrigen,
  calcularPromediosTrabajo,
} from '../utils/monitoreoOrigen';
import {
  calcularCierresMensuales,
  formatearPorcentajeMargen,
  LIMITE_MOVIMIENTOS_CIERRES,
  MENSAJE_SIN_DATOS_CIERRES,
  type ReporteCierresMensuales,
} from '../utils/estadisticasCierres';
import {
  construirCsvReportesEstadisticas,
  hayDatosParaExportarReportes,
  MENSAJE_SIN_DATOS_EXPORTAR_CSV,
} from '../utils/estadisticasCsv';
import {
  ARQUETIPOS_TENDENCIAS,
  calcularTendenciasMensuales,
  type FilaMatrizMensual,
  MAX_SESIONES_TENDENCIAS,
  MENSAJE_TENDENCIAS_INSUFICIENTES,
  type NombreArquetipoTendencia,
  type ReporteTendenciasMensuales,
} from '../utils/estadisticasTendencias';
import { formatearMontoPricing } from '../utils/inventarioPricing';
import { obtenerRecomendacionesArquetipo } from '../utils/narrativaRitual';
import { obtenerAnalisisPresupuestoDeSesion } from '../utils/presupuestoAnalisis';
import { BinderClip, DinkyMotionButton, MetalBadge } from './DinkyMotifs';

interface EstadisticasViewProps {
  onIrASesiones: () => void;
}

const SEIS_ARQUETIPOS = ARQUETIPOS_TENDENCIAS;

type NombreArquetipo = NombreArquetipoTendencia;

const COLOR_ARQUETIPO_SVG: Record<NombreArquetipoTendencia, string> = {
  Estructuralista: '#181818',
  Alquimista: '#9E2A2B',
  Centinela: '#B45309',
  Nómada: '#2F6B5E',
  Ancla: '#4A5D7A',
  Observador: '#9A7B56',
};

const CLASE_SWATCH_ARQUETIPO: Record<NombreArquetipoTendencia, string> = {
  Estructuralista: 'bg-[var(--color-texto-oscuro)]',
  Alquimista: 'bg-[var(--color-acento-secundario)]',
  Centinela: 'bg-[var(--color-advertencia)]',
  Nómada: 'bg-[var(--color-exito-oscuro)]',
  Ancla: 'bg-[var(--color-info)]',
  Observador: 'bg-[var(--color-tinta-acento-claro)]',
};

const LIMITE_FILAS_TABLA_TENDENCIAS = 10;

interface ConteoItem {
  etiqueta: string;
  cantidad: number;
  porcentaje: number;
}

interface PresupuestoArquetipoRow {
  arquetipo: NombreArquetipo;
  sesiones: number;
  presupuestoPromedio: number | null;
  montoAcordadoPromedio: number | null;
  sesionesConMonto: number;
}

function parsearMontoNumerico(texto: string | undefined | null): number | null {
  const limpio = (texto ?? '').trim();
  if (!limpio) return null;
  const coincidencias = limpio.match(/\d+(?:[.,]\d+)?/g);
  if (!coincidencias || coincidencias.length === 0) return null;
  const numeros = coincidencias
    .map((n) => Number(n.replace(',', '.')))
    .filter((n) => Number.isFinite(n) && n >= 0);
  if (numeros.length === 0) return null;
  if (numeros.length === 1) return numeros[0];
  const min = Math.min(...numeros);
  const max = Math.max(...numeros);
  return (min + max) / 2;
}

function formatearUsd(valor: number | null): string {
  if (valor === null || !Number.isFinite(valor)) return '—';
  const redondeado = Math.round(valor * 100) / 100;
  return Number.isInteger(redondeado)
    ? `$${redondeado}`
    : `$${redondeado.toFixed(2)}`;
}

interface RecomendacionPortafolioItem {
  clave: 'arquetipos' | 'estilos' | 'zonas' | 'presupuesto';
  categoria: string;
  texto: string;
}

function capitalizarZona(texto: string): string {
  const limpio = texto.trim().replace(/\s+/g, ' ');
  if (!limpio) return '';
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}

function formatearListaEs(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} y ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
}

export const EstadisticasView: React.FC<EstadisticasViewProps> = ({
  onIrASesiones,
}) => {
  const { regionLocale } = useTranslation();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [sesiones, setSesiones] = useState<Sesion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [calculadoEn, setCalculadoEn] = useState<Date | null>(null);
  const [itemsInv, setItemsInv] = useState<InventarioItem[]>([]);
  const [recetasInv, setRecetasInv] = useState<RecetaInventario[]>([]);
  const [movimientosInv, setMovimientosInv] = useState<MovimientoInventario[]>([]);
  const [capturasInv, setCapturasInv] = useState<CapturaInvitado[]>([]);
  const [turnosTrabajo, setTurnosTrabajo] = useState<TurnoTrabajo[]>([]);
  const [errorInventarioCierres, setErrorInventarioCierres] = useState<
    string | null
  >(null);
  const [verTodosEstilosTend, setVerTodosEstilosTend] = useState(false);
  const [verTodasZonasTend, setVerTodasZonasTend] = useState(false);
  const [estadoCsv, setEstadoCsv] = useState<{
    tipo: 'ok' | 'aviso';
    texto: string;
  } | null>(null);
  const cargaReqIdRef = useRef(0);

  const cargarEstadisticas = useCallback(async () => {
    const reqId = ++cargaReqIdRef.current;
    setCargando(true);
    setError(null);
    setErrorInventarioCierres(null);
    setEstadoCsv(null);
    try {
      const [resBase, resInv, resCapturas, resTurnos] = await Promise.allSettled([
        obtenerDatosParaEstadisticas(),
        Promise.all([
          obtenerItemsInventarioUnaVez(),
          obtenerRecetasInventarioUnaVez(),
          obtenerMovimientosInventarioUnaVez(LIMITE_MOVIMIENTOS_CIERRES),
        ]),
        obtenerCapturasInvitadosUnaVez({ esDueno: true, artistaUid: '' }),
        obtenerTurnosTrabajo({ esDueno: true, artistaUid: '' }),
      ]);
      if (reqId !== cargaReqIdRef.current) return;

      if (resBase.status === 'rejected') {
        throw resBase.reason;
      }

      setClientes(resBase.value.clientes);
      setSesiones(resBase.value.sesiones);
      setCapturasInv(resCapturas.status === 'fulfilled' ? resCapturas.value : []);
      setTurnosTrabajo(resTurnos.status === 'fulfilled' ? resTurnos.value : []);

      if (resInv.status === 'fulfilled') {
        const [items, recetas, movimientos] = resInv.value;
        setItemsInv(items);
        setRecetasInv(recetas);
        setMovimientosInv(movimientos);
      } else {
        setItemsInv([]);
        setRecetasInv([]);
        setMovimientosInv([]);
        setErrorInventarioCierres(
          'No se pudieron cargar ítems, recetas o movimientos de inventario; los gastos de cierres podrían mostrarse incompletos.',
        );
      }

      setCalculadoEn(new Date());
    } catch (err) {
      if (reqId !== cargaReqIdRef.current) return;
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar los datos de estadísticas.',
      );
    } finally {
      if (reqId === cargaReqIdRef.current) {
        setCargando(false);
      }
    }
  }, []);

  useEffect(() => {
    void cargarEstadisticas();
    return () => {
      cargaReqIdRef.current += 1;
    };
  }, [cargarEstadisticas]);

  const metricas = useMemo(() => {
    const totalClientes = clientes.length;
    const totalSesiones = sesiones.length;
    let sesionesPendientes = 0;
    let sesionesConfirmadas = 0;

    for (const s of sesiones) {
      if (s.Estado === 'Pendiente') sesionesPendientes += 1;
      if (s.Estado === 'Confirmada') sesionesConfirmadas += 1;
    }

    // 1) Distribución de arquetipos por cliente (toma el arquetipo definido más reciente de cada cliente)
    const sesionesOrdenadas = [...sesiones].sort((a, b) => {
      const fechaCmp = (b.Fecha_sesión || '').localeCompare(a.Fecha_sesión || '');
      if (fechaCmp !== 0) return fechaCmp;
      return (b.ID_sesion || '').localeCompare(a.ID_sesion || '');
    });

    const clientePorCorreo = new Map<string, string>();
    const clienteNotasPorId = new Map<string, string>();
    for (const c of clientes) {
      if (c.ID_cliente && c.Notas) {
        clienteNotasPorId.set(c.ID_cliente, c.Notas);
      }
      if (c.Correo) {
        clientePorCorreo.set(normalizarCorreo(c.Correo), c.ID_cliente);
      }
    }

    const arquetipoPorCliente = new Map<string, NombreArquetipo>();
    for (const s of sesionesOrdenadas) {
      const arq = (s.Arquetipo || '').trim();
      if (!SEIS_ARQUETIPOS.includes(arq as NombreArquetipo)) continue;
      const claveCliente =
        (s.Cliente_ID || '').trim() ||
        clientePorCorreo.get(normalizarCorreo(s.Correo_cliente || '')) ||
        normalizarCorreo(s.Correo_cliente || '');
      if (!claveCliente || arquetipoPorCliente.has(claveCliente)) continue;
      arquetipoPorCliente.set(claveCliente, arq as NombreArquetipo);
    }

    const conteoArquetipos = new Map<NombreArquetipo, number>();
    for (const arq of SEIS_ARQUETIPOS) {
      conteoArquetipos.set(arq, 0);
    }
    for (const arq of arquetipoPorCliente.values()) {
      conteoArquetipos.set(arq, (conteoArquetipos.get(arq) ?? 0) + 1);
    }

    const clientesConArquetipo = arquetipoPorCliente.size;
    const clientesSinArquetipo = Math.max(0, totalClientes - clientesConArquetipo);
    const maxClientesArquetipo = Math.max(
      1,
      ...Array.from(conteoArquetipos.values()),
    );

    const distribucionArquetipos = SEIS_ARQUETIPOS.map((arq) => {
      const cantidad = conteoArquetipos.get(arq) ?? 0;
      return {
        arquetipo: arq,
        cantidad,
        porcentaje:
          clientesConArquetipo > 0
            ? Math.round((cantidad / clientesConArquetipo) * 100)
            : 0,
        alturaPct: Math.round((cantidad / maxClientesArquetipo) * 100),
      };
    });

    // 2) Estilos recomendados más pedidos en las sesiones
    const mapaEstilos = new Map<string, number>();
    let totalConEstilo = 0;
    for (const s of sesiones) {
      const estilo = (s.Estilo_recomendado || '').trim();
      if (!estilo) continue;
      totalConEstilo += 1;
      mapaEstilos.set(estilo, (mapaEstilos.get(estilo) ?? 0) + 1);
    }
    const estilosMasPedidos: ConteoItem[] = Array.from(mapaEstilos.entries())
      .map(([etiqueta, cantidad]) => ({
        etiqueta,
        cantidad,
        porcentaje:
          totalConEstilo > 0 ? Math.round((cantidad / totalConEstilo) * 100) : 0,
      }))
      .sort(
        (a, b) =>
          b.cantidad - a.cantidad || a.etiqueta.localeCompare(b.etiqueta, 'es'),
      );

    // 3) Zonas más tatuadas en las sesiones
    const mapaZonas = new Map<
      string,
      { etiqueta: string; cantidad: number }
    >();
    let totalConZona = 0;
    for (const s of sesiones) {
      const zonasSesion =
        Array.isArray(s.Piezas) && s.Piezas.length > 0
          ? s.Piezas.map((p) => p.Zona || '').filter(Boolean)
          : [s.Zona || ''];
      for (const zRaw of zonasSesion) {
        const zonaLimpia = capitalizarZona(zRaw);
        if (!zonaLimpia) continue;
        totalConZona += 1;
        const clave = zonaLimpia.toLowerCase();
        const previo = mapaZonas.get(clave);
        if (previo) {
          previo.cantidad += 1;
        } else {
          mapaZonas.set(clave, { etiqueta: zonaLimpia, cantidad: 1 });
        }
      }
    }
    const zonasMasTatuadas: ConteoItem[] = Array.from(mapaZonas.values())
      .map(({ etiqueta, cantidad }) => ({
        etiqueta,
        cantidad,
        porcentaje:
          totalConZona > 0 ? Math.round((cantidad / totalConZona) * 100) : 0,
      }))
      .sort(
        (a, b) =>
          b.cantidad - a.cantidad || a.etiqueta.localeCompare(b.etiqueta, 'es'),
      );

    // 4) Presupuesto promedio por arquetipo
    const acumPresupuesto = new Map<
      NombreArquetipo,
      {
        sesiones: number;
        sumaPresupuesto: number;
        cuentaPresupuesto: number;
        sumaMontoAcordado: number;
        cuentaMontoAcordado: number;
      }
    >();
    for (const arq of SEIS_ARQUETIPOS) {
      acumPresupuesto.set(arq, {
        sesiones: 0,
        sumaPresupuesto: 0,
        cuentaPresupuesto: 0,
        sumaMontoAcordado: 0,
        cuentaMontoAcordado: 0,
      });
    }

    for (const s of sesiones) {
      const arq = (s.Arquetipo || '').trim() as NombreArquetipo;
      const bucket = acumPresupuesto.get(arq);
      if (!bucket) continue;
      bucket.sesiones += 1;

      const presupuestoNum = parsearMontoNumerico(s.Presupuesto_estimado);
      if (presupuestoNum !== null) {
        bucket.sumaPresupuesto += presupuestoNum;
        bucket.cuentaPresupuesto += 1;
      }

      const montoAcordadoNum = parsearMontoNumerico(s.Monto_acordado);
      if (montoAcordadoNum !== null) {
        bucket.sumaMontoAcordado += montoAcordadoNum;
        bucket.cuentaMontoAcordado += 1;
      }
    }

    const presupuestoPorArquetipo: PresupuestoArquetipoRow[] = SEIS_ARQUETIPOS.map(
      (arq) => {
        const b = acumPresupuesto.get(arq)!;
        return {
          arquetipo: arq,
          sesiones: b.sesiones,
          presupuestoPromedio:
            b.cuentaPresupuesto > 0
              ? b.sumaPresupuesto / b.cuentaPresupuesto
              : null,
          montoAcordadoPromedio:
            b.cuentaMontoAcordado > 0
              ? b.sumaMontoAcordado / b.cuentaMontoAcordado
              : null,
          sesionesConMonto: b.cuentaMontoAcordado,
        };
      },
    );

    // 5) Rango de presupuesto del cliente más frecuente (última sesión con presupuesto por cliente)
    const presupuestoPorCliente = new Map<string, string>();
    for (const s of sesionesOrdenadas) {
      const claveCliente =
        (s.Cliente_ID || '').trim() ||
        clientePorCorreo.get(normalizarCorreo(s.Correo_cliente || '')) ||
        normalizarCorreo(s.Correo_cliente || '');
      if (!claveCliente || presupuestoPorCliente.has(claveCliente)) continue;
      let rango = (s.Presupuesto_cliente || '').trim();
      if (!rango) {
        const analisis = obtenerAnalisisPresupuestoDeSesion({
          analisisPresupuesto: s.Analisis_presupuesto,
          presupuestoCliente: s.Presupuesto_cliente,
          notasCliente: clienteNotasPorId.get(claveCliente),
        });
        rango = (analisis?.presupuestoCliente || '').trim();
      }
      if (rango) {
        presupuestoPorCliente.set(claveCliente, rango);
      }
    }

    const clientesConPresupuesto = presupuestoPorCliente.size;
    const mapaPresupuestos = new Map<string, number>();
    for (const rango of presupuestoPorCliente.values()) {
      mapaPresupuestos.set(rango, (mapaPresupuestos.get(rango) ?? 0) + 1);
    }
    const ordenRangos = new Map<string, number>(
      RANGOS_PRESUPUESTO_OPCIONES.map((r, i) => [r, i]),
    );
    const presupuestosMasFrecuentes: ConteoItem[] = Array.from(
      mapaPresupuestos.entries(),
    )
      .map(([etiqueta, cantidad]) => ({
        etiqueta,
        cantidad,
        porcentaje:
          clientesConPresupuesto > 0
            ? Math.round((cantidad / clientesConPresupuesto) * 100)
            : 0,
      }))
      .sort((a, b) => {
        if (b.cantidad !== a.cantidad) return b.cantidad - a.cantidad;
        const oa = ordenRangos.get(a.etiqueta) ?? Number.MAX_SAFE_INTEGER;
        const ob = ordenRangos.get(b.etiqueta) ?? Number.MAX_SAFE_INTEGER;
        if (oa !== ob) return oa - ob;
        return a.etiqueta.localeCompare(b.etiqueta, 'es');
      });

    // 6) Recomendaciones de portafolio calculadas con el corte actual (al abrir o recalcular)
    const recomendacionesPortafolio: RecomendacionPortafolioItem[] = [];

    const topArquetipos = [...distribucionArquetipos]
      .filter((a) => a.cantidad > 0)
      .sort(
        (a, b) =>
          b.cantidad - a.cantidad ||
          a.arquetipo.localeCompare(b.arquetipo, 'es'),
      )
      .slice(0, 2);
    if (topArquetipos.length > 0) {
      const nombresArq = formatearListaEs(topArquetipos.map((a) => a.arquetipo));
      const estilosAsoc = Array.from(
        new Set(
          topArquetipos
            .map(
              (a) =>
                obtenerRecomendacionesArquetipo({ arquetipo: a.arquetipo })?.estilo ||
                '',
            )
            .filter(Boolean),
        ),
      );
      if (estilosAsoc.length > 0) {
        recomendacionesPortafolio.push({
          clave: 'arquetipos',
          categoria: 'Arquetipos',
          texto: `Tus arquetipos más frecuentes son ${nombresArq}. Tu portafolio debería tener más piezas de ${formatearListaEs(estilosAsoc)}.`,
        });
      }
    }

    const topEstilos = estilosMasPedidos.slice(0, 2);
    if (topEstilos.length > 0) {
      const nombresEstilos = formatearListaEs(topEstilos.map((e) => e.etiqueta));
      recomendacionesPortafolio.push({
        clave: 'estilos',
        categoria: 'Estilos',
        texto: `Tus estilos más pedidos son ${nombresEstilos}. Si no tienes piezas de ${nombresEstilos} en tu portafolio, estás perdiendo clientes.`,
      });
    }

    const topZonas = zonasMasTatuadas.slice(0, 2);
    if (topZonas.length > 0) {
      const nombresZonas = formatearListaEs(topZonas.map((z) => z.etiqueta));
      recomendacionesPortafolio.push({
        clave: 'zonas',
        categoria: 'Zonas',
        texto: `Tus zonas más tatuadas son ${nombresZonas}. Muestra más piezas de ${nombresZonas} en tu portafolio.`,
      });
    }

    const topPresupuesto = presupuestosMasFrecuentes[0];
    if (topPresupuesto && clientesConPresupuesto > 0) {
      recomendacionesPortafolio.push({
        clave: 'presupuesto',
        categoria: 'Presupuesto',
        texto: `El ${topPresupuesto.porcentaje}% de tus clientes tiene presupuesto ${topPresupuesto.etiqueta}. Tu portafolio debería tener piezas en ese rango.`,
      });
    }

    return {
      totalClientes,
      totalSesiones,
      sesionesPendientes,
      sesionesConfirmadas,
      clientesConArquetipo,
      clientesSinArquetipo,
      distribucionArquetipos,
      estilosMasPedidos,
      totalConEstilo,
      zonasMasTatuadas,
      totalConZona,
      presupuestoPorArquetipo,
      recomendacionesPortafolio,
      clientesConPresupuesto,
    };
  }, [clientes, sesiones]);

  // REP.1 — Tendencias de los últimos 6 meses (calculadas solo con el corte al abrir / recalcular)
  const tendencias: ReporteTendenciasMensuales = useMemo(
    () =>
      calcularTendenciasMensuales(
        sesiones,
        clientes,
        calculadoEn ?? new Date(),
      ),
    [sesiones, clientes, calculadoEn],
  );

  // REP.2 — Cierres mensuales (últimos 6 meses, calculados con el corte actual)
  const cierres: ReporteCierresMensuales = useMemo(
    () =>
      calcularCierresMensuales({
        sesiones,
        items: itemsInv,
        recetas: recetasInv,
        movimientos: movimientosInv,
        fechaReferencia: calculadoEn ?? new Date(),
      }),
    [sesiones, itemsInv, recetasInv, movimientosInv, calculadoEn],
  );

  // Monitoreo separado: Enlace de invitación vs. Presencial + promedios por tiempo trabajado
  const monitoreoOrigen = useMemo(
    () => calcularMonitoreoOrigen({ sesiones, capturas: capturasInv }),
    [sesiones, capturasInv],
  );

  const promediosTrabajo = useMemo(
    () =>
      calcularPromediosTrabajo({
        turnos: turnosTrabajo,
        monitoreo: monitoreoOrigen,
      }),
    [turnosTrabajo, monitoreoOrigen],
  );

  const handleExportarReportesCsv = useCallback(() => {
    if (!hayDatosParaExportarReportes(tendencias, cierres)) {
      setEstadoCsv({ tipo: 'aviso', texto: MENSAJE_SIN_DATOS_EXPORTAR_CSV });
      return;
    }
    try {
      const { contenido, nombreArchivo } = construirCsvReportesEstadisticas({
        tendencias,
        cierres,
        fechaGeneracion: new Date(),
        notaInventarioIncompleto: errorInventarioCierres,
      });
      const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = nombreArchivo;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setEstadoCsv({
        tipo: 'ok',
        texto: `Reportes exportados en ${nombreArchivo}.`,
      });
    } catch {
      setEstadoCsv({
        tipo: 'aviso',
        texto: 'No se pudo generar el archivo CSV en este navegador.',
      });
    }
  }, [tendencias, cierres, errorInventarioCierres]);

  if (cargando) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="dinky-paper-sheet p-5 h-24 animate-pulse"
            >
              <div className="h-3 w-24 bg-[var(--color-papel-borde)] rounded mb-3" />
              <div className="h-7 w-14 bg-[var(--color-papel-borde)] rounded" />
            </div>
          ))}
        </div>
        <div className="dinky-paper-sheet p-6 h-72 animate-pulse">
          <div className="h-4 w-48 bg-[var(--color-papel-borde)] rounded mb-6" />
          <div className="h-44 bg-[var(--color-papel-claro)] rounded" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="dinky-paper-sheet p-6 h-60 animate-pulse" />
          <div className="dinky-paper-sheet p-6 h-60 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dinky-paper-sheet border-[var(--color-error-borde)] p-8 text-center space-y-4">
        <BinderClip />
        <p className="text-sm text-[var(--color-error)]">{error}</p>
        <DinkyMotionButton
          type="button"
          onClick={() => void cargarEstadisticas()}
          className="px-4 py-2 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          Reintentar
        </DinkyMotionButton>
      </div>
    );
  }

  const bloqueRecomendacionesPortafolio = (
    <section className="dinky-paper-sheet">
      <BinderClip align="right" />
      <div className="px-6 py-4 border-b border-[var(--color-texto-oscuro)]/15 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <Lightbulb
            className="w-4 h-4 text-[var(--color-acento-secundario)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              Recomendaciones de portafolio
            </h2>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
              Sugerencias calculadas al abrir Estadísticas a partir del corte actual
            </p>
          </div>
        </div>
        {metricas.clientesConPresupuesto > 0 && (
          <span className="text-[11px] text-[var(--color-texto-oscuro-suave)] tabular-nums shrink-0">
            Presupuesto: {metricas.clientesConPresupuesto}{' '}
            {metricas.clientesConPresupuesto === 1 ? 'cliente' : 'clientes'} con rango
          </span>
        )}
      </div>

      {metricas.recomendacionesPortafolio.length === 0 ? (
        <div className="p-6 text-sm text-[var(--color-texto-oscuro-suave)]">
          Aún no hay suficientes datos para generar recomendaciones de portafolio.
        </div>
      ) : (
        <ul className="divide-y divide-[var(--color-texto-oscuro)]/12">
          {metricas.recomendacionesPortafolio.map((rec) => (
            <li
              key={rec.clave}
              className="px-6 py-4 flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-4"
            >
              <span className="text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-acento-secundario)] sm:w-28 shrink-0">
                {rec.categoria}
              </span>
              <p className="text-sm text-[var(--color-texto-oscuro)] leading-relaxed">
                {rec.texto}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  const renderTablaFrecuenciaMensual = (opts: {
    filas: FilaMatrizMensual[];
    totalesPorMes: number[];
    totalGeneral: number;
    columnaNombre: string;
    mensajeVacio: string;
    mostrarTodas: boolean;
    onToggleTodas: () => void;
    etiquetaToggle: string;
  }) => {
    if (opts.filas.length === 0) {
      return (
        <p className="text-xs text-[var(--color-texto-oscuro-suave)] py-3">{opts.mensajeVacio}</p>
      );
    }
    const hayMas = opts.filas.length > LIMITE_FILAS_TABLA_TENDENCIAS;
    const visibles =
      hayMas && !opts.mostrarTodas
        ? opts.filas.slice(0, LIMITE_FILAS_TABLA_TENDENCIAS)
        : opts.filas;
    return (
      <div className="space-y-2">
        <div className="overflow-x-auto border border-[var(--color-texto-oscuro)]/12 rounded-[4px] bg-white/70">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)] text-[11px] font-medium text-[var(--color-texto-oscuro-suave)]">
                <th className="py-2 px-3 min-w-[160px]">{opts.columnaNombre}</th>
                {tendencias.meses.map((m) => (
                  <th
                    key={m.clave}
                    className="py-2 px-2.5 text-right whitespace-nowrap font-mono"
                  >
                    {m.etiquetaCorta}
                  </th>
                ))}
                <th className="py-2 px-3 text-right whitespace-nowrap font-semibold text-[var(--color-texto-oscuro)]">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-texto-oscuro)]/10">
              {visibles.map((fila) => (
                <tr
                  key={fila.clave}
                  className="hover:bg-[var(--color-papel-claro)]/55 transition-colors"
                >
                  <td className="py-2 px-3 font-medium text-[var(--color-texto-oscuro)]">
                    {fila.etiqueta}
                  </td>
                  {fila.conteos.map((valor, idx) => (
                    <td
                      key={tendencias.meses[idx].clave}
                      className={`py-2 px-2.5 text-right font-mono tabular-nums ${
                        valor > 0 ? 'text-[var(--color-texto-oscuro)]' : 'text-[var(--color-texto-oscuro-suave)]/55'
                      }`}
                    >
                      {valor > 0 ? valor : '0'}
                    </td>
                  ))}
                  <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-[var(--color-texto-oscuro)]">
                    {fila.total}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)]/70 font-semibold text-[var(--color-texto-oscuro)]">
                <td className="py-2 px-3">Total</td>
                {opts.totalesPorMes.map((valor, idx) => (
                  <td
                    key={tendencias.meses[idx].clave}
                    className="py-2 px-2.5 text-right font-mono tabular-nums"
                  >
                    {valor}
                  </td>
                ))}
                <td className="py-2 px-3 text-right font-mono tabular-nums">
                  {opts.totalGeneral}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        {hayMas && (
          <button
            type="button"
            onClick={opts.onToggleTodas}
            className="text-xs font-medium text-[var(--color-acento-secundario)] hover:underline"
          >
            {opts.mostrarTodas
              ? `Mostrar solo los ${LIMITE_FILAS_TABLA_TENDENCIAS} principales`
              : `${opts.etiquetaToggle} (${opts.filas.length})`}
          </button>
        )}
      </div>
    );
  };

  const bloqueTendencias = (() => {
    // Geometría SVG — Gráfico de barras apiladas de arquetipos
    const maxArqMes = Math.max(1, ...tendencias.totalArquetiposPorMes);
    const svgW = 620;
    const barH = 210;
    const padL = 36;
    const padR = 16;
    const padT = 22;
    const padB = 34;
    const plotW = svgW - padL - padR;
    const plotH = barH - padT - padB;
    const slotW = plotW / tendencias.meses.length;
    const anchoBarra = Math.min(48, Math.round(slotW * 0.56));
    const ticksArq = Array.from(
      new Set([0, Math.ceil(maxArqMes / 2), maxArqMes]),
    ).sort((a, b) => a - b);

    // Geometría SVG — Gráfico de línea de presupuesto promedio
    const lineH = 210;
    const lPadL = 52;
    const lPadR = 24;
    const lPadT = 26;
    const lPadB = 34;
    const lPlotW = svgW - lPadL - lPadR;
    const lPlotH = lineH - lPadT - lPadB;
    const valoresPres = tendencias.presupuestoPorMes
      .map((p) => p.promedioUsd)
      .filter((v): v is number => v !== null && Number.isFinite(v));
    const maxPresRaw = valoresPres.length > 0 ? Math.max(...valoresPres) : 100;
    const techoPres = Math.max(10, Math.ceil(maxPresRaw / 10) * 10);
    const ticksPres = [0, Math.round(techoPres / 2), techoPres];
    const puntosPresSvg = tendencias.presupuestoPorMes.map((p, idx) => {
      const cx =
        lPadL +
        (tendencias.meses.length > 1
          ? (idx / (tendencias.meses.length - 1)) * lPlotW
          : lPlotW / 2);
      const cy =
        p.promedioUsd !== null
          ? lPadT + lPlotH - (p.promedioUsd / techoPres) * lPlotH
          : null;
      return { ...p, cx, cy, idx };
    });
    const segmentosLinea: Array<{
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      conSalto: boolean;
    }> = [];
    let puntoPrevio: { cx: number; cy: number; idx: number } | null = null;
    for (const pt of puntosPresSvg) {
      if (pt.cy === null) continue;
      if (puntoPrevio !== null) {
        segmentosLinea.push({
          x1: puntoPrevio.cx,
          y1: puntoPrevio.cy,
          x2: pt.cx,
          y2: pt.cy,
          conSalto: pt.idx - puntoPrevio.idx > 1,
        });
      }
      puntoPrevio = { cx: pt.cx, cy: pt.cy, idx: pt.idx };
    }

    return (
      <section
        id="tendencias"
        aria-labelledby="titulo-tendencias"
        className="dinky-paper-sheet"
      >
        <BinderClip />
        <div className="px-6 py-4 border-b border-[var(--color-texto-oscuro)]/15 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <TrendingUp
              className="w-4 h-4 text-[var(--color-acento-secundario)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <h2
                id="titulo-tendencias"
                className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
              >
                Tendencias
              </h2>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
                Evolución de los últimos 6 meses ({tendencias.rangoEtiqueta}) · calculado al abrir Estadísticas (hasta {MAX_SESIONES_TENDENCIAS} sesiones más recientes)
              </p>
            </div>
          </div>
          <span className="text-[11px] text-[var(--color-texto-oscuro-suave)] tabular-nums shrink-0">
            {tendencias.mesesConDatos} de 6 meses con datos ·{' '}
            {tendencias.sesionesEnVentana}{' '}
            {tendencias.sesionesEnVentana === 1 ? 'sesión' : 'sesiones'}
          </span>
        </div>

        {tendencias.datosInsuficientes ? (
          <div className="p-8 text-center space-y-1.5">
            <p className="text-sm font-medium text-[var(--color-texto-oscuro)]">
              {MENSAJE_TENDENCIAS_INSUFICIENTES}
            </p>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
              Se necesitan sesiones registradas en al menos 2 meses distintos dentro de los últimos 6 meses ({tendencias.rangoEtiqueta}).
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--color-texto-oscuro)]/15">
            {/* 1. Arquetipos por mes */}
            <div className="p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5">
                <div>
                  <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                    Arquetipos por mes
                  </h3>
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                    Distribución mensual de sesiones con arquetipo definido (últimos 6 meses)
                  </p>
                </div>
                <span className="text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums shrink-0">
                  {tendencias.totalArquetipos}{' '}
                  {tendencias.totalArquetipos === 1 ? 'sesión' : 'sesiones'}
                </span>
              </div>

              {tendencias.totalArquetipos === 0 ? (
                <p className="text-xs text-[var(--color-texto-oscuro-suave)] py-2">
                  No hay sesiones con arquetipo definido en los últimos 6 meses.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[var(--color-texto-oscuro-suave)]">
                    {ARQUETIPOS_TENDENCIAS.map((arq) => (
                      <span key={arq} className="inline-flex items-center gap-1.5">
                        <span
                          className={`w-2.5 h-2.5 rounded-[2px] shrink-0 ${CLASE_SWATCH_ARQUETIPO[arq]}`}
                          aria-hidden="true"
                        />
                        <span>{arq}</span>
                      </span>
                    ))}
                  </div>

                  <div className="overflow-x-auto rounded-[4px] border border-[var(--color-texto-oscuro)]/12 bg-[var(--color-papel-claro)]/45 p-3">
                    <div className="min-w-[460px]">
                      <svg
                        viewBox={`0 0 ${svgW} ${barH}`}
                        className="w-full h-auto max-h-[240px]"
                        role="img"
                        aria-label="Gráfico de barras apiladas de arquetipos por mes en los últimos 6 meses"
                      >
                        <title>Arquetipos por mes (últimos 6 meses)</title>
                        {ticksArq.map((tick) => {
                          const y = padT + plotH - (tick / maxArqMes) * plotH;
                          return (
                            <g key={tick}>
                              <line
                                x1={padL}
                                y1={y}
                                x2={svgW - padR}
                                y2={y}
                                stroke="#181818"
                                strokeOpacity={tick === 0 ? 0.25 : 0.1}
                                strokeDasharray={tick === 0 ? undefined : '3 3'}
                              />
                              <text
                                x={padL - 8}
                                y={y + 4}
                                textAnchor="end"
                                fontSize="10"
                                fill="#55534D"
                                className="font-mono"
                              >
                                {tick}
                              </text>
                            </g>
                          );
                        })}

                        {tendencias.meses.map((mes, idx) => {
                          const xCentro = padL + slotW * idx + slotW / 2;
                          const xBar = xCentro - anchoBarra / 2;
                          const totalMes = tendencias.totalArquetiposPorMes[idx];
                          let yCursor = padT + plotH;

                          return (
                            <g key={mes.clave}>
                              {totalMes === 0 ? (
                                <rect
                                  x={xBar}
                                  y={padT + plotH - 3}
                                  width={anchoBarra}
                                  height={3}
                                  rx={1}
                                  fill="#CFC5AF"
                                >
                                  <title>{mes.etiquetaLarga}: 0 sesiones</title>
                                </rect>
                              ) : (
                                tendencias.arquetiposPorMes.map((fila) => {
                                  const cant = fila.conteos[idx];
                                  if (cant <= 0) return null;
                                  const segH = Math.max(
                                    2,
                                    (cant / maxArqMes) * plotH,
                                  );
                                  const ySeg = yCursor - segH;
                                  yCursor = ySeg;
                                  const arqNombre =
                                    fila.clave as NombreArquetipoTendencia;
                                  return (
                                    <rect
                                      key={fila.clave}
                                      x={xBar}
                                      y={ySeg}
                                      width={anchoBarra}
                                      height={segH}
                                      fill={COLOR_ARQUETIPO_SVG[arqNombre]}
                                      stroke="#FBF9F4"
                                      strokeWidth={0.75}
                                    >
                                      <title>
                                        {mes.etiquetaLarga} · {fila.etiqueta}:{' '}
                                        {cant}
                                      </title>
                                    </rect>
                                  );
                                })
                              )}

                              <text
                                x={xCentro}
                                y={Math.max(12, yCursor - 6)}
                                textAnchor="middle"
                                fontSize="11"
                                fontWeight="600"
                                fill={totalMes > 0 ? '#181818' : '#55534D'}
                                className="font-mono"
                              >
                                {totalMes}
                              </text>

                              <text
                                x={xCentro}
                                y={padT + plotH + 19}
                                textAnchor="middle"
                                fontSize="10"
                                fill="#55534D"
                                className="font-mono"
                              >
                                {mes.etiquetaCorta}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                  </div>

                  {renderTablaFrecuenciaMensual({
                    filas: tendencias.arquetiposPorMes,
                    totalesPorMes: tendencias.totalArquetiposPorMes,
                    totalGeneral: tendencias.totalArquetipos,
                    columnaNombre: 'Arquetipo',
                    mensajeVacio: '',
                    mostrarTodas: true,
                    onToggleTodas: () => undefined,
                    etiquetaToggle: '',
                  })}
                </>
              )}
            </div>

            {/* 2. Estilos más pedidos por mes */}
            <div className="p-6 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5">
                <div>
                  <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                    Estilos más pedidos por mes
                  </h3>
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                    Usa el estilo registrado en la sesión (o el estilo recomendado si aún no fue editado)
                  </p>
                </div>
                <span className="text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums shrink-0">
                  {tendencias.totalEstilos}{' '}
                  {tendencias.totalEstilos === 1 ? 'sesión' : 'sesiones'}
                </span>
              </div>
              {renderTablaFrecuenciaMensual({
                filas: tendencias.estilosPorMes,
                totalesPorMes: tendencias.totalEstilosPorMes,
                totalGeneral: tendencias.totalEstilos,
                columnaNombre: 'Estilo',
                mensajeVacio:
                  'No hay sesiones con estilo registrado en los últimos 6 meses.',
                mostrarTodas: verTodosEstilosTend,
                onToggleTodas: () => setVerTodosEstilosTend((prev) => !prev),
                etiquetaToggle: 'Ver todos los estilos',
              })}
            </div>

            {/* 3. Zonas más tatuadas por mes */}
            <div className="p-6 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5">
                <div>
                  <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                    Zonas más tatuadas por mes
                  </h3>
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                    Frecuencia mensual por zona corporal (incluye piezas múltiples; omite &quot;Por definir&quot;)
                  </p>
                </div>
                <span className="text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums shrink-0">
                  {tendencias.totalZonas}{' '}
                  {tendencias.totalZonas === 1 ? 'registro' : 'registros'}
                </span>
              </div>
              {renderTablaFrecuenciaMensual({
                filas: tendencias.zonasPorMes,
                totalesPorMes: tendencias.totalZonasPorMes,
                totalGeneral: tendencias.totalZonas,
                columnaNombre: 'Zona del cuerpo',
                mensajeVacio:
                  'No hay zonas corporales registradas en los últimos 6 meses.',
                mostrarTodas: verTodasZonasTend,
                onToggleTodas: () => setVerTodasZonasTend((prev) => !prev),
                etiquetaToggle: 'Ver todas las zonas',
              })}
            </div>

            {/* 4. Presupuesto promedio del cliente por mes */}
            <div className="p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5">
                <div>
                  <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                    Presupuesto promedio por mes
                  </h3>
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                    Promedio mensual del presupuesto del cliente en USD (punto medio de cada rango registrado)
                  </p>
                </div>
                {tendencias.promedioGeneralPresupuestoUsd !== null && (
                  <span className="text-xs text-[var(--color-texto-oscuro)] font-mono tabular-nums font-semibold shrink-0">
                    Prom. 6m: {formatearUsd(tendencias.promedioGeneralPresupuestoUsd)}
                  </span>
                )}
              </div>

              {tendencias.mesesConPresupuesto === 0 ? (
                <p className="text-xs text-[var(--color-texto-oscuro-suave)] py-2">
                  No hay presupuestos del cliente registrados en los últimos 6 meses.
                </p>
              ) : (
                <>
                  <div className="overflow-x-auto rounded-[4px] border border-[var(--color-texto-oscuro)]/12 bg-[var(--color-papel-claro)]/45 p-3">
                    <div className="min-w-[460px]">
                      <svg
                        viewBox={`0 0 ${svgW} ${lineH}`}
                        className="w-full h-auto max-h-[240px]"
                        role="img"
                        aria-label="Gráfico de línea del presupuesto promedio del cliente por mes en los últimos 6 meses"
                      >
                        <title>
                          Presupuesto promedio del cliente por mes (USD)
                        </title>
                        {ticksPres.map((tick) => {
                          const y = lPadT + lPlotH - (tick / techoPres) * lPlotH;
                          return (
                            <g key={tick}>
                              <line
                                x1={lPadL}
                                y1={y}
                                x2={svgW - lPadR}
                                y2={y}
                                stroke="#181818"
                                strokeOpacity={tick === 0 ? 0.25 : 0.1}
                                strokeDasharray={tick === 0 ? undefined : '3 3'}
                              />
                              <text
                                x={lPadL - 8}
                                y={y + 4}
                                textAnchor="end"
                                fontSize="10"
                                fill="#55534D"
                                className="font-mono"
                              >
                                ${tick}
                              </text>
                            </g>
                          );
                        })}

                        {segmentosLinea.map((seg, i) => (
                          <line
                            key={i}
                            x1={seg.x1}
                            y1={seg.y1}
                            x2={seg.x2}
                            y2={seg.y2}
                            stroke="#9E2A2B"
                            strokeWidth={2.25}
                            strokeDasharray={seg.conSalto ? '5 4' : undefined}
                            strokeOpacity={seg.conSalto ? 0.65 : 1}
                          />
                        ))}

                        {puntosPresSvg.map((pt) => (
                          <g key={pt.claveMes}>
                            {pt.cy !== null && pt.promedioUsd !== null ? (
                              <>
                                <circle
                                  cx={pt.cx}
                                  cy={pt.cy}
                                  r={4.5}
                                  fill="#9E2A2B"
                                  stroke="#FBF9F4"
                                  strokeWidth={2}
                                >
                                  <title>
                                    {pt.etiquetaCorta}:{' '}
                                    {formatearUsd(pt.promedioUsd)} ({pt.sesiones}{' '}
                                    {pt.sesiones === 1 ? 'sesión' : 'sesiones'})
                                  </title>
                                </circle>
                                <text
                                  x={pt.cx}
                                  y={Math.max(13, pt.cy - 10)}
                                  textAnchor="middle"
                                  fontSize="10.5"
                                  fontWeight="600"
                                  fill="#181818"
                                  className="font-mono"
                                >
                                  {formatearUsd(pt.promedioUsd)}
                                </text>
                              </>
                            ) : (
                              <circle
                                cx={pt.cx}
                                cy={lPadT + lPlotH}
                                r={2.5}
                                fill="#CFC5AF"
                              >
                                <title>{pt.etiquetaCorta}: sin datos</title>
                              </circle>
                            )}

                            <text
                              x={pt.cx}
                              y={lPadT + lPlotH + 19}
                              textAnchor="middle"
                              fontSize="10"
                              fill="#55534D"
                              className="font-mono"
                            >
                              {pt.etiquetaCorta}
                            </text>
                          </g>
                        ))}
                      </svg>
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-[var(--color-texto-oscuro)]/12 rounded-[4px] bg-white/70">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)] text-[11px] font-medium text-[var(--color-texto-oscuro-suave)]">
                          <th className="py-2 px-3 min-w-[140px]">Métrica</th>
                          {tendencias.presupuestoPorMes.map((p) => (
                            <th
                              key={p.claveMes}
                              className="py-2 px-2.5 text-right whitespace-nowrap font-mono"
                            >
                              {p.etiquetaCorta}
                            </th>
                          ))}
                          <th className="py-2 px-3 text-right whitespace-nowrap font-semibold text-[var(--color-texto-oscuro)]">
                            Período
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--color-texto-oscuro)]/10">
                        <tr>
                          <td className="py-2 px-3 font-medium text-[var(--color-texto-oscuro)]">
                            Promedio (USD)
                          </td>
                          {tendencias.presupuestoPorMes.map((p) => (
                            <td
                              key={p.claveMes}
                              className="py-2 px-2.5 text-right font-mono tabular-nums font-semibold text-[var(--color-texto-oscuro)]"
                            >
                              {formatearUsd(p.promedioUsd)}
                            </td>
                          ))}
                          <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-[var(--color-texto-oscuro)]">
                            {formatearUsd(tendencias.promedioGeneralPresupuestoUsd)}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 text-[var(--color-texto-oscuro-suave)]">
                            Sesiones con dato
                          </td>
                          {tendencias.presupuestoPorMes.map((p) => (
                            <td
                              key={p.claveMes}
                              className="py-2 px-2.5 text-right font-mono tabular-nums text-[var(--color-texto-oscuro-suave)]"
                            >
                              {p.sesiones}
                            </td>
                          ))}
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-[var(--color-texto-oscuro-suave)]">
                            {tendencias.totalSesionesConPresupuesto}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {tendencias.mesesConPresupuesto === 1 && (
                    <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                      Solo 1 mes cuenta con presupuesto del cliente registrado; la línea aparecerá al registrar al menos 2 meses.
                    </p>
                  )}
                </>
              )}
            </div>

            {/* 5. Tasa de conversión (ritual -> cita) por mes */}
            <div className="p-6 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5">
                <div>
                  <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                    Tasa de conversión (ritual → cita) por mes
                  </h3>
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                    Clientes únicos con ritual completado en el mes que tienen al menos una cita agendada (no cancelada) en ese mes o posterior
                  </p>
                </div>
                {tendencias.tasaConversionGlobalPct !== null && (
                  <span className="text-xs text-[var(--color-texto-oscuro)] font-mono tabular-nums font-semibold shrink-0">
                    Global 6m: {tendencias.tasaConversionGlobalPct}%
                  </span>
                )}
              </div>

              {tendencias.totalClientesRitualUnicos === 0 ? (
                <p className="text-xs text-[var(--color-texto-oscuro-suave)] py-2">
                  No hay sesiones con ritual completado en los últimos 6 meses.
                </p>
              ) : (
                <div className="overflow-x-auto border border-[var(--color-texto-oscuro)]/12 rounded-[4px] bg-white/70">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)] text-[11px] font-medium text-[var(--color-texto-oscuro-suave)]">
                        <th className="py-2 px-3">Mes</th>
                        <th className="py-2 px-3 text-right whitespace-nowrap">
                          Clientes con ritual
                        </th>
                        <th className="py-2 px-3 text-right whitespace-nowrap">
                          Agendaron cita
                        </th>
                        <th className="py-2 px-3 text-right whitespace-nowrap">
                          Conversión
                        </th>
                        <th className="py-2 px-3 w-36 hidden sm:table-cell">
                          Progreso
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-texto-oscuro)]/10">
                      {tendencias.conversionPorMes.map((fila) => (
                        <tr
                          key={fila.claveMes}
                          className="hover:bg-[var(--color-papel-claro)]/55 transition-colors"
                        >
                          <td className="py-2 px-3 font-mono font-medium text-[var(--color-texto-oscuro)] whitespace-nowrap">
                            {fila.etiquetaCorta}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-[var(--color-texto-oscuro)]">
                            {fila.clientesRitual}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-[var(--color-texto-oscuro)]">
                            {fila.clientesAgendaron}
                          </td>
                          <td
                            className={`py-2 px-3 text-right font-mono tabular-nums font-semibold ${
                              fila.tasaPct === null
                                ? 'text-[var(--color-texto-oscuro-suave)]'
                                : fila.tasaPct >= 50
                                  ? 'text-[var(--color-exito)]'
                                  : fila.tasaPct > 0
                                    ? 'text-[var(--color-advertencia)]'
                                    : 'text-[var(--color-error)]'
                            }`}
                          >
                            {fila.tasaPct !== null ? `${fila.tasaPct}%` : '—'}
                          </td>
                          <td className="py-2 px-3 hidden sm:table-cell">
                            <svg
                              viewBox="0 0 100 8"
                              className="w-[100px] h-2"
                              aria-hidden="true"
                            >
                              <rect
                                x={0}
                                y={0}
                                width={100}
                                height={8}
                                rx={2}
                                fill="#E6DEC8"
                              />
                              {fila.tasaPct !== null && fila.tasaPct > 0 && (
                                <rect
                                  x={0}
                                  y={0}
                                  width={Math.min(100, fila.tasaPct)}
                                  height={8}
                                  rx={2}
                                  fill={
                                    fila.tasaPct >= 50
                                      ? '#2F6B5E'
                                      : '#9E2A2B'
                                  }
                                />
                              )}
                            </svg>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)]/70 font-semibold text-[var(--color-texto-oscuro)]">
                        <td className="py-2 px-3">Total (únicos)</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {tendencias.totalClientesRitualUnicos}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {tendencias.totalClientesConvertidosUnicos}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {tendencias.tasaConversionGlobalPct !== null
                            ? `${tendencias.tasaConversionGlobalPct}%`
                            : '—'}
                        </td>
                        <td className="py-2 px-3 hidden sm:table-cell" />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>

            {(tendencias.sesionesRecortadas > 0 ||
              tendencias.sesionesSinFecha > 0 ||
              tendencias.sesionesFuturas > 0 ||
              tendencias.incluyeRangoAbiertoPresupuesto) && (
              <div className="px-6 py-3 bg-[var(--color-papel-claro)]/50 text-[11px] text-[var(--color-texto-oscuro-suave)] space-y-0.5">
                {tendencias.sesionesRecortadas > 0 && (
                  <p>
                    Se analizaron las {tendencias.sesionesEvaluadas} sesiones más recientes de {tendencias.sesionesTotalesRecibidas} registradas (se omitieron {tendencias.sesionesRecortadas} más antiguas).
                  </p>
                )}
                {tendencias.sesionesSinFecha > 0 && (
                  <p>
                    {tendencias.sesionesSinFecha}{' '}
                    {tendencias.sesionesSinFecha === 1
                      ? 'sesión no tiene'
                      : 'sesiones no tienen'}{' '}
                    fecha ni historial de creación y quedaron fuera del cálculo mensual.
                  </p>
                )}
                {tendencias.sesionesFuturas > 0 && (
                  <p>
                    {tendencias.sesionesFuturas}{' '}
                    {tendencias.sesionesFuturas === 1
                      ? 'sesión tiene fecha posterior al mes actual y queda fuera'
                      : 'sesiones tienen fecha posterior al mes actual y quedan fuera'}{' '}
                    de la ventana de 6 meses (aunque sí cuentan para validar citas agendadas en la conversión).
                  </p>
                )}
                {tendencias.incluyeRangoAbiertoPresupuesto && (
                  <p>
                    En el promedio de presupuesto, los rangos abiertos (como $150+) se promedian usando su valor mínimo.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    );
  })();

  const bloqueCierres = (() => {
    const actual = cierres.mesActual;
    const tieneNotasCierre =
      cierres.hayMontosEnBs ||
      cierres.conMontoNoNumerico > 0 ||
      (!errorInventarioCierres && cierres.sesionesFinalizadasSinReceta > 0) ||
      cierres.sesionesConItemRecetaFaltante > 0 ||
      cierres.entradasItemFaltante > 0 ||
      cierres.hayUnidadesDistintas ||
      cierres.catalogoAlLimite ||
      cierres.movimientosAlLimite ||
      (cierres.totalGastoMaterialRecetaUsd > 0 &&
        cierres.totalGastoEntradasInventarioUsd > 0);

    return (
      <section
        id="cierres"
        aria-labelledby="titulo-cierres"
        className="dinky-paper-sheet"
      >
        <BinderClip align="right" />
        <div className="px-6 py-4 border-b border-[var(--color-texto-oscuro)]/15 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <Receipt
              className="w-4 h-4 text-[var(--color-acento-secundario)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <h2
                id="titulo-cierres"
                className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
              >
                Cierres
              </h2>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
                Ingresos, gastos, margen, señas cobradas y saldos pendientes ({cierres.rangoEtiqueta}) · montos base en USD
              </p>
            </div>
          </div>
          <span className="text-[11px] text-[var(--color-texto-oscuro-suave)] tabular-nums shrink-0">
            Mes actual: {actual.etiquetaLarga}
          </span>
        </div>

        {errorInventarioCierres && (
          <div
            role="alert"
            className="mx-6 mt-4 p-3 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] flex items-start gap-2 text-xs text-[var(--color-advertencia)]"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorInventarioCierres}</span>
          </div>
        )}

        {!cierres.tieneDatos ? (
          <div className="p-8 text-center space-y-1.5">
            <p className="text-sm font-medium text-[var(--color-texto-oscuro)]">
              {MENSAJE_SIN_DATOS_CIERRES}
            </p>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
              No hay sesiones finalizadas, señas, saldos pendientes ni entradas de inventario en los últimos 6 meses ({cierres.rangoEtiqueta}).
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--color-texto-oscuro)]/15">
            {/* Resumen del mes actual */}
            <div className="p-6 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                  Resumen del mes actual ({actual.etiquetaLarga})
                </h3>
                <span className="text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums">
                  {actual.sesionesFinalizadas}{' '}
                  {actual.sesionesFinalizadas === 1
                    ? 'sesión finalizada'
                    : 'sesiones finalizadas'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-1">
                  <span className="block text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                    Ingresos del mes
                  </span>
                  <span className="block font-mono text-2xl font-bold text-[var(--color-texto-oscuro)] tabular-nums">
                    {formatearMontoPricing(actual.ingresosUsd, 'USD')}
                  </span>
                  {actual.ingresosBs > 0 && (
                    <span className="block font-mono text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums">
                      + {formatearMontoPricing(actual.ingresosBs, 'Bs a tasa BCV')}
                    </span>
                  )}
                  <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                    Montos acordados de sesiones finalizadas
                  </span>
                </div>

                <div className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-1">
                  <span className="block text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                    Gastos del mes
                  </span>
                  <span className="block font-mono text-2xl font-bold text-[var(--color-texto-oscuro)] tabular-nums">
                    {formatearMontoPricing(actual.gastosTotalUsd, 'USD')}
                  </span>
                  <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)] tabular-nums">
                    Recetas: {formatearMontoPricing(actual.gastoMaterialRecetaUsd, 'USD')} · Entradas inv.: {formatearMontoPricing(actual.gastoEntradasInventarioUsd, 'USD')}
                  </span>
                </div>

                <div className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-1">
                  <span className="block text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                    Margen del mes
                  </span>
                  <span
                    className={`block font-mono text-2xl font-bold tabular-nums ${
                      actual.margenUsd > 0
                        ? 'text-[var(--color-exito)]'
                        : actual.margenUsd < 0
                          ? 'text-[var(--color-error)]'
                          : 'text-[var(--color-texto-oscuro)]'
                    }`}
                  >
                    {formatearMontoPricing(actual.margenUsd, 'USD')}
                  </span>
                  <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                    Ingresos − gastos (USD)
                  </span>
                </div>

                <div className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-1">
                  <span className="block text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                    Margen porcentual
                  </span>
                  <span
                    className={`block font-mono text-2xl font-bold tabular-nums ${
                      actual.margenPct === null
                        ? 'text-[var(--color-texto-oscuro-suave)]'
                        : actual.margenPct >= 0
                          ? 'text-[var(--color-exito)]'
                          : 'text-[var(--color-error)]'
                    }`}
                  >
                    {formatearPorcentajeMargen(actual.margenPct)}
                  </span>
                  <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                    (Margen / ingresos) × 100
                  </span>
                </div>

                <div className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-1">
                  <span className="block text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                    Seña cobrada del mes
                  </span>
                  <span className="block font-mono text-2xl font-bold text-[var(--color-texto-oscuro)] tabular-nums">
                    {formatearMontoPricing(actual.senasUsd, 'USD')}
                  </span>
                  {actual.senasBs > 0 && (
                    <span className="block font-mono text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums">
                      + {formatearMontoPricing(actual.senasBs, 'Bs a tasa BCV')}
                    </span>
                  )}
                  <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                    Señas pagadas en el mes (excluye canceladas)
                  </span>
                </div>

                <div className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-1">
                  <span className="block text-[11px] font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                    Saldo pendiente del mes
                  </span>
                  <span
                    className={`block font-mono text-2xl font-bold tabular-nums ${
                      actual.saldosUsd > 0 ? 'text-[var(--color-acento-secundario)]' : 'text-[var(--color-texto-oscuro)]'
                    }`}
                  >
                    {formatearMontoPricing(actual.saldosUsd, 'USD')}
                  </span>
                  {actual.saldosBs > 0 && (
                    <span className="block font-mono text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums">
                      + {formatearMontoPricing(actual.saldosBs, 'Bs a tasa BCV')}
                    </span>
                  )}
                  <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                    Saldos pendientes de sesiones del mes
                  </span>
                </div>
              </div>
            </div>

            {/* Tabla últimos 6 meses */}
            <div className="p-6 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5">
                <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                  Cierres de los últimos 6 meses
                </h3>
                <span className="text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums">
                  {cierres.totalSesionesFinalizadas}{' '}
                  {cierres.totalSesionesFinalizadas === 1
                    ? 'sesión finalizada'
                    : 'sesiones finalizadas'}{' '}
                  en el período
                </span>
              </div>

              <div className="overflow-x-auto border border-[var(--color-texto-oscuro)]/12 rounded-[4px] bg-white/70">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)] text-[11px] font-medium text-[var(--color-texto-oscuro-suave)]">
                      <th className="py-2.5 px-4">Mes</th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">
                        Ingresos
                      </th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">
                        Gastos
                      </th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">
                        Margen
                      </th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">
                        Margen %
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-texto-oscuro)]/10">
                    {cierres.filas.map((fila) => (
                      <tr
                        key={fila.claveMes}
                        className={`transition-colors ${
                          fila.esMesActual
                            ? 'bg-[var(--color-papel-claro)]/65'
                            : 'hover:bg-[var(--color-papel-claro)]/45'
                        }`}
                      >
                        <td className="py-2.5 px-4 align-top whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold text-[var(--color-texto-oscuro)]">
                              {fila.etiquetaCorta}
                            </span>
                            {fila.esMesActual && (
                              <MetalBadge label="Actual" tono="neutral" />
                            )}
                          </div>
                          {fila.sesionesFinalizadas > 0 && (
                            <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)] mt-0.5 tabular-nums">
                              {fila.sesionesFinalizadas}{' '}
                              {fila.sesionesFinalizadas === 1
                                ? 'finalizada'
                                : 'finalizadas'}
                            </span>
                          )}
                        </td>

                        <td className="py-2.5 px-4 align-top text-right font-mono tabular-nums whitespace-nowrap text-[var(--color-texto-oscuro)]">
                          <span>{formatearMontoPricing(fila.ingresosUsd, 'USD')}</span>
                          {fila.ingresosBs > 0 && (
                            <span className="block text-[10px] text-[var(--color-texto-oscuro-suave)]">
                              + {formatearMontoPricing(fila.ingresosBs, 'Bs a tasa BCV')}
                            </span>
                          )}
                        </td>

                        <td className="py-2.5 px-4 align-top text-right font-mono tabular-nums whitespace-nowrap text-[var(--color-texto-oscuro)]">
                          <span>{formatearMontoPricing(fila.gastosTotalUsd, 'USD')}</span>
                          {fila.gastosTotalUsd > 0 && (
                            <span className="block font-sans text-[10px] text-[var(--color-texto-oscuro-suave)]">
                              Mat. {formatearMontoPricing(fila.gastoMaterialRecetaUsd, 'USD')} + Inv. {formatearMontoPricing(fila.gastoEntradasInventarioUsd, 'USD')}
                            </span>
                          )}
                        </td>

                        <td
                          className={`py-2.5 px-4 align-top text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                            fila.margenUsd > 0
                              ? 'text-[var(--color-exito)]'
                              : fila.margenUsd < 0
                                ? 'text-[var(--color-error)]'
                                : 'text-[var(--color-texto-oscuro-suave)]'
                          }`}
                        >
                          {formatearMontoPricing(fila.margenUsd, 'USD')}
                        </td>

                        <td
                          className={`py-2.5 px-4 align-top text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                            fila.margenPct === null
                              ? 'text-[var(--color-texto-oscuro-suave)]'
                              : fila.margenPct >= 0
                                ? 'text-[var(--color-exito)]'
                                : 'text-[var(--color-error)]'
                          }`}
                        >
                          {formatearPorcentajeMargen(fila.margenPct)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)]/75 font-semibold text-[var(--color-texto-oscuro)]">
                      <td className="py-2.5 px-4 whitespace-nowrap">Total 6 meses</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <span>
                          {formatearMontoPricing(cierres.totalIngresosUsd, 'USD')}
                        </span>
                        {cierres.totalIngresosBs > 0 && (
                          <span className="block text-[10px] font-normal text-[var(--color-texto-oscuro-suave)]">
                            + {formatearMontoPricing(cierres.totalIngresosBs, 'Bs a tasa BCV')}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <span>
                          {formatearMontoPricing(cierres.totalGastosUsd, 'USD')}
                        </span>
                        {cierres.totalGastosUsd > 0 && (
                          <span className="block font-sans text-[10px] font-normal text-[var(--color-texto-oscuro-suave)]">
                            Mat. {formatearMontoPricing(cierres.totalGastoMaterialRecetaUsd, 'USD')} + Inv. {formatearMontoPricing(cierres.totalGastoEntradasInventarioUsd, 'USD')}
                          </span>
                        )}
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                          cierres.totalMargenUsd > 0
                            ? 'text-[var(--color-exito)]'
                            : cierres.totalMargenUsd < 0
                              ? 'text-[var(--color-error)]'
                              : 'text-[var(--color-texto-oscuro)]'
                        }`}
                      >
                        {formatearMontoPricing(cierres.totalMargenUsd, 'USD')}
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                          cierres.totalMargenPct === null
                            ? 'text-[var(--color-texto-oscuro-suave)]'
                            : cierres.totalMargenPct >= 0
                              ? 'text-[var(--color-exito)]'
                              : 'text-[var(--color-error)]'
                        }`}
                      >
                        {formatearPorcentajeMargen(cierres.totalMargenPct)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {tieneNotasCierre && (
              <div className="px-6 py-3 bg-[var(--color-papel-claro)]/50 text-[11px] text-[var(--color-texto-oscuro-suave)] space-y-0.5">
                {cierres.totalGastoMaterialRecetaUsd > 0 &&
                  cierres.totalGastoEntradasInventarioUsd > 0 && (
                    <p>
                      Los gastos suman el costo de material de la receta de cada sesión finalizada más las compras registradas como movimientos de tipo Entrada.
                    </p>
                  )}
                {cierres.hayMontosEnBs && (
                  <p>
                    Los montos registrados en Bs a tasa BCV se muestran por separado y no se convierten ni suman al cálculo de margen en USD.
                  </p>
                )}
                {cierres.conMontoNoNumerico > 0 && (
                  <p>
                    {cierres.conMontoNoNumerico}{' '}
                    {cierres.conMontoNoNumerico === 1
                      ? 'sesión tiene'
                      : 'sesiones tienen'}{' '}
                    un monto acordado en texto o rango (ej. &quot;$40-$80&quot;) y no se incluyó en los totales.
                  </p>
                )}
                {!errorInventarioCierres &&
                  cierres.sesionesFinalizadasSinReceta > 0 && (
                  <p>
                    {cierres.sesionesFinalizadasSinReceta}{' '}
                    {cierres.sesionesFinalizadasSinReceta === 1
                      ? 'sesión finalizada no tiene'
                      : 'sesiones finalizadas no tienen'}{' '}
                    receta definida para su estilo (su costo de material se cuenta como $0).
                  </p>
                )}
                {(cierres.sesionesConItemRecetaFaltante > 0 ||
                  cierres.entradasItemFaltante > 0) && (
                  <p>
                    Algunos ítems referenciados en recetas o entradas ya no existen en el catálogo y no pudieron valorizarse.
                  </p>
                )}
                {cierres.hayUnidadesDistintas && (
                  <p>
                    Algunas recetas tienen una unidad distinta a la del stock del ítem; el costo se calcula multiplicando directamente cantidad × precio unitario actual.
                  </p>
                )}
                {(cierres.catalogoAlLimite || cierres.movimientosAlLimite) && (
                  <p>
                    La lectura puntual de inventario alcanzó el límite de 500 registros en catálogo o movimientos; los gastos se calculan con los registros cargados.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    );
  })();

  const avisoExportacionCsv = estadoCsv ? (
    <div
      role={estadoCsv.tipo === 'aviso' ? 'alert' : 'status'}
      className={`px-4 py-2.5 rounded-[4px] border text-xs flex items-center justify-between gap-3 ${
        estadoCsv.tipo === 'ok'
          ? 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)] text-[var(--color-exito)]'
          : 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-media)] text-[var(--color-advertencia)]'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        {estadoCsv.tipo === 'ok' ? (
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span className="truncate">{estadoCsv.texto}</span>
      </div>
      <button
        type="button"
        onClick={() => setEstadoCsv(null)}
        aria-label="Cerrar aviso de exportación"
        className="p-0.5 opacity-75 hover:opacity-100 shrink-0"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  ) : null;

  if (metricas.totalClientes === 0 && metricas.totalSesiones === 0) {
    return (
      <div className="space-y-6">
        <div className="flex justify-end">
          <DinkyMotionButton
            type="button"
            onClick={handleExportarReportesCsv}
            className="px-4 py-2 border border-[var(--color-borde)]/60 bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] hover:border-[var(--color-acento)]/70 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Exportar reportes a CSV
          </DinkyMotionButton>
        </div>
        {avisoExportacionCsv}
        <div className="dinky-paper-sheet p-10 text-center space-y-3">
          <BinderClip />
          <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
            Sin registros para calcular estadísticas
          </h2>
          <p className="text-sm text-[var(--color-texto-oscuro-suave)] max-w-md mx-auto">
            Cuando registres clientes y sesiones en el estudio, aquí verás el resumen
            de arquetipos, estilos recomendados, zonas tatuadas y presupuestos.
          </p>
          <div className="pt-2">
            <DinkyMotionButton
              type="button"
              onClick={onIrASesiones}
              className="px-4 py-2 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] transition-colors whitespace-nowrap"
            >
              Ir a Sesiones
            </DinkyMotionButton>
          </div>
        </div>
        {bloqueRecomendacionesPortafolio}
        {bloqueTendencias}
        {bloqueCierres}
      </div>
    );
  }

  const horaCalculo = calculadoEn
    ? formatHora(calculadoEn, regionLocale, {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <div className="space-y-6">
      {/* Encabezado contextual sobre fondo oscuro */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-xs text-[var(--color-texto-claro-suave)] flex flex-wrap items-center gap-2">
          <span>Corte calculado al abrir la pantalla</span>
          {horaCalculo && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-mono text-[var(--color-texto-claro)]">{horaCalculo}</span>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <DinkyMotionButton
            type="button"
            onClick={handleExportarReportesCsv}
            className="px-4 py-2 border border-[var(--color-acento)]/60 bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] hover:bg-[var(--color-acento-secundario-oscuro)] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Exportar reportes a CSV
          </DinkyMotionButton>
          <DinkyMotionButton
            type="button"
            onClick={() => void cargarEstadisticas()}
            className="px-4 py-2 border border-[var(--color-borde)]/60 bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] hover:border-[var(--color-acento)]/70 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Recalcular
          </DinkyMotionButton>
        </div>
      </div>
      {avisoExportacionCsv}

      {/* 1. Tarjetas de resumen */}
      <section
        aria-label="Resumen general"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="dinky-paper-sheet p-5">
          <div className="text-xs font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
            Total de clientes
          </div>
          <div className="mt-2 text-3xl font-bold text-[var(--color-texto-oscuro)] tabular-nums font-display">
            {metricas.totalClientes}
          </div>
        </div>

        <div className="dinky-paper-sheet p-5">
          <div className="text-xs font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
            Total de sesiones
          </div>
          <div className="mt-2 text-3xl font-bold text-[var(--color-texto-oscuro)] tabular-nums font-display">
            {metricas.totalSesiones}
          </div>
        </div>

        <div className="dinky-paper-sheet p-5">
          <div className="text-xs font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
            Sesiones pendientes
          </div>
          <div className="mt-2 text-3xl font-bold text-[var(--color-advertencia)] tabular-nums font-display">
            {metricas.sesionesPendientes}
          </div>
        </div>

        <div className="dinky-paper-sheet p-5">
          <div className="text-xs font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
            Sesiones confirmadas
          </div>
          <div className="mt-2 text-3xl font-bold text-[var(--color-acento-secundario)] tabular-nums font-display">
            {metricas.sesionesConfirmadas}
          </div>
        </div>
      </section>

      {/* 2. Gráfico de barras: Distribución de arquetipos (clientes por arquetipo) */}
      <section className="dinky-paper-sheet p-6">
        <BinderClip />
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 pb-5 border-b border-[var(--color-texto-oscuro)]/15">
          <div>
            <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              Distribución de arquetipos
            </h2>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
              Cantidad de clientes clasificados en cada uno de los 6 arquetipos
            </p>
          </div>
          <div className="text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums">
            <span>{metricas.clientesConArquetipo} clientes diagnosticados</span>
            {metricas.clientesSinArquetipo > 0 && (
              <>
                <span aria-hidden="true"> · </span>
                <span>{metricas.clientesSinArquetipo} sin definir</span>
              </>
            )}
          </div>
        </div>

        <div className="pt-6 overflow-x-auto">
          <div className="min-w-[560px]">
            <div
              className="grid grid-cols-6 gap-4 items-end h-56 pb-3 border-b border-[var(--color-texto-oscuro)]/15"
              role="img"
              aria-label="Gráfico de barras de clientes por arquetipo"
            >
              {metricas.distribucionArquetipos.map((item) => {
                const alturaPx =
                  item.cantidad === 0
                    ? 4
                    : Math.max(18, Math.round((item.alturaPct / 100) * 168));
                return (
                  <div
                    key={item.arquetipo}
                    className="flex flex-col items-center justify-end h-full"
                  >
                    <div className="text-sm font-semibold text-[var(--color-texto-oscuro)] tabular-nums mb-1.5">
                      {item.cantidad}
                    </div>
                    <div
                      className="w-full max-w-[56px] rounded-t-[3px] transition-opacity"
                      style={{
                        height: `${alturaPx}px`,
                        backgroundColor:
                          item.cantidad > 0 ? '#9E2A2B' : '#CFC5AF',
                      }}
                    />
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-6 gap-4 pt-3">
              {metricas.distribucionArquetipos.map((item) => (
                <div key={item.arquetipo} className="text-center">
                  <div className="text-xs font-medium text-[var(--color-texto-oscuro)] truncate">
                    {item.arquetipo}
                  </div>
                  <div className="text-[11px] text-[var(--color-texto-oscuro-suave)] tabular-nums font-mono mt-0.5">
                    {item.porcentaje}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3 y 4. Tablas: Estilos más pedidos y Zonas más tatuadas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 3. Estilos más pedidos */}
        <section className="dinky-paper-sheet">
          <BinderClip />
          <div className="px-6 py-4 border-b border-[var(--color-texto-oscuro)]/15 flex items-baseline justify-between gap-4">
            <div>
              <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                Estilos más pedidos
              </h2>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
                Frecuencia de estilo recomendado por sesión
              </p>
            </div>
            <span className="text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums shrink-0">
              {metricas.totalConEstilo} sesiones
            </span>
          </div>

          {metricas.estilosMasPedidos.length === 0 ? (
            <div className="p-6 text-sm text-[var(--color-texto-oscuro-suave)]">
              Aún no hay sesiones con estilo recomendado calculado.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)]/70 text-xs font-medium text-[var(--color-texto-oscuro-suave)]">
                    <th className="py-2.5 px-6">Estilo recomendado</th>
                    <th className="py-2.5 px-4 text-right">Sesiones</th>
                    <th className="py-2.5 px-6 text-right">Part.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-texto-oscuro)]/12 text-sm">
                  {metricas.estilosMasPedidos.map((fila) => (
                    <tr
                      key={fila.etiqueta}
                      className="hover:bg-[var(--color-papel-claro)]/65 transition-colors"
                    >
                      <td className="py-3 px-6 font-medium text-[var(--color-texto-oscuro)]">
                        {fila.etiqueta}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[var(--color-texto-oscuro)]">
                        {fila.cantidad}
                      </td>
                      <td className="py-3 px-6 text-right font-mono tabular-nums text-[var(--color-texto-oscuro-suave)]">
                        {fila.porcentaje}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 4. Zonas más tatuadas */}
        <section className="dinky-paper-sheet">
          <BinderClip />
          <div className="px-6 py-4 border-b border-[var(--color-texto-oscuro)]/15 flex items-baseline justify-between gap-4">
            <div>
              <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                Zonas más tatuadas
              </h2>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
                Zonas corporales registradas en las sesiones
              </p>
            </div>
            <span className="text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums shrink-0">
              {metricas.totalConZona} sesiones
            </span>
          </div>

          {metricas.zonasMasTatuadas.length === 0 ? (
            <div className="p-6 text-sm text-[var(--color-texto-oscuro-suave)]">
              Aún no hay zonas corporales registradas en las sesiones.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)]/70 text-xs font-medium text-[var(--color-texto-oscuro-suave)]">
                    <th className="py-2.5 px-6">Zona del cuerpo</th>
                    <th className="py-2.5 px-4 text-right">Sesiones</th>
                    <th className="py-2.5 px-6 text-right">Part.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-texto-oscuro)]/12 text-sm">
                  {metricas.zonasMasTatuadas.map((fila) => (
                    <tr
                      key={fila.etiqueta}
                      className="hover:bg-[var(--color-papel-claro)]/65 transition-colors"
                    >
                      <td className="py-3 px-6 font-medium text-[var(--color-texto-oscuro)]">
                        {fila.etiqueta}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[var(--color-texto-oscuro)]">
                        {fila.cantidad}
                      </td>
                      <td className="py-3 px-6 text-right font-mono tabular-nums text-[var(--color-texto-oscuro-suave)]">
                        {fila.porcentaje}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* 5. Presupuesto promedio por arquetipo */}
      <section className="dinky-paper-sheet">
        <BinderClip />
        <div className="px-6 py-4 border-b border-[var(--color-texto-oscuro)]/15 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              Presupuesto promedio por arquetipo
            </h2>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
              Promedio calculado con el punto medio del presupuesto estimado por
              sesión y el monto acordado cuando está registrado
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)]/70 text-xs font-medium text-[var(--color-texto-oscuro-suave)]">
                <th className="py-2.5 px-6">Arquetipo</th>
                <th className="py-2.5 px-4 text-right">Sesiones</th>
                <th className="py-2.5 px-4 text-right">
                  Presupuesto estimado prom.
                </th>
                <th className="py-2.5 px-6 text-right">
                  Monto acordado prom.
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-texto-oscuro)]/12 text-sm">
              {metricas.presupuestoPorArquetipo.map((fila) => (
                <tr
                  key={fila.arquetipo}
                  className="hover:bg-[var(--color-papel-claro)]/65 transition-colors"
                >
                  <td className="py-3 px-6 font-medium text-[var(--color-texto-oscuro)]">
                    {fila.arquetipo}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[var(--color-texto-oscuro-suave)]">
                    {fila.sesiones}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[var(--color-texto-oscuro)]">
                    {formatearUsd(fila.presupuestoPromedio)}
                  </td>
                  <td className="py-3 px-6 text-right font-mono tabular-nums text-[var(--color-texto-oscuro-suave)]">
                    {fila.montoAcordadoPromedio !== null ? (
                      <span>
                        {formatearUsd(fila.montoAcordadoPromedio)}{' '}
                        <span className="text-[11px]">
                          ({fila.sesionesConMonto})
                        </span>
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 6. Recomendaciones de portafolio */}
      {bloqueRecomendacionesPortafolio}

      {/* 7. REP.1 — Tendencias (últimos 6 meses) */}
      {bloqueTendencias}

      {/* 8. REP.2 — Cierres (últimos 6 meses) */}
      {bloqueCierres}

      {/* 9. Origen: Enlace de invitación vs. Presencial + tiempo trabajado */}
      <section className="dinky-paper-sheet">
        <BinderClip />
        <div className="px-6 py-4 border-b border-[var(--color-texto-oscuro)]/15 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              Origen: Enlace de invitación vs. Presencial
            </h2>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
              Separa cuántas personas hicieron el test de arquetipo y cuántas agendaron por el enlace frente a atención presencial, sin depender de WhatsApp ni correo.
            </p>
          </div>
          <span className="text-xs font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums">
            Entradas por enlace: {monitoreoOrigen.entraronEnlace}
          </span>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="dinky-paper-inset p-4 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                  Test del arquetipo
                </h3>
                <span className="text-xs font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums">
                  Total: {monitoreoOrigen.totalArquetipos}
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-[var(--color-texto-oscuro)]/10 overflow-hidden flex">
                <div
                  className="bg-[var(--color-acento-secundario)] h-full"
                  style={{
                    width: `${
                      monitoreoOrigen.totalArquetipos > 0
                        ? monitoreoOrigen.participacionArquetipoEnlacePct
                        : 0
                    }%`,
                  }}
                />
                <div
                  className="bg-[var(--color-texto-oscuro)] h-full"
                  style={{
                    width: `${
                      monitoreoOrigen.totalArquetipos > 0
                        ? 100 - monitoreoOrigen.participacionArquetipoEnlacePct
                        : 0
                    }%`,
                  }}
                />
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs text-[var(--color-texto-oscuro-suave)]">Por enlace</div>
                  <div className="font-mono font-bold text-[var(--color-acento-secundario)] tabular-nums">
                    {monitoreoOrigen.arquetipoPorEnlace} ({monitoreoOrigen.participacionArquetipoEnlacePct}%)
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--color-texto-oscuro-suave)]">Presencial</div>
                  <div className="font-mono font-bold text-[var(--color-texto-oscuro)] tabular-nums">
                    {monitoreoOrigen.arquetipoPresencial} ({monitoreoOrigen.totalArquetipos > 0 ? 100 - monitoreoOrigen.participacionArquetipoEnlacePct : 0}%)
                  </div>
                </div>
              </div>
            </div>

            <div className="dinky-paper-inset p-4 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                  Citas y agendamientos
                </h3>
                <span className="text-xs font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums">
                  Total: {monitoreoOrigen.totalAgendados}
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-[var(--color-texto-oscuro)]/10 overflow-hidden flex">
                <div
                  className="bg-[var(--color-acento-secundario)] h-full"
                  style={{
                    width: `${
                      monitoreoOrigen.totalAgendados > 0
                        ? monitoreoOrigen.participacionCitaEnlacePct
                        : 0
                    }%`,
                  }}
                />
                <div
                  className="bg-[var(--color-texto-oscuro)] h-full"
                  style={{
                    width: `${
                      monitoreoOrigen.totalAgendados > 0
                        ? 100 - monitoreoOrigen.participacionCitaEnlacePct
                        : 0
                    }%`,
                  }}
                />
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs text-[var(--color-texto-oscuro-suave)]">Por enlace</div>
                  <div className="font-mono font-bold text-[var(--color-acento-secundario)] tabular-nums">
                    {monitoreoOrigen.agendadoPorEnlace} ({monitoreoOrigen.participacionCitaEnlacePct}%)
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--color-texto-oscuro-suave)]">Presencial</div>
                  <div className="font-mono font-bold text-[var(--color-texto-oscuro)] tabular-nums">
                    {monitoreoOrigen.agendadoPresencial} ({monitoreoOrigen.totalAgendados > 0 ? 100 - monitoreoOrigen.participacionCitaEnlacePct : 0}%)
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="dinky-paper-inset px-3 py-2.5">
              <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">Conversión a arquetipo</div>
              <div className="font-mono text-base font-bold text-[var(--color-texto-oscuro)] tabular-nums">
                {monitoreoOrigen.tasaArquetipoEnlacePct}%
              </div>
            </div>
            <div className="dinky-paper-inset px-3 py-2.5">
              <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">Conversión a cita</div>
              <div className="font-mono text-base font-bold text-[var(--color-exito)] tabular-nums">
                {monitoreoOrigen.tasaCitaEnlacePct}%
              </div>
            </div>
            <div className="dinky-paper-inset px-3 py-2.5">
              <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">Turnos cerrados</div>
              <div className="font-mono text-base font-bold text-[var(--color-texto-oscuro)] tabular-nums">
                {promediosTrabajo.cantidadTurnos}
              </div>
            </div>
            <div className="dinky-paper-inset px-3 py-2.5">
              <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">Horas trabajadas</div>
              <div className="font-mono text-base font-bold text-[var(--color-texto-oscuro)] tabular-nums">
                {promediosTrabajo.totalHoras} h
              </div>
            </div>
            <div className="dinky-paper-inset px-3 py-2.5">
              <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">Entradas / hora</div>
              <div className="font-mono text-base font-bold text-[var(--color-acento-secundario)] tabular-nums">
                {promediosTrabajo.visitantesPorHora !== null ? promediosTrabajo.visitantesPorHora : '—'}
              </div>
            </div>
            <div className="dinky-paper-inset px-3 py-2.5">
              <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">Citas / turno</div>
              <div className="font-mono text-base font-bold text-[var(--color-texto-oscuro)] tabular-nums">
                {promediosTrabajo.citasPorTurno !== null ? promediosTrabajo.citasPorTurno : '—'}
              </div>
            </div>
          </div>
          {monitoreoOrigen.canceladasPresencial > 0 && (
            <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
              Nota: {monitoreoOrigen.canceladasPresencial} sesión{monitoreoOrigen.canceladasPresencial === 1 ? '' : 'es'} presencial{monitoreoOrigen.canceladasPresencial === 1 ? '' : 'es'} cancelada{monitoreoOrigen.canceladasPresencial === 1 ? '' : 's'} excluida{monitoreoOrigen.canceladasPresencial === 1 ? '' : 's'} del total de agendamientos.
            </p>
          )}
        </div>
      </section>
    </div>
  );
};
