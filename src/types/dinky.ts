import { BRAND_CONFIG } from '../config/marca.ts';

export interface Cliente {
  ID_cliente: string;
  Nombre: string;
  Correo: string;
  Teléfono: string;
  Nro_cedula: string;
  Edad: number | null;
  Género: string;
  Canal_captacion: string;
  Alergias: string;
  Consentimiento: boolean;
  Timestamp_consentimiento: string;
  Tipo_cliente: string;
  Notas: string;
  Estilo_deseado: string;
  Color_deseado: string;
  Nivel_detalle_deseado: string;
  Imagen_referencia_url: string;
  Fecha_registro: string;
  Veces_ritual?: number;
  Artistas_autorizados?: string[];
  // CONS.1 — Fotos de cédula (base64 comprimido en Firestore)
  Foto_cedula_frontal?: string;
  Foto_cedula_trasera?: string;
  // ORD.3 — Filtro corto demográfico post-revelación
  Ya_tatuado?: string;
  Cantidad_tatuajes?: string;
  Modificaciones?: string;
  Estilo_interes?: string;
  Estilo_interes_otro?: string;
  Tamano_ideal?: string;
  // INVIT.1 — Código de invitación pública usado en el registro
  Invitacion_codigo?: string;
}

export const YA_TATUADO_OPCIONES = ['Sí', 'No'] as const;
export const CANTIDAD_TATUAJES_OPCIONES = ['1-3', '4-10', 'Más de 10'] as const;
export const MODIFICACIONES_OPCIONES = ['Piercings', 'Expansiones', 'Ninguna'] as const;
export const ESTILO_INTERES_OPCIONES = [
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
] as const;

export const TAMANO_IDEAL_OPCIONES = [
  'Micro (hasta 4 cm)',
  'Pequeño (5-9 cm)',
  'Mediano (10-15 cm)',
  'Grande (16-25 cm)',
  'Pieza mayor / Manga (+25 cm)',
] as const;

export interface PiezaSesion {
  Bloque_I: string;
  Bloque_II: string;
  Bloque_III: string;
  Bloque_IV: string;
  Zona: string;
  Tamaño: string;
  Arquetipo: string;
  Presupuesto_estimado: string;
  Sesiones_recomendadas: string;
}

export interface HistorialEstadoItem {
  estado: string;
  timestamp: string;
  usuario: string;
}

export interface Sesion {
  ID_sesion: string;
  Cliente_ID: string;
  Correo_cliente: string;
  Fecha_sesión: string;
  Bloque_I: string;
  Bloque_II: string;
  Bloque_III: string;
  Bloque_IV: string;
  Detalle_V: string;
  Origen_V: string;
  Transformación_V: string;
  Nombre_V: string;
  Notas_sesión: string;
  Notas_internas?: string;
  Estilo: string;
  Tamaño: string;
  Zona: string;
  Sesiones_estimadas: string;
  Nivel_detalle: string;
  Cover_up: string;
  Monto_acordado: string;
  Tipo_monto?: string;
  Notas_pago?: string;
  Presupuesto_cliente?: string;
  Analisis_presupuesto?: string;
  Estado: string;
  Arquetipo: string;
  Consistencia: string;
  Estilo_recomendado: string;
  Tamaño_recomendado: string;
  Sesiones_recomendadas: string;
  Presupuesto_estimado: string;
  Frase_autor: string;
  Matiz_III: string;
  Codigo_cita?: string;
  Consistencia_peso?: string;
  Consistencia_ritmo?: string;
  Consistencia_vacio?: string;
  Consistencia_puntaje?: number | null;
  Piezas?: PiezaSesion[];
  Historial_estados?: HistorialEstadoItem[];
  // AG.1 — Agenda
  Hora_sesión?: string;
  Duracion_estimada?: number | null;
  // INV.7 — Pricing real
  Horas_estimadas?: number | null;
  // FIN.1 — Control financiero y señas/abonos
  Sena_monto?: string;
  Sena_fecha?: string;
  Sena_metodo?: string;
  Saldo_pendiente?: string;
  Moneda?: string;
  Tasa_bcv?: string;
  Fecha_abono?: string;
  Metodo_pago?: string;
  // SEG.1 — Seguimiento de diseño y post-cuidado
  Boceto_estado?: string;
  Boceto_fecha_aprobacion?: string;
  Boceto_notas?: string;
  Curacion_limpieza?: boolean;
  Curacion_crema?: boolean;
  Curacion_proteccion?: boolean;
  Fecha_retoque?: string;
  Curacion_notas?: string;
  // REM.1 — Recordatorios automáticos
  Recordatorio_48h_estado?: string;
  Recordatorio_48h_para?: string;
  Recordatorio_48h_enviado_at?: string;
  // MULTI.1 — Multi-artista
  Artista_ID?: string;
  // GCAL.1 — Integración con Google Calendar
  Google_calendar_event_id?: string;
  // MAT.1 — Material usado real por sesión
  Material_usado?: MaterialUsadoItem[];
  // AGEND.1 & CONS.1 — Consulta presencial y firmas digitales
  Pendiente_consulta?: boolean;
  Firma_cliente?: string;
  Firma_tutor?: string;
  Firma_tatuador?: string;
  // INVIT.1 — Código de invitación pública usado al agendar/descubrir
  Invitacion_codigo?: string;
  // FLUJO.1 — Ejecución en vivo, cierre guiado y merma de materiales
  Material_planeado?: MaterialUsadoItem[];
  Merma_resumen?: MermaItem[];
  Hora_inicio_real?: string;
  Hora_cierre_real?: string;
  Duracion_real_min?: number | null;
  Resultado_diseno?: ResultadoDisenoSesion;
  Necesita_retoque?: boolean | null;
  Nota_cliente_cierre?: string;
}

