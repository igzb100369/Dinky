import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  Search,
  Wallet,
} from 'lucide-react';
import { type Cliente, type Sesion } from '../types/dinky';
import {
  extraerMesYYYYMM,
  formatearMonto,
  mesActualYYYYMM,
  parsearMontoNumerico,
} from '../utils/finanzasHelpers';
import { buscarClienteDeSesion, construirMapaClientes } from '../utils/panelOperativo';
import { BinderClip, EstadoMetalBadge } from './DinkyMotifs';

interface FinanzasViewProps {
  sesiones: Sesion[];
  clientes: Cliente[];
  cargando: boolean;
  onVerDetalleSesion: (sesionId: string) => void;
}

export const FinanzasView: React.FC<FinanzasViewProps> = ({
  sesiones,
  clientes,
  cargando,
  onVerDetalleSesion,
}) => {
  const [mesFiltro, setMesFiltro] = useState<string>(() => mesActualYYYYMM());
  const [verTodosMeses, setVerTodosMeses] = useState(false);
  const [soloConSaldo, setSoloConSaldo] = useState(false);
  const [busqueda, setBusqueda] = useState('');

  const mapaClientes = useMemo(() => construirMapaClientes(clientes), [clientes]);

  const filas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return sesiones
      .filter((s) => s.Estado !== 'Cancelada')
      .map((s) => {
        const cliente = buscarClienteDeSesion(s, mapaClientes);
        const acordadoNum = parsearMontoNumerico(s.Monto_acordado);
        const senaNum = parsearMontoNumerico(s.Sena_monto);
        const saldoExplicito = parsearMontoNumerico(s.Saldo_pendiente);
        const saldoNum =
          saldoExplicito !== null
            ? saldoExplicito
            : acordadoNum !== null && senaNum !== null
              ? Math.max(0, acordadoNum - senaNum)
              : acordadoNum !== null && s.Estado !== 'Finalizada'
                ? acordadoNum
                : 0;
        const mesSesion = extraerMesYYYYMM(s.Fecha_sesión);
        const mesSena = extraerMesYYYYMM(s.Sena_fecha);
        const mesAbono = extraerMesYYYYMM(s.Fecha_abono);
        const tieneDatos = Boolean(
          (s.Monto_acordado ?? '').trim() ||
            (s.Sena_monto ?? '').trim() ||
            (s.Saldo_pendiente ?? '').trim(),
        );
        const cobradoEstimado =
          acordadoNum !== null
            ? Math.max(0, acordadoNum - saldoNum)
            : senaNum ?? 0;

        return {
          sesion: s,
          cliente,
          acordadoNum,
          senaNum,
          saldoNum,
          cobradoEstimado,
          mesSesion,
          mesSena,
          mesAbono,
          tieneDatos,
        };
      })
      .filter((f) => {
        if (!verTodosMeses && mesFiltro) {
          const coincideMes =
            f.mesSesion === mesFiltro ||
            f.mesSena === mesFiltro ||
            f.mesAbono === mesFiltro;
          if (!coincideMes) return false;
        }
        if (soloConSaldo && f.saldoNum <= 0) return false;
        if (q) {
          const texto = `${f.sesion.ID_sesion} ${f.cliente?.Nombre ?? ''} ${f.sesion.Correo_cliente} ${f.sesion.Zona ?? ''} ${f.sesion.Metodo_pago ?? ''} ${f.sesion.Sena_metodo ?? ''}`.toLowerCase();
          if (!texto.includes(q)) return false;
        }
        return f.tieneDatos || f.sesion.Estado === 'Finalizada' || f.sesion.Estado === 'Confirmada';
      })
      .sort((a, b) =>
        (b.sesion.Fecha_sesión || '').localeCompare(a.sesion.Fecha_sesión || ''),
      );
  }, [sesiones, mapaClientes, mesFiltro, verTodosMeses, soloConSaldo, busqueda]);

  const resumen = useMemo(() => {
    let ingresosUsd = 0;
    let senasUsd = 0;
    let saldosUsd = 0;
    let ingresosBs = 0;
    let senasBs = 0;
    let saldosBs = 0;
    let cierresCompletos = 0;
    let conMontoNoNumerico = 0;

    for (const f of filas) {
      const esBs = f.sesion.Moneda === 'Bs a tasa BCV';
      if (f.sesion.Monto_acordado?.trim() && f.acordadoNum === null) {
        conMontoNoNumerico += 1;
      }
      if (esBs) {
        ingresosBs += f.cobradoEstimado;
        senasBs += f.senaNum ?? 0;
        saldosBs += f.saldoNum;
      } else {
        ingresosUsd += f.cobradoEstimado;
        senasUsd += f.senaNum ?? 0;
        saldosUsd += f.saldoNum;
      }
      if (f.acordadoNum !== null && f.saldoNum === 0) {
        cierresCompletos += 1;
      }
    }

    return {
      ingresosUsd,
      senasUsd,
      saldosUsd,
      ingresosBs,
      senasBs,
      saldosBs,
      cierresCompletos,
      conMontoNoNumerico,
    };
  }, [filas]);

  return (
    <div className="space-y-6">
      <section className="dinky-paper-sheet p-5 sm:p-6 space-y-6">
        <BinderClip />

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-5 h-5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
            <div>
              <h2 className="font-heading text-xl font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                Control financiero
              </h2>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                Resumen de ingresos, señas cobradas, saldos pendientes y cierres por sesión (excluye canceladas).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="month"
              value={mesFiltro}
              disabled={verTodosMeses}
              onChange={(e) => setMesFiltro(e.target.value)}
              aria-label="Filtrar por mes"
              className="dinky-input-paper px-3 py-1.5 text-xs font-mono disabled:opacity-50"
            />
            <label className="inline-flex items-center gap-1.5 text-xs text-[var(--color-texto-oscuro)] cursor-pointer">
              <input
                type="checkbox"
                checked={verTodosMeses}
                onChange={(e) => setVerTodosMeses(e.target.checked)}
                className="accent-[var(--color-acento-secundario)]"
              />
              Todo el historial
            </label>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
              <span>{verTodosMeses ? 'Ingresos cobrados' : 'Ingresos del mes'}</span>
              <DollarSign className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
            </div>
            <div className="font-mono text-2xl font-bold text-[var(--color-texto-oscuro)] tabular-nums">
              {formatearMonto(resumen.ingresosUsd, 'USD')}
            </div>
            {resumen.ingresosBs > 0 && (
              <div className="font-mono text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums">
                + {formatearMonto(resumen.ingresosBs, 'Bs a tasa BCV')}
              </div>
            )}
          </div>

          <div className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
              <span>Señas cobradas</span>
              <Wallet className="w-3.5 h-3.5 text-[var(--color-cobre-oscuro)]" aria-hidden="true" />
            </div>
            <div className="font-mono text-2xl font-bold text-[var(--color-texto-oscuro)] tabular-nums">
              {formatearMonto(resumen.senasUsd, 'USD')}
            </div>
            {resumen.senasBs > 0 && (
              <div className="font-mono text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums">
                + {formatearMonto(resumen.senasBs, 'Bs a tasa BCV')}
              </div>
            )}
          </div>

          <div className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
              <span>Saldos pendientes</span>
              <Clock className="w-3.5 h-3.5 text-[var(--color-advertencia)]" aria-hidden="true" />
            </div>
            <div className="font-mono text-2xl font-bold text-[var(--color-acento-secundario)] tabular-nums">
              {formatearMonto(resumen.saldosUsd, 'USD')}
            </div>
            {resumen.saldosBs > 0 && (
              <div className="font-mono text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums">
                + {formatearMonto(resumen.saldosBs, 'Bs a tasa BCV')}
              </div>
            )}
          </div>

          <div className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
              <span>Cierres saldados</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
            </div>
            <div className="font-mono text-2xl font-bold text-[var(--color-texto-oscuro)] tabular-nums">
              {resumen.cierresCompletos}
              <span className="text-sm font-normal text-[var(--color-texto-oscuro-suave)]"> / {filas.length}</span>
            </div>
            <div className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
              Sesiones con saldo en 0
            </div>
          </div>
        </div>

        {resumen.conMontoNoNumerico > 0 && (
          <p className="text-[11px] text-[var(--color-advertencia)] bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-borde)] rounded-[4px] px-3 py-2">
            Nota: {resumen.conMontoNoNumerico} sesión(es) tienen montos en texto o rango (por ejemplo, «$40-$80») y no se suman en los totales automáticos.
          </p>
        )}

        {/* Filtros de tabla */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="w-3.5 h-3.5 text-[var(--color-texto-oscuro-suave)] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por sesión, cliente o método..."
              className="dinky-input-paper w-full pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs text-[var(--color-texto-oscuro)] cursor-pointer">
            <input
              type="checkbox"
              checked={soloConSaldo}
              onChange={(e) => setSoloConSaldo(e.target.checked)}
              className="accent-[var(--color-acento-secundario)]"
            />
            Solo con saldo pendiente
          </label>
        </div>

        {/* Tabla de cierres */}
        {cargando ? (
          <div className="h-48 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
        ) : filas.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--color-texto-oscuro-suave)] dinky-paper-inset rounded-[4px]">
            No hay movimientos financieros para los filtros seleccionados.
          </div>
        ) : (
          <div className="overflow-x-auto border border-[var(--color-texto-oscuro)]/15 rounded-[4px]">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[var(--color-papel-crema)] text-[var(--color-texto-oscuro)] font-heading uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-3 py-2.5 border-b border-[var(--color-texto-oscuro)]/15">Sesión</th>
                  <th className="px-3 py-2.5 border-b border-[var(--color-texto-oscuro)]/15">Cliente</th>
                  <th className="px-3 py-2.5 border-b border-[var(--color-texto-oscuro)]/15">Fecha</th>
                  <th className="px-3 py-2.5 border-b border-[var(--color-texto-oscuro)]/15">Estado</th>
                  <th className="px-3 py-2.5 border-b border-[var(--color-texto-oscuro)]/15">Acordado</th>
                  <th className="px-3 py-2.5 border-b border-[var(--color-texto-oscuro)]/15">Seña</th>
                  <th className="px-3 py-2.5 border-b border-[var(--color-texto-oscuro)]/15">Saldo</th>
                  <th className="px-3 py-2.5 border-b border-[var(--color-texto-oscuro)]/15">Moneda / Método</th>
                  <th className="px-3 py-2.5 border-b border-[var(--color-texto-oscuro)]/15 text-right">Ficha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-texto-oscuro)]/10 bg-white/75">
                {filas.map((f) => (
                  <tr key={f.sesion.ID_sesion} className="hover:bg-[var(--color-papel-claro)]/70">
                    <td className="px-3 py-2.5 font-mono tabular-nums font-semibold text-[var(--color-texto-oscuro)] whitespace-nowrap">
                      {f.sesion.ID_sesion}
                    </td>
                    <td className="px-3 py-2.5 text-[var(--color-texto-oscuro)] max-w-[180px] truncate">
                      {f.cliente?.Nombre ?? f.sesion.Correo_cliente}
                    </td>
                    <td className="px-3 py-2.5 font-mono tabular-nums text-[var(--color-texto-oscuro-suave)] whitespace-nowrap">
                      {f.sesion.Fecha_sesión || 'Sin fecha'}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <EstadoMetalBadge estado={f.sesion.Estado} />
                    </td>
                    <td className="px-3 py-2.5 font-mono tabular-nums whitespace-nowrap">
                      {f.sesion.Monto_acordado || '—'}
                    </td>
                    <td className="px-3 py-2.5 font-mono tabular-nums whitespace-nowrap">
                      {f.sesion.Sena_monto || '—'}
                      {f.sesion.Sena_fecha && (
                        <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">
                          {f.sesion.Sena_fecha}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-mono tabular-nums whitespace-nowrap font-semibold">
                      <span
                        className={
                          f.saldoNum > 0 ? 'text-[var(--color-acento-secundario)]' : 'text-[var(--color-exito)]'
                        }
                      >
                        {f.sesion.Saldo_pendiente ||
                          (f.acordadoNum !== null
                            ? formatearMonto(f.saldoNum, f.sesion.Moneda)
                            : '—')}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[var(--color-texto-oscuro-suave)]">
                      <div>{f.sesion.Moneda || 'USD'}</div>
                      {(f.sesion.Metodo_pago || f.sesion.Sena_metodo) && (
                        <div className="text-[10px]">
                          {f.sesion.Metodo_pago || f.sesion.Sena_metodo}
                          {f.sesion.Tasa_bcv ? ` · BCV ${f.sesion.Tasa_bcv}` : ''}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onVerDetalleSesion(f.sesion.ID_sesion)}
                        className="inline-flex items-center gap-1 text-[var(--color-acento-secundario)] font-medium hover:underline"
                      >
                        Ver
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
