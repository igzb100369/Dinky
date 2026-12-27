import { BRAND_CONFIG } from '../config/marca';

export type CategoriaServicioEstudio = 'promocion' | 'lienzo' | 'referido' | 'personalizado';

export interface VariableServicioEstudio {
  clave: string;
  etiqueta: string;
  valor: string;
  placeholder?: string;
}

export interface ServicioEstudioItem {
  id: string;
  categoria: CategoriaServicioEstudio;
  codigo: string;
  titulo: string;
  subtitulo: string;
  destacado?: boolean;
  activo: boolean;
  imagenUrl?: string;
  precioEtiqueta: string;
  precioUsd?: number;
  explicacionCliente: string;
  incluyeCliente: string[];
  condicionesCliente: string;
  guiaTatuador: string;
  checklistTatuador: string[];
  mensajeWhatsApp: string;
  variables: VariableServicioEstudio[];
}

export interface CondicionesGeneralesServicios {
  notaPreciosBcv: string;
  notaGarantia: string;
  whatsappPublico: string;
  instagramPublico: string;
  autorHandle: string;
  ciudad: string;
}

export interface CatalogoServiciosEstudio {
  actualizadoEn: string;
  tasaBcvPublica?: number;
  condicionesGenerales: CondicionesGeneralesServicios;
  servicios: ServicioEstudioItem[];
}

export const FLYER_PACK_FLASH_URL = '/assets/aistudio/1796774176012_8ba32ad3.jpg';
export const PLANTILLA_SE_BUSCA_LIENZO_URL = '/assets/aistudio/1796713806248_862df366.jpg';

