import { BRAND_CONFIG } from '../config/marca';
import {
  MENSAJE_SIN_DATOS_CIERRES,
  type ReporteCierresMensuales,
} from './estadisticasCierres';
import {
  type FilaMatrizMensual,
  formatearYmdLocal,
  MAX_SESIONES_TENDENCIAS,
  MENSAJE_TENDENCIAS_INSUFICIENTES,
  type ReporteTendenciasMensuales,
} from './estadisticasTendencias';

export const MENSAJE_SIN_DATOS_EXPORTAR_CSV = 'No hay datos para exportar.';

type CeldaCsv = string | number | null | undefined;

function escaparCeldaCsv(valor: CeldaCsv): string {
  if (valor === null || valor === undefined) return '';
  if (typeof valor === 'number') {
    return Number.isFinite(valor) ? String(valor) : '';
  }
  let texto = String(valor);
  // Neutralizar inyección de fórmulas en celdas de texto al abrir en hojas de cálculo
  if (/^[=+\-@\t\r]/.test(texto)) {
    texto = `'${texto}`;
  }
  if (/[",\r\n]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

function filaCsv(celdas: CeldaCsv[]): string {
  return celdas.map(escaparCeldaCsv).join(',');
}

function formatearFechaHoraLocal(fecha: Date): string {
  const ymd = formatearYmdLocal(fecha);
  const hh = String(fecha.getHours()).padStart(2, '0');
  const mm = String(fecha.getMinutes()).padStart(2, '0');
  return `${ymd} ${hh}:${mm}`;
}

function agregarMatrizMensual(
  lineas: string[],
  titulo: string,
  columnaNombre: string,
  clavesMes: string[],
  filas: FilaMatrizMensual[],
  totalesPorMes: number[],
  totalGeneral: number,
  mensajeVacio: string,
): void {
  lineas.push(filaCsv([titulo]));
  if (filas.length === 0) {
    lineas.push(filaCsv([mensajeVacio]));
    lineas.push('');
    return;
  }
  lineas.push(filaCsv([columnaNombre, ...clavesMes, 'Total']));
  for (const f of filas) {
    lineas.push(filaCsv([f.etiqueta, ...f.conteos, f.total]));
  }
  lineas.push(filaCsv(['Total', ...totalesPorMes, totalGeneral]));
  lineas.push('');
}

export interface GenerarCsvReportesInput {
  tendencias: ReporteTendenciasMensuales;
  cierres: ReporteCierresMensuales;
  fechaGeneracion?: Date;
  notaInventarioIncompleto?: string | null;
}

export function hayDatosParaExportarReportes(
  tendencias: ReporteTendenciasMensuales,
  cierres: ReporteCierresMensuales,
): boolean {
  return !tendencias.datosInsuficientes || cierres.tieneDatos;
}

export function construirCsvReportesEstadisticas({
  tendencias,
  cierres,
  fechaGeneracion = new Date(),
  notaInventarioIncompleto,
}: GenerarCsvReportesInput): { contenido: string; nombreArchivo: string } {
  const lineas: string[] = [];
  const clavesMesTend = tendencias.meses.map((m) => m.clave);

  // Encabezado del archivo
  lineas.push(filaCsv([`${BRAND_CONFIG.nombreEstudio} - Reportes de Estadísticas`]));
  lineas.push(
    filaCsv(['Fecha de generación', formatearFechaHoraLocal(fechaGeneracion)]),
  );
  lineas.push(filaCsv(['Período analizado', tendencias.rangoEtiqueta]));
  lineas.push(
    filaCsv([
      'Base tendencias',
      `${tendencias.sesionesEvaluadas} de ${tendencias.sesionesTotalesRecibidas} sesiones (máx. ${MAX_SESIONES_TENDENCIAS} más recientes)`,
    ]),
  );
  lineas.push('');

  // --- SECCIÓN TENDENCIAS ---
  lineas.push(filaCsv(['SECCION: TENDENCIAS (ULTIMOS 6 MESES)']));
  lineas.push('');

  if (tendencias.datosInsuficientes) {
    lineas.push(filaCsv([MENSAJE_TENDENCIAS_INSUFICIENTES]));
    lineas.push('');
  } else {
    agregarMatrizMensual(
      lineas,
      'Arquetipos por mes',
      'Arquetipo',
      clavesMesTend,
      tendencias.totalArquetipos > 0 ? tendencias.arquetiposPorMes : [],
      tendencias.totalArquetiposPorMes,
      tendencias.totalArquetipos,
      'Sin sesiones con arquetipo definido en el período.',
    );

    agregarMatrizMensual(
      lineas,
      'Estilos más pedidos por mes',
      'Estilo',
      clavesMesTend,
      tendencias.estilosPorMes,
      tendencias.totalEstilosPorMes,
      tendencias.totalEstilos,
      'Sin sesiones con estilo registrado en el período.',
    );

    agregarMatrizMensual(
      lineas,
      'Zonas más tatuadas por mes',
      'Zona del cuerpo',
      clavesMesTend,
      tendencias.zonasPorMes,
      tendencias.totalZonasPorMes,
      tendencias.totalZonas,
      'Sin zonas corporales registradas en el período.',
    );

    lineas.push(filaCsv(['Presupuesto promedio del cliente por mes (USD)']));
    if (tendencias.mesesConPresupuesto === 0) {
      lineas.push(
        filaCsv(['Sin presupuestos del cliente registrados en el período.']),
      );
    } else {
      lineas.push(filaCsv(['Mes', 'Promedio USD', 'Sesiones con dato']));
      for (const p of tendencias.presupuestoPorMes) {
        lineas.push(filaCsv([p.claveMes, p.promedioUsd, p.sesiones]));
      }
      lineas.push(
        filaCsv([
          'Total período',
          tendencias.promedioGeneralPresupuestoUsd,
          tendencias.totalSesionesConPresupuesto,
        ]),
      );
    }
    lineas.push('');

    lineas.push(filaCsv(['Tasa de conversión (ritual a cita) por mes']));
    if (tendencias.totalClientesRitualUnicos === 0) {
      lineas.push(
        filaCsv(['Sin sesiones con ritual completado en el período.']),
      );
    } else {
      lineas.push(
        filaCsv([
          'Mes',
          'Clientes con ritual',
          'Agendaron cita',
          'Tasa de conversión %',
        ]),
      );
      for (const f of tendencias.conversionPorMes) {
        lineas.push(
          filaCsv([
            f.claveMes,
            f.clientesRitual,
            f.clientesAgendaron,
            f.tasaPct,
          ]),
        );
      }
      lineas.push(
        filaCsv([
          'Total (únicos)',
          tendencias.totalClientesRitualUnicos,
          tendencias.totalClientesConvertidosUnicos,
          tendencias.tasaConversionGlobalPct,
        ]),
      );
    }
    lineas.push('');
  }

  // --- SECCIÓN CIERRES ---
  lineas.push(filaCsv(['SECCION: CIERRES (ULTIMOS 6 MESES)']));
  if (notaInventarioIncompleto) {
    lineas.push(filaCsv(['Nota', notaInventarioIncompleto]));
  }
  lineas.push('');

  if (!cierres.tieneDatos) {
    lineas.push(filaCsv([MENSAJE_SIN_DATOS_CIERRES]));
  } else {
    lineas.push(
      filaCsv([
        'Mes',
        'Sesiones finalizadas',
        'Ingresos USD',
        'Ingresos Bs (BCV)',
        'Gastos material receta USD',
        'Gastos entradas inventario USD',
        'Gastos totales USD',
        'Margen USD',
        'Margen %',
        'Seña cobrada USD',
        'Seña cobrada Bs (BCV)',
        'Saldo pendiente USD',
        'Saldo pendiente Bs (BCV)',
      ]),
    );
    for (const f of cierres.filas) {
      lineas.push(
        filaCsv([
          f.claveMes,
          f.sesionesFinalizadas,
          f.ingresosUsd,
          f.ingresosBs,
          f.gastoMaterialRecetaUsd,
          f.gastoEntradasInventarioUsd,
          f.gastosTotalUsd,
          f.margenUsd,
          f.margenPct,
          f.senasUsd,
          f.senasBs,
          f.saldosUsd,
          f.saldosBs,
        ]),
      );
    }
    lineas.push(
      filaCsv([
        'Total 6 meses',
        cierres.totalSesionesFinalizadas,
        cierres.totalIngresosUsd,
        cierres.totalIngresosBs,
        cierres.totalGastoMaterialRecetaUsd,
        cierres.totalGastoEntradasInventarioUsd,
        cierres.totalGastosUsd,
        cierres.totalMargenUsd,
        cierres.totalMargenPct,
        cierres.totalSenasUsd,
        cierres.totalSenasBs,
        cierres.totalSaldosUsd,
        cierres.totalSaldosBs,
      ]),
    );
  }

  const contenido = `\uFEFF${lineas.join('\r\n')}`;
  const nombreArchivo = `${BRAND_CONFIG.prefijoArchivo.toLowerCase()}-reportes-${formatearYmdLocal(fechaGeneracion)}.csv`;
  return { contenido, nombreArchivo };
}