export type ResultadoDisenoSesion = '' | 'Aprobado' | 'Pendiente de retoque';

export interface MaterialUsadoItem {
  item_id: string;
  cantidad: number;
  unidad: UnidadInventario | string;
}

export interface MermaItem {
  item_id: string;
  unidad: UnidadInventario | string;
  planeado: number;
  usado: number;
  merma: number;
}

export type TipoBloqueoAgenda =
  | 'Viaje'
  | 'Descanso'
  | 'Sesión diagnóstica'
  | 'Otro';

export const TIPOS_BLOQUEO_AGENDA: readonly TipoBloqueoAgenda[] = [
  'Viaje',
  'Descanso',
  'Sesión diagnóstica',
  'Otro',
] as const;

export interface BloqueoAgenda {
  ID_bloqueo: string;
  Fecha: string;
  Hora_inicio: string;
  Hora_fin: string;
  Tipo: TipoBloqueoAgenda;
  Motivo: string;
  Notas?: string;
  Artista_ID: string;
  Creado_por: string;
  Creado_en?: string;
}

export type RolArtista = 'Dueño' | 'Artista' | 'Asistente';
export type EstadoArtista = 'Activo' | 'Inactivo';

export const ROLES_ARTISTA: readonly RolArtista[] = [
  'Dueño',
  'Artista',
  'Asistente',
] as const;

export const ESTADOS_ARTISTA: readonly EstadoArtista[] = [
  'Activo',
  'Inactivo',
] as const;

export interface Artista {
  UID: string;
  Nombre: string;
  Correo: string;
  Teléfono?: string;
  Rol: RolArtista;
  Estado: EstadoArtista;
  Creado_en?: string;
  Actualizado_en?: string;
}

export interface ArtistaSesionActual {
  uid: string;
  nombre: string;
  correo: string;
  rol: RolArtista;
  estado: EstadoArtista;
  esDueno: boolean;
}

export interface AccesoAutorizado {
  Correo: string;
  Nombre: string;
  Teléfono?: string;
  Rol: RolArtista;
  Estado: EstadoArtista;
  UID_vinculado?: string;
  Creado_en?: string;
  Actualizado_en?: string;
}

// INV.1 + INV.9 — Inventario y recetario (categorías/unidades estándar + legacy)
export const CATEGORIAS_ITEM_INVENTARIO = [
  'Maquinaria',
  'Aguja',
  'Cartucho',
  'Tinta',
  'Preparación',
  'Proceso',
  'Bioseguridad',
  'Aftercare',
  'Práctica',
  'Mobiliario',
  'Guante',
  'Apósito',
  'Otro',
] as const;
export type CategoriaItemInventario = (typeof CATEGORIAS_ITEM_INVENTARIO)[number];

export const TIPOS_ITEM_INVENTARIO = ['Consumible', 'Equipo'] as const;
export type TipoItemInventario = (typeof TIPOS_ITEM_INVENTARIO)[number];

export const UNIDADES_INVENTARIO = [
  'Unidad',
  'Caja',
  'Botella',
  'ml',
  'Rollo',
  'Par',
  'Hoja',
  'Set',
  'Otro',
] as const;
export type UnidadInventario = (typeof UNIDADES_INVENTARIO)[number];

export const TIPOS_MOVIMIENTO_INVENTARIO = [
  'Entrada',
  'Salida',
  'Ajuste',
] as const;
export type TipoMovimientoInventario =
  (typeof TIPOS_MOVIMIENTO_INVENTARIO)[number];

export interface InventarioItem {
  ID_item: string;
  Nombre: string;
  Categoría: CategoriaItemInventario;
  Tipo?: TipoItemInventario;
  Unidad: UnidadInventario;
  Stock_actual: number;
  Stock_minimo: number;
  Precio_unitario: number;
  Proveedor_ID?: string;
  Notas?: string;
  Fecha_actualizacion: string;
}

export interface RecetaInventario {
  ID_receta: string;
  Estilo: string;
  Item_ID: string;
  Cantidad_necesaria: number;
  Unidad: UnidadInventario | string;
}

