import { extraerYLimpiarPagoDeNotas } from '../components/MontoAcordadoField';
import { normalizarCorreo } from '../engine/archetypeEngine';
import {
  type Cliente,
  MARCA_MIGRACION_PENDIENTE,
  type Sesion,
} from '../types/dinky';
import { evaluarSesionDiagnosticaQ2 } from './diagnosticoSesionRegla';
import {
  extraerYLimpiarPresupuestoDeNotas,
  obtenerAnalisisPresupuestoDeSesion,
} from './presupuestoAnalisis';

export const PREFIJO_SESION_DIAGNOSTICA_DERIVADA =
  'Sesión diagnóstica previa al tatuaje';

export type FiltroEspecialSesion =
  | 'sin_migrar'
  | 'presupuesto_atipico'
  | 'diagnostica'
  | 'proximas_48h';

export const ETIQUETAS_FILTRO_ESPECIAL_SESION: Record<
  FiltroEspecialSesion,
  string
> = {
  sin_migrar: 'Sesiones sin migrar',
  presupuesto_atipico: 'Sesiones con presupuesto atípico',
  diagnostica: 'Sesiones que requieren sesión diagnóstica',
  proximas_48h: 'Citas que vencen en menos de 48 horas',
};

export type DestinoRecordatorio =
  | {
      vista: 'sesiones';
      filtroEstado?: string;
      filtroEspecial?: FiltroEspecialSesion;
    }
  | { vista: 'clientes'; filtroRitualRecurrente?: boolean }
  | { vista: 'inventario' }
  | { vista: 'backup' }
  | { vista: 'errores' };

export type RecordatorioId =
  | 'pendientes_confirmar'
  | 'sin_migrar'
  | 'ritual_repetido'
  | 'sin_backup_semana'
  | 'errores_sin_revisar'
  | 'presupuesto_atipico'
  | 'requieren_diagnostica'
  | 'vencen_48h';

export interface RecordatorioAlerta {
  id: RecordatorioId;
  mensaje: string;
  detalle?: string;
  cantidad?: number;
  tono: 'alerta' | 'critico' | 'cobre' | 'neutral';
  etiquetaPrioridad: string;
  etiquetaEnlace: string;
  destino: DestinoRecordatorio;
}

export interface SesionDiagnosticaPendiente {
  sesion: Sesion;
  cliente: Cliente | null;
  motivo: string;
  totalCm: number;
}

export interface ResumenIngresosDia {
  totalUsd: number;
  conAcordado: number;
  conEstimado: number;
  sinMonto: number;
}

export function fechaLocalHoyYYYYMMDD(base: Date = new Date()): string {
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parsearFechaSesionLocal(
  fechaStr: string | undefined | null,
): { fecha: Date; tieneHora: boolean; fechaYmd: string } | null {
  const limpio = (fechaStr ?? '').trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2}))?/.exec(limpio);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const tieneHora = match[4] !== undefined && match[5] !== undefined;
  const hh = tieneHora ? Number(match[4]) : 0;
  const mm = tieneHora ? Number(match[5]) : 0;
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  const fecha = new Date(y, m - 1, d, hh, mm, 0, 0);
  if (
    fecha.getFullYear() !== y ||
    fecha.getMonth() !== m - 1 ||
    fecha.getDate() !== d
  ) {
    return null;
  }
  return {
    fecha,
    tieneHora,
    fechaYmd: `${match[1]}-${match[2]}-${match[3]}`,
  };
}

export function esMismaFechaHoy(
  fechaStr: string | undefined | null,
  hoyStr: string = fechaLocalHoyYYYYMMDD(),
): boolean {
  const parsed = parsearFechaSesionLocal(fechaStr);
  return Boolean(parsed && parsed.fechaYmd === hoyStr);
}

export function extraerHoraDeSesion(sesion: Sesion): string {
  const horaCampo = (sesion.Hora_sesión ?? '').trim();
  if (/^([01]\d|2[0-3]):[0-5]\d$/.test(horaCampo)) {
    return horaCampo;
  }
  const limpio = (sesion.Fecha_sesión ?? '').trim();
  const match = /[T\s](\d{2}:\d{2})/.exec(limpio);
  if (match) return match[1];
  return 'Sin hora';
}

export function sesionEsDiagnosticaDerivada(sesion: Sesion): boolean {
  const notas = sesion.Notas_sesión ?? '';
  const est = (sesion.Sesiones_estimadas ?? '').toLowerCase();
  return (
    notas.includes(PREFIJO_SESION_DIAGNOSTICA_DERIVADA) ||
    est.includes('sesión diagnóstica')
  );
}

