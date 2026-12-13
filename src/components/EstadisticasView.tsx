import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { normalizarCorreo } from '../engine/archetypeEngine';
import { obtenerDatosParaEstadisticas } from '../services/dinkyDb';
import { Cliente, Sesion } from '../types/dinky';

interface EstadisticasViewProps {
  onIrASesiones: () => void;
}

const SEIS_ARQUETIPOS = [
  'Estructuralista',
  'Alquimista',
  'Centinela',
  'Nómada',
  'Ancla',
  'Observador',
] as const;

type NombreArquetipo = (typeof SEIS_ARQUETIPOS)[number];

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

function capitalizarZona(texto: string): string {
  const limpio = texto.trim().replace(/\s+/g, ' ');
  if (!limpio) return '';
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}

export const EstadisticasView: React.FC<EstadisticasViewProps> = ({
  onIrASesiones,
}) => {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [sesiones, setSesiones] = useState<Sesion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [calculadoEn, setCalculadoEn] = useState<Date | null>(null);

  const cargarEstadisticas = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const datos = await obtenerDatosParaEstadisticas();
      setClientes(datos.clientes);
      setSesiones(datos.sesiones);
      setCalculadoEn(new Date());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar los datos de estadísticas.',
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarEstadisticas();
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
    for (const c of clientes) {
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
      const zonaLimpia = capitalizarZona(s.Zona || '');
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
    };
  }, [clientes, sesiones]);

  if (cargando) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="bg-white border border-[#E5E3DD] rounded-xl p-5 h-24 animate-pulse"
            >
              <div className="h-3 w-24 bg-[#ECEAE4] rounded mb-3" />
              <div className="h-7 w-14 bg-[#ECEAE4] rounded" />
            </div>
          ))}
        </div>
        <div className="bg-white border border-[#E5E3DD] rounded-xl p-6 h-72 animate-pulse">
          <div className="h-4 w-48 bg-[#ECEAE4] rounded mb-6" />
          <div className="h-44 bg-[#FAF9F6] rounded" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E5E3DD] rounded-xl p-6 h-60 animate-pulse" />
          <div className="bg-white border border-[#E5E3DD] rounded-xl p-6 h-60 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white border border-[#FECACA] rounded-xl p-8 text-center space-y-4">
        <p className="text-sm text-[#991B1B]">{error}</p>
        <button
          type="button"
          onClick={() => void cargarEstadisticas()}
          className="px-4 py-2 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          Reintentar
        </button>
      </div>
    );
  }

  if (metricas.totalClientes === 0 && metricas.totalSesiones === 0) {
    return (
      <div className="bg-white border border-[#E5E3DD] rounded-xl p-10 text-center space-y-3">
        <h2 className="text-base font-semibold text-[#141413]">
          Sin registros para calcular estadísticas
        </h2>
        <p className="text-sm text-[#5C5B57] max-w-md mx-auto">
          Cuando registres clientes y sesiones en el estudio, aquí verás el resumen
          de arquetipos, estilos recomendados, zonas tatuadas y presupuestos.
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={onIrASesiones}
            className="px-4 py-2 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] transition-colors whitespace-nowrap"
          >
            Ir a Sesiones
          </button>
        </div>
      </div>
    );
  }

  const horaCalculo = calculadoEn
    ? calculadoEn.toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <div className="space-y-6">
      {/* Encabezado contextual */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-xs text-[#5C5B57] flex flex-wrap items-center gap-2">
          <span>Corte calculado al abrir la pantalla</span>
          {horaCalculo && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-mono">{horaCalculo}</span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => void cargarEstadisticas()}
          className="self-start sm:self-auto px-4 py-2 border border-[#E5E3DD] bg-white text-[#141413] text-xs font-medium rounded-lg hover:bg-[#FAF9F6] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          Recalcular
        </button>
      </div>

      {/* 1. Tarjetas de resumen */}
      <section
        aria-label="Resumen general"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
          <div className="text-xs font-medium text-[#5C5B57]">
            Total de clientes
          </div>
          <div className="mt-2 text-3xl font-bold text-[#141413] tabular-nums font-display">
            {metricas.totalClientes}
          </div>
        </div>

        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
          <div className="text-xs font-medium text-[#5C5B57]">
            Total de sesiones
          </div>
          <div className="mt-2 text-3xl font-bold text-[#141413] tabular-nums font-display">
            {metricas.totalSesiones}
          </div>
        </div>

        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
          <div className="text-xs font-medium text-[#5C5B57]">
            Sesiones pendientes
          </div>
          <div className="mt-2 text-3xl font-bold text-[#D97706] tabular-nums font-display">
            {metricas.sesionesPendientes}
          </div>
        </div>

        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
          <div className="text-xs font-medium text-[#5C5B57]">
            Sesiones confirmadas
          </div>
          <div className="mt-2 text-3xl font-bold text-[#9E2A2B] tabular-nums font-display">
            {metricas.sesionesConfirmadas}
          </div>
        </div>
      </section>

      {/* 2. Gráfico de barras: Distribución de arquetipos (clientes por arquetipo) */}
      <section className="bg-white border border-[#E5E3DD] rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 pb-5 border-b border-[#E5E3DD]">
          <div>
            <h2 className="text-base font-semibold text-[#141413]">
              Distribución de arquetipos
            </h2>
            <p className="text-xs text-[#5C5B57] mt-0.5">
              Cantidad de clientes clasificados en cada uno de los 6 arquetipos
            </p>
          </div>
          <div className="text-xs text-[#5C5B57] tabular-nums">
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
              className="grid grid-cols-6 gap-4 items-end h-56 pb-3 border-b border-[#E5E3DD]"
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
                    <div className="text-sm font-semibold text-[#141413] tabular-nums mb-1.5">
                      {item.cantidad}
                    </div>
                    <div
                      className="w-full max-w-[56px] rounded-t-md transition-opacity"
                      style={{
                        height: `${alturaPx}px`,
                        backgroundColor:
                          item.cantidad > 0 ? '#9E2A2B' : '#E5E3DD',
                      }}
                    />
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-6 gap-4 pt-3">
              {metricas.distribucionArquetipos.map((item) => (
                <div key={item.arquetipo} className="text-center">
                  <div className="text-xs font-medium text-[#141413] truncate">
                    {item.arquetipo}
                  </div>
                  <div className="text-[11px] text-[#5C5B57] tabular-nums font-mono mt-0.5">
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
        <section className="bg-white border border-[#E5E3DD] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E5E3DD] flex items-baseline justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#141413]">
                Estilos más pedidos
              </h2>
              <p className="text-xs text-[#5C5B57] mt-0.5">
                Frecuencia de estilo recomendado por sesión
              </p>
            </div>
            <span className="text-xs text-[#5C5B57] tabular-nums shrink-0">
              {metricas.totalConEstilo} sesiones
            </span>
          </div>

          {metricas.estilosMasPedidos.length === 0 ? (
            <div className="p-6 text-sm text-[#5C5B57]">
              Aún no hay sesiones con estilo recomendado calculado.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E3DD] bg-[#FAF9F6] text-xs font-medium text-[#5C5B57]">
                    <th className="py-2.5 px-6">Estilo recomendado</th>
                    <th className="py-2.5 px-4 text-right">Sesiones</th>
                    <th className="py-2.5 px-6 text-right">Part.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E3DD] text-sm">
                  {metricas.estilosMasPedidos.map((fila) => (
                    <tr
                      key={fila.etiqueta}
                      className="hover:bg-[#FAF9F6] transition-colors"
                    >
                      <td className="py-3 px-6 font-medium text-[#141413]">
                        {fila.etiqueta}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#141413]">
                        {fila.cantidad}
                      </td>
                      <td className="py-3 px-6 text-right font-mono tabular-nums text-[#5C5B57]">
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
        <section className="bg-white border border-[#E5E3DD] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E5E3DD] flex items-baseline justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#141413]">
                Zonas más tatuadas
              </h2>
              <p className="text-xs text-[#5C5B57] mt-0.5">
                Zonas corporales registradas en las sesiones
              </p>
            </div>
            <span className="text-xs text-[#5C5B57] tabular-nums shrink-0">
              {metricas.totalConZona} sesiones
            </span>
          </div>

          {metricas.zonasMasTatuadas.length === 0 ? (
            <div className="p-6 text-sm text-[#5C5B57]">
              Aún no hay zonas corporales registradas en las sesiones.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E3DD] bg-[#FAF9F6] text-xs font-medium text-[#5C5B57]">
                    <th className="py-2.5 px-6">Zona del cuerpo</th>
                    <th className="py-2.5 px-4 text-right">Sesiones</th>
                    <th className="py-2.5 px-6 text-right">Part.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E3DD] text-sm">
                  {metricas.zonasMasTatuadas.map((fila) => (
                    <tr
                      key={fila.etiqueta}
                      className="hover:bg-[#FAF9F6] transition-colors"
                    >
                      <td className="py-3 px-6 font-medium text-[#141413]">
                        {fila.etiqueta}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#141413]">
                        {fila.cantidad}
                      </td>
                      <td className="py-3 px-6 text-right font-mono tabular-nums text-[#5C5B57]">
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
      <section className="bg-white border border-[#E5E3DD] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E3DD] flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#141413]">
              Presupuesto promedio por arquetipo
            </h2>
            <p className="text-xs text-[#5C5B57] mt-0.5">
              Promedio calculado con el punto medio del presupuesto estimado por
              sesión y el monto acordado cuando está registrado
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E3DD] bg-[#FAF9F6] text-xs font-medium text-[#5C5B57]">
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
            <tbody className="divide-y divide-[#E5E3DD] text-sm">
              {metricas.presupuestoPorArquetipo.map((fila) => (
                <tr
                  key={fila.arquetipo}
                  className="hover:bg-[#FAF9F6] transition-colors"
                >
                  <td className="py-3 px-6 font-medium text-[#141413]">
                    {fila.arquetipo}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#5C5B57]">
                    {fila.sesiones}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#141413]">
                    {formatearUsd(fila.presupuestoPromedio)}
                  </td>
                  <td className="py-3 px-6 text-right font-mono tabular-nums text-[#5C5B57]">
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
    </div>
  );
};
