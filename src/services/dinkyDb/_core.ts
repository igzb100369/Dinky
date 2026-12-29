import { BRAND_CONFIG } from '../../config/marca';
import { formatNumero } from '../../utils/formatoRegional';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  type DocumentReference,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  calcularConsistenciaValidacion,
  calcularDiagnosticoPiezas,
  type DiagnosticoCalculado,
  normalizarCorreo,
} from '../../engine/archetypeEngine';
import {
  type CatalogoServiciosEstudio,
  CATEGORIAS_SERVICIO_DEFAULT,
  type CategoriaServicioConfig,
  clonarCatalogoServiciosDefault,
  type CondicionesGeneralesServicios,
  construirCategoriaServicioDocId,
  normalizarCategoriaId,
  normalizarFechaVencimientoAIso,
  normalizarSlugServicio,
  type ServicioEstudioItem,
} from '../../data/serviciosEstudio';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  registrarErrorSilencioso,
} from '../../firebase';
import {
  type AccesoAutorizado,
  ARQUETIPOS_PORTAFOLIO_OPCIONES,
  type Artista,
  type BackupExportResult,
  type BloqueoAgenda,
  BLUEPRINT_LIMITS,
  CANAL_CAPTACION_REFERIDO,
  type CapturaInvitado,
  type CategoriaItemInventario,
  CATEGORIAS_ITEM_INVENTARIO,
  CitaPublica,
  Cliente,
  ErrorLogEntry,
  type EstadoArtista,
  type EstadoCapturaInvitado,
  type EstadoLaboralArtista,
  type EstadoTurnoTrabajo,
  ESTADOS_ARTISTA,
  ESTADOS_BOCETO_OPCIONES,
  ESTADOS_LABORALES_ARTISTA,
  type HorarioArtista,
  type TurnoTrabajo,
  ALQUILER_ESPACIO_OPCIONES,
  type AlquilerEspacioTipo,
  ESTADOS_RECORDATORIO_48H,
  ESTADOS_SESION,
  HistorialEstadoItem,
  type InventarioItem,
  MARCA_MIGRACION_PENDIENTE,
  MarcaCalidadRitual,
  type MaterialUsadoItem,
  type ModeloNegocio,
  MODELOS_NEGOCIO,
  type ModoSistema,
  MODOS_SISTEMA,
  type MonedaBaseParametros,
  MONEDAS_BASE_PARAMETROS,
  MONEDAS_SESION_OPCIONES,
  type MovimientoInventario,
  OrigenesRitual,
  PARAMETROS_ESTUDIO_INICIAL,
  type ParametrosEstudio,
  PERFIL_ESTUDIO_INICIAL,
  PerfilEstudio,
  type PerfilInvitacion,
  PiezaSesion,
  type ProveedorInventario,
  type RecetaInventario,
  ResultadoMigracionSesion,
  type RolArtista,
  ROLES_ARTISTA,
  Sesion,
  SesionLogEntry,
  STUDIO_OWNER_EMAIL,
  type TipoBloqueoAgenda,
  type TipoItemInventario,
  type TipoMaquina,
  type TipoMovimientoInventario,
  TIPOS_BLOQUEO_AGENDA,
  TIPOS_ITEM_INVENTARIO,
  TIPOS_MAQUINA,
  TIPOS_MOVIMIENTO_INVENTARIO,
  type UnidadInventario,
  UNIDADES_INVENTARIO,
} from '../../types/dinky';
import {
  CATALOGO_ESTANDAR_ITEMS,
  PLANTILLAS_RECETAS_ESTILO,
} from '../../data/catalogoEstandar';
import {
  analizarPresupuestoCliente,
  extraerYLimpiarPresupuestoDeNotas,
  formatearLineaAnalisisPresupuesto,
} from '../../utils/presupuestoAnalisis';
import {
  extraerYLimpiarPagoDeNotas,
  normalizarTipoMonto,
} from '../../components/MontoAcordadoField';
import {
  actualizarVerbalizacionEnNotas,
  calcularCalidadResultadoRitual,
  calcularSintesisPublica,
  tieneOrigenesRegistrados,
  VERBALIZACION_VACIA,
} from '../../utils/verbalizacion';
import {
  contarRitualesPorClienteId,
  sesionTieneRitualCompletado,
} from '../../utils/panelOperativo';
import { CODIGO_PAIS_POR_DEFECTO } from '../../utils/telefono';
import {
  esCodigoInvitacionValido,
  normalizarCodigoInvitacion,
} from '../../utils/invitacionUrl';


export const CLIENTES_COL = 'clientes';
export const PERFILES_INVITACION_COL = 'perfiles_invitacion';
export const CAPTURAS_INVITADOS_COL = 'capturas_invitados';
export const SESIONES_COL = 'sesiones';
export const CORREOS_COL = 'correos_unicos';
export const CITAS_PUBLICAS_COL = 'citas_publicas';
export const SESION_CODIGOS_COL = 'sesion_codigos';
export const CLIENTES_RECURRENTES_PUBLICOS_COL = 'clientes_recurrentes_publico';
export const LIMITES_PUBLICOS_COL = 'limites_publicos';
export const ERRORES_COL = 'errores';
export const LOGS_COL = 'logs';
export const BLOQUEOS_COL = 'bloqueos';
export const ARTISTAS_COL = 'artistas';
export const ITEMS_COL = 'items';
export const RECETAS_COL = 'recetas';
export const MOVIMIENTOS_COL = 'movimientos';
export const PROVEEDORES_COL = 'proveedores';
export const MANUAL_PROGRESO_COL = 'manual_progreso';
export const RECORDATORIOS_RESPUESTAS_COL = 'recordatorios_respuestas';
export const PROGRESO_MANUAL_COL = 'progreso_manual';
export const RECORDATORIOS_SI_NO_COL = 'recordatorios_si_no';
export const CONTADORES_DOC = doc(db, 'contadores', 'dinky');
export const PARAMETROS_DOC = doc(db, 'parametros', 'dinky');
export const ALFABETO_CODIGO_CITA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const LONGITUD_CODIGO_RANDOM = 6;

export function recortar(valor: string | undefined | null, max: number): string {
  return (valor ?? '').trim().slice(0, max);
}

export function normalizarCedulaComparacion(valor: string): string {
  return (valor ?? '').trim().replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
}

export function normalizarTelefonoComparacion(valor: string): string {
  return (valor ?? '').replace(/\D/g, '');
}