export interface MovimientoInventario {
  ID_movimiento: string;
  Item_ID: string;
  Tipo: TipoMovimientoInventario;
  Cantidad: number;
  Fecha: string;
  Motivo: string;
  Sesion_ID?: string;
}

// INV.4 — Proveedores
export interface ProveedorInventario {
  ID_proveedor: string;
  Nombre: string;
  Contacto: string;
  Teléfono: string;
  Correo: string;
  Dirección?: string;
  Notas?: string;
  Fecha_registro: string;
}

// INV.5 — Parámetros del estudio (parametros/dinky)
export const MONEDAS_BASE_PARAMETROS = ['USD', 'EUR', 'Bs a tasa BCV'] as const;
export type MonedaBaseParametros = (typeof MONEDAS_BASE_PARAMETROS)[number];

// TUT.1 — Modo de operación del sistema
export const MODOS_SISTEMA = ['independiente', 'estudio'] as const;
export type ModoSistema = (typeof MODOS_SISTEMA)[number];

// FIN.2 — Modelo de negocio, máquina, alquiler, margen de ganancia y reinversión
export const MODELOS_NEGOCIO = ['independiente', 'estudio'] as const;
export type ModeloNegocio = (typeof MODELOS_NEGOCIO)[number];

export const TIPOS_MAQUINA = ['rotativa', 'bobina', 'pen', 'mixta'] as const;
export type TipoMaquina = (typeof TIPOS_MAQUINA)[number];

export const ALQUILER_ESPACIO_OPCIONES = [
  'no',
  'por_dia',
  'por_cliente',
  'porcentaje',
] as const;
export type AlquilerEspacioTipo = (typeof ALQUILER_ESPACIO_OPCIONES)[number];

export interface ParametrosEstudio {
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
  Actualizado_en?: string;
  Actualizado_por?: string;
}

export const PARAMETROS_ESTUDIO_INICIAL: ParametrosEstudio = {
  Costo_hora: 0,
  Margen_seguridad: 15,
  Moneda_base: 'USD',
  Tasa_bcv: 0,
  Horas_sesion_estandar: 2,
  Notas: '',
  Codigo_pais: 'VE',
  Modelo_negocio: 'independiente',
  Tipo_maquina: 'rotativa',
  Alquiler_espacio: 'no',
  Alquiler_monto: 0,
  Margen_ganancia_estandar: 30,
  Reinversion_materiales: 15,
  Actualizado_en: '',
  Actualizado_por: '',
};

export const MONEDAS_SESION_OPCIONES = ['USD', 'Bs a tasa BCV'] as const;
export type MonedaSesion = (typeof MONEDAS_SESION_OPCIONES)[number] | '';

export const METODOS_PAGO_OPCIONES = [
  'Efectivo',
  'Pago Móvil',
  'Transferencia',
  'Zelle',
  'Binance / USDT',
  'Otro',
] as const;

export const ESTADOS_BOCETO_OPCIONES = [
  'Pendiente',
  'Enviado',
  'Aprobado',
  'Rechazado',
] as const;
export type EstadoBoceto = (typeof ESTADOS_BOCETO_OPCIONES)[number] | '';

export const ESTADOS_RECORDATORIO_48H = [
  'Pendiente',
  'Programado',
  'Enviado',
  'Omitido',
] as const;
export type EstadoRecordatorio48h =
  | (typeof ESTADOS_RECORDATORIO_48H)[number]
  | '';

export interface CitaPublica {
  Codigo_cita: string;
  Sesion_ID: string;
  Fecha_sesión: string;
  Zona: string;
  Arquetipo: string;
  Estado: string;
}

export interface PerfilEstudio {
  nombreTatuador: string;
  telefono: string;
  correo: string;
  instagram: string;
  whatsapp: string;
  direccion: string;
  horarios: string;
  donacionesActivas?: boolean;
  binanceUrl?: string;
  donacionesNota?: string;
  actualizadoEn?: string;
}

export const ARQUETIPOS_PORTAFOLIO_OPCIONES = [
  'General',
  'Estructuralista',
  'Alquimista',
  'Centinela',
  'Nómada',
  'Ancla',
  'Observador',
] as const;

export type ArquetipoPortafolio = (typeof ARQUETIPOS_PORTAFOLIO_OPCIONES)[number];

export const ESTILOS_CHECKLIST_ARTISTA = [
  'Línea fina / Geométrico',
  'Orgánico / Fluido',
  'Alto contraste / Blackwork',
  'Realismo / Retrato',
  'Color / Neotradicional',
  'Puntillismo',
  'Tradicional / Old School',
  'Japonés / Irezumi',
  'Minimalista',
  'Lettering',
  'Cover-up',
  'Catálogo / Flash',
] as const;