export function sesionTieneRitualCompletado(sesion: Sesion): boolean {
  if (sesionEsDiagnosticaDerivada(sesion)) return false;
  const bloquesCompletos = Boolean(
    (sesion.Bloque_I ?? '').trim() &&
      (sesion.Bloque_II ?? '').trim() &&
      (sesion.Bloque_III ?? '').trim() &&
      (sesion.Bloque_IV ?? '').trim(),
  );
  const arq = (sesion.Arquetipo ?? '').trim();
  const arquetipoDefinido = Boolean(arq && arq !== 'No definido');
  return bloquesCompletos || arquetipoDefinido;
}

export function construirMapaClientes(clientes: Cliente[]): {
  porId: Map<string, Cliente>;
  porCorreo: Map<string, Cliente>;
} {
  const porId = new Map<string, Cliente>();
  const porCorreo = new Map<string, Cliente>();
  for (const c of clientes) {
    if (c.ID_cliente) porId.set(c.ID_cliente, c);
    const correo = normalizarCorreo(c.Correo);
    if (correo && !porCorreo.has(correo)) porCorreo.set(correo, c);
  }
  return { porId, porCorreo };
}

export function buscarClienteDeSesion(
  sesion: Sesion,
  mapa: { porId: Map<string, Cliente>; porCorreo: Map<string, Cliente> },
): Cliente | null {
  if (sesion.Cliente_ID && mapa.porId.has(sesion.Cliente_ID)) {
    return mapa.porId.get(sesion.Cliente_ID) ?? null;
  }
  const correo = normalizarCorreo(sesion.Correo_cliente);
  return correo ? mapa.porCorreo.get(correo) ?? null : null;
}

export function contarRitualesDeCliente(
  cliente: Cliente,
  sesiones: Sesion[],
): number {
  const correoNorm = normalizarCorreo(cliente.Correo);
  let total = 0;
  for (const s of sesiones) {
    if (!sesionTieneRitualCompletado(s)) continue;
    const coincideId = Boolean(cliente.ID_cliente && s.Cliente_ID === cliente.ID_cliente);
    const coincideCorreo = Boolean(
      correoNorm && normalizarCorreo(s.Correo_cliente) === correoNorm,
    );
    if (coincideId || coincideCorreo) {
      total += 1;
    }
  }
  return total;
}

export function contarRitualesPorClienteId(
  clientes: Cliente[],
  sesiones: Sesion[],
): Map<string, number> {
  const mapa = construirMapaClientes(clientes);
  const conteos = new Map<string, number>();
  for (const s of sesiones) {
    if (!sesionTieneRitualCompletado(s)) continue;
    const cli = buscarClienteDeSesion(s, mapa);
    if (!cli) continue;
    conteos.set(cli.ID_cliente, (conteos.get(cli.ID_cliente) ?? 0) + 1);
  }
  return conteos;
}

export function obtenerVecesRitualGuardado(cliente: Cliente): number {
  if (
    typeof cliente.Veces_ritual === 'number' &&
    Number.isFinite(cliente.Veces_ritual) &&
    cliente.Veces_ritual > 0
  ) {
    return Math.min(10000, Math.floor(cliente.Veces_ritual));
  }
  return 0;
}

export function obtenerVecesRitualCliente(
  cliente: Cliente,
  sesiones: Sesion[],
): number {
  return Math.max(
    obtenerVecesRitualGuardado(cliente),
    contarRitualesDeCliente(cliente, sesiones),
  );
}

export function sesionRequiereMigracionORevision(sesion: Sesion): boolean {
  const faltaCampo =
    sesion.Tipo_monto === undefined ||
    sesion.Notas_pago === undefined ||
    sesion.Presupuesto_cliente === undefined ||
    sesion.Analisis_presupuesto === undefined;
  if (faltaCampo) return true;
  if ((sesion.Notas_sesión ?? '').includes(MARCA_MIGRACION_PENDIENTE)) {
    return true;
  }
  const pagoExt = extraerYLimpiarPagoDeNotas(sesion.Notas_sesión ?? '');
  const presExt = extraerYLimpiarPresupuestoDeNotas(pagoExt.notasLimpias);
  return pagoExt.encontrado || presExt.encontrado;
}

export function sesionTienePresupuestoAtipico(
  sesion: Sesion,
  cliente?: Cliente | null,
): boolean {
  if (sesion.Estado === 'Cancelada' || sesion.Estado === 'Finalizada') {
    return false;
  }
  const analisis = obtenerAnalisisPresupuestoDeSesion({
    analisisPresupuesto: sesion.Analisis_presupuesto,
    presupuestoCliente: sesion.Presupuesto_cliente,
    presupuestoArquetipo: sesion.Presupuesto_estimado,
    notasCliente: cliente?.Notas,
  });
  return analisis?.estado === 'Atípico';
}