export function normalizarTelefonoClave(valor: string): string {
  const digits = normalizarTelefonoComparacion(valor);
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export async function calcularHashClienteRecurrente(
  correo: string,
  cedula: string,
  telefono: string,
): Promise<string | null> {
  const correoNorm = normalizarCorreo(
    recortar(correo, BLUEPRINT_LIMITS.cliente.Correo),
  );
  const cedulaNorm = normalizarCedulaComparacion(cedula);
  const telClave = normalizarTelefonoClave(telefono);

  if (
    !correoNorm ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoNorm) ||
    cedulaNorm.length < 4 ||
    cedulaNorm.length > 40 ||
    telClave.length < 6 ||
    telClave.length > 20
  ) {
    return null;
  }

  if (
    typeof globalThis.crypto === 'undefined' ||
    !globalThis.crypto.subtle
  ) {
    return null;
  }

  const clave = `${correoNorm}|${cedulaNorm}|${telClave}`;
  const encoded = new TextEncoder().encode(clave);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export const LIMITE_PUBLICO_VENTANA_MS = 6 * 3_600_000;
export const LIMITE_PUBLICO_MAX_ENVIOS = 2;

export interface EstadoLimitePublico {
  correoHash: string;
  nuevoContador: number;
}

export async function calcularHashCorreoLimite(correoNormalizado: string): Promise<string> {
  if (
    typeof globalThis.crypto === 'undefined' ||
    !globalThis.crypto.subtle
  ) {
    throw new Error(
      'Tu navegador no permite validar la seguridad del envío. Prueba abrir el enlace en Chrome o Safari actualizado.',
    );
  }
  const encoded = new TextEncoder().encode(correoNormalizado.trim().toLowerCase());
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function formatearTiempoRestanteLimite(restanteMs: number): string {
  const totalMin = Math.max(1, Math.ceil(restanteMs / 60_000));
  const horas = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (horas > 0 && mins > 0) {
    return `${horas} ${horas === 1 ? 'hora' : 'horas'} y ${mins} ${mins === 1 ? 'minuto' : 'minutos'}`;
  }
  if (horas > 0) {
    return `${horas} ${horas === 1 ? 'hora' : 'horas'}`;
  }
  return `${mins} ${mins === 1 ? 'minuto' : 'minutos'}`;
}

export async function evaluarLimitePublicoPorCorreo(
  correoNormalizado: string,
): Promise<EstadoLimitePublico | null> {
  if (esStudioOwnerActual()) {
    return null;
  }
  const correoHash = await calcularHashCorreoLimite(correoNormalizado);
  try {
    const snap = await getDoc(doc(db, LIMITES_PUBLICOS_COL, correoHash));
    if (!snap.exists()) {
      return { correoHash, nuevoContador: 1 };
    }
    const data = snap.data() as {
      Ultimo_envio_at?: Timestamp;
      Envios_ventana?: number;
    };
    const ultimoMs =
      data.Ultimo_envio_at && typeof data.Ultimo_envio_at.toMillis === 'function'
        ? data.Ultimo_envio_at.toMillis()
        : 0;
    const enviosPrevios =
      typeof data.Envios_ventana === 'number' && Number.isFinite(data.Envios_ventana)
        ? data.Envios_ventana
        : 0;
    const restanteMs = ultimoMs + LIMITE_PUBLICO_VENTANA_MS - Date.now();
    if (restanteMs > 0) {
      if (enviosPrevios >= LIMITE_PUBLICO_MAX_ENVIOS) {
        throw new Error(
          `Alcanzaste el límite de ${LIMITE_PUBLICO_MAX_ENVIOS} envíos cada 6 horas con este correo. Podrás intentarlo de nuevo en ${formatearTiempoRestanteLimite(restanteMs)}.`,
        );
      }
      return { correoHash, nuevoContador: Math.min(LIMITE_PUBLICO_MAX_ENVIOS, enviosPrevios + 1) };
    }
    return { correoHash, nuevoContador: 1 };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith('Alcanzaste el límite de ')
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, `${LIMITES_PUBLICOS_COL}/${correoHash}`);
  }
}

export interface CitaResumenPublicaDoc {
  ID_sesion: string;
  Fecha_sesión: string;
  Zona: string;
  Arquetipo: string;
  Estado: 'Pendiente' | 'Confirmada';
}

export function construirResumenClienteRecurrenteData(
  cliente: Cliente,
  sesionesCliente: Sesion[],
): {
  Cliente_ID: string;
  Nombre: string;
  Correo: string;
  Ultimo_arquetipo: string;
  Fecha_ultima_sesion: string;
  Citas_pendientes: CitaResumenPublicaDoc[];
} {
  const ordenadas = [...sesionesCliente].sort((a, b) => {
    const fa = (a.Fecha_sesión || '').trim();
    const fb = (b.Fecha_sesión || '').trim();
    if (fa !== fb) return fb.localeCompare(fa);
    return (b.ID_sesion || '').localeCompare(a.ID_sesion || '');
  });

  const conArquetipo = ordenadas.find(
    (s) => s.Arquetipo && s.Arquetipo !== 'No definido',
  );
  const ultima = conArquetipo ?? ordenadas[0];

  const citasPendientes: CitaResumenPublicaDoc[] = ordenadas
    .filter(
      (s): s is Sesion & { Estado: 'Pendiente' | 'Confirmada' } =>
        (s.Estado === 'Pendiente' || s.Estado === 'Confirmada') &&
        Boolean(s.ID_sesion && BLUEPRINT_LIMITS.ID_PATTERN.test(s.ID_sesion)),
    )
    .slice(0, 10)
    .map((s) => ({
      ID_sesion: recortar(s.ID_sesion, BLUEPRINT_LIMITS.sesion.ID_sesion),
      Fecha_sesión: recortar(s.Fecha_sesión, BLUEPRINT_LIMITS.sesion.Fecha_sesión),
      Zona: recortar(s.Zona || 'Por definir', BLUEPRINT_LIMITS.sesion.Zona),
      Arquetipo: recortar(
        s.Arquetipo || 'No definido',
        BLUEPRINT_LIMITS.sesion.Arquetipo,
      ),
      Estado: s.Estado,
    }));

  return {
    Cliente_ID: recortar(cliente.ID_cliente, BLUEPRINT_LIMITS.cliente.ID_cliente),
    Nombre: recortar(cliente.Nombre, BLUEPRINT_LIMITS.cliente.Nombre) || 'Cliente',
    Correo: normalizarCorreo(
      recortar(cliente.Correo, BLUEPRINT_LIMITS.cliente.Correo),
    ),
    Ultimo_arquetipo: recortar(
      ultima?.Arquetipo || 'Por definir',
      BLUEPRINT_LIMITS.sesion.Arquetipo,
    ),
    Fecha_ultima_sesion: recortar(
      ultima?.Fecha_sesión || '',
      BLUEPRINT_LIMITS.sesion.Fecha_sesión,
    ),
    Citas_pendientes: citasPendientes,
  };
}

export function construirClienteRecurrentePublicoDoc(
  cliente: Cliente,
  sesionesCliente: Sesion[],
) {
  return {
    ...construirResumenClienteRecurrenteData(cliente, sesionesCliente),
    Actualizado_at: serverTimestamp(),
  };
}

export function sanitizarPiezas(piezas?: PiezaSesion[]): PiezaSesion[] {
  if (!Array.isArray(piezas) || piezas.length === 0) return [];
  return piezas.slice(0, 8).map((p) => ({
    Bloque_I: recortar(p.Bloque_I, BLUEPRINT_LIMITS.pieza.Bloque_I),
    Bloque_II: recortar(p.Bloque_II, BLUEPRINT_LIMITS.pieza.Bloque_II),
    Bloque_III: recortar(p.Bloque_III, BLUEPRINT_LIMITS.pieza.Bloque_III),
    Bloque_IV: recortar(p.Bloque_IV, BLUEPRINT_LIMITS.pieza.Bloque_IV),
    Zona: recortar(p.Zona, BLUEPRINT_LIMITS.pieza.Zona),
    Tamaño: recortar(p.Tamaño, BLUEPRINT_LIMITS.pieza.Tamaño),
    Arquetipo: recortar(
      p.Arquetipo || 'No definido',
      BLUEPRINT_LIMITS.pieza.Arquetipo,
    ),
    Presupuesto_estimado: recortar(
      p.Presupuesto_estimado,
      BLUEPRINT_LIMITS.pieza.Presupuesto_estimado,
    ),
    Sesiones_recomendadas: recortar(
      p.Sesiones_recomendadas,
      BLUEPRINT_LIMITS.pieza.Sesiones_recomendadas,
    ),
  }));
}

export const ESTADOS_SESION_SET = new Set<string>(ESTADOS_SESION);
export const ISO_UTC_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

export function normalizarEstadoHistorial(estado: unknown): string | null {
  const limpio = typeof estado === 'string' ? estado.trim() : '';
  return ESTADOS_SESION_SET.has(limpio) ? limpio : null;
}

export function sanitizarHistorialEstados(
  historial?: HistorialEstadoItem[],
): HistorialEstadoItem[] {
  if (!Array.isArray(historial) || historial.length === 0) return [];
  const validos: HistorialEstadoItem[] = [];
  for (const item of historial) {
    if (!item || typeof item !== 'object') continue;
    const estado = normalizarEstadoHistorial(item.estado);
    const rawTs = (item as { timestamp?: unknown }).timestamp;
    const tsRaw =
      rawTs instanceof Timestamp
        ? rawTs.toDate().toISOString()
        : typeof rawTs === 'string'
          ? rawTs.trim()
          : '';
    const timestamp =
      tsRaw && ISO_UTC_REGEX.test(tsRaw)
        ? tsRaw.slice(0, BLUEPRINT_LIMITS.historialEstado.timestamp)
        : '';
    const usuario = recortar(
      typeof item.usuario === 'string' ? item.usuario : '',
      BLUEPRINT_LIMITS.historialEstado.usuario,
    );
    if (estado && timestamp && usuario) {
      validos.push({ estado, timestamp, usuario });
    }
  }
  return validos.slice(-BLUEPRINT_LIMITS.historialEstado.maxItems);
}

export function crearEntradaHistorialEstado(
  estado: string,
  usuario: string,
): HistorialEstadoItem {
  const estadoValido = normalizarEstadoHistorial(estado) ?? 'Pendiente';
  const usuarioLimpio =
    recortar(usuario, BLUEPRINT_LIMITS.historialEstado.usuario) || 'público';
  return {
    estado: estadoValido,
    timestamp: new Date().toISOString(),
    usuario: usuarioLimpio,
  };
}

export function obtenerUsuarioHistorialCreacion(esFlujoPublico: boolean): string {
  const emailAutenticado =
    auth.currentUser?.emailVerified && auth.currentUser?.email
      ? recortar(
          auth.currentUser.email,
          BLUEPRINT_LIMITS.historialEstado.usuario,
        )
      : '';
  if (esFlujoPublico) {
    return esStudioOwnerActual() && emailAutenticado
      ? emailAutenticado
      : 'público';
  }
  return emailAutenticado || STUDIO_OWNER_EMAIL;
}

export function resumirZonasPiezas(piezas: PiezaSesion[], fallback: string): string {
  const unicas: string[] = [];
  for (const p of piezas) {
    const z = (p.Zona ?? '').trim();
    if (!z) continue;
    if (!unicas.some((u) => u.toLowerCase() === z.toLowerCase())) {
      unicas.push(z);
    }
  }
  if (unicas.length === 0) {
    return recortar(fallback, BLUEPRINT_LIMITS.sesion.Zona);
  }
  return recortar(unicas.join(', '), BLUEPRINT_LIMITS.sesion.Zona);
}

export function formatearSecuencia(prefijo: 'CLI' | 'SES', numero: number): string {
  return `${prefijo}-${String(numero).padStart(4, '0')}`;
}

export function generarCodigoCita(): string {
  const chars: string[] = [];
  const limiteSinSesgo =
    Math.floor(256 / ALFABETO_CODIGO_CITA.length) * ALFABETO_CODIGO_CITA.length;

  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    while (chars.length < LONGITUD_CODIGO_RANDOM) {
      const buf = new Uint8Array(16);
      globalThis.crypto.getRandomValues(buf);
      for (const byte of buf) {
        if (byte < limiteSinSesgo) {
          chars.push(ALFABETO_CODIGO_CITA[byte % ALFABETO_CODIGO_CITA.length]);
          if (chars.length >= LONGITUD_CODIGO_RANDOM) break;
        }
      }
    }
  } else {
    for (let i = 0; i < LONGITUD_CODIGO_RANDOM; i += 1) {
      const idx = Math.floor(Math.random() * ALFABETO_CODIGO_CITA.length);
      chars.push(ALFABETO_CODIGO_CITA[idx]);
    }
  }

  return chars.join('');
}