export const CATALOGO_SERVICIOS_DEFAULT: CatalogoServiciosEstudio = {
  actualizadoEn: '',
  tasaBcvPublica: 0,
  condicionesGenerales: {
    notaPreciosBcv:
      'Precios en USD referencial. La deuda se mantiene en USD. Bloques por tanda según demanda.',
    notaGarantia:
      'Pregunta por tu método de pago y apartado de cita · Garantía de autor · No dudes en hacer tu consulta por DM o WhatsApp.',
    whatsappPublico: BRAND_CONFIG.redesSociales.whatsapp,
    instagramPublico: BRAND_CONFIG.redesSociales.instagram,
    autorHandle: BRAND_CONFIG.redesSociales.autorHandle,
    ciudad: BRAND_CONFIG.ciudad,
  },
  servicios: [
    {
      id: 'pack_flash_duo',
      categoria: 'promocion',
      codigo: 'PROMO 01',
      titulo: 'Pack Flash Tattoo · Dúo de Autor',
      subtitulo: '2 piezas · 2 personas · Una sola cita',
      destacado: true,
      activo: true,
      imagenUrl: FLYER_PACK_FLASH_URL,
      precioEtiqueta: '$18',
      precioUsd: 18,
      explicacionCliente:
        'Una cita. Dos historias. Ideal para venir acompañado y llevar dos piezas planas o lineales en una sola sesión de estudio.',
      incluyeCliente: [
        '2 piezas planas / lineales (1 por persona)',
        'Hasta 7 cm² por pieza',
        'Relleno máximo del 20% por pieza',
        'Zonas de fácil acceso',
        'Bioseguridad completa y garantía de autor',
      ],
      condicionesCliente:
        'Cada idea tiene su diseño; si es personalizado o muy complejo, lo trabajamos aparte. Color opcional con recargo de +$5–7 por pieza.',
      guiaTatuador:
        'Modalidad de rotación rápida en una misma tanda. Verifica antes de agendar que ambas ideas cumplan con formato lineal y fácil acceso para respetar el tiempo de bloque y mantener el margen por insumos.',
      checklistTatuador: [
        'Confirmar tamaños exactos (≤ 7 cm²) y relleno (≤ 20%) antes de confirmar hora',
        'Preparar dos juegos independientes de agujas y vasos de tinta (higiene total)',
        'Cotizar color (+$5–7) o mayor complejidad como ajuste previo al stencil',
        'Validar apartado/seña en USD o Bs a tasa BCV del día',
      ],
      mensajeWhatsApp: 'DÚO + TU IDEA + 2 PERSONAS',
      variables: [
        { clave: 'precioUsd', etiqueta: 'Precio USD', valor: '$18', placeholder: '$18' },
        { clave: 'piezas', etiqueta: 'Cantidad de piezas', valor: '2 piezas', placeholder: '2 piezas' },
        { clave: 'personas', etiqueta: 'Personas', valor: '2 personas (una sola cita)', placeholder: '2 personas' },
        { clave: 'tamanoMax', etiqueta: 'Tamaño máx.', valor: 'Hasta 7 cm²', placeholder: 'Hasta 7 cm²' },
        { clave: 'rellenoMax', etiqueta: 'Relleno máx.', valor: '20% por pieza', placeholder: '20% por pieza' },
        { clave: 'recargoColor', etiqueta: 'Recargo color', valor: '+$5–7', placeholder: '+$5–7' },
        { clave: 'zonas', etiqueta: 'Zonas', valor: 'Fácil acceso', placeholder: 'Fácil acceso' },
        { clave: 'bloques', etiqueta: 'Disponibilidad', valor: 'Bloques por tanda según demanda', placeholder: 'Según demanda' },
      ],
    },
    {
      id: 'pack_flash_1',
      categoria: 'promocion',
      codigo: 'PROMO 02',
      titulo: 'Pack Flash Tattoo · 1 Pieza',
      subtitulo: 'Una pieza. Una idea.',
      activo: true,
      precioEtiqueta: '$15',
      precioUsd: 15,
      explicacionCliente:
        'Perfecto para una primera pieza o un símbolo puntual de trazo limpio y lineal sin comprometer una sesión larga.',
      incluyeCliente: [
        '1 pieza plana o lineal',
        'Hasta 7 cm²',
        'Relleno máximo del 20%',
        'Zona de fácil acceso',
      ],
      condicionesCliente:
        'Color opcional (+$5–7). Diseños personalizados, cover-up o zonas difíciles se cotizan aparte.',
      guiaTatuador:
        'Opción de entrada ideal para nuevos clientes y citas rápidas. Permite optimizar huecos libres de agenda manteniendo el estándar de línea limpia y bioseguridad.',
      checklistTatuador: [
        'Confirmar que no requiere rediseño largo ni sombras extensas',
        'Si el cliente pide color o aumento de cm², recalcular antes de montar mesa',
        'Aprovechar la cita para ofrecer seguimiento o tarjeta de referido',
      ],
      mensajeWhatsApp: '1 PIEZA + TU IDEA + 1 PERSONA',
      variables: [
        { clave: 'precioUsd', etiqueta: 'Precio USD', valor: '$15', placeholder: '$15' },
        { clave: 'piezas', etiqueta: 'Cantidad de piezas', valor: '1 pieza', placeholder: '1 pieza' },
        { clave: 'tamanoMax', etiqueta: 'Tamaño máx.', valor: 'Hasta 7 cm²', placeholder: 'Hasta 7 cm²' },
        { clave: 'rellenoMax', etiqueta: 'Relleno máx.', valor: '20%', placeholder: '20%' },
        { clave: 'recargoColor', etiqueta: 'Recargo color', valor: '+$5–7', placeholder: '+$5–7' },
        { clave: 'zonas', etiqueta: 'Zonas', valor: 'Fácil acceso', placeholder: 'Fácil acceso' },
      ],
    },
    {
      id: 'pack_flash_duo_plus',
      categoria: 'promocion',
      codigo: 'PROMO 03',
      titulo: 'Pack Flash Tattoo · Dúo + 1',
      subtitulo: '3 piezas · sujeto a disponibilidad del bloque',
      activo: true,
      precioEtiqueta: '$25',
      precioUsd: 25,
      explicacionCliente:
        'Ideal para sumar una tercera pieza al mismo bloque de cita (entre amigos o en un solo cuerpo) aprovechando el precio promocional.',
      incluyeCliente: [
        '3 piezas planas o lineales en una sola cita',
        'Hasta 7 cm² por pieza',
        'Relleno máximo del 20% por pieza',
        'Zonas de fácil acceso',
      ],
      condicionesCliente:
        'Sujeto a disponibilidad de tiempo del bloque. Color adicional (+$5–7 por pieza). No acumulable con programa de referido.',
      guiaTatuador:
        'Revisar que el bloque del calendario tenga holgura real antes de aprobar 3 piezas. Si son 2 o 3 personas distintas, reservar tiempo extra para cambio completo de barreras y limpieza de estación.',
      checklistTatuador: [
        'Verificar duración total del bloque (+15–20 min por cambio de cliente)',
        'Dejar claro que no es acumulable con referido ni otras promos',
        'Aplicar recargo color por cada pieza que lleve pigmento',
      ],
      mensajeWhatsApp: 'DÚO + 1 + TU IDEA + 1 O 2 PERSONAS',
      variables: [
        { clave: 'precioUsd', etiqueta: 'Precio USD', valor: '$25', placeholder: '$25' },
        { clave: 'piezas', etiqueta: 'Cantidad de piezas', valor: '3 piezas', placeholder: '3 piezas' },
        { clave: 'tamanoMax', etiqueta: 'Tamaño máx.', valor: 'Hasta 7 cm² c/u', placeholder: 'Hasta 7 cm²' },
        { clave: 'rellenoMax', etiqueta: 'Relleno máx.', valor: '20% por pieza', placeholder: '20% por pieza' },
        { clave: 'recargoColor', etiqueta: 'Recargo color', valor: '+$5–7 c/u', placeholder: '+$5–7' },
        { clave: 'disponibilidad', etiqueta: 'Disponibilidad', valor: 'Sujeto a disponibilidad del bloque', placeholder: 'Según bloque' },
      ],
    },
    {
      id: 'se_busca_lienzo',
      categoria: 'lienzo',
      codigo: 'LIENZO',
      titulo: 'Se Busca Lienzo',
      subtitulo: 'Convocatoria para piezas de portafolio y propuesta de autor',
      destacado: true,
      activo: true,
      imagenUrl: PLANTILLA_SE_BUSCA_LIENZO_URL,
      precioEtiqueta: 'Aporte único de mesa',
      explicacionCliente:
        'Aceptas una propuesta artística, concepto o reinterpretación creada por el tatuador para portafolio, cubriendo únicamente un aporte de mesa (materiales y espacio de trabajo) en vez de tarifa completa.',
      incluyeCliente: [
        'DISEÑO: Conceptos, estilo y reinterpretaciones en base a la imagen o propuesta del artista',
        'APORTE: Aporte único de mesa (material) y espacio de trabajo',
        'CONDICIONES: Zona, tamaño y detalles a convenir',
        'Misma bioseguridad, tintas certificadas y cuidado post-tatuaje que una cita regular',
      ],
      condicionesCliente:
        'Se requiere disposición real a la propuesta artística del estudio, puntualidad y permiso para registro fotográfico del resultado cicatrizado o recién hecho para portafolio.',
      guiaTatuador:
        'Usa esta modalidad para construir portafolio en estilos nuevos o piezas de firma sin regalar insumos. Ajusta siempre el aporte de mesa al costo real de agujas, tinta, guantes, película protectora y tiempo de estación. Desde el panel puedes subir un boceto y generar el cartel listo para publicar.',
      checklistTatuador: [
        'Calcular aporte real de insumos (agujas, tinta, campos, guantes, energía/espacio)',
        'Acordar zona visible/fotografiable, tamaño y libertad creativa por escrito',
        'Solicitar consentimiento informado + permiso de fotografía para portafolio',
        'Confirmar asistencia con apartado mínimo para evitar no-shows en cupos limitados',
      ],
      mensajeWhatsApp: 'LIENZO + MI DISPONIBILIDAD Y ZONA',
      variables: [
        { clave: 'diseno', etiqueta: 'Diseño', valor: 'Conceptos, estilo y reinterpretaciones en base a esta imagen (o propuesta del artista)' },
        { clave: 'aporte', etiqueta: 'Aporte de mesa', valor: 'Aporte único de mesa (material) y espacio de trabajo' },
        { clave: 'condiciones', etiqueta: 'Condiciones', valor: 'Zona, tamaño y detalles a convenir' },
        { clave: 'cupos', etiqueta: 'Cupos / Estado', valor: 'Según convocatoria activa' },
        { clave: 'registroFoto', etiqueta: 'Registro fotográfico', valor: 'Requerido para portafolio del estudio' },
      ],
    },
    {
      id: 'programa_referido',
      categoria: 'referido',
      codigo: 'BENEFICIO',
      titulo: 'Programa de Referido',
      subtitulo: '50% de descuento al traer un cliente a precio full',
      activo: true,
      precioEtiqueta: '50% OFF simple negro',
      explicacionCliente:
        'Trae a alguien que se tatúe a precio regular (full) en el estudio, y tu próxima pieza simple en tinta negra sale a mitad de precio.',
      incluyeCliente: [
        '50% de descuento en tu próxima pieza simple en negro',
        'Válido una vez confirmada y realizada la cita de tu referido a precio full',
        'Misma garantía de autor y estándares de bioseguridad',
      ],
      condicionesCliente:
        'No acumulable con Pack Flash Dúo, Dúo + 1 ni piezas a color. Aplica únicamente sobre piezas simples en negro.',
      guiaTatuador:
        'Registra siempre en las notas de la sesión quién refirió al cliente nuevo para validar el beneficio sin confusiones. Aplica el 50% solo cuando la sesión referida a precio full esté finalizada y pagada.',
      checklistTatuador: [
        'Anotar nombre/correo del cliente que refiere en la ficha del referido',
        'Verificar que el referido pagó tarifa full (no promo ni lienzo)',
        'Restringir el descuento a pieza simple en negro (sin color ni promo acumulada)',
      ],
      mensajeWhatsApp: 'REFERIDO + MI NOMBRE + NOMBRE DE MI AMIGO/A',
      variables: [
        { clave: 'descuento', etiqueta: 'Beneficio', valor: '50% OFF en próxima pieza simple en negro' },
        { clave: 'requisito', etiqueta: 'Requisito', valor: 'Traer un cliente que se tatúe a precio full' },
        { clave: 'exclusiones', etiqueta: 'Exclusiones', valor: 'No acumulable con Dúo, Dúo + 1 ni color' },
        { clave: 'vigencia', etiqueta: 'Vigencia', valor: 'Activo' },
      ],
    },
    {
      id: 'diseno_personalizado',
      categoria: 'personalizado',
      codigo: 'AUTOR',
      titulo: 'Diseño Personalizado de Autor',
      subtitulo: 'Piezas únicas construidas desde tu historia o arquetipo',
      activo: true,
      precioEtiqueta: 'Cotización según pieza',
      explicacionCliente:
        'Cada idea tiene su diseño. Si buscas una obra única, de mayor tamaño, color, realismo o composición especial, la desarrollamos aparte mediante asesoría y boceto exclusivo.',
      incluyeCliente: [
        'Asesoría previa de estilo, escala y ubicación anatómica',
        `Diseño exclusivo de autor (opción de descubrir tu arquetipo ${BRAND_CONFIG.nombreCorto})`,
        'Apartado con seña para reservar fecha y elaborar boceto',
        'Garantía de autor y seguimiento de curación',
      ],
      condicionesCliente:
        'El presupuesto depende de tamaño, zona, nivel de detalle, color y número de sesiones. Precios en USD referencial; pago en Bs a tasa BCV del día y saldo restante en USD.',
      guiaTatuador:
        'Evalúa en la sesión diagnóstica la complejidad real, piel (cicatrices/cover-up), sesiones necesarias y consumo estimado de insumos antes de cerrar monto. No iniciar boceto final sin seña recibida.',
      checklistTatuador: [
        'Revisar arquetipo/verbalización o referencias reales del cliente',
        'Estimar horas, cantidad de sesiones y costo real de materiales',
        'Confirmar abono/seña antes de invertir horas en el diseño final',
        'Establecer acuerdo de moneda (deuda en USD / pago Bs tasa BCV del día)',
      ],
      mensajeWhatsApp: 'DISEÑO PERSONALIZADO + IDEA + ZONA + TAMAÑO',
      variables: [
        { clave: 'apartado', etiqueta: 'Apartado / Seña', valor: 'Requerido para iniciar diseño y reservar fecha' },
        { clave: 'garantia', etiqueta: 'Garantía', valor: 'Garantía de autor y control de curación' },
        { clave: 'moneda', etiqueta: 'Moneda y tasa', valor: 'USD referencial · Bs a tasa BCV del día' },
        { clave: 'diagnostico', etiqueta: 'Evaluación previa', valor: 'Recomendada para piezas medianas/grandes o cover-up' },
      ],
    },
  ],
};

export function clonarCatalogoServiciosDefault(): CatalogoServiciosEstudio {
  return JSON.parse(JSON.stringify(CATALOGO_SERVICIOS_DEFAULT)) as CatalogoServiciosEstudio;
}
