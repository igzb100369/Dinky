import { BRAND_CONFIG } from '../config/marca';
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
} from '../engine/archetypeEngine';
import {
  type CatalogoServiciosEstudio,
  clonarCatalogoServiciosDefault,
  type CondicionesGeneralesServicios,
  type ServicioEstudioItem,
} from '../data/serviciosEstudio';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  registrarErrorSilencioso,
} from '../firebase';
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
} from '../types/dinky';
import {
  CATALOGO_ESTANDAR_ITEMS,
  PLANTILLAS_RECETAS_ESTILO,
} from '../data/catalogoEstandar';
import {
  analizarPresupuestoCliente,
  extraerYLimpiarPresupuestoDeNotas,
  formatearLineaAnalisisPresupuesto,
} from '../utils/presupuestoAnalisis';
import {
  extraerYLimpiarPagoDeNotas,
  normalizarTipoMonto,
} from '../components/MontoAcordadoField';
import {
  actualizarVerbalizacionEnNotas,
  calcularCalidadResultadoRitual,
  calcularSintesisPublica,
  tieneOrigenesRegistrados,
  VERBALIZACION_VACIA,
} from '../utils/verbalizacion';
import {
  contarRitualesPorClienteId,
  sesionTieneRitualCompletado,
} from '../utils/panelOperativo';
import { CODIGO_PAIS_POR_DEFECTO } from '../utils/telefono';
import {
  esCodigoInvitacionValido,
  normalizarCodigoInvitacion,
} from '../utils/invitacionUrl';

const CLIENTES_COL = 'clientes';
const PERFILES_INVITACION_COL = 'perfiles_invitacion';
const CAPTURAS_INVITADOS_COL = 'capturas_invitados';
const SESIONES_COL = 'sesiones';
const CORREOS_COL = 'correos_unicos';
const CITAS_PUBLICAS_COL = 'citas_publicas';
const SESION_CODIGOS_COL = 'sesion_codigos';
const CLIENTES_RECURRENTES_PUBLICOS_COL = 'clientes_recurrentes_publico';
const LIMITES_PUBLICOS_COL = 'limites_publicos';
const ERRORES_COL = 'errores';
const LOGS_COL = 'logs';
const BLOQUEOS_COL = 'bloqueos';
const ARTISTAS_COL = 'artistas';
const ITEMS_COL = 'items';
const RECETAS_COL = 'recetas';
const MOVIMIENTOS_COL = 'movimientos';
const PROVEEDORES_COL = 'proveedores';
const MANUAL_PROGRESO_COL = 'manual_progreso';
const RECORDATORIOS_RESPUESTAS_COL = 'recordatorios_respuestas';
const PROGRESO_MANUAL_COL = 'progreso_manual';
const RECORDATORIOS_SI_NO_COL = 'recordatorios_si_no';
const CONTADORES_DOC = doc(db, 'contadores', 'dinky');
const PARAMETROS_DOC = doc(db, 'parametros', 'dinky');
const ALFABETO_CODIGO_CITA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const LONGITUD_CODIGO_RANDOM = 6;

function recortar(valor: string | undefined | null, max: number): string {
  return (valor ?? '').trim().slice(0, max);
}

function normalizarCedulaComparacion(valor: string): string {
  return (valor ?? '').trim().replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
}

function normalizarTelefonoComparacion(valor: string): string {
  return (valor ?? '').replace(/\D/g, '');
}