export function normalizarCodigoCita(codigo: string): string {
  return (codigo ?? '').trim().toUpperCase();
}

export function esCodigoCitaValido(codigo: string): boolean {
  return /^[A-Z0-9]{6}$/.test(normalizarCodigoCita(codigo));
}

export function normalizarSesionIdInput(sesionId: string): string {
  const limpio = (sesionId ?? '').trim();
  if (/^ses-\d+$/i.test(limpio)) {
    return limpio.toUpperCase();
  }
  return limpio;
}

export function construirCitaLookupKey(sesionId: string, codigoCita: string): string {
  return `${normalizarSesionIdInput(sesionId)}_${normalizarCodigoCita(codigoCita)}`;
}

export function esErrorPermisosFirestore(error: unknown): boolean {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = String((error as { code?: unknown }).code ?? '');
    if (code === 'permission-denied' || code === 'firestore/permission-denied') {
      return true;
    }
  }
  const msg = error instanceof Error ? error.message : String(error);
  return (
    msg.includes('Missing or insufficient permissions') ||
    msg.includes('permission-denied')
  );
}

export function construirCitaPublicaDoc(sesion: Sesion, codigoCita: string) {
  return {
    Codigo_cita: normalizarCodigoCita(codigoCita),
    Sesion_ID: recortar(sesion.ID_sesion, BLUEPRINT_LIMITS.citaPublica.Sesion_ID),
    Fecha_sesión: recortar(sesion.Fecha_sesión, BLUEPRINT_LIMITS.citaPublica.Fecha_sesión),
    Zona: recortar(sesion.Zona, BLUEPRINT_LIMITS.citaPublica.Zona),
    Arquetipo: recortar(
      sesion.Arquetipo || 'No definido',
      BLUEPRINT_LIMITS.citaPublica.Arquetipo,
    ),
    Estado: recortar(
      sesion.Estado || 'Pendiente',
      BLUEPRINT_LIMITS.citaPublica.Estado,
    ),
    Actualizado_cliente_at: serverTimestamp(),
  };
}

export function parsearFechaLocal(fechaStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((fechaStr ?? '').trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const date = new Date(y, m - 1, d, 0, 0, 0, 0);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return null;
  }
  return date;
}

export function evaluarRegla48Horas(fechaSesion: string): {
  puedeReagendar: boolean;
  horasRestantes: number | null;
  motivoBloqueo: string | null;
} {
  const fecha = parsearFechaLocal(fechaSesion);
  if (!fecha) {
    return {
      puedeReagendar: false,
      horasRestantes: null,
      motivoBloqueo:
        'No puedes reagendar con menos de 48 horas. Contacta al estudio.',
    };
  }
  const horasRestantes = (fecha.getTime() - Date.now()) / 3_600_000;
  if (horasRestantes <= 48) {
    return {
      puedeReagendar: false,
      horasRestantes,
      motivoBloqueo:
        'No puedes reagendar con menos de 48 horas. Contacta al estudio.',
    };
  }
  return {
    puedeReagendar: true,
    horasRestantes,
    motivoBloqueo: null,
  };
}