export const MODALIDADES_SERVICIO_OPCIONES = [
  'Sistema de abono / seña',
  'Pago al finalizar la sesión',
  'Sistema de referidos',
  'Paquetes / múltiples sesiones',
  'Diseño personalizado incluido',
  'Retoque incluido (30 días)',
  'Citas privadas 1 a 1',
  'Sesiones flash el mismo día',
  'Asesoría previa sin costo',
  'Atención bajo presupuesto',
] as const;

export interface PerfilInvitacion {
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
  Actualizado_en?: string;
}

export type EstadoCapturaInvitado =
  | 'entrada'
  | 'en_progreso'
  | 'arquetipo_listo'
  | 'cita_solicitada'
  | 'importada';

export interface CapturaInvitado {
  ID_envio: string;
  Invitacion_codigo: string;
  Artista_ID: string;
  Artista_nombre: string;
  Estado: EstadoCapturaInvitado;
  Nombre: string;
  Correo: string;
  Telefono: string;
  Edad: string;
  Mayor_de_edad: string;
  Ya_tatuado: string;
  Cantidad_tatuajes: string;
  Modificaciones: string;
  Estilo_interes: string;
  Estilo_interes_otro: string;
  Tamano_ideal: string;
  Bloque_I: string;
  Bloque_II: string;
  Bloque_III: string;
  Bloque_IV: string;
  Matiz_III: string;
  Intento_1: string;
  Intento_2: string;
  Categoria_verbalizacion: string;
  Arquetipo: string;
  Estilo_recomendado: string;
  Fecha_tentativa: string;
  Zona: string;
  Idea: string;
  Presupuesto: string;
  WhatsApp_abierto: boolean;
  Actualizaciones: number;
  Creado_at?: string;
  Actualizado_at?: string;
  Cliente_ID?: string;
  Sesion_ID?: string;
}

export const DIAS_SEMANA_CORTOS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;
export const DIAS_SEMANA_NOMBRES = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
] as const;

export type EstadoLaboralArtista =
  | 'activo'
  | 'en_sesion'
  | 'en_diseno'
  | 'en_espera'
  | 'inactivo';

export const ESTADOS_LABORALES_ARTISTA: readonly {
  id: EstadoLaboralArtista;
  etiqueta: string;
  detalle: string;
  enLaburo: boolean;
}[] = [
  { id: 'activo', etiqueta: 'Activo', detalle: 'Disponible para recibir consultas', enLaburo: true },
  { id: 'en_sesion', etiqueta: 'En sesión', detalle: 'Tatuando en este momento', enLaburo: true },
  { id: 'en_diseno', etiqueta: 'En diseño', detalle: 'Preparando bocetos y propuestas', enLaburo: true },
  { id: 'en_espera', etiqueta: 'En espera', detalle: 'Entre turnos o en pausa breve', enLaburo: true },
  { id: 'inactivo', etiqueta: 'Inactivo', detalle: 'Fuera de turno', enLaburo: false },
] as const;

export interface HorarioArtista {
  Artista_ID: string;
  Dias_activos: number[];
  Hora_inicio: string;
  Hora_fin: string;
  Sincronizar_invitacion: boolean;
  Estado_laboral?: EstadoLaboralArtista;
  Actualizado_en?: string;
}

export type EstadoTurnoTrabajo = 'activo' | 'finalizado';

export interface TurnoTrabajo {
  ID_turno: string;
  Artista_ID: string;
  Fecha: string;
  Inicio_at: string;
  Fin_at?: string;
  Duracion_min: number;
  Estado: EstadoTurnoTrabajo;
  Entradas_snapshot: number;
  Arquetipos_snapshot: number;
}

export interface ErrorLogEntry {
  id: string;
  Timestamp: string;
  TimestampMs: number;
  Mensaje: string;
  Contexto: string;
  Usuario: string;
  Stack?: string;
}

export interface SesionLogEntry {
  id: string;
  Sesion_ID: string;
  Campo: string;
  Valor_anterior: string;
  Valor_nuevo: string;
  Usuario: string;
  Timestamp: string;
  TimestampMs: number;
  Motivo?: string;
}

export const MARCA_MIGRACION_PENDIENTE = '[Migración pendiente]';

export interface ResultadoMigracionSesion {
  sesion: Sesion;
  migrada: boolean;
  metodo: 'ya_migrada' | 'extraida' | 'vacia_pendiente' | 'sin_permisos';
  mensaje: string;
}