function normalizarTelefonoClave(valor: string): string {
  const digits = normalizarTelefonoComparacion(valor);
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

async function calcularHashClienteRecurrente(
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

const LIMITE_PUBLICO_VENTANA_MS = 6 * 3_600_000;
const LIMITE_PUBLICO_MAX_ENVIOS = 2;

interface EstadoLimitePublico {
  correoHash: string;
  nuevoContador: number;
}

async function calcularHashCorreoLimite(correoNormalizado: string): Promise<string> {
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

function formatearTiempoRestanteLimite(restanteMs: number): string {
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

async function evaluarLimitePublicoPorCorreo(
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

interface CitaResumenPublicaDoc {
  ID_sesion: string;
  Fecha_sesión: string;
  Zona: string;
  Arquetipo: string;
  Estado: 'Pendiente' | 'Confirmada';
}

function construirResumenClienteRecurrenteData(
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

function construirClienteRecurrentePublicoDoc(
  cliente: Cliente,
  sesionesCliente: Sesion[],
) {
  return {
    ...construirResumenClienteRecurrenteData(cliente, sesionesCliente),
    Actualizado_at: serverTimestamp(),
  };
}

function sanitizarPiezas(piezas?: PiezaSesion[]): PiezaSesion[] {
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

const ESTADOS_SESION_SET = new Set<string>(ESTADOS_SESION);
const ISO_UTC_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

function normalizarEstadoHistorial(estado: unknown): string | null {
  const limpio = typeof estado === 'string' ? estado.trim() : '';
  return ESTADOS_SESION_SET.has(limpio) ? limpio : null;
}

function sanitizarHistorialEstados(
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

function crearEntradaHistorialEstado(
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

function obtenerUsuarioHistorialCreacion(esFlujoPublico: boolean): string {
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

function resumirZonasPiezas(piezas: PiezaSesion[], fallback: string): string {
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

function formatearSecuencia(prefijo: 'CLI' | 'SES', numero: number): string {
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

function construirCitaLookupKey(sesionId: string, codigoCita: string): string {
  return `${normalizarSesionIdInput(sesionId)}_${normalizarCodigoCita(codigoCita)}`;
}

function esErrorPermisosFirestore(error: unknown): boolean {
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

function construirCitaPublicaDoc(sesion: Sesion, codigoCita: string) {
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

function parsearFechaLocal(fechaStr: string): Date | null {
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

async function reservarSecuencia(opts: {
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

async function resolverIdSecuenciaLibre(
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

async function detectarColisionDocExistente(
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

async function calcularEnBackend(input: {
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

function sanitizarCliente(c: Cliente): Cliente {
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

function construirSesionConDiagnostico(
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

function sanitizarHoraHm(valor: string): string {
  const limpio = valor.trim();
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(limpio) ? limpio : '';
}

function sanitizarDuracionEstimada(valor: number | null): number | null {
  if (valor === null) return null;
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return null;
  return Math.max(0, Math.min(1440, Math.round(valor)));
}

function sanitizarHorasEstimadas(valor: number | null): number | null {
  if (valor === null) return null;
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return null;
  const acotado = Math.max(
    0,
    Math.min(BLUEPRINT_LIMITS.sesion.maxHorasEstimadas, valor),
  );
  return Math.round(acotado * 10000) / 10000;
}

function sanitizarCamposOperativosSesion(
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

export function subscribeClientes(
  onData: (clientes: Cliente[]) => void,
  onError?: (error: Error) => void,
  artistaUidFiltro?: string | null,
): () => void {
  const uid = (artistaUidFiltro ?? '').trim();
  const q = uid
    ? query(
        collection(db, CLIENTES_COL),
        where('Artistas_autorizados', 'array-contains', uid),
        limit(200),
      )
    : query(
        collection(db, CLIENTES_COL),
        orderBy('Fecha_registro', 'desc'),
        limit(200),
      );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as Cliente);
      if (uid) {
        items.sort((a, b) =>
          (b.Fecha_registro || '').localeCompare(a.Fecha_registro || ''),
        );
      }
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, CLIENTES_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export function subscribeSesiones(
  onData: (sesiones: Sesion[]) => void,
  onError?: (error: Error) => void,
  artistaUidFiltro?: string | null,
): () => void {
  const uid = (artistaUidFiltro ?? '').trim();
  const q = uid
    ? query(
        collection(db, SESIONES_COL),
        where('Artista_ID', '==', uid),
        limit(300),
      )
    : query(
        collection(db, SESIONES_COL),
        orderBy('Fecha_sesión', 'desc'),
        limit(300),
      );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as Sesion);
      if (uid) {
        items.sort((a, b) =>
          (b.Fecha_sesión || '').localeCompare(a.Fecha_sesión || ''),
        );
      }
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, SESIONES_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export function subscribeSesionCodigos(
  onData: (codigosPorSesion: Record<string, string>) => void,
  onError?: (error: Error) => void,
): () => void {
  const q = query(collection(db, SESION_CODIGOS_COL), limit(300));
  return onSnapshot(
    q,
    (snapshot) => {
      const mapa: Record<string, string> = {};
      for (const d of snapshot.docs) {
        const data = d.data() as { Sesion_ID?: string; Codigo_cita?: string };
        if (data.Sesion_ID && data.Codigo_cita) {
          mapa[data.Sesion_ID] = data.Codigo_cita;
        }
      }
      onData(mapa);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, SESION_CODIGOS_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function asegurarCodigosCitasFaltantes(
  sesiones: Sesion[],
  codigosActuales: Record<string, string>,
): Promise<void> {
  const faltantes = sesiones.filter((s) => {
    if (!s.ID_sesion) return false;
    const codigoSesionValido = Boolean(s.Codigo_cita && esCodigoCitaValido(s.Codigo_cita));
    const codigoMapaValido = Boolean(
      codigosActuales[s.ID_sesion] && esCodigoCitaValido(codigosActuales[s.ID_sesion]),
    );
    return !codigoSesionValido || !codigoMapaValido;
  });
  if (faltantes.length === 0) return;

  try {
    for (let i = 0; i < faltantes.length; i += 80) {
      const lote = faltantes.slice(i, i + 80);
      const batch = writeBatch(db);
      for (const s of lote) {
        const existenteSesion =
          s.Codigo_cita && esCodigoCitaValido(s.Codigo_cita)
            ? normalizarCodigoCita(s.Codigo_cita)
            : undefined;
        const existenteMapa =
          codigosActuales[s.ID_sesion] && esCodigoCitaValido(codigosActuales[s.ID_sesion])
            ? normalizarCodigoCita(codigosActuales[s.ID_sesion])
            : undefined;
        const codigo = existenteSesion ?? existenteMapa ?? generarCodigoCita();

        if (s.Codigo_cita !== codigo) {
          batch.update(doc(db, SESIONES_COL, s.ID_sesion), {
            Codigo_cita: codigo,
          });
        }
        batch.set(doc(db, SESION_CODIGOS_COL, s.ID_sesion), {
          Sesion_ID: s.ID_sesion,
          Codigo_cita: codigo,
        });
        batch.set(
          doc(db, CITAS_PUBLICAS_COL, construirCitaLookupKey(s.ID_sesion, codigo)),
          construirCitaPublicaDoc(s, codigo),
        );
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SESION_CODIGOS_COL);
  }
}

function limpiarMarcaMigracionPendiente(notas: string): string {
  return (notas ?? '')
    .split('\n')
    .filter((linea) => linea.trim() !== MARCA_MIGRACION_PENDIENTE)
    .join('\n')
    .trim();
}

function agregarMarcaMigracionPendiente(notas: string): string {
  const limpia = (notas ?? '').trim();
  if (limpia.includes(MARCA_MIGRACION_PENDIENTE)) {
    return recortar(limpia, BLUEPRINT_LIMITS.sesion.Notas_sesión);
  }
  const separada = limpia ? `${limpia}\n${MARCA_MIGRACION_PENDIENTE}` : MARCA_MIGRACION_PENDIENTE;
  return recortar(separada, BLUEPRINT_LIMITS.sesion.Notas_sesión);
}

export function sesionRequiereMigracionCamposLimpios(s: Sesion): boolean {
  const faltaCampoEnDoc =
    s.Tipo_monto === undefined ||
    s.Notas_pago === undefined ||
    s.Presupuesto_cliente === undefined ||
    s.Analisis_presupuesto === undefined;
  if (faltaCampoEnDoc) return true;

  const pagoExt = extraerYLimpiarPagoDeNotas(s.Notas_sesión ?? '');
  const presExt = extraerYLimpiarPresupuestoDeNotas(pagoExt.notasLimpias);
  return pagoExt.encontrado || presExt.encontrado;
}

function evaluarMigracionSesion(s: Sesion): {
  necesita: boolean;
  metodo: 'ya_migrada' | 'extraida' | 'vacia_pendiente';
  mensaje: string;
  patch: {
    Tipo_monto: string;
    Notas_pago: string;
    Presupuesto_cliente: string;
    Analisis_presupuesto: string;
    Notas_sesión: string;
  };
  sesionMigrada: Sesion;
} {
  const pagoExt = extraerYLimpiarPagoDeNotas(s.Notas_sesión ?? '');
  const presExt = extraerYLimpiarPresupuestoDeNotas(pagoExt.notasLimpias);

  const tipoMontoFinal =
    normalizarTipoMonto(s.Tipo_monto) || pagoExt.tipoMonto || '';
  const notasPagoFinal = recortar(
    s.Notas_pago || pagoExt.notasPago,
    BLUEPRINT_LIMITS.sesion.Notas_pago,
  );
  const presupuestoClienteFinal = recortar(
    s.Presupuesto_cliente || presExt.presupuestoCliente,
    BLUEPRINT_LIMITS.sesion.Presupuesto_cliente,
  );
  const analisisPresupuestoFinal = recortar(
    s.Analisis_presupuesto || presExt.analisisPresupuesto,
    BLUEPRINT_LIMITS.sesion.Analisis_presupuesto,
  );

  const faltaCampoEnDoc =
    s.Tipo_monto === undefined ||
    s.Notas_pago === undefined ||
    s.Presupuesto_cliente === undefined ||
    s.Analisis_presupuesto === undefined;
  const huboLimpieza = pagoExt.encontrado || presExt.encontrado;

  const tieneAlgunDatoLimpio = Boolean(
    tipoMontoFinal ||
      notasPagoFinal ||
      presupuestoClienteFinal ||
      analisisPresupuestoFinal,
  );

  let notasSesionFinal: string;
  let metodo: 'ya_migrada' | 'extraida' | 'vacia_pendiente' = 'ya_migrada';
  let mensaje = '';

  if (huboLimpieza || tieneAlgunDatoLimpio) {
    notasSesionFinal = recortar(
      limpiarMarcaMigracionPendiente(presExt.notasLimpias),
      BLUEPRINT_LIMITS.sesion.Notas_sesión,
    );
    metodo = 'extraida';
    mensaje =
      'Sesión antigua migrada al abrir: se extrajeron los datos de pago/presupuesto desde Notas_sesión.';
  } else if (faltaCampoEnDoc) {
    notasSesionFinal = agregarMarcaMigracionPendiente(presExt.notasLimpias);
    metodo = 'vacia_pendiente';
    mensaje =
      'Sesión sin formato previo de pago/presupuesto: se inicializaron los campos vacíos y se marcó como [Migración pendiente].';
  } else {
    notasSesionFinal = recortar(
      presExt.notasLimpias,
      BLUEPRINT_LIMITS.sesion.Notas_sesión,
    );
  }

  const cambiaAlgunValor =
    s.Tipo_monto !== tipoMontoFinal ||
    s.Notas_pago !== notasPagoFinal ||
    s.Presupuesto_cliente !== presupuestoClienteFinal ||
    s.Analisis_presupuesto !== analisisPresupuestoFinal ||
    (s.Notas_sesión ?? '') !== notasSesionFinal;

  const necesita = Boolean(s.ID_sesion) && (faltaCampoEnDoc || huboLimpieza || cambiaAlgunValor);
  const patch = {
    Tipo_monto: tipoMontoFinal,
    Notas_pago: notasPagoFinal,
    Presupuesto_cliente: presupuestoClienteFinal,
    Analisis_presupuesto: analisisPresupuestoFinal,
    Notas_sesión: notasSesionFinal,
  };

  return {
    necesita,
    metodo: necesita ? metodo : 'ya_migrada',
    mensaje: necesita ? mensaje : '',
    patch,
    sesionMigrada: {
      ...s,
      ...patch,
    },
  };
}

export async function migrarSesionAlLeer(
  sesion: Sesion,
): Promise<ResultadoMigracionSesion> {
  if (!sesion?.ID_sesion) {
    return {
      sesion,
      migrada: false,
      metodo: 'ya_migrada',
      mensaje: '',
    };
  }

  const evaluacion = evaluarMigracionSesion(sesion);
  if (!evaluacion.necesita) {
    return {
      sesion,
      migrada: false,
      metodo: 'ya_migrada',
      mensaje: '',
    };
  }

  if (!esStudioOwnerActual()) {
    return {
      sesion,
      migrada: false,
      metodo: 'sin_permisos',
      mensaje:
        'Esta cita requiere revisión del estudio. Contacta al estudio para reagendar.',
    };
  }

  const path = `${SESIONES_COL}/${sesion.ID_sesion}`;
  try {
    await updateDoc(doc(db, SESIONES_COL, sesion.ID_sesion), evaluacion.patch);
    return {
      sesion: evaluacion.sesionMigrada,
      migrada: true,
      metodo: evaluacion.metodo,
      mensaje: evaluacion.mensaje,
    };
  } catch (error) {
    if (esErrorPermisosFirestore(error)) {
      void registrarErrorSilencioso({
        error,
        contexto: `migrarSesionAlLeer (${sesion.ID_sesion})`,
        usuario: auth.currentUser?.email ?? 'público',
      });
      return {
        sesion,
        migrada: false,
        metodo: 'sin_permisos',
        mensaje:
          'Esta cita requiere revisión del estudio. Contacta al estudio para reagendar.',
      };
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function migrarCamposLimpiosSesionesFaltantes(
  sesiones: Sesion[],
): Promise<number> {
  const pendientes = sesiones
    .map((s) => {
      if (!s.ID_sesion) return null;
      const ev = evaluarMigracionSesion(s);
      if (!ev.necesita) return null;
      return {
        id: s.ID_sesion,
        patch: ev.patch,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  if (pendientes.length === 0) return 0;

  try {
    for (let i = 0; i < pendientes.length; i += 80) {
      const lote = pendientes.slice(i, i + 80);
      const batch = writeBatch(db);
      for (const item of lote) {
        batch.update(doc(db, SESIONES_COL, item.id), item.patch);
      }
      await batch.commit();
    }
    return pendientes.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SESIONES_COL);
  }
}

export async function obtenerDatosParaEstadisticas(): Promise<{
  clientes: Cliente[];
  sesiones: Sesion[];
}> {
  try {
    const [clientesSnap, sesionesSnap] = await Promise.all([
      getDocs(collection(db, CLIENTES_COL)),
      getDocs(collection(db, SESIONES_COL)),
    ]);
    return {
      clientes: clientesSnap.docs.map((d) => d.data() as Cliente),
      sesiones: sesionesSnap.docs.map((d) => d.data() as Sesion),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `${CLIENTES_COL},${SESIONES_COL}`);
  }
}

export async function obtenerDatosParaPanelOperativo(opciones?: {
  artistaUidFiltro?: string | null;
  esDueno?: boolean;
}): Promise<{
  clientes: Cliente[];
  sesiones: Sesion[];
  erroresCount: number;
  erroresAproximado: boolean;
}> {
  if (!auth.currentUser?.emailVerified) {
    throw new Error('Acceso restringido al tatuador autenticado.');
  }
  const uid = (opciones?.artistaUidFiltro ?? '').trim();
  const incluirErrores = !uid && opciones?.esDueno !== false;
  try {
    const clientesQuery = uid
      ? query(
          collection(db, CLIENTES_COL),
          where('Artistas_autorizados', 'array-contains', uid),
          limit(500),
        )
      : query(collection(db, CLIENTES_COL), limit(1000));
    const sesionesQuery = uid
      ? query(
          collection(db, SESIONES_COL),
          where('Artista_ID', '==', uid),
          limit(1000),
        )
      : query(collection(db, SESIONES_COL), limit(2000));

    const [clientesSnap, sesionesSnap, erroresRes] = await Promise.all([
      getDocs(clientesQuery),
      getDocs(sesionesQuery),
      incluirErrores
        ? getCountFromServer(collection(db, ERRORES_COL))
            .then((snap) => ({
              count: snap.data().count,
              aproximado: false,
            }))
            .catch(async () => {
              const fallback = await getDocs(
                query(collection(db, ERRORES_COL), limit(100)),
              );
              return {
                count: fallback.size,
                aproximado: fallback.size >= 100,
              };
            })
        : Promise.resolve({ count: 0, aproximado: false }),
    ]);

    return {
      clientes: clientesSnap.docs.map((d) => d.data() as Cliente),
      sesiones: sesionesSnap.docs.map((d) => d.data() as Sesion),
      erroresCount: erroresRes.count,
      erroresAproximado: erroresRes.aproximado,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.LIST,
      `${CLIENTES_COL},${SESIONES_COL}${incluirErrores ? `,${ERRORES_COL}` : ''}`,
    );
  }
}

export async function sincronizarVecesRitualClientes(
  clientes: Cliente[],
  sesiones: Sesion[],
  yaIntentados?: Map<string, number>,
): Promise<number> {
  if (!auth.currentUser?.emailVerified || clientes.length === 0) return 0;

  const conteosSesiones = contarRitualesPorClienteId(clientes, sesiones);
  const pendientes: Array<{ clienteId: string; valor: number }> = [];

  for (const c of clientes) {
    if (!c.ID_cliente || !BLUEPRINT_LIMITS.ID_PATTERN.test(c.ID_cliente)) continue;
    const enSesiones = conteosSesiones.get(c.ID_cliente) ?? 0;
    const tieneCampo =
      typeof c.Veces_ritual === 'number' &&
      Number.isFinite(c.Veces_ritual) &&
      c.Veces_ritual >= 0;
    const actual = tieneCampo ? Math.floor(c.Veces_ritual!) : 0;
    const objetivo = Math.min(10000, Math.max(actual, enSesiones));

    if (tieneCampo && objetivo === actual) continue;
    if (yaIntentados?.get(c.ID_cliente) === objetivo) continue;

    yaIntentados?.set(c.ID_cliente, objetivo);
    pendientes.push({ clienteId: c.ID_cliente, valor: objetivo });
  }

  if (pendientes.length === 0) return 0;

  let actualizados = 0;
  for (let i = 0; i < pendientes.length; i += 80) {
    const lote = pendientes.slice(i, i + 80);
    const batch = writeBatch(db);
    for (const item of lote) {
      batch.update(doc(db, CLIENTES_COL, item.clienteId), {
        Veces_ritual: item.valor,
      });
    }
    try {
      await batch.commit();
      actualizados += lote.length;
    } catch {
      // Si un documento heredado no pasa validación o falla red, no bloquea el panel ni reintenta en bucle.
    }
  }
  return actualizados;
}

let duenoPanelCache: { uid: string; esDueno: boolean } | null = null;

export function setContextoDuenoPanel(uid: string | null, esDueno: boolean): void {
  duenoPanelCache = uid ? { uid, esDueno } : null;
}

function esStudioOwnerActual(): boolean {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const email = (user.email ?? '').trim().toLowerCase();
  if (email === STUDIO_OWNER_EMAIL.toLowerCase()) return true;
  return Boolean(duenoPanelCache && duenoPanelCache.uid === user.uid && duenoPanelCache.esDueno);
}

function assertStudioOwnerAuth(): void {
  if (!esStudioOwnerActual()) {
    throw new Error('Acceso restringido al dueño autenticado del estudio.');
  }
}

function assertPanelStaffAuth(): void {
  if (!auth.currentUser?.emailVerified) {
    throw new Error('Acceso restringido al equipo autenticado del estudio.');
  }
}

async function autorizarArtistaEnCliente(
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

async function incrementarVecesRitualSeguro(clienteId: string): Promise<void> {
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

async function sincronizarProyeccionRecurrentePorClienteId(
  clienteId: string,
  clienteOpcional?: Cliente,
  sesionesOpcionales?: Sesion[],
): Promise<void> {
  if (!esStudioOwnerActual() || !clienteId) return;
  if (!BLUEPRINT_LIMITS.ID_PATTERN.test(clienteId)) return;

  let clienteDoc = clienteOpcional;
  if (!clienteDoc) {
    const cliSnap = await getDoc(doc(db, CLIENTES_COL, clienteId)).catch(() => null);
    if (!cliSnap?.exists()) return;
    clienteDoc = { ...(cliSnap.data() as Cliente), ID_cliente: cliSnap.id };
  }

  let sesionesCliente = sesionesOpcionales;
  if (!sesionesCliente) {
    const sesSnap = await getDocs(
      query(collection(db, SESIONES_COL), where('Cliente_ID', '==', clienteId), limit(50)),
    ).catch(() => null);
    sesionesCliente = sesSnap
      ? sesSnap.docs.map((d) => ({ ...(d.data() as Sesion), ID_sesion: d.id }))
      : [];
  }

  const lookupHash = await calcularHashClienteRecurrente(
    clienteDoc.Correo,
    clienteDoc.Nro_cedula,
    clienteDoc.Teléfono,
  );

  const existentesSnap = await getDocs(
    query(
      collection(db, CLIENTES_RECURRENTES_PUBLICOS_COL),
      where('Cliente_ID', '==', clienteId),
    ),
  ).catch(() => null);

  const batch = writeBatch(db);
  let operaciones = 0;

  if (existentesSnap) {
    for (const d of existentesSnap.docs) {
      if (d.id !== lookupHash) {
        batch.delete(d.ref);
        operaciones += 1;
      }
    }
  }

  if (lookupHash) {
    batch.set(
      doc(db, CLIENTES_RECURRENTES_PUBLICOS_COL, lookupHash),
      construirClienteRecurrentePublicoDoc(clienteDoc, sesionesCliente),
    );
    operaciones += 1;
  }

  if (operaciones > 0) {
    await batch.commit();
  }
}

export async function asegurarProyeccionesRecurrentesPublicas(
  clientes: Cliente[],
  sesiones: Sesion[],
): Promise<number> {
  if (!esStudioOwnerActual() || clientes.length === 0) return 0;

  const sesionesPorCliente = new Map<string, Sesion[]>();
  for (const s of sesiones) {
    if (!s.Cliente_ID) continue;
    const lista = sesionesPorCliente.get(s.Cliente_ID) ?? [];
    lista.push(s);
    sesionesPorCliente.set(s.Cliente_ID, lista);
  }

  const existentesSnap = await getDocs(
    collection(db, CLIENTES_RECURRENTES_PUBLICOS_COL),
  ).catch(() => null);

  const existentesPorHash = new Map<string, Record<string, unknown>>();
  const hashesPorClienteId = new Map<string, string[]>();
  if (existentesSnap) {
    for (const d of existentesSnap.docs) {
      const data = d.data() as Record<string, unknown>;
      existentesPorHash.set(d.id, data);
      const cid = typeof data.Cliente_ID === 'string' ? data.Cliente_ID : '';
      if (cid) {
        const arr = hashesPorClienteId.get(cid) ?? [];
        arr.push(d.id);
        hashesPorClienteId.set(cid, arr);
      }
    }
  }

  const ops: Array<
    | { tipo: 'set'; hash: string; payload: ReturnType<typeof construirClienteRecurrentePublicoDoc> }
    | { tipo: 'delete'; hash: string }
  > = [];

  for (const cliente of clientes) {
    if (!cliente.ID_cliente || !BLUEPRINT_LIMITS.ID_PATTERN.test(cliente.ID_cliente)) {
      continue;
    }
    const lookupHash = await calcularHashClienteRecurrente(
      cliente.Correo,
      cliente.Nro_cedula,
      cliente.Teléfono,
    );

    const hashesPrevios = hashesPorClienteId.get(cliente.ID_cliente) ?? [];
    for (const h of hashesPrevios) {
      if (h !== lookupHash) {
        ops.push({ tipo: 'delete', hash: h });
      }
    }

    if (!lookupHash) continue;

    const sesionesCli = sesionesPorCliente.get(cliente.ID_cliente) ?? [];
    const esperado = construirResumenClienteRecurrenteData(cliente, sesionesCli);
    const actual = existentesPorHash.get(lookupHash);

    const igual =
      actual &&
      actual.Cliente_ID === esperado.Cliente_ID &&
      actual.Nombre === esperado.Nombre &&
      actual.Correo === esperado.Correo &&
      actual.Ultimo_arquetipo === esperado.Ultimo_arquetipo &&
      actual.Fecha_ultima_sesion === esperado.Fecha_ultima_sesion &&
      JSON.stringify(actual.Citas_pendientes ?? []) ===
        JSON.stringify(esperado.Citas_pendientes);

    if (!igual) {
      ops.push({
        tipo: 'set',
        hash: lookupHash,
        payload: {
          ...esperado,
          Actualizado_at: serverTimestamp(),
        },
      });
    }
  }

  if (ops.length === 0) return 0;

  for (let i = 0; i < ops.length; i += 350) {
    const lote = ops.slice(i, i + 350);
    const batch = writeBatch(db);
    for (const op of lote) {
      const ref = doc(db, CLIENTES_RECURRENTES_PUBLICOS_COL, op.hash);
      if (op.tipo === 'delete') {
        batch.delete(ref);
      } else {
        batch.set(ref, op.payload);
      }
    }
    await batch.commit();
  }

  return ops.length;
}

const MAX_OPS_WRITE_BATCH = 500;

async function commitBatchDeletes(refs: DocumentReference[]): Promise<void> {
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

async function recolectarRefsRelacionadasSesiones(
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

export async function eliminarClienteYSesiones(cliente: Cliente): Promise<{
  sesionesEliminadas: number;
  sesionIds: string[];
}> {
  assertStudioOwnerAuth();

  if (!cliente.ID_cliente || !BLUEPRINT_LIMITS.ID_PATTERN.test(cliente.ID_cliente)) {
    throw new Error('ID de cliente inválido.');
  }

  const correoNorm = normalizarCorreo(cliente.Correo || '');
  const path = `${CLIENTES_COL}/${cliente.ID_cliente}`;

  try {
    const [porIdSnap, porCorreoSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, SESIONES_COL),
          where('Cliente_ID', '==', cliente.ID_cliente),
        ),
      ),
      correoNorm
        ? getDocs(
            query(
              collection(db, SESIONES_COL),
              where('Correo_cliente', '==', correoNorm),
            ),
          )
        : Promise.resolve(null),
    ]);

    const mapaSesiones = new Map<string, Sesion>();
    for (const d of porIdSnap.docs) {
      const ses = d.data() as Sesion;
      mapaSesiones.set(ses.ID_sesion || d.id, {
        ...ses,
        ID_sesion: ses.ID_sesion || d.id,
      });
    }
    if (porCorreoSnap) {
      for (const d of porCorreoSnap.docs) {
        const ses = d.data() as Sesion;
        mapaSesiones.set(ses.ID_sesion || d.id, {
          ...ses,
          ID_sesion: ses.ID_sesion || d.id,
        });
      }
    }

    const sesionesCliente = Array.from(mapaSesiones.values());
    const refs = await recolectarRefsRelacionadasSesiones(sesionesCliente, true);
    refs.push(doc(db, CLIENTES_COL, cliente.ID_cliente));

    if (correoNorm) {
      const correoRef = doc(db, CORREOS_COL, correoNorm);
      const correoSnap = await getDoc(correoRef);
      if (correoSnap.exists()) {
        const ownerId = (correoSnap.data() as { clienteId?: string }).clienteId;
        if (!ownerId || ownerId === cliente.ID_cliente) {
          refs.push(correoRef);
        }
      }
    }

    const proyeccionesSnap = await getDocs(
      query(
        collection(db, CLIENTES_RECURRENTES_PUBLICOS_COL),
        where('Cliente_ID', '==', cliente.ID_cliente),
      ),
    );
    for (const d of proyeccionesSnap.docs) {
      refs.push(d.ref);
    }

    const refsUnicasMapa = new Map<string, DocumentReference>();
    for (const ref of refs) {
      refsUnicasMapa.set(ref.path, ref);
    }
    const refsUnicas = Array.from(refsUnicasMapa.values());
    if (refsUnicas.length > MAX_OPS_WRITE_BATCH) {
      throw new Error(
        `El borrado requiere ${refsUnicas.length} operaciones y supera el límite atómico de ${MAX_OPS_WRITE_BATCH} de Firestore.`,
      );
    }

    const batch = writeBatch(db);
    for (const ref of refsUnicas) {
      batch.delete(ref);
    }
    await batch.commit();

    return {
      sesionesEliminadas: sesionesCliente.length,
      sesionIds: sesionesCliente.map((s) => s.ID_sesion),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function eliminarSesion(
  sesion: Sesion,
  codigoCitaAlternativo?: string,
): Promise<void> {
  assertStudioOwnerAuth();

  const sesionId = (sesion.ID_sesion ?? '').trim();
  if (!sesionId || !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) {
    throw new Error('ID de sesión inválido.');
  }

  const path = `${SESIONES_COL}/${sesionId}`;
  try {
    const refs = await recolectarRefsRelacionadasSesiones([sesion]);

    const codigoAlt = codigoCitaAlternativo
      ? normalizarCodigoCita(codigoCitaAlternativo)
      : '';
    if (codigoAlt && esCodigoCitaValido(codigoAlt)) {
      refs.push(
        doc(db, CITAS_PUBLICAS_COL, construirCitaLookupKey(sesionId, codigoAlt)),
      );
    }

    const codigoSnap = await getDoc(doc(db, SESION_CODIGOS_COL, sesionId)).catch(
      () => null,
    );
    if (codigoSnap?.exists()) {
      const codigoDoc = (codigoSnap.data() as { Codigo_cita?: string }).Codigo_cita;
      if (codigoDoc && esCodigoCitaValido(codigoDoc)) {
        refs.push(
          doc(
            db,
            CITAS_PUBLICAS_COL,
            construirCitaLookupKey(sesionId, normalizarCodigoCita(codigoDoc)),
          ),
        );
      }
    }

    await commitBatchDeletes(refs);
    if (sesion.Cliente_ID) {
      await sincronizarProyeccionRecurrentePorClienteId(sesion.Cliente_ID).catch(
        () => {},
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function crearCliente(
  datos: Omit<Cliente, 'ID_cliente' | 'Fecha_registro' | 'Timestamp_consentimiento'> & {
    ID_cliente?: string;
    Fecha_registro?: string;
    Timestamp_consentimiento?: string;
  },
): Promise<Cliente> {
  const correoNorm = normalizarCorreo(datos.Correo);
  if (!correoNorm) {
    throw new Error('El correo electrónico es obligatorio.');
  }

  // Verificar duplicado antes de reservar secuencia
  const idxRef = doc(db, CORREOS_COL, correoNorm);
  try {
    const idxSnap = await getDoc(idxRef);
    if (idxSnap.exists()) {
      throw new Error('Ya existe un cliente registrado con ese correo electrónico.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Ya existe')) {
      throw err;
    }
    // Si no existía o falla lectura, el writeBatch validará en reglas
  }

  const ahora = new Date().toISOString();
  let id =
    datos.ID_cliente && BLUEPRINT_LIMITS.ID_PATTERN.test(datos.ID_cliente)
      ? datos.ID_cliente
      : (await reservarSecuencia({ cliente: true })).clienteId!;

  if (!datos.ID_cliente) {
    id = await resolverIdSecuenciaLibre(CLIENTES_COL, 'cliente', id);
  }

  const artistaCreadorUid =
    auth.currentUser?.emailVerified &&
    !esStudioOwnerActual() &&
    !datos.Artistas_autorizados
      ? auth.currentUser.uid
      : null;

  const cliente = sanitizarCliente({
    ...datos,
    ID_cliente: id,
    Correo: correoNorm,
    Timestamp_consentimiento: datos.Consentimiento
      ? datos.Timestamp_consentimiento || ahora
      : '',
    Fecha_registro: datos.Fecha_registro || ahora,
    Veces_ritual: datos.Veces_ritual ?? 0,
    ...(artistaCreadorUid ? { Artistas_autorizados: [artistaCreadorUid] } : {}),
  });

  const path = `${CLIENTES_COL}/${cliente.ID_cliente}`;
  const lookupHash = esStudioOwnerActual()
    ? await calcularHashClienteRecurrente(
        cliente.Correo,
        cliente.Nro_cedula,
        cliente.Teléfono,
      )
    : null;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, CORREOS_COL, cliente.Correo), {
      clienteId: cliente.ID_cliente,
    });
    batch.set(doc(db, CLIENTES_COL, cliente.ID_cliente), cliente);
    if (lookupHash) {
      batch.set(
        doc(db, CLIENTES_RECURRENTES_PUBLICOS_COL, lookupHash),
        construirClienteRecurrentePublicoDoc(cliente, []),
      );
    }
    await batch.commit();
    return cliente;
  } catch (error) {
    const existingIdx = await getDoc(idxRef).catch(() => null);
    if (existingIdx?.exists()) {
      throw new Error('Ya existe un cliente registrado con ese correo electrónico.');
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function actualizarCliente(
  cliente: Cliente,
  correoAnterior?: string,
): Promise<Cliente> {
  const limpio = sanitizarCliente(cliente);
  const path = `${CLIENTES_COL}/${limpio.ID_cliente}`;
  const anteriorNorm = correoAnterior ? normalizarCorreo(correoAnterior) : limpio.Correo;

  if (anteriorNorm !== limpio.Correo) {
    const nuevoIdx = await getDoc(doc(db, CORREOS_COL, limpio.Correo));
    if (nuevoIdx.exists() && nuevoIdx.data()?.clienteId !== limpio.ID_cliente) {
      throw new Error('Ya existe otro cliente con ese correo electrónico.');
    }
  }

  try {
    await updateDoc(doc(db, CLIENTES_COL, limpio.ID_cliente), {
      Nombre: limpio.Nombre,
      Correo: limpio.Correo,
      Teléfono: limpio.Teléfono,
      Nro_cedula: limpio.Nro_cedula,
      Edad: limpio.Edad,
      Género: limpio.Género,
      Canal_captacion: limpio.Canal_captacion,
      Alergias: limpio.Alergias,
      Consentimiento: limpio.Consentimiento,
      Timestamp_consentimiento: limpio.Timestamp_consentimiento,
      Tipo_cliente: limpio.Tipo_cliente,
      Notas: limpio.Notas,
      Estilo_deseado: limpio.Estilo_deseado,
      Color_deseado: limpio.Color_deseado,
      Nivel_detalle_deseado: limpio.Nivel_detalle_deseado,
      Imagen_referencia_url: limpio.Imagen_referencia_url,
      ...(limpio.Foto_cedula_frontal !== undefined
        ? { Foto_cedula_frontal: limpio.Foto_cedula_frontal }
        : {}),
      ...(limpio.Foto_cedula_trasera !== undefined
        ? { Foto_cedula_trasera: limpio.Foto_cedula_trasera }
        : {}),
      ...(limpio.Ya_tatuado !== undefined
        ? { Ya_tatuado: limpio.Ya_tatuado }
        : {}),
      ...(limpio.Cantidad_tatuajes !== undefined
        ? { Cantidad_tatuajes: limpio.Cantidad_tatuajes }
        : {}),
      ...(limpio.Modificaciones !== undefined
        ? { Modificaciones: limpio.Modificaciones }
        : {}),
      ...(limpio.Estilo_interes !== undefined
        ? { Estilo_interes: limpio.Estilo_interes }
        : {}),
      ...(limpio.Estilo_interes_otro !== undefined
        ? { Estilo_interes_otro: limpio.Estilo_interes_otro }
        : {}),
      ...(limpio.Tamano_ideal !== undefined
        ? { Tamano_ideal: limpio.Tamano_ideal }
        : {}),
    });

    if (anteriorNorm !== limpio.Correo) {
      await setDoc(doc(db, CORREOS_COL, limpio.Correo), {
        clienteId: limpio.ID_cliente,
      });
      if (anteriorNorm) {
        await deleteDoc(doc(db, CORREOS_COL, anteriorNorm)).catch(() => {});
      }
    }

    await sincronizarProyeccionRecurrentePorClienteId(
      limpio.ID_cliente,
      limpio,
    ).catch(() => {});

    return limpio;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function guardarDocumentosConsulta(params: {
  clienteId: string;
  sesionId: string;
  clientePatch: {
    Nro_cedula: string;
    Género: string;
    Canal_captacion: string;
    Alergias: string;
    Consentimiento: boolean;
    Timestamp_consentimiento: string;
    Notas: string;
    Estilo_deseado: string;
    Color_deseado: string;
    Nivel_detalle_deseado: string;
    Imagen_referencia_url: string;
    Foto_cedula_frontal: string;
    Foto_cedula_trasera: string;
  };
  sesionPatch: {
    Pendiente_consulta: boolean;
    Firma_cliente: string;
    Firma_tutor: string;
    Firma_tatuador: string;
    Notas_sesión: string;
  };
}): Promise<void> {
  const { clienteId, sesionId, clientePatch, sesionPatch } = params;
  const maxFoto = BLUEPRINT_LIMITS.cliente.Foto_cedula_frontal;
  const maxFirma = BLUEPRINT_LIMITS.sesion.Firma_cliente;
  if (clientePatch.Foto_cedula_frontal.length > maxFoto) {
    throw new Error('La foto frontal de la cédula supera el tamaño máximo permitido.');
  }
  if (clientePatch.Foto_cedula_trasera.length > maxFoto) {
    throw new Error('La foto trasera de la cédula supera el tamaño máximo permitido.');
  }
  if (sesionPatch.Firma_cliente.length > maxFirma) {
    throw new Error('La firma del cliente supera el tamaño máximo permitido.');
  }
  if (sesionPatch.Firma_tutor.length > maxFirma) {
    throw new Error('La firma del tutor supera el tamaño máximo permitido.');
  }
  if (sesionPatch.Firma_tatuador.length > maxFirma) {
    throw new Error('La firma del tatuador supera el tamaño máximo permitido.');
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, CLIENTES_COL, clienteId), {
      Nro_cedula: recortar(clientePatch.Nro_cedula, BLUEPRINT_LIMITS.cliente.Nro_cedula),
      Género: recortar(clientePatch.Género, BLUEPRINT_LIMITS.cliente.Género),
      Canal_captacion: recortar(
        clientePatch.Canal_captacion,
        BLUEPRINT_LIMITS.cliente.Canal_captacion,
      ),
      Alergias: recortar(clientePatch.Alergias, BLUEPRINT_LIMITS.cliente.Alergias),
      Consentimiento: Boolean(clientePatch.Consentimiento),
      Timestamp_consentimiento: recortar(
        clientePatch.Timestamp_consentimiento,
        BLUEPRINT_LIMITS.cliente.Timestamp_consentimiento,
      ),
      Notas: recortar(clientePatch.Notas, BLUEPRINT_LIMITS.cliente.Notas),
      Estilo_deseado: recortar(
        clientePatch.Estilo_deseado,
        BLUEPRINT_LIMITS.cliente.Estilo_deseado,
      ),
      Color_deseado: recortar(
        clientePatch.Color_deseado,
        BLUEPRINT_LIMITS.cliente.Color_deseado,
      ),
      Nivel_detalle_deseado: recortar(
        clientePatch.Nivel_detalle_deseado,
        BLUEPRINT_LIMITS.cliente.Nivel_detalle_deseado,
      ),
      Imagen_referencia_url: recortar(
        clientePatch.Imagen_referencia_url,
        BLUEPRINT_LIMITS.cliente.Imagen_referencia_url,
      ),
      Foto_cedula_frontal: clientePatch.Foto_cedula_frontal,
      Foto_cedula_trasera: clientePatch.Foto_cedula_trasera,
    });
    batch.update(doc(db, SESIONES_COL, sesionId), {
      Pendiente_consulta: Boolean(sesionPatch.Pendiente_consulta),
      Firma_cliente: sesionPatch.Firma_cliente,
      Firma_tutor: sesionPatch.Firma_tutor,
      Firma_tatuador: sesionPatch.Firma_tatuador,
      Notas_sesión: recortar(
        sesionPatch.Notas_sesión,
        BLUEPRINT_LIMITS.sesion.Notas_sesión,
      ),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${SESIONES_COL}/${sesionId}`);
  }
}

export async function guardarFirmaTatuadorSesion(
  sesionId: string,
  firmaDataUrl: string,
): Promise<void> {
  if (firmaDataUrl.length > BLUEPRINT_LIMITS.sesion.Firma_tatuador) {
    throw new Error('La firma del tatuador supera el tamaño máximo permitido.');
  }
  try {
    await updateDoc(doc(db, SESIONES_COL, sesionId), {
      Firma_tatuador: firmaDataUrl,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${SESIONES_COL}/${sesionId}`);
  }
}

export async function guardarFotoCedulaCliente(
  clienteId: string,
  lado: 'frontal' | 'trasera',
  fotoDataUrl: string,
): Promise<void> {
  if (fotoDataUrl.length > BLUEPRINT_LIMITS.cliente.Foto_cedula_frontal) {
    throw new Error('La foto de la cédula supera el tamaño máximo permitido.');
  }
  const campo =
    lado === 'frontal' ? 'Foto_cedula_frontal' : 'Foto_cedula_trasera';
  try {
    await updateDoc(doc(db, CLIENTES_COL, clienteId), {
      [campo]: fotoDataUrl,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${CLIENTES_COL}/${clienteId}`);
  }
}

export interface ResultadoNotificacionCorreo {
  intentado: boolean;
  enviado: boolean;
  motivo?: string;
  mensaje?: string;
}

async function notificarSesionConfirmada(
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

export async function crearSesion(
  datos: Omit<
    Sesion,
    | 'ID_sesion'
    | 'Arquetipo'
    | 'Consistencia'
    | 'Estilo_recomendado'
    | 'Tamaño_recomendado'
    | 'Sesiones_recomendadas'
    | 'Presupuesto_estimado'
    | 'Frase_autor'
  > & { ID_sesion?: string },
  opciones?: {
    nombreCliente?: string;
    onNotificacion?: (res: ResultadoNotificacionCorreo) => void;
    esSesionDiagnosticaDerivada?: boolean;
  },
): Promise<Sesion> {
  if (!datos.Cliente_ID) {
    throw new Error('No se puede crear una sesión sin un cliente existente.');
  }

  // Cálculo determinista en el backend
  const calc = await calcularEnBackend({
    Bloque_I: datos.Bloque_I,
    Bloque_II: datos.Bloque_II,
    Bloque_III: datos.Bloque_III,
    Bloque_IV: datos.Bloque_IV,
    Matiz_III: datos.Matiz_III,
    Nombre_V: datos.Nombre_V,
    Consistencia_peso: datos.Consistencia_peso,
    Consistencia_ritmo: datos.Consistencia_ritmo,
    Consistencia_vacio: datos.Consistencia_vacio,
    Consistencia_puntaje: datos.Consistencia_puntaje,
    Piezas: datos.Piezas,
  });

  let id =
    datos.ID_sesion && BLUEPRINT_LIMITS.ID_PATTERN.test(datos.ID_sesion)
      ? datos.ID_sesion
      : (await reservarSecuencia({ sesion: true })).sesionId!;

  if (!datos.ID_sesion) {
    id = await resolverIdSecuenciaLibre(SESIONES_COL, 'sesion', id);
  }

  const codigoCita =
    datos.Codigo_cita && esCodigoCitaValido(datos.Codigo_cita)
      ? normalizarCodigoCita(datos.Codigo_cita)
      : generarCodigoCita();

  const piezasCalculadas =
    calc.piezas && calc.piezas.length > 1 ? calc.piezas : undefined;
  const zonaFinal =
    piezasCalculadas && piezasCalculadas.length > 1
      ? resumirZonasPiezas(piezasCalculadas, datos.Zona)
      : datos.Zona;

  const artistaPorDefecto =
    !esStudioOwnerActual() &&
    auth.currentUser?.emailVerified &&
    !datos.Artista_ID
      ? auth.currentUser.uid
      : datos.Artista_ID;

  const sesion = construirSesionConDiagnostico(
    {
      ...datos,
      ...(artistaPorDefecto !== undefined ? { Artista_ID: artistaPorDefecto } : {}),
      ID_sesion: id,
      Codigo_cita: codigoCita,
      Zona: zonaFinal,
      Piezas: piezasCalculadas,
      Historial_estados: [
        crearEntradaHistorialEstado(
          datos.Estado || 'Pendiente',
          obtenerUsuarioHistorialCreacion(false),
        ),
      ],
    },
    calc.diagnostico,
  );

  const path = `${SESIONES_COL}/${sesion.ID_sesion}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, SESIONES_COL, sesion.ID_sesion), sesion);
    batch.set(doc(db, SESION_CODIGOS_COL, sesion.ID_sesion), {
      Sesion_ID: sesion.ID_sesion,
      Codigo_cita: codigoCita,
    });
    batch.set(
      doc(db, CITAS_PUBLICAS_COL, construirCitaLookupKey(sesion.ID_sesion, codigoCita)),
      construirCitaPublicaDoc(sesion, codigoCita),
    );
    await batch.commit();
    if (
      !opciones?.esSesionDiagnosticaDerivada &&
      sesionTieneRitualCompletado(sesion)
    ) {
      await incrementarVecesRitualSeguro(sesion.Cliente_ID);
    }
    if (esStudioOwnerActual() && sesion.Artista_ID) {
      await autorizarArtistaEnCliente(sesion.Cliente_ID, sesion.Artista_ID);
    }
    await sincronizarProyeccionRecurrentePorClienteId(sesion.Cliente_ID).catch(
      () => {},
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  if (sesion.Estado === 'Confirmada') {
    const notif = await notificarSesionConfirmada(sesion, opciones?.nombreCliente);
    await enviarOProgramarRecordatorio48h(sesion, {
      nombreCliente: opciones?.nombreCliente,
      enviarAhora: false,
      soloSiNoEnviado: true,
    }).catch(() => null);
    opciones?.onNotificacion?.(notif);
  }

  return sesion;
}

function generarSesionLogId(indice: number): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `LOG-${Date.now()}-${indice}-${rand}`;
}

export async function actualizarSesion(
  sesion: Sesion,
  opciones?: {
    estadoAnterior?: string;
    fechaAnterior?: string;
    motivoCambio?: string;
    nombreCliente?: string;
    onNotificacion?: (res: ResultadoNotificacionCorreo) => void;
  },
): Promise<Sesion> {
  // Recalcular siempre de forma determinista en el backend al guardar
  const calc = await calcularEnBackend({
    Bloque_I: sesion.Bloque_I,
    Bloque_II: sesion.Bloque_II,
    Bloque_III: sesion.Bloque_III,
    Bloque_IV: sesion.Bloque_IV,
    Matiz_III: sesion.Matiz_III,
    Nombre_V: sesion.Nombre_V,
    Consistencia_peso: sesion.Consistencia_peso,
    Consistencia_ritmo: sesion.Consistencia_ritmo,
    Consistencia_vacio: sesion.Consistencia_vacio,
    Consistencia_puntaje: sesion.Consistencia_puntaje,
    Piezas: sesion.Piezas,
  });

  const path = `${SESIONES_COL}/${sesion.ID_sesion}`;
  try {
    const sesionRef = doc(db, SESIONES_COL, sesion.ID_sesion);
    const sesionActualSnap = await getDoc(sesionRef).catch(() => null);
    const sesionActualRaw = sesionActualSnap?.exists()
      ? (sesionActualSnap.data() as Record<string, unknown>)
      : null;

    let codigoFinal =
      sesion.Codigo_cita && esCodigoCitaValido(sesion.Codigo_cita)
        ? normalizarCodigoCita(sesion.Codigo_cita)
        : undefined;

    if (!codigoFinal) {
      const codigoSnap = await getDoc(
        doc(db, SESION_CODIGOS_COL, sesion.ID_sesion),
      ).catch(() => null);
      const codigoExistente = codigoSnap?.exists()
        ? (codigoSnap.data() as { Codigo_cita?: string }).Codigo_cita
        : undefined;
      codigoFinal =
        codigoExistente && esCodigoCitaValido(codigoExistente)
          ? normalizarCodigoCita(codigoExistente)
          : generarCodigoCita();
    }

    const piezasCalculadas =
      calc.piezas && calc.piezas.length > 1 ? calc.piezas : undefined;
    const zonaFinal =
      piezasCalculadas && piezasCalculadas.length > 1
        ? resumirZonasPiezas(piezasCalculadas, sesion.Zona)
        : sesion.Zona;

    const tieneDatosLimpiosPagoOPres = Boolean(
      sesion.Tipo_monto?.trim() ||
        sesion.Notas_pago?.trim() ||
        sesion.Presupuesto_cliente?.trim() ||
        sesion.Analisis_presupuesto?.trim(),
    );
    const notasDepuradas = tieneDatosLimpiosPagoOPres
      ? limpiarMarcaMigracionPendiente(sesion.Notas_sesión ?? '')
      : sesion.Notas_sesión;

    const usuarioAutenticadoEmail =
      auth.currentUser?.emailVerified && auth.currentUser?.email
        ? recortar(
            auth.currentUser.email,
            BLUEPRINT_LIMITS.historialEstado.usuario,
          )
        : '';
    const historialExistenteRaw =
      sesionActualRaw && Array.isArray(sesionActualRaw.Historial_estados)
        ? (sesionActualRaw.Historial_estados as HistorialEstadoItem[])
        : null;
    const historialBase =
      historialExistenteRaw !== null
        ? historialExistenteRaw
        : sanitizarHistorialEstados(sesion.Historial_estados);
    const estadoAnteriorReal =
      sesionActualRaw && typeof sesionActualRaw.Estado === 'string'
        ? sesionActualRaw.Estado.trim()
        : (opciones?.estadoAnterior ?? '').trim();
    const estadoNuevoNorm = (sesion.Estado || 'Pendiente').trim();
    const debeRegistrarCambioEstado = Boolean(
      opciones?.estadoAnterior !== undefined &&
        estadoAnteriorReal !== estadoNuevoNorm &&
        usuarioAutenticadoEmail,
    );
    const historialActualizado = debeRegistrarCambioEstado
      ? [
          ...historialBase,
          crearEntradaHistorialEstado(estadoNuevoNorm, usuarioAutenticadoEmail),
        ].slice(-BLUEPRINT_LIMITS.historialEstado.maxItems)
      : sanitizarHistorialEstados(historialBase);

    const limpia = construirSesionConDiagnostico(
      {
        ...sesion,
        Notas_sesión: notasDepuradas,
        Codigo_cita: codigoFinal,
        Zona: zonaFinal,
        Piezas: piezasCalculadas,
        Historial_estados: historialActualizado,
      },
      calc.diagnostico,
    );

    const historialPayload = debeRegistrarCambioEstado
      ? historialActualizado
      : undefined;

    const batch = writeBatch(db);
    batch.update(sesionRef, {
      Correo_cliente: limpia.Correo_cliente,
      Fecha_sesión: limpia.Fecha_sesión,
      Bloque_I: limpia.Bloque_I,
      Bloque_II: limpia.Bloque_II,
      Bloque_III: limpia.Bloque_III,
      Bloque_IV: limpia.Bloque_IV,
      Detalle_V: limpia.Detalle_V,
      Origen_V: limpia.Origen_V,
      Transformación_V: limpia.Transformación_V,
      Nombre_V: limpia.Nombre_V,
      Notas_sesión: limpia.Notas_sesión,
      Estilo: limpia.Estilo,
      Tamaño: limpia.Tamaño,
      Zona: limpia.Zona,
      Sesiones_estimadas: limpia.Sesiones_estimadas,
      Nivel_detalle: limpia.Nivel_detalle,
      Cover_up: limpia.Cover_up,
      Monto_acordado: limpia.Monto_acordado,
      Tipo_monto: limpia.Tipo_monto ?? '',
      Notas_pago: limpia.Notas_pago ?? '',
      Presupuesto_cliente: limpia.Presupuesto_cliente ?? '',
      Analisis_presupuesto: limpia.Analisis_presupuesto ?? '',
      Estado: limpia.Estado,
      Arquetipo: limpia.Arquetipo,
      Consistencia: limpia.Consistencia,
      Estilo_recomendado: limpia.Estilo_recomendado,
      Tamaño_recomendado: limpia.Tamaño_recomendado,
      Sesiones_recomendadas: limpia.Sesiones_recomendadas,
      Presupuesto_estimado: limpia.Presupuesto_estimado,
      Frase_autor: limpia.Frase_autor,
      Matiz_III: limpia.Matiz_III,
      Consistencia_peso: limpia.Consistencia_peso ?? '',
      Consistencia_ritmo: limpia.Consistencia_ritmo ?? '',
      Consistencia_vacio: limpia.Consistencia_vacio ?? '',
      Consistencia_puntaje: limpia.Consistencia_puntaje ?? null,
      Codigo_cita: codigoFinal,
      Piezas:
        limpia.Piezas && limpia.Piezas.length > 0
          ? limpia.Piezas
          : deleteField(),
      ...(historialPayload && historialPayload.length > 0
        ? { Historial_estados: historialPayload }
        : {}),
      ...(limpia.Notas_internas !== undefined
        ? { Notas_internas: limpia.Notas_internas }
        : {}),
      ...(() => {
        const op = sanitizarCamposOperativosSesion(limpia);
        if (!esStudioOwnerActual()) {
          delete op.Artista_ID;
        } else if (sesionActualRaw && sesionActualRaw.Artista_ID === null && op.Artista_ID === undefined) {
          op.Artista_ID = '';
        }
        // Evitar sobrescribir el ID del evento de Google Calendar con estado previo del formulario,
        // pero corregir si el documento legado contiene null (no válido según reglas).
        if (sesionActualRaw && sesionActualRaw.Google_calendar_event_id === null) {
          op.Google_calendar_event_id = '';
        } else {
          delete op.Google_calendar_event_id;
        }
        return op;
      })(),
    });
    batch.set(doc(db, SESION_CODIGOS_COL, limpia.ID_sesion), {
      Sesion_ID: limpia.ID_sesion,
      Codigo_cita: codigoFinal,
    });
    batch.set(
      doc(db, CITAS_PUBLICAS_COL, construirCitaLookupKey(limpia.ID_sesion, codigoFinal)),
      construirCitaPublicaDoc(limpia, codigoFinal),
    );

    const usuarioLogEmail =
      auth.currentUser?.emailVerified && auth.currentUser?.email
        ? recortar(auth.currentUser.email, BLUEPRINT_LIMITS.log.Usuario)
        : '';
    if (usuarioLogEmail) {
      const cambiosLog: Array<{
        campo: string;
        anterior: string;
        nuevo: string;
      }> = [];
      if (opciones?.fechaAnterior !== undefined) {
        const fa = (opciones.fechaAnterior ?? '').trim();
        const fn = limpia.Fecha_sesión.trim();
        if (fa !== fn) {
          cambiosLog.push({
            campo: 'Fecha_sesión',
            anterior: fa || 'Sin fecha',
            nuevo: fn || 'Sin fecha',
          });
        }
      }
      if (opciones?.estadoAnterior !== undefined) {
        const ea = (opciones.estadoAnterior ?? '').trim();
        const en = limpia.Estado.trim();
        if (ea !== en) {
          cambiosLog.push({
            campo: 'Estado',
            anterior: ea || 'Sin estado',
            nuevo: en || 'Sin estado',
          });
        }
      }
      const motivoLimpio = recortar(
        opciones?.motivoCambio,
        BLUEPRINT_LIMITS.log.Motivo,
      );
      cambiosLog.forEach((cambio, idx) => {
        const logId = generarSesionLogId(idx);
        batch.set(doc(db, LOGS_COL, logId), {
          Sesion_ID: limpia.ID_sesion,
          Campo: recortar(cambio.campo, BLUEPRINT_LIMITS.log.Campo),
          Valor_anterior: recortar(
            cambio.anterior,
            BLUEPRINT_LIMITS.log.Valor_anterior,
          ),
          Valor_nuevo: recortar(cambio.nuevo, BLUEPRINT_LIMITS.log.Valor_nuevo),
          Usuario: usuarioLogEmail,
          Timestamp: serverTimestamp(),
          ...(motivoLimpio ? { Motivo: motivoLimpio } : {}),
        });
      });
    }

    await batch.commit();
    if (esStudioOwnerActual() && limpia.Artista_ID) {
      await autorizarArtistaEnCliente(limpia.Cliente_ID, limpia.Artista_ID);
    }
    await sincronizarProyeccionRecurrentePorClienteId(limpia.Cliente_ID).catch(
      () => {},
    );

    if (opciones?.estadoAnterior !== 'Confirmada' && limpia.Estado === 'Confirmada') {
      const notif = await notificarSesionConfirmada(limpia, opciones?.nombreCliente);
      const resRec = await enviarOProgramarRecordatorio48h(limpia, {
        nombreCliente: opciones?.nombreCliente,
        enviarAhora: false,
        soloSiNoEnviado: true,
      }).catch(() => null);
      if (resRec?.estadoActualizado) {
        limpia.Recordatorio_48h_estado = resRec.estadoActualizado;
        if (resRec.paraIso !== undefined) {
          limpia.Recordatorio_48h_para = resRec.paraIso;
        }
        if (resRec.enviadoAt !== undefined) {
          limpia.Recordatorio_48h_enviado_at = resRec.enviadoAt;
        }
      }
      opciones?.onNotificacion?.(notif);
    }

    return limpia;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function calcularDiagnosticoPublico(input: {
  Bloque_I: string;
  Bloque_II: string;
  Bloque_III: string;
  Bloque_IV: string;
  Matiz_III?: string;
}): Promise<DiagnosticoCalculado> {
  try {
    const response = await fetch('/api/sesiones/calcular-publico', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      const errBody = (await response.json().catch(() => ({}))) as { error?: string };
      void registrarErrorSilencioso({
        error: new Error(errBody.error || `HTTP ${response.status}`),
        contexto: `calcularDiagnosticoPublico (HTTP ${response.status})`,
        usuario: auth.currentUser?.email ?? 'público',
      });
      if (response.status === 429) {
        throw new Error(
          errBody.error ||
            'Demasiadas peticiones. Espera un minuto e inténtalo de nuevo.',
        );
      }
      throw new Error(
        errBody.error || 'No pudimos calcular tu arquetipo. Intenta de nuevo.',
      );
    }

    return (await response.json()) as DiagnosticoCalculado;
  } catch (err) {
    void registrarErrorSilencioso({
      error: err,
      contexto: 'calcularDiagnosticoPublico',
      usuario: auth.currentUser?.email ?? 'público',
    });
    throw err;
  }
}

export interface FormularioPublicoData {
  nombre: string;
  correo: string;
  mayorDeEdad: string;
  tutorConsentimiento?: {
    nombre: string;
    cedula: string;
    telefono: string;
    correo: string;
    fotoMenorUrl?: string;
    fotoRepresentanteUrl?: string;
    consentimiento: boolean;
    timestamp: string;
  } | null;
  telefono: string;
  cedula: string;
  edad: string;
  genero: string;
  canalCaptacion: string;
  referenteNombre?: string;
  referenteCedula?: string;
  alergias: string;
  anticoagulantes: string;
  condicionPiel: string;
  enfermedadSanguinea: string;
  medicamentos: string;
  medicamentosDetalle?: string;
  embarazoLactancia: string;
  diabetes: string;
  epilepsia: string;
  consentimiento: boolean;
  timestampConsentimiento: string;
  fechaTentativa: string;
  zonaCuerpo: string;
  ideaFrase: string;
  estiloDeseado: string;
  colorDeseado: string;
  nivelDetalleDeseado: string;
  imagenReferenciaUrl: string;
  bloqueI?: string;
  bloqueII?: string;
  bloqueIII?: string;
  bloqueIV?: string;
  matizIII?: string;
  rangoPresupuesto?: string;
  diagnostico?: DiagnosticoCalculado;
  intento1?: string;
  intento2?: string;
  categoriaVerbalizacion?: string;
  sintesisFigura?: string;
  origenesRitual?: OrigenesRitual;
  calidadResultado?: MarcaCalidadRitual | '';
  observacionesCliente?: string;
  piezas?: PiezaSesion[];
  pendienteConsulta?: boolean;
  invitacionCodigo?: string;
  artistaId?: string;
  yaTatuado?: string;
  cantidadTatuajes?: string;
  modificaciones?: string;
  estiloInteres?: string;
  estiloInteresOtro?: string;
  tamanoIdeal?: string;
}

const RATE_LIMIT_ERROR_MSG =
  'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.';
const RATE_LIMIT_VERIFICACIONES_KEY = 'dinky_public_email_checks_v1';
const RATE_LIMIT_ENVIOS_KEY = 'dinky_public_submits_v1';
const RATE_LIMIT_CONSULTAS_CITA_KEY = 'dinky_public_cita_lookups_v1';
const MAX_VERIFICACIONES_POR_MINUTO = 10;
const VENTANA_VERIFICACION_MS = 60_000;
const MAX_ENVIOS_POR_HORA = 5;
const VENTANA_ENVIO_MS = 3_600_000;
const MAX_CONSULTAS_CITA_POR_MINUTO = 10;

const memRateLimitStore: Record<string, number[]> = {};

function leerTimestampsVentana(key: string, ventanaMs: number): number[] {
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

function guardarTimestampsVentana(key: string, timestamps: number[]): void {
  memRateLimitStore[key] = timestamps;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(key, JSON.stringify(timestamps));
    }
  } catch {
    // Ignorar errores de cuota/modo privado en sessionStorage
  }
}

/**
 * Envío público (nivel cliente, sin login):
 * - Si el correo NO existe: crea 1 registro en Clientes (18 campos), 1 sesión en estado "Pendiente",
 *   y su proyección pública sin PII en `citas_publicas` vinculada mediante `sesion_codigos`.
 * - Si el correo YA existe: NO crea cliente nuevo; crea 1 nueva sesión en estado "Pendiente"
 *   vinculada al Cliente_ID existente y su código de cita único.
 *
 * RIESGO ACEPTADO TEMPORALMENTE:
 * Se mantiene la lectura/escritura pública puntual (sin `list`) en `correos_unicos`, `contadores`
 * y `citas_publicas` mitigada con código no adivinable y rate limiting en cliente.
 */
export async function enviarFormularioPublico(
  form: FormularioPublicoData,
): Promise<{
  nombre: string;
  clienteExistente: boolean;
  codigoCita: string;
  sesionId: string;
}> {
  const ahoraMs = Date.now();
  const verificacionesRecientes = leerTimestampsVentana(
    RATE_LIMIT_VERIFICACIONES_KEY,
    VENTANA_VERIFICACION_MS,
  );
  const enviosRecientes = leerTimestampsVentana(
    RATE_LIMIT_ENVIOS_KEY,
    VENTANA_ENVIO_MS,
  );

  if (
    !esStudioOwnerActual() &&
    (verificacionesRecientes.length >= MAX_VERIFICACIONES_POR_MINUTO ||
      enviosRecientes.length >= MAX_ENVIOS_POR_HORA)
  ) {
    throw new Error(RATE_LIMIT_ERROR_MSG);
  }

  guardarTimestampsVentana(RATE_LIMIT_VERIFICACIONES_KEY, [
    ...verificacionesRecientes,
    ahoraMs,
  ]);

  const correoNormalizado = normalizarCorreo(
    recortar(form.correo, BLUEPRINT_LIMITS.cliente.Correo),
  );
  const limitePublico = await evaluarLimitePublicoPorCorreo(correoNormalizado);
  const tsConsentimientoRaw = (form.timestampConsentimiento ?? '').trim();
  const ahora =
    tsConsentimientoRaw.length >= 10
      ? tsConsentimientoRaw
      : new Date().toISOString();
  const enlaceReferencia = form.imagenReferenciaUrl.trim();
  const referenteNombreLimpio =
    form.canalCaptacion === CANAL_CAPTACION_REFERIDO
      ? (form.referenteNombre ?? '').trim()
      : '';
  const referenteCedulaLimpia =
    form.canalCaptacion === CANAL_CAPTACION_REFERIDO
      ? (form.referenteCedula ?? '').trim()
      : '';
  const textoReferido =
    referenteNombreLimpio && referenteCedulaLimpia
      ? `Referido por: ${referenteNombreLimpio} | Cédula: ${referenteCedulaLimpia}`
      : '';
  const esAgendadoMinimo = Boolean(form.pendienteConsulta);
  const valorMedicamentos =
    form.medicamentos === 'Sí' && (form.medicamentosDetalle ?? '').trim()
      ? `Sí (${(form.medicamentosDetalle ?? '').trim()})`
      : form.medicamentos;
  const bioseguridadAmpliada = esAgendadoMinimo
    ? ''
    : `Enfermedad sanguínea: ${form.enfermedadSanguinea} | Medicamentos: ${valorMedicamentos} | Embarazo/lactancia: ${form.embarazoLactancia} | Diabetes: ${form.diabetes} | Epilepsia: ${form.epilepsia}`;
  const edadNum = Number(form.edad);
  const edadValida =
    form.edad.trim() !== '' && !Number.isNaN(edadNum) && edadNum >= 1 && edadNum <= 130
      ? edadNum
      : null;
  const incongruenciaEdad =
    form.mayorDeEdad === 'Sí' && edadValida !== null && edadValida < 19;
  const esMenor = form.mayorDeEdad === 'No' || incongruenciaEdad;
  const estadoMenorTexto = `Menor de edad: ${esMenor ? 'Sí' : 'No'} | Incongruencia detectada: ${incongruenciaEdad ? 'Sí' : 'No'}`;
  const textoTutor =
    esMenor && form.tutorConsentimiento
      ? `Tutor: ${form.tutorConsentimiento.nombre.trim()} | Cédula: ${form.tutorConsentimiento.cedula.trim()} | Teléfono: ${form.tutorConsentimiento.telefono.trim()} | Correo: ${form.tutorConsentimiento.correo.trim()} | Consentimiento: ${form.tutorConsentimiento.consentimiento ? 'Sí' : 'No'} | Fecha: ${form.tutorConsentimiento.timestamp}`
      : '';
  const fotoMenorLimpia = (form.tutorConsentimiento?.fotoMenorUrl ?? '').trim();
  const fotoRepresentanteLimpia = (
    form.tutorConsentimiento?.fotoRepresentanteUrl ?? ''
  ).trim();
  const textoFotosTutor =
    esMenor && form.tutorConsentimiento
      ? `Foto menor: ${fotoMenorLimpia || 'No adjunta'} | Foto representante: ${fotoRepresentanteLimpia || 'No adjunta'}`
      : '';
  const tieneBloquesPreseleccionados = Boolean(
    form.bloqueI &&
      form.bloqueII &&
      form.bloqueIII &&
      form.bloqueIV &&
      form.diagnostico?.Arquetipo,
  );
  const presupuestoClienteLimpio = (form.rangoPresupuesto ?? '').trim();
  const analisisPresupuesto =
    tieneBloquesPreseleccionados && presupuestoClienteLimpio && form.diagnostico
      ? analizarPresupuestoCliente(presupuestoClienteLimpio, form.diagnostico)
      : null;
  const textoPresupuestoCliente = presupuestoClienteLimpio
    ? `Presupuesto del cliente: ${presupuestoClienteLimpio}`
    : '';
  const textoAnalisisPresupuestoSesion = analisisPresupuesto
    ? formatearLineaAnalisisPresupuesto(analisisPresupuesto)
    : textoPresupuestoCliente;
  const partesNotas = esAgendadoMinimo
    ? [
        'Pendiente de completar en consulta (bioseguridad ampliada, consentimiento legal, cédula, fotos y firmas).',
        estadoMenorTexto,
      ]
    : [
        `Anticoagulantes: ${form.anticoagulantes} · Condición de piel: ${form.condicionPiel}`,
        bioseguridadAmpliada,
        estadoMenorTexto,
      ];
  if (textoTutor) {
    partesNotas.push(textoTutor);
  }
  if (textoFotosTutor) {
    partesNotas.push(textoFotosTutor);
  }
  if (textoReferido) {
    partesNotas.push(textoReferido);
  }
  if (textoPresupuestoCliente) {
    partesNotas.push(textoPresupuestoCliente);
  }
  if (enlaceReferencia) {
    partesNotas.push(`Imagen de referencia: ${enlaceReferencia}`);
  }
  const notasCliente = partesNotas.join('\n');

  let clienteExistenteId: string | null = null;
  try {
    const idxSnap = await getDoc(doc(db, CORREOS_COL, correoNormalizado));
    if (idxSnap.exists()) {
      const data = idxSnap.data() as { clienteId?: string };
      if (data.clienteId) {
        clienteExistenteId = data.clienteId;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${CORREOS_COL}/${correoNormalizado}`);
  }

  const contactoRitualEnCita = tieneBloquesPreseleccionados
    ? [
        form.nombre.trim() ? `Nombre del cliente: ${form.nombre.trim()}` : '',
        form.telefono.trim() ? `WhatsApp: ${form.telefono.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' | ')
    : '';

  const observacionesClienteLimpias = (form.observacionesCliente ?? '').trim();
  const notasSesionBase = [
    esMenor
      ? 'Cita con menor: requiere verificación presencial del representante, cédulas y firma del tutor.'
      : '',
    esAgendadoMinimo
      ? 'Pendiente de completar en consulta: bioseguridad ampliada, consentimiento legal, cédula, fotos y firmas.'
      : '',
    contactoRitualEnCita,
    form.ideaFrase.trim(),
    observacionesClienteLimpias
      ? `Observaciones del cliente: ${observacionesClienteLimpias}`
      : '',
    !esAgendadoMinimo && (form.estiloDeseado || form.colorDeseado || form.nivelDetalleDeseado)
      ? `Preferencias: ${form.estiloDeseado} · ${form.colorDeseado} · ${form.nivelDetalleDeseado}`
      : '',
    enlaceReferencia ? `Referencia: ${enlaceReferencia}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const piezasForm = Array.isArray(form.piezas) ? form.piezas.slice(0, 8) : [];
  const calculoPiezasPublico =
    piezasForm.length > 1
      ? calcularDiagnosticoPiezas(
          piezasForm.map((p) => ({
            Bloque_I: p.Bloque_I,
            Bloque_II: p.Bloque_II,
            Bloque_III: p.Bloque_III,
            Bloque_IV: p.Bloque_IV,
            Zona: p.Zona,
            Tamaño: p.Tamaño,
          })),
        )
      : null;

  const diagnosticoBase: DiagnosticoCalculado = tieneBloquesPreseleccionados
    ? form.diagnostico!
    : {
        Arquetipo: 'No definido',
        Consistencia: '',
        Estilo_recomendado: '',
        Tamaño_recomendado: '',
        Sesiones_recomendadas: '',
        Presupuesto_estimado: '',
        Frase_autor: '',
      };

  const diagnosticoInicial: DiagnosticoCalculado =
    calculoPiezasPublico && calculoPiezasPublico.sesionesRecomendadasTotales
      ? {
          ...diagnosticoBase,
          Sesiones_recomendadas:
            calculoPiezasPublico.sesionesRecomendadasTotales,
        }
      : diagnosticoBase;

  const piezasPublicasLimpias =
    calculoPiezasPublico && calculoPiezasPublico.piezas.length > 1
      ? calculoPiezasPublico.piezas
      : undefined;
  const zonaPublicaFinal =
    piezasPublicasLimpias && piezasPublicasLimpias.length > 1
      ? resumirZonasPiezas(piezasPublicasLimpias, form.zonaCuerpo.trim())
      : form.zonaCuerpo.trim();
  const tamanoPublicoFinal =
    piezasPublicasLimpias && piezasPublicasLimpias.length > 1
      ? (piezasPublicasLimpias[0]?.Tamaño ?? '').trim()
      : '';

  const bloqueIVal = tieneBloquesPreseleccionados ? (form.bloqueI ?? '') : '';
  const bloqueIIVal = tieneBloquesPreseleccionados ? (form.bloqueII ?? '') : '';
  const bloqueIIIVal = tieneBloquesPreseleccionados ? (form.bloqueIII ?? '') : '';
  const bloqueIVVal = tieneBloquesPreseleccionados ? (form.bloqueIV ?? '') : '';
  const matizIIIVal = tieneBloquesPreseleccionados ? (form.matizIII ?? '') : '';

  const origenesPublicos: OrigenesRitual | undefined = tieneBloquesPreseleccionados
    ? form.origenesRitual && tieneOrigenesRegistrados(form.origenesRitual)
      ? form.origenesRitual
      : {
          Bloque_I: bloqueIVal ? 'Original' : '',
          Bloque_II: bloqueIIVal ? 'Original' : '',
          Bloque_III: bloqueIIIVal ? 'Original' : '',
          Bloque_IV: bloqueIVVal ? 'Original' : '',
          Intento_1: (form.intento1 ?? '').trim() ? 'Original' : '',
          Intento_2: (form.intento2 ?? '').trim() ? 'Original' : '',
          Categoria: (form.categoriaVerbalizacion ?? '').trim()
            ? 'Categoría'
            : '',
        }
    : undefined;

  const calidadPublica: MarcaCalidadRitual | '' = tieneBloquesPreseleccionados
    ? form.calidadResultado ||
      calcularCalidadResultadoRitual({
        origenes: origenesPublicos,
        intento1: form.intento1 ?? '',
        intento2: form.intento2 ?? '',
        categoria: form.categoriaVerbalizacion ?? '',
      })
    : '';

  const verbalizacionPublica = tieneBloquesPreseleccionados
    ? {
        ...VERBALIZACION_VACIA,
        Intento_1: (form.intento1 ?? '').trim(),
        Intento_2: (form.intento2 ?? '').trim(),
        Categoria: (form.categoriaVerbalizacion ?? '').trim(),
        Sintesis_figura:
          (form.sintesisFigura ?? '').trim() ||
          calcularSintesisPublica({
            intento1: form.intento1 ?? '',
            intento2: form.intento2 ?? '',
          }),
        Origenes: origenesPublicos,
        Calidad_resultado: calidadPublica,
      }
    : VERBALIZACION_VACIA;

  const notasSesionBaseConVerbalizacion = actualizarVerbalizacionEnNotas(
    notasSesionBase,
    verbalizacionPublica,
  );

  const invitacionCodigoLimpio =
    form.invitacionCodigo && esCodigoInvitacionValido(form.invitacionCodigo)
      ? form.invitacionCodigo.trim()
      : '';
  const artistaIdInvitacion =
    invitacionCodigoLimpio &&
    form.artistaId &&
    BLUEPRINT_LIMITS.ID_PATTERN.test(form.artistaId.trim())
      ? form.artistaId.trim()
      : '';
  const filtroPublico = sanitizarFiltroDemografico({
    yaTatuado: form.yaTatuado ?? '',
    cantidadTatuajes: form.cantidadTatuajes ?? '',
    modificaciones: form.modificaciones ?? '',
    estiloInteres: form.estiloInteres ?? '',
    estiloInteresOtro: form.estiloInteresOtro ?? '',
    tamanoIdeal: form.tamanoIdeal ?? '',
  });
  const tieneAlgunFiltro = Boolean(
    filtroPublico.Ya_tatuado ||
      filtroPublico.Cantidad_tatuajes ||
      filtroPublico.Modificaciones ||
      filtroPublico.Estilo_interes ||
      filtroPublico.Estilo_interes_otro ||
      filtroPublico.Tamano_ideal,
  );

  if (clienteExistenteId) {
    let { sesionId } = await reservarSecuencia({
      cliente: false,
      sesion: true,
    });
    if (auth.currentUser) {
      for (let i = 0; i < 5; i += 1) {
        const existingSes = await getDoc(doc(db, SESIONES_COL, sesionId!)).catch(() => null);
        if (!existingSes || !existingSes.exists()) break;
        sesionId = (await reservarSecuencia({ cliente: false, sesion: true })).sesionId!;
      }
    }

    const constanciaDatosRecurrente = (
      esAgendadoMinimo
        ? [
            form.telefono.trim()
              ? `Solicitud mínima online · Teléfono: ${form.telefono.trim()}`
              : 'Solicitud mínima online',
            estadoMenorTexto,
          ]
        : [
            `⚠️ Datos declarados en esta solicitud: Teléfono: ${form.telefono.trim()} | Alergias: ${form.alergias.trim()}`,
            bioseguridadAmpliada,
            estadoMenorTexto,
            textoTutor,
            textoFotosTutor,
            textoReferido,
          ]
    )
      .filter(Boolean)
      .join('\n');
    const notasSesionRecurrente = actualizarVerbalizacionEnNotas(
      [constanciaDatosRecurrente, notasSesionBase].filter(Boolean).join('\n'),
      verbalizacionPublica,
    );

    const ejecutarBatchRecurrente = async (idSesionFinal: string) => {
      const codigoCita = generarCodigoCita();
      const sesionPendiente: Sesion = construirSesionConDiagnostico(
        {
          ID_sesion: idSesionFinal,
          Cliente_ID: clienteExistenteId!,
          Correo_cliente: correoNormalizado,
          Fecha_sesión: form.fechaTentativa,
          Bloque_I: bloqueIVal,
          Bloque_II: bloqueIIVal,
          Bloque_III: bloqueIIIVal,
          Bloque_IV: bloqueIVVal,
          Detalle_V: '',
          Origen_V: '',
          Transformación_V: '',
          Nombre_V: '',
          Notas_sesión: notasSesionRecurrente,
          Estilo: '',
          Tamaño: tamanoPublicoFinal,
          Zona: zonaPublicaFinal,
          Sesiones_estimadas: '',
          Nivel_detalle: '',
          Cover_up: '',
          Monto_acordado: '',
          Tipo_monto: '',
          Notas_pago: '',
          Presupuesto_cliente: presupuestoClienteLimpio,
          Analisis_presupuesto: textoAnalisisPresupuestoSesion,
          Estado: 'Pendiente',
          ...(esAgendadoMinimo ? { Pendiente_consulta: true } : {}),
          ...(invitacionCodigoLimpio
            ? { Invitacion_codigo: invitacionCodigoLimpio }
            : {}),
          ...(artistaIdInvitacion ? { Artista_ID: artistaIdInvitacion } : {}),
          Matiz_III: matizIIIVal,
          Codigo_cita: codigoCita,
          Piezas: piezasPublicasLimpias,
          Historial_estados: [
            crearEntradaHistorialEstado(
              'Pendiente',
              obtenerUsuarioHistorialCreacion(true),
            ),
          ],
        },
        diagnosticoInicial,
      );
      const batch = writeBatch(db);
      batch.set(doc(db, SESIONES_COL, sesionPendiente.ID_sesion), sesionPendiente);
      batch.set(doc(db, SESION_CODIGOS_COL, sesionPendiente.ID_sesion), {
        Sesion_ID: sesionPendiente.ID_sesion,
        Codigo_cita: codigoCita,
      });
      batch.set(
        doc(
          db,
          CITAS_PUBLICAS_COL,
          construirCitaLookupKey(sesionPendiente.ID_sesion, codigoCita),
        ),
        construirCitaPublicaDoc(sesionPendiente, codigoCita),
      );
      if (limitePublico) {
        batch.set(doc(db, LIMITES_PUBLICOS_COL, limitePublico.correoHash), {
          Ultimo_envio_at: serverTimestamp(),
          Envios_ventana: limitePublico.nuevoContador,
          Ultima_sesion_id: sesionPendiente.ID_sesion,
        });
      }
      await batch.commit();
      if (tieneBloquesPreseleccionados && esStudioOwnerActual()) {
        await incrementarVecesRitualSeguro(clienteExistenteId!);
      }
      return { codigoCita, sesionId: sesionPendiente.ID_sesion };
    };

    const path = `${SESIONES_COL}/${sesionId!}`;
    try {
      let resultado: { codigoCita: string; sesionId: string };
      try {
        resultado = await ejecutarBatchRecurrente(sesionId!);
      } catch (firstErr) {
        if (esErrorPermisosFirestore(firstErr)) {
          const sesionColision = auth.currentUser
            ? (await detectarColisionDocExistente(SESIONES_COL, sesionId!)) ||
              (await detectarColisionDocExistente(SESION_CODIGOS_COL, sesionId!))
            : true;
          if (sesionColision) {
            resultado = await ejecutarBatchRecurrente(`${sesionId!}-${generarCodigoCita()}`);
          } else {
            throw firstErr;
          }
        } else {
          throw firstErr;
        }
      }
      guardarTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, [
        ...leerTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, VENTANA_ENVIO_MS),
        Date.now(),
      ]);
      return {
        nombre: form.nombre.trim(),
        clienteExistente: true,
        codigoCita: resultado.codigoCita,
        sesionId: resultado.sesionId,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  let { clienteId, sesionId } = await reservarSecuencia({
    cliente: true,
    sesion: true,
  });
  if (auth.currentUser) {
    clienteId = await resolverIdSecuenciaLibre(CLIENTES_COL, 'cliente', clienteId!);
    sesionId = await resolverIdSecuenciaLibre(SESIONES_COL, 'sesion', sesionId!);
  }

  const ejecutarBatchNuevo = async (idClienteFinal: string, idSesionFinal: string) => {
    const cliente = sanitizarCliente({
      ID_cliente: idClienteFinal,
      Nombre: form.nombre.trim(),
      Correo: correoNormalizado,
      Teléfono: form.telefono.trim(),
      Nro_cedula: form.cedula.trim(),
      Edad: Number(form.edad) || null,
      Género: form.genero,
      Canal_captacion: form.canalCaptacion,
      Alergias: form.alergias.trim(),
      Consentimiento: esAgendadoMinimo ? false : Boolean(form.consentimiento),
      Timestamp_consentimiento: esAgendadoMinimo
        ? ''
        : form.consentimiento
          ? ahora
          : '',
      Tipo_cliente: 'Nuevo',
      Notas: notasCliente,
      Estilo_deseado: form.estiloDeseado,
      Color_deseado: form.colorDeseado,
      Nivel_detalle_deseado: form.nivelDetalleDeseado,
      Imagen_referencia_url: enlaceReferencia,
      Fecha_registro: ahora,
      Veces_ritual: tieneBloquesPreseleccionados ? 1 : 0,
      ...(tieneAlgunFiltro ? filtroPublico : {}),
      ...(invitacionCodigoLimpio
        ? { Invitacion_codigo: invitacionCodigoLimpio }
        : {}),
      ...(artistaIdInvitacion
        ? { Artistas_autorizados: [artistaIdInvitacion] }
        : {}),
    });

    const codigoCita = generarCodigoCita();
    const sesionPendiente: Sesion = construirSesionConDiagnostico(
      {
        ID_sesion: idSesionFinal,
        Cliente_ID: cliente.ID_cliente,
        Correo_cliente: correoNormalizado,
        Fecha_sesión: form.fechaTentativa,
        Bloque_I: bloqueIVal,
        Bloque_II: bloqueIIVal,
        Bloque_III: bloqueIIIVal,
        Bloque_IV: bloqueIVVal,
        Detalle_V: '',
        Origen_V: '',
        Transformación_V: '',
        Nombre_V: '',
        Notas_sesión: notasSesionBaseConVerbalizacion,
        Estilo: '',
        Tamaño: tamanoPublicoFinal,
        Zona: zonaPublicaFinal,
        Sesiones_estimadas: '',
        Nivel_detalle: '',
        Cover_up: '',
        Monto_acordado: '',
        Tipo_monto: '',
        Notas_pago: '',
        Presupuesto_cliente: presupuestoClienteLimpio,
        Analisis_presupuesto: textoAnalisisPresupuestoSesion,
        Estado: 'Pendiente',
        ...(esAgendadoMinimo ? { Pendiente_consulta: true } : {}),
        ...(invitacionCodigoLimpio
          ? { Invitacion_codigo: invitacionCodigoLimpio }
          : {}),
        ...(artistaIdInvitacion ? { Artista_ID: artistaIdInvitacion } : {}),
        Matiz_III: matizIIIVal,
        Codigo_cita: codigoCita,
        Piezas: piezasPublicasLimpias,
        Historial_estados: [
          crearEntradaHistorialEstado(
            'Pendiente',
            obtenerUsuarioHistorialCreacion(true),
          ),
        ],
      },
      diagnosticoInicial,
    );

    const lookupHashNuevo = await calcularHashClienteRecurrente(
      cliente.Correo,
      cliente.Nro_cedula,
      cliente.Teléfono,
    );

    const batch = writeBatch(db);
    batch.set(doc(db, CORREOS_COL, correoNormalizado), {
      clienteId: cliente.ID_cliente,
    });
    batch.set(doc(db, CLIENTES_COL, cliente.ID_cliente), cliente);
    batch.set(doc(db, SESIONES_COL, sesionPendiente.ID_sesion), sesionPendiente);
    batch.set(doc(db, SESION_CODIGOS_COL, sesionPendiente.ID_sesion), {
      Sesion_ID: sesionPendiente.ID_sesion,
      Codigo_cita: codigoCita,
    });
    batch.set(
      doc(
        db,
        CITAS_PUBLICAS_COL,
        construirCitaLookupKey(sesionPendiente.ID_sesion, codigoCita),
      ),
      construirCitaPublicaDoc(sesionPendiente, codigoCita),
    );
    if (lookupHashNuevo) {
      batch.set(
        doc(db, CLIENTES_RECURRENTES_PUBLICOS_COL, lookupHashNuevo),
        construirClienteRecurrentePublicoDoc(cliente, [sesionPendiente]),
      );
    }
    if (limitePublico) {
      batch.set(doc(db, LIMITES_PUBLICOS_COL, limitePublico.correoHash), {
        Ultimo_envio_at: serverTimestamp(),
        Envios_ventana: limitePublico.nuevoContador,
        Ultima_sesion_id: sesionPendiente.ID_sesion,
      });
    }
    await batch.commit();
    return {
      nombre: cliente.Nombre,
      codigoCita,
      sesionId: sesionPendiente.ID_sesion,
    };
  };

  try {
    let resultado: { nombre: string; codigoCita: string; sesionId: string };
    try {
      resultado = await ejecutarBatchNuevo(clienteId!, sesionId!);
    } catch (firstErr) {
      if (esErrorPermisosFirestore(firstErr)) {
        const idxConcurrente = await getDoc(doc(db, CORREOS_COL, correoNormalizado)).catch(() => null);
        if (idxConcurrente?.exists()) {
          throw new Error(
            'Ya existe un registro con este correo. Intenta enviar nuevamente para asociar tu nueva sesión.',
          );
        }
        const hayColisionId = auth.currentUser
          ? (await detectarColisionDocExistente(CLIENTES_COL, clienteId!)) ||
            (await detectarColisionDocExistente(SESIONES_COL, sesionId!)) ||
            (await detectarColisionDocExistente(SESION_CODIGOS_COL, sesionId!))
          : true;
        if (hayColisionId) {
          const sufijo = generarCodigoCita();
          resultado = await ejecutarBatchNuevo(`${clienteId!}-${sufijo}`, `${sesionId!}-${sufijo}`);
        } else {
          throw firstErr;
        }
      } else {
        throw firstErr;
      }
    }
    guardarTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, [
      ...leerTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, VENTANA_ENVIO_MS),
      Date.now(),
    ]);
    return {
      nombre: resultado.nombre,
      clienteExistente: false,
      codigoCita: resultado.codigoCita,
      sesionId: resultado.sesionId,
    };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('Ya existe un registro con este correo')
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `${CLIENTES_COL}/${clienteId!}`);
  }
}

function sanitizarCitaPublicaLeida(raw: Record<string, unknown>): CitaPublica {
  return {
    Codigo_cita: String(raw.Codigo_cita ?? ''),
    Sesion_ID: String(raw.Sesion_ID ?? ''),
    Fecha_sesión: String(raw['Fecha_sesión'] ?? ''),
    Zona: String(raw.Zona ?? ''),
    Arquetipo: String(raw.Arquetipo ?? ''),
    Estado: String(raw.Estado ?? ''),
  };
}

export async function consultarCitaPublica(
  sesionIdInput: string,
  codigoInput: string,
): Promise<CitaPublica | null> {
  const ahoraMs = Date.now();
  const consultasRecientes = leerTimestampsVentana(
    RATE_LIMIT_CONSULTAS_CITA_KEY,
    VENTANA_VERIFICACION_MS,
  );
  if (consultasRecientes.length >= MAX_CONSULTAS_CITA_POR_MINUTO) {
    throw new Error(RATE_LIMIT_ERROR_MSG);
  }
  guardarTimestampsVentana(RATE_LIMIT_CONSULTAS_CITA_KEY, [
    ...consultasRecientes,
    ahoraMs,
  ]);

  const sesionId = normalizarSesionIdInput(sesionIdInput);
  const codigo = normalizarCodigoCita(codigoInput);

  if (
    !sesionId ||
    sesionId.length > BLUEPRINT_LIMITS.sesion.ID_sesion ||
    !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId) ||
    !esCodigoCitaValido(codigo)
  ) {
    return null;
  }

  const lookupKey = construirCitaLookupKey(sesionId, codigo);
  const path = `${CITAS_PUBLICAS_COL}/${lookupKey}`;
  try {
    const snap = await getDoc(doc(db, CITAS_PUBLICAS_COL, lookupKey));
    if (!snap.exists()) {
      return null;
    }
    const cita = sanitizarCitaPublicaLeida(snap.data() as Record<string, unknown>);
    const estadoActivo =
      cita.Estado === 'Pendiente' || cita.Estado === 'Confirmada';
    if (
      cita.Sesion_ID !== sesionId ||
      normalizarCodigoCita(cita.Codigo_cita) !== codigo ||
      !estadoActivo
    ) {
      return null;
    }

    // MIG.1: Si el tatuador está autenticado al leer desde "Mi cita", migrar la sesión antigua en el momento
    if (esStudioOwnerActual()) {
      const sesionSnap = await getDoc(doc(db, SESIONES_COL, sesionId)).catch(
        () => null,
      );
      if (sesionSnap?.exists()) {
        await migrarSesionAlLeer(sesionSnap.data() as Sesion).catch(() => null);
      }
    }

    return cita;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function reagendarCitaPublica(
  sesionIdInput: string,
  codigoInput: string,
  nuevaFechaInput: string,
): Promise<CitaPublica> {
  const sesionId = normalizarSesionIdInput(sesionIdInput);
  const codigo = normalizarCodigoCita(codigoInput);
  const nuevaFecha = (nuevaFechaInput ?? '').trim();

  if (
    !sesionId ||
    sesionId.length > BLUEPRINT_LIMITS.sesion.ID_sesion ||
    !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId) ||
    !esCodigoCitaValido(codigo)
  ) {
    throw new Error(
      'No encontramos una cita con esos datos. Verifica tu ID de sesión y tu código de cita.',
    );
  }
  if (!parsearFechaLocal(nuevaFecha)) {
    throw new Error('Selecciona una fecha válida para reagendar tu cita.');
  }

  const lookupKey = construirCitaLookupKey(sesionId, codigo);
  const path = `${CITAS_PUBLICAS_COL}/${lookupKey}`;
  let citaActual: CitaPublica | null = null;
  try {
    const snap = await getDoc(doc(db, CITAS_PUBLICAS_COL, lookupKey));
    if (snap.exists()) {
      citaActual = sanitizarCitaPublicaLeida(snap.data() as Record<string, unknown>);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (
    !citaActual ||
    citaActual.Sesion_ID !== sesionId ||
    normalizarCodigoCita(citaActual.Codigo_cita) !== codigo ||
    (citaActual.Estado !== 'Pendiente' && citaActual.Estado !== 'Confirmada')
  ) {
    throw new Error(
      'No encontramos una cita con esos datos. Verifica tu ID de sesión y tu código de cita.',
    );
  }

  const reglaActual = evaluarRegla48Horas(citaActual.Fecha_sesión);
  if (!reglaActual.puedeReagendar) {
    throw new Error(
      reglaActual.motivoBloqueo ||
        'No puedes reagendar con menos de 48 horas. Contacta al estudio.',
    );
  }

  if (nuevaFecha === citaActual.Fecha_sesión) {
    throw new Error('Elige una fecha diferente a la actual.');
  }

  const reglaNueva = evaluarRegla48Horas(nuevaFecha);
  if (!reglaNueva.puedeReagendar) {
    throw new Error(
      'La nueva fecha debe tener al menos 48 horas de anticipación.',
    );
  }

  // MIG.1: Si el tatuador está autenticado, asegurar migración de campos limpios antes de escribir
  if (esStudioOwnerActual()) {
    const sesionSnap = await getDoc(doc(db, SESIONES_COL, sesionId)).catch(
      () => null,
    );
    if (sesionSnap?.exists()) {
      await migrarSesionAlLeer(sesionSnap.data() as Sesion).catch(() => null);
    }
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, CITAS_PUBLICAS_COL, lookupKey), {
      Fecha_sesión: nuevaFecha,
      Actualizado_cliente_at: serverTimestamp(),
    });
    batch.update(doc(db, SESIONES_COL, sesionId), {
      Fecha_sesión: nuevaFecha,
    });
    await batch.commit();
    return {
      ...citaActual,
      Fecha_sesión: nuevaFecha,
    };
  } catch (error) {
    if (esErrorPermisosFirestore(error)) {
      void registrarErrorSilencioso({
        error,
        contexto: `reagendarCitaPublica (${sesionId}): posible sesión sin migrar o permisos insuficientes`,
        usuario: auth.currentUser?.email ?? 'público',
      });
      throw new Error(
        'Esta cita requiere revisión del estudio. Contacta al estudio para reagendar.',
      );
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface CitaPendienteResumen {
  ID_sesion: string;
  Fecha_sesión: string;
  Zona: string;
  Arquetipo: string;
  Estado: string;
  Codigo_cita?: string;
}

export interface ResumenClienteRecurrente {
  clienteId: string;
  nombre: string;
  correo: string;
  ultimoArquetipo: string;
  fechaUltimaSesion: string;
  citasPendientes: CitaPendienteResumen[];
  clienteCompleto?: Cliente;
}

export interface ResultadoVerificacionCorreoPublico {
  correoNormalizado: string;
  existe: boolean;
  clienteId?: string;
}

export type ResultadoVerificacionClienteRecurrente =
  | {
      estado: 'verificado';
      resumen: ResumenClienteRecurrente;
    }
  | {
      estado: 'identidad_invalida';
      motivoPermisoReglas?: boolean;
      mensaje: string;
    };

export async function verificarCorreoRegistradoPublico(
  correoInput: string,
): Promise<ResultadoVerificacionCorreoPublico> {
  const ahoraMs = Date.now();
  const consultasRecientes = leerTimestampsVentana(
    RATE_LIMIT_CONSULTAS_CITA_KEY,
    VENTANA_VERIFICACION_MS,
  );
  if (consultasRecientes.length >= MAX_CONSULTAS_CITA_POR_MINUTO) {
    throw new Error(RATE_LIMIT_ERROR_MSG);
  }
  guardarTimestampsVentana(RATE_LIMIT_CONSULTAS_CITA_KEY, [
    ...consultasRecientes,
    ahoraMs,
  ]);

  const correoNormalizado = normalizarCorreo(
    recortar(correoInput, BLUEPRINT_LIMITS.cliente.Correo),
  );
  if (
    !correoNormalizado ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoNormalizado)
  ) {
    throw new Error('Ingresa un correo electrónico válido.');
  }

  const path = `${CORREOS_COL}/${correoNormalizado}`;
  try {
    const snap = await getDoc(doc(db, CORREOS_COL, correoNormalizado));
    if (!snap.exists()) {
      return { correoNormalizado, existe: false };
    }
    const data = snap.data() as { clienteId?: string };
    return {
      correoNormalizado,
      existe: true,
      clienteId: data.clienteId,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function verificarIdentidadClienteRecurrentePublico(input: {
  correo: string;
  cedula: string;
  telefono: string;
}): Promise<ResultadoVerificacionClienteRecurrente> {
  const ahoraMs = Date.now();
  const consultasRecientes = leerTimestampsVentana(
    RATE_LIMIT_CONSULTAS_CITA_KEY,
    VENTANA_VERIFICACION_MS,
  );
  if (consultasRecientes.length >= MAX_CONSULTAS_CITA_POR_MINUTO) {
    throw new Error(RATE_LIMIT_ERROR_MSG);
  }
  guardarTimestampsVentana(RATE_LIMIT_CONSULTAS_CITA_KEY, [
    ...consultasRecientes,
    ahoraMs,
  ]);

  const MENSAJE_NO_VERIFICADO =
    'No pudimos verificar tu identidad. Si crees que es un error, contacta al estudio.';

  const correoNormalizado = normalizarCorreo(
    recortar(input.correo, BLUEPRINT_LIMITS.cliente.Correo),
  );
  const cedulaNorm = normalizarCedulaComparacion(input.cedula);
  const telClave = normalizarTelefonoClave(input.telefono);

  if (
    !correoNormalizado ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoNormalizado) ||
    cedulaNorm.length < 4 ||
    telClave.length < 6
  ) {
    return {
      estado: 'identidad_invalida',
      mensaje: MENSAJE_NO_VERIFICADO,
    };
  }

  // 1) Validación pública controlada vía endpoint del servidor (sin privilegios Admin; obedece firestore.rules)
  try {
    const resp = await fetch('/api/clientes/validar-recurrente', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        correo: correoNormalizado,
        cedula: input.cedula,
        telefono: input.telefono,
      }),
    });

    if (resp.status === 429) {
      throw new Error(RATE_LIMIT_ERROR_MSG);
    }

    if (resp.status === 401 || resp.status === 400) {
      const errBody = (await resp.json().catch(() => ({}))) as { error?: string };
      return {
        estado: 'identidad_invalida',
        mensaje: errBody.error || MENSAJE_NO_VERIFICADO,
      };
    }

    if (resp.ok) {
      const data = (await resp.json()) as {
        Cliente_ID?: string;
        Nombre?: string;
        Correo?: string;
        Ultimo_arquetipo?: string;
        Fecha_ultima_sesion?: string;
        Citas_pendientes?: CitaPendienteResumen[];
      };
      if (data.Nombre && data.Correo) {
        return {
          estado: 'verificado',
          resumen: {
            clienteId: data.Cliente_ID || '',
            nombre: data.Nombre,
            correo: data.Correo,
            ultimoArquetipo: data.Ultimo_arquetipo || 'Por definir',
            fechaUltimaSesion: data.Fecha_ultima_sesion || '',
            citasPendientes: Array.isArray(data.Citas_pendientes)
              ? data.Citas_pendientes
              : [],
          },
        };
      }
    }
    if (resp.status >= 500) {
      void registrarErrorSilencioso({
        error: new Error(`HTTP ${resp.status} en /api/clientes/validar-recurrente`),
        contexto: 'verificarIdentidadClienteRecurrentePublico (servidor)',
        usuario: correoNormalizado || 'público',
      });
    }
  } catch (err) {
    if (err instanceof Error && err.message === RATE_LIMIT_ERROR_MSG) {
      throw err;
    }
    void registrarErrorSilencioso({
      error: err,
      contexto: 'verificarIdentidadClienteRecurrentePublico (red/endpoint)',
      usuario: correoNormalizado || 'público',
    });
    // Fallback a lectura directa de la proyección controlada por hash SHA-256 si el endpoint no responde
  }

  // 2) Fallback directo contra proyección controlada /clientes_recurrentes_publico/{lookupHash}
  const lookupHash = await calcularHashClienteRecurrente(
    correoNormalizado,
    input.cedula,
    input.telefono,
  );
  if (!lookupHash) {
    return {
      estado: 'identidad_invalida',
      mensaje: MENSAJE_NO_VERIFICADO,
    };
  }

  try {
    const snap = await getDoc(
      doc(db, CLIENTES_RECURRENTES_PUBLICOS_COL, lookupHash),
    );
    if (snap.exists()) {
      const data = snap.data() as {
        Cliente_ID?: string;
        Nombre?: string;
        Correo?: string;
        Ultimo_arquetipo?: string;
        Fecha_ultima_sesion?: string;
        Citas_pendientes?: CitaPendienteResumen[];
      };
      if (normalizarCorreo(data.Correo ?? '') === correoNormalizado) {
        return {
          estado: 'verificado',
          resumen: {
            clienteId: data.Cliente_ID || '',
            nombre: data.Nombre || '',
            correo: normalizarCorreo(data.Correo || correoNormalizado),
            ultimoArquetipo: data.Ultimo_arquetipo || 'Por definir',
            fechaUltimaSesion: data.Fecha_ultima_sesion || '',
            citasPendientes: Array.isArray(data.Citas_pendientes)
              ? data.Citas_pendientes
              : [],
          },
        };
      }
    }
  } catch (error) {
    if (esErrorPermisosFirestore(error)) {
      return {
        estado: 'identidad_invalida',
        motivoPermisoReglas: true,
        mensaje: MENSAJE_NO_VERIFICADO,
      };
    }
  }

  return {
    estado: 'identidad_invalida',
    mensaje: MENSAJE_NO_VERIFICADO,
  };
}

export async function actualizarDatosClienteRecurrentePublico(input: {
  clienteId?: string;
  nombre: string;
  telefono: string;
  alergias: string;
}): Promise<{
  actualizadoEnBase: boolean;
  nombre: string;
  telefono: string;
  alergias: string;
}> {
  const nombreLimpio = recortar(input.nombre, BLUEPRINT_LIMITS.cliente.Nombre);
  const telefonoLimpio = recortar(input.telefono, BLUEPRINT_LIMITS.cliente.Teléfono);
  const alergiasLimpias = recortar(input.alergias, BLUEPRINT_LIMITS.cliente.Alergias);

  // Solo el tatuador autenticado puede modificar documentos de clientes en Firestore.
  if (
    !esStudioOwnerActual() ||
    !input.clienteId ||
    !BLUEPRINT_LIMITS.ID_PATTERN.test(input.clienteId)
  ) {
    return {
      actualizadoEnBase: false,
      nombre: nombreLimpio,
      telefono: telefonoLimpio,
      alergias: alergiasLimpias,
    };
  }

  try {
    await updateDoc(doc(db, CLIENTES_COL, input.clienteId), {
      Nombre: nombreLimpio,
      Teléfono: telefonoLimpio,
      Alergias: alergiasLimpias,
    });
    await sincronizarProyeccionRecurrentePorClienteId(input.clienteId).catch(
      () => {},
    );
    return {
      actualizadoEnBase: true,
      nombre: nombreLimpio,
      telefono: telefonoLimpio,
      alergias: alergiasLimpias,
    };
  } catch (error) {
    if (esErrorPermisosFirestore(error)) {
      return {
        actualizadoEnBase: false,
        nombre: nombreLimpio,
        telefono: telefonoLimpio,
        alergias: alergiasLimpias,
      };
    }
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${CLIENTES_COL}/${input.clienteId}`,
    );
  }
}

export async function guardarArquetipoPendienteSinCita(input: {
  correo: string;
  nombre?: string;
  telefono?: string;
  bloqueI: string;
  bloqueII: string;
  bloqueIII: string;
  bloqueIV: string;
  rangoPresupuesto?: string;
  diagnostico: DiagnosticoCalculado;
  intento1?: string;
  intento2?: string;
  categoriaVerbalizacion?: string;
  sintesisFigura?: string;
  origenesRitual?: OrigenesRitual;
  calidadResultado?: MarcaCalidadRitual | '';
  permitirSinContacto?: boolean;
  soloDescubrimiento?: boolean;
  invitacionCodigo?: string;
  artistaId?: string;
  yaTatuado?: string;
  cantidadTatuajes?: string;
  modificaciones?: string;
  estiloInteres?: string;
  estiloInteresOtro?: string;
  tamanoIdeal?: string;
}): Promise<{
  correo: string;
  clienteId: string;
  sesionId: string;
  codigoCita: string;
  clienteExistente: boolean;
}> {
  const ahoraMs = Date.now();
  const verificacionesRecientes = leerTimestampsVentana(
    RATE_LIMIT_VERIFICACIONES_KEY,
    VENTANA_VERIFICACION_MS,
  );
  const enviosRecientes = leerTimestampsVentana(
    RATE_LIMIT_ENVIOS_KEY,
    VENTANA_ENVIO_MS,
  );

  if (
    !esStudioOwnerActual() &&
    (verificacionesRecientes.length >= MAX_VERIFICACIONES_POR_MINUTO ||
      enviosRecientes.length >= MAX_ENVIOS_POR_HORA)
  ) {
    throw new Error(RATE_LIMIT_ERROR_MSG);
  }

  guardarTimestampsVentana(RATE_LIMIT_VERIFICACIONES_KEY, [
    ...verificacionesRecientes,
    ahoraMs,
  ]);

  const correoIngresado = normalizarCorreo(
    recortar(input.correo, BLUEPRINT_LIMITS.cliente.Correo),
  );
  const esSinContacto = Boolean(input.permitirSinContacto && !correoIngresado);
  if (
    !esSinContacto &&
    (!correoIngresado || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoIngresado))
  ) {
    throw new Error('Ingresa un correo electrónico válido.');
  }

  const correoNormalizado = esSinContacto
    ? `sin-correo-${ahoraMs.toString(36)}-${generarCodigoCita().toLowerCase()}${generarCodigoCita().toLowerCase()}@ritual.local`
    : correoIngresado;
  const limitePublico = await evaluarLimitePublicoPorCorreo(correoNormalizado);

  const nombreBase =
    (input.nombre ?? '').trim() ||
    (esSinContacto
      ? 'Visitante anónimo (ritual)'
      : correoNormalizado.split('@')[0]?.slice(0, 60) || 'Cliente Ritual');
  const telefonoLimpio = recortar(
    (input.telefono ?? '').trim(),
    BLUEPRINT_LIMITS.cliente.Teléfono,
  );
  const ahora = new Date().toISOString();

  let clienteExistenteId: string | null = null;
  if (!esSinContacto) {
    try {
      const idxSnap = await getDoc(doc(db, CORREOS_COL, correoNormalizado));
      if (idxSnap.exists()) {
        const data = idxSnap.data() as { clienteId?: string };
        if (data.clienteId) {
          clienteExistenteId = data.clienteId;
        }
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.GET,
        `${CORREOS_COL}/${correoNormalizado}`,
      );
    }
  }

  const presupuestoClienteLimpio = (input.rangoPresupuesto ?? '').trim();
  const analisisPresupuesto = presupuestoClienteLimpio
    ? analizarPresupuestoCliente(presupuestoClienteLimpio, input.diagnostico)
    : null;
  const lineaPresupuesto = analisisPresupuesto
    ? formatearLineaAnalisisPresupuesto(analisisPresupuesto)
    : presupuestoClienteLimpio
      ? `Presupuesto del cliente: ${presupuestoClienteLimpio}`
      : '';

  const origenesSinCita: OrigenesRitual =
    input.origenesRitual && tieneOrigenesRegistrados(input.origenesRitual)
      ? input.origenesRitual
      : {
          Bloque_I: input.bloqueI ? 'Original' : '',
          Bloque_II: input.bloqueII ? 'Original' : '',
          Bloque_III: input.bloqueIII ? 'Original' : '',
          Bloque_IV: input.bloqueIV ? 'Original' : '',
          Intento_1: (input.intento1 ?? '').trim() ? 'Original' : '',
          Intento_2: (input.intento2 ?? '').trim() ? 'Original' : '',
          Categoria: (input.categoriaVerbalizacion ?? '').trim()
            ? 'Categoría'
            : '',
        };

  const calidadSinCita: MarcaCalidadRitual =
    input.calidadResultado ||
    calcularCalidadResultadoRitual({
      origenes: origenesSinCita,
      intento1: input.intento1 ?? '',
      intento2: input.intento2 ?? '',
      categoria: input.categoriaVerbalizacion ?? '',
    });

  const verbalizacion = {
    ...VERBALIZACION_VACIA,
    Intento_1: (input.intento1 ?? '').trim(),
    Intento_2: (input.intento2 ?? '').trim(),
    Categoria: (input.categoriaVerbalizacion ?? '').trim(),
    Sintesis_figura:
      (input.sintesisFigura ?? '').trim() ||
      calcularSintesisPublica({
        intento1: input.intento1 ?? '',
        intento2: input.intento2 ?? '',
      }),
    Origenes: origenesSinCita,
    Calidad_resultado: calidadSinCita,
  };

  const contactoRitualLinea = esSinContacto
    ? 'Sin nombre, correo ni WhatsApp proporcionados por el cliente.'
    : [
        nombreBase ? `Nombre del cliente: ${nombreBase}` : '',
        telefonoLimpio ? `WhatsApp: ${telefonoLimpio}` : '',
      ]
        .filter(Boolean)
        .join(' | ');

  const notasBase = [
    input.soloDescubrimiento || esSinContacto
      ? 'Cliente eligió "Solo quería descubrir mi arquetipo" (sesión pendiente sin fecha agendada).'
      : 'Solicitud de envío de arquetipo por correo (sesión sin fecha agendada).',
    contactoRitualLinea,
  ]
    .filter(Boolean)
    .join('\n');
  const notasConVerbalizacion = actualizarVerbalizacionEnNotas(
    notasBase,
    verbalizacion,
  );

  const invitacionCodigoLimpio =
    input.invitacionCodigo && esCodigoInvitacionValido(input.invitacionCodigo)
      ? input.invitacionCodigo.trim()
      : '';
  const artistaIdInvitacion =
    invitacionCodigoLimpio &&
    input.artistaId &&
    BLUEPRINT_LIMITS.ID_PATTERN.test(input.artistaId.trim())
      ? input.artistaId.trim()
      : '';
  const filtroSinCita = sanitizarFiltroDemografico({
    yaTatuado: input.yaTatuado ?? '',
    cantidadTatuajes: input.cantidadTatuajes ?? '',
    modificaciones: input.modificaciones ?? '',
    estiloInteres: input.estiloInteres ?? '',
    estiloInteresOtro: input.estiloInteresOtro ?? '',
    tamanoIdeal: input.tamanoIdeal ?? '',
  });
  const tieneFiltroSinCita = Boolean(
    filtroSinCita.Ya_tatuado ||
      filtroSinCita.Cantidad_tatuajes ||
      filtroSinCita.Modificaciones ||
      filtroSinCita.Estilo_interes ||
      filtroSinCita.Estilo_interes_otro ||
      filtroSinCita.Tamano_ideal,
  );

  if (clienteExistenteId) {
    let { sesionId } = await reservarSecuencia({
      cliente: false,
      sesion: true,
    });
    if (auth.currentUser) {
      sesionId = await resolverIdSecuenciaLibre(SESIONES_COL, 'sesion', sesionId!);
    }

    const ejecutarBatchExistente = async (idSesionFinal: string) => {
      const codigoCita = generarCodigoCita();
      const sesionPendiente: Sesion = construirSesionConDiagnostico(
        {
          ID_sesion: idSesionFinal,
          Cliente_ID: clienteExistenteId!,
          Correo_cliente: correoNormalizado,
          Fecha_sesión: '',
          Bloque_I: input.bloqueI,
          Bloque_II: input.bloqueII,
          Bloque_III: input.bloqueIII,
          Bloque_IV: input.bloqueIV,
          Detalle_V: '',
          Origen_V: '',
          Transformación_V: '',
          Nombre_V: '',
          Notas_sesión: notasConVerbalizacion,
          Estilo: '',
          Tamaño: '',
          Zona: 'Por definir',
          Sesiones_estimadas: '',
          Nivel_detalle: '',
          Cover_up: '',
          Monto_acordado: '',
          Tipo_monto: '',
          Notas_pago: '',
          Presupuesto_cliente: presupuestoClienteLimpio,
          Analisis_presupuesto: lineaPresupuesto,
          Estado: 'Pendiente',
          Pendiente_consulta: true,
          ...(invitacionCodigoLimpio
            ? { Invitacion_codigo: invitacionCodigoLimpio }
            : {}),
          ...(artistaIdInvitacion ? { Artista_ID: artistaIdInvitacion } : {}),
          Matiz_III: '',
          Codigo_cita: codigoCita,
          Historial_estados: [
            crearEntradaHistorialEstado(
              'Pendiente',
              obtenerUsuarioHistorialCreacion(true),
            ),
          ],
        },
        input.diagnostico,
      );
      const batch = writeBatch(db);
      batch.set(doc(db, SESIONES_COL, sesionPendiente.ID_sesion), sesionPendiente);
      batch.set(doc(db, SESION_CODIGOS_COL, sesionPendiente.ID_sesion), {
        Sesion_ID: sesionPendiente.ID_sesion,
        Codigo_cita: codigoCita,
      });
      batch.set(
        doc(
          db,
          CITAS_PUBLICAS_COL,
          construirCitaLookupKey(sesionPendiente.ID_sesion, codigoCita),
        ),
        construirCitaPublicaDoc(sesionPendiente, codigoCita),
      );
      if (limitePublico) {
        batch.set(doc(db, LIMITES_PUBLICOS_COL, limitePublico.correoHash), {
          Ultimo_envio_at: serverTimestamp(),
          Envios_ventana: limitePublico.nuevoContador,
          Ultima_sesion_id: sesionPendiente.ID_sesion,
        });
      }
      await batch.commit();
      if (esStudioOwnerActual()) {
        await incrementarVecesRitualSeguro(clienteExistenteId!);
        if (!esSinContacto && (nombreBase || telefonoLimpio)) {
          const patchContacto: Record<string, string> = {};
          if (nombreBase) {
            patchContacto.Nombre = recortar(nombreBase, BLUEPRINT_LIMITS.cliente.Nombre);
          }
          if (telefonoLimpio) {
            patchContacto['Teléfono'] = telefonoLimpio;
          }
          await updateDoc(doc(db, CLIENTES_COL, clienteExistenteId!), patchContacto).catch(
            () => {},
          );
        }
      }
      return { sesionId: sesionPendiente.ID_sesion, codigoCita };
    };

    const path = `${SESIONES_COL}/${sesionId!}`;
    try {
      let resultado: { sesionId: string; codigoCita: string };
      try {
        resultado = await ejecutarBatchExistente(sesionId!);
      } catch (firstErr) {
        if (esErrorPermisosFirestore(firstErr)) {
          const sesionColision = auth.currentUser
            ? (await detectarColisionDocExistente(SESIONES_COL, sesionId!)) ||
              (await detectarColisionDocExistente(SESION_CODIGOS_COL, sesionId!))
            : true;
          if (sesionColision) {
            resultado = await ejecutarBatchExistente(`${sesionId!}-${generarCodigoCita()}`);
          } else {
            throw firstErr;
          }
        } else {
          throw firstErr;
        }
      }
      guardarTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, [
        ...leerTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, VENTANA_ENVIO_MS),
        Date.now(),
      ]);
      return {
        correo: correoNormalizado,
        clienteId: clienteExistenteId,
        sesionId: resultado.sesionId,
        codigoCita: resultado.codigoCita,
        clienteExistente: true,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  let { clienteId, sesionId } = await reservarSecuencia({
    cliente: true,
    sesion: true,
  });
  if (auth.currentUser) {
    clienteId = await resolverIdSecuenciaLibre(CLIENTES_COL, 'cliente', clienteId!);
    sesionId = await resolverIdSecuenciaLibre(SESIONES_COL, 'sesion', sesionId!);
  }

  const ejecutarBatchNuevoSinCita = async (
    idClienteFinal: string,
    idSesionFinal: string,
  ) => {
    const cliente = sanitizarCliente({
      ID_cliente: idClienteFinal,
      Nombre: nombreBase,
      Correo: correoNormalizado,
      Teléfono: telefonoLimpio,
      Nro_cedula: '',
      Edad: null,
      Género: '',
      Canal_captacion: '',
      Alergias: '',
      Consentimiento: true,
      Timestamp_consentimiento: ahora,
      Tipo_cliente: 'Nuevo',
      Notas: esSinContacto
        ? 'Registro automático desde "Solo quería descubrir mi arquetipo" sin datos de contacto (nombre y correo temporales requeridos por las reglas actuales).'
        : 'Registro rápido desde revelación de arquetipo (pendiente de agendar cita).',
      Estilo_deseado: input.diagnostico.Estilo_recomendado || '',
      Color_deseado: '',
      Nivel_detalle_deseado: '',
      Imagen_referencia_url: '',
      Fecha_registro: ahora,
      Veces_ritual: 1,
      ...(tieneFiltroSinCita ? filtroSinCita : {}),
      ...(invitacionCodigoLimpio
        ? { Invitacion_codigo: invitacionCodigoLimpio }
        : {}),
      ...(artistaIdInvitacion
        ? { Artistas_autorizados: [artistaIdInvitacion] }
        : {}),
    });

    const codigoCita = generarCodigoCita();
    const sesionPendiente: Sesion = construirSesionConDiagnostico(
      {
        ID_sesion: idSesionFinal,
        Cliente_ID: cliente.ID_cliente,
        Correo_cliente: correoNormalizado,
        Fecha_sesión: '',
        Bloque_I: input.bloqueI,
        Bloque_II: input.bloqueII,
        Bloque_III: input.bloqueIII,
        Bloque_IV: input.bloqueIV,
        Detalle_V: '',
        Origen_V: '',
        Transformación_V: '',
        Nombre_V: '',
        Notas_sesión: notasConVerbalizacion,
        Estilo: '',
        Tamaño: '',
        Zona: 'Por definir',
        Sesiones_estimadas: '',
        Nivel_detalle: '',
        Cover_up: '',
        Monto_acordado: '',
        Tipo_monto: '',
        Notas_pago: '',
        Presupuesto_cliente: presupuestoClienteLimpio,
        Analisis_presupuesto: lineaPresupuesto,
        Estado: 'Pendiente',
        ...(invitacionCodigoLimpio
          ? { Invitacion_codigo: invitacionCodigoLimpio }
          : {}),
        ...(artistaIdInvitacion ? { Artista_ID: artistaIdInvitacion } : {}),
        Matiz_III: '',
        Codigo_cita: codigoCita,
        Historial_estados: [
          crearEntradaHistorialEstado(
            'Pendiente',
            obtenerUsuarioHistorialCreacion(true),
          ),
        ],
      },
      input.diagnostico,
    );
    const batch = writeBatch(db);
    batch.set(doc(db, CORREOS_COL, correoNormalizado), {
      clienteId: cliente.ID_cliente,
    });
    batch.set(doc(db, CLIENTES_COL, cliente.ID_cliente), cliente);
    batch.set(doc(db, SESIONES_COL, sesionPendiente.ID_sesion), sesionPendiente);
    batch.set(doc(db, SESION_CODIGOS_COL, sesionPendiente.ID_sesion), {
      Sesion_ID: sesionPendiente.ID_sesion,
      Codigo_cita: codigoCita,
    });
    batch.set(
      doc(
        db,
        CITAS_PUBLICAS_COL,
        construirCitaLookupKey(sesionPendiente.ID_sesion, codigoCita),
      ),
      construirCitaPublicaDoc(sesionPendiente, codigoCita),
    );
    if (limitePublico) {
      batch.set(doc(db, LIMITES_PUBLICOS_COL, limitePublico.correoHash), {
        Ultimo_envio_at: serverTimestamp(),
        Envios_ventana: limitePublico.nuevoContador,
        Ultima_sesion_id: sesionPendiente.ID_sesion,
      });
    }
    await batch.commit();
    return {
      clienteId: cliente.ID_cliente,
      sesionId: sesionPendiente.ID_sesion,
      codigoCita,
    };
  };

  try {
    let resultado: { clienteId: string; sesionId: string; codigoCita: string };
    try {
      resultado = await ejecutarBatchNuevoSinCita(clienteId!, sesionId!);
    } catch (firstErr) {
      if (esErrorPermisosFirestore(firstErr)) {
        const idxConcurrente = await getDoc(doc(db, CORREOS_COL, correoNormalizado)).catch(() => null);
        if (idxConcurrente?.exists()) {
          throw new Error(
            'Ya existe un registro con este correo. Intenta enviar nuevamente para asociar tu resultado.',
          );
        }
        const hayColisionId = auth.currentUser
          ? (await detectarColisionDocExistente(CLIENTES_COL, clienteId!)) ||
            (await detectarColisionDocExistente(SESIONES_COL, sesionId!)) ||
            (await detectarColisionDocExistente(SESION_CODIGOS_COL, sesionId!))
          : true;
        if (hayColisionId) {
          const sufijo = generarCodigoCita();
          resultado = await ejecutarBatchNuevoSinCita(
            `${clienteId!}-${sufijo}`,
            `${sesionId!}-${sufijo}`,
          );
        } else {
          throw firstErr;
        }
      } else {
        throw firstErr;
      }
    }
    guardarTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, [
      ...leerTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, VENTANA_ENVIO_MS),
      Date.now(),
    ]);
    return {
      correo: correoNormalizado,
      clienteId: resultado.clienteId,
      sesionId: resultado.sesionId,
      codigoCita: resultado.codigoCita,
      clienteExistente: false,
    };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('Ya existe un registro con este correo')
    ) {
      throw error;
    }
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `${CLIENTES_COL}/${clienteId!} (batch: ${SESIONES_COL}/${sesionId!}, ${CORREOS_COL}/${correoNormalizado})`,
    );
  }
}

function sanitizarFiltroDemografico(params: {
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

export async function guardarFiltroDemograficoCliente(params: {
  clienteId: string;
  yaTatuado: string;
  cantidadTatuajes: string;
  modificaciones: string;
  estiloInteres: string;
  estiloInteresOtro?: string;
  tamanoIdeal?: string;
}): Promise<{ persistidoEnFirestore: boolean }> {
  const id = recortar(params.clienteId, BLUEPRINT_LIMITS.cliente.ID_cliente);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id) || !auth.currentUser) {
    return { persistidoEnFirestore: false };
  }
  const limpio = sanitizarFiltroDemografico(params);

  const path = `${CLIENTES_COL}/${id}`;
  try {
    await updateDoc(doc(db, CLIENTES_COL, id), limpio);
    return { persistidoEnFirestore: true };
  } catch (error) {
    if (esErrorPermisosFirestore(error)) {
      return { persistidoEnFirestore: false };
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function sanitizarUrlHttpOpcional(valor: string | undefined, maxLen = 300): string {
  const limpio = (valor ?? '').trim();
  if (!limpio) return '';
  if (limpio.length > maxLen) return '';
  if (/^https?:\/\/[^\s]+$/i.test(limpio)) return limpio;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/[^\s]*)?$/i.test(limpio)) {
    const conHttps = `https://${limpio}`;
    return conHttps.length <= maxLen ? conHttps : '';
  }
  return '';
}

function sanitizarFotosPortafolio(lista: unknown): string[] {
  if (!Array.isArray(lista)) return [];
  const validas: string[] = [];
  for (const item of lista) {
    if (
      typeof item === 'string' &&
      item.length >= 30 &&
      item.length <= 140000 &&
      /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(item)
    ) {
      validas.push(item);
      if (validas.length >= 4) break;
    }
  }
  return validas;
}

function sanitizarEtiquetasPortafolio(lista: unknown, longitud: number): string[] {
  const permitidos = new Set<string>(['', ...ARQUETIPOS_PORTAFOLIO_OPCIONES]);
  const res: string[] = [];
  const arr = Array.isArray(lista) ? lista : [];
  for (let i = 0; i < Math.min(longitud, 4); i += 1) {
    const raw = typeof arr[i] === 'string' ? arr[i].trim() : '';
    res.push(permitidos.has(raw) ? raw : 'General');
  }
  return res;
}


function sanitizarEstadoLaboral(val: unknown): EstadoLaboralArtista | undefined {
  if (typeof val !== 'string') return undefined;
  return ESTADOS_LABORALES_ARTISTA.some((e) => e.id === val)
    ? (val as EstadoLaboralArtista)
    : undefined;
}

function sanitizarDiasActivos(val: unknown): number[] | undefined {
  if (!Array.isArray(val)) return undefined;
  return Array.from(
    new Set(
      val.filter(
        (d): d is number =>
          typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6,
      ),
    ),
  )
    .sort((a, b) => a - b)
    .slice(0, 7);
}

function sanitizarListaTextosCortos(
  lista: unknown,
  maxItems: number,
  maxLen: number,
): string[] {
  if (!Array.isArray(lista)) return [];
  const vistos = new Set<string>();
  const out: string[] = [];
  for (const item of lista) {
    if (typeof item !== 'string') continue;
    const limpio = recortar(item.trim(), maxLen);
    if (!limpio) continue;
    const key = limpio.toLowerCase();
    if (vistos.has(key)) continue;
    vistos.add(key);
    out.push(limpio);
    if (out.length >= maxItems) break;
  }
  return out;
}

export async function obtenerPerfilInvitacionPublico(
  codigoRaw: string,
): Promise<PerfilInvitacion | null> {
  const codigo = (codigoRaw ?? '').trim();
  if (!esCodigoInvitacionValido(codigo)) return null;
  try {
    const snap = await getDoc(doc(db, PERFILES_INVITACION_COL, codigo));
    if (!snap.exists()) return null;
    const raw = snap.data() as Partial<PerfilInvitacion>;
    if (!raw.Nombre_publico || typeof raw.Activo !== 'boolean') return null;
    const portafolioUrl = sanitizarUrlHttpOpcional(raw.Portafolio_url, 300);
    const especialidadPublica = recortar(raw.Especialidad_publica ?? '', 120);
    const bioPublica = recortar(raw.Bio_publica ?? '', 280);
    const ubicacionPublica = recortar(raw.Ubicacion_publica ?? '', 160);
    const estilosTrabaja = sanitizarListaTextosCortos(raw.Estilos_trabaja, 12, 60);
    const estilosNoTrabaja = sanitizarListaTextosCortos(raw.Estilos_no_trabaja, 12, 60);
    const modalidadesServicio = sanitizarListaTextosCortos(raw.Modalidades_servicio, 10, 80);
    const condicionesPublicas = recortar(raw.Condiciones_publicas ?? '', 360);
    const fotosPortafolio = sanitizarFotosPortafolio(raw.Fotos_portafolio);
    const etiquetasPortafolio =
      fotosPortafolio.length > 0
        ? sanitizarEtiquetasPortafolio(raw.Etiquetas_portafolio, fotosPortafolio.length)
        : [];
    const estadoLaboral = sanitizarEstadoLaboral(raw.Estado_laboral);
    const diasActivos = sanitizarDiasActivos(raw.Dias_activos);
    const horaInicio =
      typeof raw.Hora_inicio === 'string' && HORA_HHMM_REGEX.test(raw.Hora_inicio)
        ? raw.Hora_inicio
        : undefined;
    const horaFin =
      typeof raw.Hora_fin === 'string' && HORA_HHMM_REGEX.test(raw.Hora_fin)
        ? raw.Hora_fin
        : undefined;
    return {
      Codigo: codigo,
      Artista_ID: typeof raw.Artista_ID === 'string' ? raw.Artista_ID : '',
      Nombre_publico: recortar(raw.Nombre_publico, 120),
      Nombre_estudio: recortar(raw.Nombre_estudio ?? '', 120),
      WhatsApp_publico: recortar(raw.WhatsApp_publico ?? '', 40),
      ...(typeof raw.Correo_publico === 'string' && raw.Correo_publico.trim()
        ? { Correo_publico: recortar(raw.Correo_publico, 180) }
        : {}),
      Instagram: recortar(raw.Instagram ?? '', 80),
      ...(portafolioUrl ? { Portafolio_url: portafolioUrl } : {}),
      ...(especialidadPublica ? { Especialidad_publica: especialidadPublica } : {}),
      ...(bioPublica ? { Bio_publica: bioPublica } : {}),
      ...(ubicacionPublica ? { Ubicacion_publica: ubicacionPublica } : {}),
      ...(estilosTrabaja.length > 0 ? { Estilos_trabaja: estilosTrabaja } : {}),
      ...(estilosNoTrabaja.length > 0 ? { Estilos_no_trabaja: estilosNoTrabaja } : {}),
      ...(modalidadesServicio.length > 0 ? { Modalidades_servicio: modalidadesServicio } : {}),
      ...(condicionesPublicas ? { Condiciones_publicas: condicionesPublicas } : {}),
      ...(fotosPortafolio.length > 0 ? { Fotos_portafolio: fotosPortafolio } : {}),
      ...(etiquetasPortafolio.length > 0 ? { Etiquetas_portafolio: etiquetasPortafolio } : {}),
      ...(estadoLaboral ? { Estado_laboral: estadoLaboral } : {}),
      ...(diasActivos ? { Dias_activos: diasActivos } : {}),
      ...(horaInicio ? { Hora_inicio: horaInicio } : {}),
      ...(horaFin ? { Hora_fin: horaFin } : {}),
      Activo: raw.Activo,
      Actualizado_en: raw.Actualizado_en,
    };
  } catch {
    return null;
  }
}

export async function guardarPerfilInvitacion(input: {
  Codigo: string;
  Artista_ID: string;
  Nombre_publico: string;
  Nombre_estudio: string;
  WhatsApp_publico: string;
  Correo_publico?: string;
  Instagram: string;
  Portafolio_url?: string;
  Especialidad_publica?: string;
  Bio_publica?: string;
  Ubicacion_publica?: string;
  Estilos_trabaja?: string[];
  Estilos_no_trabaja?: string[];
  Modalidades_servicio?: string[];
  Condiciones_publicas?: string;
  Fotos_portafolio?: string[];
  Etiquetas_portafolio?: string[];
  Estado_laboral?: EstadoLaboralArtista;
  Dias_activos?: number[];
  Hora_inicio?: string;
  Hora_fin?: string;
  Activo: boolean;
}): Promise<PerfilInvitacion> {
  if (!auth.currentUser) {
    throw new Error('Debes iniciar sesión como tatuador o dueño para configurar tu enlace de invitación.');
  }
  const codigo = normalizarCodigoInvitacion(input.Codigo);
  if (!esCodigoInvitacionValido(codigo)) {
    throw new Error('El código del enlace debe tener entre 3 y 48 caracteres (letras, números, - o _).');
  }
  const artistaId = recortar(input.Artista_ID, 128);
  if (artistaId && !BLUEPRINT_LIMITS.ID_PATTERN.test(artistaId)) {
    throw new Error('Identificador de artista inválido.');
  }
  const nombrePublico = recortar(input.Nombre_publico, 120);
  if (!nombrePublico) {
    throw new Error('El nombre público del enlace es obligatorio.');
  }
  const correoPublico = recortar((input.Correo_publico ?? '').trim().toLowerCase(), 180);
  const portafolioRaw = (input.Portafolio_url ?? '').trim();
  const portafolioUrl = sanitizarUrlHttpOpcional(portafolioRaw, 300);
  if (portafolioRaw && !portafolioUrl) {
    throw new Error('Ingresa una URL de portafolio válida (por ejemplo https://miportafolio.com).');
  }
  const especialidadPublica = recortar(input.Especialidad_publica ?? '', 120);
  const bioPublica = recortar(input.Bio_publica ?? '', 280);
  const ubicacionPublica = recortar(input.Ubicacion_publica ?? '', 160);
  const estilosTrabaja = sanitizarListaTextosCortos(input.Estilos_trabaja, 12, 60);
  const estilosNoTrabaja = sanitizarListaTextosCortos(input.Estilos_no_trabaja, 12, 60).filter(
    (e) => !estilosTrabaja.some((s) => s.toLowerCase() === e.toLowerCase()),
  );
  const modalidadesServicio = sanitizarListaTextosCortos(input.Modalidades_servicio, 10, 80);
  const condicionesPublicas = recortar(input.Condiciones_publicas ?? '', 360);
  const fotosPortafolio = sanitizarFotosPortafolio(input.Fotos_portafolio);
  const etiquetasPortafolio = sanitizarEtiquetasPortafolio(
    input.Etiquetas_portafolio,
    fotosPortafolio.length,
  );
  const estadoLaboral = sanitizarEstadoLaboral(input.Estado_laboral);
  const diasActivos = sanitizarDiasActivos(input.Dias_activos);
  const horaInicio =
    input.Hora_inicio && HORA_HHMM_REGEX.test(input.Hora_inicio)
      ? input.Hora_inicio
      : undefined;
  const horaFin =
    input.Hora_fin && HORA_HHMM_REGEX.test(input.Hora_fin)
      ? input.Hora_fin
      : undefined;

  const payload = {
    Codigo: codigo,
    Artista_ID: artistaId,
    Nombre_publico: nombrePublico,
    Nombre_estudio: recortar(input.Nombre_estudio, 120),
    WhatsApp_publico: recortar(input.WhatsApp_publico, 40),
    ...(correoPublico ? { Correo_publico: correoPublico } : { Correo_publico: '' }),
    Instagram: recortar(input.Instagram, 80),
    Portafolio_url: portafolioUrl,
    Especialidad_publica: especialidadPublica,
    Bio_publica: bioPublica,
    Ubicacion_publica: ubicacionPublica,
    Estilos_trabaja: estilosTrabaja,
    Estilos_no_trabaja: estilosNoTrabaja,
    Modalidades_servicio: modalidadesServicio,
    Condiciones_publicas: condicionesPublicas,
    Fotos_portafolio: fotosPortafolio,
    Etiquetas_portafolio: etiquetasPortafolio,
    ...(estadoLaboral ? { Estado_laboral: estadoLaboral } : {}),
    ...(diasActivos ? { Dias_activos: diasActivos } : {}),
    ...(horaInicio ? { Hora_inicio: horaInicio } : {}),
    ...(horaFin ? { Hora_fin: horaFin } : {}),
    Activo: Boolean(input.Activo),
    Actualizado_en: serverTimestamp(),
  };
  const path = `${PERFILES_INVITACION_COL}/${codigo}`;
  try {
    await setDoc(doc(db, PERFILES_INVITACION_COL, codigo), payload);
    return {
      Codigo: payload.Codigo,
      Artista_ID: payload.Artista_ID,
      Nombre_publico: payload.Nombre_publico,
      Nombre_estudio: payload.Nombre_estudio,
      WhatsApp_publico: payload.WhatsApp_publico,
      Correo_publico: payload.Correo_publico,
      Instagram: payload.Instagram,
      Portafolio_url: payload.Portafolio_url,
      Especialidad_publica: payload.Especialidad_publica,
      Bio_publica: payload.Bio_publica,
      Ubicacion_publica: payload.Ubicacion_publica,
      Estilos_trabaja: payload.Estilos_trabaja,
      Estilos_no_trabaja: payload.Estilos_no_trabaja,
      Modalidades_servicio: payload.Modalidades_servicio,
      Condiciones_publicas: payload.Condiciones_publicas,
      Fotos_portafolio: payload.Fotos_portafolio,
      Etiquetas_portafolio: payload.Etiquetas_portafolio,
      ...(estadoLaboral ? { Estado_laboral: estadoLaboral } : {}),
      ...(diasActivos ? { Dias_activos: diasActivos } : {}),
      ...(horaInicio ? { Hora_inicio: horaInicio } : {}),
      ...(horaFin ? { Hora_fin: horaFin } : {}),
      Activo: payload.Activo,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function sincronizarRelojConPerfilInvitacion(params: {
  codigo: string;
  horario: HorarioArtista;
  nombrePublicoFallback: string;
  nombreEstudioFallback?: string;
  whatsappFallback?: string;
  correoFallback?: string;
  instagramFallback?: string;
  artistaIdFallback?: string;
}): Promise<PerfilInvitacion | null> {
  if (!auth.currentUser) return null;
  const codigo = normalizarCodigoInvitacion(params.codigo);
  if (!esCodigoInvitacionValido(codigo)) return null;
  const estado: EstadoLaboralArtista = params.horario.Estado_laboral ?? 'activo';
  const enLaburo =
    ESTADOS_LABORALES_ARTISTA.find((e) => e.id === estado)?.enLaburo ?? true;
  const existente = await obtenerPerfilInvitacionPublico(codigo);
  const activoFinal = params.horario.Sincronizar_invitacion
    ? enLaburo
    : existente?.Activo ?? enLaburo;

  return guardarPerfilInvitacion({
    Codigo: codigo,
    Artista_ID: existente?.Artista_ID ?? params.artistaIdFallback ?? '',
    Nombre_publico: existente?.Nombre_publico || params.nombrePublicoFallback,
    Nombre_estudio:
      existente?.Nombre_estudio || params.nombreEstudioFallback || BRAND_CONFIG.nombreEstudio,
    WhatsApp_publico: existente?.WhatsApp_publico ?? params.whatsappFallback ?? '',
    Correo_publico: existente?.Correo_publico ?? params.correoFallback ?? '',
    Instagram: existente?.Instagram ?? params.instagramFallback ?? '',
    Portafolio_url: existente?.Portafolio_url ?? '',
    Especialidad_publica: existente?.Especialidad_publica ?? '',
    Bio_publica: existente?.Bio_publica ?? '',
    Ubicacion_publica: existente?.Ubicacion_publica ?? '',
    Estilos_trabaja: existente?.Estilos_trabaja ?? [],
    Estilos_no_trabaja: existente?.Estilos_no_trabaja ?? [],
    Modalidades_servicio: existente?.Modalidades_servicio ?? [],
    Condiciones_publicas: existente?.Condiciones_publicas ?? '',
    Fotos_portafolio: existente?.Fotos_portafolio ?? [],
    Etiquetas_portafolio: existente?.Etiquetas_portafolio ?? [],
    Estado_laboral: estado,
    Dias_activos: params.horario.Dias_activos,
    Hora_inicio: params.horario.Hora_inicio,
    Hora_fin: params.horario.Hora_fin,
    Activo: activoFinal,
  });
}

const PERFIL_ESTUDIO_LOCAL_KEY = 'dinky_perfil_estudio_cache_v1';

function leerPerfilLocalBrowser(): PerfilEstudio | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(PERFIL_ESTUDIO_LOCAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PerfilEstudio>;
    return {
      ...PERFIL_ESTUDIO_INICIAL,
      ...parsed,
    };
  } catch {
    return null;
  }
}

function guardarPerfilLocalBrowser(perfil: PerfilEstudio): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(PERFIL_ESTUDIO_LOCAL_KEY, JSON.stringify(perfil));
  } catch {
    // Ignorar errores de almacenamiento local
  }
}

const PERFIL_ESTUDIO_COL = 'perfil_estudio';
const PERFIL_ESTUDIO_DOC_ID = 'principal';

function sanitizarPerfilEstudio(raw: Partial<PerfilEstudio>): PerfilEstudio {
  return {
    nombreTatuador: recortar(raw.nombreTatuador, 120) || PERFIL_ESTUDIO_INICIAL.nombreTatuador,
    telefono: recortar(raw.telefono, 40),
    correo: recortar(raw.correo, 180),
    instagram: recortar(raw.instagram, 80),
    whatsapp: recortar(raw.whatsapp, 40),
    direccion: recortar(raw.direccion, 260),
    horarios: recortar(raw.horarios, 220),
    donacionesActivas: raw.donacionesActivas !== false,
    paypalUrl: sanitizarUrlHttpOpcional(
      typeof raw.paypalUrl === 'string' ? raw.paypalUrl : undefined,
      300,
    ),
    binanceUrl: sanitizarUrlHttpOpcional(
      typeof raw.binanceUrl === 'string' ? raw.binanceUrl : undefined,
      300,
    ),
    donacionesNota:
      recortar(raw.donacionesNota, 260) || PERFIL_ESTUDIO_INICIAL.donacionesNota,
    actualizadoEn: recortar(raw.actualizadoEn, 64) || new Date().toISOString(),
  };
}

export async function obtenerPerfilEstudio(): Promise<PerfilEstudio> {
  try {
    const snap = await getDoc(doc(db, PERFIL_ESTUDIO_COL, PERFIL_ESTUDIO_DOC_ID));
    if (snap.exists()) {
      const combinado = sanitizarPerfilEstudio(snap.data() as Partial<PerfilEstudio>);
      guardarPerfilLocalBrowser(combinado);
      return combinado;
    }
  } catch {
    // Fallback al endpoint del servidor o caché local si Firestore aún no responde
  }

  try {
    const res = await fetch('/api/perfil-estudio');
    if (res.ok) {
      const data = (await res.json()) as { perfil?: Partial<PerfilEstudio> };
      if (data.perfil) {
        const combinado: PerfilEstudio = {
          ...PERFIL_ESTUDIO_INICIAL,
          ...data.perfil,
        };
        guardarPerfilLocalBrowser(combinado);
        return combinado;
      }
    }
  } catch {
    // Fallback a caché local si el servidor no responde
  }
  return leerPerfilLocalBrowser() ?? PERFIL_ESTUDIO_INICIAL;
}

export async function guardarPerfilEstudio(perfil: PerfilEstudio): Promise<{
  perfil: PerfilEstudio;
  persistidoFirestore: boolean;
}> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Debes iniciar sesión como tatuador para guardar el perfil.');
  }

  const payload = sanitizarPerfilEstudio({
    ...perfil,
    actualizadoEn: new Date().toISOString(),
  });

  const path = `${PERFIL_ESTUDIO_COL}/${PERFIL_ESTUDIO_DOC_ID}`;
  let persistidoFirestore = false;
  try {
    await setDoc(doc(db, PERFIL_ESTUDIO_COL, PERFIL_ESTUDIO_DOC_ID), payload);
    persistidoFirestore = true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  try {
    const token = await user.getIdToken();
    await fetch('/api/perfil-estudio', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    // Sincronización best-effort con respaldo del servidor
  }

  guardarPerfilLocalBrowser(payload);
  return {
    perfil: payload,
    persistidoFirestore,
  };
}

export function subscribeErrores(
  onData: (errores: ErrorLogEntry[]) => void,
  onError?: (error: Error) => void,
  maxItems = 50,
): () => void {
  const q = query(
    collection(db, ERRORES_COL),
    orderBy('Timestamp', 'desc'),
    limit(Math.max(1, Math.min(maxItems, 100))),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ErrorLogEntry[] = snapshot.docs.map((d) => {
        const raw = d.data() as {
          Timestamp?: unknown;
          Mensaje?: unknown;
          Contexto?: unknown;
          Usuario?: unknown;
          Stack?: unknown;
        };
        let timestampMs = 0;
        let timestampIso = '';
        if (raw.Timestamp instanceof Timestamp) {
          timestampMs = raw.Timestamp.toMillis();
          timestampIso = raw.Timestamp.toDate().toISOString();
        } else if (
          raw.Timestamp &&
          typeof raw.Timestamp === 'object' &&
          'toMillis' in raw.Timestamp &&
          typeof (raw.Timestamp as { toMillis: () => number }).toMillis === 'function'
        ) {
          timestampMs = (raw.Timestamp as { toMillis: () => number }).toMillis();
          timestampIso = new Date(timestampMs).toISOString();
        }
        return {
          id: d.id,
          Timestamp: timestampIso,
          TimestampMs: timestampMs,
          Mensaje: String(raw.Mensaje ?? ''),
          Contexto: String(raw.Contexto ?? ''),
          Usuario: String(raw.Usuario ?? 'público'),
          ...(typeof raw.Stack === 'string' && raw.Stack.trim()
            ? { Stack: raw.Stack }
            : {}),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ERRORES_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function eliminarErrorLog(errorId: string): Promise<void> {
  assertStudioOwnerAuth();
  if (!errorId || !BLUEPRINT_LIMITS.ID_PATTERN.test(errorId)) return;
  const path = `${ERRORES_COL}/${errorId}`;
  try {
    await deleteDoc(doc(db, ERRORES_COL, errorId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function obtenerLogsSesion(
  sesionId: string,
  maxItems = 50,
): Promise<SesionLogEntry[]> {
  if (!auth.currentUser?.emailVerified) {
    throw new Error('Acceso restringido al tatuador autenticado.');
  }
  const idLimpio = (sesionId ?? '').trim();
  if (!idLimpio || !BLUEPRINT_LIMITS.ID_PATTERN.test(idLimpio)) return [];

  try {
    const q = query(
      collection(db, LOGS_COL),
      where('Sesion_ID', '==', idLimpio),
      limit(100),
    );
    const snap = await getDocs(q);
    const items: SesionLogEntry[] = snap.docs.map((d) => {
      const raw = d.data() as {
        Sesion_ID?: unknown;
        Campo?: unknown;
        Valor_anterior?: unknown;
        Valor_nuevo?: unknown;
        Usuario?: unknown;
        Timestamp?: unknown;
        Motivo?: unknown;
      };
      let timestampMs = 0;
      let timestampIso = '';
      if (raw.Timestamp instanceof Timestamp) {
        timestampMs = raw.Timestamp.toMillis();
        timestampIso = raw.Timestamp.toDate().toISOString();
      } else if (
        raw.Timestamp &&
        typeof raw.Timestamp === 'object' &&
        'toMillis' in raw.Timestamp &&
        typeof (raw.Timestamp as { toMillis: () => number }).toMillis === 'function'
      ) {
        timestampMs = (raw.Timestamp as { toMillis: () => number }).toMillis();
        timestampIso = new Date(timestampMs).toISOString();
      }
      const motivo =
        typeof raw.Motivo === 'string' && raw.Motivo.trim()
          ? raw.Motivo.trim()
          : undefined;
      return {
        id: d.id,
        Sesion_ID: String(raw.Sesion_ID ?? idLimpio),
        Campo: String(raw.Campo ?? ''),
        Valor_anterior: String(raw.Valor_anterior ?? ''),
        Valor_nuevo: String(raw.Valor_nuevo ?? ''),
        Usuario: String(raw.Usuario ?? ''),
        Timestamp: timestampIso,
        TimestampMs: timestampMs,
        ...(motivo ? { Motivo: motivo } : {}),
      };
    });

    items.sort((a, b) => {
      if (b.TimestampMs !== a.TimestampMs) return b.TimestampMs - a.TimestampMs;
      return b.id.localeCompare(a.id);
    });
    return items.slice(0, Math.max(1, Math.min(maxItems, 100)));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `${LOGS_COL}?Sesion_ID=${idLimpio}`);
  }
}

function serializarValorParaBackup(valor: unknown): unknown {
  if (valor === null || valor === undefined) return valor;
  if (valor instanceof Timestamp) {
    return valor.toDate().toISOString();
  }
  if (Array.isArray(valor)) {
    return valor.map((item) => serializarValorParaBackup(item));
  }
  if (typeof valor === 'object') {
    if (
      'toDate' in valor &&
      typeof (valor as { toDate?: unknown }).toDate === 'function'
    ) {
      try {
        return (valor as { toDate: () => Date }).toDate().toISOString();
      } catch {
        return String(valor);
      }
    }
    const res: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(valor)) {
      res[k] = serializarValorParaBackup(v);
    }
    return res;
  }
  return valor;
}

function fechaLocalYYYYMMDD(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function exportarBackupCompletoFirestore(): Promise<BackupExportResult> {
  assertStudioOwnerAuth();
  const usuarioEmail = auth.currentUser?.email ?? STUDIO_OWNER_EMAIL;

  try {
    const [
      clientesSnap,
      sesionesSnap,
      perfilSnap,
      recurrentesSnap,
      citasPublicasSnap,
      sesionCodigosSnap,
      erroresSnap,
      bloqueosSnap,
      artistasSnap,
      logsSnap,
      itemsSnap,
      recetasSnap,
      movimientosSnap,
      proveedoresSnap,
      contadorSnap,
      parametrosSnap,
    ] = await Promise.all([
      getDocs(collection(db, CLIENTES_COL)),
      getDocs(collection(db, SESIONES_COL)),
      getDocs(collection(db, PERFIL_ESTUDIO_COL)),
      getDocs(collection(db, CLIENTES_RECURRENTES_PUBLICOS_COL)),
      getDocs(collection(db, CITAS_PUBLICAS_COL)),
      getDocs(collection(db, SESION_CODIGOS_COL)),
      getDocs(collection(db, ERRORES_COL)),
      getDocs(collection(db, BLOQUEOS_COL)),
      getDocs(collection(db, ARTISTAS_COL)),
      getDocs(collection(db, LOGS_COL)),
      getDocs(collection(db, ITEMS_COL)),
      getDocs(collection(db, RECETAS_COL)),
      getDocs(collection(db, MOVIMIENTOS_COL)),
      getDocs(collection(db, PROVEEDORES_COL)),
      getDoc(CONTADORES_DOC),
      getDoc(PARAMETROS_DOC),
    ]);

    const clientes: Array<Record<string, unknown>> = clientesSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const sesiones: Array<Record<string, unknown>> = sesionesSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const perfil_estudio = perfilSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const clientes_recurrentes_publico = recurrentesSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const citas_publicas = citasPublicasSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const sesion_codigos = sesionCodigosSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const errores = erroresSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const bloqueos = bloqueosSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const artistas = artistasSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const logs = logsSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const items = itemsSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const recetas = recetasSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const movimientos = movimientosSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const proveedores = proveedoresSnap.docs.map((d) => ({
      _docId: d.id,
      ...(serializarValorParaBackup(d.data()) as Record<string, unknown>),
    }));

    const contadores = contadorSnap.exists()
      ? [
          {
            _docId: contadorSnap.id,
            ...(serializarValorParaBackup(
              contadorSnap.data(),
            ) as Record<string, unknown>),
          },
        ]
      : [];

    const parametros = parametrosSnap.exists()
      ? [
          {
            _docId: parametrosSnap.id,
            ...(serializarValorParaBackup(
              parametrosSnap.data(),
            ) as Record<string, unknown>),
          },
        ]
      : [];

    // correos_unicos tiene allow list: if false en reglas; se consulta puntualmente por cada correo único existente
    const correosSet = new Set<string>();
    for (const c of clientes) {
      const correo = normalizarCorreo(String(c.Correo ?? ''));
      if (correo && correo.length >= 3 && correo.length <= 180 && !correo.includes('/')) {
        correosSet.add(correo);
      }
    }
    for (const s of sesiones) {
      const correo = normalizarCorreo(String(s.Correo_cliente ?? ''));
      if (correo && correo.length >= 3 && correo.length <= 180 && !correo.includes('/')) {
        correosSet.add(correo);
      }
    }

    const correosLista = Array.from(correosSet);
    const correos_unicos: Array<Record<string, unknown>> = [];
    for (let i = 0; i < correosLista.length; i += 20) {
      const lote = correosLista.slice(i, i + 20);
      const snaps = await Promise.all(
        lote.map((clave) =>
          getDoc(doc(db, CORREOS_COL, clave)).catch(() => null),
        ),
      );
      for (const snap of snaps) {
        if (snap && snap.exists()) {
          correos_unicos.push({
            _docId: snap.id,
            ...(serializarValorParaBackup(
              snap.data(),
            ) as Record<string, unknown>),
          });
        }
      }
    }

    const fecha = fechaLocalYYYYMMDD();
    const exportadoEn = new Date().toISOString();
    const nombreArchivo = `${BRAND_CONFIG.prefijoArchivo.toLowerCase()}-backup-${fecha}.json`;

    const conteos = {
      clientes: clientes.length,
      sesiones: sesiones.length,
      correos_unicos: correos_unicos.length,
      contadores: contadores.length,
      perfil_estudio: perfil_estudio.length,
      clientes_recurrentes_publico: clientes_recurrentes_publico.length,
      citas_publicas: citas_publicas.length,
      sesion_codigos: sesion_codigos.length,
      errores: errores.length,
      bloqueos: bloqueos.length,
      artistas: artistas.length,
      logs: logs.length,
      items: items.length,
      recetas: recetas.length,
      movimientos: movimientos.length,
      proveedores: proveedores.length,
      parametros: parametros.length,
    };

    const payload = {
      metadata: {
        app: BRAND_CONFIG.nombreEstudio,
        exportadoEn,
        fecha,
        exportadoPor: usuarioEmail,
        version: 5,
        conteos,
        notas: [
          'Respaldo manual generado desde el navegador del dueño autenticado (SDK cliente de Firestore).',
          'correos_unicos, contadores/dinky y parametros/dinky se consultaron por documento puntual conforme a las reglas vigentes de Firestore.',
        ],
      },
      colecciones: {
        clientes,
        sesiones,
        correos_unicos,
        contadores,
        perfil_estudio,
        clientes_recurrentes_publico,
        citas_publicas,
        sesion_codigos,
        errores,
        bloqueos,
        artistas,
        logs,
        items,
        recetas,
        movimientos,
        proveedores,
        parametros,
      },
    };

    return {
      nombreArchivo,
      fecha,
      exportadoEn,
      conteos,
      payload,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.LIST,
      'backup_completo_firestore',
    );
  }
}

// --- AG.1: Agenda y bloqueos ---
function normalizarBloqueoDoc(id: string, raw: Record<string, unknown>): BloqueoAgenda {
  let creadoEn = '';
  const ts = raw.Creado_en;
  if (ts instanceof Timestamp) {
    creadoEn = ts.toDate().toISOString();
  } else if (typeof ts === 'string') {
    creadoEn = ts;
  }
  const tipoRaw = String(raw.Tipo ?? 'Otro');
  const tipo: TipoBloqueoAgenda = (TIPOS_BLOQUEO_AGENDA as readonly string[]).includes(
    tipoRaw,
  )
    ? (tipoRaw as TipoBloqueoAgenda)
    : 'Otro';
  return {
    ID_bloqueo: String(raw.ID_bloqueo ?? id),
    Fecha: String(raw.Fecha ?? ''),
    Hora_inicio: String(raw.Hora_inicio ?? ''),
    Hora_fin: String(raw.Hora_fin ?? ''),
    Tipo: tipo,
    Motivo: String(raw.Motivo ?? ''),
    Notas: typeof raw.Notas === 'string' ? raw.Notas : '',
    Artista_ID: String(raw.Artista_ID ?? ''),
    Creado_por: String(raw.Creado_por ?? ''),
    Creado_en: creadoEn,
  };
}

export function subscribeBloqueos(
  onData: (bloqueos: BloqueoAgenda[]) => void,
  onError?: (error: Error) => void,
  artistaUidFiltro?: string | null,
): () => void {
  const uid = (artistaUidFiltro ?? '').trim();
  const q = uid
    ? query(collection(db, BLOQUEOS_COL), where('Artista_ID', '==', uid), limit(300))
    : query(collection(db, BLOQUEOS_COL), limit(300));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => normalizarBloqueoDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => {
          if (a.Fecha !== b.Fecha) return a.Fecha.localeCompare(b.Fecha);
          return a.Hora_inicio.localeCompare(b.Hora_inicio);
        });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, BLOQUEOS_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function crearBloqueoAgenda(datos: {
  Fecha: string;
  Hora_inicio: string;
  Hora_fin: string;
  Tipo: TipoBloqueoAgenda;
  Motivo: string;
  Notas?: string;
  Artista_ID?: string;
}): Promise<BloqueoAgenda> {
  assertPanelStaffAuth();
  const user = auth.currentUser!;
  const fecha = datos.Fecha.trim();
  const horaInicio = sanitizarHoraHm(datos.Hora_inicio);
  const horaFin = sanitizarHoraHm(datos.Hora_fin);
  const motivo = recortar(datos.Motivo, BLUEPRINT_LIMITS.bloqueo.Motivo);
  const notas = recortar(datos.Notas, BLUEPRINT_LIMITS.bloqueo.Notas);
  const tipo: TipoBloqueoAgenda = (TIPOS_BLOQUEO_AGENDA as readonly string[]).includes(
    datos.Tipo,
  )
    ? datos.Tipo
    : 'Otro';

  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    throw new Error('Selecciona una fecha válida (YYYY-MM-DD).');
  }
  if (!horaInicio || !horaFin || horaFin <= horaInicio) {
    throw new Error('La hora de fin debe ser posterior a la hora de inicio.');
  }
  if (!motivo) {
    throw new Error('Indica el motivo del bloqueo.');
  }

  const id = `BLK-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const artistaIdRaw = recortar(datos.Artista_ID, BLUEPRINT_LIMITS.bloqueo.Artista_ID);
  const artistaId = esStudioOwnerActual()
    ? artistaIdRaw && BLUEPRINT_LIMITS.ID_PATTERN.test(artistaIdRaw)
      ? artistaIdRaw
      : ''
    : user.uid;

  const path = `${BLOQUEOS_COL}/${id}`;
  try {
    await setDoc(doc(db, BLOQUEOS_COL, id), {
      ID_bloqueo: id,
      Fecha: fecha,
      Hora_inicio: horaInicio,
      Hora_fin: horaFin,
      Tipo: tipo,
      Motivo: motivo,
      ...(notas ? { Notas: notas } : {}),
      Artista_ID: artistaId,
      Creado_por: user.uid,
      Creado_en: serverTimestamp(),
    });
    return {
      ID_bloqueo: id,
      Fecha: fecha,
      Hora_inicio: horaInicio,
      Hora_fin: horaFin,
      Tipo: tipo,
      Motivo: motivo,
      Notas: notas,
      Artista_ID: artistaId,
      Creado_por: user.uid,
      Creado_en: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function eliminarBloqueoAgenda(bloqueoId: string): Promise<void> {
  assertPanelStaffAuth();
  const id = recortar(bloqueoId, BLUEPRINT_LIMITS.bloqueo.ID_bloqueo);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id)) return;
  const path = `${BLOQUEOS_COL}/${id}`;
  try {
    await deleteDoc(doc(db, BLOQUEOS_COL, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function actualizarHorarioDuracionSesion(
  sesionId: string,
  cambios: { Hora_sesión?: string; Duracion_estimada?: number | null },
): Promise<void> {
  assertPanelStaffAuth();
  const id = recortar(sesionId, BLUEPRINT_LIMITS.sesion.ID_sesion);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id)) {
    throw new Error('ID de sesión inválido.');
  }
  const payload: Record<string, unknown> = {};
  if (cambios.Hora_sesión !== undefined) {
    payload.Hora_sesión = sanitizarHoraHm(cambios.Hora_sesión);
  }
  if (cambios.Duracion_estimada !== undefined) {
    payload.Duracion_estimada = sanitizarDuracionEstimada(cambios.Duracion_estimada);
  }
  if (Object.keys(payload).length === 0) return;
  const path = `${SESIONES_COL}/${id}`;
  try {
    await updateDoc(doc(db, SESIONES_COL, id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function actualizarGoogleCalendarEventIdSesion(
  sesionId: string,
  eventId: string,
): Promise<void> {
  assertPanelStaffAuth();
  const id = recortar(sesionId, BLUEPRINT_LIMITS.sesion.ID_sesion);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id)) {
    throw new Error('ID de sesión inválido.');
  }
  const eid = recortar(
    eventId,
    BLUEPRINT_LIMITS.sesion.Google_calendar_event_id,
  );
  if (eid && !BLUEPRINT_LIMITS.ID_PATTERN.test(eid)) {
    throw new Error('ID de evento de Google Calendar inválido.');
  }
  const path = `${SESIONES_COL}/${id}`;
  try {
    await updateDoc(doc(db, SESIONES_COL, id), {
      Google_calendar_event_id: eid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface CambiosSincronizacionGoogleCalendar {
  Fecha_sesión?: string;
  Hora_sesión?: string;
  Duracion_estimada?: number | null;
  Zona?: string;
  Notas_sesión?: string;
}

export async function aplicarCambiosGoogleCalendarSesion(params: {
  sesion: Sesion;
  cambios: CambiosSincronizacionGoogleCalendar;
  motivo: string;
}): Promise<{ sesionActualizada: Sesion; camposActualizados: string[] }> {
  assertPanelStaffAuth();
  const { sesion, cambios, motivo } = params;
  const id = recortar(sesion.ID_sesion, BLUEPRINT_LIMITS.sesion.ID_sesion);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id)) {
    throw new Error('ID de sesión inválido.');
  }

  const updatePayload: Record<string, unknown> = {};
  const cambiosLog: Array<{
    campo: string;
    anterior: string;
    nuevo: string;
  }> = [];
  const next: Sesion = { ...sesion };

  if (cambios.Fecha_sesión !== undefined) {
    const parsed = parsearFechaLocal(cambios.Fecha_sesión);
    if (parsed) {
      const fechaNueva = cambios.Fecha_sesión.trim();
      const fechaAnterior = (sesion.Fecha_sesión ?? '').trim();
      if (fechaNueva !== fechaAnterior) {
        updatePayload.Fecha_sesión = fechaNueva;
        next.Fecha_sesión = fechaNueva;
        cambiosLog.push({
          campo: 'Fecha_sesión',
          anterior: fechaAnterior || 'Sin fecha',
          nuevo: fechaNueva,
        });
      }
    }
  }

  if (cambios.Hora_sesión !== undefined) {
    const horaNueva = sanitizarHoraHm(cambios.Hora_sesión);
    const horaAnterior = sanitizarHoraHm(sesion.Hora_sesión ?? '');
    if (horaNueva !== horaAnterior) {
      updatePayload.Hora_sesión = horaNueva;
      next.Hora_sesión = horaNueva;
      cambiosLog.push({
        campo: 'Hora_sesión',
        anterior: horaAnterior || 'Sin hora',
        nuevo: horaNueva || 'Sin hora',
      });
    }
  }

  if (cambios.Duracion_estimada !== undefined) {
    const durNueva = sanitizarDuracionEstimada(cambios.Duracion_estimada);
    const durAnterior =
      typeof sesion.Duracion_estimada === 'number' &&
      Number.isFinite(sesion.Duracion_estimada)
        ? Math.round(sesion.Duracion_estimada)
        : null;
    if (durNueva !== durAnterior) {
      updatePayload.Duracion_estimada = durNueva;
      next.Duracion_estimada = durNueva ?? undefined;
      cambiosLog.push({
        campo: 'Duracion_estimada',
        anterior: durAnterior !== null ? `${durAnterior} min` : 'Sin duración',
        nuevo: durNueva !== null ? `${durNueva} min` : 'Sin duración',
      });
    }
  }

  if (cambios.Zona !== undefined) {
    const zonaNueva = recortar(cambios.Zona, BLUEPRINT_LIMITS.sesion.Zona);
    const zonaAnterior = (sesion.Zona ?? '').trim();
    if (zonaNueva && zonaNueva !== zonaAnterior) {
      updatePayload.Zona = zonaNueva;
      next.Zona = zonaNueva;
      cambiosLog.push({
        campo: 'Zona',
        anterior: zonaAnterior || 'Sin zona',
        nuevo: zonaNueva,
      });
    }
  }

  if (cambios.Notas_sesión !== undefined) {
    const notasNuevas = recortar(
      cambios.Notas_sesión,
      BLUEPRINT_LIMITS.sesion.Notas_sesión,
    );
    const notasAnteriores = (sesion.Notas_sesión ?? '').trim();
    if (notasNuevas !== notasAnteriores) {
      updatePayload.Notas_sesión = notasNuevas;
      next.Notas_sesión = notasNuevas;
      cambiosLog.push({
        campo: 'Notas_sesión',
        anterior: recortar(notasAnteriores || 'Sin notas', 480),
        nuevo: recortar(notasNuevas || 'Sin notas', 480),
      });
    }
  }

  if (Object.keys(updatePayload).length === 0) {
    return { sesionActualizada: sesion, camposActualizados: [] };
  }

  const path = `${SESIONES_COL}/${id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, SESIONES_COL, id), updatePayload);

    const requiereActualizarPublica =
      'Fecha_sesión' in updatePayload || 'Zona' in updatePayload;
    if (requiereActualizarPublica) {
      let codigoFinal =
        next.Codigo_cita && esCodigoCitaValido(next.Codigo_cita)
          ? normalizarCodigoCita(next.Codigo_cita)
          : undefined;
      if (!codigoFinal) {
        const codigoSnap = await getDoc(
          doc(db, SESION_CODIGOS_COL, id),
        ).catch(() => null);
        const rawCodigo = codigoSnap?.exists()
          ? (codigoSnap.data() as { Codigo_cita?: string }).Codigo_cita
          : undefined;
        if (rawCodigo && esCodigoCitaValido(rawCodigo)) {
          codigoFinal = normalizarCodigoCita(rawCodigo);
        }
      }
      if (codigoFinal) {
        batch.set(
          doc(
            db,
            CITAS_PUBLICAS_COL,
            construirCitaLookupKey(id, codigoFinal),
          ),
          construirCitaPublicaDoc(next, codigoFinal),
        );
      }
    }

    const usuarioLogEmail =
      auth.currentUser?.emailVerified && auth.currentUser?.email
        ? recortar(auth.currentUser.email, BLUEPRINT_LIMITS.log.Usuario)
        : '';
    const motivoLimpio = recortar(
      motivo || 'Sincronización desde Google Calendar',
      BLUEPRINT_LIMITS.log.Motivo,
    );
    if (usuarioLogEmail) {
      cambiosLog.forEach((cambio, idx) => {
        const logId = generarSesionLogId(idx);
        batch.set(doc(db, LOGS_COL, logId), {
          Sesion_ID: id,
          Campo: recortar(cambio.campo, BLUEPRINT_LIMITS.log.Campo),
          Valor_anterior: recortar(
            cambio.anterior,
            BLUEPRINT_LIMITS.log.Valor_anterior,
          ),
          Valor_nuevo: recortar(
            cambio.nuevo,
            BLUEPRINT_LIMITS.log.Valor_nuevo,
          ),
          Usuario: usuarioLogEmail,
          Timestamp: serverTimestamp(),
          ...(motivoLimpio ? { Motivo: motivoLimpio } : {}),
        });
      });
    }

    await batch.commit();
    return {
      sesionActualizada: next,
      camposActualizados: cambiosLog.map((c) => c.campo),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- MULTI.1: Artistas y roles ---
function normalizarArtistaDoc(uid: string, raw: Record<string, unknown>): Artista {
  const rolRaw = String(raw.Rol ?? 'Artista');
  const rol: RolArtista = (ROLES_ARTISTA as readonly string[]).includes(rolRaw)
    ? (rolRaw as RolArtista)
    : 'Artista';
  const estadoRaw = String(raw.Estado ?? 'Inactivo');
  const estado: EstadoArtista = (ESTADOS_ARTISTA as readonly string[]).includes(estadoRaw)
    ? (estadoRaw as EstadoArtista)
    : 'Inactivo';
  const leerTs = (v: unknown) =>
    v instanceof Timestamp ? v.toDate().toISOString() : typeof v === 'string' ? v : '';
  return {
    UID: String(raw.UID ?? uid),
    Nombre: String(raw.Nombre ?? ''),
    Correo: normalizarCorreo(String(raw.Correo ?? '')),
    Rol: rol,
    Estado: estado,
    Creado_en: leerTs(raw.Creado_en),
    Actualizado_en: leerTs(raw.Actualizado_en),
  };
}

export function subscribeArtistas(
  onData: (artistas: Artista[]) => void,
  onError?: (error: Error) => void,
): () => void {
  const q = query(collection(db, ARTISTAS_COL), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => normalizarArtistaDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.Nombre.localeCompare(b.Nombre, 'es'));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ARTISTAS_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function obtenerArtistaPorUid(uid: string): Promise<Artista | null> {
  const limpio = recortar(uid, BLUEPRINT_LIMITS.artista.UID);
  if (!limpio || !BLUEPRINT_LIMITS.ID_PATTERN.test(limpio)) return null;
  try {
    const snap = await getDoc(doc(db, ARTISTAS_COL, limpio));
    if (!snap.exists()) return null;
    return normalizarArtistaDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch {
    return null;
  }
}

export async function guardarArtista(
  datos: {
    UID: string;
    Nombre: string;
    Correo: string;
    Teléfono?: string;
    Rol: RolArtista;
    Estado: EstadoArtista;
  },
  esEdicion: boolean,
): Promise<void> {
  assertStudioOwnerAuth();
  const uid = recortar(datos.UID, BLUEPRINT_LIMITS.artista.UID);
  const nombre = recortar(datos.Nombre, BLUEPRINT_LIMITS.artista.Nombre);
  const correo = normalizarCorreo(recortar(datos.Correo, BLUEPRINT_LIMITS.artista.Correo));
  const telefono = recortar(datos['Teléfono'], BLUEPRINT_LIMITS.artista['Teléfono']);
  const rol: RolArtista = (ROLES_ARTISTA as readonly string[]).includes(datos.Rol)
    ? datos.Rol
    : 'Artista';
  const estado: EstadoArtista = (ESTADOS_ARTISTA as readonly string[]).includes(
    datos.Estado,
  )
    ? datos.Estado
    : 'Activo';

  if (!uid || !BLUEPRINT_LIMITS.ID_PATTERN.test(uid)) {
    throw new Error('El UID debe contener solo letras, números, guiones o guión bajo.');
  }
  if (!nombre) {
    throw new Error('El nombre del artista es obligatorio.');
  }
  if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    throw new Error('Ingresa un correo electrónico válido.');
  }

  const ref = doc(db, ARTISTAS_COL, uid);
  const path = `${ARTISTAS_COL}/${uid}`;
  try {
    if (esEdicion) {
      await updateDoc(ref, {
        Nombre: nombre,
        Correo: correo,
        Teléfono: telefono ? telefono : deleteField(),
        Rol: rol,
        Estado: estado,
        Actualizado_en: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        UID: uid,
        Nombre: nombre,
        Correo: correo,
        ...(telefono ? { Teléfono: telefono } : {}),
        Rol: rol,
        Estado: estado,
        Creado_en: serverTimestamp(),
        Actualizado_en: serverTimestamp(),
      });
    }
    // Sincronizar también en accesos_autorizados/{correo}
    await guardarAccesoAutorizado({
      Correo: correo,
      Nombre: nombre,
      Teléfono: telefono,
      Rol: rol,
      Estado: estado,
      UID_vinculado: uid,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      esEdicion ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function eliminarArtista(uid: string): Promise<void> {
  assertStudioOwnerAuth();
  const limpio = recortar(uid, BLUEPRINT_LIMITS.artista.UID);
  if (!limpio || !BLUEPRINT_LIMITS.ID_PATTERN.test(limpio)) return;
  const path = `${ARTISTAS_COL}/${limpio}`;
  try {
    const snap = await getDoc(doc(db, ARTISTAS_COL, limpio));
    const correo = snap.exists()
      ? normalizarCorreo(String((snap.data() as Record<string, unknown>).Correo ?? ''))
      : '';
    await deleteDoc(doc(db, ARTISTAS_COL, limpio));
    if (correo) {
      await deleteDoc(doc(db, ACCESOS_AUTORIZADOS_COL, correo)).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Accesos pre-autorizados por correo electrónico verificado ---
const ACCESOS_AUTORIZADOS_COL = 'accesos_autorizados';

function normalizarAccesoAutorizadoDoc(
  id: string,
  raw: Record<string, unknown>,
): AccesoAutorizado {
  const rolRaw = String(raw.Rol ?? 'Artista');
  const rol: RolArtista = (ROLES_ARTISTA as readonly string[]).includes(rolRaw)
    ? (rolRaw as RolArtista)
    : 'Artista';
  const estadoRaw = String(raw.Estado ?? 'Activo');
  const estado: EstadoArtista = (ESTADOS_ARTISTA as readonly string[]).includes(
    estadoRaw,
  )
    ? (estadoRaw as EstadoArtista)
    : 'Activo';

  return {
    Correo: normalizarCorreo(String(raw.Correo ?? id)),
    Nombre: recortar(
      String(raw.Nombre ?? ''),
      BLUEPRINT_LIMITS.accesoAutorizado.Nombre,
    ),
    Teléfono: raw['Teléfono']
      ? recortar(
          String(raw['Teléfono']),
          BLUEPRINT_LIMITS.accesoAutorizado['Teléfono'],
        )
      : undefined,
    Rol: rol,
    Estado: estado,
    UID_vinculado: raw.UID_vinculado
      ? recortar(
          String(raw.UID_vinculado),
          BLUEPRINT_LIMITS.accesoAutorizado.UID_vinculado,
        )
      : undefined,
    Creado_en: timestampAIso(raw.Creado_en) || undefined,
    Actualizado_en: timestampAIso(raw.Actualizado_en) || undefined,
  };
}

export async function obtenerAccesoAutorizadoPorCorreo(
  correoRaw: string,
): Promise<AccesoAutorizado | null> {
  const correo = normalizarCorreo(
    recortar(correoRaw, BLUEPRINT_LIMITS.accesoAutorizado.Correo),
  );
  if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || correo.includes('/')) {
    return null;
  }
  try {
    const snap = await getDoc(doc(db, ACCESOS_AUTORIZADOS_COL, correo));
    if (!snap.exists()) return null;
    return normalizarAccesoAutorizadoDoc(
      snap.id,
      snap.data() as Record<string, unknown>,
    );
  } catch {
    return null;
  }
}

export async function vincularArtistaDesdeAccesoAutorizado(
  uidRaw: string,
  acceso: AccesoAutorizado,
): Promise<Artista | null> {
  const uid = recortar(uidRaw, BLUEPRINT_LIMITS.artista.UID);
  const correo = normalizarCorreo(acceso.Correo);
  if (!uid || !BLUEPRINT_LIMITS.ID_PATTERN.test(uid) || !correo) return null;
  if (acceso.Estado !== 'Activo') return null;

  const nombre =
    recortar(acceso.Nombre, BLUEPRINT_LIMITS.artista.Nombre) || 'Artista';
  const telefono = recortar(acceso['Teléfono'], BLUEPRINT_LIMITS.artista['Teléfono']);
  const ref = doc(db, ARTISTAS_COL, uid);

  await setDoc(ref, {
    UID: uid,
    Nombre: nombre,
    Correo: correo,
    ...(telefono ? { Teléfono: telefono } : {}),
    Rol: acceso.Rol,
    Estado: 'Activo',
    Creado_en: serverTimestamp(),
    Actualizado_en: serverTimestamp(),
  });

  return {
    UID: uid,
    Nombre: nombre,
    Correo: correo,
    ...(telefono ? { Teléfono: telefono } : {}),
    Rol: acceso.Rol,
    Estado: 'Activo',
  };
}

export function suscribirAccesosAutorizados(
  onData: (items: AccesoAutorizado[]) => void,
  onError?: (err: Error) => void,
): () => void {
  return onSnapshot(
    collection(db, ACCESOS_AUTORIZADOS_COL),
    (snap) => {
      const items = snap.docs
        .map((d) =>
          normalizarAccesoAutorizadoDoc(d.id, d.data() as Record<string, unknown>),
        )
        .sort((a, b) => a.Nombre.localeCompare(b.Nombre, 'es'));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ACCESOS_AUTORIZADOS_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function guardarAccesoAutorizado(datos: {
  Correo: string;
  Nombre: string;
  Teléfono?: string;
  Rol: RolArtista;
  Estado: EstadoArtista;
  UID_vinculado?: string;
}): Promise<void> {
  assertStudioOwnerAuth();
  const correo = normalizarCorreo(
    recortar(datos.Correo, BLUEPRINT_LIMITS.accesoAutorizado.Correo),
  );
  const nombre = recortar(datos.Nombre, BLUEPRINT_LIMITS.accesoAutorizado.Nombre);
  const telefono = recortar(
    datos['Teléfono'],
    BLUEPRINT_LIMITS.accesoAutorizado['Teléfono'],
  );
  const uidVinculado = recortar(
    datos.UID_vinculado,
    BLUEPRINT_LIMITS.accesoAutorizado.UID_vinculado,
  );
  const rol: RolArtista = (ROLES_ARTISTA as readonly string[]).includes(datos.Rol)
    ? datos.Rol
    : 'Artista';
  const estado: EstadoArtista = (ESTADOS_ARTISTA as readonly string[]).includes(
    datos.Estado,
  )
    ? datos.Estado
    : 'Activo';

  if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || correo.includes('/')) {
    throw new Error('Ingresa un correo electrónico válido.');
  }
  if (!nombre) {
    throw new Error('El nombre del miembro es obligatorio.');
  }

  const ref = doc(db, ACCESOS_AUTORIZADOS_COL, correo);
  const path = `${ACCESOS_AUTORIZADOS_COL}/${correo}`;
  try {
    const existente = await getDoc(ref);
    if (existente.exists()) {
      await updateDoc(ref, {
        Nombre: nombre,
        Teléfono: telefono ? telefono : deleteField(),
        Rol: rol,
        Estado: estado,
        ...(uidVinculado ? { UID_vinculado: uidVinculado } : {}),
        Actualizado_en: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        Correo: correo,
        Nombre: nombre,
        ...(telefono ? { Teléfono: telefono } : {}),
        Rol: rol,
        Estado: estado,
        ...(uidVinculado ? { UID_vinculado: uidVinculado } : {}),
        Creado_en: serverTimestamp(),
        Actualizado_en: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      path,
    );
  }
}

export async function eliminarAccesoAutorizado(correoRaw: string): Promise<void> {
  assertStudioOwnerAuth();
  const correo = normalizarCorreo(
    recortar(correoRaw, BLUEPRINT_LIMITS.accesoAutorizado.Correo),
  );
  if (!correo || correo.includes('/')) return;
  const path = `${ACCESOS_AUTORIZADOS_COL}/${correo}`;
  try {
    await deleteDoc(doc(db, ACCESOS_AUTORIZADOS_COL, correo));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- REM.1: Estado y envío/programación de recordatorios 48h ---
export interface EstadoNotificacionesServidor {
  sendgridConfigurado: boolean;
  whatsappConfigurado: boolean;
}

export async function obtenerEstadoNotificaciones(): Promise<EstadoNotificacionesServidor> {
  const user = auth.currentUser;
  if (!user) {
    return { sendgridConfigurado: false, whatsappConfigurado: false };
  }
  try {
    const token = await user.getIdToken();
    const res = await fetch('/api/notificaciones/estado', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      return { sendgridConfigurado: false, whatsappConfigurado: false };
    }
    const data = (await res.json()) as Partial<EstadoNotificacionesServidor>;
    return {
      sendgridConfigurado: Boolean(data.sendgridConfigurado),
      whatsappConfigurado: Boolean(data.whatsappConfigurado),
    };
  } catch {
    return { sendgridConfigurado: false, whatsappConfigurado: false };
  }
}

export function calcularFechaObjetivoRecordatorio48h(
  fechaSesion: string,
  horaSesion?: string,
): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2}))?/.exec(
    (fechaSesion ?? '').trim(),
  );
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const horaCampo = (horaSesion ?? '').trim();
  let hh = 10;
  let mm = 0;
  if (/^([01]\d|2[0-3]):[0-5]\d$/.test(horaCampo)) {
    hh = Number(horaCampo.slice(0, 2));
    mm = Number(horaCampo.slice(3, 5));
  } else if (match[4] !== undefined && match[5] !== undefined) {
    hh = Number(match[4]);
    mm = Number(match[5]);
  }
  const fechaCita = new Date(y, m - 1, d, hh, mm, 0, 0);
  if (Number.isNaN(fechaCita.getTime())) return null;
  return new Date(fechaCita.getTime() - 48 * 3600 * 1000);
}

export interface ResultadoRecordatorio48h {
  enviado: boolean;
  programado: boolean;
  motivo?: string;
  mensaje: string;
  estadoActualizado?: 'Pendiente' | 'Programado' | 'Enviado';
  paraIso?: string;
  enviadoAt?: string;
}

export async function enviarOProgramarRecordatorio48h(
  sesion: Sesion,
  opciones?: {
    nombreCliente?: string;
    enviarAhora?: boolean;
    soloSiNoEnviado?: boolean;
  },
): Promise<ResultadoRecordatorio48h> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return {
      enviado: false,
      programado: false,
      motivo: 'NO_AUTH',
      mensaje: 'Inicia sesión para gestionar recordatorios.',
    };
  }

  if (
    opciones?.soloSiNoEnviado &&
    (sesion.Recordatorio_48h_estado === 'Enviado' ||
      sesion.Recordatorio_48h_estado === 'Programado')
  ) {
    return {
      enviado: sesion.Recordatorio_48h_estado === 'Enviado',
      programado: sesion.Recordatorio_48h_estado === 'Programado',
      motivo: 'YA_PROCESADO',
      mensaje: 'El recordatorio 48h ya fue procesado para esta sesión.',
    };
  }

  const objetivo = calcularFechaObjetivoRecordatorio48h(
    sesion.Fecha_sesión,
    sesion.Hora_sesión,
  );
  const paraIso = objetivo ? objetivo.toISOString() : '';
  const sendAtUnix = objetivo ? Math.floor(objetivo.getTime() / 1000) : null;
  const enviarAhora = Boolean(opciones?.enviarAhora);

  if (!enviarAhora && objetivo && objetivo.getTime() <= Date.now()) {
    return {
      enviado: false,
      programado: false,
      motivo: 'CITA_PROXIMA_O_PASADA',
      mensaje: 'Faltan menos de 48h para la cita; puedes enviarlo manualmente si lo deseas.',
    };
  }

  const persistirEstado = async (
    estado: 'Pendiente' | 'Programado' | 'Enviado',
    enviadoAt = '',
  ) => {
    try {
      await updateDoc(doc(db, SESIONES_COL, sesion.ID_sesion), {
        Recordatorio_48h_estado: estado,
        Recordatorio_48h_para: paraIso.slice(0, BLUEPRINT_LIMITS.sesion.Recordatorio_48h_para),
        ...(enviadoAt
          ? {
              Recordatorio_48h_enviado_at: enviadoAt.slice(
                0,
                BLUEPRINT_LIMITS.sesion.Recordatorio_48h_enviado_at,
              ),
            }
          : {}),
      });
    } catch {
      // No interrumpir flujo principal si falla la marca de seguimiento
    }
  };

  try {
    const token = await user.getIdToken();
    const res = await fetch('/api/notificaciones/recordatorio-48h', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        toEmail: sesion.Correo_cliente,
        nombreCliente: opciones?.nombreCliente || sesion.Correo_cliente,
        fechaSesion: sesion.Fecha_sesión,
        horaSesion: sesion.Hora_sesión || '',
        zona: sesion.Zona,
        arquetipo: sesion.Arquetipo,
        enviarAhora,
        sendAtUnix,
      }),
    });

    const body = (await res.json().catch(() => ({}))) as {
      enviado?: boolean;
      programado?: boolean;
      motivo?: string;
      error?: string;
    };

    const ahoraIso = new Date().toISOString();

    if (res.ok && body.programado) {
      await persistirEstado('Programado', ahoraIso);
      return {
        enviado: false,
        programado: true,
        mensaje: 'Recordatorio 48h programado automáticamente en SendGrid.',
        estadoActualizado: 'Programado',
        paraIso,
        enviadoAt: ahoraIso,
      };
    }

    if (res.ok && body.enviado) {
      await persistirEstado('Enviado', ahoraIso);
      return {
        enviado: true,
        programado: false,
        mensaje: `Recordatorio enviado por correo a ${sesion.Correo_cliente}.`,
        estadoActualizado: 'Enviado',
        paraIso,
        enviadoAt: ahoraIso,
      };
    }

    await persistirEstado('Pendiente');

    if (body.motivo === 'SENDGRID_NOT_CONFIGURED') {
      return {
        enviado: false,
        programado: false,
        motivo: body.motivo,
        mensaje:
          'SendGrid no está configurado. Los recordatorios automáticos no se enviarán.',
        estadoActualizado: 'Pendiente',
        paraIso,
      };
    }

    if (body.motivo === 'FUERA_VENTANA_72H') {
      return {
        enviado: false,
        programado: false,
        motivo: body.motivo,
        mensaje:
          'Recordatorio 48h registrado como pendiente (SendGrid solo permite programar hasta 72h antes del envío).',
        estadoActualizado: 'Pendiente',
        paraIso,
      };
    }

    return {
      enviado: false,
      programado: false,
      motivo: body.motivo || 'ERROR',
      mensaje: body.error || 'No se pudo procesar el recordatorio 48h.',
      estadoActualizado: 'Pendiente',
      paraIso,
    };
  } catch {
    await persistirEstado('Pendiente');
    return {
      enviado: false,
      programado: false,
      motivo: 'NETWORK_ERROR',
      mensaje: 'Error de conexión al intentar programar el recordatorio.',
      estadoActualizado: 'Pendiente',
      paraIso,
    };
  }
}

// --- INV.1: Inventario y recetario ---
class ValidacionInventarioError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidacionInventarioError';
  }
}

function redondearInventario(valor: number): number {
  return Math.round(valor * 10000) / 10000;
}

function formatearCantidadInventarioTexto(valor: number): string {
  const redondeado = redondearInventario(valor);
  return Number.isInteger(redondeado) ? String(redondeado) : String(redondeado);
}

function leerTimestampIso(valor: unknown, fallback = ''): string {
  if (valor instanceof Timestamp) {
    return valor.toDate().toISOString();
  }
  if (typeof valor === 'string' && valor.trim()) {
    return valor;
  }
  return fallback;
}

function generarIdInventario(prefijo: 'ITM' | 'REC' | 'MOV' | 'PRV'): string {
  return `${prefijo}-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function normalizarItemInventario(
  id: string,
  raw: Record<string, unknown>,
): InventarioItem {
  const catRaw = String(raw['Categoría'] ?? 'Otro');
  const categoria: CategoriaItemInventario = (
    CATEGORIAS_ITEM_INVENTARIO as readonly string[]
  ).includes(catRaw)
    ? (catRaw as CategoriaItemInventario)
    : 'Otro';

  const unidadRaw = String(raw.Unidad ?? 'Unidad');
  const unidad: UnidadInventario = (
    UNIDADES_INVENTARIO as readonly string[]
  ).includes(unidadRaw)
    ? (unidadRaw as UnidadInventario)
    : 'Unidad';

  const stockActual = Number(raw.Stock_actual);
  const stockMinimo = Number(raw.Stock_minimo);
  const precioUnitario = Number(raw.Precio_unitario);

  const tipoRaw = String(raw.Tipo ?? 'Consumible');
  const tipo: TipoItemInventario = (
    TIPOS_ITEM_INVENTARIO as readonly string[]
  ).includes(tipoRaw)
    ? (tipoRaw as TipoItemInventario)
    : 'Consumible';

  return {
    ID_item: String(raw.ID_item ?? id),
    Nombre: String(raw.Nombre ?? ''),
    Categoría: categoria,
    Tipo: tipo,
    Unidad: unidad,
    Stock_actual: Number.isFinite(stockActual) ? redondearInventario(stockActual) : 0,
    Stock_minimo: Number.isFinite(stockMinimo) ? redondearInventario(stockMinimo) : 0,
    Precio_unitario: Number.isFinite(precioUnitario)
      ? redondearInventario(precioUnitario)
      : 0,
    Proveedor_ID: typeof raw.Proveedor_ID === 'string' ? raw.Proveedor_ID : '',
    Notas: typeof raw.Notas === 'string' ? raw.Notas : '',
    Fecha_actualizacion: leerTimestampIso(raw.Fecha_actualizacion),
  };
}

export function subscribeItemsInventario(
  onData: (items: InventarioItem[]) => void,
  onError?: (error: Error) => void,
): () => void {
  const q = query(collection(db, ITEMS_COL), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      const lista = snapshot.docs
        .map((d) =>
          normalizarItemInventario(d.id, d.data() as Record<string, unknown>),
        )
        .sort((a, b) => {
          const cmp = a.Nombre.localeCompare(b.Nombre, 'es', {
            sensitivity: 'base',
          });
          return cmp !== 0 ? cmp : a.ID_item.localeCompare(b.ID_item);
        });
      onData(lista);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ITEMS_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function guardarItemInventario(
  datos: {
    Nombre: string;
    Categoría: CategoriaItemInventario;
    Tipo?: TipoItemInventario;
    Unidad: UnidadInventario;
    Stock_actual: number;
    Stock_minimo: number;
    Precio_unitario: number;
    Proveedor_ID?: string;
    Notas?: string;
  },
  itemIdExistente?: string | null,
): Promise<InventarioItem> {
  assertPanelStaffAuth();
  const tipoFinal: TipoItemInventario =
    datos.Tipo && (TIPOS_ITEM_INVENTARIO as readonly string[]).includes(datos.Tipo)
      ? datos.Tipo
      : 'Consumible';
  const nombre = recortar(datos.Nombre, BLUEPRINT_LIMITS.inventarioItem.Nombre);
  if (!nombre) {
    throw new Error('Ingresa el nombre del ítem.');
  }
  if (
    !(CATEGORIAS_ITEM_INVENTARIO as readonly string[]).includes(datos['Categoría'])
  ) {
    throw new Error('Selecciona una categoría válida.');
  }
  if (!(UNIDADES_INVENTARIO as readonly string[]).includes(datos.Unidad)) {
    throw new Error('Selecciona una unidad válida.');
  }

  const maxCant = BLUEPRINT_LIMITS.inventarioItem.maxCantidad;
  const stockActual = redondearInventario(Number(datos.Stock_actual));
  const stockMinimo = redondearInventario(Number(datos.Stock_minimo));
  const precioUnitario = redondearInventario(Number(datos.Precio_unitario));

  if (!Number.isFinite(stockActual) || stockActual < 0 || stockActual > maxCant) {
    throw new Error('El stock actual debe ser un número mayor o igual a 0.');
  }
  if (!Number.isFinite(stockMinimo) || stockMinimo < 0 || stockMinimo > maxCant) {
    throw new Error('El stock mínimo debe ser un número mayor o igual a 0.');
  }
  if (
    !Number.isFinite(precioUnitario) ||
    precioUnitario < 0 ||
    precioUnitario > maxCant
  ) {
    throw new Error('El precio unitario debe ser un número mayor o igual a 0.');
  }

  const proveedorId = recortar(
    datos.Proveedor_ID,
    BLUEPRINT_LIMITS.inventarioItem.Proveedor_ID,
  );
  if (proveedorId && !BLUEPRINT_LIMITS.ID_PATTERN.test(proveedorId)) {
    throw new Error(
      'El código de proveedor solo puede contener letras, números, guiones y guion bajo.',
    );
  }
  const notas = recortar(datos.Notas, BLUEPRINT_LIMITS.inventarioItem.Notas);

  const existente = recortar(
    itemIdExistente,
    BLUEPRINT_LIMITS.inventarioItem.ID_item,
  );
  const ahoraIso = new Date().toISOString();

  if (existente) {
    if (!BLUEPRINT_LIMITS.ID_PATTERN.test(existente)) {
      throw new Error('ID de ítem inválido.');
    }
    const path = `${ITEMS_COL}/${existente}`;
    try {
      await updateDoc(doc(db, ITEMS_COL, existente), {
        Nombre: nombre,
        Categoría: datos['Categoría'],
        Tipo: tipoFinal,
        Unidad: datos.Unidad,
        Stock_actual: stockActual,
        Stock_minimo: stockMinimo,
        Precio_unitario: precioUnitario,
        Proveedor_ID: proveedorId ? proveedorId : deleteField(),
        ...(datos.Notas !== undefined
          ? { Notas: notas ? notas : deleteField() }
          : {}),
        Fecha_actualizacion: serverTimestamp(),
      });
      return {
        ID_item: existente,
        Nombre: nombre,
        Categoría: datos['Categoría'],
        Tipo: tipoFinal,
        Unidad: datos.Unidad,
        Stock_actual: stockActual,
        Stock_minimo: stockMinimo,
        Precio_unitario: precioUnitario,
        Proveedor_ID: proveedorId,
        Notas: notas,
        Fecha_actualizacion: ahoraIso,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const id = generarIdInventario('ITM');
  const path = `${ITEMS_COL}/${id}`;
  try {
    await setDoc(doc(db, ITEMS_COL, id), {
      ID_item: id,
      Nombre: nombre,
      Categoría: datos['Categoría'],
      Tipo: tipoFinal,
      Unidad: datos.Unidad,
      Stock_actual: stockActual,
      Stock_minimo: stockMinimo,
      Precio_unitario: precioUnitario,
      ...(proveedorId ? { Proveedor_ID: proveedorId } : {}),
      ...(notas ? { Notas: notas } : {}),
      Fecha_actualizacion: serverTimestamp(),
    });
    return {
      ID_item: id,
      Nombre: nombre,
      Categoría: datos['Categoría'],
      Tipo: tipoFinal,
      Unidad: datos.Unidad,
      Stock_actual: stockActual,
      Stock_minimo: stockMinimo,
      Precio_unitario: precioUnitario,
      Proveedor_ID: proveedorId,
      Notas: notas,
      Fecha_actualizacion: ahoraIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function eliminarItemInventario(itemId: string): Promise<void> {
  assertStudioOwnerAuth();
  const id = recortar(itemId, BLUEPRINT_LIMITS.inventarioItem.ID_item);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id)) return;
  const path = `${ITEMS_COL}/${id}`;
  try {
    await deleteDoc(doc(db, ITEMS_COL, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function normalizarRecetaInventario(
  id: string,
  raw: Record<string, unknown>,
): RecetaInventario {
  const unidadRaw = recortar(
    typeof raw.Unidad === 'string' ? raw.Unidad : 'Unidad',
    BLUEPRINT_LIMITS.receta.Unidad,
  );
  const unidad = unidadRaw || 'Unidad';
  const cantidad = Number(raw.Cantidad_necesaria);

  return {
    ID_receta: String(raw.ID_receta ?? id),
    Estilo: String(raw.Estilo ?? ''),
    Item_ID: String(raw.Item_ID ?? ''),
    Cantidad_necesaria: Number.isFinite(cantidad)
      ? redondearInventario(cantidad)
      : 0,
    Unidad: unidad,
  };
}

export async function obtenerItemsInventarioUnaVez(): Promise<InventarioItem[]> {
  assertPanelStaffAuth();
  try {
    const snapshot = await getDocs(query(collection(db, ITEMS_COL), limit(500)));
    return snapshot.docs
      .map((d) =>
        normalizarItemInventario(d.id, d.data() as Record<string, unknown>),
      )
      .sort((a, b) => {
        const cmp = a.Nombre.localeCompare(b.Nombre, 'es', {
          sensitivity: 'base',
        });
        return cmp !== 0 ? cmp : a.ID_item.localeCompare(b.ID_item);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ITEMS_COL);
  }
}

export async function obtenerRecetasInventarioUnaVez(): Promise<
  RecetaInventario[]
> {
  assertPanelStaffAuth();
  try {
    const snapshot = await getDocs(
      query(collection(db, RECETAS_COL), limit(500)),
    );
    return snapshot.docs
      .map((d) =>
        normalizarRecetaInventario(d.id, d.data() as Record<string, unknown>),
      )
      .sort((a, b) => {
        const cmp = a.Estilo.localeCompare(b.Estilo, 'es', {
          sensitivity: 'base',
        });
        return cmp !== 0 ? cmp : a.ID_receta.localeCompare(b.ID_receta);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, RECETAS_COL);
  }
}

export function subscribeRecetasInventario(
  onData: (recetas: RecetaInventario[]) => void,
  onError?: (error: Error) => void,
): () => void {
  const q = query(collection(db, RECETAS_COL), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      const lista = snapshot.docs
        .map((d) =>
          normalizarRecetaInventario(d.id, d.data() as Record<string, unknown>),
        )
        .sort((a, b) => {
          const cmp = a.Estilo.localeCompare(b.Estilo, 'es', {
            sensitivity: 'base',
          });
          return cmp !== 0 ? cmp : a.ID_receta.localeCompare(b.ID_receta);
        });
      onData(lista);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, RECETAS_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function guardarRecetaInventario(
  datos: {
    Estilo: string;
    Item_ID: string;
    Cantidad_necesaria: number;
    Unidad: string;
  },
  recetaIdExistente?: string | null,
): Promise<RecetaInventario> {
  assertPanelStaffAuth();
  const estilo = recortar(datos.Estilo, BLUEPRINT_LIMITS.receta.Estilo);
  if (!estilo) {
    throw new Error('Selecciona o escribe el estilo de la receta.');
  }
  const itemId = recortar(datos.Item_ID, BLUEPRINT_LIMITS.receta.Item_ID);
  if (!itemId || !BLUEPRINT_LIMITS.ID_PATTERN.test(itemId)) {
    throw new Error('Selecciona un ítem válido del inventario.');
  }
  const cantidad = redondearInventario(Number(datos.Cantidad_necesaria));
  if (
    !Number.isFinite(cantidad) ||
    cantidad <= 0 ||
    cantidad > BLUEPRINT_LIMITS.receta.maxCantidad
  ) {
    throw new Error('La cantidad necesaria debe ser un número mayor que 0.');
  }
  const unidad = recortar(datos.Unidad, BLUEPRINT_LIMITS.receta.Unidad);
  if (!unidad) {
    throw new Error('Ingresa o selecciona una unidad válida.');
  }

  const existente = recortar(
    recetaIdExistente,
    BLUEPRINT_LIMITS.receta.ID_receta,
  );
  if (existente) {
    if (!BLUEPRINT_LIMITS.ID_PATTERN.test(existente)) {
      throw new Error('ID de receta inválido.');
    }
    const path = `${RECETAS_COL}/${existente}`;
    try {
      await updateDoc(doc(db, RECETAS_COL, existente), {
        Estilo: estilo,
        Item_ID: itemId,
        Cantidad_necesaria: cantidad,
        Unidad: unidad,
      });
      return {
        ID_receta: existente,
        Estilo: estilo,
        Item_ID: itemId,
        Cantidad_necesaria: cantidad,
        Unidad: unidad,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const id = generarIdInventario('REC');
  const path = `${RECETAS_COL}/${id}`;
  try {
    await setDoc(doc(db, RECETAS_COL, id), {
      ID_receta: id,
      Estilo: estilo,
      Item_ID: itemId,
      Cantidad_necesaria: cantidad,
      Unidad: unidad,
    });
    return {
      ID_receta: id,
      Estilo: estilo,
      Item_ID: itemId,
      Cantidad_necesaria: cantidad,
      Unidad: unidad,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function eliminarRecetaInventario(recetaId: string): Promise<void> {
  assertStudioOwnerAuth();
  const id = recortar(recetaId, BLUEPRINT_LIMITS.receta.ID_receta);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id)) return;
  const path = `${RECETAS_COL}/${id}`;
  try {
    await deleteDoc(doc(db, RECETAS_COL, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function normalizarMovimientoInventario(
  id: string,
  raw: Record<string, unknown>,
  ahoraIsoFallback: string,
): { mov: MovimientoInventario; pendiente: boolean } {
  const tipoRaw = String(raw.Tipo ?? 'Ajuste');
  const tipo: TipoMovimientoInventario = (
    TIPOS_MOVIMIENTO_INVENTARIO as readonly string[]
  ).includes(tipoRaw)
    ? (tipoRaw as TipoMovimientoInventario)
    : 'Ajuste';
  const cantidad = Number(raw.Cantidad);
  const fechaResuelta = leerTimestampIso(raw.Fecha);
  const pendiente = !fechaResuelta;

  return {
    pendiente,
    mov: {
      ID_movimiento: String(raw.ID_movimiento ?? id),
      Item_ID: String(raw.Item_ID ?? ''),
      Tipo: tipo,
      Cantidad: Number.isFinite(cantidad) ? redondearInventario(cantidad) : 0,
      Fecha: fechaResuelta || ahoraIsoFallback,
      Motivo: String(raw.Motivo ?? ''),
      Sesion_ID: typeof raw.Sesion_ID === 'string' ? raw.Sesion_ID : '',
    },
  };
}

export async function obtenerMovimientosInventarioUnaVez(
  limite = 500,
): Promise<MovimientoInventario[]> {
  assertPanelStaffAuth();
  const maxDocs = Math.max(1, Math.min(1000, Math.floor(limite)));
  try {
    const snapshot = await getDocs(
      query(
        collection(db, MOVIMIENTOS_COL),
        orderBy('Fecha', 'desc'),
        limit(maxDocs),
      ),
    );
    const ahoraIso = new Date().toISOString();
    return snapshot.docs
      .map((d) =>
        normalizarMovimientoInventario(
          d.id,
          d.data() as Record<string, unknown>,
          ahoraIso,
        ),
      )
      .sort((a, b) => {
        if (a.pendiente !== b.pendiente) return a.pendiente ? -1 : 1;
        return b.mov.Fecha.localeCompare(a.mov.Fecha);
      })
      .map((entry) => entry.mov);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, MOVIMIENTOS_COL);
  }
}

export function subscribeMovimientosInventario(
  onData: (movimientos: MovimientoInventario[]) => void,
  onError?: (error: Error) => void,
): () => void {
  const q = query(
    collection(db, MOVIMIENTOS_COL),
    orderBy('Fecha', 'desc'),
    limit(300),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const ahoraIso = new Date().toISOString();
      const lista = snapshot.docs
        .map((d) =>
          normalizarMovimientoInventario(
            d.id,
            d.data() as Record<string, unknown>,
            ahoraIso,
          ),
        )
        .sort((a, b) => {
          if (a.pendiente !== b.pendiente) return a.pendiente ? -1 : 1;
          return b.mov.Fecha.localeCompare(a.mov.Fecha);
        })
        .map((entry) => entry.mov);
      onData(lista);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, MOVIMIENTOS_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function registrarMovimientoInventario(datos: {
  Item_ID: string;
  Tipo: TipoMovimientoInventario;
  Cantidad: number;
  Motivo: string;
  Sesion_ID?: string;
}): Promise<{ movimiento: MovimientoInventario; nuevoStock: number }> {
  assertPanelStaffAuth();
  const itemId = recortar(datos.Item_ID, BLUEPRINT_LIMITS.movimiento.Item_ID);
  if (!itemId || !BLUEPRINT_LIMITS.ID_PATTERN.test(itemId)) {
    throw new Error('Selecciona un ítem válido del inventario.');
  }
  if (!(TIPOS_MOVIMIENTO_INVENTARIO as readonly string[]).includes(datos.Tipo)) {
    throw new Error('Selecciona un tipo de movimiento válido.');
  }

  const maxCant = BLUEPRINT_LIMITS.movimiento.maxCantidad;
  const cantidad = redondearInventario(Number(datos.Cantidad));
  if (!Number.isFinite(cantidad) || cantidad > maxCant) {
    throw new Error('Ingresa una cantidad numérica válida.');
  }
  if (datos.Tipo === 'Ajuste') {
    if (cantidad < 0) {
      throw new Error('El nuevo stock total no puede ser negativo.');
    }
  } else if (cantidad <= 0) {
    throw new Error('La cantidad debe ser mayor que 0.');
  }

  const motivo = recortar(datos.Motivo, BLUEPRINT_LIMITS.movimiento.Motivo);
  if (!motivo) {
    throw new Error('Indica el motivo del movimiento.');
  }

  const sesionId = recortar(
    datos.Sesion_ID,
    BLUEPRINT_LIMITS.movimiento.Sesion_ID,
  );
  if (sesionId && !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) {
    throw new Error('La sesión seleccionada no es válida.');
  }

  const movId = generarIdInventario('MOV');
  const itemRef = doc(db, ITEMS_COL, itemId);
  const movRef = doc(db, MOVIMIENTOS_COL, movId);
  const path = `${MOVIMIENTOS_COL}/${movId}`;

  try {
    const nuevoStock = await runTransaction(db, async (tx) => {
      const itemSnap = await tx.get(itemRef);
      if (!itemSnap.exists()) {
        throw new ValidacionInventarioError(
          'El ítem seleccionado ya no existe en el inventario.',
        );
      }
      const itemData = itemSnap.data() as Record<string, unknown>;
      const stockActualRaw = Number(itemData.Stock_actual ?? 0);
      const stockActual = Number.isFinite(stockActualRaw) ? stockActualRaw : 0;
      const unidad = String(itemData.Unidad ?? '');

      let calculado = stockActual;
      if (datos.Tipo === 'Entrada') {
        calculado = redondearInventario(stockActual + cantidad);
        if (calculado > BLUEPRINT_LIMITS.inventarioItem.maxCantidad) {
          throw new ValidacionInventarioError(
            'El stock resultante supera el límite permitido.',
          );
        }
      } else if (datos.Tipo === 'Salida') {
        const diff = stockActual - cantidad;
        if (diff < -0.0001) {
          throw new ValidacionInventarioError(
            `Stock insuficiente (disponible: ${formatearCantidadInventarioTexto(stockActual)} ${unidad}).`,
          );
        }
        calculado = diff <= 0 ? 0 : redondearInventario(diff);
      } else {
        calculado = cantidad;
      }

      tx.update(itemRef, {
        Stock_actual: calculado,
        Fecha_actualizacion: serverTimestamp(),
      });
      tx.set(movRef, {
        ID_movimiento: movId,
        Item_ID: itemId,
        Tipo: datos.Tipo,
        Cantidad: cantidad,
        Fecha: serverTimestamp(),
        Motivo: motivo,
        ...(sesionId ? { Sesion_ID: sesionId } : {}),
      });
      return calculado;
    });

    return {
      nuevoStock,
      movimiento: {
        ID_movimiento: movId,
        Item_ID: itemId,
        Tipo: datos.Tipo,
        Cantidad: cantidad,
        Fecha: new Date().toISOString(),
        Motivo: motivo,
        Sesion_ID: sesionId,
      },
    };
  } catch (error) {
    if (error instanceof ValidacionInventarioError) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- INV.4: Proveedores ---
const PATRON_CORREO_PROVEEDOR = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizarProveedorInventario(
  id: string,
  raw: Record<string, unknown>,
): ProveedorInventario {
  return {
    ID_proveedor: String(raw.ID_proveedor ?? id),
    Nombre: String(raw.Nombre ?? ''),
    Contacto: String(raw.Contacto ?? ''),
    Teléfono: String(raw['Teléfono'] ?? ''),
    Correo: String(raw.Correo ?? ''),
    Dirección: typeof raw['Dirección'] === 'string' ? raw['Dirección'] : '',
    Notas: typeof raw.Notas === 'string' ? raw.Notas : '',
    Fecha_registro: leerTimestampIso(raw.Fecha_registro),
  };
}

export function subscribeProveedoresInventario(
  onData: (proveedores: ProveedorInventario[]) => void,
  onError?: (error: Error) => void,
): () => void {
  const q = query(collection(db, PROVEEDORES_COL), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      const lista = snapshot.docs
        .map((d) =>
          normalizarProveedorInventario(d.id, d.data() as Record<string, unknown>),
        )
        .sort((a, b) => {
          const cmp = a.Nombre.localeCompare(b.Nombre, 'es', {
            sensitivity: 'base',
          });
          return cmp !== 0 ? cmp : a.ID_proveedor.localeCompare(b.ID_proveedor);
        });
      onData(lista);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, PROVEEDORES_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function guardarProveedorInventario(
  datos: {
    Nombre: string;
    Contacto: string;
    Teléfono: string;
    Correo: string;
    Dirección?: string;
    Notas?: string;
  },
  proveedorIdExistente?: string | null,
): Promise<ProveedorInventario> {
  assertPanelStaffAuth();
  const nombre = recortar(datos.Nombre, BLUEPRINT_LIMITS.proveedor.Nombre);
  if (!nombre) {
    throw new Error('Ingresa el nombre del proveedor.');
  }
  const contacto = recortar(datos.Contacto, BLUEPRINT_LIMITS.proveedor.Contacto);
  const telefono = recortar(
    datos['Teléfono'],
    BLUEPRINT_LIMITS.proveedor['Teléfono'],
  );
  const correo = normalizarCorreo(
    recortar(datos.Correo, BLUEPRINT_LIMITS.proveedor.Correo),
  );
  if (correo && !PATRON_CORREO_PROVEEDOR.test(correo)) {
    throw new Error('Ingresa un correo electrónico válido (o déjalo vacío).');
  }
  const direccion = recortar(
    datos['Dirección'],
    BLUEPRINT_LIMITS.proveedor['Dirección'],
  );
  const notas = recortar(datos.Notas, BLUEPRINT_LIMITS.proveedor.Notas);

  const existente = recortar(
    proveedorIdExistente,
    BLUEPRINT_LIMITS.proveedor.ID_proveedor,
  );
  const ahoraIso = new Date().toISOString();

  if (existente) {
    if (!BLUEPRINT_LIMITS.ID_PATTERN.test(existente)) {
      throw new Error('ID de proveedor inválido.');
    }
    const path = `${PROVEEDORES_COL}/${existente}`;
    try {
      await updateDoc(doc(db, PROVEEDORES_COL, existente), {
        Nombre: nombre,
        Contacto: contacto,
        Teléfono: telefono,
        Correo: correo,
        Dirección: direccion ? direccion : deleteField(),
        Notas: notas ? notas : deleteField(),
      });
      return {
        ID_proveedor: existente,
        Nombre: nombre,
        Contacto: contacto,
        Teléfono: telefono,
        Correo: correo,
        Dirección: direccion,
        Notas: notas,
        Fecha_registro: ahoraIso,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const id = generarIdInventario('PRV');
  const path = `${PROVEEDORES_COL}/${id}`;
  try {
    await setDoc(doc(db, PROVEEDORES_COL, id), {
      ID_proveedor: id,
      Nombre: nombre,
      Contacto: contacto,
      Teléfono: telefono,
      Correo: correo,
      ...(direccion ? { Dirección: direccion } : {}),
      ...(notas ? { Notas: notas } : {}),
      Fecha_registro: serverTimestamp(),
    });
    return {
      ID_proveedor: id,
      Nombre: nombre,
      Contacto: contacto,
      Teléfono: telefono,
      Correo: correo,
      Dirección: direccion,
      Notas: notas,
      Fecha_registro: ahoraIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function eliminarProveedorInventario(
  proveedorId: string,
): Promise<void> {
  assertStudioOwnerAuth();
  const id = recortar(proveedorId, BLUEPRINT_LIMITS.proveedor.ID_proveedor);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id)) return;
  const path = `${PROVEEDORES_COL}/${id}`;
  try {
    await deleteDoc(doc(db, PROVEEDORES_COL, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- INV.5: Parámetros del estudio (documento único parametros/dinky) ---
function normalizarParametrosEstudio(
  raw: Record<string, unknown>,
): ParametrosEstudio {
  const lim = BLUEPRINT_LIMITS.parametros;
  const costoHora = Number(raw.Costo_hora);
  const margen = Number(raw.Margen_seguridad);
  const tasaBcv = Number(raw.Tasa_bcv);
  const horasSesion = Number(raw.Horas_sesion_estandar);
  const monedaRaw = String(raw.Moneda_base ?? PARAMETROS_ESTUDIO_INICIAL.Moneda_base);
  const moneda: MonedaBaseParametros = (
    MONEDAS_BASE_PARAMETROS as readonly string[]
  ).includes(monedaRaw)
    ? (monedaRaw as MonedaBaseParametros)
    : PARAMETROS_ESTUDIO_INICIAL.Moneda_base;

  const modoRaw = String(raw.Modo_sistema ?? '').trim();
  const modoSistema: ModoSistema | undefined = (
    MODOS_SISTEMA as readonly string[]
  ).includes(modoRaw)
    ? (modoRaw as ModoSistema)
    : undefined;
  const nombreEstudio = recortar(
    typeof raw.Nombre_estudio === 'string' ? raw.Nombre_estudio : '',
    lim.Nombre_estudio,
  );
  const cantidadArtistasRaw = raw.Cantidad_artistas;
  const cantidadArtistas =
    cantidadArtistasRaw === null || cantidadArtistasRaw === undefined || cantidadArtistasRaw === ''
      ? null
      : Number.isFinite(Number(cantidadArtistasRaw)) && Number(cantidadArtistasRaw) >= 1
        ? Math.min(lim.maxCantidadArtistas, Math.round(Number(cantidadArtistasRaw)))
        : null;

  const modeloNegocioRaw = String(raw.Modelo_negocio ?? '').trim();
  const modeloNegocio: ModeloNegocio = (
    MODELOS_NEGOCIO as readonly string[]
  ).includes(modeloNegocioRaw)
    ? (modeloNegocioRaw as ModeloNegocio)
    : (PARAMETROS_ESTUDIO_INICIAL.Modelo_negocio ?? 'independiente');

  const tipoMaquinaRaw = String(raw.Tipo_maquina ?? '').trim();
  const tipoMaquina: TipoMaquina = (
    TIPOS_MAQUINA as readonly string[]
  ).includes(tipoMaquinaRaw)
    ? (tipoMaquinaRaw as TipoMaquina)
    : (PARAMETROS_ESTUDIO_INICIAL.Tipo_maquina ?? 'rotativa');

  const alquilerEspacioRaw = String(raw.Alquiler_espacio ?? '').trim();
  const alquilerEspacio: AlquilerEspacioTipo = (
    ALQUILER_ESPACIO_OPCIONES as readonly string[]
  ).includes(alquilerEspacioRaw)
    ? (alquilerEspacioRaw as AlquilerEspacioTipo)
    : (PARAMETROS_ESTUDIO_INICIAL.Alquiler_espacio ?? 'no');

  const alquilerMontoRaw = Number(raw.Alquiler_monto);
  const margenGananciaRaw = Number(raw.Margen_ganancia_estandar);
  const reinversionRaw = Number(raw.Reinversion_materiales);

  return {
    Costo_hora:
      Number.isFinite(costoHora) && costoHora >= 0
        ? redondearInventario(Math.min(costoHora, lim.maxCostoHora))
        : PARAMETROS_ESTUDIO_INICIAL.Costo_hora,
    Margen_seguridad:
      Number.isFinite(margen) && margen >= 0
        ? redondearInventario(Math.min(margen, lim.maxMargenSeguridad))
        : PARAMETROS_ESTUDIO_INICIAL.Margen_seguridad,
    Moneda_base: moneda,
    Tasa_bcv:
      Number.isFinite(tasaBcv) && tasaBcv >= 0
        ? redondearInventario(Math.min(tasaBcv, lim.maxTasaBcv))
        : PARAMETROS_ESTUDIO_INICIAL.Tasa_bcv,
    Horas_sesion_estandar:
      Number.isFinite(horasSesion) && horasSesion > 0
        ? redondearInventario(Math.min(horasSesion, lim.maxHorasSesion))
        : PARAMETROS_ESTUDIO_INICIAL.Horas_sesion_estandar,
    Notas: recortar(
      typeof raw.Notas === 'string' ? raw.Notas : '',
      lim.Notas,
    ),
    ...(modoSistema ? { Modo_sistema: modoSistema } : {}),
    ...(nombreEstudio ? { Nombre_estudio: nombreEstudio } : {}),
    Cantidad_artistas: cantidadArtistas,
    Codigo_pais:
      recortar(
        typeof raw.Codigo_pais === 'string' ? raw.Codigo_pais.toUpperCase() : '',
        lim.Codigo_pais,
      ) || CODIGO_PAIS_POR_DEFECTO,
    Modelo_negocio: modeloNegocio,
    Tipo_maquina: tipoMaquina,
    Alquiler_espacio: alquilerEspacio,
    Alquiler_monto:
      Number.isFinite(alquilerMontoRaw) && alquilerMontoRaw >= 0
        ? redondearInventario(Math.min(alquilerMontoRaw, lim.maxAlquilerMonto))
        : (PARAMETROS_ESTUDIO_INICIAL.Alquiler_monto ?? 0),
    Margen_ganancia_estandar:
      Number.isFinite(margenGananciaRaw) && margenGananciaRaw >= 0
        ? redondearInventario(Math.min(margenGananciaRaw, lim.maxMargenGanancia))
        : (PARAMETROS_ESTUDIO_INICIAL.Margen_ganancia_estandar ?? 30),
    Reinversion_materiales:
      Number.isFinite(reinversionRaw) && reinversionRaw >= 0
        ? redondearInventario(Math.min(reinversionRaw, lim.maxReinversionMateriales))
        : (PARAMETROS_ESTUDIO_INICIAL.Reinversion_materiales ?? 15),
    Actualizado_en: leerTimestampIso(raw.Actualizado_en, ''),
    Actualizado_por: recortar(
      typeof raw.Actualizado_por === 'string' ? raw.Actualizado_por : '',
      lim.Actualizado_por,
    ),
  };
}

export async function obtenerParametrosEstudio(): Promise<{
  parametros: ParametrosEstudio;
  existeEnDb: boolean;
}> {
  assertPanelStaffAuth();
  try {
    const snap = await getDoc(PARAMETROS_DOC);
    if (!snap.exists()) {
      return {
        parametros: { ...PARAMETROS_ESTUDIO_INICIAL },
        existeEnDb: false,
      };
    }
    return {
      parametros: normalizarParametrosEstudio(
        snap.data() as Record<string, unknown>,
      ),
      existeEnDb: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'parametros/dinky');
  }
}

export async function guardarParametrosEstudio(datos: {
  Costo_hora: number;
  Margen_seguridad: number;
  Moneda_base: MonedaBaseParametros;
  Tasa_bcv: number;
  Horas_sesion_estandar: number;
  Notas?: string;
  Modo_sistema?: ModoSistema;
  Nombre_estudio?: string;
  Cantidad_artistas?: number | null;
  Codigo_pais?: string;
  Modelo_negocio?: ModeloNegocio;
  Tipo_maquina?: TipoMaquina;
  Alquiler_espacio?: AlquilerEspacioTipo;
  Alquiler_monto?: number;
  Margen_ganancia_estandar?: number;
  Reinversion_materiales?: number;
}): Promise<ParametrosEstudio> {
  assertPanelStaffAuth();
  const lim = BLUEPRINT_LIMITS.parametros;

  const costoHora = redondearInventario(Number(datos.Costo_hora));
  if (!Number.isFinite(costoHora) || costoHora < 0 || costoHora > lim.maxCostoHora) {
    throw new ValidacionInventarioError(
      `El costo por hora debe ser un número entre 0 y ${lim.maxCostoHora.toLocaleString('es-VE')}.`,
    );
  }

  const margenSeguridad = redondearInventario(Number(datos.Margen_seguridad));
  if (
    !Number.isFinite(margenSeguridad) ||
    margenSeguridad < 0 ||
    margenSeguridad > lim.maxMargenSeguridad
  ) {
    throw new ValidacionInventarioError(
      `El margen de seguridad debe estar entre 0% y ${lim.maxMargenSeguridad}%.`,
    );
  }

  const monedaBase = String(datos.Moneda_base ?? '').trim();
  if (!(MONEDAS_BASE_PARAMETROS as readonly string[]).includes(monedaBase)) {
    throw new ValidacionInventarioError('Selecciona una moneda base válida.');
  }

  const tasaBcv = redondearInventario(Number(datos.Tasa_bcv));
  if (!Number.isFinite(tasaBcv) || tasaBcv < 0 || tasaBcv > lim.maxTasaBcv) {
    throw new ValidacionInventarioError(
      `La tasa BCV debe ser un número entre 0 y ${lim.maxTasaBcv.toLocaleString('es-VE')}.`,
    );
  }

  const horasSesion = redondearInventario(Number(datos.Horas_sesion_estandar));
  if (
    !Number.isFinite(horasSesion) ||
    horasSesion <= 0 ||
    horasSesion > lim.maxHorasSesion
  ) {
    throw new ValidacionInventarioError(
      `Las horas por sesión estándar deben ser mayores a 0 y como máximo ${lim.maxHorasSesion}.`,
    );
  }

  const notas = recortar(datos.Notas, lim.Notas);
  const correoEditor = recortar(
    normalizarCorreo(auth.currentUser?.email ?? ''),
    lim.Actualizado_por,
  );
  const ahoraIso = new Date().toISOString();

  // Preservar campos opcionales si no vienen explícitamente en el guardado.
  let existente: ParametrosEstudio | null = null;
  if (
    datos.Modo_sistema === undefined ||
    datos.Nombre_estudio === undefined ||
    datos.Cantidad_artistas === undefined ||
    datos.Codigo_pais === undefined ||
    datos.Modelo_negocio === undefined ||
    datos.Tipo_maquina === undefined ||
    datos.Alquiler_espacio === undefined ||
    datos.Alquiler_monto === undefined ||
    datos.Margen_ganancia_estandar === undefined ||
    datos.Reinversion_materiales === undefined
  ) {
    const snap = await getDoc(PARAMETROS_DOC).catch(() => null);
    if (snap?.exists()) {
      existente = normalizarParametrosEstudio(snap.data() as Record<string, unknown>);
    }
  }

  const modoFinal =
    datos.Modo_sistema !== undefined
      ? datos.Modo_sistema
      : existente?.Modo_sistema;
  const nombreEstudioFinal =
    datos.Nombre_estudio !== undefined
      ? recortar(datos.Nombre_estudio, lim.Nombre_estudio)
      : (existente?.Nombre_estudio ?? '');
  const cantidadArtistasFinalRaw =
    datos.Cantidad_artistas !== undefined
      ? datos.Cantidad_artistas
      : (existente?.Cantidad_artistas ?? null);
  const cantidadArtistasFinal =
    cantidadArtistasFinalRaw !== null &&
    Number.isFinite(Number(cantidadArtistasFinalRaw)) &&
    Number(cantidadArtistasFinalRaw) >= 1
      ? Math.min(lim.maxCantidadArtistas, Math.round(Number(cantidadArtistasFinalRaw)))
      : null;
  const codigoPaisFinal =
    recortar(
      (datos.Codigo_pais ?? existente?.Codigo_pais ?? CODIGO_PAIS_POR_DEFECTO).toUpperCase(),
      lim.Codigo_pais,
    ) || CODIGO_PAIS_POR_DEFECTO;

  const modeloNegocioFinal: ModeloNegocio =
    datos.Modelo_negocio ?? existente?.Modelo_negocio ?? 'independiente';
  if (!(MODELOS_NEGOCIO as readonly string[]).includes(modeloNegocioFinal)) {
    throw new ValidacionInventarioError('Selecciona un modelo de negocio válido.');
  }

  const tipoMaquinaFinal: TipoMaquina =
    datos.Tipo_maquina ?? existente?.Tipo_maquina ?? 'rotativa';
  if (!(TIPOS_MAQUINA as readonly string[]).includes(tipoMaquinaFinal)) {
    throw new ValidacionInventarioError('Selecciona un tipo de máquina válido.');
  }

  const alquilerEspacioFinal: AlquilerEspacioTipo =
    datos.Alquiler_espacio ?? existente?.Alquiler_espacio ?? 'no';
  if (!(ALQUILER_ESPACIO_OPCIONES as readonly string[]).includes(alquilerEspacioFinal)) {
    throw new ValidacionInventarioError('Selecciona una modalidad de alquiler válida.');
  }

  const alquilerMontoFinal = redondearInventario(
    Number(datos.Alquiler_monto ?? existente?.Alquiler_monto ?? 0),
  );
  if (
    !Number.isFinite(alquilerMontoFinal) ||
    alquilerMontoFinal < 0 ||
    alquilerMontoFinal > lim.maxAlquilerMonto
  ) {
    throw new ValidacionInventarioError(
      `El monto de alquiler debe estar entre 0 y ${lim.maxAlquilerMonto.toLocaleString('es-VE')}.`,
    );
  }

  const margenGananciaFinal = redondearInventario(
    Number(
      datos.Margen_ganancia_estandar ??
        existente?.Margen_ganancia_estandar ??
        PARAMETROS_ESTUDIO_INICIAL.Margen_ganancia_estandar ??
        30,
    ),
  );
  if (
    !Number.isFinite(margenGananciaFinal) ||
    margenGananciaFinal < 0 ||
    margenGananciaFinal > lim.maxMargenGanancia
  ) {
    throw new ValidacionInventarioError(
      `El margen de ganancia estándar debe estar entre 0% y ${lim.maxMargenGanancia}%.`,
    );
  }

  const reinversionFinal = redondearInventario(
    Number(
      datos.Reinversion_materiales ??
        existente?.Reinversion_materiales ??
        PARAMETROS_ESTUDIO_INICIAL.Reinversion_materiales ??
        15,
    ),
  );
  if (
    !Number.isFinite(reinversionFinal) ||
    reinversionFinal < 0 ||
    reinversionFinal > lim.maxReinversionMateriales
  ) {
    throw new ValidacionInventarioError(
      `La reinversión de materiales debe estar entre 0% y ${lim.maxReinversionMateriales}%.`,
    );
  }

  try {
    await setDoc(PARAMETROS_DOC, {
      Costo_hora: costoHora,
      Margen_seguridad: margenSeguridad,
      Moneda_base: monedaBase as MonedaBaseParametros,
      Tasa_bcv: tasaBcv,
      Horas_sesion_estandar: horasSesion,
      ...(notas ? { Notas: notas } : {}),
      ...(modoFinal ? { Modo_sistema: modoFinal } : {}),
      ...(nombreEstudioFinal ? { Nombre_estudio: nombreEstudioFinal } : {}),
      ...(cantidadArtistasFinal !== null
        ? { Cantidad_artistas: cantidadArtistasFinal }
        : {}),
      Codigo_pais: codigoPaisFinal,
      Modelo_negocio: modeloNegocioFinal,
      Tipo_maquina: tipoMaquinaFinal,
      Alquiler_espacio: alquilerEspacioFinal,
      Alquiler_monto: alquilerMontoFinal,
      Margen_ganancia_estandar: margenGananciaFinal,
      Reinversion_materiales: reinversionFinal,
      Actualizado_en: serverTimestamp(),
      ...(correoEditor ? { Actualizado_por: correoEditor } : {}),
    });

    // Sincronizar únicamente la tasa BCV numérica pública con el catálogo de servicios
    void sincronizarTasaBcvPublicaServicios(tasaBcv);

    return {
      Costo_hora: costoHora,
      Margen_seguridad: margenSeguridad,
      Moneda_base: monedaBase as MonedaBaseParametros,
      Tasa_bcv: tasaBcv,
      Horas_sesion_estandar: horasSesion,
      Notas: notas,
      ...(modoFinal ? { Modo_sistema: modoFinal } : {}),
      ...(nombreEstudioFinal ? { Nombre_estudio: nombreEstudioFinal } : {}),
      Cantidad_artistas: cantidadArtistasFinal,
      Codigo_pais: codigoPaisFinal,
      Modelo_negocio: modeloNegocioFinal,
      Tipo_maquina: tipoMaquinaFinal,
      Alquiler_espacio: alquilerEspacioFinal,
      Alquiler_monto: alquilerMontoFinal,
      Margen_ganancia_estandar: margenGananciaFinal,
      Reinversion_materiales: reinversionFinal,
      Actualizado_en: ahoraIso,
      Actualizado_por: correoEditor,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'parametros/dinky');
  }
}

// --- INV.8: Conectar inventario con sesiones (descuento automático al finalizar) ---
export const MOTIVO_SALIDA_SESION_FINALIZADA = 'Sesión finalizada';

export interface ItemDescontadoSesion {
  itemId: string;
  nombre: string;
  cantidad: number;
  unidad: string;
  nuevoStock: number;
  movimientoId: string;
  unidadesDistintas: boolean;
}

export interface ItemStockInsuficienteSesion {
  itemId: string;
  nombre: string;
  cantidadNecesaria: number;
  stockActual: number;
  faltan: number;
  unidad: string;
  mensaje: string;
}

export interface ResultadoDescuentoInventarioSesion {
  estado:
    | 'completado'
    | 'parcial'
    | 'sin_descuento'
    | 'sin_receta'
    | 'ya_descontado'
    | 'error';
  estilo: string;
  descontados: ItemDescontadoSesion[];
  insuficientes: ItemStockInsuficienteSesion[];
  errores: string[];
  mensajeSinReceta?: string;
}

function formatearNumeroAvisoInventario(valor: number): string {
  return redondearInventario(valor).toLocaleString('es-VE', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  });
}

export async function obtenerMovimientosPorSesion(
  sesionId: string,
): Promise<MovimientoInventario[]> {
  assertPanelStaffAuth();
  const id = recortar(sesionId, BLUEPRINT_LIMITS.movimiento.Sesion_ID);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id)) return [];
  try {
    const snapshot = await getDocs(
      query(
        collection(db, MOVIMIENTOS_COL),
        where('Sesion_ID', '==', id),
        limit(100),
      ),
    );
    const ahoraIso = new Date().toISOString();
    return snapshot.docs
      .map((d) =>
        normalizarMovimientoInventario(
          d.id,
          d.data() as Record<string, unknown>,
          ahoraIso,
        ),
      )
      .sort((a, b) => {
        if (a.pendiente !== b.pendiente) return a.pendiente ? -1 : 1;
        return b.mov.Fecha.localeCompare(a.mov.Fecha);
      })
      .map((entry) => entry.mov);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, MOVIMIENTOS_COL);
  }
}

export async function descontarInventarioPorSesionFinalizada(params: {
  sesionId: string;
  estilo: string;
}): Promise<ResultadoDescuentoInventarioSesion> {
  assertPanelStaffAuth();
  const sesionId = recortar(
    params.sesionId,
    BLUEPRINT_LIMITS.movimiento.Sesion_ID,
  );
  const estiloLimpio = (params.estilo ?? '').trim();

  if (!sesionId || !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) {
    return {
      estado: 'error',
      estilo: estiloLimpio,
      descontados: [],
      insuficientes: [],
      errores: ['Identificador de sesión inválido para descontar inventario.'],
    };
  }

  const existentes = await obtenerMovimientosPorSesion(sesionId);
  const motivoNormalizado = MOTIVO_SALIDA_SESION_FINALIZADA.toLowerCase();
  const yaDescontado = existentes.some(
    (m) =>
      m.Tipo === 'Salida' &&
      m.Motivo.trim().toLowerCase() === motivoNormalizado,
  );
  if (yaDescontado) {
    return {
      estado: 'ya_descontado',
      estilo: estiloLimpio,
      descontados: [],
      insuficientes: [],
      errores: [],
    };
  }

  if (!estiloLimpio) {
    return {
      estado: 'sin_receta',
      estilo: '',
      descontados: [],
      insuficientes: [],
      errores: [],
      mensajeSinReceta:
        'Este estilo no tiene receta definida. No se descontó material.',
    };
  }

  const claveEstilo = estiloLimpio.toLocaleLowerCase('es');
  const todasRecetas = await obtenerRecetasInventarioUnaVez();
  const recetasEstilo = todasRecetas.filter(
    (r) =>
      r.Estilo.trim().toLocaleLowerCase('es') === claveEstilo &&
      Number.isFinite(r.Cantidad_necesaria) &&
      r.Cantidad_necesaria > 0,
  );

  if (recetasEstilo.length === 0) {
    return {
      estado: 'sin_receta',
      estilo: estiloLimpio,
      descontados: [],
      insuficientes: [],
      errores: [],
      mensajeSinReceta:
        'Este estilo no tiene receta definida. No se descontó material.',
    };
  }

  // Agregar si la receta repite el mismo Item_ID para ejecutar 1 transacción atómica por ítem
  const agrupados = new Map<
    string,
    { itemId: string; cantidadNecesaria: number; unidadesReceta: Set<string> }
  >();
  for (const rec of recetasEstilo) {
    const itemId = recortar(rec.Item_ID, BLUEPRINT_LIMITS.movimiento.Item_ID);
    if (!itemId || !BLUEPRINT_LIMITS.ID_PATTERN.test(itemId)) continue;
    const prev = agrupados.get(itemId);
    if (prev) {
      prev.cantidadNecesaria = redondearInventario(
        prev.cantidadNecesaria + rec.Cantidad_necesaria,
      );
      prev.unidadesReceta.add(rec.Unidad);
    } else {
      agrupados.set(itemId, {
        itemId,
        cantidadNecesaria: redondearInventario(rec.Cantidad_necesaria),
        unidadesReceta: new Set([rec.Unidad]),
      });
    }
  }

  const descontados: ItemDescontadoSesion[] = [];
  const insuficientes: ItemStockInsuficienteSesion[] = [];
  const errores: string[] = [];
  const maxCant = BLUEPRINT_LIMITS.movimiento.maxCantidad;

  let idx = 0;
  for (const entry of agrupados.values()) {
    idx += 1;
    if (entry.cantidadNecesaria <= 0 || entry.cantidadNecesaria > maxCant) {
      errores.push(
        `Cantidad inválida en la receta para el ítem ${entry.itemId}; no se descontó.`,
      );
      continue;
    }

    const movId = `${generarIdInventario('MOV')}-${idx}`;
    const itemRef = doc(db, ITEMS_COL, entry.itemId);
    const movRef = doc(db, MOVIMIENTOS_COL, movId);

    try {
      const txRes = await runTransaction(db, async (tx) => {
        const itemSnap = await tx.get(itemRef);
        if (!itemSnap.exists()) {
          return { tipo: 'no_existe' as const };
        }
        const raw = itemSnap.data() as Record<string, unknown>;
        // INV.9: Los ítems de tipo "Equipo" no se descuentan por sesión.
        if (String(raw.Tipo ?? 'Consumible') === 'Equipo') {
          return { tipo: 'equipo' as const };
        }
        const nombre = String(raw.Nombre ?? entry.itemId);
        const unidadStock = String(raw.Unidad ?? '');
        const stockRaw = Number(raw.Stock_actual ?? 0);
        const stockActual = Number.isFinite(stockRaw)
          ? redondearInventario(Math.max(0, stockRaw))
          : 0;

        const diff = stockActual - entry.cantidadNecesaria;
        if (diff < -0.0001) {
          const faltan = redondearInventario(
            entry.cantidadNecesaria - stockActual,
          );
          return {
            tipo: 'insuficiente' as const,
            nombre,
            unidadStock,
            stockActual,
            faltan,
          };
        }

        const nuevoStock = diff <= 0 ? 0 : redondearInventario(diff);
        tx.update(itemRef, {
          Stock_actual: nuevoStock,
          Fecha_actualizacion: serverTimestamp(),
        });
        tx.set(movRef, {
          ID_movimiento: movId,
          Item_ID: entry.itemId,
          Tipo: 'Salida',
          Cantidad: entry.cantidadNecesaria,
          Fecha: serverTimestamp(),
          Motivo: MOTIVO_SALIDA_SESION_FINALIZADA,
          Sesion_ID: sesionId,
        });
        return {
          tipo: 'ok' as const,
          nombre,
          unidadStock,
          nuevoStock,
        };
      });

      if (txRes.tipo === 'no_existe') {
        errores.push(
          `El ítem de la receta (${entry.itemId}) ya no existe en el inventario; no se descontó.`,
        );
      } else if (txRes.tipo === 'equipo') {
        // INV.9: Equipos no se descuentan por sesión
        continue;
      } else if (txRes.tipo === 'insuficiente') {
        insuficientes.push({
          itemId: entry.itemId,
          nombre: txRes.nombre,
          cantidadNecesaria: entry.cantidadNecesaria,
          stockActual: txRes.stockActual,
          faltan: txRes.faltan,
          unidad: txRes.unidadStock,
          mensaje: `Stock insuficiente de ${txRes.nombre}. Faltan ${formatearNumeroAvisoInventario(txRes.faltan)} unidades.`,
        });
      } else {
        const unidadesDistintas = Array.from(entry.unidadesReceta).some(
          (u) => Boolean(txRes.unidadStock) && u !== txRes.unidadStock,
        );
        descontados.push({
          itemId: entry.itemId,
          nombre: txRes.nombre,
          cantidad: entry.cantidadNecesaria,
          unidad: txRes.unidadStock,
          nuevoStock: txRes.nuevoStock,
          movimientoId: movId,
          unidadesDistintas,
        });
      }
    } catch (err) {
      const detalle =
        err instanceof Error && err.message
          ? err.message
          : 'error al actualizar Firestore';
      errores.push(
        `No se pudo descontar el ítem ${entry.itemId}: ${detalle}.`,
      );
    }
  }

  let estado: ResultadoDescuentoInventarioSesion['estado'] = 'completado';
  if (descontados.length === 0) {
    estado = 'sin_descuento';
  } else if (insuficientes.length > 0 || errores.length > 0) {
    estado = 'parcial';
  }

  return {
    estado,
    estilo: estiloLimpio,
    descontados,
    insuficientes,
    errores,
  };
}

// --- TUT.5: Progreso del manual de procedimiento sincronizado en Firestore ---

function sanitizarPasosManual(pasos: string[]): string[] {
  const lim = BLUEPRINT_LIMITS.manualProgreso;
  const unicos = new Set<string>();
  for (const raw of pasos) {
    const limpio = raw.trim().slice(0, lim.pasoKey);
    if (!limpio || !lim.PASO_KEY_PATTERN.test(limpio)) continue;
    unicos.add(limpio);
    if (unicos.size >= lim.maxPasos) break;
  }
  return Array.from(unicos).sort();
}

export function suscribirProgresoManual(
  alcanceIdRaw: string | null | undefined,
  onData: (pasosHechos: string[]) => void,
  onError?: (error: Error) => void,
): () => void {
  const alcanceId = (alcanceIdRaw ?? '').trim() || 'general';
  if (!auth.currentUser || !BLUEPRINT_LIMITS.ID_PATTERN.test(alcanceId)) {
    onData([]);
    return () => {};
  }
  const path = `${MANUAL_PROGRESO_COL}/${alcanceId}`;
  const docRef = doc(db, MANUAL_PROGRESO_COL, alcanceId);
  return onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) {
        onData([]);
        return;
      }
      const data = snap.data() as { Pasos_hechos?: unknown };
      const rawLista = Array.isArray(data.Pasos_hechos)
        ? data.Pasos_hechos.filter((x): x is string => typeof x === 'string')
        : [];
      onData(sanitizarPasosManual(rawLista));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function guardarProgresoManual(
  alcanceIdRaw: string | null | undefined,
  pasosHechos: string[],
): Promise<void> {
  const user = auth.currentUser;
  const correo = normalizarCorreo(user?.email ?? '');
  if (!user || !correo) {
    throw new Error('Inicia sesión para guardar el progreso del manual.');
  }
  const alcanceId = (alcanceIdRaw ?? '').trim() || 'general';
  if (!BLUEPRINT_LIMITS.ID_PATTERN.test(alcanceId)) {
    throw new Error('Identificador de sesión inválido para el progreso del manual.');
  }
  const pasosLimpios = sanitizarPasosManual(pasosHechos);
  const path = `${MANUAL_PROGRESO_COL}/${alcanceId}`;
  try {
    await setDoc(doc(db, MANUAL_PROGRESO_COL, alcanceId), {
      Alcance_ID: alcanceId,
      Pasos_hechos: pasosLimpios,
      Actualizado_en: serverTimestamp(),
      Actualizado_por: recortar(correo, BLUEPRINT_LIMITS.manualProgreso.Actualizado_por),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- PEND.1: Respuestas Sí/No de recordatorios sincronizadas en Firestore ---

export type RespuestaSiNoValor = '' | 'si' | 'no';

export interface RespuestasSiNoSesion {
  ritual: RespuestaSiNoValor;
  verbalizacion: RespuestaSiNoValor;
  bloques_v: RespuestaSiNoValor;
  presupuesto: RespuestaSiNoValor;
  estado: RespuestaSiNoValor;
}

function normalizarRespuestaSiNo(val: unknown): RespuestaSiNoValor {
  return val === 'si' || val === 'no' ? val : '';
}

export function suscribirRespuestasRecordatorios(
  opciones: { artistaUidFiltro?: string | null },
  onData: (mapa: Record<string, 'si' | 'no'>) => void,
  onError?: (error: Error) => void,
): () => void {
  if (!auth.currentUser) {
    onData({});
    return () => {};
  }
  const uid = (opciones.artistaUidFiltro ?? '').trim();
  const q = uid
    ? query(
        collection(db, RECORDATORIOS_RESPUESTAS_COL),
        where('Artista_ID', '==', uid),
        limit(300),
      )
    : query(collection(db, RECORDATORIOS_RESPUESTAS_COL), limit(300));
  return onSnapshot(
    q,
    (snapshot) => {
      const mapa: Record<string, 'si' | 'no'> = {};
      for (const d of snapshot.docs) {
        const data = d.data() as Record<string, unknown>;
        const sesionId = typeof data.Sesion_ID === 'string' && data.Sesion_ID
          ? data.Sesion_ID
          : d.id;
        const pares: Array<[string, unknown]> = [
          ['ritual', data.ritual],
          ['verbalizacion', data.verbalizacion],
          ['bloques-v', data.bloques_v],
          ['presupuesto', data.presupuesto],
          ['estado', data.estado],
        ];
        for (const [clave, raw] of pares) {
          if (raw === 'si' || raw === 'no') {
            mapa[`${sesionId}__${clave}`] = raw;
          }
        }
      }
      onData(mapa);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, RECORDATORIOS_RESPUESTAS_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function guardarRespuestasRecordatorio(params: {
  sesionId: string;
  artistaId?: string;
  respuestas: RespuestasSiNoSesion;
}): Promise<void> {
  const user = auth.currentUser;
  const correo = normalizarCorreo(user?.email ?? '');
  if (!user || !correo) {
    throw new Error('Inicia sesión para guardar las respuestas de verificación.');
  }
  const sesionId = params.sesionId.trim();
  if (!BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) {
    throw new Error('Identificador de sesión inválido.');
  }
  const artistaIdFinal = esStudioOwnerActual()
    ? recortar((params.artistaId ?? '').trim(), BLUEPRINT_LIMITS.recordatorioRespuestas.Artista_ID)
    : user.uid;
  const path = `${RECORDATORIOS_RESPUESTAS_COL}/${sesionId}`;
  try {
    await setDoc(doc(db, RECORDATORIOS_RESPUESTAS_COL, sesionId), {
      Sesion_ID: sesionId,
      Artista_ID: artistaIdFinal,
      ritual: normalizarRespuestaSiNo(params.respuestas.ritual),
      verbalizacion: normalizarRespuestaSiNo(params.respuestas.verbalizacion),
      bloques_v: normalizarRespuestaSiNo(params.respuestas.bloques_v),
      presupuesto: normalizarRespuestaSiNo(params.respuestas.presupuesto),
      estado: normalizarRespuestaSiNo(params.respuestas.estado),
      Actualizado_en: serverTimestamp(),
      Actualizado_por: recortar(
        correo,
        BLUEPRINT_LIMITS.recordatorioRespuestas.Actualizado_por,
      ),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- SYNC.1: Colecciones exactas progreso_manual y recordatorios_si_no + migración desde localStorage ---

export type PreguntaSiNoSync =
  | 'ritual'
  | 'verbalizacion'
  | 'bloques_v'
  | 'presupuesto'
  | 'estado';

function sanitizarSegmentoId(raw: string, maxLen: number): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, maxLen);
}

function docIdProgresoManual(
  correo: string,
  sesionId: string,
  pasoId: string,
): string {
  const userSeg = sanitizarSegmentoId(correo, 48) || 'user';
  const sesSeg = sanitizarSegmentoId(sesionId || 'general', 32) || 'general';
  const pasoSeg = sanitizarSegmentoId(pasoId, 40) || 'paso';
  return `${userSeg}__${sesSeg}__${pasoSeg}`.slice(0, 128);
}

export function suscribirProgresoManualSync(
  sesionIdRaw: string | null | undefined,
  onData: (pasosCompletados: Record<string, boolean>) => void,
  onError?: (error: Error) => void,
): () => void {
  const correo = normalizarCorreo(auth.currentUser?.email ?? '');
  if (!auth.currentUser || !correo) {
    onData({});
    return () => {};
  }
  const sesionObjetivo = (sesionIdRaw ?? '').trim();
  const q = query(
    collection(db, PROGRESO_MANUAL_COL),
    where('ID_usuario', '==', correo),
    limit(400),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const mapa: Record<string, boolean> = {};
      for (const d of snapshot.docs) {
        const data = d.data() as {
          ID_sesion?: string;
          Paso_ID?: string;
          Completado?: boolean;
        };
        const docSesion = (data.ID_sesion ?? '').trim();
        if (docSesion !== sesionObjetivo) continue;
        if (data.Completado === true && typeof data.Paso_ID === 'string' && data.Paso_ID) {
          mapa[data.Paso_ID] = true;
        }
      }
      onData(mapa);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, PROGRESO_MANUAL_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function guardarPasoManualSync(
  sesionIdRaw: string | null | undefined,
  pasoIdRaw: string,
  completado: boolean,
): Promise<void> {
  const correo = normalizarCorreo(auth.currentUser?.email ?? '');
  if (!auth.currentUser || !correo) {
    throw new Error('Inicia sesión para guardar el progreso del manual.');
  }
  const sesionId = (sesionIdRaw ?? '').trim();
  const pasoId = pasoIdRaw.trim().slice(0, 64);
  if (!pasoId || !/^[a-z0-9_-]+$/.test(pasoId)) {
    throw new Error('Identificador de paso inválido.');
  }
  if (sesionId && !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) {
    throw new Error('Identificador de sesión inválido.');
  }
  const docId = docIdProgresoManual(correo, sesionId, pasoId);
  const path = `${PROGRESO_MANUAL_COL}/${docId}`;
  try {
    await setDoc(doc(db, PROGRESO_MANUAL_COL, docId), {
      ID_usuario: correo,
      ...(sesionId ? { ID_sesion: sesionId } : {}),
      Paso_ID: pasoId,
      Completado: Boolean(completado),
      Fecha_actualizacion: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function reiniciarProgresoManualSync(
  sesionIdRaw: string | null | undefined,
  pasosIds: string[],
): Promise<void> {
  const correo = normalizarCorreo(auth.currentUser?.email ?? '');
  if (!auth.currentUser || !correo) {
    throw new Error('Inicia sesión para reiniciar el progreso del manual.');
  }
  const sesionId = (sesionIdRaw ?? '').trim();
  if (pasosIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const pasoId of pasosIds.slice(0, 200)) {
      const limpio = pasoId.trim().slice(0, 64);
      if (!limpio || !/^[a-z0-9_-]+$/.test(limpio)) continue;
      const docId = docIdProgresoManual(correo, sesionId, limpio);
      batch.set(doc(db, PROGRESO_MANUAL_COL, docId), {
        ID_usuario: correo,
        ...(sesionId ? { ID_sesion: sesionId } : {}),
        Paso_ID: limpio,
        Completado: false,
        Fecha_actualizacion: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, PROGRESO_MANUAL_COL);
  }
}

export async function migrarProgresoManualLocalAFirestore(): Promise<number> {
  if (typeof window === 'undefined') return 0;
  const correo = normalizarCorreo(auth.currentUser?.email ?? '');
  if (!auth.currentUser || !correo) return 0;
  const prefijo = 'dinky_manual_progreso_v1__';
  const claves: string[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(prefijo)) claves.push(k);
    }
  } catch {
    return 0;
  }
  if (claves.length === 0) return 0;

  let migrados = 0;
  const batch = writeBatch(db);
  for (const key of claves) {
    const alcance = key.slice(prefijo.length).trim();
    const sesionId = alcance && alcance !== 'general' ? alcance : '';
    if (sesionId && !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) continue;
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) continue;
      for (const [pasoId, val] of Object.entries(parsed as Record<string, unknown>)) {
        if (val !== true) continue;
        const limpio = pasoId.trim().slice(0, 64);
        if (!limpio || !/^[a-z0-9_-]+$/.test(limpio)) continue;
        if (migrados >= 400) break;
        const docId = docIdProgresoManual(correo, sesionId, limpio);
        batch.set(doc(db, PROGRESO_MANUAL_COL, docId), {
          ID_usuario: correo,
          ...(sesionId ? { ID_sesion: sesionId } : {}),
          Paso_ID: limpio,
          Completado: true,
          Fecha_actualizacion: serverTimestamp(),
        });
        migrados += 1;
      }
    } catch {
      // Ignorar clave corrupta
    }
  }
  if (migrados > 0) {
    try {
      await batch.commit();
    } catch {
      return 0;
    }
  }
  try {
    for (const key of claves) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignorar error limpiando localStorage
  }
  return migrados;
}

export function suscribirRecordatoriosSiNoSync(
  onData: (mapa: Record<string, 'si' | 'no'>) => void,
  onError?: (error: Error) => void,
): () => void {
  const correo = normalizarCorreo(auth.currentUser?.email ?? '');
  if (!auth.currentUser || !correo) {
    onData({});
    return () => {};
  }
  const q = esStudioOwnerActual()
    ? query(collection(db, RECORDATORIOS_SI_NO_COL), limit(500))
    : query(
        collection(db, RECORDATORIOS_SI_NO_COL),
        where('ID_usuario', '==', correo),
        limit(500),
      );
  return onSnapshot(
    q,
    (snapshot) => {
      const mapa: Record<string, 'si' | 'no'> = {};
      for (const d of snapshot.docs) {
        const data = d.data() as {
          ID_sesion?: string;
          Pregunta?: string;
          Respuesta?: boolean;
        };
        if (
          typeof data.ID_sesion !== 'string' ||
          !data.ID_sesion ||
          typeof data.Pregunta !== 'string' ||
          typeof data.Respuesta !== 'boolean'
        ) {
          continue;
        }
        const preguntaUi = data.Pregunta === 'bloques_v' ? 'bloques-v' : data.Pregunta;
        mapa[`${data.ID_sesion}__${preguntaUi}`] = data.Respuesta ? 'si' : 'no';
      }
      onData(mapa);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, RECORDATORIOS_SI_NO_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function guardarRecordatorioSiNoSync(params: {
  sesionId: string;
  pregunta: 'ritual' | 'verbalizacion' | 'bloques-v' | 'presupuesto' | 'estado';
  respuesta: boolean;
}): Promise<void> {
  const correo = normalizarCorreo(auth.currentUser?.email ?? '');
  if (!auth.currentUser || !correo) {
    throw new Error('Inicia sesión para guardar las respuestas Sí/No.');
  }
  const sesionId = params.sesionId.trim();
  if (!BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) {
    throw new Error('Identificador de sesión inválido.');
  }
  const preguntaDb: PreguntaSiNoSync =
    params.pregunta === 'bloques-v' ? 'bloques_v' : params.pregunta;
  const docId = `${sesionId}__${preguntaDb}`.slice(0, 128);
  const path = `${RECORDATORIOS_SI_NO_COL}/${docId}`;
  try {
    await setDoc(doc(db, RECORDATORIOS_SI_NO_COL, docId), {
      ID_usuario: correo,
      ID_sesion: sesionId,
      Pregunta: preguntaDb,
      Respuesta: Boolean(params.respuesta),
      Fecha_actualizacion: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function migrarRecordatoriosSiNoLocalAFirestore(): Promise<number> {
  if (typeof window === 'undefined') return 0;
  const correo = normalizarCorreo(auth.currentUser?.email ?? '');
  if (!auth.currentUser || !correo) return 0;
  const key = 'dinky_pendientes_si_no_v1';
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return 0;
  }
  if (!raw) return 0;

  let parsed: unknown = null;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    window.localStorage.removeItem(key);
    return 0;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    window.localStorage.removeItem(key);
    return 0;
  }

  const preguntasValidas = new Set<string>([
    'ritual',
    'verbalizacion',
    'bloques_v',
    'presupuesto',
    'estado',
  ]);
  const batch = writeBatch(db);
  let migrados = 0;

  for (const [clave, valor] of Object.entries(parsed as Record<string, unknown>)) {
    if (valor !== 'si' && valor !== 'no') continue;
    const partes = clave.split('__');
    if (partes.length !== 2) continue;
    const sesionId = partes[0].trim();
    const preguntaRaw = partes[1].trim();
    const preguntaDb = preguntaRaw === 'bloques-v' ? 'bloques_v' : preguntaRaw;
    if (!BLUEPRINT_LIMITS.ID_PATTERN.test(sesionId)) continue;
    if (!preguntasValidas.has(preguntaDb)) continue;
    if (migrados >= 400) break;
    const docId = `${sesionId}__${preguntaDb}`.slice(0, 128);
    batch.set(doc(db, RECORDATORIOS_SI_NO_COL, docId), {
      ID_usuario: correo,
      ID_sesion: sesionId,
      Pregunta: preguntaDb,
      Respuesta: valor === 'si',
      Fecha_actualizacion: serverTimestamp(),
    });
    migrados += 1;
  }

  if (migrados > 0) {
    try {
      await batch.commit();
    } catch {
      return 0;
    }
  }
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignorar error limpiando localStorage
  }
  return migrados;
}

// --- INV.9: Catálogo estándar y plantillas de recetas por estilo ---

export async function cargarCatalogoEstandarInventario(
  itemsExistentes: InventarioItem[],
): Promise<{ creados: number; omitidos: number }> {
  assertPanelStaffAuth();
  const nombresExistentes = new Set(
    itemsExistentes.map((i) => i.Nombre.trim().toLowerCase()),
  );
  const pendientes = CATALOGO_ESTANDAR_ITEMS.filter(
    (item) => !nombresExistentes.has(item.Nombre.trim().toLowerCase()),
  );
  if (pendientes.length === 0) {
    return { creados: 0, omitidos: CATALOGO_ESTANDAR_ITEMS.length };
  }

  const batch = writeBatch(db);
  const tsBase = Date.now();
  pendientes.forEach((item, idx) => {
    const id = `ITM-STD-${tsBase}-${idx + 1}`;
    batch.set(doc(db, ITEMS_COL, id), {
      ID_item: id,
      Nombre: recortar(item.Nombre, BLUEPRINT_LIMITS.inventarioItem.Nombre),
      Categoría: item['Categoría'],
      Tipo: item.Tipo,
      Unidad: item.Unidad,
      Stock_actual: item.Stock_actual,
      Stock_minimo: item.Stock_minimo,
      Precio_unitario: item.Precio_unitario,
      Fecha_actualizacion: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
    return {
      creados: pendientes.length,
      omitidos: CATALOGO_ESTANDAR_ITEMS.length - pendientes.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, ITEMS_COL);
  }
}

export async function restaurarCatalogoEstandarInventario(
  itemsExistentes: InventarioItem[],
): Promise<{ eliminados: number; restaurados: number }> {
  assertStudioOwnerAuth();
  const tsBase = Date.now();
  const operaciones: Array<
    | { tipo: 'delete'; id: string }
    | { tipo: 'set'; id: string; data: Record<string, unknown> }
  > = [];

  for (const item of itemsExistentes) {
    if (BLUEPRINT_LIMITS.ID_PATTERN.test(item.ID_item)) {
      operaciones.push({ tipo: 'delete', id: item.ID_item });
    }
  }

  CATALOGO_ESTANDAR_ITEMS.forEach((item, idx) => {
    const id = `ITM-STD-${tsBase}-${idx + 1}`;
    operaciones.push({
      tipo: 'set',
      id,
      data: {
        ID_item: id,
        Nombre: recortar(item.Nombre, BLUEPRINT_LIMITS.inventarioItem.Nombre),
        Categoría: item['Categoría'],
        Tipo: item.Tipo,
        Unidad: item.Unidad,
        Stock_actual: item.Stock_actual,
        Stock_minimo: item.Stock_minimo,
        Precio_unitario: item.Precio_unitario,
        Fecha_actualizacion: serverTimestamp(),
      },
    });
  });

  const CHUNK_SIZE = 400;
  try {
    for (let i = 0; i < operaciones.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      for (const op of operaciones.slice(i, i + CHUNK_SIZE)) {
        const ref = doc(db, ITEMS_COL, op.id);
        if (op.tipo === 'delete') batch.delete(ref);
        else batch.set(ref, op.data);
      }
      await batch.commit();
    }
    return {
      eliminados: itemsExistentes.length,
      restaurados: CATALOGO_ESTANDAR_ITEMS.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, ITEMS_COL);
  }
}

export async function cargarPlantillaRecetaEstilo(
  estilo: string,
  itemsExistentes: InventarioItem[],
  recetasExistentes: RecetaInventario[],
): Promise<{ creadas: number; faltantes: string[] }> {
  assertPanelStaffAuth();
  const plantilla = PLANTILLAS_RECETAS_ESTILO.find((p) => p.estilo === estilo);
  if (!plantilla) {
    throw new Error('Selecciona un estilo de plantilla válido.');
  }
  const mapaItemsPorNombre = new Map<string, InventarioItem>();
  for (const item of itemsExistentes) {
    mapaItemsPorNombre.set(item.Nombre.trim().toLowerCase(), item);
  }
  const paresExistentes = new Set(
    recetasExistentes
      .filter((r) => r.Estilo.trim().toLowerCase() === plantilla.estilo.toLowerCase())
      .map((r) => r.Item_ID),
  );

  const batch = writeBatch(db);
  const faltantes: string[] = [];
  let creadas = 0;
  const tsBase = Date.now();

  plantilla.items.forEach((entry, idx) => {
    const item = mapaItemsPorNombre.get(entry.itemNombre.trim().toLowerCase());
    if (!item) {
      faltantes.push(entry.itemNombre);
      return;
    }
    if (paresExistentes.has(item.ID_item)) return;
    const id = `REC-STD-${tsBase}-${idx + 1}`;
    batch.set(doc(db, RECETAS_COL, id), {
      ID_receta: id,
      Estilo: plantilla.estilo,
      Item_ID: item.ID_item,
      Cantidad_necesaria: entry.Cantidad_necesaria,
      Unidad: entry.Unidad,
    });
    creadas += 1;
  });

  if (creadas > 0) {
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, RECETAS_COL);
    }
  }
  return { creadas, faltantes };
}

// --- Capturas automáticas de visitantes del enlace de invitación ---

const CAPTURA_SYNC_STORAGE_KEY = 'dinky_captura_sync_v1';
const CAPTURA_ENVIO_ID_REGEX = /^SOL-[A-Z0-9]{8,20}$/;
const CAPTURA_MAX_ACTUALIZACIONES = 25;

interface EstadoSyncCapturaLocal {
  creada: boolean;
  actualizaciones: number;
}

function leerMapaSyncCapturas(): Record<string, EstadoSyncCapturaLocal> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CAPTURA_SYNC_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, EstadoSyncCapturaLocal>;
  } catch {
    return {};
  }
}

function guardarEstadoSyncCaptura(
  envioId: string,
  estado: EstadoSyncCapturaLocal,
): void {
  if (typeof window === 'undefined') return;
  try {
    const mapa = leerMapaSyncCapturas();
    const entradas = Object.entries(mapa);
    if (entradas.length > 30) {
      const recortado = Object.fromEntries(entradas.slice(-20));
      recortado[envioId] = estado;
      window.localStorage.setItem(
        CAPTURA_SYNC_STORAGE_KEY,
        JSON.stringify(recortado),
      );
      return;
    }
    mapa[envioId] = estado;
    window.localStorage.setItem(CAPTURA_SYNC_STORAGE_KEY, JSON.stringify(mapa));
  } catch {
    // Ignorar errores de cuota o privacidad de localStorage
  }
}

function sanitizarMayorDeEdadCaptura(valor: string | undefined): '' | 'Sí' | 'No' {
  if (valor === 'Sí' || valor === 'No') return valor;
  return '';
}

function timestampAIso(val: unknown): string {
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

export interface EntradaGuardarCapturaInvitado {
  ID_envio: string;
  Invitacion_codigo?: string;
  Artista_ID?: string;
  Artista_nombre?: string;
  Estado: Exclude<EstadoCapturaInvitado, 'importada'>;
  Nombre?: string;
  Correo?: string;
  Telefono?: string;
  Edad?: string;
  Mayor_de_edad?: string;
  Ya_tatuado?: string;
  Cantidad_tatuajes?: string;
  Modificaciones?: string;
  Estilo_interes?: string;
  Estilo_interes_otro?: string;
  Tamano_ideal?: string;
  Bloque_I?: string;
  Bloque_II?: string;
  Bloque_III?: string;
  Bloque_IV?: string;
  Matiz_III?: string;
  Intento_1?: string;
  Intento_2?: string;
  Categoria_verbalizacion?: string;
  Arquetipo?: string;
  Estilo_recomendado?: string;
  Fecha_tentativa?: string;
  Zona?: string;
  Idea?: string;
  Presupuesto?: string;
  WhatsApp_abierto?: boolean;
}

const capturaQueues = new Map<string, Promise<{ ok: boolean; actualizaciones: number }>>();

export function guardarCapturaInvitado(
  entrada: EntradaGuardarCapturaInvitado,
): Promise<{ ok: boolean; actualizaciones: number }> {
  const envioId = (entrada.ID_envio || '').trim().toUpperCase();
  if (!CAPTURA_ENVIO_ID_REGEX.test(envioId)) {
    return Promise.resolve({ ok: false, actualizaciones: 0 });
  }
  const previa = capturaQueues.get(envioId) ?? Promise.resolve({ ok: true, actualizaciones: 0 });
  const tarea = previa
    .catch(() => ({ ok: false, actualizaciones: 0 }))
    .then(() => ejecutarGuardarCapturaInvitado(envioId, entrada));
  capturaQueues.set(envioId, tarea);
  return tarea;
}

async function ejecutarGuardarCapturaInvitado(
  envioId: string,
  entrada: EntradaGuardarCapturaInvitado,
): Promise<{ ok: boolean; actualizaciones: number }> {

  const mapa = leerMapaSyncCapturas();
  const prev = mapa[envioId];
  const prevAct =
    prev && typeof prev.actualizaciones === 'number' && Number.isFinite(prev.actualizaciones)
      ? Math.max(0, Math.floor(prev.actualizaciones))
      : 0;

  if (prev?.creada && prevAct >= CAPTURA_MAX_ACTUALIZACIONES) {
    return { ok: false, actualizaciones: prevAct };
  }

  const codigoRaw = (entrada.Invitacion_codigo || '').trim();
  const codigo =
    codigoRaw && esCodigoInvitacionValido(codigoRaw)
      ? normalizarCodigoInvitacion(codigoRaw)
      : '';
  const artistaIdRaw = (entrada.Artista_ID || '').trim();
  const artistaId =
    codigo && artistaIdRaw && BLUEPRINT_LIMITS.ID_PATTERN.test(artistaIdRaw)
      ? recortar(artistaIdRaw, 128)
      : '';

  const camposMutables = {
    Artista_nombre: recortar(entrada.Artista_nombre, 120),
    Estado: entrada.Estado,
    Nombre: recortar(entrada.Nombre, 120),
    Correo: normalizarCorreo(recortar(entrada.Correo, 180)),
    Telefono: recortar(entrada.Telefono, 40),
    Edad: recortar(entrada.Edad, 8),
    Mayor_de_edad: sanitizarMayorDeEdadCaptura(entrada.Mayor_de_edad),
    Ya_tatuado: recortar(entrada.Ya_tatuado, 20),
    Cantidad_tatuajes: recortar(entrada.Cantidad_tatuajes, 40),
    Modificaciones: recortar(entrada.Modificaciones, 80),
    Estilo_interes: recortar(entrada.Estilo_interes, 80),
    Estilo_interes_otro: recortar(entrada.Estilo_interes_otro, 120),
    Tamano_ideal: recortar(entrada.Tamano_ideal, 80),
    Bloque_I: recortar(entrada.Bloque_I, 80),
    Bloque_II: recortar(entrada.Bloque_II, 80),
    Bloque_III: recortar(entrada.Bloque_III, 80),
    Bloque_IV: recortar(entrada.Bloque_IV, 80),
    Matiz_III: recortar(entrada.Matiz_III, 80),
    Intento_1: recortar(entrada.Intento_1, 240),
    Intento_2: recortar(entrada.Intento_2, 240),
    Categoria_verbalizacion: recortar(entrada.Categoria_verbalizacion, 60),
    Arquetipo: recortar(entrada.Arquetipo, 80),
    Estilo_recomendado: recortar(entrada.Estilo_recomendado, 120),
    Fecha_tentativa: recortar(entrada.Fecha_tentativa, 32),
    Zona: recortar(entrada.Zona, 160),
    Idea: recortar(entrada.Idea, 400),
    Presupuesto: recortar(entrada.Presupuesto, 100),
    WhatsApp_abierto: Boolean(entrada.WhatsApp_abierto),
  };

  const ref = doc(db, CAPTURAS_INVITADOS_COL, envioId);

  if (!prev?.creada) {
    try {
      await setDoc(ref, {
        ID_envio: envioId,
        Invitacion_codigo: codigo,
        Artista_ID: artistaId,
        ...camposMutables,
        Actualizaciones: 1,
        Creado_at: serverTimestamp(),
        Actualizado_at: serverTimestamp(),
      });
      guardarEstadoSyncCaptura(envioId, { creada: true, actualizaciones: 1 });
      return { ok: true, actualizaciones: 1 };
    } catch {
      return { ok: false, actualizaciones: 0 };
    }
  }

  const siguiente = Math.min(CAPTURA_MAX_ACTUALIZACIONES, prevAct + 1);
  try {
    await updateDoc(ref, {
      ...camposMutables,
      Actualizaciones: siguiente,
      Actualizado_at: serverTimestamp(),
    });
    guardarEstadoSyncCaptura(envioId, { creada: true, actualizaciones: siguiente });
    return { ok: true, actualizaciones: siguiente };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    if (code === 'not-found' || code === 'firestore/not-found') {
      try {
        await setDoc(ref, {
          ID_envio: envioId,
          Invitacion_codigo: codigo,
          Artista_ID: artistaId,
          ...camposMutables,
          Actualizaciones: 1,
          Creado_at: serverTimestamp(),
          Actualizado_at: serverTimestamp(),
        });
        guardarEstadoSyncCaptura(envioId, { creada: true, actualizaciones: 1 });
        return { ok: true, actualizaciones: 1 };
      } catch {
        return { ok: false, actualizaciones: 0 };
      }
    }
    return { ok: false, actualizaciones: prevAct };
  }
}

export function suscribirCapturasInvitados(params: {
  esDueno: boolean;
  artistaUid: string;
  onData: (capturas: CapturaInvitado[]) => void;
  onError?: (error: Error) => void;
}): () => void {
  const { esDueno, artistaUid, onData, onError } = params;
  const colRef = collection(db, CAPTURAS_INVITADOS_COL);
  if (!esDueno && !artistaUid.trim()) {
    onData([]);
    return () => {};
  }
  const q = esDueno
    ? query(colRef, limit(40))
    : query(colRef, where('Artista_ID', '==', artistaUid.trim()), limit(40));

  return onSnapshot(
    q,
    (snapshot) => {
      const lista: CapturaInvitado[] = snapshot.docs.map((docSnap) => {
        const raw = docSnap.data() as Record<string, unknown>;
        return {
          ID_envio: String(raw.ID_envio ?? docSnap.id),
          Invitacion_codigo: String(raw.Invitacion_codigo ?? ''),
          Artista_ID: String(raw.Artista_ID ?? ''),
          Artista_nombre: String(raw.Artista_nombre ?? ''),
          Estado: (String(raw.Estado ?? 'entrada') as EstadoCapturaInvitado),
          Nombre: String(raw.Nombre ?? ''),
          Correo: String(raw.Correo ?? ''),
          Telefono: String(raw.Telefono ?? ''),
          Edad: String(raw.Edad ?? ''),
          Mayor_de_edad: String(raw.Mayor_de_edad ?? ''),
          Ya_tatuado: String(raw.Ya_tatuado ?? ''),
          Cantidad_tatuajes: String(raw.Cantidad_tatuajes ?? ''),
          Modificaciones: String(raw.Modificaciones ?? ''),
          Estilo_interes: String(raw.Estilo_interes ?? ''),
          Estilo_interes_otro: String(raw.Estilo_interes_otro ?? ''),
          Tamano_ideal: String(raw.Tamano_ideal ?? ''),
          Bloque_I: String(raw.Bloque_I ?? ''),
          Bloque_II: String(raw.Bloque_II ?? ''),
          Bloque_III: String(raw.Bloque_III ?? ''),
          Bloque_IV: String(raw.Bloque_IV ?? ''),
          Matiz_III: String(raw.Matiz_III ?? ''),
          Intento_1: String(raw.Intento_1 ?? ''),
          Intento_2: String(raw.Intento_2 ?? ''),
          Categoria_verbalizacion: String(raw.Categoria_verbalizacion ?? ''),
          Arquetipo: String(raw.Arquetipo ?? ''),
          Estilo_recomendado: String(raw.Estilo_recomendado ?? ''),
          Fecha_tentativa: String(raw.Fecha_tentativa ?? ''),
          Zona: String(raw.Zona ?? ''),
          Idea: String(raw.Idea ?? ''),
          Presupuesto: String(raw.Presupuesto ?? ''),
          WhatsApp_abierto: Boolean(raw.WhatsApp_abierto),
          Actualizaciones:
            typeof raw.Actualizaciones === 'number' && Number.isFinite(raw.Actualizaciones)
              ? raw.Actualizaciones
              : 1,
          Creado_at: timestampAIso(raw.Creado_at),
          Actualizado_at: timestampAIso(raw.Actualizado_at),
          ...(typeof raw.Cliente_ID === 'string' && raw.Cliente_ID
            ? { Cliente_ID: raw.Cliente_ID }
            : {}),
          ...(typeof raw.Sesion_ID === 'string' && raw.Sesion_ID
            ? { Sesion_ID: raw.Sesion_ID }
            : {}),
        };
      });
      lista.sort((a, b) => {
        const ta = Date.parse(a.Actualizado_at || a.Creado_at || '') || 0;
        const tb = Date.parse(b.Actualizado_at || b.Creado_at || '') || 0;
        return tb - ta;
      });
      onData(lista);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, CAPTURAS_INVITADOS_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function marcarCapturaInvitadoImportada(params: {
  envioId: string;
  clienteId: string;
  sesionId: string;
  actualizacionesActuales?: number;
}): Promise<void> {
  assertPanelStaffAuth();
  const envioId = params.envioId.trim().toUpperCase();
  if (!CAPTURA_ENVIO_ID_REGEX.test(envioId)) {
    throw new Error('Referencia de captura inválida.');
  }
  const actual =
    typeof params.actualizacionesActuales === 'number' &&
    Number.isFinite(params.actualizacionesActuales)
      ? Math.floor(params.actualizacionesActuales)
      : 1;
  const siguiente = Math.min(CAPTURA_MAX_ACTUALIZACIONES, Math.max(1, actual));
  const path = `${CAPTURAS_INVITADOS_COL}/${envioId}`;
  try {
    await updateDoc(doc(db, CAPTURAS_INVITADOS_COL, envioId), {
      Estado: 'importada',
      Cliente_ID: recortar(params.clienteId, 128),
      Sesion_ID: recortar(params.sesionId, 128),
      Actualizaciones: siguiente,
      Actualizado_at: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function eliminarCapturaInvitado(envioId: string): Promise<void> {
  assertPanelStaffAuth();
  const limpio = envioId.trim().toUpperCase();
  if (!CAPTURA_ENVIO_ID_REGEX.test(limpio)) {
    throw new Error('Referencia de captura inválida.');
  }
  const path = `${CAPTURAS_INVITADOS_COL}/${limpio}`;
  try {
    await deleteDoc(doc(db, CAPTURAS_INVITADOS_COL, limpio));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function obtenerCapturasInvitadosUnaVez(params: {
  esDueno: boolean;
  artistaUid: string;
}): Promise<CapturaInvitado[]> {
  const { esDueno, artistaUid } = params;
  const colRef = collection(db, CAPTURAS_INVITADOS_COL);
  if (!esDueno && !artistaUid.trim()) {
    return [];
  }
  const q = esDueno
    ? query(colRef, limit(40))
    : query(colRef, where('Artista_ID', '==', artistaUid.trim()), limit(40));

  try {
    const snapshot = await getDocs(q);
    const lista: CapturaInvitado[] = snapshot.docs.map((docSnap) => {
      const raw = docSnap.data() as Record<string, unknown>;
      return {
        ID_envio: String(raw.ID_envio ?? docSnap.id),
        Invitacion_codigo: String(raw.Invitacion_codigo ?? ''),
        Artista_ID: String(raw.Artista_ID ?? ''),
        Artista_nombre: String(raw.Artista_nombre ?? ''),
        Estado: String(raw.Estado ?? 'entrada') as EstadoCapturaInvitado,
        Nombre: String(raw.Nombre ?? ''),
        Correo: String(raw.Correo ?? ''),
        Telefono: String(raw.Telefono ?? ''),
        Edad: String(raw.Edad ?? ''),
        Mayor_de_edad: String(raw.Mayor_de_edad ?? ''),
        Ya_tatuado: String(raw.Ya_tatuado ?? ''),
        Cantidad_tatuajes: String(raw.Cantidad_tatuajes ?? ''),
        Modificaciones: String(raw.Modificaciones ?? ''),
        Estilo_interes: String(raw.Estilo_interes ?? ''),
        Estilo_interes_otro: String(raw.Estilo_interes_otro ?? ''),
        Tamano_ideal: String(raw.Tamano_ideal ?? ''),
        Bloque_I: String(raw.Bloque_I ?? ''),
        Bloque_II: String(raw.Bloque_II ?? ''),
        Bloque_III: String(raw.Bloque_III ?? ''),
        Bloque_IV: String(raw.Bloque_IV ?? ''),
        Matiz_III: String(raw.Matiz_III ?? ''),
        Intento_1: String(raw.Intento_1 ?? ''),
        Intento_2: String(raw.Intento_2 ?? ''),
        Categoria_verbalizacion: String(raw.Categoria_verbalizacion ?? ''),
        Arquetipo: String(raw.Arquetipo ?? ''),
        Estilo_recomendado: String(raw.Estilo_recomendado ?? ''),
        Fecha_tentativa: String(raw.Fecha_tentativa ?? ''),
        Zona: String(raw.Zona ?? ''),
        Idea: String(raw.Idea ?? ''),
        Presupuesto: String(raw.Presupuesto ?? ''),
        WhatsApp_abierto: Boolean(raw.WhatsApp_abierto),
        Actualizaciones:
          typeof raw.Actualizaciones === 'number' && Number.isFinite(raw.Actualizaciones)
            ? raw.Actualizaciones
            : 1,
        Creado_at: timestampAIso(raw.Creado_at),
        Actualizado_at: timestampAIso(raw.Actualizado_at),
        ...(typeof raw.Cliente_ID === 'string' && raw.Cliente_ID
          ? { Cliente_ID: raw.Cliente_ID }
          : {}),
        ...(typeof raw.Sesion_ID === 'string' && raw.Sesion_ID
          ? { Sesion_ID: raw.Sesion_ID }
          : {}),
      };
    });
    lista.sort((a, b) => {
      const ta = Date.parse(a.Actualizado_at || a.Creado_at || '') || 0;
      const tb = Date.parse(b.Actualizado_at || b.Creado_at || '') || 0;
      return tb - ta;
    });
    return lista;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, CAPTURAS_INVITADOS_COL);
  }
}

export async function obtenerCapturaInvitadoPorId(
  envioIdRaw: string,
): Promise<CapturaInvitado | null> {
  assertPanelStaffAuth();
  const limpio = (envioIdRaw ?? '').trim().toUpperCase();
  if (!CAPTURA_ENVIO_ID_REGEX.test(limpio)) {
    throw new Error('Ingresa un código válido con formato SOL-XXXXXXXXXXXX.');
  }
  const path = `${CAPTURAS_INVITADOS_COL}/${limpio}`;
  try {
    const docSnap = await getDoc(doc(db, CAPTURAS_INVITADOS_COL, limpio));
    if (!docSnap.exists()) return null;
    const raw = docSnap.data() as Record<string, unknown>;
    return {
      ID_envio: String(raw.ID_envio ?? docSnap.id),
      Invitacion_codigo: String(raw.Invitacion_codigo ?? ''),
      Artista_ID: String(raw.Artista_ID ?? ''),
      Artista_nombre: String(raw.Artista_nombre ?? ''),
      Estado: String(raw.Estado ?? 'entrada') as EstadoCapturaInvitado,
      Nombre: String(raw.Nombre ?? ''),
      Correo: String(raw.Correo ?? ''),
      Telefono: String(raw.Telefono ?? ''),
      Edad: String(raw.Edad ?? ''),
      Mayor_de_edad: String(raw.Mayor_de_edad ?? ''),
      Ya_tatuado: String(raw.Ya_tatuado ?? ''),
      Cantidad_tatuajes: String(raw.Cantidad_tatuajes ?? ''),
      Modificaciones: String(raw.Modificaciones ?? ''),
      Estilo_interes: String(raw.Estilo_interes ?? ''),
      Estilo_interes_otro: String(raw.Estilo_interes_otro ?? ''),
      Tamano_ideal: String(raw.Tamano_ideal ?? ''),
      Bloque_I: String(raw.Bloque_I ?? ''),
      Bloque_II: String(raw.Bloque_II ?? ''),
      Bloque_III: String(raw.Bloque_III ?? ''),
      Bloque_IV: String(raw.Bloque_IV ?? ''),
      Matiz_III: String(raw.Matiz_III ?? ''),
      Intento_1: String(raw.Intento_1 ?? ''),
      Intento_2: String(raw.Intento_2 ?? ''),
      Categoria_verbalizacion: String(raw.Categoria_verbalizacion ?? ''),
      Arquetipo: String(raw.Arquetipo ?? ''),
      Estilo_recomendado: String(raw.Estilo_recomendado ?? ''),
      Fecha_tentativa: String(raw.Fecha_tentativa ?? ''),
      Zona: String(raw.Zona ?? ''),
      Idea: String(raw.Idea ?? ''),
      Presupuesto: String(raw.Presupuesto ?? ''),
      WhatsApp_abierto: Boolean(raw.WhatsApp_abierto),
      Actualizaciones:
        typeof raw.Actualizaciones === 'number' && Number.isFinite(raw.Actualizaciones)
          ? raw.Actualizaciones
          : 1,
      Creado_at: timestampAIso(raw.Creado_at),
      Actualizado_at: timestampAIso(raw.Actualizado_at),
      ...(typeof raw.Cliente_ID === 'string' && raw.Cliente_ID
        ? { Cliente_ID: raw.Cliente_ID }
        : {}),
      ...(typeof raw.Sesion_ID === 'string' && raw.Sesion_ID
        ? { Sesion_ID: raw.Sesion_ID }
        : {}),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

const HORARIOS_ARTISTAS_COL = 'horarios_artistas';
const TURNOS_TRABAJO_COL = 'turnos_trabajo';
const HORA_HHMM_REGEX = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const FECHA_YMD_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const TURNO_ID_REGEX = /^TRN-[A-Z0-9]{8,20}$/;

function generarIdTurno(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let sufijo = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length; i += 1) {
      sufijo += chars[bytes[i] % chars.length];
    }
  } else {
    for (let i = 0; i < 12; i += 1) {
      sufijo += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return `TRN-${sufijo}`;
}

export async function obtenerHorarioArtista(
  artistaUid: string,
): Promise<HorarioArtista | null> {
  assertPanelStaffAuth();
  const uid = artistaUid.trim();
  if (!uid || !BLUEPRINT_LIMITS.ID_PATTERN.test(uid)) return null;
  const path = `${HORARIOS_ARTISTAS_COL}/${uid}`;
  try {
    const snap = await getDoc(doc(db, HORARIOS_ARTISTAS_COL, uid));
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    const dias = Array.isArray(raw.Dias_activos)
      ? Array.from(
          new Set(
            raw.Dias_activos.filter(
              (d): d is number => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6,
            ),
          ),
        ).sort((a, b) => a - b)
      : [0, 1, 2, 3, 4, 5];
    const inicio =
      typeof raw.Hora_inicio === 'string' && HORA_HHMM_REGEX.test(raw.Hora_inicio)
        ? raw.Hora_inicio
        : '10:00';
    const fin =
      typeof raw.Hora_fin === 'string' && HORA_HHMM_REGEX.test(raw.Hora_fin)
        ? raw.Hora_fin
        : '18:00';
    const estadoLaboral = sanitizarEstadoLaboral(raw.Estado_laboral) ?? 'activo';
    return {
      Artista_ID: uid,
      Dias_activos: dias,
      Hora_inicio: inicio,
      Hora_fin: fin,
      Sincronizar_invitacion: Boolean(raw.Sincronizar_invitacion),
      Estado_laboral: estadoLaboral,
      Actualizado_en: timestampAIso(raw.Actualizado_en),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function guardarHorarioArtista(
  horario: HorarioArtista,
): Promise<HorarioArtista> {
  assertPanelStaffAuth();
  const uid = horario.Artista_ID.trim();
  if (!uid || !BLUEPRINT_LIMITS.ID_PATTERN.test(uid)) {
    throw new Error('Identificador de artista inválido para guardar el horario.');
  }
  const inicio = horario.Hora_inicio.trim();
  const fin = horario.Hora_fin.trim();
  if (!HORA_HHMM_REGEX.test(inicio) || !HORA_HHMM_REGEX.test(fin)) {
    throw new Error('Ingresa horas válidas en formato HH:MM.');
  }
  const dias = Array.from(
    new Set(
      horario.Dias_activos.filter(
        (d) => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6,
      ),
    ),
  )
    .sort((a, b) => a - b)
    .slice(0, 7);
  const estadoLaboral: EstadoLaboralArtista =
    sanitizarEstadoLaboral(horario.Estado_laboral) ?? 'activo';

  const path = `${HORARIOS_ARTISTAS_COL}/${uid}`;
  try {
    await setDoc(doc(db, HORARIOS_ARTISTAS_COL, uid), {
      Artista_ID: uid,
      Dias_activos: dias,
      Hora_inicio: inicio,
      Hora_fin: fin,
      Sincronizar_invitacion: Boolean(horario.Sincronizar_invitacion),
      Estado_laboral: estadoLaboral,
      Actualizado_en: serverTimestamp(),
    });
    return {
      Artista_ID: uid,
      Dias_activos: dias,
      Hora_inicio: inicio,
      Hora_fin: fin,
      Sincronizar_invitacion: Boolean(horario.Sincronizar_invitacion),
      Estado_laboral: estadoLaboral,
      Actualizado_en: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function mapearTurnoDoc(id: string, raw: Record<string, unknown>): TurnoTrabajo {
  const finIso = timestampAIso(raw.Fin_at);
  return {
    ID_turno: String(raw.ID_turno ?? id),
    Artista_ID: String(raw.Artista_ID ?? ''),
    Fecha: String(raw.Fecha ?? ''),
    Inicio_at: timestampAIso(raw.Inicio_at),
    ...(finIso ? { Fin_at: finIso } : {}),
    Duracion_min:
      typeof raw.Duracion_min === 'number' && Number.isFinite(raw.Duracion_min)
        ? Math.max(0, Math.round(raw.Duracion_min))
        : 0,
    Estado:
      raw.Estado === 'finalizado' ? ('finalizado' as EstadoTurnoTrabajo) : ('activo' as EstadoTurnoTrabajo),
    Entradas_snapshot:
      typeof raw.Entradas_snapshot === 'number' && Number.isFinite(raw.Entradas_snapshot)
        ? Math.max(0, Math.round(raw.Entradas_snapshot))
        : 0,
    Arquetipos_snapshot:
      typeof raw.Arquetipos_snapshot === 'number' && Number.isFinite(raw.Arquetipos_snapshot)
        ? Math.max(0, Math.round(raw.Arquetipos_snapshot))
        : 0,
  };
}

export async function obtenerTurnosTrabajo(params: {
  esDueno: boolean;
  artistaUid: string;
}): Promise<TurnoTrabajo[]> {
  assertPanelStaffAuth();
  const uid = params.artistaUid.trim();
  const colRef = collection(db, TURNOS_TRABAJO_COL);
  if (!params.esDueno && !uid) return [];

  const q = params.esDueno
    ? uid && BLUEPRINT_LIMITS.ID_PATTERN.test(uid)
      ? query(colRef, where('Artista_ID', '==', uid), limit(60))
      : query(colRef, limit(60))
    : query(colRef, where('Artista_ID', '==', uid), limit(60));

  try {
    const snap = await getDocs(q);
    const lista = snap.docs.map((d) =>
      mapearTurnoDoc(d.id, d.data() as Record<string, unknown>),
    );
    lista.sort((a, b) => {
      const ta = Date.parse(a.Inicio_at || '') || 0;
      const tb = Date.parse(b.Inicio_at || '') || 0;
      return tb - ta;
    });
    return lista;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, TURNOS_TRABAJO_COL);
  }
}

export async function iniciarTurnoTrabajo(params: {
  artistaUid: string;
  fechaYmd: string;
  entradasSnapshot: number;
  arquetiposSnapshot: number;
}): Promise<TurnoTrabajo> {
  assertPanelStaffAuth();
  const uid = params.artistaUid.trim();
  if (!uid || !BLUEPRINT_LIMITS.ID_PATTERN.test(uid)) {
    throw new Error('Identificador de artista inválido.');
  }
  const fecha = params.fechaYmd.trim();
  if (!FECHA_YMD_REGEX.test(fecha)) {
    throw new Error('Fecha de turno inválida.');
  }
  const idTurno = generarIdTurno();
  const entradas = Math.max(0, Math.min(100000, Math.round(params.entradasSnapshot)));
  const arquetipos = Math.max(0, Math.min(100000, Math.round(params.arquetiposSnapshot)));
  const path = `${TURNOS_TRABAJO_COL}/${idTurno}`;
  try {
    await setDoc(doc(db, TURNOS_TRABAJO_COL, idTurno), {
      ID_turno: idTurno,
      Artista_ID: uid,
      Fecha: fecha,
      Inicio_at: serverTimestamp(),
      Duracion_min: 0,
      Estado: 'activo',
      Entradas_snapshot: entradas,
      Arquetipos_snapshot: arquetipos,
    });
    return {
      ID_turno: idTurno,
      Artista_ID: uid,
      Fecha: fecha,
      Inicio_at: new Date().toISOString(),
      Duracion_min: 0,
      Estado: 'activo',
      Entradas_snapshot: entradas,
      Arquetipos_snapshot: arquetipos,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function finalizarTurnoTrabajo(params: {
  turno: TurnoTrabajo;
  entradasSnapshot: number;
  arquetiposSnapshot: number;
}): Promise<TurnoTrabajo> {
  assertPanelStaffAuth();
  const idTurno = params.turno.ID_turno.trim().toUpperCase();
  if (!TURNO_ID_REGEX.test(idTurno)) {
    throw new Error('Identificador de turno inválido.');
  }
  const inicioMs = Date.parse(params.turno.Inicio_at || '') || Date.now();
  const ahoraMs = Date.now();
  const duracionMin = Math.max(
    1,
    Math.min(1440, Math.round((ahoraMs - inicioMs) / 60000)),
  );
  const entradas = Math.max(0, Math.min(100000, Math.round(params.entradasSnapshot)));
  const arquetipos = Math.max(0, Math.min(100000, Math.round(params.arquetiposSnapshot)));
  const path = `${TURNOS_TRABAJO_COL}/${idTurno}`;
  try {
    await updateDoc(doc(db, TURNOS_TRABAJO_COL, idTurno), {
      Fin_at: serverTimestamp(),
      Duracion_min: duracionMin,
      Estado: 'finalizado',
      Entradas_snapshot: entradas,
      Arquetipos_snapshot: arquetipos,
    });
    return {
      ...params.turno,
      Fin_at: new Date(ahoraMs).toISOString(),
      Duracion_min: duracionMin,
      Estado: 'finalizado',
      Entradas_snapshot: entradas,
      Arquetipos_snapshot: arquetipos,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function eliminarTurnoTrabajo(turnoId: string): Promise<void> {
  assertPanelStaffAuth();
  const limpio = turnoId.trim().toUpperCase();
  if (!TURNO_ID_REGEX.test(limpio)) {
    throw new Error('Identificador de turno inválido.');
  }
  const path = `${TURNOS_TRABAJO_COL}/${limpio}`;
  try {
    await deleteDoc(doc(db, TURNOS_TRABAJO_COL, limpio));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Catálogo de servicios, promociones y flyers persistido en Firestore ---
export const SERVICIOS_ESTUDIO_COL = 'configuracion_servicios';
export const SERVICIOS_ESTUDIO_PRINCIPAL_ID = 'principal';
const SERVICIOS_ITEMS_SUBCOL = 'servicios';
const SERVICIOS_GUIAS_SUBCOL = 'guias';
const CATEGORIAS_SERVICIO_VALIDAS = new Set([
  'promocion',
  'lienzo',
  'referido',
  'personalizado',
]);

function sanitizarImagenServicioUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const limpio = raw.trim();
  if (!limpio) return undefined;
  if (limpio.startsWith('/') && !limpio.startsWith('//') && limpio.length <= 500) {
    return limpio;
  }
  if (/^https?:\/\/[^\s]+$/i.test(limpio) && limpio.length <= 500) {
    return limpio;
  }
  if (
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(limpio) &&
    limpio.length <= 280000
  ) {
    return limpio;
  }
  return undefined;
}

function sanitizarListaCorta(raw: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function sanitizarServicioId(raw: unknown, fallback: string): string {
  const limpio =
    typeof raw === 'string'
      ? raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
      : '';
  return limpio || fallback;
}

function sanitizarEstudioId(estudioId?: string): string {
  const limpio = (estudioId ?? SERVICIOS_ESTUDIO_PRINCIPAL_ID)
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 128);
  return limpio || SERVICIOS_ESTUDIO_PRINCIPAL_ID;
}

export async function sincronizarTasaBcvPublicaServicios(
  tasaBcv: number,
  estudioId = SERVICIOS_ESTUDIO_PRINCIPAL_ID,
): Promise<void> {
  const tasaSegura =
    Number.isFinite(tasaBcv) && tasaBcv >= 0 ? Math.min(tasaBcv, 100_000_000) : 0;
  const id = sanitizarEstudioId(estudioId);
  const docRef = doc(db, SERVICIOS_ESTUDIO_COL, id);
  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) return;
    await updateDoc(docRef, {
      tasaBcvPublica: tasaSegura,
      actualizadoEn: new Date().toISOString(),
    });
  } catch {
    // Sincronización best-effort: no bloquea el guardado de parámetros
  }
}

export async function obtenerCatalogoServiciosEstudio(opciones?: {
  soloActivos?: boolean;
  estudioId?: string;
}): Promise<{
  catalogo: CatalogoServiciosEstudio;
  existeEnDb: boolean;
}> {
  const soloActivos = opciones?.soloActivos !== false;
  const estudioId = sanitizarEstudioId(opciones?.estudioId);
  const headerRef = doc(db, SERVICIOS_ESTUDIO_COL, estudioId);
  const serviciosRef = collection(
    db,
    SERVICIOS_ESTUDIO_COL,
    estudioId,
    SERVICIOS_ITEMS_SUBCOL,
  );
  const guiasRef = collection(
    db,
    SERVICIOS_ESTUDIO_COL,
    estudioId,
    SERVICIOS_GUIAS_SUBCOL,
  );

  const headerSnap = await getDoc(headerRef);
  const headerExists = headerSnap.exists();
  const headerData = headerExists
    ? (headerSnap.data() as Record<string, unknown>)
    : null;

  const qServicios = soloActivos
    ? query(serviciosRef, where('activo', '==', true), limit(30))
    : query(serviciosRef, limit(30));

  const serviciosSnap = await getDocs(qServicios);
  const guiasMap = new Map<
    string,
    { guiaTatuador: string; checklistTatuador: string[] }
  >();

  if (!soloActivos && auth.currentUser) {
    try {
      const guiasSnap = await getDocs(query(guiasRef, limit(30)));
      for (const gDoc of guiasSnap.docs) {
        const gData = gDoc.data() as Record<string, unknown>;
        guiasMap.set(gDoc.id, {
          guiaTatuador:
            typeof gData.guiaTatuador === 'string' ? gData.guiaTatuador : '',
          checklistTatuador: sanitizarListaCorta(
            gData.checklistTatuador,
            10,
            220,
          ),
        });
      }
    } catch {
      // Si el usuario no tiene permiso sobre guías internas, continuar sin ellas
    }
  }

  let tasaBcvPublica = 0;
  if (
    headerData &&
    typeof headerData.tasaBcvPublica === 'number' &&
    Number.isFinite(headerData.tasaBcvPublica) &&
    headerData.tasaBcvPublica >= 0
  ) {
    tasaBcvPublica = headerData.tasaBcvPublica;
  }

  // Para el panel del tatuador, leer la tasa unificada en vivo desde parametros/dinky
  if (!soloActivos && auth.currentUser) {
    try {
      const paramSnap = await getDoc(PARAMETROS_DOC);
      if (paramSnap.exists()) {
        const pData = paramSnap.data() as Record<string, unknown>;
        const tasaParam = Number(pData.Tasa_bcv);
        if (Number.isFinite(tasaParam) && tasaParam >= 0) {
          tasaBcvPublica = tasaParam;
        }
      }
    } catch {
      // Mantener tasaBcvPublica del documento de servicios si no hay lectura de parámetros
    }
  }

  if (!headerExists && serviciosSnap.empty) {
    const base = clonarCatalogoServiciosDefault();
    base.tasaBcvPublica = tasaBcvPublica;
    return { catalogo: base, existeEnDb: false };
  }

  const baseDefault = clonarCatalogoServiciosDefault();
  const condRaw =
    headerData?.condicionesGenerales &&
    typeof headerData.condicionesGenerales === 'object'
      ? (headerData.condicionesGenerales as Record<string, unknown>)
      : {};

  const condicionesGenerales: CondicionesGeneralesServicios = {
    notaPreciosBcv:
      typeof condRaw.notaPreciosBcv === 'string'
        ? condRaw.notaPreciosBcv
        : baseDefault.condicionesGenerales.notaPreciosBcv,
    notaGarantia:
      typeof condRaw.notaGarantia === 'string'
        ? condRaw.notaGarantia
        : baseDefault.condicionesGenerales.notaGarantia,
    whatsappPublico:
      typeof condRaw.whatsappPublico === 'string'
        ? condRaw.whatsappPublico
        : baseDefault.condicionesGenerales.whatsappPublico,
    instagramPublico:
      typeof condRaw.instagramPublico === 'string'
        ? condRaw.instagramPublico
        : baseDefault.condicionesGenerales.instagramPublico,
    autorHandle:
      typeof condRaw.autorHandle === 'string'
        ? condRaw.autorHandle
        : baseDefault.condicionesGenerales.autorHandle,
    ciudad:
      typeof condRaw.ciudad === 'string'
        ? condRaw.ciudad
        : baseDefault.condicionesGenerales.ciudad,
  };

  const ordenados = serviciosSnap.docs
    .map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }))
    .sort((a, b) => Number(a.data.orden ?? 0) - Number(b.data.orden ?? 0));

  const servicios: ServicioEstudioItem[] = ordenados.map(({ id, data }) => {
    const guia = guiasMap.get(id);
    const catRaw = typeof data.categoria === 'string' ? data.categoria : '';
    const imagenSegura = sanitizarImagenServicioUrl(data.imagenUrl);
    const precioUsdRaw =
      typeof data.precioUsd === 'number' &&
      Number.isFinite(data.precioUsd) &&
      data.precioUsd >= 0
        ? data.precioUsd
        : undefined;
    const varsRaw = Array.isArray(data.variables) ? data.variables : [];
    const variables = varsRaw
      .filter(
        (v): v is Record<string, unknown> =>
          Boolean(v && typeof v === 'object' && !Array.isArray(v)),
      )
      .slice(0, 14)
      .map((v) => ({
        clave:
          typeof v.clave === 'string'
            ? v.clave.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 50) || 'var'
            : 'var',
        etiqueta: typeof v.etiqueta === 'string' ? v.etiqueta.slice(0, 80) : '',
        valor: typeof v.valor === 'string' ? v.valor.slice(0, 220) : '',
        ...(typeof v.placeholder === 'string' && v.placeholder.trim()
          ? { placeholder: v.placeholder.slice(0, 80) }
          : {}),
      }));

    return {
      id,
      categoria: (CATEGORIAS_SERVICIO_VALIDAS.has(catRaw)
        ? catRaw
        : 'personalizado') as ServicioEstudioItem['categoria'],
      codigo: typeof data.codigo === 'string' ? data.codigo : '',
      titulo: typeof data.titulo === 'string' ? data.titulo : 'Servicio',
      subtitulo: typeof data.subtitulo === 'string' ? data.subtitulo : '',
      destacado: Boolean(data.destacado),
      activo: data.activo !== false,
      ...(imagenSegura ? { imagenUrl: imagenSegura } : {}),
      precioEtiqueta:
        typeof data.precioEtiqueta === 'string' ? data.precioEtiqueta : '',
      ...(precioUsdRaw !== undefined ? { precioUsd: precioUsdRaw } : {}),
      explicacionCliente:
        typeof data.explicacionCliente === 'string'
          ? data.explicacionCliente
          : '',
      incluyeCliente: sanitizarListaCorta(data.incluyeCliente, 10, 200),
      condicionesCliente:
        typeof data.condicionesCliente === 'string'
          ? data.condicionesCliente
          : '',
      guiaTatuador: guia?.guiaTatuador ?? '',
      checklistTatuador: guia?.checklistTatuador ?? [],
      mensajeWhatsApp:
        typeof data.mensajeWhatsApp === 'string' ? data.mensajeWhatsApp : '',
      variables,
    };
  });

  return {
    catalogo: {
      actualizadoEn:
        typeof headerData?.actualizadoEn === 'string'
          ? headerData.actualizadoEn
          : '',
      tasaBcvPublica,
      condicionesGenerales,
      servicios,
    },
    existeEnDb: true,
  };
}

export async function guardarCatalogoServiciosEstudio(
  catalogo: CatalogoServiciosEstudio,
  estudioId = SERVICIOS_ESTUDIO_PRINCIPAL_ID,
): Promise<CatalogoServiciosEstudio> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Debes iniciar sesión para guardar el catálogo de servicios.');
  }

  const idEstudio = sanitizarEstudioId(estudioId);
  const ahoraIso = new Date().toISOString();
  const correoEditor = recortar(user.email ?? '', 180).toLowerCase();
  const headerRef = doc(db, SERVICIOS_ESTUDIO_COL, idEstudio);
  const serviciosRef = collection(
    db,
    SERVICIOS_ESTUDIO_COL,
    idEstudio,
    SERVICIOS_ITEMS_SUBCOL,
  );
  const guiasRef = collection(
    db,
    SERVICIOS_ESTUDIO_COL,
    idEstudio,
    SERVICIOS_GUIAS_SUBCOL,
  );

  // Obtener la tasa BCV numérica unificada desde parametros/dinky
  let tasaBcvUnificada = 0;
  try {
    const paramSnap = await getDoc(PARAMETROS_DOC);
    if (paramSnap.exists()) {
      const tasaRaw = Number((paramSnap.data() as Record<string, unknown>).Tasa_bcv);
      if (Number.isFinite(tasaRaw) && tasaRaw >= 0) {
        tasaBcvUnificada = Math.min(tasaRaw, 100_000_000);
      }
    }
  } catch {
    // Usar el valor previo si no se pudo leer parametros/dinky
    if (
      typeof catalogo.tasaBcvPublica === 'number' &&
      Number.isFinite(catalogo.tasaBcvPublica) &&
      catalogo.tasaBcvPublica >= 0
    ) {
      tasaBcvUnificada = Math.min(catalogo.tasaBcvPublica, 100_000_000);
    }
  }

  let ownerUidFinal = user.uid;
  const headerPrevSnap = await getDoc(headerRef);
  if (headerPrevSnap.exists()) {
    const prevOwner = (headerPrevSnap.data() as Record<string, unknown>).ownerUid;
    if (typeof prevOwner === 'string' && prevOwner.trim()) {
      ownerUidFinal = prevOwner.trim();
    }
  }

  const condicionesLimpias: CondicionesGeneralesServicios = {
    notaPreciosBcv: recortar(catalogo.condicionesGenerales?.notaPreciosBcv, 400),
    notaGarantia: recortar(catalogo.condicionesGenerales?.notaGarantia, 320),
    whatsappPublico: recortar(catalogo.condicionesGenerales?.whatsappPublico, 40),
    instagramPublico: recortar(catalogo.condicionesGenerales?.instagramPublico, 80),
    autorHandle: recortar(catalogo.condicionesGenerales?.autorHandle, 80),
    ciudad: recortar(catalogo.condicionesGenerales?.ciudad, 80),
  };

  const serviciosLimpios: ServicioEstudioItem[] = (catalogo.servicios ?? [])
    .slice(0, 20)
    .map((s, idx) => {
      const id = sanitizarServicioId(s.id, `srv_${idx + 1}`);
      const imagenSegura = sanitizarImagenServicioUrl(s.imagenUrl);
      const precioUsdLimpio =
        typeof s.precioUsd === 'number' &&
        Number.isFinite(s.precioUsd) &&
        s.precioUsd >= 0
          ? Math.min(Math.round(s.precioUsd * 100) / 100, 1_000_000)
          : undefined;
      const variables = (Array.isArray(s.variables) ? s.variables : [])
        .slice(0, 14)
        .map((v, vIdx) => ({
          clave:
            sanitizarServicioId(v.clave, `var_${vIdx + 1}`).slice(0, 50),
          etiqueta: recortar(v.etiqueta, 80),
          valor: recortar(v.valor, 220),
          ...(v.placeholder?.trim()
            ? { placeholder: recortar(v.placeholder, 80) }
            : {}),
        }));

      return {
        id,
        categoria: CATEGORIAS_SERVICIO_VALIDAS.has(s.categoria)
          ? s.categoria
          : 'personalizado',
        codigo: recortar(s.codigo, 32),
        titulo: recortar(s.titulo, 120) || 'Servicio',
        subtitulo: recortar(s.subtitulo, 180),
        destacado: Boolean(s.destacado),
        activo: s.activo !== false,
        ...(imagenSegura ? { imagenUrl: imagenSegura } : {}),
        precioEtiqueta: recortar(s.precioEtiqueta, 60),
        ...(precioUsdLimpio !== undefined ? { precioUsd: precioUsdLimpio } : {}),
        explicacionCliente: recortar(s.explicacionCliente, 600),
        incluyeCliente: sanitizarListaCorta(s.incluyeCliente, 10, 200),
        condicionesCliente: recortar(s.condicionesCliente, 500),
        guiaTatuador: recortar(s.guiaTatuador, 700),
        checklistTatuador: sanitizarListaCorta(s.checklistTatuador, 10, 220),
        mensajeWhatsApp: recortar(s.mensajeWhatsApp, 160),
        variables,
      };
    });

  const idsActuales = new Set(serviciosLimpios.map((s) => s.id));
  const pathBase = `${SERVICIOS_ESTUDIO_COL}/${idEstudio}`;

  try {
    const [existingServicios, existingGuias] = await Promise.all([
      getDocs(query(serviciosRef, limit(50))),
      getDocs(query(guiasRef, limit(50))),
    ]);

    const batch = writeBatch(db);
    batch.set(headerRef, {
      estudioId: idEstudio,
      ownerUid: ownerUidFinal,
      tasaBcvPublica: tasaBcvUnificada,
      condicionesGenerales: condicionesLimpias,
      actualizadoEn: ahoraIso,
      ...(correoEditor ? { actualizadoPor: correoEditor } : {}),
    });

    for (const oldDoc of existingServicios.docs) {
      if (!idsActuales.has(oldDoc.id)) {
        batch.delete(oldDoc.ref);
      }
    }
    for (const oldGuia of existingGuias.docs) {
      if (!idsActuales.has(oldGuia.id)) {
        batch.delete(oldGuia.ref);
      }
    }

    serviciosLimpios.forEach((s, idx) => {
      batch.set(doc(serviciosRef, s.id), {
        id: s.id,
        estudioId: idEstudio,
        orden: idx,
        categoria: s.categoria,
        codigo: s.codigo,
        titulo: s.titulo,
        subtitulo: s.subtitulo,
        destacado: Boolean(s.destacado),
        activo: s.activo !== false,
        ...(s.imagenUrl ? { imagenUrl: s.imagenUrl } : {}),
        precioEtiqueta: s.precioEtiqueta,
        ...(s.precioUsd !== undefined ? { precioUsd: s.precioUsd } : {}),
        explicacionCliente: s.explicacionCliente,
        incluyeCliente: s.incluyeCliente,
        condicionesCliente: s.condicionesCliente,
        mensajeWhatsApp: s.mensajeWhatsApp,
        variables: s.variables,
        actualizadoEn: ahoraIso,
      });

      batch.set(doc(guiasRef, s.id), {
        id: s.id,
        estudioId: idEstudio,
        guiaTatuador: s.guiaTatuador,
        checklistTatuador: s.checklistTatuador,
        actualizadoEn: ahoraIso,
      });
    });

    await batch.commit();

    return {
      actualizadoEn: ahoraIso,
      tasaBcvPublica: tasaBcvUnificada,
      condicionesGenerales: condicionesLimpias,
      servicios: serviciosLimpios,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, pathBase);
  }
}




