import React, { useMemo, useState } from 'react';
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
] as const;

const SECCIONES_MANUAL: SeccionManual[] = [
  {
    id: 'preparacion',
    numero: 1,
    titulo: 'Antes de la sesión (preparación)',
    descripcion:
      'Te permite revisar las citas del día, detectar alertas médicas o de presupuesto antes de sentar al cliente y conocer el historial previo de la sesión.',
    icono: <ClipboardCheck className="w-4 h-4 text-[#9E2A2B]" aria-hidden="true" />,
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
    icono: <Sparkles className="w-4 h-4 text-[#9E2A2B]" aria-hidden="true" />,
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
    icono: <BookOpen className="w-4 h-4 text-[#9E2A2B]" aria-hidden="true" />,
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
    icono: <Wallet className="w-4 h-4 text-[#9E2A2B]" aria-hidden="true" />,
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
    icono: <DollarSign className="w-4 h-4 text-[#9E2A2B]" aria-hidden="true" />,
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
  onCambiarAGeneral?: () => void;
  onVolverASesion?: (sesionId: string) => void;
  onNavegar: (destino: Exclude<DestinoManual, 'publico'>) => void;
  onAbrirFormularioPublico: () => void;
}

export const ManualProcedimientoView: React.FC<ManualProcedimientoViewProps> = ({
  sesionId = null,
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
      pdf.text('DINKY Estudio de Tatuajes', margin + 6, y + 9);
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

      pdf.save('manual-dinky-procedimiento.pdf');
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
        <p className="text-xs text-[#B8BCC2]">
          Guía interactiva paso a paso. Toca cada tarjeta para ver el ejemplo de llenado, qué revisar y el acceso directo en la app.
        </p>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <DinkyMotionButton
            type="button"
            onClick={() => setEditorialAbierto(true)}
            className="px-3.5 py-2 border border-[#D4A373]/70 bg-[#1B1D21] hover:border-[#E2B48A] text-[#F4F1EA] text-xs font-medium rounded-[4px] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
            Manual Editorial (21 cartas)
          </DinkyMotionButton>
          <DinkyMotionButton
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 border border-[#6E7378]/60 bg-[#232629] hover:border-[#D4A373]/70 text-[#F5F5F3] text-xs font-medium rounded-[4px] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Imprimir
          </DinkyMotionButton>
          <DinkyMotionButton
            type="button"
            disabled={generandoPdf}
            onClick={() => void handleDescargarPdf()}
            className="px-3.5 py-2 bg-[#9E2A2B] hover:bg-[#7F1D1D] text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center gap-2 transition-colors whitespace-nowrap disabled:opacity-60"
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
          aria-label="Manual de Operación del Método DINKY — Edición de Autor"
          className="no-print fixed inset-0 z-50 bg-[#141517]/92 backdrop-blur-sm flex flex-col p-3 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1D2024] border border-[#C87D55]/50 border-b-0 rounded-t-[4px] px-4 py-3">
            <div className="min-w-0">
              <div className="text-xs font-heading uppercase tracking-widest text-[#D4A373]">
                Edición de Autor · 14 capítulos · 21 cartas
              </div>
              <div className="text-sm font-semibold text-[#F5F5F3] truncate">
                Manual de Operación del Método DINKY
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => editorialIframeRef.current?.contentWindow?.print()}
                className="px-3 py-1.5 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                Imprimir / Guardar PDF
              </button>
              <a
                href="/manual-dinky-edicion-autor.html"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 border border-[#6E7378]/60 hover:border-[#D4A373] text-[#F4F1EA] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                Abrir pestaña
              </a>
              <button
                type="button"
                onClick={() => setEditorialAbierto(false)}
                aria-label="Cerrar manual editorial"
                className="p-1.5 border border-[#6E7378]/60 hover:border-[#F5F5F3] text-[#B8BCC2] hover:text-[#F5F5F3] rounded-[4px] transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <iframe
            ref={editorialIframeRef}
            src="/manual-dinky-edicion-autor.html"
            title="Manual de Operación del Método DINKY — Edición de Autor"
            className="flex-1 w-full bg-[#141517] border border-[#C87D55]/50 rounded-b-[4px]"
          />
        </div>
      )}

      {avisoPdf && (
        <div
          role="status"
          className="no-print p-3 rounded-[4px] border border-[#D4A373]/50 bg-[#232629] text-xs text-[#F4F1EA] flex items-center justify-between gap-2"
        >
          <span>{avisoPdf}</span>
          <button
            type="button"
            onClick={() => setAvisoPdf(null)}
            className="text-[#D4A373] hover:underline whitespace-nowrap"
          >
            Cerrar
          </button>
        </div>
      )}

      <article className="dinky-paper-sheet p-5 sm:p-8 space-y-6 print:shadow-none print:border-none print:p-2">
        <BinderClip />

        <header className="border-b-2 border-[#181818]/20 pb-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-heading font-semibold uppercase tracking-[0.18em] text-[#9E2A2B]">
              Manual interactivo de procedimiento
            </span>
            <MetalBadge
              label={`${seccionesFiltradas.length} ${seccionesFiltradas.length === 1 ? 'sección' : 'secciones'} · ${totalPasosVisibles} ${totalPasosVisibles === 1 ? 'paso' : 'pasos'}`}
              tono="cobre"
            />
          </div>
          <h2 className="font-heading text-xl sm:text-2xl font-semibold uppercase tracking-wide text-[#181818]">
            DINKY Estudio de Tatuajes · Flujo paso a paso
          </h2>
          <p className="text-xs text-[#55534D] leading-relaxed">
            Usa el buscador para ir directo a un tema (por ejemplo: alergias, seña o finalizar), expande cada tarjeta para ver el ejemplo práctico y marca cada paso como hecho.
          </p>
        </header>

        {/* TUT.5 — Barra de progreso general (o por sesión) */}
        <div className="no-print dinky-paper-inset p-4 rounded-[4px] border border-[#181818]/15 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-heading text-xs font-semibold uppercase tracking-wider text-[#181818]">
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
              <p className="text-xs text-[#55534D] tabular-nums">
                <strong className="text-[#181818]">
                  {pasosCompletadosTotal} de {TOTAL_PASOS_MANUAL} pasos completados
                </strong>{' '}
                ({porcentajeProgresoTotal}%) · Sincronizado entre dispositivos.
              </p>
              {sinConexion && (
                <p
                  className="text-[11px] font-medium text-[#92400E] bg-[#FFFBEB] border border-[#F59E0B]/60 rounded-[4px] px-2.5 py-1.5 mt-1"
                  role="status"
                >
                  {MENSAJE_SIN_CONEXION_SYNC}
                </p>
              )}
              {avisoMigracion && (
                <p
                  className="text-[11px] text-[#166534] bg-[#F0FDF4] border border-[#BBF7D0] rounded-[4px] px-2.5 py-1 mt-1"
                  role="status"
                >
                  {avisoMigracion}
                </p>
              )}
              {errorProgreso && (
                <p className="text-[11px] text-[#991B1B]" role="alert">
                  {errorProgreso}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {sesionId && onVolverASesion && (
                <button
                  type="button"
                  onClick={() => onVolverASesion(sesionId)}
                  className="px-3 py-1.5 border border-[#181818]/20 bg-white hover:bg-[#F4F1EA] text-[#181818] text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap"
                >
                  Volver a {sesionId}
                </button>
              )}
              {sesionId && onCambiarAGeneral && (
                <button
                  type="button"
                  onClick={onCambiarAGeneral}
                  className="px-3 py-1.5 border border-[#181818]/20 bg-white hover:bg-[#F4F1EA] text-[#55534D] hover:text-[#181818] text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap"
                >
                  Ver progreso general
                </button>
              )}
              <button
                type="button"
                disabled={pasosCompletadosTotal === 0 || guardandoProgreso}
                onClick={() => void handleReiniciarProgreso()}
                className="px-3 py-1.5 border border-[#181818]/20 bg-white hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#991B1B] text-[#181818] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 whitespace-nowrap"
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
            className="h-2.5 w-full rounded-full bg-[#181818]/10 overflow-hidden"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                pasosCompletadosTotal >= TOTAL_PASOS_MANUAL
                  ? 'bg-[#166534]'
                  : 'bg-[#9E2A2B]'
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
                className="w-4 h-4 text-[#55534D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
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
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#55534D] hover:text-[#181818] rounded"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={expandirTodas}
                className="px-3 py-2 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-[#E6DEC8] text-[#181818] text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap"
              >
                Expandir todo
              </button>
              <button
                type="button"
                onClick={contraerTodas}
                className="px-3 py-2 border border-[#181818]/20 bg-white hover:bg-[#F4F1EA] text-[#55534D] hover:text-[#181818] text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap"
              >
                Contraer
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#55534D] mr-1">Atajos:</span>
            {SUGERENCIAS_BUSQUEDA.map((kw) => {
              const activo = normalizarTexto(busqueda.trim()) === normalizarTexto(kw);
              return (
                <button
                  key={kw}
                  type="button"
                  onClick={() => setBusqueda(activo ? '' : kw)}
                  className={`px-2.5 py-1 rounded-[4px] text-[11px] font-medium border transition-colors ${
                    activo
                      ? 'bg-[#9E2A2B] border-[#9E2A2B] text-[#F5F5F3]'
                      : 'bg-[#F4F1EA] border-[#181818]/15 text-[#181818] hover:border-[#9E2A2B]/50'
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
            className="dinky-paper-inset p-8 text-center rounded-[4px] border border-[#181818]/15 space-y-2"
          >
            <p className="text-sm font-semibold text-[#181818]">
              {TONO_DINKY.sinDatos}
            </p>
            <p className="text-xs text-[#55534D]">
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
                      ? 'border-[#166534]/40 bg-[#F0FDF4]/30'
                      : estadoSeccion === 'en_progreso'
                        ? 'border-[#D4A373]/80 bg-white/80'
                        : 'border-[#181818]/20 bg-white/80'
                  }`}
                >
                  {/* Cabecera interactiva del acordeón */}
                  <button
                    type="button"
                    aria-expanded={expandida}
                    onClick={() => toggleSeccion(seccion.id)}
                    className={`w-full p-4 sm:p-5 flex items-start justify-between gap-3 text-left transition-colors ${
                      estadoSeccion === 'completado'
                        ? 'bg-[#DCFCE7]/50 hover:bg-[#DCFCE7]/80'
                        : 'bg-[#F4F1EA]/70 hover:bg-[#EFE8D8]'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-0.5 p-2 rounded-[4px] bg-white border border-[#181818]/15 shrink-0">
                        {estadoSeccion === 'completado' ? (
                          <Check className="w-4 h-4 text-[#166534]" aria-hidden="true" />
                        ) : (
                          seccion.icono
                        )}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#9E2A2B]">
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
                                ? 'text-[#166534]'
                                : estadoSeccion === 'en_progreso'
                                  ? 'text-[#92400E]'
                                  : 'text-[#55534D]'
                            }`}
                          >
                            {estadoSeccion === 'completado'
                              ? 'Completado'
                              : estadoSeccion === 'en_progreso'
                                ? 'En progreso'
                                : 'Pendiente'}
                          </span>
                        </div>
                        <h3 className="font-heading text-base font-semibold uppercase tracking-wide text-[#181818]">
                          {seccion.titulo}
                        </h3>
                        <p className="text-xs text-[#55534D] leading-snug">
                          {seccion.descripcion}
                        </p>
                      </div>
                    </div>

                    <span className="no-print mt-1 shrink-0 text-[#55534D]">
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
                    } p-4 sm:p-5 space-y-5 border-t border-[#181818]/15`}
                  >
                    {/* Bloque visual de ejemplo de llenado */}
                    <div className="dinky-paper-inset p-4 rounded-[4px] border border-[#D4A373]/60 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181818]/10 pb-2">
                        <span className="font-heading text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9E2A2B]">
                          Ejemplo visual de llenado (datos ficticios)
                        </span>
                        <span className="text-[10px] font-mono text-[#55534D] uppercase">
                          Referencia práctica
                        </span>
                      </div>

                      <p className="text-xs font-medium text-[#181818] italic leading-relaxed">
                        {seccion.ejemplo.resumen}
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="p-3 rounded-[4px] bg-white border border-[#181818]/15 space-y-1">
                          <span className="block text-[10px] font-heading font-semibold uppercase tracking-wider text-[#55534D]">
                            Campo de ejemplo
                          </span>
                          <p className="text-xs text-[#181818] leading-relaxed">
                            {seccion.ejemplo.campoEjemplo}
                          </p>
                        </div>

                        <div className="p-3 rounded-[4px] bg-white border border-[#181818]/15 space-y-1">
                          <span className="block text-[10px] font-heading font-semibold uppercase tracking-wider text-[#166534]">
                            Resultado de ejemplo
                          </span>
                          <p className="text-xs text-[#181818] leading-relaxed">
                            {seccion.ejemplo.resultadoEjemplo}
                          </p>
                        </div>

                        <div className="p-3 rounded-[4px] bg-[#FFFBEB] border border-[#F59E0B]/50 space-y-1">
                          <span className="block text-[10px] font-heading font-semibold uppercase tracking-wider text-[#92400E]">
                            Qué revisar
                          </span>
                          <p className="text-xs text-[#78350F] leading-relaxed">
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
                              ? 'bg-[#F0FDF4] border-[#BBF7D0]'
                              : 'bg-[#FAF8F4] border-[#181818]/10'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <label className="no-print inline-flex items-center gap-1.5 mt-0.5 shrink-0 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={hecho}
                                onChange={() => void togglePasoHecho(clavePaso)}
                                className="w-4 h-4 accent-[#166534] rounded cursor-pointer"
                              />
                              <span className="text-[11px] font-medium text-[#55534D]">
                                Hecho
                              </span>
                            </label>
                            <span
                              className={`font-mono text-xs font-semibold rounded-[4px] px-2 py-0.5 shrink-0 tabular-nums border ${
                                hecho
                                  ? 'text-[#166534] bg-[#DCFCE7] border-[#86EFAC]'
                                  : 'text-[#9E2A2B] bg-[#FDF8F6] border-[#9E2A2B]/25'
                              }`}
                            >
                              {hecho ? '✓' : paso.numero}
                            </span>
                            <p
                              className={`text-xs sm:text-sm leading-snug ${
                                hecho
                                  ? 'text-[#166534] line-through decoration-[#166534]/50'
                                  : 'text-[#181818]'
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
                              className="no-print self-start sm:self-auto px-3 py-1.5 border border-[#181818]/20 bg-white hover:bg-[#181818] hover:text-[#F5F5F3] hover:border-[#181818] text-[#181818] text-[11px] font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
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
                    <div className="no-print pt-2 border-t border-[#181818]/10 flex justify-end">
                      <DinkyMotionButton
                        type="button"
                        onClick={() =>
                          handleClickDestino(seccion.destinoPrincipal)
                        }
                        className="px-4 py-2 bg-[#181818] hover:bg-[#2A2C30] text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center gap-2 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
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

        <footer className="pt-3 border-t border-[#181818]/15 text-[11px] text-[#55534D] flex flex-wrap items-center justify-between gap-2">
          <span>
            DINKY Estudio de Tatuajes · Manual interactivo de procedimiento
          </span>
          <span className="no-print">
            Los ejemplos usan datos ficticios y el PDF se genera con todo el manual completo.
          </span>
        </footer>
      </article>
    </div>
  );
};