export function obtenerFechaMinimaReagendado(): string {
  const ahora = new Date();
  const cursor = new Date(
    ahora.getFullYear(),
    ahora.getMonth(),
    ahora.getDate() + 2,
    0,
    0,
    0,
    0,
  );
  while ((cursor.getTime() - Date.now()) / 3_600_000 <= 48) {
    cursor.setDate(cursor.getDate() + 1);
  }
  const y = cursor.getFullYear();
  const m = String(cursor.getMonth() + 1).padStart(2, '0');
  const d = String(cursor.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function reservarSecuencia(opts: {
  cliente?: boolean;
  sesion?: boolean;
}): Promise<{ clienteId?: string; sesionId?: string }> {
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(CONTADORES_DOC);
      const data = snap.exists()
        ? (snap.data() as { nextClienteSeq?: number; nextSesionSeq?: number })
        : {};
      const actualCliente =
        typeof data.nextClienteSeq === 'number' && data.nextClienteSeq >= 1
          ? data.nextClienteSeq
          : 1;
      const actualSesion =
        typeof data.nextSesionSeq === 'number' && data.nextSesionSeq >= 1
          ? data.nextSesionSeq
          : 1;

      const siguienteCliente = opts.cliente ? actualCliente + 1 : actualCliente;
      const siguienteSesion = opts.sesion ? actualSesion + 1 : actualSesion;

      tx.set(CONTADORES_DOC, {
        nextClienteSeq: siguienteCliente,
        nextSesionSeq: siguienteSesion,
      });

      return {
        clienteId: opts.cliente
          ? formatearSecuencia('CLI', actualCliente)
          : undefined,
        sesionId: opts.sesion
          ? formatearSecuencia('SES', actualSesion)
          : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'contadores/dinky');
  }
}

export async function resolverIdSecuenciaLibre(
  coleccion: typeof CLIENTES_COL | typeof SESIONES_COL,
  tipo: 'cliente' | 'sesion',
  idInicial: string,
  maxIntentos = 20,
): Promise<string> {
  if (!auth.currentUser) return idInicial;
  let candidato = idInicial;
  for (let i = 0; i < maxIntentos; i += 1) {
    try {
      const snap = await getDoc(doc(db, coleccion, candidato));
      if (!snap.exists()) {
        return candidato;
      }
      const res = await reservarSecuencia({
        cliente: tipo === 'cliente',
        sesion: tipo === 'sesion',
      });
      candidato = (tipo === 'cliente' ? res.clienteId : res.sesionId)!;
    } catch {
      return `${candidato}-${generarCodigoCita()}`;
    }
  }
  return `${candidato}-${generarCodigoCita()}`;
}

export async function detectarColisionDocExistente(
  coleccion: string,
  docId: string,
): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, coleccion, docId));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function calcularEnBackend(input: {
  Bloque_I: string;
  Bloque_II: string;
  Bloque_III: string;
  Bloque_IV: string;
  Matiz_III?: string;
  Nombre_V?: string;
  Consistencia_peso?: string;
  Consistencia_ritmo?: string;
  Consistencia_vacio?: string;
  Consistencia_puntaje?: number | null;
  Piezas?: PiezaSesion[];
}): Promise<{ diagnostico: DiagnosticoCalculado; piezas?: PiezaSesion[] }> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Debes iniciar sesión como tatuador para calcular sesiones.');
  }
  try {
    const token = await user.getIdToken();
    const response = await fetch('/api/sesiones/calcular', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      const errBody = (await response.json().catch(() => ({}))) as { error?: string };
      const errMsg =
        errBody.error || 'Error al calcular el diagnóstico en el servidor.';
      void registrarErrorSilencioso({
        error: new Error(errMsg),
        contexto: `calcularEnBackend (HTTP ${response.status})`,
        usuario: user.email ?? 'tatuador',
      });
      throw new Error(errMsg);
    }

    const data = (await response.json()) as {
      diagnostico: DiagnosticoCalculado;
      piezas?: PiezaSesion[];
    };
    return {
      diagnostico: data.diagnostico,
      piezas: data.piezas,
    };
  } catch (err) {
    void registrarErrorSilencioso({
      error: err,
      contexto: 'calcularEnBackend',
      usuario: user.email ?? 'tatuador',
    });
    throw err;
  }
}

export function sanitizarCliente(c: Cliente): Cliente {
  const edadRaw = c.Edad;
  const edadNum =
    edadRaw !== null &&
    edadRaw !== undefined &&
    String(edadRaw).trim() !== '' &&
    Number.isFinite(Number(edadRaw))
      ? Math.round(Number(edadRaw))
      : null;
  const edadLimpia =
    edadNum !== null && edadNum >= 1 && edadNum <= 130 ? edadNum : null;
  const vecesRitualRaw = c.Veces_ritual;
  const vecesRitualLimpio =
    typeof vecesRitualRaw === 'number' &&
    Number.isFinite(vecesRitualRaw) &&
    vecesRitualRaw >= 0
      ? Math.min(10000, Math.floor(vecesRitualRaw))
      : undefined;
  return {
    ID_cliente: recortar(c.ID_cliente, BLUEPRINT_LIMITS.cliente.ID_cliente),
    Nombre: recortar(c.Nombre, BLUEPRINT_LIMITS.cliente.Nombre),
    Correo: normalizarCorreo(recortar(c.Correo, BLUEPRINT_LIMITS.cliente.Correo)),
    Teléfono: recortar(c.Teléfono, BLUEPRINT_LIMITS.cliente.Teléfono),
    Nro_cedula: recortar(c.Nro_cedula, BLUEPRINT_LIMITS.cliente.Nro_cedula),
    Edad: edadLimpia,
    Género: recortar(c.Género, BLUEPRINT_LIMITS.cliente.Género),
    Canal_captacion: recortar(c.Canal_captacion, BLUEPRINT_LIMITS.cliente.Canal_captacion),
    Alergias: recortar(c.Alergias, BLUEPRINT_LIMITS.cliente.Alergias),
    Consentimiento: Boolean(c.Consentimiento),
    Timestamp_consentimiento: recortar(
      c.Timestamp_consentimiento,
      BLUEPRINT_LIMITS.cliente.Timestamp_consentimiento,
    ),
    Tipo_cliente: recortar(c.Tipo_cliente || 'Nuevo', BLUEPRINT_LIMITS.cliente.Tipo_cliente),
    Notas: recortar(c.Notas, BLUEPRINT_LIMITS.cliente.Notas),
    Estilo_deseado: recortar(c.Estilo_deseado, BLUEPRINT_LIMITS.cliente.Estilo_deseado),
    Color_deseado: recortar(c.Color_deseado, BLUEPRINT_LIMITS.cliente.Color_deseado),
    Nivel_detalle_deseado: recortar(
      c.Nivel_detalle_deseado,
      BLUEPRINT_LIMITS.cliente.Nivel_detalle_deseado,
    ),
    Imagen_referencia_url: recortar(
      c.Imagen_referencia_url,
      BLUEPRINT_LIMITS.cliente.Imagen_referencia_url,
    ),
    Fecha_registro: recortar(c.Fecha_registro, BLUEPRINT_LIMITS.cliente.Fecha_registro),
    ...(vecesRitualLimpio !== undefined ? { Veces_ritual: vecesRitualLimpio } : {}),
    ...(typeof c.Foto_cedula_frontal === 'string'
      ? {
          Foto_cedula_frontal:
            c.Foto_cedula_frontal.length <= BLUEPRINT_LIMITS.cliente.Foto_cedula_frontal
              ? c.Foto_cedula_frontal
              : '',
        }
      : {}),
    ...(typeof c.Foto_cedula_trasera === 'string'
      ? {
          Foto_cedula_trasera:
            c.Foto_cedula_trasera.length <= BLUEPRINT_LIMITS.cliente.Foto_cedula_trasera
              ? c.Foto_cedula_trasera
              : '',
        }
      : {}),
    ...(typeof c.Ya_tatuado === 'string'
      ? { Ya_tatuado: recortar(c.Ya_tatuado, BLUEPRINT_LIMITS.cliente.Ya_tatuado) }
      : {}),
    ...(typeof c.Cantidad_tatuajes === 'string'
      ? {
          Cantidad_tatuajes: recortar(
            c.Cantidad_tatuajes,
            BLUEPRINT_LIMITS.cliente.Cantidad_tatuajes,
          ),
        }
      : {}),
    ...(typeof c.Modificaciones === 'string'
      ? {
          Modificaciones: recortar(
            c.Modificaciones,
            BLUEPRINT_LIMITS.cliente.Modificaciones,
          ),
        }
      : {}),
    ...(typeof c.Estilo_interes === 'string'
      ? {
          Estilo_interes: recortar(
            c.Estilo_interes,
            BLUEPRINT_LIMITS.cliente.Estilo_interes,
          ),
        }
      : {}),
    ...(typeof c.Estilo_interes_otro === 'string'
      ? {
          Estilo_interes_otro: recortar(
            c.Estilo_interes_otro,
            BLUEPRINT_LIMITS.cliente.Estilo_interes_otro,
          ),
        }
      : {}),
    ...(typeof c.Tamano_ideal === 'string'
      ? {
          Tamano_ideal: recortar(
            c.Tamano_ideal,
            BLUEPRINT_LIMITS.cliente.Tamano_ideal,
          ),
        }
      : {}),
    ...(Array.isArray(c.Artistas_autorizados)
      ? {
          Artistas_autorizados: Array.from(
            new Set(
              c.Artistas_autorizados
                .map((uid) => recortar(String(uid ?? ''), 128))
                .filter((uid) => uid.length >= 1 && BLUEPRINT_LIMITS.ID_PATTERN.test(uid)),
            ),
          ).slice(0, 10),
        }
      : {}),
    ...(typeof c.Invitacion_codigo === 'string' &&
    esCodigoInvitacionValido(c.Invitacion_codigo)
      ? {
          Invitacion_codigo: recortar(
            c.Invitacion_codigo,
            BLUEPRINT_LIMITS.cliente.Invitacion_codigo,
          ),
        }
      : {}),
  };
}

