export type VerticalFaqId = 'tatuajes' | 'barberia' | 'unas' | 'estetica';

export interface FaqPlantillaItem {
  id: string;
  titulo: string;
  respuesta: string;
  categoria: string;
  orden: number;
}

export interface PlantillaFaqVertical {
  id: VerticalFaqId;
  etiqueta: string;
  descripcion: string;
  items: FaqPlantillaItem[];
}

export const VERTICALES_FAQ: VerticalFaqId[] = [
  'tatuajes',
  'barberia',
  'unas',
  'estetica',
];

export const PLANTILLAS_FAQ: Record<VerticalFaqId, PlantillaFaqVertical> = {
  tatuajes: {
    id: 'tatuajes',
    etiqueta: 'Tatuajes',
    descripcion: 'Dolor, cuidados, cicatrización, preparación y reservas para estudios de tatuaje.',
    items: [
      {
        id: 'tatuajes-agendar',
        titulo: '¿Cómo agendo mi cita y cómo funciona el abono?',
        respuesta:
          'Puedes iniciar la lectura de cartas o ir directo al formulario de cita. Para confirmar tu fecha solicitamos un abono que se descuenta del total de la sesión. Los cambios de horario requieren aviso previo con al menos 48 horas.',
        categoria: 'Citas y pagos',
        orden: 1,
      },
      {
        id: 'tatuajes-dolor',
        titulo: '¿Duele hacerse un tatuaje?',
        respuesta:
          'La molestia varía según la zona y tu sensibilidad. Áreas con más músculo o piel firme suelen ser más llevaderas; zonas cercanas al hueso o muy sensibles pueden sentirse con mayor intensidad. Trabajamos a tu ritmo y hacemos pausas cuando las necesites.',
        categoria: 'Experiencia',
        orden: 2,
      },
      {
        id: 'tatuajes-cuidados',
        titulo: '¿Cuáles son los cuidados básicos después de tatuarme?',
        respuesta:
          'Lava suavemente la zona con jabón neutro y agua tibia, seca a toques con papel limpio y aplica una capa fina de crema hidratante indicada. Evita piscinas, playa, sauna, sol directo y rascar las costras durante la cicatrización.',
        categoria: 'Cuidados',
        orden: 3,
      },
      {
        id: 'tatuajes-cicatrizacion',
        titulo: '¿Cuánto tarda en cicatrizar completamente?',
        respuesta:
          'La superficie suele verse cerrada entre 2 y 3 semanas, aunque la piel continúa regenerándose por dentro durante unas 6 a 8 semanas. Pasado ese tiempo evaluamos si tu pieza requiere algún retoque.',
        categoria: 'Cuidados',
        orden: 4,
      },
      {
        id: 'tatuajes-preparacion',
        titulo: '¿Qué debo llevar y cómo prepararme el día de mi sesión?',
        respuesta:
          'Ven descansado, bien hidratado y habiendo comido antes. Usa ropa cómoda que facilite el acceso a la zona y trae tu documento de identidad. Evita alcohol y medicamentos que alteren la coagulación el día anterior (consulta con tu médico si usas tratamiento).',
        categoria: 'Preparación',
        orden: 5,
      },
      {
        id: 'tatuajes-diseno',
        titulo: '¿Puedo traer mi propia idea o solo usar las cartas?',
        respuesta:
          'Ambos caminos son válidos. Las cartas te ayudan a clarificar estilo, escala y energía si aún estás explorando. Si ya tienes referencias o una idea definida, puedes agendar directo y trabajar el diseño personalizado en consulta.',
        categoria: 'Diseño',
        orden: 6,
      },
      {
        id: 'tatuajes-edad',
        titulo: '¿Atienden a menores de edad?',
        respuesta:
          'Las políticas de edad mínima y autorización de representante legal dependen de la normativa vigente y de la evaluación del estudio. Escríbenos antes de agendar para confirmar los requisitos aplicables.',
        categoria: 'Citas y pagos',
        orden: 7,
      },
    ],
  },
  barberia: {
    id: 'barberia',
    etiqueta: 'Barbería',
    descripcion: 'Reservas, tiempos de corte, cuidado de barba y mantenimiento.',
    items: [
      {
        id: 'barberia-reserva',
        titulo: '¿Necesito cita previa o atienden por orden de llegada?',
        respuesta:
          'Recomendamos reservar con anticipación para asegurar tu horario y dedicar el tiempo necesario a tu corte o arreglo de barba. Según disponibilidad diaria también atendemos por orden de llegada.',
        categoria: 'Citas',
        orden: 1,
      },
      {
        id: 'barberia-duracion',
        titulo: '¿Cuánto dura cada servicio?',
        respuesta:
          'Un corte clásico o fade suele tomar entre 40 y 50 minutos. Los combos de corte y barba con toalla caliente duran aproximadamente 75 minutos.',
        categoria: 'Servicios',
        orden: 2,
      },
      {
        id: 'barberia-barba',
        titulo: '¿Cómo mantengo la barba entre visitas?',
        respuesta:
          'Lávala con champú específico 2 a 3 veces por semana, seca suavemente y aplica aceite o bálsamo hidratante a diario para mantenerla suave, sin picazón y con buen perfilado.',
        categoria: 'Cuidados',
        orden: 3,
      },
      {
        id: 'barberia-frecuencia',
        titulo: '¿Cada cuánto conviene retocar un corte degradado?',
        respuesta:
          'Para mantener el degradado nítido y las líneas definidas, lo ideal es retocar cada 2 o 3 semanas según el crecimiento de tu cabello.',
        categoria: 'Cuidados',
        orden: 4,
      },
      {
        id: 'barberia-referencia',
        titulo: '¿Puedo mostrar fotos de referencia?',
        respuesta:
          'Sí, traer fotos nos ayuda a alinear expectativas. Además te asesoramos según la forma de tu rostro, tipo de cabello y remolinos naturales.',
        categoria: 'Servicios',
        orden: 5,
      },
    ],
  },
  unas: {
    id: 'unas',
    etiqueta: 'Uñas',
    descripcion: 'Duración de sets, retoques, retirado seguro y cuidado de uñas.',
    items: [
      {
        id: 'unas-duracion',
        titulo: '¿Cuánto dura un esmaltado semipermanente o set de gel?',
        respuesta:
          'En condiciones normales el semipermanente dura entre 2 y 3 semanas, y los sets en gel o acrílico entre 3 y 4 semanas antes de requerir mantenimiento.',
        categoria: 'Servicios',
        orden: 1,
      },
      {
        id: 'unas-retirado',
        titulo: '¿Cómo debo retirar el producto sin dañar mi uña natural?',
        respuesta:
          'Evita arrancar o levantar el gel por tu cuenta, ya que desprende capas de la uña natural. Agenda un retirado profesional para proteger la lámina ungueal e hidratarla correctamente.',
        categoria: 'Cuidados',
        orden: 2,
      },
      {
        id: 'unas-cuidados',
        titulo: '¿Qué cuidados prolongan la duración de mi manicura?',
        respuesta:
          'Usa guantes al lavar o usar productos de limpieza, hidrata tus cutículas con aceite a diario y evita usar las uñas como herramienta para abrir envases.',
        categoria: 'Cuidados',
        orden: 3,
      },
      {
        id: 'unas-preparacion',
        titulo: '¿Cómo debo llegar a mi cita?',
        respuesta:
          'Ven con las manos limpias y sin cremas pesadas justo antes de la cita. Si traes producto de otro salón, avísanos al reservar para contemplar el tiempo de retirado.',
        categoria: 'Preparación',
        orden: 4,
      },
      {
        id: 'unas-disenos',
        titulo: '¿Puedo solicitar diseños personalizados?',
        respuesta:
          '¡Por supuesto! Envíamos tu referencia antes de la cita para confirmar disponibilidad de materiales, tiempo estimado y presupuesto.',
        categoria: 'Citas y pagos',
        orden: 5,
      },
    ],
  },
  estetica: {
    id: 'estetica',
    etiqueta: 'Estética',
    descripcion: 'Valoración previa, sesiones, preparación y cuidados post-tratamiento.',
    items: [
      {
        id: 'estetica-valoracion',
        titulo: '¿Se realiza una evaluación previa antes de un tratamiento?',
        respuesta:
          'Sí, siempre iniciamos con una valoración para conocer tu tipo de piel, objetivos y antecedentes, recomendando el protocolo más seguro para ti.',
        categoria: 'Servicios',
        orden: 1,
      },
      {
        id: 'estetica-preparacion',
        titulo: '¿Cómo me preparo antes de una sesión facial o estética?',
        respuesta:
          'Evita exfoliantes agresivos, ácidos fuertes y exposición solar intensa al menos 48 horas antes. Llega preferiblemente sin maquillaje pesado.',
        categoria: 'Preparación',
        orden: 2,
      },
      {
        id: 'estetica-cuidados',
        titulo: '¿Qué cuidados necesito después del procedimiento?',
        respuesta:
          'La protección solar diaria, hidratación suave y evitar fuentes de calor extremo (sauna, vapor, sol directo) son clave durante los días posteriores según las indicaciones de tu especialista.',
        categoria: 'Cuidados',
        orden: 3,
      },
      {
        id: 'estetica-sesiones',
        titulo: '¿Cuántas sesiones necesito para ver resultados?',
        respuesta:
          'Algunos tratamientos muestran frescura desde la primera visita; otros requieren un plan progresivo de varias sesiones. Definimos la frecuencia exacta en tu valoración inicial.',
        categoria: 'Servicios',
        orden: 4,
      },
      {
        id: 'estetica-reprogramar',
        titulo: '¿Puedo reprogramar mi cita?',
        respuesta:
          'Sí, puedes solicitar cambios de horario avisando con anticipación según las políticas de reserva vigentes del estudio.',
        categoria: 'Citas y pagos',
        orden: 5,
      },
    ],
  },
};