export interface BackupExportResult {
  nombreArchivo: string;
  fecha: string;
  exportadoEn: string;
  conteos: {
    clientes: number;
    sesiones: number;
    correos_unicos: number;
    contadores: number;
    perfil_estudio: number;
    clientes_recurrentes_publico: number;
    citas_publicas: number;
    sesion_codigos: number;
    errores: number;
    bloqueos: number;
    artistas: number;
    logs: number;
    items: number;
    recetas: number;
    movimientos: number;
    proveedores: number;
    parametros: number;
  };
  payload: {
    metadata: {
      app: string;
      exportadoEn: string;
      fecha: string;
      exportadoPor: string;
      version: number;
      conteos: {
        clientes: number;
        sesiones: number;
        correos_unicos: number;
        contadores: number;
        perfil_estudio: number;
        clientes_recurrentes_publico: number;
        citas_publicas: number;
        sesion_codigos: number;
        errores: number;
        bloqueos: number;
        artistas: number;
        logs: number;
        items: number;
        recetas: number;
        movimientos: number;
        proveedores: number;
        parametros: number;
      };
      notas: string[];
    };
    colecciones: {
      clientes: Array<Record<string, unknown>>;
      sesiones: Array<Record<string, unknown>>;
      correos_unicos: Array<Record<string, unknown>>;
      contadores: Array<Record<string, unknown>>;
      perfil_estudio: Array<Record<string, unknown>>;
      clientes_recurrentes_publico: Array<Record<string, unknown>>;
      citas_publicas: Array<Record<string, unknown>>;
      sesion_codigos: Array<Record<string, unknown>>;
      errores: Array<Record<string, unknown>>;
      bloqueos: Array<Record<string, unknown>>;
      artistas: Array<Record<string, unknown>>;
      logs: Array<Record<string, unknown>>;
      items: Array<Record<string, unknown>>;
      recetas: Array<Record<string, unknown>>;
      movimientos: Array<Record<string, unknown>>;
      proveedores: Array<Record<string, unknown>>;
      parametros: Array<Record<string, unknown>>;
    };
  };
}

export const PERFIL_ESTUDIO_INICIAL: PerfilEstudio = {
  nombreTatuador: BRAND_CONFIG.nombreCorto,
  telefono: '',
  correo: BRAND_CONFIG.correoContacto,
  instagram: '',
  whatsapp: '',
  direccion: '',
  horarios: '',
  donacionesActivas: true,
  binanceUrl: 'https://app.binance.com/uni-qr/SLEpwzHd',
  donacionesNota:
    'Escanea el código QR con tu app de Binance, o haz clic en el botón para donar. El monto es flexible.',
  actualizadoEn: '',
};

export const BLOQUE_I_OPCIONES = [
  'I.A Línea Recta',
  'I.B Mancha',
  'I.C Núcleo Orgánico',
  'I.D Vacío',
] as const;

export const BLOQUE_II_OPCIONES = [
  'II.A Umbral',
  'II.B Escudo',
  'II.C Espejo',
  'II.D Eje',
] as const;

export const BLOQUE_III_OPCIONES = [
  'III.A La Expansión',
  'III.B La Contracción',
  'III.C El Camino',
  'III.D Fragmentado',
] as const;

export const BLOQUE_IV_OPCIONES = [
  'IV.A El Peso',
  'IV.B El Ritmo',
  'IV.C La Ausencia',
  'IV.D El Espacio',
] as const;

export const CONSISTENCIA_PESO_OPCIONES = [
  { value: 'Explicó', label: 'Explicó (+2)', puntos: 2 },
  { value: 'No supo', label: 'No supo (+1)', puntos: 1 },
  { value: 'Todas iguales', label: 'Todas iguales (0)', puntos: 0 },
] as const;

export const CONSISTENCIA_RITMO_OPCIONES = [
  { value: 'Natural', label: 'Natural (+2)', puntos: 2 },
  { value: 'Un poco forzado', label: 'Un poco forzado (+1)', puntos: 1 },
  { value: 'Muy forzado', label: 'Muy forzado (0)', puntos: 0 },
] as const;

export const CONSISTENCIA_VACIO_OPCIONES = [
  { value: 'Cubren', label: 'Cubren (+2)', puntos: 2 },
  { value: 'Falta algo', label: 'Falta algo (+1)', puntos: 1 },
  { value: 'Falta algo importante', label: 'Falta algo importante (0)', puntos: 0 },
] as const;

export const CATEGORIAS_VERBALIZACION = [
  'Animal',
  'Planta',
  'Objeto',
  'Símbolo',
  'Paisaje',
  'Abstracto',
] as const;

export type CategoriaVerbalizacion = (typeof CATEGORIAS_VERBALIZACION)[number];

export const CONFIRMACIONES_VERBALIZACION = ['Sí', 'No', 'Parcial'] as const;

export type ConfirmacionVerbalizacion =
  (typeof CONFIRMACIONES_VERBALIZACION)[number];

export type OrigenRespuestaRitual =
  | 'Original'
  | 'Guiada'
  | 'Recomendada'
  | 'Categoría'
  | 'Azar';

export type MarcaCalidadRitual =
  | 'Resultado sólido'
  | 'Resultado con apoyo'
  | 'Resultado a validar en consulta';

export interface OrigenesRitual {
  Bloque_I?: OrigenRespuestaRitual | '';
  Bloque_II?: OrigenRespuestaRitual | '';
  Bloque_III?: OrigenRespuestaRitual | '';
  Bloque_IV?: OrigenRespuestaRitual | '';
  Intento_1?: OrigenRespuestaRitual | '';
  Intento_2?: OrigenRespuestaRitual | '';
  Categoria?: OrigenRespuestaRitual | '';
}

