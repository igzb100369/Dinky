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
  Estilo: string;
  Tamaño: string;
  Zona: string;
  Sesiones_estimadas: string;
  Nivel_detalle: string;
  Cover_up: string;
  Monto_acordado: string;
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
}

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
  actualizadoEn?: string;
}

export const PERFIL_ESTUDIO_INICIAL: PerfilEstudio = {
  nombreTatuador: 'DINKY',
  telefono: '',
  correo: 'IbrahimGomez13@gmail.com',
  instagram: '',
  whatsapp: '',
  direccion: '',
  horarios: '',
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
  'III.A La Escala - Grande',
  'III.B La Escala - Pequeño',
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

export interface VerbalizacionGuiada {
  Intento_1: string;
  Intento_2: string;
  Categoria: string;
  Intento_3: string;
  Intento_3_confirmacion: string;
  Sintesis_figura: string;
  Confirmacion_cliente: string;
  Observaciones_verbalizacion: string;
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

export const CONSENTIMIENTO_TEXTO =
  'Autorizo a DINKY Estudio de Tatuajes a recopilar y tratar mis datos personales (nombre, correo, teléfono, cédula, edad, género, información de bioseguridad y referencias del tatuaje) con la única finalidad de gestionar mi cita, realizar el seguimiento del proyecto y mantener un registro histórico de las sesiones. Los datos se almacenan en una base de datos segura con acceso restringido al personal del estudio y no se comparten con terceros sin mi consentimiento expreso. Puedo solicitar el acceso, rectificación o eliminación de mis datos en cualquier momento escribiendo a IbrahimGomez13@gmail.com. Al marcar esta casilla, confirmo que he leído y acepto esta política.';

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

export const STUDIO_OWNER_EMAIL = 'IbrahimGomez13@gmail.com';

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
    Estilo: 120,
    Tamaño: 80,
    Zona: 160,
    Sesiones_estimadas: 40,
    Nivel_detalle: 80,
    Cover_up: 40,
    Monto_acordado: 60,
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
  },
  citaPublica: {
    Codigo_cita: 6,
    Sesion_ID: 128,
    Fecha_sesión: 64,
    Zona: 160,
    Arquetipo: 60,
    Estado: 60,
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
