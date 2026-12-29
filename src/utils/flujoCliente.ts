import type {
  Cliente,
  MaterialUsadoItem,
  MermaItem,
  ResultadoDisenoSesion,
  Sesion,
  UnidadInventario,
} from '../types/dinky';
import { UNIDADES_INVENTARIO } from '../types/dinky';
import {
  extraerHoraDeSesion,
  fechaLocalHoyYYYYMMDD,
  parsearFechaSesionLocal,
  sesionTieneRitualCompletado,
} from './panelOperativo';
import { detectarEsMenorDeEdad } from './imagenConsulta';

export type EstadoFaseCliente = 'completada' | 'en_proceso' | 'pendiente';

export type IdFaseCliente = 'ritual' | 'diseno' | 'consulta' | 'sesion';

export interface FaseClienteInfo {
  id: IdFaseCliente;
  estado: EstadoFaseCliente;
  resumen: string;
  faltantes: string[];
  accionTipo: 'editar_cliente' | 'nueva_sesion' | 'abrir_sesion';
  sesionId?: string;
}

export interface FasesClienteResumen {
  ritual: FaseClienteInfo;
  diseno: FaseClienteInfo;
  consulta: FaseClienteInfo;
  sesion: FaseClienteInfo;
}

export type AccionPasoFlujo =
  | 'editar_cliente'
  | 'abrir_sesion'
  | 'empezar_sesion'
  | 'materiales_sesion'
  | 'cerrar_sesion'
  | 'nueva_sesion';

export interface PasoResumenFlujo {
  numero: 1 | 2 | 3 | 4;
  id: 'consulta' | 'hoy' | 'materiales' | 'resultado';
  visible: boolean;
  completado: boolean;
  titulo: string;
  detalle: string;
  accionTipo: AccionPasoFlujo;
  sesionId?: string;
}

export interface ResumenMerma {
  items: MermaItem[];
  totalPlaneado: number;
  totalUsado: number;
  totalMerma: number;
}

const REDONDEO_4 = 10000;

function redondearCantidad(valor: number): number {
  if (!Number.isFinite(valor)) return 0;
  return Math.round(valor * REDONDEO_4) / REDONDEO_4;
}

function normalizarUnidad(unidad: unknown): UnidadInventario {
  const limpio = String(unidad ?? '').trim();
  return (UNIDADES_INVENTARIO as readonly string[]).includes(limpio)
    ? (limpio as UnidadInventario)
    : 'Unidad';
}

export function ordenarSesionesMasRecientePrimero(sesiones: Sesion[]): Sesion[] {
  return [...sesiones].sort((a, b) => {
    const fa = parsearFechaSesionLocal(a.Fecha_sesión)?.fecha.getTime() ?? 0;
    const fb = parsearFechaSesionLocal(b.Fecha_sesión)?.fecha.getTime() ?? 0;
    if (fa !== fb) return fb - fa;
    const ha = extraerHoraDeSesion(a);
    const hb = extraerHoraDeSesion(b);
    if (ha !== hb) {
      if (ha === 'Sin hora') return 1;
      if (hb === 'Sin hora') return -1;
      return hb.localeCompare(ha);
    }
    return b.ID_sesion.localeCompare(a.ID_sesion);
  });
}

export function detectarIncongruenciaTexto(
  cliente: Cliente | null | undefined,
  sesiones: Sesion[],
): boolean {
  const textos = [
    cliente?.Notas ?? '',
    ...sesiones.map((s) => `${s.Notas_sesión ?? ''}\n${s.Consistencia ?? ''}`),
  ].join('\n');
  if (/Incongruencia detectada:\s*S[íi]/i.test(textos)) return true;
  return sesiones.some(
    (s) =>
      (s.Consistencia ?? '').toLowerCase().includes('inconsisten') ||
      (s.Consistencia ?? '').toLowerCase().includes('alerta') ||
      (typeof s.Consistencia_puntaje === 'number' && s.Consistencia_puntaje >= 4),
  );
}

export function esSesionSoloDescubrimiento(sesion: Sesion): boolean {
  const sinFecha = !(sesion.Fecha_sesión ?? '').trim();
  const notas = (sesion.Notas_sesión ?? '').toLowerCase();
  const tieneMarca =
    notas.includes('solo descubrimiento') ||
    notas.includes('descubrimiento de arquetipo') ||
    notas.includes('sin agendar');
  return (
    sesionTieneRitualCompletado(sesion) &&
    (tieneMarca || (sinFecha && sesion.Estado === 'Pendiente'))
  );
}