export interface VerbalizacionGuiada {
  Intento_1: string;
  Intento_2: string;
  Categoria: string;
  Intento_3: string;
  Intento_3_confirmacion: string;
  Sintesis_figura: string;
  Confirmacion_cliente: string;
  Observaciones_verbalizacion: string;
  Origenes?: OrigenesRitual;
  Calidad_resultado?: MarcaCalidadRitual | '';
}

export const DETALLE_V_OPCIONES = [
  'Centro',
  'Borde',
  'Luz/Brillo',
  'Sombra',
] as const;

export const ORIGEN_V_OPCIONES = [
  'Destello',
  'Imagen conocida',
  'Sensación corporal',
] as const;

export const TRANSFORMACION_V_OPCIONES = [
  'Más nítido / definido',
  'Más difuso / suave',
  'Más oscuro / intenso',
  'Más luminoso / brillante',
  'No aplica / No lo sé',
] as const;

export const GENERO_OPCIONES = [
  'Masculino',
  'Femenino',
  'Otro',
  'Prefiero no decirlo',
] as const;

export const CANAL_CAPTACION_REFERIDO =
  'Referido por un cliente del estudio' as const;

export const CANAL_CAPTACION_OTRO_PREFIX = 'Otro: ' as const;

export const CANAL_CAPTACION_OPCIONES = [
  'Instagram',
  'WhatsApp',
  'Recomendación de amigo',
  'Universidad (UCV)',
  CANAL_CAPTACION_REFERIDO,
  'Otro',
] as const;

export const CANAL_CAPTACION_PUBLICO_OPCIONES = CANAL_CAPTACION_OPCIONES.filter(
  (op) => op !== CANAL_CAPTACION_REFERIDO,
);

export const ANTICOAGULANTES_OPCIONES = ['Sí', 'No'] as const;

export const CONDICION_PIEL_OPCIONES = ['Sí', 'No', 'No lo sé'] as const;

export const SI_NO_OPCIONES = ['Sí', 'No'] as const;

export const SI_NO_NO_SE_OPCIONES = ['Sí', 'No', 'No lo sé'] as const;

export const EMBARAZO_LACTANCIA_OPCIONES = [
  'Sí',
  'No',
  'No aplica',
] as const;

export const ESTILO_DESEADO_OPCIONES = [
  'Línea fina / Geométrico',
  'Orgánico / Fluido',
  'Alto contraste / Blackwork',
  'Realismo / Retrato',
  'Color / Neotradicional',
  'Puntillismo',
  'No lo sé / Recomiéndame',
] as const;

export const ESTILOS_SESION_ESTANDAR = [
  'Tradicional / Old School',
  'Neotradicional',
  'Blackwork',
  'Fine Line / Minimalista',
  'Realismo',
  'Japonés / Irezumi',
  'Geométrico',
  'New School',
  'Acuarela',
  'Tribal',
  'Lettering',
  'Sticker / Doodle',
  'Cyber Sigilism',
] as const;

export const ESTILO_SESION_OTRO = 'Otro (especificar)' as const;

export const ESTILOS_SESION_OPCIONES = [
  ...ESTILOS_SESION_ESTANDAR,
  ESTILO_SESION_OTRO,
] as const;

export const ESTILOS_RECETA_OPCIONES = [
  'Línea fina',
  'Blackwork',
  'Color',
  'Realismo',
  'Cover-up',
  ...ESTILOS_SESION_ESTANDAR.filter(
    (e) => e !== 'Blackwork' && e !== 'Realismo',
  ),
  ESTILO_SESION_OTRO,
] as const;

export const TAMANOS_SESION_ESTANDAR = [
  'Pequeño (5-10 cm)',
  'Mediano (10-15 cm)',
  'Grande (15-20 cm)',
  'Muy grande (20-30 cm)',
] as const;

export const TAMANO_SESION_OTRO = 'Otro (especificar en cm)' as const;

export const TAMANOS_SESION_OPCIONES = [
  ...TAMANOS_SESION_ESTANDAR,
  TAMANO_SESION_OTRO,
] as const;

export const ZONAS_CUERPO_ESTANDAR = [
  'Antebrazo',
  'Brazo',
  'Muñeca',
  'Mano',
  'Dedo',
  'Espalda alta',
  'Espalda baja',
  'Pecho',
  'Costillas',
  'Muslo',
  'Pantorrilla',
  'Tobillo',
  'Pie',
  'Cuello',
  'Nuca',
  'Detrás de la oreja',
  'Cadera',
  'Glúteo',
] as const;

export const ZONA_CUERPO_OTRO = 'Otro (especificar)' as const;

export const ZONAS_CUERPO_OPCIONES = [
  ...ZONAS_CUERPO_ESTANDAR,
  ZONA_CUERPO_OTRO,
] as const;

