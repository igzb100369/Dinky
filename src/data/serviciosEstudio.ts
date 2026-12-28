import { BRAND_CONFIG } from '../config/marca';
import { formatFecha } from '../utils/formatoRegional';

export type CategoriaServicioEstudio = string;

export interface CategoriaServicioConfig {
  id: string;
  nombre: string;
  orden?: number;
  activa?: boolean;
  estudioId?: string;
}

export const CATEGORIAS_SERVICIO_DEFAULT: readonly CategoriaServicioConfig[] = [
  { id: 'promocion', nombre: 'Promoción', orden: 0, activa: true },
  { id: 'lienzo', nombre: 'Lienzo', orden: 1, activa: true },
  { id: 'referido', nombre: 'Beneficio / Referido', orden: 2, activa: true },
  { id: 'personalizado', nombre: 'Personalizado', orden: 3, activa: true },
];

export type EstadoVigenciaServicio = 'activo' | 'pausado' | 'vencido' | 'agotado';

export interface EvaluacionVigenciaServicio {
  estado: EstadoVigenciaServicio;
  disponiblePublico: boolean;
  etiqueta: string;
  vencido: boolean;
  agotado: boolean;
  detalleFecha?: string;
  textoCupos?: string;
}

export interface VariableServicioEstudio {
  clave: string;
  etiqueta: string;
  valor: string;
  placeholder?: string;
}

export interface ServicioEstudioItem {
  id: string;
  slug?: string;
  categoria: CategoriaServicioEstudio;
  codigo: string;
  titulo: string;
  subtitulo: string;
  destacado?: boolean;
  activo: boolean;
  fechaVencimiento?: string;
  cupoDisponible?: number;
  cupoTotal?: number;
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
  categorias?: CategoriaServicioConfig[];
  condicionesGenerales: CondicionesGeneralesServicios;
  servicios: ServicioEstudioItem[];
}

export const FLYER_PACK_FLASH_URL = '/assets/aistudio/1796774176012_8ba32ad3.jpg';
export const PLANTILLA_SE_BUSCA_LIENZO_URL = '/assets/aistudio/1796713806248_862df366.jpg';