export function obtenerOrigenesConDiagnosticaAgendada(
  sesiones: Sesion[],
): Set<string> {
  const origenes = new Set<string>();
  for (const s of sesiones) {
    if (s.Estado === 'Cancelada') continue;
    if (!sesionEsDiagnosticaDerivada(s)) continue;
    const match = /\(origen:\s*([a-zA-Z0-9_-]+)\)/.exec(s.Notas_sesión ?? '');
    if (match?.[1]) {
      origenes.add(match[1]);
    }
  }
  return origenes;
}

export function sesionRequiereDiagnosticaActiva(
  sesion: Sesion,
  cliente: Cliente | null,
  origenesConDiagnostica?: Set<string>,
): { requiere: boolean; motivo: string; totalCm: number } {
  if (sesion.Estado === 'Cancelada' || sesion.Estado === 'Finalizada') {
    return { requiere: false, motivo: '', totalCm: 0 };
  }
  if (sesionEsDiagnosticaDerivada(sesion)) {
    return { requiere: false, motivo: '', totalCm: 0 };
  }
  if (origenesConDiagnostica?.has(sesion.ID_sesion)) {
    return { requiere: false, motivo: '', totalCm: 0 };
  }
  const diag = evaluarSesionDiagnosticaQ2({
    piezas: sesion.Piezas,
    tamano: sesion.Tamaño,
    tamanoRecomendado: sesion.Tamaño_recomendado,
    bloqueIII: sesion.Bloque_III,
    estiloRecomendado: sesion.Estilo_recomendado,
    estilo: sesion.Estilo,
    estiloDeseado: cliente?.Estilo_deseado,
    nivelDetalle: sesion.Nivel_detalle,
    nivelDetalleDeseado: cliente?.Nivel_detalle_deseado,
  });
  return {
    requiere: diag.requiere,
    motivo: diag.motivo,
    totalCm: diag.totalCm,
  };
}

export function obtenerSesionesRequierenDiagnostica(
  sesiones: Sesion[],
  clientes: Cliente[],
): SesionDiagnosticaPendiente[] {
  const mapa = construirMapaClientes(clientes);
  const origenes = obtenerOrigenesConDiagnosticaAgendada(sesiones);
  const resultado: SesionDiagnosticaPendiente[] = [];

  for (const s of sesiones) {
    const cliente = buscarClienteDeSesion(s, mapa);
    const evalDiag = sesionRequiereDiagnosticaActiva(s, cliente, origenes);
    if (evalDiag.requiere) {
      resultado.push({
        sesion: s,
        cliente,
        motivo: evalDiag.motivo,
        totalCm: evalDiag.totalCm,
      });
    }
  }

  return resultado.sort((a, b) => {
    const fa = (a.sesion.Fecha_sesión || '').trim() || '9999-99-99';
    const fb = (b.sesion.Fecha_sesión || '').trim() || '9999-99-99';
    if (fa !== fb) return fa.localeCompare(fb);
    return a.sesion.ID_sesion.localeCompare(b.sesion.ID_sesion);
  });
}

export function sesionVenceEnMenosDe48Horas(
  sesion: Sesion,
  ahora: Date = new Date(),
): boolean {
  if (sesion.Estado !== 'Pendiente' && sesion.Estado !== 'Confirmada') {
    return false;
  }
  const parsed = parsearFechaSesionLocal(sesion.Fecha_sesión);
  if (!parsed) return false;

  const inicioHoy = new Date(
    ahora.getFullYear(),
    ahora.getMonth(),
    ahora.getDate(),
    0,
    0,
    0,
    0,
  ).getTime();

  const limiteMs = ahora.getTime() + 48 * 3_600_000;
  const fechaMs = parsed.fecha.getTime();

  if (parsed.tieneHora) {
    return fechaMs >= inicioHoy && fechaMs < limiteMs;
  }
  return fechaMs >= inicioHoy && fechaMs <= limiteMs;
}

