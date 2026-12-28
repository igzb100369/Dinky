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

import {
  PERFILES_INVITACION_COL,
  ARTISTAS_COL,
  recortar,
  assertStudioOwnerAuth,
  sanitizarEstadoLaboral,
  PERFIL_ESTUDIO_COL,
  timestampAIso,
  HORA_HHMM_REGEX,
} from './_core';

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