export const RANGOS_PRESUPUESTO_OPCIONES = [
  '$20-$40',
  '$40-$70',
  '$70-$100',
  '$100-$150',
  '$150+',
] as const;

export const TIPOS_MONTO_OPCIONES = [
  'Fijo',
  'Por sesión',
  'A convenir',
  'Permuta',
  'Seña + saldo',
] as const;

export type TipoMonto = (typeof TIPOS_MONTO_OPCIONES)[number];

export const COLOR_DESEADO_OPCIONES = [
  'Solo negro y grises',
  'Color selectivo',
  'Color completo',
  'No lo sé / Recomiéndame',
] as const;

export const NIVEL_DETALLE_DESEADO_OPCIONES = [
  'Simple / Minimalista',
  'Detalle medio',
  'Muy detallado',
] as const;

export const TIPO_CLIENTE_OPCIONES = [
  'Nuevo',
  'Recurrente',
  'VIP',
  'Artista',
  'Promocional',
] as const;

export const ESTADOS_SESION = [
  'Pendiente',
  'Confirmada',
  'En proceso',
  'Finalizada',
  'Cancelada',
] as const;

export const ARQUETIPOS_OPCIONES = [
  'Estructuralista',
  'Alquimista',
  'Centinela',
  'Nómada',
  'Ancla',
  'Observador',
  'No definido',
] as const;

export const CONSENTIMIENTO_TEXTO = BRAND_CONFIG.legal.consentimientoFormulario;

export const CONDICIONES_ABONO_TEXTO = `Abono del 50% del total para reservar tu cita:
- 30% reserva de espacio (no reembolsable, no transferible).
- 20% material (queda a tu favor si cancelas, aplicable a una nueva cita pagando de nuevo el 30% de reserva de espacio).
El 50% restante se paga el día de la cita.

Reagendado: 1 vez, con al menos 48 horas de anticipación.
Si reagendas dentro de la ventana, tu abono se mantiene.
Si reagendas fuera de la ventana o no te presentas, pierdes el 30% de reserva de espacio y solo queda el 20% de material a tu favor.

Vigencia del abono: 45 días desde el pago.
Precios en USD referencial. Pago en Bs a tasa BCV del día. Saldo en USD.`;

export const RESUMEN_CONDICIONES_REAGENDADO_TEXTO = `Reagendas con más de 48 horas: tu abono se mantiene.
Si reagendas por segunda vez o fuera de la ventana de 48 horas: pierdes el 30% de reserva de espacio y solo queda el 20% de material a tu favor para una nueva cita.
Vigencia del abono: 45 días desde el pago.`;

export const STUDIO_OWNER_EMAIL = BRAND_CONFIG.correoContacto;