export function construirSesionConDiagnostico(
  s: Omit<
    Sesion,
    | 'Arquetipo'
    | 'Consistencia'
    | 'Estilo_recomendado'
    | 'Tamaño_recomendado'
    | 'Sesiones_recomendadas'
    | 'Presupuesto_estimado'
    | 'Frase_autor'
  >,
  diag: DiagnosticoCalculado,
): Sesion {
  const consistenciaCalc = calcularConsistenciaValidacion({
    Consistencia_peso: s.Consistencia_peso,
    Consistencia_ritmo: s.Consistencia_ritmo,
    Consistencia_vacio: s.Consistencia_vacio,
    Consistencia_puntaje: s.Consistencia_puntaje,
  });

  const piezasLimpias = sanitizarPiezas(s.Piezas);
  const historialEstadosLimpio = sanitizarHistorialEstados(s.Historial_estados);

  return {
    ID_sesion: recortar(s.ID_sesion, BLUEPRINT_LIMITS.sesion.ID_sesion),
    Cliente_ID: recortar(s.Cliente_ID, BLUEPRINT_LIMITS.sesion.Cliente_ID),
    Correo_cliente: normalizarCorreo(
      recortar(s.Correo_cliente, BLUEPRINT_LIMITS.sesion.Correo_cliente),
    ),
    Fecha_sesión: recortar(s.Fecha_sesión, BLUEPRINT_LIMITS.sesion.Fecha_sesión),
    Bloque_I: recortar(s.Bloque_I, BLUEPRINT_LIMITS.sesion.Bloque_I),
    Bloque_II: recortar(s.Bloque_II, BLUEPRINT_LIMITS.sesion.Bloque_II),
    Bloque_III: recortar(s.Bloque_III, BLUEPRINT_LIMITS.sesion.Bloque_III),
    Bloque_IV: recortar(s.Bloque_IV, BLUEPRINT_LIMITS.sesion.Bloque_IV),
    Detalle_V: recortar(s.Detalle_V, BLUEPRINT_LIMITS.sesion.Detalle_V),
    Origen_V: recortar(s.Origen_V, BLUEPRINT_LIMITS.sesion.Origen_V),
    Transformación_V: recortar(
      s.Transformación_V,
      BLUEPRINT_LIMITS.sesion.Transformación_V,
    ),
    Nombre_V: recortar(s.Nombre_V, BLUEPRINT_LIMITS.sesion.Nombre_V),
    Notas_sesión: recortar(s.Notas_sesión, BLUEPRINT_LIMITS.sesion.Notas_sesión),
    Estilo: recortar(s.Estilo, BLUEPRINT_LIMITS.sesion.Estilo),
    Tamaño: recortar(s.Tamaño, BLUEPRINT_LIMITS.sesion.Tamaño),
    Zona: recortar(s.Zona, BLUEPRINT_LIMITS.sesion.Zona),
    Sesiones_estimadas: recortar(
      s.Sesiones_estimadas,
      BLUEPRINT_LIMITS.sesion.Sesiones_estimadas,
    ),
    Nivel_detalle: recortar(s.Nivel_detalle, BLUEPRINT_LIMITS.sesion.Nivel_detalle),
    Cover_up: recortar(s.Cover_up, BLUEPRINT_LIMITS.sesion.Cover_up),
    Monto_acordado: recortar(s.Monto_acordado, BLUEPRINT_LIMITS.sesion.Monto_acordado),
    Tipo_monto: normalizarTipoMonto(s.Tipo_monto),
    Notas_pago: recortar(s.Notas_pago, BLUEPRINT_LIMITS.sesion.Notas_pago),
    Presupuesto_cliente: recortar(
      s.Presupuesto_cliente,
      BLUEPRINT_LIMITS.sesion.Presupuesto_cliente,
    ),
    Analisis_presupuesto: recortar(
      s.Analisis_presupuesto,
      BLUEPRINT_LIMITS.sesion.Analisis_presupuesto,
    ),
    Estado: recortar(s.Estado || 'Pendiente', BLUEPRINT_LIMITS.sesion.Estado),
    Arquetipo: recortar(diag.Arquetipo, BLUEPRINT_LIMITS.sesion.Arquetipo),
    Consistencia: recortar(diag.Consistencia, BLUEPRINT_LIMITS.sesion.Consistencia),
    Estilo_recomendado: recortar(
      diag.Estilo_recomendado,
      BLUEPRINT_LIMITS.sesion.Estilo_recomendado,
    ),
    Tamaño_recomendado: recortar(
      diag.Tamaño_recomendado,
      BLUEPRINT_LIMITS.sesion.Tamaño_recomendado,
    ),
    Sesiones_recomendadas: recortar(
      diag.Sesiones_recomendadas,
      BLUEPRINT_LIMITS.sesion.Sesiones_recomendadas,
    ),
    Presupuesto_estimado: recortar(
      diag.Presupuesto_estimado,
      BLUEPRINT_LIMITS.sesion.Presupuesto_estimado,
    ),
    Frase_autor: recortar(diag.Frase_autor, BLUEPRINT_LIMITS.sesion.Frase_autor),
    Matiz_III: recortar(s.Matiz_III, BLUEPRINT_LIMITS.sesion.Matiz_III),
    Consistencia_peso: recortar(
      s.Consistencia_peso,
      BLUEPRINT_LIMITS.sesion.Consistencia_peso,
    ),
    Consistencia_ritmo: recortar(
      s.Consistencia_ritmo,
      BLUEPRINT_LIMITS.sesion.Consistencia_ritmo,
    ),
    Consistencia_vacio: recortar(
      s.Consistencia_vacio,
      BLUEPRINT_LIMITS.sesion.Consistencia_vacio,
    ),
    Consistencia_puntaje: consistenciaCalc.puntaje,
    ...(s.Codigo_cita && esCodigoCitaValido(s.Codigo_cita)
      ? { Codigo_cita: normalizarCodigoCita(s.Codigo_cita) }
      : {}),
    ...(piezasLimpias.length > 0 ? { Piezas: piezasLimpias } : {}),
    ...(historialEstadosLimpio.length > 0
      ? { Historial_estados: historialEstadosLimpio }
      : {}),
    ...(typeof s.Notas_internas === 'string'
      ? {
          Notas_internas: recortar(
            s.Notas_internas,
            BLUEPRINT_LIMITS.sesion.Notas_internas,
          ),
        }
      : {}),
    ...sanitizarCamposOperativosSesion(s),
  };
}

export function sanitizarHoraHm(valor: string): string {
  const limpio = valor.trim();
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(limpio) ? limpio : '';
}

export function sanitizarDuracionEstimada(valor: number | null): number | null {
  if (valor === null) return null;
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return null;
  return Math.max(0, Math.min(1440, Math.round(valor)));
}

export function sanitizarHorasEstimadas(valor: number | null): number | null {
  if (valor === null) return null;
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return null;
  const acotado = Math.max(
    0,
    Math.min(BLUEPRINT_LIMITS.sesion.maxHorasEstimadas, valor),
  );
  return Math.round(acotado * 10000) / 10000;
}