export function calcularFaltantesSesion(
  sesion: Sesion,
  cliente?: Cliente | null,
): string[] {
  const faltantes: string[] = [];
  if (!cliente?.Nro_cedula?.trim()) {
    faltantes.push('cédula');
  }
  if (!cliente?.Alergias?.trim()) {
    faltantes.push('alergias');
  }
  if (!cliente?.Consentimiento) {
    faltantes.push('consentimiento');
  }
  if (
    !cliente?.Foto_cedula_frontal?.trim() ||
    !cliente?.Foto_cedula_trasera?.trim()
  ) {
    faltantes.push('foto de cédula');
  }
  if (!sesion.Firma_cliente?.trim()) {
    faltantes.push('firma del cliente');
  }
  if (detectarEsMenorDeEdad(cliente, sesion) && !sesion.Firma_tutor?.trim()) {
    faltantes.push('firma del tutor');
  }
  if (sesion.Boceto_estado !== 'Aprobado' && sesion.Estado !== 'Finalizada') {
    faltantes.push('boceto aprobado');
  }
  if (
    sesion.Estado === 'Finalizada' &&
    (!Array.isArray(sesion.Material_usado) || sesion.Material_usado.length === 0)
  ) {
    faltantes.push('material usado');
  }
  return faltantes;
}

export function calcularFaltantesConsultaCliente(
  cliente: Cliente,
  sesionesCliente: Sesion[],
): string[] {
  const faltantes: string[] = [];
  if (!cliente.Nro_cedula?.trim()) faltantes.push('cédula');
  if (!cliente.Alergias?.trim()) faltantes.push('alergias');
  if (!cliente.Consentimiento) faltantes.push('consentimiento');
  if (
    !cliente.Foto_cedula_frontal?.trim() ||
    !cliente.Foto_cedula_trasera?.trim()
  ) {
    faltantes.push('foto de cédula');
  }
  const sesionActiva = ordenarSesionesMasRecientePrimero(sesionesCliente).find(
    (s) => s.Estado !== 'Cancelada',
  );
  if (sesionActiva && !sesionActiva.Firma_cliente?.trim()) {
    faltantes.push('firma del cliente');
  }
  if (
    sesionActiva &&
    detectarEsMenorDeEdad(cliente, sesionActiva) &&
    !sesionActiva.Firma_tutor?.trim()
  ) {
    faltantes.push('firma del tutor');
  }
  return faltantes;
}

