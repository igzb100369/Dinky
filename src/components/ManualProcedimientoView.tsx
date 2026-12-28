import React, { useMemo, useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  DollarSign,
  Eye,
  ExternalLink,
  FileDown,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Share2,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import {
  guardarPasoManualSync,
  migrarProgresoManualLocalAFirestore,
  reiniciarProgresoManualSync,
  suscribirProgresoManualSync,
} from '../services/dinkyDb';
import type { PerfilEstudio } from '../types/dinky';
import { construirLineasSelloEstudio } from '../utils/perfilEstudioHelpers';
import { TONO_DINKY } from '../utils/personalidadDinky';
import { BinderClip, DinkyMotionButton, MetalBadge } from './DinkyMotifs';

export type DestinoManual =
  | 'hoy'
  | 'recordatorios'
  | 'sesiones'
  | 'diagnostico'
  | 'inventario'
  | 'seguimiento'
  | 'clientes'
  | 'publico';

interface PasoManual {
  numero: number;
  texto: string;
  enlaceLabel?: string;
  destino?: DestinoManual;
}

interface EjemploManual {
  resumen: string;
  campoEjemplo: string;
  resultadoEjemplo: string;
  queRevisar: string;
}

interface SeccionManual {
  id: string;
  numero: number;
  titulo: string;
  descripcion: string;
  icono: React.ReactNode;
  destinoPrincipal: DestinoManual;
  etiquetaVerEnApp: string;
  ejemplo: EjemploManual;
  pasos: PasoManual[];
}

const SUGERENCIAS_BUSQUEDA = [
  'alergias',
  'seña',
  'finalizar',
  'ritual',
  'cédula',
  'material',
  'portafolio',
  'reloj',
  'arquetipo',
] as const;

interface GuiaArquetipoPortafolio {
  arquetipo: string;
  estilo: string;
  sesiones: string;
  presupuesto: string;
  etapa: string;
  respuestaSocial: string;
  rasgosVisuales: string;
  direccionTecnica: string;
  tipPortafolio: string;
}

const GUIA_ARQUETIPOS_PORTAFOLIO: ReadonlyArray<GuiaArquetipoPortafolio> = [
  {
    arquetipo: 'Estructuralista',
    estilo: 'Línea fina / Geométrico',
    sesiones: '1-2',
    presupuesto: '$40-$80',
    etapa: 'Resolución',
    respuestaSocial:
      'Transmite claridad, criterio y firmeza; ordena el espacio sin estridencias.',
    rasgosVisuales:
      'Ejes simétricos, retículas, composiciones arquitectónicas y micro-ornamentos limpios.',
    direccionTecnica:
      'Agujas de línea fina (1RL, 3RL, 5RL; puntas RT en bobina) y tensión constante para trazos rectos.',
    tipPortafolio:
      'Sube fotos cenitales bien iluminadas, sin deformar la perspectiva, donde se aprecie la precisión de las líneas curadas.',
  },
  {
    arquetipo: 'Alquimista',
    estilo: 'Orgánico / Fluido',
    sesiones: '1-2',
    presupuesto: '$40-$70',
    etapa: 'Incubación',
    respuestaSocial:
      'Evoca profundidad, cambio interno y misterio sereno; invita a mirar más allá de la superficie.',
    rasgosVisuales:
      'Botánica estilizada, curvas fluidas, texturas etéreas, transiciones suaves de sombra y metamorfosis.',
    direccionTecnica:
      'Combinar líneas 3RL/5RL con sombras suaves (RS o Magnums curvas / puntas FT) para degradados atmosféricos.',
    tipPortafolio:
      'Prioriza piezas que sigan el movimiento natural del músculo o el brazo y muestren contrastes sutiles.',
  },
  {
    arquetipo: 'Centinela',
    estilo: 'Alto contraste / Saturación',
    sesiones: '2-3',
    presupuesto: '$60-$100',
    etapa: 'Impulso / Acción',
    respuestaSocial:
      'Proyecta resguardo, determinación y frontera clara frente al exterior.',
    rasgosVisuales:
      'Negros sólidos, siluetas contundentes, iconografía protectora y contraste marcado de figura y fondo.',
    direccionTecnica:
      'Líneas sólidas (5RL, 7RL) y relleno/sombreado firme con Magnum (7M, 9M) o Shader para saturación pareja.',
    tipPortafolio:
      'Muestra tatuajes cicatrizados donde se note el negro compacto y bordes definidos que no pierden fuerza con el tiempo.',
  },
  {
    arquetipo: 'Nómada',
    estilo: 'Fluido / Espacios abiertos',
    sesiones: '2-3',
    presupuesto: '$50-$90',
    etapa: 'Transición',
    respuestaSocial:
      'Sugiere movimiento, apertura y tránsito vital; acompaña etapas de cambio.',
    rasgosVisuales:
      'Composiciones largas con aire negativo, trazos abiertos, elementos de ruta, viento o cartografía.',
    direccionTecnica:
      'Alternar trazos 3RL/5RL con sombreados ligeros tipo arrastre (RS o Magnums suaves) respetando zonas sin tinta.',
    tipPortafolio:
      'Incluye tomas amplias del cuerpo para evidenciar cómo respira la pieza sobre la piel y cómo guía la mirada.',
  },
  {
    arquetipo: 'Ancla',
    estilo: 'Símbolo / Línea fina',
    sesiones: '1',
    presupuesto: '$20-$50',
    etapa: 'Anclaje / Mantenimiento',
    respuestaSocial:
      'Comunica arraigo, calma y estabilidad; funciona como punto de gravedad personal.',
    rasgosVisuales:
      'Emblemas concisos, sellos personales, tipografía limpia y motivos atemporales de escala contenida.',
    direccionTecnica:
      'Puntas precisas 3RL/5RL para bordes duraderos evitando sobrecargar detalles en piezas pequeñas.',
    tipPortafolio:
      'Elige ejemplos concretos y minimalistas con cicatrización limpia que demuestren legibilidad a escala reducida.',
  },
  {
    arquetipo: 'Observador',
    estilo: 'Catálogo / Flash',
    sesiones: '1',
    presupuesto: '$20-$40',
    etapa: 'Apertura / Reconocimiento',
    respuestaSocial:
      'Refleja lucidez, introspección y atención al detalle; genera una presencia contenida y consciente.',
    rasgosVisuales:
      'Micro-piezas de autor, láminas flash listas para elegir, ojos/detalles simbólicos y composición puntual.',
    direccionTecnica:
      '3RL o 5RL con puntas limpias para ejecución ágil en sesión única y sombreados ligeros opcionales.',
    tipPortafolio:
      'Presenta un mosaico curado de flashes disponibles o piezas cortas ya realizadas que inviten a decidir sin fricción.',
  },
];

const SECCIONES_MANUAL: SeccionManual[] = [
  {
    id: 'preparacion',
    numero: 1,
    titulo: 'Antes de la sesión (preparación)',
    descripcion:
      'Te permite revisar las citas del día, detectar alertas médicas o de presupuesto antes de sentar al cliente y conocer el historial previo de la sesión.',
    icono: <ClipboardCheck className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />,
    destinoPrincipal: 'hoy',
    etiquetaVerEnApp: 'Ver en la app · Hoy',
    ejemplo: {
      resumen:
        "Ejemplo: Cliente 'Ana Pérez', arquetipo 'Alquimista', estilo 'Orgánico / Fluido', tamaño '10-15 cm', presupuesto '$40-$70'.",
      campoEjemplo:
        "Alergias: 'Látex leve'. Medicamentos: 'Ninguno'. Notas internas: 'Prefiere música suave y pausas cada 45 min.'",
      resultadoEjemplo:
        "Aparece la alerta crítica de alergias en la parte superior del Detalle de Sesión y el estado inicial 'Pendiente' con su historial de cambios.",
      queRevisar:
        'Confirma si hay alergias, anticoagulantes, menor de edad, piezas >30 cm, presupuesto atípico o consistencia baja antes de preparar la mesa.',
    },
    pasos: [
      {
        numero: 1,
        texto: 'Revisa la vista "Hoy" para ver las citas del día.',
        enlaceLabel: 'Ir a Hoy',
        destino: 'hoy',
      },
      {
        numero: 2,
        texto: 'Revisa los "Recordatorios" para ver alertas pendientes.',
        enlaceLabel: 'Ir a Recordatorios',
        destino: 'recordatorios',
      },
      {
        numero: 3,
        texto: 'Abre el "Detalle de Sesión" del cliente.',
        enlaceLabel: 'Ir a Sesiones',
        destino: 'sesiones',
      },
      {
        numero: 4,
        texto:
          'Revisa las "Alertas críticas" (alergias, anticoagulantes, menor de edad, >30 cm, presupuesto atípico, consistencia baja).',
        enlaceLabel: 'Ver Sesiones',
        destino: 'sesiones',
      },
      {
        numero: 5,
        texto:
          'Revisa el "Historial de estados" y el "Historial de cambios" para entender el contexto de la sesión.',
        enlaceLabel: 'Ver Sesiones',
        destino: 'sesiones',
      },
      {
        numero: 6,
        texto: 'Revisa las "Notas internas" (si las hay).',
        enlaceLabel: 'Ver Sesiones',
        destino: 'sesiones',
      },
    ],
  },
  {
    id: 'ritual',
    numero: 2,
    titulo: 'El ritual',
    descripcion:
      'Recoge las respuestas de los bloques I–IV, la verbalización guiada y los bloques V para definir el arquetipo y la intención visual de la pieza.',
    icono: <Sparkles className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />,
    destinoPrincipal: 'publico',
    etiquetaVerEnApp: 'Ver en la app · Formulario público',
    ejemplo: {
      resumen:
        "Ejemplo: Cliente 'Ana Pérez', arquetipo 'Alquimista', estilo 'Orgánico / Fluido', tamaño '10-15 cm', presupuesto '$40-$70'.",
      campoEjemplo:
        "Bloque I–IV completos en el formulario móvil. Intento 1: 'Algo que fluya y se transforme'. Bloque V Nombre: 'Crisálida de tinta'.",
      resultadoEjemplo:
        "El servidor cruza los bloques y calcula el arquetipo 'Alquimista' junto con la calidad de resultado y el estilo sugerido 'Orgánico / Fluido'.",
      queRevisar:
        'Si el cliente no hizo el ritual, se ocultan verbalización y bloques V. Si hay aviso de inconsistencia entre arquetipo y figura verbalizada, decídelo junto con el cliente en consulta.',
    },
    pasos: [
      {
        numero: 1,
        texto:
          'Si el cliente no hizo el ritual, invítalo a hacerlo en el formulario público (móvil o tablet).',
        enlaceLabel: 'Abrir formulario público',
        destino: 'publico',
      },
      {
        numero: 2,
        texto:
          'Si el cliente ya lo hizo, revisa los bloques I-IV y la verbalización.',
        enlaceLabel: 'Ir a Sesiones',
        destino: 'sesiones',
      },
      {
        numero: 3,
        texto:
          'Si faltan bloques V, usa el botón "Completar ritual" para llenarlos con el cliente.',
        enlaceLabel: 'Ir a Sesiones',
        destino: 'sesiones',
      },
      {
        numero: 4,
        texto:
          'Si hay inconsistencia entre el arquetipo del cruce y la figura verbalizada, revisa el aviso y decide en consulta.',
        enlaceLabel: 'Ir a Sesiones',
        destino: 'sesiones',
      },
    ],
  },
  {
    id: 'cedula',
    numero: 3,
    titulo: 'La Cédula de Autor',
    descripcion:
      'Resume la lectura completa del cliente en un documento listo para consultar, descargar en PNG/PDF y compartir por correo o WhatsApp.',
    icono: <BookOpen className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />,
    destinoPrincipal: 'diagnostico',
    etiquetaVerEnApp: 'Ver en la app · Diagnóstico',
    ejemplo: {
      resumen:
        "Ejemplo: Cliente 'Ana Pérez', arquetipo 'Alquimista', estilo 'Orgánico / Fluido', tamaño '10-15 cm', presupuesto '$40-$70'.",
      campoEjemplo:
        "Acción: pulsar 'Descargar PDF' o 'Enviar por WhatsApp' con el código de cita y enlace a 'Mi cita'.",
      resultadoEjemplo:
        "Se genera la Cédula de Autor con el arquetipo 'Alquimista', frase de autor, etapa, estilo 'Orgánico / Fluido', respuesta social y recomendaciones culturales.",
      queRevisar:
        'Verifica que el arquetipo no diga "No definido". Si lo dice, completa los bloques I–IV o los bloques V antes de compartir o descargar la Cédula.',
    },
    pasos: [
      {
        numero: 1,
        texto:
          'Revisa la Cédula de Autor (arquetipo, frase, estilo, etapa, respuesta social, recomendaciones).',
        enlaceLabel: 'Ir a Diagnóstico',
        destino: 'diagnostico',
      },
      {
        numero: 2,
        texto:
          'Si el arquetipo es "No definido", completa los bloques I-IV o los bloques V.',
        enlaceLabel: 'Ir a Sesiones',
        destino: 'sesiones',
      },
      {
        numero: 3,
        texto: 'Descarga la Cédula (PNG o PDF) si el cliente la quiere.',
        enlaceLabel: 'Ir a Diagnóstico',
        destino: 'diagnostico',
      },
      {
        numero: 4,
        texto:
          'Envía la Cédula por correo o WhatsApp si el cliente la quiere.',
        enlaceLabel: 'Ir a Sesiones',
        destino: 'sesiones',
      },
    ],
  },
  {
    id: 'presupuesto',
    numero: 4,
    titulo: 'El presupuesto y el pago',
    descripcion:
      'Centraliza el monto acordado, la seña, el saldo pendiente y la comparación de tres vías para cobrar con claridad y respaldo.',
    icono: <Wallet className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />,
    destinoPrincipal: 'inventario',
    etiquetaVerEnApp: 'Ver en la app · Pricing e Inventario',
    ejemplo: {
      resumen:
        "Ejemplo: Cliente 'Ana Pérez', arquetipo 'Alquimista', estilo 'Orgánico / Fluido', tamaño '10-15 cm', presupuesto '$40-$70'.",
      campoEjemplo:
        "Monto acordado: '65' USD. Seña: '25' USD. Fecha abono: hoy. Método de pago: 'Zelle' (o Pago Móvil / Efectivo).",
      resultadoEjemplo:
        "El Control financiero muestra Saldo pendiente: '$40.00' y la Comparación de tres vías contrasta presupuesto '$40-$70' vs. rango del arquetipo vs. precio sugerido real.",
      queRevisar:
        'Si el precio sugerido supera el presupuesto del cliente, evalúa rediseño, reducir tamaño o catálogo flash. Lee las Condiciones de abono antes de confirmar la fecha.',
    },
    pasos: [
      {
        numero: 1,
        texto:
          'Revisa el "Control financiero" (monto acordado, seña, saldo pendiente).',
        enlaceLabel: 'Ir a Sesiones',
        destino: 'sesiones',
      },
      {
        numero: 2,
        texto:
          'Revisa la "Comparación de tres vías" (presupuesto del cliente vs. rango del arquetipo vs. precio sugerido).',
        enlaceLabel: 'Ir a Sesiones',
        destino: 'sesiones',
      },
      {
        numero: 3,
        texto:
          'Si el precio sugerido supera el presupuesto del cliente, considera rediseño, pieza más pequeña, o catálogo de flash.',
        enlaceLabel: 'Ver Pricing en Inventario',
        destino: 'inventario',
      },
      {
        numero: 4,
        texto: 'Registra la seña (monto, fecha, método de pago).',
        enlaceLabel: 'Ir a Sesiones',
        destino: 'sesiones',
      },
      {
        numero: 5,
        texto: 'Revisa las "Condiciones de abono" con el cliente.',
        enlaceLabel: 'Ir a Sesiones',
        destino: 'sesiones',
      },
    ],
  },
  {
    id: 'cierre',
    numero: 5,
    titulo: 'El cierre (post-sesión)',
    descripcion:
      'Registra el avance real de la cita hasta finalizarla, ajusta los materiales usados frente al inventario y deja listo el seguimiento y post-cuidado.',
    icono: <DollarSign className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />,
    destinoPrincipal: 'seguimiento',
    etiquetaVerEnApp: 'Ver en la app · Seguimiento',
    ejemplo: {
      resumen:
        "Ejemplo: Cliente 'Ana Pérez', arquetipo 'Alquimista', estilo 'Orgánico / Fluido', tamaño '10-15 cm', presupuesto '$40-$70'.",
      campoEjemplo:
        "Estado: 'En proceso' al iniciar -> 'Finalizada' al terminar. Material usado: 'Prellenar desde receta' (ej. Tinta negra 3 ml, Aguja 5RL 1 Unidad). Retoque: en 30 días.",
      resultadoEjemplo:
        "El inventario descuenta los materiales al finalizar y la sesión alimenta la pestaña 'Análisis de material' para detectar desviaciones mayores al 20%.",
      queRevisar:
        'Compara el Material usado real con el Material descontado. Revisa la aprobación de boceto, las notas de post-cuidado y recuerda que si vuelve puede repetir el ritual.',
    },
    pasos: [
      {
        numero: 1,
        texto: 'Cambia el estado a "En proceso" cuando empiezas el tatuaje.',
        enlaceLabel: 'Ir a Sesiones',
        destino: 'sesiones',
      },
      {
        numero: 2,
        texto: 'Cambia el estado a "Finalizada" cuando terminas.',
        enlaceLabel: 'Ir a Sesiones',
        destino: 'sesiones',
      },
      {
        numero: 3,
        texto:
          'Revisa el "Material usado" (se prellena desde la receta; ajústalo si usaste más o menos).',
        enlaceLabel: 'Ir a Inventario',
        destino: 'inventario',
      },
      {
        numero: 4,
        texto:
          'Revisa el "Material descontado" (debe coincidir con el material usado).',
        enlaceLabel: 'Ir a Inventario',
        destino: 'inventario',
      },
      {
        numero: 5,
        texto: 'Revisa el "Seguimiento de diseño" (boceto, aprobación).',
        enlaceLabel: 'Ir a Seguimiento',
        destino: 'seguimiento',
      },
      {
        numero: 6,
        texto: 'Registra el "Post-cuidado" (fecha de retoque, notas).',
        enlaceLabel: 'Ir a Seguimiento',
        destino: 'seguimiento',
      },
      {
        numero: 7,
        texto:
          'Si el cliente vuelve, el ritual se puede repetir (el arquetipo puede cambiar).',
        enlaceLabel: 'Ir a Clientes',
        destino: 'clientes',
      },
    ],
  },
  {
    id: 'invitacion-reloj',
    numero: 6,
    titulo: 'Enlace de invitación, QR, reloj único y métricas',
    descripcion:
      'Desde la vista Hoy controlas tu horario laboral con un único reloj, activas el enlace/QR de invitación, ves actividad en vivo y separas los resultados presenciales vs. enlace.',
    icono: <Share2 className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />,
    destinoPrincipal: 'hoy',
    etiquetaVerEnApp: 'Ver en la app · Hoy',
    ejemplo: {
      resumen:
        "Ejemplo: Artista activa su turno en el reloj único (mar-sáb, 10:00–19:00) y comparte su QR desde Hoy.",
      campoEjemplo:
        "Estado del enlace: 'En vivo'. Métricas separadas: 12 tests por enlace, 5 presenciales, 4 citas por enlace y 3 presenciales.",
      resultadoEjemplo:
        "Cada cliente que entra queda registrado en sesión activa sin depender solo de WhatsApp. Si trae un código solo-ritual (SOL-...), se importa en segundos.",
      queRevisar:
        'Mantén el reloj laboral alineado con tu disponibilidad real: al activarte trabajando, el enlace de invitación se marca disponible para clientes.',
    },
    pasos: [
      {
        numero: 1,
        texto:
          'Ajusta tus días hábiles y rango horario en el reloj único desde la vista "Hoy" o tu tarjeta de invitación.',
        enlaceLabel: 'Ir a Hoy',
        destino: 'hoy',
      },
      {
        numero: 2,
        texto:
          'Activa tu disponibilidad para que el enlace y el código QR muestren estado en vivo a tus visitantes.',
        enlaceLabel: 'Ir a Hoy',
        destino: 'hoy',
      },
      {
        numero: 3,
        texto:
          'Revisa las métricas separadas (tests y citas por enlace vs. presenciales) y el tiempo trabajado respecto a entradas.',
        enlaceLabel: 'Ir a Hoy',
        destino: 'hoy',
      },
      {
        numero: 4,
        texto:
          'Si un cliente hizo solo el ritual y envía su código SOL-..., pégalo en el importador para abrir su ficha sin perder datos.',
        enlaceLabel: 'Ir a Sesiones',
        destino: 'sesiones',
      },
    ],
  },
  {
    id: 'portafolio-arquetipo',
    numero: 7,
    titulo: 'Portafolio por arquetipo y cédula en 2 hojas con contacto',
    descripcion:
      'Cada foto de tu portafolio se etiqueta con General o uno de los 6 arquetipos para que "Conoce a tu tatuador" muestre primero las piezas afines. Todas las imágenes y PDFs incluyen tu contacto y redes.',
    icono: <Sparkles className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />,
    destinoPrincipal: 'publico',
    etiquetaVerEnApp: 'Ver en la app · Formulario público',
    ejemplo: {
      resumen:
        "Ejemplo: Subes 4 fotos en tu tarjeta de invitación y etiquetas 2 como 'Alquimista', 1 como 'Estructuralista' y 1 como 'General'.",
      campoEjemplo:
        "Un invitado completa el ritual y obtiene 'Alquimista'. Al pulsar descargar cédula recibe Hoja 1 (arquetipo) y Hoja 2 (registro, código, seña y condiciones).",
      resultadoEjemplo:
        "Debajo de 'Conoce a tu tatuador' aparecen primero tus 2 trabajos de Alquimista con opción de ver todo el portafolio. Las PNG y el PDF llevan WhatsApp, correo, IG, ubicación y portafolio.",
      queRevisar:
        'Asegúrate de cargar tu Instagram, URL de portafolio, WhatsApp y ubicación en Perfil e Invitación para que salgan completos en todas las entregas.',
    },
    pasos: [
      {
        numero: 1,
        texto:
          'Carga hasta 4 fotos recientes de tu trabajo en la tarjeta de invitación y asigna la etiqueta de arquetipo de cada una.',
        enlaceLabel: 'Ir a Hoy',
        destino: 'hoy',
      },
      {
        numero: 2,
        texto:
          'Verifica que tu WhatsApp, correo, Instagram, ubicación y enlace de portafolio estén completos.',
        enlaceLabel: 'Ir a Hoy',
        destino: 'hoy',
      },
      {
        numero: 3,
        texto:
          'Al revelar su arquetipo o confirmar cita, el invitado verá tus trabajos afines bajo "Conoce a tu tatuador" y podrá descargar la cédula de 2 hojas.',
        enlaceLabel: 'Abrir formulario público',
        destino: 'publico',
      },
      {
        numero: 4,
        texto:
          'Al agendar, el código de verificación se envía al WhatsApp del cliente y el tatuador recibe el resumen adaptado con condiciones de seña y cambios (48h).',
        enlaceLabel: 'Ir a Diagnóstico',
        destino: 'diagnostico',
      },
    ],
  },
  {
    id: 'seguridad-acceso',
    numero: 8,
    titulo: 'Acceso seguro, correos autorizados y clave de estudio',
    descripcion:
      'El portal administrativo solo admite cuentas de Google autorizadas (estudio o tatuadores registrados). Los invitados entran únicamente mediante enlaces de invitación.',
    icono: <ShieldCheck className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />,
    destinoPrincipal: 'hoy',
    etiquetaVerEnApp: 'Ver en la app · Hoy',
    ejemplo: {
      resumen:
        "Ejemplo: Un tatuador ingresa con su correo registrado en el estudio; un visitante sin invitación no accede al panel interno.",
      campoEjemplo:
        "Verificación en 2 pasos del estudio: correo registrado en la base + clave de estudio configurada en el asistente inicial.",
      resultadoEjemplo:
        "Cada tatuador aterriza directamente en su cuenta individual, mientras la cuenta del estudio conserva la administración global.",
      queRevisar:
        'Mantén actualizada la lista de correos de artistas y revisa periódicamente las reglas de seguridad antes de compartir la app con nuevos integrantes.',
    },
    pasos: [
      {
        numero: 1,
        texto:
          'En el primer ingreso, define si usarás la app para estudio o de forma personal y guarda la clave de seguridad si es cuenta de estudio.',
        enlaceLabel: 'Ir a Hoy',
        destino: 'hoy',
      },
      {
        numero: 2,
        texto:
          'Registra el correo de cada tatuador para que al iniciar sesión acceda directamente a su propia vista de artista.',
        enlaceLabel: 'Ir a Hoy',
        destino: 'hoy',
      },
      {
        numero: 3,
        texto:
          'Usa siempre los enlaces o códigos QR de invitación para clientes; nunca compartas tu cuenta del portal.',
        enlaceLabel: 'Abrir formulario público',
        destino: 'publico',
      },
    ],
  },
];

function normalizarTexto(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function sanitizarParaPdf(texto: string): string {
  return texto.replace(/→/g, '->').replace(/–|—/g, '-');
}

const TOTAL_PASOS_MANUAL = SECCIONES_MANUAL.reduce(
  (acc, s) => acc + s.pasos.length,
  0,
);

const MENSAJE_SIN_CONEXION_SYNC =
  'Sin conexión. El progreso se guardará cuando vuelvas a estar en línea.';

function esErrorRed(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes('offline') ||
    msg.includes('network') ||
    msg.includes('unavailable') ||
    msg.includes('failed to fetch')
  );
}

interface ManualProcedimientoViewProps {
  sesionId?: string | null;
  perfilEstudio?: PerfilEstudio | null;
  onCambiarAGeneral?: () => void;
  onVolverASesion?: (sesionId: string) => void;
  onNavegar: (destino: Exclude<DestinoManual, 'publico'>) => void;
  onAbrirFormularioPublico: () => void;
}

export const ManualProcedimientoView: React.FC<ManualProcedimientoViewProps> = ({
  sesionId = null,
  perfilEstudio = null,
  onCambiarAGeneral,
  onVolverASesion,
  onNavegar,
  onAbrirFormularioPublico,
}) => {
  const [busqueda, setBusqueda] = useState('');
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({
    preparacion: true,
  });
  const [progreso, setProgreso] = useState<Record<string, boolean>>({});
  const [errorProgreso, setErrorProgreso] = useState<string | null>(null);
  const [sinConexion, setSinConexion] = useState<boolean>(
    () => typeof navigator !== 'undefined' && !navigator.onLine,
  );
  const [avisoMigracion, setAvisoMigracion] = useState<string | null>(null);
  const [guardandoProgreso, setGuardandoProgreso] = useState(false);
  const [generandoPdf, setGenerandoPdf] = useState(false);
  const [avisoPdf, setAvisoPdf] = useState<string | null>(null);
  const [editorialAbierto, setEditorialAbierto] = useState(false);
  const editorialIframeRef = React.useRef<HTMLIFrameElement | null>(null);

  React.useEffect(() => {
    const onOnline = () => setSinConexion(false);
    const onOffline = () => setSinConexion(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  React.useEffect(() => {
    let activo = true;
    void migrarProgresoManualLocalAFirestore()
      .then((migrados) => {
        if (activo && migrados > 0) {
          setAvisoMigracion(
            `Se migraron ${migrados} pasos guardados localmente a la nube.`,
          );
        }
      })
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, []);

  React.useEffect(() => {
    setErrorProgreso(null);
    const unsubscribe = suscribirProgresoManualSync(
      sesionId,
      (mapa) => {
        setProgreso(mapa);
        setErrorProgreso(null);
      },
      (err) => {
        if (esErrorRed(err)) {
          setSinConexion(true);
          setErrorProgreso(null);
        } else {
          setErrorProgreso(
            'No se pudo sincronizar el progreso del manual en este momento.',
          );
        }
      },
    );
    return unsubscribe;
  }, [sesionId]);

  const togglePasoHecho = async (clavePaso: string) => {
    const prev = progreso;
    const nuevoValor = !prev[clavePaso];
    const next = { ...prev };
    if (nuevoValor) {
      next[clavePaso] = true;
    } else {
      delete next[clavePaso];
    }
    setProgreso(next);
    setErrorProgreso(null);
    setGuardandoProgreso(true);
    try {
      await guardarPasoManualSync(sesionId, clavePaso, nuevoValor);
    } catch (err) {
      if (esErrorRed(err)) {
        setSinConexion(true);
        setErrorProgreso(null);
      } else {
        setProgreso(prev);
        setErrorProgreso(
          'No se pudo guardar el cambio en la nube. Intenta de nuevo.',
        );
      }
    } finally {
      setGuardandoProgreso(false);
    }
  };

  const handleReiniciarProgreso = async () => {
    const prev = progreso;
    const claves = Object.keys(prev).filter((k) => prev[k]);
    if (claves.length === 0) return;
    setProgreso({});
    setErrorProgreso(null);
    setGuardandoProgreso(true);
    try {
      await reiniciarProgresoManualSync(sesionId, claves);
    } catch (err) {
      if (esErrorRed(err)) {
        setSinConexion(true);
        setErrorProgreso(null);
      } else {
        setProgreso(prev);
        setErrorProgreso(
          'No se pudo reiniciar el progreso en la nube. Intenta de nuevo.',
        );
      }
    } finally {
      setGuardandoProgreso(false);
    }
  };

  const pasosCompletadosTotal = useMemo(() => {
    let count = 0;
    for (const sec of SECCIONES_MANUAL) {
      for (const paso of sec.pasos) {
        if (progreso[`${sec.id}-${paso.numero}`]) count += 1;
      }
    }
    return count;
  }, [progreso]);

  const porcentajeProgresoTotal =
    TOTAL_PASOS_MANUAL > 0
      ? Math.round((pasosCompletadosTotal / TOTAL_PASOS_MANUAL) * 100)
      : 0;

  const queryNorm = normalizarTexto(busqueda.trim());

  const seccionesFiltradas = useMemo(() => {
    if (!queryNorm) {
      return SECCIONES_MANUAL.map((seccion) => ({
        seccion,
        pasosVisibles: seccion.pasos,
        coincideEnSeccion: true,
      }));
    }

    return SECCIONES_MANUAL.map((seccion) => {
      const textoSeccion = normalizarTexto(
        [
          seccion.titulo,
          seccion.descripcion,
          seccion.ejemplo.resumen,
          seccion.ejemplo.campoEjemplo,
          seccion.ejemplo.resultadoEjemplo,
          seccion.ejemplo.queRevisar,
        ].join(' '),
      );
      const coincideEnSeccion = textoSeccion.includes(queryNorm);
      const pasosCoincidentes = seccion.pasos.filter((p) =>
        normalizarTexto(p.texto).includes(queryNorm),
      );
      if (!coincideEnSeccion && pasosCoincidentes.length === 0) {
        return null;
      }
      return {
        seccion,
        pasosVisibles:
          pasosCoincidentes.length > 0 ? pasosCoincidentes : seccion.pasos,
        coincideEnSeccion,
      };
    }).filter((item): item is NonNullable<typeof item> => item !== null);
  }, [queryNorm]);

  const totalPasosVisibles = useMemo(
    () =>
      seccionesFiltradas.reduce(
        (acc, item) => acc + item.pasosVisibles.length,
        0,
      ),
    [seccionesFiltradas],
  );

  const toggleSeccion = (id: string) => {
    setAbiertas((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandirTodas = () => {
    const mapa: Record<string, boolean> = {};
    for (const s of SECCIONES_MANUAL) mapa[s.id] = true;
    setAbiertas(mapa);
  };

  const contraerTodas = () => {
    setAbiertas({});
  };

  const handleClickDestino = (destino: DestinoManual) => {
    if (destino === 'publico') {
      onAbrirFormularioPublico();
      return;
    }
    onNavegar(destino);
  };

  const handleDescargarPdf = async () => {
    setGenerandoPdf(true);
    setAvisoPdf(null);
    try {
      const { jsPDF } = await import('jspdf');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 15;
      const contentWidth = pageWidth - margin * 2;
      let y = margin;

      const asegurarEspacio = (necesarioMm: number) => {
        if (y + necesarioMm > pageHeight - margin) {
          pdf.addPage();
          y = margin;
        }
      };

      const escribirBloque = (
        texto: string,
        fontSize: number,
        estilo: 'normal' | 'bold' | 'italic',
        color: [number, number, number],
        indent = 0,
        lineHeight = 5,
      ) => {
        pdf.setFont('helvetica', estilo);
        pdf.setFontSize(fontSize);
        pdf.setTextColor(color[0], color[1], color[2]);
        const lineas = pdf.splitTextToSize(
          sanitizarParaPdf(texto),
          contentWidth - indent,
        ) as string[];
        for (const linea of lineas) {
          asegurarEspacio(lineHeight + 1);
          pdf.text(linea, margin + indent, y);
          y += lineHeight;
        }
      };

      // Encabezado del documento
      pdf.setFillColor(24, 24, 24);
      pdf.rect(margin, y, contentWidth, 22, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(14);
      pdf.setTextColor(245, 245, 243);
      pdf.text(BRAND_CONFIG.nombreEstudio, margin + 6, y + 9);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      pdf.setTextColor(212, 163, 115);
      pdf.text(
        'Manual interactivo de procedimiento (con ejemplos)',
        margin + 6,
        y + 16,
      );
      y += 30;

      for (const seccion of SECCIONES_MANUAL) {
        asegurarEspacio(28);
        // Título de sección
        pdf.setFillColor(244, 241, 234);
        pdf.rect(margin, y - 4, contentWidth, 10, 'F');
        pdf.setDrawColor(158, 42, 43);
        pdf.setLineWidth(0.7);
        pdf.line(margin, y - 4, margin, y + 6);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(11);
        pdf.setTextColor(24, 24, 24);
        pdf.text(
          sanitizarParaPdf(`Sección ${seccion.numero}: ${seccion.titulo}`),
          margin + 4,
          y + 2.5,
        );
        y += 11;

        escribirBloque(seccion.descripcion, 9.5, 'normal', [85, 83, 77], 0, 4.6);
        y += 2;

        // Bloque de ejemplo
        asegurarEspacio(26);
        escribirBloque('Ejemplo visual de llenado:', 9.5, 'bold', [158, 42, 43], 2, 4.6);
        escribirBloque(seccion.ejemplo.resumen, 9, 'italic', [24, 24, 24], 4, 4.4);
        escribirBloque(
          `Campo de ejemplo: ${seccion.ejemplo.campoEjemplo}`,
          8.8,
          'normal',
          [24, 24, 24],
          4,
          4.3,
        );
        escribirBloque(
          `Resultado de ejemplo: ${seccion.ejemplo.resultadoEjemplo}`,
          8.8,
          'normal',
          [24, 24, 24],
          4,
          4.3,
        );
        escribirBloque(
          `Qué revisar: ${seccion.ejemplo.queRevisar}`,
          8.8,
          'bold',
          [146, 64, 14],
          4,
          4.3,
        );
        y += 3;

        // Pasos
        escribirBloque('Pasos:', 9.5, 'bold', [24, 24, 24], 0, 4.8);
        for (const paso of seccion.pasos) {
          escribirBloque(
            `${paso.numero}. ${paso.texto}`,
            9,
            'normal',
            [24, 24, 24],
            4,
            4.5,
          );
        }
        y += 6;
      }

      // Guía de Arquetipos y Portafolios
      asegurarEspacio(32);
      pdf.setFillColor(24, 24, 24);
      pdf.rect(margin, y - 4, contentWidth, 11, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.setTextColor(212, 163, 115);
      pdf.text(
        sanitizarParaPdf('Guia de Arquetipos y Portafolios (6 perfiles)'),
        margin + 4,
        y + 3,
      );
      y += 12;

      escribirBloque(
        'Usa esta guia para curar hasta 4 fotos en tu perfil de invitacion y etiquetarlas segun el estilo de cada arquetipo.',
        9,
        'italic',
        [85, 83, 77],
        0,
        4.4,
      );
      y += 2;

      for (const item of GUIA_ARQUETIPOS_PORTAFOLIO) {
        asegurarEspacio(34);
        pdf.setFillColor(244, 241, 234);
        pdf.rect(margin, y - 3.5, contentWidth, 8.5, 'F');
        pdf.setDrawColor(158, 42, 43);
        pdf.setLineWidth(0.6);
        pdf.line(margin, y - 3.5, margin, y + 5);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(10);
        pdf.setTextColor(24, 24, 24);
        pdf.text(
          sanitizarParaPdf(
            `${item.arquetipo} · ${item.estilo} · ${item.sesiones} ses. · ${item.presupuesto}`,
          ),
          margin + 4,
          y + 2,
        );
        y += 9;
        escribirBloque(
          `Etapa: ${item.etapa}. ${item.respuestaSocial}`,
          8.6,
          'italic',
          [85, 83, 77],
          3,
          4.2,
        );
        escribirBloque(
          `Rasgos visuales: ${item.rasgosVisuales}`,
          8.6,
          'normal',
          [24, 24, 24],
          3,
          4.2,
        );
        escribirBloque(
          `Direccion tecnica: ${item.direccionTecnica}`,
          8.6,
          'normal',
          [24, 24, 24],
          3,
          4.2,
        );
        escribirBloque(
          `Curacion de portafolio: ${item.tipPortafolio}`,
          8.6,
          'bold',
          [146, 64, 14],
          3,
          4.2,
        );
        y += 3;
      }

      // Bloque de contacto y redes del estudio
      const sello = construirLineasSelloEstudio(perfilEstudio);
      const lineasContacto = sello.contacto
        ? (pdf.splitTextToSize(
            sanitizarParaPdf(sello.contacto),
            contentWidth - 8,
          ) as string[])
        : [];
      const lineasUbicacion = sello.ubicacion
        ? (pdf.splitTextToSize(
            sanitizarParaPdf(sello.ubicacion),
            contentWidth - 8,
          ) as string[])
        : [];
      const altoBloqueContacto =
        11 + (lineasContacto.length + lineasUbicacion.length) * 4.5 + 3;
      asegurarEspacio(altoBloqueContacto + 6);
      y += 4;
      pdf.setFillColor(24, 24, 24);
      pdf.rect(margin, y - 3, contentWidth, altoBloqueContacto, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9.5);
      pdf.setTextColor(212, 163, 115);
      pdf.text(sanitizarParaPdf(sello.titulo), margin + 4, y + 3);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8.4);
      pdf.setTextColor(245, 245, 243);
      let yContacto = y + 8.5;
      for (const linea of lineasContacto) {
        pdf.text(linea, margin + 4, yContacto);
        yContacto += 4.5;
      }
      for (const linea of lineasUbicacion) {
        pdf.text(linea, margin + 4, yContacto);
        yContacto += 4.5;
      }
      y += altoBloqueContacto + 2;

      pdf.save(`manual-${BRAND_CONFIG.prefijoArchivo.toLowerCase()}-procedimiento.pdf`);
      setAvisoPdf('Listo. Manual descargado en PDF.');
    } catch {
      setAvisoPdf(
        'No se pudo generar el PDF en este navegador. Usa el botón Imprimir para guardarlo como PDF.',
      );
    } finally {
      setGenerandoPdf(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Barra superior: descripción y botones de descarga */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-xs text-[var(--color-texto-claro-suave)]">
          Guía interactiva paso a paso. Toca cada tarjeta para ver el ejemplo de llenado, qué revisar y el acceso directo en la app.
        </p>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <DinkyMotionButton
            type="button"
            onClick={() => setEditorialAbierto(true)}
            className="px-3.5 py-2 border border-[var(--color-acento)]/70 bg-[var(--color-fondo-elevado)] hover:border-[var(--color-acento-claro)] text-[var(--color-papel-claro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-[var(--color-acento)]" aria-hidden="true" />
            Manual Editorial (21 cartas)
          </DinkyMotionButton>
          <DinkyMotionButton
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 border border-[var(--color-borde)]/60 bg-[var(--color-superficie-oscura)] hover:border-[var(--color-acento)]/70 text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Imprimir
          </DinkyMotionButton>
          <DinkyMotionButton
            type="button"
            disabled={generandoPdf}
            onClick={() => void handleDescargarPdf()}
            className="px-3.5 py-2 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-2 transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
            {generandoPdf ? TONO_DINKY.cargando : 'Descargar manual en PDF'}
          </DinkyMotionButton>
        </div>
      </div>

      {editorialAbierto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Manual de Operación del Método ${BRAND_CONFIG.nombreCorto} — Edición de Autor`}
          className="no-print fixed inset-0 z-50 bg-[var(--color-fondo-oscuro)]/92 backdrop-blur-sm flex flex-col p-3 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--color-fondo-elevado)] border border-[var(--color-cobre)]/50 border-b-0 rounded-t-[4px] px-4 py-3">
            <div className="min-w-0">
              <div className="text-xs font-heading uppercase tracking-widest text-[var(--color-acento)]">
                Edición de Autor · 14 capítulos · 21 cartas
              </div>
              <div className="text-sm font-semibold text-[var(--color-texto-claro)] truncate">
                Manual de Operación del Método {BRAND_CONFIG.nombreCorto}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => editorialIframeRef.current?.contentWindow?.print()}
                className="px-3 py-1.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                Imprimir / Guardar PDF
              </button>
              <a
                href={BRAND_CONFIG.manualUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 border border-[var(--color-borde)]/60 hover:border-[var(--color-acento)] text-[var(--color-papel-claro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                Abrir pestaña
              </a>
              <button
                type="button"
                onClick={() => setEditorialAbierto(false)}
                aria-label="Cerrar manual editorial"
                className="p-1.5 border border-[var(--color-borde)]/60 hover:border-[var(--color-texto-claro)] text-[var(--color-texto-claro-suave)] hover:text-[var(--color-texto-claro)] rounded-[4px] transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <iframe
            ref={editorialIframeRef}
            src={BRAND_CONFIG.manualUrl}
            title={`Manual de Operación del Método ${BRAND_CONFIG.nombreCorto} — Edición de Autor`}
            className="flex-1 w-full bg-[var(--color-fondo-oscuro)] border border-[var(--color-cobre)]/50 rounded-b-[4px]"
          />
        </div>
      )}

      {avisoPdf && (
        <div
          role="status"
          className="no-print p-3 rounded-[4px] border border-[var(--color-acento)]/50 bg-[var(--color-superficie-oscura)] text-xs text-[var(--color-papel-claro)] flex items-center justify-between gap-2"
        >
          <span>{avisoPdf}</span>
          <button
            type="button"
            onClick={() => setAvisoPdf(null)}
            className="text-[var(--color-acento)] hover:underline whitespace-nowrap"
          >
            Cerrar
          </button>
        </div>
      )}

      <article className="dinky-paper-sheet p-5 sm:p-8 space-y-6 print:shadow-none print:border-none print:p-2">
        <BinderClip />

        <header className="border-b-2 border-[var(--color-texto-oscuro)]/20 pb-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-heading font-semibold uppercase tracking-[0.18em] text-[var(--color-acento-secundario)]">
              Manual interactivo de procedimiento
            </span>
            <MetalBadge
              label={`${seccionesFiltradas.length} ${seccionesFiltradas.length === 1 ? 'sección' : 'secciones'} · ${totalPasosVisibles} ${totalPasosVisibles === 1 ? 'paso' : 'pasos'}`}
              tono="cobre"
            />
          </div>
          <h2 className="font-heading text-xl sm:text-2xl font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
            {BRAND_CONFIG.nombreEstudio} · Flujo paso a paso
          </h2>
          <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
            Usa el buscador para ir directo a un tema (por ejemplo: alergias, seña o finalizar), expande cada tarjeta para ver el ejemplo práctico y marca cada paso como hecho.
          </p>
        </header>

        {/* TUT.5 — Barra de progreso general (o por sesión) */}
        <div className="no-print dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                  Progreso {sesionId ? `de la sesión ${sesionId}` : 'general del manual'}
                </span>
                <MetalBadge
                  label={
                    pasosCompletadosTotal === 0
                      ? 'Pendiente'
                      : pasosCompletadosTotal >= TOTAL_PASOS_MANUAL
                        ? 'Completado'
                        : 'En progreso'
                  }
                  tono={
                    pasosCompletadosTotal >= TOTAL_PASOS_MANUAL
                      ? 'ok'
                      : pasosCompletadosTotal > 0
                        ? 'cobre'
                        : 'neutral'
                  }
                />
              </div>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums">
                <strong className="text-[var(--color-texto-oscuro)]">
                  {pasosCompletadosTotal} de {TOTAL_PASOS_MANUAL} pasos completados
                </strong>{' '}
                ({porcentajeProgresoTotal}%) · Sincronizado entre dispositivos.
              </p>
              {sinConexion && (
                <p
                  className="text-[11px] font-medium text-[var(--color-advertencia)] bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)]/60 rounded-[4px] px-2.5 py-1.5 mt-1"
                  role="status"
                >
                  {MENSAJE_SIN_CONEXION_SYNC}
                </p>
              )}
              {avisoMigracion && (
                <p
                  className="text-[11px] text-[var(--color-exito)] bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] px-2.5 py-1 mt-1"
                  role="status"
                >
                  {avisoMigracion}
                </p>
              )}
              {errorProgreso && (
                <p className="text-[11px] text-[var(--color-error)]" role="alert">
                  {errorProgreso}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {sesionId && onVolverASesion && (
                <button
                  type="button"
                  onClick={() => onVolverASesion(sesionId)}
                  className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap"
                >
                  Volver a {sesionId}
                </button>
              )}
              {sesionId && onCambiarAGeneral && (
                <button
                  type="button"
                  onClick={onCambiarAGeneral}
                  className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap"
                >
                  Ver progreso general
                </button>
              )}
              <button
                type="button"
                disabled={pasosCompletadosTotal === 0 || guardandoProgreso}
                onClick={() => void handleReiniciarProgreso()}
                className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-error-fondo)] hover:border-[var(--color-error-borde)] hover:text-[var(--color-error)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reiniciar progreso
              </button>
            </div>
          </div>

          <div
            role="progressbar"
            aria-valuenow={porcentajeProgresoTotal}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${pasosCompletadosTotal} de ${TOTAL_PASOS_MANUAL} pasos completados`}
            className="h-2.5 w-full rounded-full bg-[var(--color-texto-oscuro)]/10 overflow-hidden"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                pasosCompletadosTotal >= TOTAL_PASOS_MANUAL
                  ? 'bg-[var(--color-exito)]'
                  : 'bg-[var(--color-acento-secundario)]'
              }`}
              style={{ width: `${porcentajeProgresoTotal}%` }}
            />
          </div>
        </div>

        {/* Buscador y controles de acordeón */}
        <div className="no-print space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[var(--color-texto-oscuro-suave)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder='Buscar paso por palabra clave (ej. "alergias", "seña", "finalizar")...'
                aria-label="Buscar en el manual de procedimiento"
                className="dinky-input-paper w-full pl-9 pr-9 py-2.5 text-xs sm:text-sm"
              />
              {busqueda && (
                <button
                  type="button"
                  onClick={() => setBusqueda('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] rounded"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={expandirTodas}
                className="px-3 py-2 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap"
              >
                Expandir todo
              </button>
              <button
                type="button"
                onClick={contraerTodas}
                className="px-3 py-2 border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap"
              >
                Contraer
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[var(--color-texto-oscuro-suave)] mr-1">Atajos:</span>
            {SUGERENCIAS_BUSQUEDA.map((kw) => {
              const activo = normalizarTexto(busqueda.trim()) === normalizarTexto(kw);
              return (
                <button
                  key={kw}
                  type="button"
                  onClick={() => setBusqueda(activo ? '' : kw)}
                  className={`px-2.5 py-1 rounded-[4px] text-[11px] font-medium border transition-colors ${
                    activo
                      ? 'bg-[var(--color-acento-secundario)] border-[var(--color-acento-secundario)] text-[var(--color-texto-claro)]'
                      : 'bg-[var(--color-papel-claro)] border-[var(--color-texto-oscuro)]/15 text-[var(--color-texto-oscuro)] hover:border-[var(--color-acento-secundario)]/50'
                  }`}
                >
                  {kw}
                </button>
              );
            })}
          </div>
        </div>

        {/* Lista de tarjetas / acordeones interactivos */}
        {seccionesFiltradas.length === 0 ? (
          <div
            role="status"
            className="dinky-paper-inset p-8 text-center rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-2"
          >
            <p className="text-sm font-semibold text-[var(--color-texto-oscuro)]">
              {TONO_DINKY.sinDatos}
            </p>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
              No se encontraron pasos para «{busqueda}». Prueba con otra palabra como «alergias», «seña» o «finalizar».
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {seccionesFiltradas.map(({ seccion, pasosVisibles }) => {
              const expandida = Boolean(queryNorm) || Boolean(abiertas[seccion.id]);
              const hechosSeccion = seccion.pasos.filter(
                (p) => Boolean(progreso[`${seccion.id}-${p.numero}`]),
              ).length;
              const estadoSeccion: 'pendiente' | 'en_progreso' | 'completado' =
                hechosSeccion === 0
                  ? 'pendiente'
                  : hechosSeccion >= seccion.pasos.length
                    ? 'completado'
                    : 'en_progreso';
              return (
                <section
                  key={seccion.id}
                  id={`manual-${seccion.id}`}
                  className={`rounded-[4px] border overflow-hidden break-inside-avoid transition-shadow hover:shadow-sm ${
                    estadoSeccion === 'completado'
                      ? 'border-[var(--color-exito)]/40 bg-[var(--color-exito-fondo)]/30'
                      : estadoSeccion === 'en_progreso'
                        ? 'border-[var(--color-acento)]/80 bg-white/80'
                        : 'border-[var(--color-texto-oscuro)]/20 bg-white/80'
                  }`}
                >
                  {/* Cabecera interactiva del acordeón */}
                  <button
                    type="button"
                    aria-expanded={expandida}
                    onClick={() => toggleSeccion(seccion.id)}
                    className={`w-full p-4 sm:p-5 flex items-start justify-between gap-3 text-left transition-colors ${
                      estadoSeccion === 'completado'
                        ? 'bg-[var(--color-exito-borde)]/50 hover:bg-[var(--color-exito-borde)]/80'
                        : 'bg-[var(--color-papel-claro)]/70 hover:bg-[var(--color-papel-crema)]'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-0.5 p-2 rounded-[4px] bg-white border border-[var(--color-texto-oscuro)]/15 shrink-0">
                        {estadoSeccion === 'completado' ? (
                          <Check className="w-4 h-4 text-[var(--color-exito)]" aria-hidden="true" />
                        ) : (
                          seccion.icono
                        )}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--color-acento-secundario)]">
                            Sección {seccion.numero}
                          </span>
                          <MetalBadge
                            label={`${hechosSeccion}/${seccion.pasos.length} hechos`}
                            tono={
                              estadoSeccion === 'completado'
                                ? 'ok'
                                : estadoSeccion === 'en_progreso'
                                  ? 'cobre'
                                  : 'neutral'
                            }
                          />
                          <span
                            className={`text-[10px] font-semibold uppercase tracking-wider ${
                              estadoSeccion === 'completado'
                                ? 'text-[var(--color-exito)]'
                                : estadoSeccion === 'en_progreso'
                                  ? 'text-[var(--color-advertencia)]'
                                  : 'text-[var(--color-texto-oscuro-suave)]'
                            }`}
                          >
                            {estadoSeccion === 'completado'
                              ? 'Completado'
                              : estadoSeccion === 'en_progreso'
                                ? 'En progreso'
                                : 'Pendiente'}
                          </span>
                        </div>
                        <h3 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                          {seccion.titulo}
                        </h3>
                        <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-snug">
                          {seccion.descripcion}
                        </p>
                      </div>
                    </div>

                    <span className="no-print mt-1 shrink-0 text-[var(--color-texto-oscuro-suave)]">
                      {expandida ? (
                        <ChevronDown className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-5 h-5" aria-hidden="true" />
                      )}
                    </span>
                  </button>

                  {/* Contenido expandible (siempre visible al imprimir) */}
                  <div
                    className={`${
                      expandida ? 'block' : 'hidden print:block'
                    } p-4 sm:p-5 space-y-5 border-t border-[var(--color-texto-oscuro)]/15`}
                  >
                    {/* Bloque visual de ejemplo de llenado */}
                    <div className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-acento)]/60 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/10 pb-2">
                        <span className="font-heading text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-acento-secundario)]">
                          Ejemplo visual de llenado (datos ficticios)
                        </span>
                        <span className="text-[10px] font-mono text-[var(--color-texto-oscuro-suave)] uppercase">
                          Referencia práctica
                        </span>
                      </div>

                      <p className="text-xs font-medium text-[var(--color-texto-oscuro)] italic leading-relaxed">
                        {seccion.ejemplo.resumen}
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="p-3 rounded-[4px] bg-white border border-[var(--color-texto-oscuro)]/15 space-y-1">
                          <span className="block text-[10px] font-heading font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                            Campo de ejemplo
                          </span>
                          <p className="text-xs text-[var(--color-texto-oscuro)] leading-relaxed">
                            {seccion.ejemplo.campoEjemplo}
                          </p>
                        </div>

                        <div className="p-3 rounded-[4px] bg-white border border-[var(--color-texto-oscuro)]/15 space-y-1">
                          <span className="block text-[10px] font-heading font-semibold uppercase tracking-wider text-[var(--color-exito)]">
                            Resultado de ejemplo
                          </span>
                          <p className="text-xs text-[var(--color-texto-oscuro)] leading-relaxed">
                            {seccion.ejemplo.resultadoEjemplo}
                          </p>
                        </div>

                        <div className="p-3 rounded-[4px] bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)]/50 space-y-1">
                          <span className="block text-[10px] font-heading font-semibold uppercase tracking-wider text-[var(--color-advertencia)]">
                            Qué revisar
                          </span>
                          <p className="text-xs text-[var(--color-advertencia-oscuro)] leading-relaxed">
                            {seccion.ejemplo.queRevisar}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Pasos numerados con checkbox Hecho y enlaces */}
                    <ol className="space-y-2.5">
                      {pasosVisibles.map((paso) => {
                        const clavePaso = `${seccion.id}-${paso.numero}`;
                        const hecho = Boolean(progreso[clavePaso]);
                        return (
                        <li
                          key={clavePaso}
                          className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 p-3 border rounded-[4px] transition-colors ${
                            hecho
                              ? 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)]'
                              : 'bg-[var(--color-papel-suave)] border-[var(--color-texto-oscuro)]/10'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <label className="no-print inline-flex items-center gap-1.5 mt-0.5 shrink-0 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={hecho}
                                onChange={() => void togglePasoHecho(clavePaso)}
                                className="w-4 h-4 accent-[var(--color-exito)] rounded cursor-pointer"
                              />
                              <span className="text-[11px] font-medium text-[var(--color-texto-oscuro-suave)]">
                                Hecho
                              </span>
                            </label>
                            <span
                              className={`font-mono text-xs font-semibold rounded-[4px] px-2 py-0.5 shrink-0 tabular-nums border ${
                                hecho
                                  ? 'text-[var(--color-exito)] bg-[var(--color-exito-borde)] border-[var(--color-exito-claro)]'
                                  : 'text-[var(--color-acento-secundario)] bg-[var(--color-acento-secundario-fondo)] border-[var(--color-acento-secundario)]/25'
                              }`}
                            >
                              {hecho ? '✓' : paso.numero}
                            </span>
                            <p
                              className={`text-xs sm:text-sm leading-snug ${
                                hecho
                                  ? 'text-[var(--color-exito)] line-through decoration-[var(--color-exito)]/50'
                                  : 'text-[var(--color-texto-oscuro)]'
                              }`}
                            >
                              <strong className="font-semibold">
                                Paso {paso.numero}:
                              </strong>{' '}
                              {paso.texto}
                            </p>
                          </div>

                          {paso.destino && paso.enlaceLabel && (
                            <button
                              type="button"
                              onClick={() => handleClickDestino(paso.destino!)}
                              className="no-print self-start sm:self-auto px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] hover:border-[var(--color-texto-oscuro)] text-[var(--color-texto-oscuro)] text-[11px] font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                            >
                              <span>{paso.enlaceLabel}</span>
                              {paso.destino === 'publico' ? (
                                <ExternalLink
                                  className="w-3 h-3"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ArrowRight
                                  className="w-3 h-3"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          )}
                        </li>
                        );
                      })}
                    </ol>

                    {/* Botón destacado "Ver en la app" */}
                    <div className="no-print pt-2 border-t border-[var(--color-texto-oscuro)]/10 flex justify-end">
                      <DinkyMotionButton
                        type="button"
                        onClick={() =>
                          handleClickDestino(seccion.destinoPrincipal)
                        }
                        className="px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-2 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-[var(--color-acento)]" aria-hidden="true" />
                        <span>{seccion.etiquetaVerEnApp}</span>
                        {seccion.destinoPrincipal === 'publico' ? (
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </DinkyMotionButton>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* Guía de Arquetipos y Portafolios */}
        <section
          id="manual-guia-arquetipos"
          className="pt-4 border-t-2 border-[var(--color-texto-oscuro)]/20 space-y-4 break-inside-avoid"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-heading font-semibold uppercase tracking-[0.16em] text-[var(--color-acento-secundario)]">
                Referencia para armar portafolios
              </span>
              <MetalBadge label="6 arquetipos · Estilos y técnicas" tono="cobre" />
            </div>
            <h3 className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              Guía de Arquetipos y Portafolios
            </h3>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
              Etiqueta cada foto de tu tarjeta de invitación con uno de estos arquetipos (o «General»). Cuando un invitado descubra su resultado, «Conoce a tu tatuador» priorizará los trabajos que correspondan a su perfil.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {GUIA_ARQUETIPOS_PORTAFOLIO.map((item) => (
              <div
                key={item.arquetipo}
                className="p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-suave)] space-y-2.5 break-inside-avoid"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/10 pb-2">
                  <div>
                    <h4 className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                      {item.arquetipo}
                    </h4>
                    <p className="text-[11px] font-medium text-[var(--color-acento-secundario)]">
                      {item.estilo}
                    </p>
                  </div>
                  <div className="text-right font-mono text-[10px] text-[var(--color-texto-oscuro-suave)] tabular-nums">
                    <div>{item.sesiones} ses. · {item.presupuesto}</div>
                    <div className="uppercase">{item.etapa}</div>
                  </div>
                </div>
                <p className="text-[11px] italic text-[var(--color-texto-oscuro-suave)] leading-snug">
                  {item.respuestaSocial}
                </p>
                <div className="space-y-1.5 text-[11px] text-[var(--color-texto-oscuro)] leading-snug">
                  <p>
                    <strong className="font-semibold">Rasgos visuales:</strong>{' '}
                    {item.rasgosVisuales}
                  </p>
                  <p>
                    <strong className="font-semibold">Dirección técnica:</strong>{' '}
                    {item.direccionTecnica}
                  </p>
                  <p className="p-2 rounded-[4px] bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)]/40 text-[var(--color-advertencia-oscuro)]">
                    <strong className="font-semibold">Curación de portafolio:</strong>{' '}
                    {item.tipPortafolio}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Bloque de contacto y redes del estudio */}
        {(() => {
          const sello = construirLineasSelloEstudio(perfilEstudio);
          return (
            <div className="p-4 rounded-[4px] bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] space-y-1 break-inside-avoid">
              <div className="text-[10px] font-heading uppercase tracking-[0.16em] text-[var(--color-acento)]">
                Contacto y redes del estudio
              </div>
              <div className="text-xs font-semibold">{sello.titulo}</div>
              {sello.contacto && (
                <div className="text-[11px] text-[var(--color-neutro-claro)] break-words">
                  {sello.contacto}
                </div>
              )}
              {sello.ubicacion && (
                <div className="text-[11px] text-[var(--color-texto-claro-suave)] break-words">
                  {sello.ubicacion}
                </div>
              )}
            </div>
          );
        })()}

        <footer className="pt-3 border-t border-[var(--color-texto-oscuro)]/15 text-[11px] text-[var(--color-texto-oscuro-suave)] flex flex-wrap items-center justify-between gap-2">
          <span>
            {BRAND_CONFIG.nombreEstudio} · Manual interactivo de procedimiento
          </span>
          <span className="no-print">
            Los ejemplos usan datos ficticios y el PDF se genera con todo el manual completo.
          </span>
        </footer>
      </article>
    </div>
  );
};