export function sanitizarCamposOperativosSesion(
  s: Partial<Sesion>,
): Partial<Sesion> {
  const out: Partial<Sesion> = {};
  if (typeof s.Hora_sesión === 'string') {
    out.Hora_sesión = sanitizarHoraHm(s.Hora_sesión);
  }
  if (s.Duracion_estimada !== undefined) {
    out.Duracion_estimada = sanitizarDuracionEstimada(s.Duracion_estimada);
  }
  if (s.Horas_estimadas !== undefined) {
    out.Horas_estimadas = sanitizarHorasEstimadas(s.Horas_estimadas);
  }
  if (typeof s.Sena_monto === 'string') {
    out.Sena_monto = recortar(s.Sena_monto, BLUEPRINT_LIMITS.sesion.Sena_monto);
  }
  if (typeof s.Sena_fecha === 'string') {
    out.Sena_fecha = recortar(s.Sena_fecha, BLUEPRINT_LIMITS.sesion.Sena_fecha);
  }
  if (typeof s.Sena_metodo === 'string') {
    out.Sena_metodo = recortar(s.Sena_metodo, BLUEPRINT_LIMITS.sesion.Sena_metodo);
  }
  if (typeof s.Saldo_pendiente === 'string') {
    out.Saldo_pendiente = recortar(
      s.Saldo_pendiente,
      BLUEPRINT_LIMITS.sesion.Saldo_pendiente,
    );
  }
  if (typeof s.Moneda === 'string') {
    const m = s.Moneda.trim();
    out.Moneda = (MONEDAS_SESION_OPCIONES as readonly string[]).includes(m) ? m : '';
  }
  if (typeof s.Tasa_bcv === 'string') {
    out.Tasa_bcv = recortar(s.Tasa_bcv, BLUEPRINT_LIMITS.sesion.Tasa_bcv);
  }
  if (typeof s.Fecha_abono === 'string') {
    out.Fecha_abono = recortar(s.Fecha_abono, BLUEPRINT_LIMITS.sesion.Fecha_abono);
  }
  if (typeof s.Metodo_pago === 'string') {
    out.Metodo_pago = recortar(s.Metodo_pago, BLUEPRINT_LIMITS.sesion.Metodo_pago);
  }
  if (typeof s.Boceto_estado === 'string') {
    const b = s.Boceto_estado.trim();
    out.Boceto_estado = (ESTADOS_BOCETO_OPCIONES as readonly string[]).includes(b)
      ? b
      : '';
  }
  if (typeof s.Boceto_fecha_aprobacion === 'string') {
    out.Boceto_fecha_aprobacion = recortar(
      s.Boceto_fecha_aprobacion,
      BLUEPRINT_LIMITS.sesion.Boceto_fecha_aprobacion,
    );
  }
  if (typeof s.Boceto_notas === 'string') {
    out.Boceto_notas = recortar(s.Boceto_notas, BLUEPRINT_LIMITS.sesion.Boceto_notas);
  }
  if (typeof s.Curacion_limpieza === 'boolean') {
    out.Curacion_limpieza = s.Curacion_limpieza;
  }
  if (typeof s.Curacion_crema === 'boolean') {
    out.Curacion_crema = s.Curacion_crema;
  }
  if (typeof s.Curacion_proteccion === 'boolean') {
    out.Curacion_proteccion = s.Curacion_proteccion;
  }
  if (typeof s.Fecha_retoque === 'string') {
    out.Fecha_retoque = recortar(
      s.Fecha_retoque,
      BLUEPRINT_LIMITS.sesion.Fecha_retoque,
    );
  }
  if (typeof s.Curacion_notas === 'string') {
    out.Curacion_notas = recortar(
      s.Curacion_notas,
      BLUEPRINT_LIMITS.sesion.Curacion_notas,
    );
  }
  if (typeof s.Recordatorio_48h_estado === 'string') {
    const r = s.Recordatorio_48h_estado.trim();
    out.Recordatorio_48h_estado = (
      ESTADOS_RECORDATORIO_48H as readonly string[]
    ).includes(r)
      ? r
      : '';
  }
  if (typeof s.Recordatorio_48h_para === 'string') {
    out.Recordatorio_48h_para = recortar(
      s.Recordatorio_48h_para,
      BLUEPRINT_LIMITS.sesion.Recordatorio_48h_para,
    );
  }
  if (typeof s.Recordatorio_48h_enviado_at === 'string') {
    out.Recordatorio_48h_enviado_at = recortar(
      s.Recordatorio_48h_enviado_at,
      BLUEPRINT_LIMITS.sesion.Recordatorio_48h_enviado_at,
    );
  }
  if (typeof s.Artista_ID === 'string') {
    const aid = recortar(s.Artista_ID, BLUEPRINT_LIMITS.sesion.Artista_ID);
    out.Artista_ID = aid && BLUEPRINT_LIMITS.ID_PATTERN.test(aid) ? aid : '';
  }
  if (
    typeof s.Invitacion_codigo === 'string' &&
    esCodigoInvitacionValido(s.Invitacion_codigo)
  ) {
    out.Invitacion_codigo = recortar(
      s.Invitacion_codigo,
      BLUEPRINT_LIMITS.sesion.Invitacion_codigo,
    );
  }
  if (typeof s.Google_calendar_event_id === 'string') {
    const eid = recortar(
      s.Google_calendar_event_id,
      BLUEPRINT_LIMITS.sesion.Google_calendar_event_id,
    );
    out.Google_calendar_event_id =
      eid && BLUEPRINT_LIMITS.ID_PATTERN.test(eid) ? eid : '';
  }
  if (Array.isArray(s.Material_usado)) {
    out.Material_usado = sanitizarMaterialUsado(s.Material_usado);
  }
  if (typeof s.Pendiente_consulta === 'boolean') {
    out.Pendiente_consulta = s.Pendiente_consulta;
  }
  if (typeof s.Firma_cliente === 'string') {
    out.Firma_cliente =
      s.Firma_cliente.length <= BLUEPRINT_LIMITS.sesion.Firma_cliente
        ? s.Firma_cliente
        : '';
  }
  if (typeof s.Firma_tutor === 'string') {
    out.Firma_tutor =
      s.Firma_tutor.length <= BLUEPRINT_LIMITS.sesion.Firma_tutor
        ? s.Firma_tutor
        : '';
  }
  if (typeof s.Firma_tatuador === 'string') {
    out.Firma_tatuador =
      s.Firma_tatuador.length <= BLUEPRINT_LIMITS.sesion.Firma_tatuador
        ? s.Firma_tatuador
        : '';
  }
  if (Array.isArray(s.Material_planeado)) {
    out.Material_planeado = sanitizarMaterialUsado(s.Material_planeado);
  }
  if (Array.isArray(s.Merma_resumen)) {
    out.Merma_resumen = sanitizarMermaResumen(s.Merma_resumen);
  }
  if (typeof s.Hora_inicio_real === 'string') {
    out.Hora_inicio_real = recortar(
      s.Hora_inicio_real,
      BLUEPRINT_LIMITS.sesion.Hora_inicio_real,
    );
  }
  if (typeof s.Hora_cierre_real === 'string') {
    out.Hora_cierre_real = recortar(
      s.Hora_cierre_real,
      BLUEPRINT_LIMITS.sesion.Hora_cierre_real,
    );
  }
  if (s.Duracion_real_min !== undefined) {
    if (s.Duracion_real_min === null) {
      out.Duracion_real_min = null;
    } else if (typeof s.Duracion_real_min === 'number' && Number.isFinite(s.Duracion_real_min)) {
      out.Duracion_real_min = Math.max(
        0,
        Math.min(BLUEPRINT_LIMITS.sesion.maxDuracionRealMin, Math.round(s.Duracion_real_min)),
      );
    }
  }
  if (typeof s.Resultado_diseno === 'string') {
    const r = s.Resultado_diseno.trim();
    out.Resultado_diseno =
      r === 'Aprobado' || r === 'Pendiente de retoque' ? r : '';
  }
  if (s.Necesita_retoque === null || typeof s.Necesita_retoque === 'boolean') {
    out.Necesita_retoque = s.Necesita_retoque;
  }
  if (typeof s.Nota_cliente_cierre === 'string') {
    out.Nota_cliente_cierre = recortar(
      s.Nota_cliente_cierre,
      BLUEPRINT_LIMITS.sesion.Nota_cliente_cierre,
    );
  }
  return out;
}