export function calcularFasesCliente(
  cliente: Cliente,
  sesionesCliente: Sesion[],
  _hoyYmd: string = fechaLocalHoyYYYYMMDD(),
): FasesClienteResumen {
  const ordenadas = ordenarSesionesMasRecientePrimero(sesionesCliente);
  const activas = ordenadas.filter((s) => s.Estado !== 'Cancelada');
  const ultimaActiva = activas[0] ?? ordenadas[0] ?? null;

  // 1. Fase de ritual
  const sesionesConRitual = ordenadas.filter((s) =>
    sesionTieneRitualCompletado(s),
  );
  const hayIncongruenciasRitual = detectarIncongruenciaTexto(
    cliente,
    sesionesConRitual,
  );
  const soloDescubrimiento =
    sesionesConRitual.length > 0 &&
    sesionesConRitual.every((s) => esSesionSoloDescubrimiento(s));

  let ritual: FaseClienteInfo;
  if (sesionesConRitual.length === 0) {
    ritual = {
      id: 'ritual',
      estado: 'pendiente',
      resumen: 'Aún no realiza el ritual de arquetipos.',
      faltantes: ['ritual de arquetipos'],
      accionTipo: 'nueva_sesion',
    };
  } else if (hayIncongruenciasRitual) {
    ritual = {
      id: 'ritual',
      estado: 'en_proceso',
      resumen: soloDescubrimiento
        ? 'Solo descubrimiento con incongruencias detectadas. Conviene validar en consulta.'
        : 'Ritual completado con incongruencias detectadas. Conviene validar en consulta.',
      faltantes: ['revisión de incongruencias'],
      accionTipo: 'abrir_sesion',
      sesionId: sesionesConRitual[0].ID_sesion,
    };
  } else if (soloDescubrimiento) {
    ritual = {
      id: 'ritual',
      estado: 'en_proceso',
      resumen: 'Hizo el ritual solo para descubrimiento; falta agendar sesión.',
      faltantes: ['agendar fecha de sesión'],
      accionTipo: 'abrir_sesion',
      sesionId: sesionesConRitual[0].ID_sesion,
    };
  } else {
    const arq = (sesionesConRitual[0].Arquetipo ?? '').trim();
    ritual = {
      id: 'ritual',
      estado: 'completada',
      resumen:
        arq && arq !== 'No definido'
          ? `Ritual completado y agendado (${arq}).`
          : 'Ritual completado y agendado.',
      faltantes: [],
      accionTipo: 'abrir_sesion',
      sesionId: sesionesConRitual[0].ID_sesion,
    };
  }

  // 2. Fase de diseño
  let diseno: FaseClienteInfo;
  if (!ultimaActiva || activas.length === 0) {
    diseno = {
      id: 'diseno',
      estado: 'pendiente',
      resumen: 'Sin sesión activa para revisar diseño.',
      faltantes: ['definir boceto / diseño'],
      accionTipo: 'nueva_sesion',
    };
  } else {
    const boceto = (ultimaActiva.Boceto_estado ?? '').trim();
    const resultado = (ultimaActiva.Resultado_diseno ?? '').trim();
    const hayIncongruencia = detectarIncongruenciaTexto(cliente, [ultimaActiva]);

    if (boceto === 'Aprobado' || resultado === 'Aprobado') {
      diseno = {
        id: 'diseno',
        estado: hayIncongruencia ? 'en_proceso' : 'completada',
        resumen: hayIncongruencia
          ? 'Diseño aprobado, pero con incongruencias por revisar.'
          : 'Diseño aprobado.',
        faltantes: hayIncongruencia ? ['revisar incongruencias'] : [],
        accionTipo: 'abrir_sesion',
        sesionId: ultimaActiva.ID_sesion,
      };
    } else if (boceto === 'Enviado' || resultado === 'Pendiente de retoque') {
      diseno = {
        id: 'diseno',
        estado: 'en_proceso',
        resumen:
          resultado === 'Pendiente de retoque'
            ? 'Diseño pendiente de retoque.'
            : 'Boceto enviado, esperando aprobación del cliente.',
        faltantes:
          resultado === 'Pendiente de retoque'
            ? ['retoque de diseño']
            : ['aprobación de boceto'],
        accionTipo: 'abrir_sesion',
        sesionId: ultimaActiva.ID_sesion,
      };
    } else if (boceto === 'Rechazado') {
      diseno = {
        id: 'diseno',
        estado: 'pendiente',
        resumen: 'Boceto rechazado. Requiere nueva propuesta.',
        faltantes: ['nueva propuesta de boceto'],
        accionTipo: 'abrir_sesion',
        sesionId: ultimaActiva.ID_sesion,
      };
    } else {
      diseno = {
        id: 'diseno',
        estado: 'pendiente',
        resumen: hayIncongruencia
          ? 'Diseño pendiente de aprobación y con incongruencias detectadas.'
          : 'Boceto aún no aprobado.',
        faltantes: hayIncongruencia
          ? ['aprobación de diseño', 'revisar incongruencias']
          : ['aprobación de diseño'],
        accionTipo: 'abrir_sesion',
        sesionId: ultimaActiva.ID_sesion,
      };
    }
  }

  // 3. Fase de consulta
  const faltantesConsulta = calcularFaltantesConsultaCliente(
    cliente,
    sesionesCliente,
  );
  const tieneAlgunoConsulta =
    Boolean(cliente.Nro_cedula?.trim()) ||
    Boolean(cliente.Alergias?.trim()) ||
    Boolean(cliente.Consentimiento);
  const consulta: FaseClienteInfo = {
    id: 'consulta',
    estado:
      faltantesConsulta.length === 0
        ? 'completada'
        : tieneAlgunoConsulta
          ? 'en_proceso'
          : 'pendiente',
    resumen:
      faltantesConsulta.length === 0
        ? 'Cédula, alergias, consentimiento y documentos completos.'
        : `Falta: ${faltantesConsulta.join(', ')}.`,
    faltantes: faltantesConsulta,
    accionTipo:
      faltantesConsulta.length > 0 &&
      faltantesConsulta.every(
        (f) => f === 'firma del cliente' || f === 'firma del tutor',
      ) &&
      ultimaActiva
        ? 'abrir_sesion'
        : 'editar_cliente',
    sesionId: ultimaActiva?.ID_sesion,
  };

  // 4. Fase de sesión
  let sesion: FaseClienteInfo;
  if (activas.length === 0) {
    sesion = {
      id: 'sesion',
      estado: 'pendiente',
      resumen: 'Sin sesión programada.',
      faltantes: ['programar sesión'],
      accionTipo: 'nueva_sesion',
    };
  } else if (ultimaActiva.Estado === 'En proceso') {
    sesion = {
      id: 'sesion',
      estado: 'en_proceso',
      resumen: 'Sesión en proceso en este momento.',
      faltantes: ['cerrar sesión y registrar material usado'],
      accionTipo: 'abrir_sesion',
      sesionId: ultimaActiva.ID_sesion,
    };
  } else if (ultimaActiva.Estado === 'Finalizada') {
    const faltantesCierre: string[] = [];
    if (
      !Array.isArray(ultimaActiva.Material_usado) ||
      ultimaActiva.Material_usado.length === 0
    ) {
      faltantesCierre.push('materiales usados');
    }
    if (!ultimaActiva.Resultado_diseno) {
      faltantesCierre.push('resultado del diseño');
    }
    sesion = {
      id: 'sesion',
      estado: faltantesCierre.length === 0 ? 'completada' : 'en_proceso',
      resumen:
        faltantesCierre.length === 0
          ? `Sesión finalizada (${ultimaActiva.Fecha_sesión || 'sin fecha'}).`
          : `Sesión finalizada. Falta: ${faltantesCierre.join(', ')}.`,
      faltantes: faltantesCierre,
      accionTipo: 'abrir_sesion',
      sesionId: ultimaActiva.ID_sesion,
    };
  } else {
    const tieneFecha = Boolean((ultimaActiva.Fecha_sesión ?? '').trim());
    sesion = {
      id: 'sesion',
      estado: tieneFecha ? 'en_proceso' : 'pendiente',
      resumen: tieneFecha
        ? `Programada para ${ultimaActiva.Fecha_sesión} (${ultimaActiva.Estado}).`
        : 'Sesión creada sin fecha asignada.',
      faltantes: tieneFecha ? ['realizar sesión'] : ['asignar fecha de sesión'],
      accionTipo: 'abrir_sesion',
      sesionId: ultimaActiva.ID_sesion,
    };
  }

  return { ritual, diseno, consulta, sesion };
}