export const CATALOGO_SERVICIOS_DEFAULT: CatalogoServiciosEstudio = {
  actualizadoEn: '',
  tasaBcvPublica: 0,
  categorias: CATEGORIAS_SERVICIO_DEFAULT.map((c) => ({ ...c })),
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

export function normalizarCategoriaId(raw: string, fallback = 'categoria'): string {
  const limpio = (raw ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[_-]+|[_-]+$/g, '')
    .slice(0, 40);
  return limpio || fallback;
}

export function normalizarSlugServicio(raw: string, fallback = 'oferta'): string {
  const limpio = (raw ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return limpio || fallback;
}

export function generarSlugUnicoServicio(titulo: string, id: string): string {
  const idAlnum = (id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const sufijo = idAlnum.slice(-5) || Math.random().toString(36).slice(2, 7);
  const base = normalizarSlugServicio(titulo || 'oferta', 'oferta').slice(0, 48);
  const limpio = base.replace(/-+$/g, '') || 'oferta';
  if (limpio.endsWith(`-${sufijo}`)) return limpio.slice(0, 64);
  return `${limpio}-${sufijo}`.slice(0, 64);
}

export function obtenerBaseUrlPromo(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/g, '');
  }
  const prefijoMarca = (BRAND_CONFIG.prefijoArchivo || BRAND_CONFIG.nombreCorto || 'estudio')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'estudio';
  return `https://${prefijoMarca}.app`;
}

export function obtenerSlugServicio(
  item: Pick<ServicioEstudioItem, 'id' | 'slug' | 'titulo'>,
): string {
  if (item.slug && item.slug.trim()) {
    return normalizarSlugServicio(item.slug, normalizarSlugServicio(item.id, 'oferta'));
  }
  return normalizarSlugServicio(item.titulo || item.id, normalizarSlugServicio(item.id, 'oferta'));
}

export function construirUrlDirectaServicio(
  item: Pick<ServicioEstudioItem, 'id' | 'slug' | 'titulo'>,
  baseUrl?: string,
): string {
  const slug = obtenerSlugServicio(item);
  const origin = (baseUrl && baseUrl.trim() ? baseUrl.trim() : obtenerBaseUrlPromo()).replace(
    /\/+$/g,
    '',
  );
  return `${origin}/promo/${encodeURIComponent(slug)}`;
}

export function construirMensajeWhatsAppPromo(
  item: Pick<ServicioEstudioItem, 'id' | 'slug' | 'titulo' | 'precioEtiqueta'>,
  url?: string,
): string {
  const urlFinal = url && url.trim() ? url.trim() : construirUrlDirectaServicio(item);
  const precio = item.precioEtiqueta?.trim() ? ` (${item.precioEtiqueta.trim()})` : '';
  return `Mira esta promo de ${BRAND_CONFIG.nombreCorto}: ${item.titulo}${precio} — ${urlFinal}`;
}

export function construirEnlaceWhatsAppPromo(
  item: Pick<ServicioEstudioItem, 'id' | 'slug' | 'titulo' | 'precioEtiqueta'>,
  url?: string,
): string {
  return `https://wa.me/?text=${encodeURIComponent(construirMensajeWhatsAppPromo(item, url))}`;
}

export function construirCategoriaServicioDocId(
  estudioId: string,
  categoriaId: string,
): string {
  const est = (estudioId || 'principal').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'principal';
  const cat = normalizarCategoriaId(categoriaId, 'categoria').slice(0, 40);
  return `${est}__${cat}`;
}

export function obtenerCategoriasCatalogo(
  catalogo?: Pick<CatalogoServiciosEstudio, 'categorias'> | null,
  opciones?: { soloActivas?: boolean },
): CategoriaServicioConfig[] {
  const soloActivas = opciones?.soloActivas === true;
  const lista = catalogo?.categorias;
  const base =
    !Array.isArray(lista) || lista.length === 0
      ? CATEGORIAS_SERVICIO_DEFAULT.map((c) => ({ ...c, activa: true }))
      : [...lista]
          .filter((c) => Boolean(c && typeof c.id === 'string' && c.id.trim()))
          .map((c, idx) => ({
            id: normalizarCategoriaId(c.id, `cat_${idx + 1}`),
            nombre: (c.nombre ?? '').trim() || c.id,
            orden:
              typeof c.orden === 'number' && Number.isFinite(c.orden)
                ? c.orden
                : idx,
            activa: c.activa !== false,
            ...(typeof c.estudioId === 'string' && c.estudioId.trim()
              ? { estudioId: c.estudioId.trim() }
              : {}),
          }))
          .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
  return soloActivas ? base.filter((c) => c.activa !== false) : base;
}

export function obtenerNombreCategoria(
  catalogo: Pick<CatalogoServiciosEstudio, 'categorias'> | null | undefined,
  categoriaId: string,
): string {
  const encontradas = obtenerCategoriasCatalogo(catalogo);
  const match = encontradas.find((c) => c.id === categoriaId);
  if (match) return match.nombre;
  const def = CATEGORIAS_SERVICIO_DEFAULT.find((c) => c.id === categoriaId);
  return def ? def.nombre : categoriaId;
}

export function obtenerFechaHoyLocalIso(ahora = new Date()): string {
  const y = ahora.getFullYear();
  const m = String(ahora.getMonth() + 1).padStart(2, '0');
  const d = String(ahora.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatearFechaCortaIso(fechaIso?: string): string {
  if (!fechaIso || !/^\d{4}-\d{2}-\d{2}$/.test(fechaIso)) return '';
  return formatFecha(fechaIso, undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function normalizarFechaVencimientoAIso(raw: unknown): string | undefined {
  if (!raw) return undefined;
  if (typeof raw === 'string') {
    const limpio = raw.trim();
    if (!limpio) return undefined;
    if (/^\d{4}-\d{2}-\d{2}$/.test(limpio)) return limpio;
    const parsed = new Date(limpio);
    if (!Number.isNaN(parsed.getTime())) {
      return obtenerFechaHoyLocalIso(parsed);
    }
    return undefined;
  }
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return obtenerFechaHoyLocalIso(raw);
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? undefined : obtenerFechaHoyLocalIso(parsed);
  }
  if (typeof raw === 'object') {
    const obj = raw as { toDate?: () => Date; seconds?: number; _seconds?: number };
    if (typeof obj.toDate === 'function') {
      const d = obj.toDate();
      if (d instanceof Date && !Number.isNaN(d.getTime())) {
        return obtenerFechaHoyLocalIso(d);
      }
    }
    const segs =
      typeof obj.seconds === 'number'
        ? obj.seconds
        : typeof obj._seconds === 'number'
          ? obj._seconds
          : undefined;
    if (segs !== undefined && Number.isFinite(segs)) {
      const d = new Date(segs * 1000);
      if (!Number.isNaN(d.getTime())) {
        return obtenerFechaHoyLocalIso(d);
      }
    }
  }
  return undefined;
}

export function sumarDiasFechaIso(dias: number, baseIso = obtenerFechaHoyLocalIso()): string {
  const [y, m, d] = /^\d{4}-\d{2}-\d{2}$/.test(baseIso)
    ? baseIso.split('-').map(Number)
    : obtenerFechaHoyLocalIso().split('-').map(Number);
  const fecha = new Date(y, m - 1, d);
  fecha.setDate(fecha.getDate() + Math.floor(dias));
  return obtenerFechaHoyLocalIso(fecha);
}

export function formatearTextoCupos(
  cupoDisponible?: number,
  cupoTotal?: number,
): string | null {
  if (typeof cupoDisponible !== 'number' || !Number.isFinite(cupoDisponible)) {
    return null;
  }
  const disp = Math.max(0, Math.floor(cupoDisponible));
  if (disp === 0) return 'Agotado';
  const tieneTotal =
    typeof cupoTotal === 'number' && Number.isFinite(cupoTotal) && cupoTotal > 0;
  if (tieneTotal) {
    const tot = Math.max(disp, Math.floor(cupoTotal as number));
    return disp === 1
      ? `Queda 1 de ${tot} cupos`
      : `Quedan ${disp} de ${tot} cupos`;
  }
  return disp === 1 ? 'Queda 1 cupo' : `Quedan ${disp} cupos`;
}

export function evaluarEstadoVigenciaServicio(
  item: Pick<ServicioEstudioItem, 'activo' | 'fechaVencimiento' | 'cupoDisponible' | 'cupoTotal'>,
  hoyIso = obtenerFechaHoyLocalIso(),
): EvaluacionVigenciaServicio {
  const fechaVenc = normalizarFechaVencimientoAIso(item.fechaVencimiento) ?? '';
  const vencido = /^\d{4}-\d{2}-\d{2}$/.test(fechaVenc) && fechaVenc < hoyIso;
  const tieneCupo =
    typeof item.cupoDisponible === 'number' &&
    Number.isFinite(item.cupoDisponible);
  const agotado = tieneCupo && (item.cupoDisponible as number) <= 0;
  const detalleFecha = fechaVenc ? formatearFechaCortaIso(fechaVenc) : undefined;
  const textoCupos = tieneCupo
    ? (formatearTextoCupos(item.cupoDisponible, item.cupoTotal) ?? undefined)
    : undefined;

  if (vencido) {
    return {
      estado: 'vencido',
      disponiblePublico: false,
      etiqueta: 'Vencido',
      vencido: true,
      agotado,
      detalleFecha,
      textoCupos,
    };
  }
  if (agotado) {
    return {
      estado: 'agotado',
      disponiblePublico: false,
      etiqueta: 'Agotado',
      vencido: false,
      agotado: true,
      detalleFecha,
      textoCupos,
    };
  }
  if (item.activo === false) {
    return {
      estado: 'pausado',
      disponiblePublico: false,
      etiqueta: 'Pausado',
      vencido: false,
      agotado: false,
      detalleFecha,
      textoCupos,
    };
  }
  return {
    estado: 'activo',
    disponiblePublico: true,
    etiqueta: 'Visible',
    vencido: false,
    agotado: false,
    detalleFecha,
    textoCupos,
  };
}