export function sanitizarMaterialUsado(
  lista?: MaterialUsadoItem[],
): MaterialUsadoItem[] {
  if (!Array.isArray(lista) || lista.length === 0) return [];
  const lim = BLUEPRINT_LIMITS.sesion;
  const resultado: MaterialUsadoItem[] = [];
  for (const raw of lista) {
    if (!raw || typeof raw !== 'object') continue;
    const itemId = recortar(String(raw.item_id ?? ''), BLUEPRINT_LIMITS.inventarioItem.ID_item);
    if (!itemId || !BLUEPRINT_LIMITS.ID_PATTERN.test(itemId)) continue;
    const cantidadNum = Number(raw.cantidad);
    if (!Number.isFinite(cantidadNum) || cantidadNum < 0) continue;
    const cantidad = Math.round(Math.min(cantidadNum, lim.maxMaterialUsadoCantidad) * 10000) / 10000;
    const unidadRaw = String(raw.unidad ?? '').trim();
    const unidad: UnidadInventario = (UNIDADES_INVENTARIO as readonly string[]).includes(unidadRaw)
      ? (unidadRaw as UnidadInventario)
      : 'Unidad';
    resultado.push({ item_id: itemId, cantidad, unidad });
    if (resultado.length >= lim.maxMaterialUsadoItems) break;
  }
  return resultado;
}

export function sanitizarMermaResumen(
  lista?: Array<{
    item_id?: string;
    unidad?: string;
    planeado?: number;
    usado?: number;
    merma?: number;
  }>,
): Array<{
  item_id: string;
  unidad: UnidadInventario;
  planeado: number;
  usado: number;
  merma: number;
}> {
  if (!Array.isArray(lista) || lista.length === 0) return [];
  const lim = BLUEPRINT_LIMITS.sesion;
  const maxCant = lim.maxMaterialUsadoCantidad;
  const resultado: Array<{
    item_id: string;
    unidad: UnidadInventario;
    planeado: number;
    usado: number;
    merma: number;
  }> = [];
  for (const raw of lista) {
    if (!raw || typeof raw !== 'object') continue;
    const itemId = recortar(
      String(raw.item_id ?? ''),
      BLUEPRINT_LIMITS.inventarioItem.ID_item,
    );
    if (!itemId || !BLUEPRINT_LIMITS.ID_PATTERN.test(itemId)) continue;
    const planeadoNum = Number(raw.planeado);
    const usadoNum = Number(raw.usado);
    if (!Number.isFinite(planeadoNum) || planeadoNum < 0) continue;
    if (!Number.isFinite(usadoNum) || usadoNum < 0) continue;
    const planeado = Math.round(Math.min(planeadoNum, maxCant) * 10000) / 10000;
    const usado = Math.round(Math.min(usadoNum, maxCant) * 10000) / 10000;
    const merma = Math.round((usado - planeado) * 10000) / 10000;
    const unidadRaw = String(raw.unidad ?? '').trim();
    const unidad: UnidadInventario = (
      UNIDADES_INVENTARIO as readonly string[]
    ).includes(unidadRaw)
      ? (unidadRaw as UnidadInventario)
      : 'Unidad';
    resultado.push({ item_id: itemId, unidad, planeado, usado, merma });
    if (resultado.length >= lim.maxMermaItems) break;
  }
  return resultado;
}


export let duenoPanelCache: { uid: string; esDueno: boolean } | null = null;

export function setContextoDuenoPanel(uid: string | null, esDueno: boolean): void {
  duenoPanelCache = uid ? { uid, esDueno } : null;
}

export function esStudioOwnerActual(): boolean {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const email = (user.email ?? '').trim().toLowerCase();
  if (email === STUDIO_OWNER_EMAIL.toLowerCase()) return true;
  return Boolean(duenoPanelCache && duenoPanelCache.uid === user.uid && duenoPanelCache.esDueno);
}

export function assertStudioOwnerAuth(): void {
  if (!esStudioOwnerActual()) {
    throw new Error('Acceso restringido al dueño autenticado del estudio.');
  }
}

export function assertPanelStaffAuth(): void {
  if (!auth.currentUser?.emailVerified) {
    throw new Error('Acceso restringido al equipo autenticado del estudio.');
  }
}

export async function autorizarArtistaEnCliente(
  clienteId: string,
  artistaUid: string,
): Promise<void> {
  if (!esStudioOwnerActual()) return;
  const cid = recortar(clienteId, 128);
  const aid = recortar(artistaUid, 128);
  if (
    !cid ||
    !aid ||
    !BLUEPRINT_LIMITS.ID_PATTERN.test(cid) ||
    !BLUEPRINT_LIMITS.ID_PATTERN.test(aid)
  ) {
    return;
  }
  try {
    const ref = doc(db, CLIENTES_COL, cid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const data = snap.data() as Partial<Cliente>;
    const actuales = Array.isArray(data.Artistas_autorizados)
      ? data.Artistas_autorizados.filter(
          (x): x is string => typeof x === 'string' && BLUEPRINT_LIMITS.ID_PATTERN.test(x),
        )
      : [];
    if (actuales.includes(aid) || actuales.length >= 10) return;
    await updateDoc(ref, {
      Artistas_autorizados: [...actuales, aid],
    });
  } catch {
    // No bloquear el guardado de la sesión si falla la sincronización auxiliar
  }
}

export async function incrementarVecesRitualSeguro(clienteId: string): Promise<void> {
  const cid = recortar(clienteId, BLUEPRINT_LIMITS.cliente.ID_cliente);
  if (!cid || !BLUEPRINT_LIMITS.ID_PATTERN.test(cid)) return;
  try {
    await updateDoc(doc(db, CLIENTES_COL, cid), {
      Veces_ritual: increment(1),
    });
  } catch {
    // No bloquear la creación de la sesión si el documento del cliente tiene campos heredados
    // fuera del esquema estricto; sincronizarVecesRitualClientes reconcilia el conteo luego.
  }
}


export const MAX_OPS_WRITE_BATCH = 500;

export async function commitBatchDeletes(refs: DocumentReference[]): Promise<void> {
  const unicas = new Map<string, DocumentReference>();
  for (const ref of refs) {
    unicas.set(ref.path, ref);
  }
  const lista = Array.from(unicas.values());
  for (let i = 0; i < lista.length; i += 400) {
    const lote = lista.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const ref of lote) {
      batch.delete(ref);
    }
    await batch.commit();
  }
}

export async function recolectarRefsRelacionadasSesiones(
  sesiones: Sesion[],
  estricto = false,
): Promise<DocumentReference[]> {
  const refs: DocumentReference[] = [];
  const sesionIds = sesiones
    .map((s) => s.ID_sesion)
    .filter((id) => Boolean(id && BLUEPRINT_LIMITS.ID_PATTERN.test(id)));

  for (const s of sesiones) {
    if (!s.ID_sesion || !BLUEPRINT_LIMITS.ID_PATTERN.test(s.ID_sesion)) continue;
    refs.push(doc(db, SESIONES_COL, s.ID_sesion));
    refs.push(doc(db, SESION_CODIGOS_COL, s.ID_sesion));
    if (s.Codigo_cita && esCodigoCitaValido(s.Codigo_cita)) {
      refs.push(
        doc(
          db,
          CITAS_PUBLICAS_COL,
          construirCitaLookupKey(s.ID_sesion, s.Codigo_cita),
        ),
      );
    }
  }

  for (let i = 0; i < sesionIds.length; i += 30) {
    const chunk = sesionIds.slice(i, i + 30);
    const consulta = getDocs(
      query(collection(db, CITAS_PUBLICAS_COL), where('Sesion_ID', 'in', chunk)),
    );
    const citasSnap = estricto ? await consulta : await consulta.catch(() => null);
    if (citasSnap) {
      for (const d of citasSnap.docs) {
        refs.push(d.ref);
      }
    }
  }

  return refs;
}