export function calcularResumenFlujoCliente(
  cliente: Cliente,
  sesionesCliente: Sesion[],
  hoyYmd: string = fechaLocalHoyYYYYMMDD(),
): PasoResumenFlujo[] {
  const ordenadas = ordenarSesionesMasRecientePrimero(sesionesCliente);
  const activas = ordenadas.filter((s) => s.Estado !== 'Cancelada');
  const faltantesConsulta = calcularFaltantesConsultaCliente(
    cliente,
    sesionesCliente,
  );
  const sesionHoy =
    activas.find(
      (s) =>
        parsearFechaSesionLocal(s.Fecha_sesión)?.fechaYmd === hoyYmd &&
        s.Estado !== 'Finalizada',
    ) ?? null;
  const sesionEnProceso =
    activas.find((s) => s.Estado === 'En proceso') ?? null;
  const sesionFinalizadaSinResultado =
    activas.find(
      (s) =>
        s.Estado === 'Finalizada' &&
        (!s.Resultado_diseno ||
          s.Necesita_retoque === null ||
          s.Necesita_retoque === undefined),
    ) ?? null;
  const sesionMaterialPendiente =
    sesionEnProceso ??
    activas.find(
      (s) =>
        s.Estado === 'Finalizada' &&
        (!Array.isArray(s.Material_usado) || s.Material_usado.length === 0),
    ) ??
    null;

  const nombreCorto = (cliente.Nombre ?? '').trim().split(/\s+/)[0] || 'el cliente';
  const pasos: PasoResumenFlujo[] = [
    {
      numero: 1,
      id: 'consulta',
      visible: faltantesConsulta.length > 0,
      completado: faltantesConsulta.length === 0,
      titulo: `Completa los datos de consulta de ${nombreCorto}`,
      detalle:
        faltantesConsulta.length > 0
          ? `Falta: ${faltantesConsulta.join(', ')}.`
          : 'Datos de consulta completos.',
      accionTipo: 'editar_cliente',
    },
    {
      numero: 2,
      id: 'hoy',
      visible: Boolean(sesionHoy),
      completado: Boolean(sesionHoy && sesionHoy.Estado === 'En proceso'),
      titulo: `Hoy tienes la sesión de ${nombreCorto}`,
      detalle: sesionHoy
        ? `${extraerHoraDeSesion(sesionHoy)} · ${sesionHoy.Estado}`
        : '',
      accionTipo: 'empezar_sesion',
      sesionId: sesionHoy?.ID_sesion,
    },
    {
      numero: 3,
      id: 'materiales',
      visible: Boolean(sesionMaterialPendiente),
      completado: Boolean(
        sesionMaterialPendiente &&
          Array.isArray(sesionMaterialPendiente.Material_usado) &&
          sesionMaterialPendiente.Material_usado.length > 0,
      ),
      titulo: 'Registra los materiales usados',
      detalle: sesionMaterialPendiente
        ? `Sesión ${sesionMaterialPendiente.ID_sesion}`
        : '',
      accionTipo: 'materiales_sesion',
      sesionId: sesionMaterialPendiente?.ID_sesion,
    },
    {
      numero: 4,
      id: 'resultado',
      visible: Boolean(sesionFinalizadaSinResultado),
      completado: !sesionFinalizadaSinResultado,
      titulo: '¿Cómo quedó? ¿Necesita retoque?',
      detalle: sesionFinalizadaSinResultado
        ? `Cierra el resultado de la sesión ${sesionFinalizadaSinResultado.ID_sesion}.`
        : '',
      accionTipo: 'cerrar_sesion',
      sesionId: sesionFinalizadaSinResultado?.ID_sesion,
    },
  ];

  return pasos.filter((p) => p.visible);
}