export function parsearMontoNumericoUsd(
  texto: string | undefined | null,
): number | null {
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

export function formatearUsd(valor: number): string {
  if (!Number.isFinite(valor)) return '$0';
  const redondeado = Math.round(valor * 100) / 100;
  return Number.isInteger(redondeado)
    ? `$${redondeado}`
    : `$${redondeado.toFixed(2)}`;
}

export function calcularIngresosEstimadosDia(
  citasHoy: Sesion[],
): ResumenIngresosDia {
  let totalUsd = 0;
  let conAcordado = 0;
  let conEstimado = 0;
  let sinMonto = 0;

  for (const s of citasHoy) {
    if (s.Estado === 'Cancelada') continue;
    const acordado = parsearMontoNumericoUsd(s.Monto_acordado);
    if (acordado !== null && acordado > 0) {
      totalUsd += acordado;
      conAcordado += 1;
      continue;
    }
    const estimado = parsearMontoNumericoUsd(s.Presupuesto_estimado);
    if (estimado !== null && estimado > 0) {
      totalUsd += estimado;
      conEstimado += 1;
      continue;
    }
    sinMonto += 1;
  }

  return {
    totalUsd: Math.round(totalUsd * 100) / 100,
    conAcordado,
    conEstimado,
    sinMonto,
  };
}

export function cumpleFiltroEspecialSesion(
  sesion: Sesion,
  filtro: FiltroEspecialSesion,
  cliente: Cliente | null,
  origenesConDiagnostica?: Set<string>,
  ahora: Date = new Date(),
): boolean {
  if (filtro === 'sin_migrar') {
    return sesionRequiereMigracionORevision(sesion);
  }
  if (filtro === 'presupuesto_atipico') {
    return sesionTienePresupuestoAtipico(sesion, cliente);
  }
  if (filtro === 'diagnostica') {
    return sesionRequiereDiagnosticaActiva(sesion, cliente, origenesConDiagnostica)
      .requiere;
  }
  return sesionVenceEnMenosDe48Horas(sesion, ahora);
}

export function calcularRecordatoriosOperativos(input: {
  clientes: Cliente[];
  sesiones: Sesion[];
  erroresCount: number;
  erroresAproximado?: boolean;
  ultimoBackupIso: string | null;
  ahora?: Date;
}): RecordatorioAlerta[] {
  const ahora = input.ahora ?? new Date();
  const { clientes, sesiones, erroresCount, erroresAproximado, ultimoBackupIso } =
    input;
  const mapa = construirMapaClientes(clientes);
  const origenesDiag = obtenerOrigenesConDiagnosticaAgendada(sesiones);
  const ritualesPorCliente = contarRitualesPorClienteId(clientes, sesiones);

  let pendientesConfirmar = 0;
  let sinMigrar = 0;
  let presupuestoAtipico = 0;
  let requierenDiagnostica = 0;
  let vencen48h = 0;

  for (const s of sesiones) {
    const cli = buscarClienteDeSesion(s, mapa);
    if (s.Estado === 'Pendiente') pendientesConfirmar += 1;
    if (sesionRequiereMigracionORevision(s)) sinMigrar += 1;
    if (sesionTienePresupuestoAtipico(s, cli)) presupuestoAtipico += 1;
    if (sesionRequiereDiagnosticaActiva(s, cli, origenesDiag).requiere) {
      requierenDiagnostica += 1;
    }
    if (sesionVenceEnMenosDe48Horas(s, ahora)) vencen48h += 1;
  }

  let clientesRitualRepetido = 0;
  for (const c of clientes) {
    const veces = Math.max(
      obtenerVecesRitualGuardado(c),
      ritualesPorCliente.get(c.ID_cliente) ?? 0,
    );
    if (veces > 3) clientesRitualRepetido += 1;
  }

  let sinBackupSemana = true;
  let diasSinBackup: number | null = null;
  if (ultimoBackupIso) {
    const ms = Date.parse(ultimoBackupIso);
    if (Number.isFinite(ms)) {
      const diffMs = ahora.getTime() - ms;
      diasSinBackup = Math.max(0, Math.floor(diffMs / 86_400_000));
      sinBackupSemana = diffMs >= 7 * 86_400_000;
    }
  }

  const alertas: RecordatorioAlerta[] = [];

  if (vencen48h > 0) {
    alertas.push({
      id: 'vencen_48h',
      mensaje:
        vencen48h === 1
          ? 'Tienes 1 cita que vence en menos de 48 horas.'
          : `Tienes ${vencen48h} citas que vencen en menos de 48 horas.`,
      detalle: 'Revisa confirmación, abono y preparación antes de la ventana de 48 h.',
      cantidad: vencen48h,
      tono: 'critico',
      etiquetaPrioridad: 'Urgente',
      etiquetaEnlace: 'Ver en Sesiones',
      destino: { vista: 'sesiones', filtroEspecial: 'proximas_48h' },
    });
  }

  if (pendientesConfirmar > 0) {
    alertas.push({
      id: 'pendientes_confirmar',
      mensaje:
        pendientesConfirmar === 1
          ? 'Tienes 1 cita pendiente de confirmar.'
          : `Tienes ${pendientesConfirmar} citas pendientes de confirmar.`,
      detalle: 'Sesiones en estado Pendiente esperando confirmación o fecha.',
      cantidad: pendientesConfirmar,
      tono: 'alerta',
      etiquetaPrioridad: 'Agenda',
      etiquetaEnlace: 'Ver en Sesiones',
      destino: { vista: 'sesiones', filtroEstado: 'Pendiente' },
    });
  }

  if (erroresCount > 0) {
    const sufijo = erroresAproximado ? '+' : '';
    alertas.push({
      id: 'errores_sin_revisar',
      mensaje:
        erroresCount === 1 && !erroresAproximado
          ? 'Tienes 1 error sin revisar.'
          : `Tienes ${erroresCount}${sufijo} errores sin revisar.`,
      detalle: 'Descarta cada incidencia en el registro técnico una vez revisada.',
      cantidad: erroresCount,
      tono: 'critico',
      etiquetaPrioridad: 'Sistema',
      etiquetaEnlace: 'Ir a Errores',
      destino: { vista: 'errores' },
    });
  }

  if (requierenDiagnostica > 0) {
    alertas.push({
      id: 'requieren_diagnostica',
      mensaje:
        requierenDiagnostica === 1
          ? 'Tienes 1 sesión que requiere sesión diagnóstica.'
          : `Tienes ${requierenDiagnostica} sesiones que requieren sesión diagnóstica.`,
      detalle: 'Cumplen la regla de más de 30 cm o Realismo/Blackwork con detalle alto.',
      cantidad: requierenDiagnostica,
      tono: 'cobre',
      etiquetaPrioridad: 'Consulta',
      etiquetaEnlace: 'Ver en Sesiones',
      destino: { vista: 'sesiones', filtroEspecial: 'diagnostica' },
    });
  }

  if (presupuestoAtipico > 0) {
    alertas.push({
      id: 'presupuesto_atipico',
      mensaje:
        presupuestoAtipico === 1
          ? 'Tienes 1 sesión con presupuesto atípico.'
          : `Tienes ${presupuestoAtipico} sesiones con presupuesto atípico.`,
      detalle: 'Desviación superior al 50% frente al presupuesto sugerido por el arquetipo.',
      cantidad: presupuestoAtipico,
      tono: 'alerta',
      etiquetaPrioridad: 'Presupuesto',
      etiquetaEnlace: 'Ver en Sesiones',
      destino: { vista: 'sesiones', filtroEspecial: 'presupuesto_atipico' },
    });
  }

  if (clientesRitualRepetido > 0) {
    alertas.push({
      id: 'ritual_repetido',
      mensaje:
        clientesRitualRepetido === 1
          ? 'Tienes 1 cliente que ha repetido el ritual más de 3 veces.'
          : `Tienes ${clientesRitualRepetido} clientes que han repetido el ritual más de 3 veces.`,
      detalle: 'El resultado puede ser inestable; conviene validarlo en consulta.',
      cantidad: clientesRitualRepetido,
      tono: 'cobre',
      etiquetaPrioridad: 'Ritual',
      etiquetaEnlace: 'Ver en Clientes',
      destino: { vista: 'clientes', filtroRitualRecurrente: true },
    });
  }

  if (sinMigrar > 0) {
    alertas.push({
      id: 'sin_migrar',
      mensaje:
        sinMigrar === 1
          ? 'Tienes 1 sesión sin migrar.'
          : `Tienes ${sinMigrar} sesiones sin migrar.`,
      detalle: 'Faltan campos limpios de pago/presupuesto o tienen marca de migración pendiente.',
      cantidad: sinMigrar,
      tono: 'neutral',
      etiquetaPrioridad: 'Datos',
      etiquetaEnlace: 'Ver en Sesiones',
      destino: { vista: 'sesiones', filtroEspecial: 'sin_migrar' },
    });
  }

  if (sinBackupSemana) {
    alertas.push({
      id: 'sin_backup_semana',
      mensaje: 'No has hecho backup esta semana.',
      detalle:
        diasSinBackup !== null
          ? `Último respaldo registrado en este navegador hace ${diasSinBackup} días.`
          : 'No hay respaldo registrado en este navegador.',
      tono: 'alerta',
      etiquetaPrioridad: 'Respaldo',
      etiquetaEnlace: 'Ir a Backup',
      destino: { vista: 'backup' },
    });
  }

  return alertas;
}
