import { normalizarCorreo } from '../engine/archetypeEngine';
import type { Cliente, Sesion } from '../types/dinky';
import { parsearRangoPresupuestoUsd } from './inventarioPricing';
import {
  parsearFechaSesionLocal,
  sesionTieneRitualCompletado,
} from './panelOperativo';
import { obtenerAnalisisPresupuestoDeSesion } from './presupuestoAnalisis';

export const MAX_SESIONES_TENDENCIAS = 300;
export const VENTANA_MESES_TENDENCIAS = 6;
export const MIN_MESES_TENDENCIAS = 2;
export const MENSAJE_TENDENCIAS_INSUFICIENTES =
  'Aún no hay suficientes datos para generar tendencias.';

export const ARQUETIPOS_TENDENCIAS = [
  'Estructuralista',
  'Alquimista',
  'Centinela',
  'Nómada',
  'Ancla',
  'Observador',
] as const;

export type NombreArquetipoTendencia = (typeof ARQUETIPOS_TENDENCIAS)[number];

const MESES_CORTOS_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
] as const;

export interface MesVentanaTendencia {
  clave: string; // YYYY-MM
  etiquetaCorta: string; // Ej. "Jul 26"
  etiquetaLarga: string; // Ej. "Jul 2026"
  anio: number;
  mes: number; // 1..12
}

export interface FilaMatrizMensual {
  clave: string;
  etiqueta: string;
  conteos: number[]; // Alineado con `meses`
  total: number;
}

export interface PuntoPresupuestoMensual {
  claveMes: string;
  etiquetaCorta: string;
  promedioUsd: number | null;
  sesiones: number;
  incluyeRangoAbierto: boolean;
}

export interface FilaConversionMensual {
  claveMes: string;
  etiquetaCorta: string;
  clientesRitual: number;
  clientesAgendaron: number;
  tasaPct: number | null;
}

export interface ReporteTendenciasMensuales {
  meses: MesVentanaTendencia[];
  rangoEtiqueta: string;
  sesionesTotalesRecibidas: number;
  sesionesEvaluadas: number;
  sesionesRecortadas: number;
  sesionesEnVentana: number;
  sesionesSinFecha: number;
  sesionesFuturas: number;
  sesionesPorMes: number[];
  mesesConDatos: number;
  datosInsuficientes: boolean;
  // 1. Arquetipos por mes
  arquetiposPorMes: FilaMatrizMensual[];
  totalArquetiposPorMes: number[];
  totalArquetipos: number;
  // 2. Estilos por mes
  estilosPorMes: FilaMatrizMensual[];
  totalEstilosPorMes: number[];
  totalEstilos: number;
  // 3. Zonas por mes
  zonasPorMes: FilaMatrizMensual[];
  totalZonasPorMes: number[];
  totalZonas: number;
  // 4. Presupuesto promedio del cliente por mes
  presupuestoPorMes: PuntoPresupuestoMensual[];
  mesesConPresupuesto: number;
  promedioGeneralPresupuestoUsd: number | null;
  totalSesionesConPresupuesto: number;
  incluyeRangoAbiertoPresupuesto: boolean;
  // 5. Conversión ritual -> cita por mes
  conversionPorMes: FilaConversionMensual[];
  totalClientesRitualUnicos: number;
  totalClientesConvertidosUnicos: number;
  tasaConversionGlobalPct: number | null;
}