export function calcularMermaMaterial(
  planeado: MaterialUsadoItem[] | undefined,
  usado: MaterialUsadoItem[] | undefined,
): ResumenMerma {
  const listaPlaneado = Array.isArray(planeado) ? planeado : [];
  const listaUsado = Array.isArray(usado) ? usado : [];

  const mapa = new Map<
    string,
    { unidad: UnidadInventario; planeado: number; usado: number }
  >();

  for (const item of listaPlaneado) {
    const id = (item.item_id ?? '').trim();
    if (!id) continue;
    const prev = mapa.get(id);
    const cant = Number.isFinite(item.cantidad) ? Math.max(0, item.cantidad) : 0;
    if (prev) {
      prev.planeado = redondearCantidad(prev.planeado + cant);
    } else {
      mapa.set(id, {
        unidad: normalizarUnidad(item.unidad),
        planeado: redondearCantidad(cant),
        usado: 0,
      });
    }
  }

  for (const item of listaUsado) {
    const id = (item.item_id ?? '').trim();
    if (!id) continue;
    const prev = mapa.get(id);
    const cant = Number.isFinite(item.cantidad) ? Math.max(0, item.cantidad) : 0;
    if (prev) {
      prev.usado = redondearCantidad(prev.usado + cant);
    } else {
      mapa.set(id, {
        unidad: normalizarUnidad(item.unidad),
        planeado: 0,
        usado: redondearCantidad(cant),
      });
    }
  }

  const items: MermaItem[] = [];
  let totalPlaneado = 0;
  let totalUsado = 0;

  for (const [item_id, vals] of mapa.entries()) {
    const merma = redondearCantidad(vals.usado - vals.planeado);
    items.push({
      item_id,
      unidad: vals.unidad,
      planeado: vals.planeado,
      usado: vals.usado,
      merma,
    });
    totalPlaneado += vals.planeado;
    totalUsado += vals.usado;
  }

  return {
    items: items.slice(0, 40),
    totalPlaneado: redondearCantidad(totalPlaneado),
    totalUsado: redondearCantidad(totalUsado),
    totalMerma: redondearCantidad(totalUsado - totalPlaneado),
  };
}

export function formatearDuracionMin(min: number | null | undefined): string {
  if (typeof min !== 'number' || !Number.isFinite(min) || min < 0) return '—';
  const total = Math.round(min);
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatearCronometro(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  if (h > 0) return `${String(h).padStart(2, '0')}:${mm}:${ss}`;
  return `${mm}:${ss}`;
}

export function calcularDuracionRealMin(
  inicioIso: string | undefined,
  cierreIso: string | undefined,
): number | null {
  if (!inicioIso || !cierreIso) return null;
  const inicio = Date.parse(inicioIso);
  const cierre = Date.parse(cierreIso);
  if (!Number.isFinite(inicio) || !Number.isFinite(cierre) || cierre < inicio) {
    return null;
  }
  const min = Math.round((cierre - inicio) / 60_000);
  return Math.max(0, Math.min(1440, min));
}

export function esResultadoDisenoValido(
  valor: string | undefined,
): valor is ResultadoDisenoSesion {
  return valor === '' || valor === 'Aprobado' || valor === 'Pendiente de retoque';
}