// Sincronizado con firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  cliente: {
    ID_cliente: 128,
    Nombre: 160,
    Correo: 180,
    Teléfono: 40,
    Nro_cedula: 40,
    Género: 40,
    Canal_captacion: 80,
    Alergias: 500,
    Timestamp_consentimiento: 64,
    Tipo_cliente: 60,
    Notas: 2000,
    Estilo_deseado: 100,
    Color_deseado: 80,
    Nivel_detalle_deseado: 80,
    Imagen_referencia_url: 500,
    Fecha_registro: 64,
    Foto_cedula_frontal: 350000,
    Foto_cedula_trasera: 350000,
    Ya_tatuado: 10,
    Cantidad_tatuajes: 20,
    Modificaciones: 30,
    Estilo_interes: 40,
    Estilo_interes_otro: 80,
    Tamano_ideal: 40,
    Invitacion_codigo: 48,
  },
  sesion: {
    ID_sesion: 128,
    Cliente_ID: 128,
    Correo_cliente: 180,
    Fecha_sesión: 64,
    Bloque_I: 100,
    Bloque_II: 100,
    Bloque_III: 120,
    Bloque_IV: 100,
    Detalle_V: 120,
    Origen_V: 100,
    Transformación_V: 100,
    Nombre_V: 160,
    Notas_sesión: 4000,
    Notas_internas: 4000,
    Estilo: 120,
    Tamaño: 80,
    Zona: 160,
    Sesiones_estimadas: 40,
    Nivel_detalle: 80,
    Cover_up: 40,
    Monto_acordado: 60,
    Tipo_monto: 40,
    Notas_pago: 500,
    Presupuesto_cliente: 80,
    Analisis_presupuesto: 1000,
    Estado: 60,
    Arquetipo: 60,
    Consistencia: 40,
    Estilo_recomendado: 120,
    Tamaño_recomendado: 80,
    Sesiones_recomendadas: 40,
    Presupuesto_estimado: 60,
    Frase_autor: 500,
    Matiz_III: 40,
    Codigo_cita: 6,
    Consistencia_peso: 40,
    Consistencia_ritmo: 40,
    Consistencia_vacio: 40,
    Hora_sesión: 5,
    maxHorasEstimadas: 240,
    Sena_monto: 40,
    Sena_fecha: 32,
    Sena_metodo: 60,
    Saldo_pendiente: 40,
    Moneda: 32,
    Tasa_bcv: 32,
    Fecha_abono: 32,
    Metodo_pago: 60,
    Boceto_estado: 32,
    Boceto_fecha_aprobacion: 32,
    Boceto_notas: 1000,
    Fecha_retoque: 32,
    Curacion_notas: 1000,
    Recordatorio_48h_estado: 32,
    Recordatorio_48h_para: 64,
    Recordatorio_48h_enviado_at: 64,
    Artista_ID: 128,
    Google_calendar_event_id: 256,
    maxMaterialUsadoItems: 40,
    maxMaterialUsadoCantidad: 1000000,
    Firma_cliente: 150000,
    Firma_tutor: 150000,
    Firma_tatuador: 150000,
    Invitacion_codigo: 48,
    Hora_inicio_real: 64,
    Hora_cierre_real: 64,
    maxDuracionRealMin: 1440,
    Resultado_diseno: 40,
    Nota_cliente_cierre: 1000,
    maxMermaItems: 40,
  },
  bloqueo: {
    ID_bloqueo: 128,
    Fecha: 10,
    Hora_inicio: 5,
    Hora_fin: 5,
    Motivo: 200,
    Notas: 500,
    Artista_ID: 128,
    Creado_por: 128,
  },
  artista: {
    UID: 128,
    Nombre: 120,
    Correo: 180,
    Teléfono: 40,
  },
  accesoAutorizado: {
    Correo: 180,
    Nombre: 120,
    Teléfono: 40,
    UID_vinculado: 128,
  },
  inventarioItem: {
    ID_item: 128,
    Nombre: 160,
    Categoria: 40,
    Tipo: 24,
    Unidad: 24,
    Proveedor_ID: 128,
    Notas: 1000,
    maxCantidad: 10000000,
  },
  receta: {
    ID_receta: 128,
    Estilo: 120,
    Item_ID: 128,
    Unidad: 24,
    maxCantidad: 1000000,
  },
  movimiento: {
    ID_movimiento: 128,
    Item_ID: 128,
    Tipo: 24,
    Motivo: 300,
    Sesion_ID: 128,
    maxCantidad: 10000000,
  },
  proveedor: {
    ID_proveedor: 128,
    Nombre: 160,
    Contacto: 120,
    Teléfono: 40,
    Correo: 180,
    Dirección: 300,
    Notas: 1000,
  },
  parametros: {
    maxCostoHora: 1000000,
    maxMargenSeguridad: 1000,
    maxTasaBcv: 100000000,
    maxHorasSesion: 24,
    maxAlquilerMonto: 1000000,
    maxMargenGanancia: 1000,
    maxReinversionMateriales: 100,
    Moneda_base: 32,
    Notas: 500,
    Nombre_estudio: 120,
    maxCantidadArtistas: 100,
    Codigo_pais: 8,
    Actualizado_por: 180,
  },
  citaPublica: {
    Codigo_cita: 6,
    Sesion_ID: 128,
    Fecha_sesión: 64,
    Zona: 160,
    Arquetipo: 60,
    Estado: 60,
  },
  pieza: {
    Bloque_I: 100,
    Bloque_II: 100,
    Bloque_III: 120,
    Bloque_IV: 100,
    Zona: 160,
    Tamaño: 80,
    Arquetipo: 60,
    Presupuesto_estimado: 60,
    Sesiones_recomendadas: 40,
  },
  log: {
    Sesion_ID: 128,
    Campo: 80,
    Valor_anterior: 500,
    Valor_nuevo: 500,
    Usuario: 180,
    Motivo: 500,
  },
  historialEstado: {
    maxItems: 30,
    estado: 60,
    timestamp: 64,
    usuario: 180,
  },
  manualProgreso: {
    Alcance_ID: 128,
    maxPasos: 60,
    pasoKey: 48,
    PASO_KEY_PATTERN: /^[a-z0-9_-]+$/,
    Actualizado_por: 180,
  },
  recordatorioRespuestas: {
    Sesion_ID: 128,
    Artista_ID: 128,
    Actualizado_por: 180,
  },
} as const;

export function sesionTieneArquetipoPendienteDeAnalizar(sesion: Sesion): boolean {
  const bloquesBaseCompletos = Boolean(
    sesion.Bloque_I.trim() &&
      sesion.Bloque_II.trim() &&
      sesion.Bloque_III.trim() &&
      sesion.Bloque_IV.trim(),
  );
  const arquetipoDefinido = Boolean(
    sesion.Arquetipo.trim() && sesion.Arquetipo.trim() !== 'No definido',
  );
  const faltaBloqueV = Boolean(
    !sesion.Detalle_V.trim() ||
      !sesion.Origen_V.trim() ||
      !sesion.Transformación_V.trim() ||
      !sesion.Nombre_V.trim(),
  );

  return bloquesBaseCompletos && arquetipoDefinido && faltaBloqueV;
}