export function formatearYmdLocal(fecha: Date): string {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function construirVentanaMeses(
  fechaReferencia: Date,
  cantidad: number,
): MesVentanaTendencia[] {
  const anioBase = fechaReferencia.getFullYear();
  const mesBase = fechaReferencia.getMonth(); // 0..11
  const meses: MesVentanaTendencia[] = [];
  for (let offset = cantidad - 1; offset >= 0; offset -= 1) {
    const d = new Date(anioBase, mesBase - offset, 1);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const mesCorto = MESES_CORTOS_ES[m - 1];
    const anioCorto = String(y).slice(-2);
    meses.push({
      clave: `${y}-${String(m).padStart(2, '0')}`,
      etiquetaCorta: `${mesCorto} ${anioCorto}`,
      etiquetaLarga: `${mesCorto} ${y}`,
      anio: y,
      mes: m,
    });
  }
  return meses;
}

function obtenerFechaEfectivaSesion(sesion: Sesion): {
  fechaYmd: string;
  mesClave: string;
  tieneFechaCita: boolean;
} | null {
  const parsedCita = parsearFechaSesionLocal(sesion.Fecha_sesión);
  if (parsedCita) {
    return {
      fechaYmd: parsedCita.fechaYmd,
      mesClave: parsedCita.fechaYmd.slice(0, 7),
      tieneFechaCita: true,
    };
  }

  if (Array.isArray(sesion.Historial_estados) && sesion.Historial_estados.length > 0) {
    let menorMs = Number.POSITIVE_INFINITY;
    for (const item of sesion.Historial_estados) {
      const ts = (item?.timestamp ?? '').trim();
      if (!ts) continue;
      const ms = Date.parse(ts);
      if (Number.isFinite(ms) && ms < menorMs) {
        menorMs = ms;
      }
    }
    if (Number.isFinite(menorMs)) {
      const d = new Date(menorMs);
      const ymd = formatearYmdLocal(d);
      return {
        fechaYmd: ymd,
        mesClave: ymd.slice(0, 7),
        tieneFechaCita: false,
      };
    }
  }

  return null;
}

function normalizarEtiquetaVisible(texto: string): string {
  const limpio = texto.trim().replace(/\s+/g, ' ');
  if (!limpio) return '';
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}

function sesionCuentaComoCitaAgendada(
  sesion: Sesion,
  tieneFechaCita: boolean,
): boolean {
  const estado = (sesion.Estado ?? '').trim();
  if (estado === 'Cancelada') return false;
  if (
    estado === 'Confirmada' ||
    estado === 'En proceso' ||
    estado === 'Finalizada'
  ) {
    return true;
  }
  return tieneFechaCita;
}

function resolverClaveCliente(
  sesion: Sesion,
  clientePorCorreo: Map<string, string>,
): string {
  const id = (sesion.Cliente_ID ?? '').trim();
  if (id) return `id:${id}`;
  const correo = normalizarCorreo(sesion.Correo_cliente ?? '');
  if (correo) {
    const idMapeado = clientePorCorreo.get(correo);
    if (idMapeado) return `id:${idMapeado}`;
    return `mail:${correo}`;
  }
  return `ses:${sesion.ID_sesion}`;
}

export function calcularTendenciasMensuales(
  sesiones: readonly Sesion[],
  clientes: readonly Cliente[],
  fechaReferencia: Date = new Date(),
): ReporteTendenciasMensuales {
  const meses = construirVentanaMeses(fechaReferencia, VENTANA_MESES_TENDENCIAS);
  const indicePorMes = new Map<string, number>(
    meses.map((m, idx) => [m.clave, idx]),
  );
  const primerMes = meses[0].clave;
  const ultimoMes = meses[meses.length - 1].clave;
  const rangoEtiqueta = `${meses[0].etiquetaLarga} – ${meses[meses.length - 1].etiquetaLarga}`;

  const clientePorCorreo = new Map<string, string>();
  for (const c of clientes) {
    const correo = normalizarCorreo(c.Correo ?? '');
    if (correo && c.ID_cliente && !clientePorCorreo.has(correo)) {
      clientePorCorreo.set(correo, c.ID_cliente);
    }
  }

  // Enriquecer con fecha efectiva y ordenar de más reciente a más antigua para tomar hasta 300
  const conFecha = sesiones.map((sesion) => ({
    sesion,
    fecha: obtenerFechaEfectivaSesion(sesion),
  }));

  conFecha.sort((a, b) => {
    const fa = a.fecha?.fechaYmd ?? '';
    const fb = b.fecha?.fechaYmd ?? '';
    if (fa !== fb) return fb.localeCompare(fa);
    return (b.sesion.ID_sesion ?? '').localeCompare(a.sesion.ID_sesion ?? '');
  });

  const evaluadas = conFecha.slice(0, MAX_SESIONES_TENDENCIAS);
  const sesionesTotalesRecibidas = sesiones.length;
  const sesionesEvaluadas = evaluadas.length;
  const sesionesRecortadas = Math.max(0, sesionesTotalesRecibidas - sesionesEvaluadas);

  // Registro del mes más reciente con cita agendada (no cancelada) por cliente
  const mesCitaMaxPorCliente = new Map<string, string>();
  for (const { sesion, fecha } of evaluadas) {
    if (!fecha) continue;
    if (!sesionCuentaComoCitaAgendada(sesion, fecha.tieneFechaCita)) continue;
    const claveCli = resolverClaveCliente(sesion, clientePorCorreo);
    const previo = mesCitaMaxPorCliente.get(claveCli);
    if (!previo || fecha.mesClave > previo) {
      mesCitaMaxPorCliente.set(claveCli, fecha.mesClave);
    }
  }

  const sesionesPorMes = new Array<number>(VENTANA_MESES_TENDENCIAS).fill(0);
  let sesionesEnVentana = 0;
  let sesionesSinFecha = 0;
  let sesionesFuturas = 0;

  // Acumuladores
  const conteoArquetipos = new Map<NombreArquetipoTendencia, number[]>(
    ARQUETIPOS_TENDENCIAS.map((a) => [
      a,
      new Array<number>(VENTANA_MESES_TENDENCIAS).fill(0),
    ]),
  );
  const mapaEstilos = new Map<string, { etiqueta: string; conteos: number[] }>();
  const mapaZonas = new Map<string, { etiqueta: string; conteos: number[] }>();

  const sumaPresupuestoMes = new Array<number>(VENTANA_MESES_TENDENCIAS).fill(0);
  const cuentaPresupuestoMes = new Array<number>(VENTANA_MESES_TENDENCIAS).fill(0);
  const abiertoPresupuestoMes = new Array<boolean>(VENTANA_MESES_TENDENCIAS).fill(
    false,
  );

  const clientesRitualPorMes: Set<string>[] = Array.from(
    { length: VENTANA_MESES_TENDENCIAS },
    () => new Set<string>(),
  );
  const primerMesRitualEnVentana = new Map<string, string>();

  for (const { sesion, fecha } of evaluadas) {
    if (!fecha) {
      sesionesSinFecha += 1;
      continue;
    }
    if (fecha.mesClave > ultimoMes) {
      sesionesFuturas += 1;
      continue;
    }
    if (fecha.mesClave < primerMes) {
      continue;
    }
    const idx = indicePorMes.get(fecha.mesClave);
    if (idx === undefined) continue;

    sesionesEnVentana += 1;
    sesionesPorMes[idx] += 1;

    // 1. Arquetipo
    const arq = (sesion.Arquetipo ?? '').trim() as NombreArquetipoTendencia;
    const filaArq = conteoArquetipos.get(arq);
    if (filaArq) {
      filaArq[idx] += 1;
    }

    // 2. Estilo (prioriza el estilo elegido/editado de la sesión; si está vacío usa el recomendado)
    const estiloRaw =
      (sesion.Estilo ?? '').trim() || (sesion.Estilo_recomendado ?? '').trim();
    const estiloVisible = normalizarEtiquetaVisible(estiloRaw);
    if (estiloVisible) {
      const clave = estiloVisible.toLocaleLowerCase('es');
      const previo = mapaEstilos.get(clave);
      if (previo) {
        previo.conteos[idx] += 1;
      } else {
        const conteos = new Array<number>(VENTANA_MESES_TENDENCIAS).fill(0);
        conteos[idx] = 1;
        mapaEstilos.set(clave, { etiqueta: estiloVisible, conteos });
      }
    }

    // 3. Zonas (soporta sesiones multipieza y omite "Por definir" de rituales sin cita)
    const zonasSesion =
      Array.isArray(sesion.Piezas) && sesion.Piezas.length > 0
        ? sesion.Piezas.map((p) => p.Zona || '').filter(Boolean)
        : [sesion.Zona || ''];
    for (const zRaw of zonasSesion) {
      const zonaVisible = normalizarEtiquetaVisible(zRaw);
      if (!zonaVisible) continue;
      const clave = zonaVisible.toLocaleLowerCase('es');
      if (clave === 'por definir') continue;
      const previo = mapaZonas.get(clave);
      if (previo) {
        previo.conteos[idx] += 1;
      } else {
        const conteos = new Array<number>(VENTANA_MESES_TENDENCIAS).fill(0);
        conteos[idx] = 1;
        mapaZonas.set(clave, { etiqueta: zonaVisible, conteos });
      }
    }

    // 4. Presupuesto promedio del cliente (solo datos propios de la sesión)
    let textoPresupuesto = (sesion.Presupuesto_cliente ?? '').trim();
    if (!textoPresupuesto && sesion.Analisis_presupuesto) {
      const analisis = obtenerAnalisisPresupuestoDeSesion({
        analisisPresupuesto: sesion.Analisis_presupuesto,
      });
      textoPresupuesto = (analisis?.presupuestoCliente ?? '').trim();
    }
    const rangoPres = parsearRangoPresupuestoUsd(textoPresupuesto);
    if (rangoPres && rangoPres.mid > 0) {
      sumaPresupuestoMes[idx] += rangoPres.mid;
      cuentaPresupuestoMes[idx] += 1;
      if (rangoPres.esAbierto) {
        abiertoPresupuestoMes[idx] = true;
      }
    }

    // 5. Ritual completado (para conversión ritual -> cita por mes)
    if (sesionTieneRitualCompletado(sesion)) {
      const claveCli = resolverClaveCliente(sesion, clientePorCorreo);
      clientesRitualPorMes[idx].add(claveCli);
      const previoMes = primerMesRitualEnVentana.get(claveCli);
      if (!previoMes || fecha.mesClave < previoMes) {
        primerMesRitualEnVentana.set(claveCli, fecha.mesClave);
      }
    }
  }

  const mesesConDatos = sesionesPorMes.filter((n) => n > 0).length;
  const datosInsuficientes = mesesConDatos < MIN_MESES_TENDENCIAS;

  // Matriz de arquetipos
  const totalArquetiposPorMes = new Array<number>(VENTANA_MESES_TENDENCIAS).fill(0);
  const arquetiposPorMes: FilaMatrizMensual[] = ARQUETIPOS_TENDENCIAS.map((arq) => {
    const conteos = conteoArquetipos.get(arq)!;
    let total = 0;
    for (let i = 0; i < conteos.length; i += 1) {
      total += conteos[i];
      totalArquetiposPorMes[i] += conteos[i];
    }
    return { clave: arq, etiqueta: arq, conteos, total };
  });
  const totalArquetipos = totalArquetiposPorMes.reduce((acc, n) => acc + n, 0);

  // Matriz de estilos
  const totalEstilosPorMes = new Array<number>(VENTANA_MESES_TENDENCIAS).fill(0);
  const estilosPorMes: FilaMatrizMensual[] = Array.from(mapaEstilos.entries())
    .map(([clave, { etiqueta, conteos }]) => {
      let total = 0;
      for (let i = 0; i < conteos.length; i += 1) {
        total += conteos[i];
        totalEstilosPorMes[i] += conteos[i];
      }
      return { clave, etiqueta, conteos, total };
    })
    .sort(
      (a, b) =>
        b.total - a.total || a.etiqueta.localeCompare(b.etiqueta, 'es'),
    );
  const totalEstilos = totalEstilosPorMes.reduce((acc, n) => acc + n, 0);

  // Matriz de zonas
  const totalZonasPorMes = new Array<number>(VENTANA_MESES_TENDENCIAS).fill(0);
  const zonasPorMes: FilaMatrizMensual[] = Array.from(mapaZonas.entries())
    .map(([clave, { etiqueta, conteos }]) => {
      let total = 0;
      for (let i = 0; i < conteos.length; i += 1) {
        total += conteos[i];
        totalZonasPorMes[i] += conteos[i];
      }
      return { clave, etiqueta, conteos, total };
    })
    .sort(
      (a, b) =>
        b.total - a.total || a.etiqueta.localeCompare(b.etiqueta, 'es'),
    );
  const totalZonas = totalZonasPorMes.reduce((acc, n) => acc + n, 0);

  // Presupuesto promedio por mes
  let sumaPresupuestoTotal = 0;
  let totalSesionesConPresupuesto = 0;
  let mesesConPresupuesto = 0;
  let incluyeRangoAbiertoPresupuesto = false;

  const presupuestoPorMes: PuntoPresupuestoMensual[] = meses.map((m, idx) => {
    const cuenta = cuentaPresupuestoMes[idx];
    const suma = sumaPresupuestoMes[idx];
    const abierto = abiertoPresupuestoMes[idx];
    if (abierto) incluyeRangoAbiertoPresupuesto = true;
    if (cuenta > 0) {
      mesesConPresupuesto += 1;
      sumaPresupuestoTotal += suma;
      totalSesionesConPresupuesto += cuenta;
    }
    return {
      claveMes: m.clave,
      etiquetaCorta: m.etiquetaCorta,
      promedioUsd: cuenta > 0 ? Math.round((suma / cuenta) * 100) / 100 : null,
      sesiones: cuenta,
      incluyeRangoAbierto: abierto,
    };
  });

  const promedioGeneralPresupuestoUsd =
    totalSesionesConPresupuesto > 0
      ? Math.round((sumaPresupuestoTotal / totalSesionesConPresupuesto) * 100) /
        100
      : null;

  // Conversión ritual -> cita por mes (clientes únicos con ritual en el mes que agendan en ese mes o posterior)
  const conversionPorMes: FilaConversionMensual[] = meses.map((m, idx) => {
    const setRitual = clientesRitualPorMes[idx];
    let agendaron = 0;
    for (const claveCli of setRitual) {
      const mesCitaMax = mesCitaMaxPorCliente.get(claveCli);
      if (mesCitaMax && mesCitaMax >= m.clave) {
        agendaron += 1;
      }
    }
    const clientesRitual = setRitual.size;
    return {
      claveMes: m.clave,
      etiquetaCorta: m.etiquetaCorta,
      clientesRitual,
      clientesAgendaron: agendaron,
      tasaPct:
        clientesRitual > 0
          ? Math.round((agendaron / clientesRitual) * 100)
          : null,
    };
  });

  const totalClientesRitualUnicos = primerMesRitualEnVentana.size;
  let totalClientesConvertidosUnicos = 0;
  for (const [claveCli, primerMesRitual] of primerMesRitualEnVentana.entries()) {
    const mesCitaMax = mesCitaMaxPorCliente.get(claveCli);
    if (mesCitaMax && mesCitaMax >= primerMesRitual) {
      totalClientesConvertidosUnicos += 1;
    }
  }
  const tasaConversionGlobalPct =
    totalClientesRitualUnicos > 0
      ? Math.round(
          (totalClientesConvertidosUnicos / totalClientesRitualUnicos) * 100,
        )
      : null;

  return {
    meses,
    rangoEtiqueta,
    sesionesTotalesRecibidas,
    sesionesEvaluadas,
    sesionesRecortadas,
    sesionesEnVentana,
    sesionesSinFecha,
    sesionesFuturas,
    sesionesPorMes,
    mesesConDatos,
    datosInsuficientes,
    arquetiposPorMes,
    totalArquetiposPorMes,
    totalArquetipos,
    estilosPorMes,
    totalEstilosPorMes,
    totalEstilos,
    zonasPorMes,
    totalZonasPorMes,
    totalZonas,
    presupuestoPorMes,
    mesesConPresupuesto,
    promedioGeneralPresupuestoUsd,
    totalSesionesConPresupuesto,
    incluyeRangoAbiertoPresupuesto,
    conversionPorMes,
    totalClientesRitualUnicos,
    totalClientesConvertidosUnicos,
    tasaConversionGlobalPct,
  };
}