export interface ResultadoNotificacionCorreo {
  intentado: boolean;
  enviado: boolean;
  motivo?: string;
  mensaje?: string;
}

export async function notificarSesionConfirmada(
  sesion: Sesion,
  nombreCliente?: string,
): Promise<ResultadoNotificacionCorreo> {
  try {
    const user = auth.currentUser;
    if (!user) {
      return {
        intentado: false,
        enviado: false,
        motivo: 'NO_AUTH',
        mensaje: 'Sesión guardada sin sesión autenticada para notificar.',
      };
    }

    let nombreFinal = (nombreCliente ?? '').trim();
    if (!nombreFinal && sesion.Cliente_ID) {
      const cliSnap = await getDoc(doc(db, CLIENTES_COL, sesion.Cliente_ID)).catch(
        () => null,
      );
      if (cliSnap?.exists()) {
        const cliData = cliSnap.data() as Partial<Cliente>;
        if (typeof cliData.Nombre === 'string') {
          nombreFinal = cliData.Nombre.trim();
        }
      }
    }

    const token = await user.getIdToken();
    const res = await fetch('/api/notificaciones/sesion-confirmada', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        sesionId: sesion.ID_sesion,
        toEmail: sesion.Correo_cliente,
        nombreCliente: nombreFinal || sesion.Correo_cliente,
        fechaSesion: sesion.Fecha_sesión,
        zona: sesion.Zona,
        arquetipo: sesion.Arquetipo,
        fraseAutor: sesion.Frase_autor,
      }),
    });

    const body = (await res.json().catch(() => ({}))) as {
      enviado?: boolean;
      motivo?: string;
      error?: string;
    };

    if (res.ok && body.enviado) {
      return {
        intentado: true,
        enviado: true,
        mensaje: `Correo de confirmación enviado a ${sesion.Correo_cliente}.`,
      };
    }

    if (body.motivo === 'SENDGRID_NOT_CONFIGURED') {
      return {
        intentado: true,
        enviado: false,
        motivo: body.motivo,
        mensaje:
          'Sesión confirmada. SendGrid no está configurado. Los recordatorios automáticos no se enviarán.',
      };
    }

    void registrarErrorSilencioso({
      error: new Error(body.error || `Notificación fallida (${body.motivo || res.status})`),
      contexto: `notificarSesionConfirmada (${sesion.ID_sesion})`,
      usuario: user.email ?? 'tatuador',
    });

    return {
      intentado: true,
      enviado: false,
      motivo: body.motivo || 'SENDGRID_ERROR',
      mensaje:
        body.error || 'Sesión confirmada, pero no se pudo enviar el correo al cliente.',
    };
  } catch (err) {
    void registrarErrorSilencioso({
      error: err,
      contexto: `notificarSesionConfirmada (${sesion.ID_sesion})`,
      usuario: auth.currentUser?.email ?? 'tatuador',
    });
    return {
      intentado: true,
      enviado: false,
      motivo: 'NETWORK_ERROR',
      mensaje: 'Sesión confirmada, pero falló la conexión con el servicio de correo.',
    };
  }
}


export function generarSesionLogId(indice: number): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `LOG-${Date.now()}-${indice}-${rand}`;
}


export const RATE_LIMIT_ERROR_MSG =
  'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.';
export const RATE_LIMIT_VERIFICACIONES_KEY = 'dinky_public_email_checks_v1';
export const RATE_LIMIT_ENVIOS_KEY = 'dinky_public_submits_v1';
export const RATE_LIMIT_CONSULTAS_CITA_KEY = 'dinky_public_cita_lookups_v1';
export const MAX_VERIFICACIONES_POR_MINUTO = 10;
export const VENTANA_VERIFICACION_MS = 60_000;
export const MAX_ENVIOS_POR_HORA = 5;
export const VENTANA_ENVIO_MS = 3_600_000;
export const MAX_CONSULTAS_CITA_POR_MINUTO = 10;

export const memRateLimitStore: Record<string, number[]> = {};

export function leerTimestampsVentana(key: string, ventanaMs: number): number[] {
  const ahora = Date.now();
  let lista: unknown = memRateLimitStore[key] ?? [];
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(key);
      if (raw) {
        lista = JSON.parse(raw);
      }
    }
  } catch {
    // Fallback en memoria si sessionStorage no está disponible
  }
  if (!Array.isArray(lista)) return [];
  return lista.filter((ts): ts is number => typeof ts === 'number' && ahora - ts < ventanaMs);
}

export function guardarTimestampsVentana(key: string, timestamps: number[]): void {
  memRateLimitStore[key] = timestamps;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(key, JSON.stringify(timestamps));
    }
  } catch {
    // Ignorar errores de cuota/modo privado en sessionStorage
  }
}


export function sanitizarFiltroDemografico(params: {
  yaTatuado: string;
  cantidadTatuajes: string;
  modificaciones: string;
  estiloInteres: string;
  estiloInteresOtro?: string;
  tamanoIdeal?: string;
}): {
  Ya_tatuado: string;
  Cantidad_tatuajes: string;
  Modificaciones: string;
  Estilo_interes: string;
  Estilo_interes_otro: string;
  Tamano_ideal: string;
} {
  const yaTatuadoLimpio = ['Sí', 'No'].includes(params.yaTatuado)
    ? params.yaTatuado
    : '';
  const cantidadLimpia =
    yaTatuadoLimpio === 'Sí' &&
    ['1-3', '4-10', 'Más de 10'].includes(params.cantidadTatuajes)
      ? params.cantidadTatuajes
      : '';
  const modificacionesLimpia = [
    'Piercings',
    'Expansiones',
    'Ninguna',
  ].includes(params.modificaciones)
    ? params.modificaciones
    : '';
  const estiloLimpio = [
    'Línea fina',
    'Blackwork',
    'Geométrico',
    'Realismo',
    'Microrealismo',
    'Neo-tradicional',
    'Tradicional',
    'Puntillismo / Dotwork',
    'Color',
    'Acuarela',
    'Ornamental',
    'Lettering',
    'Sketch / Boceto',
    'Otro',
    'No lo sé',
  ].includes(params.estiloInteres)
    ? params.estiloInteres
    : '';
  const estiloOtroLimpio =
    estiloLimpio === 'Otro'
      ? recortar(
          params.estiloInteresOtro ?? '',
          BLUEPRINT_LIMITS.cliente.Estilo_interes_otro,
        )
      : '';
  const tamanoIdealLimpio = [
    'Micro (hasta 4 cm)',
    'Pequeño (5-9 cm)',
    'Mediano (10-15 cm)',
    'Grande (16-25 cm)',
    'Pieza mayor / Manga (+25 cm)',
  ].includes(params.tamanoIdeal ?? '')
    ? (params.tamanoIdeal ?? '')
    : '';
  return {
    Ya_tatuado: yaTatuadoLimpio,
    Cantidad_tatuajes: cantidadLimpia,
    Modificaciones: modificacionesLimpia,
    Estilo_interes: estiloLimpio,
    Estilo_interes_otro: estiloOtroLimpio,
    Tamano_ideal: tamanoIdealLimpio,
  };
}


export function sanitizarEstadoLaboral(val: unknown): EstadoLaboralArtista | undefined {
  if (typeof val !== 'string') return undefined;
  return ESTADOS_LABORALES_ARTISTA.some((e) => e.id === val)
    ? (val as EstadoLaboralArtista)
    : undefined;
}


export const PERFIL_ESTUDIO_COL = 'perfil_estudio';

export function timestampAIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object' && 'toDate' in val) {
    const fn = (val as { toDate?: () => Date }).toDate;
    if (typeof fn === 'function') {
      try {
        return fn().toISOString();
      } catch {
        return '';
      }
    }
  }
  return '';
}


export const HORA_HHMM_REGEX = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
