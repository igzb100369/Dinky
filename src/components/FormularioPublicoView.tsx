import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarSearch,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  RefreshCw,
  Shuffle,
} from 'lucide-react';
import type { DiagnosticoCalculado } from '../engine/archetypeEngine';
import {
  calcularDiagnosticoPublico,
  enviarFormularioPublico,
  guardarArquetipoPendienteSinCita,
} from '../services/dinkyDb';
import {
  ANTICOAGULANTES_OPCIONES,
  BLOQUE_I_OPCIONES,
  BLOQUE_II_OPCIONES,
  BLOQUE_III_OPCIONES,
  BLOQUE_IV_OPCIONES,
  CANAL_CAPTACION_PUBLICO_OPCIONES,
  CATEGORIAS_VERBALIZACION,
  COLOR_DESEADO_OPCIONES,
  CONDICION_PIEL_OPCIONES,
  CONDICIONES_ABONO_TEXTO,
  CONSENTIMIENTO_TEXTO,
  EMBARAZO_LACTANCIA_OPCIONES,
  ESTILO_DESEADO_OPCIONES,
  GENERO_OPCIONES,
  NIVEL_DETALLE_DESEADO_OPCIONES,
  RANGOS_PRESUPUESTO_OPCIONES,
  SI_NO_NO_SE_OPCIONES,
  SI_NO_OPCIONES,
} from '../types/dinky';
import { analizarPresupuestoCliente } from '../utils/presupuestoAnalisis';
import {
  BLOQUE_INTRODUCCIONES,
  elegirIdeaAleatoriaSegura,
  obtenerPersonalidadCarta,
  PORTADA_NARRATIVA,
  SUGERENCIAS_VERBALIZACION_1,
  SugerenciaConector,
} from '../utils/narrativaRitual';
import { calcularSintesisPublica } from '../utils/verbalizacion';
import { CartaCeroOverlay } from './CartaCeroOverlay';
import { ClientTopBar } from './ClientTopBar';
import {
  ConsentimientoTutorModal,
  DatosTutorMenor,
} from './ConsentimientoTutorModal';
import { ConsultaServiciosView } from './ConsultaServiciosView';
import { MiCitaView } from './MiCitaView';
import { ZonaSelectField } from './ZonaSelectField';

type ModoPublico =
  | 'portada'
  | 'mi_cita'
  | 'consulta_servicios'
  | 'descubrimiento_carta0'
  | 'descubrimiento_datos'
  | 'descubrimiento_bloques'
  | 'descubrimiento_verbalizacion'
  | 'descubrimiento_presupuesto'
  | 'descubrimiento_revelacion'
  | 'cita';

const MENSAJE_DESPEDIDA_ARQUETIPO =
  'Gracias por descubrir tu arquetipo. Si algún día quieres agendar tu cita, aquí estaremos.';

interface FormularioPublicoViewProps {
  onIrAAccesoTatuador: () => void;
}

export const FormularioPublicoView: React.FC<FormularioPublicoViewProps> = ({
  onIrAAccesoTatuador,
}) => {
  const [modo, setModo] = useState<ModoPublico>('portada');
  const [pasoBloque, setPasoBloque] = useState<number>(1);
  const [pasoVerbalizacion, setPasoVerbalizacion] = useState<0 | 1 | 2 | 3>(0);
  const [ayudaPantalla1Abierta, setAyudaPantalla1Abierta] = useState(false);
  const [ayudaPantalla2Abierta, setAyudaPantalla2Abierta] = useState(false);
  const [sugerenciaConectorId, setSugerenciaConectorId] = useState<string | null>(
    null,
  );
  const [continuacionConector, setContinuacionConector] = useState('');
  const [ideaSorpresa1, setIdeaSorpresa1] = useState<string | null>(null);
  const [ideaSorpresa2, setIdeaSorpresa2] = useState<string | null>(null);
  const inputIntento1Ref = useRef<HTMLInputElement | null>(null);
  const inputIntento2Ref = useRef<HTMLInputElement | null>(null);
  const inputConector1Ref = useRef<HTMLInputElement | null>(null);
  const [bloqueI, setBloqueI] = useState('');
  const [bloqueII, setBloqueII] = useState('');
  const [bloqueIII, setBloqueIII] = useState('');
  const [matizIII, setMatizIII] = useState('');
  const [bloqueIV, setBloqueIV] = useState('');
  const [intento1, setIntento1] = useState('');
  const [intento2, setIntento2] = useState('');
  const [categoriaVerbalizacion, setCategoriaVerbalizacion] = useState('');
  const [rangoPresupuesto, setRangoPresupuesto] = useState('');
  const [calculandoArquetipo, setCalculandoArquetipo] = useState(false);
  const [resultadoDescubrimiento, setResultadoDescubrimiento] =
    useState<DiagnosticoCalculado | null>(null);
  const [mensajeDespedida, setMensajeDespedida] = useState<string | null>(null);
  const [errorDescubrimiento, setErrorDescubrimiento] = useState<string | null>(null);
  const [modalSalirRitualAbierto, setModalSalirRitualAbierto] = useState(false);
  const [modalGuardarAlSalirAbierto, setModalGuardarAlSalirAbierto] =
    useState(false);

  const [mostrarFormCorreoArquetipo, setMostrarFormCorreoArquetipo] =
    useState(false);
  const [correoArquetipoInput, setCorreoArquetipoInput] = useState('');
  const [nombreArquetipoInput, setNombreArquetipoInput] = useState('');
  const [consentimientoArquetipo, setConsentimientoArquetipo] = useState(true);
  const [enviandoCorreoArquetipo, setEnviandoCorreoArquetipo] = useState(false);
  const [errorCorreoArquetipo, setErrorCorreoArquetipo] = useState<string | null>(
    null,
  );
  const [correoArquetipoEnviado, setCorreoArquetipoEnviado] = useState<
    string | null
  >(null);

  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [mayorDeEdad, setMayorDeEdad] = useState('');
  const [tutorConsentimiento, setTutorConsentimiento] =
    useState<DatosTutorMenor | null>(null);
  const [modalTutorAbierto, setModalTutorAbierto] = useState(false);
  const [telefono, setTelefono] = useState('');
  const [cedula, setCedula] = useState('');
  const [edad, setEdad] = useState('');
  const [genero, setGenero] = useState('');
  const [canalCaptacion, setCanalCaptacion] = useState('');
  const [alergias, setAlergias] = useState('');
  const [anticoagulantes, setAnticoagulantes] = useState('');
  const [condicionPiel, setCondicionPiel] = useState('');
  const [enfermedadSanguinea, setEnfermedadSanguinea] = useState('');
  const [medicamentos, setMedicamentos] = useState('');
  const [medicamentosDetalle, setMedicamentosDetalle] = useState('');
  const [embarazoLactancia, setEmbarazoLactancia] = useState('');
  const [diabetes, setDiabetes] = useState('');
  const [epilepsia, setEpilepsia] = useState('');
  const [consentimiento, setConsentimiento] = useState(false);
  const [fechaTentativa, setFechaTentativa] = useState('');
  const [zonaCuerpo, setZonaCuerpo] = useState('');

  // Preguntas 15-19
  const [ideaFrase, setIdeaFrase] = useState('');
  const [estiloDeseado, setEstiloDeseado] = useState('');
  const [colorDeseado, setColorDeseado] = useState('');
  const [nivelDetalleDeseado, setNivelDetalleDeseado] = useState('');
  const [imagenReferenciaUrl, setImagenReferenciaUrl] = useState('');

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmacion, setConfirmacion] = useState<{
    nombre: string;
    clienteExistente: boolean;
    codigoCita: string;
    sesionId: string;
  } | null>(null);
  const [codigoCopiado, setCodigoCopiado] = useState(false);
  const [sesionIdCopiado, setSesionIdCopiado] = useState(false);
  const [miCitaPrefill, setMiCitaPrefill] = useState<{
    sesionId: string;
    codigo: string;
  }>({ sesionId: '', codigo: '' });

  const tieneDescubrimientoPreseleccionado = Boolean(
    bloqueI && bloqueII && bloqueIII && bloqueIV && resultadoDescubrimiento,
  );

  const edadParsed = Number(edad);
  const edadValida =
    edad.trim() !== '' &&
    !Number.isNaN(edadParsed) &&
    edadParsed >= 1 &&
    edadParsed <= 130
      ? edadParsed
      : null;
  const incongruenciaEdad =
    mayorDeEdad === 'Sí' && edadValida !== null && edadValida < 19;
  const requiereTutor = mayorDeEdad === 'No' || incongruenciaEdad;
  const mensajeTutorRequerido = incongruenciaEdad
    ? `Detectamos una incongruencia: indicaste ser mayor de 18, pero tu edad es ${edad.trim()}. Para continuar, necesitamos el consentimiento de un adulto responsable.`
    : 'Para agendar necesitas el consentimiento de un adulto responsable. Completa la autorización de consentimiento para menores.';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!nombre.trim()) {
      setError('1. El nombre completo es obligatorio.');
      return;
    }
    const correoLimpio = correo.trim().toLowerCase();
    if (!correoLimpio || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      setError('2. Ingresa un correo electrónico válido.');
      return;
    }
    if (!mayorDeEdad) {
      setError('Indica si eres mayor de 18 años.');
      return;
    }
    if (edadValida === null) {
      setError('3. Ingresa una edad numérica válida.');
      return;
    }
    if (requiereTutor && !tutorConsentimiento?.consentimiento) {
      setError(mensajeTutorRequerido);
      return;
    }
    if (!telefono.trim()) {
      setError('4. El teléfono es obligatorio.');
      return;
    }
    if (!cedula.trim()) {
      setError('5. El número de cédula es obligatorio.');
      return;
    }
    if (!genero) {
      setError('6. Selecciona una opción en Género.');
      return;
    }
    if (!canalCaptacion) {
      setError('7. Selecciona cómo te enteraste de este servicio.');
      return;
    }
    if (!alergias.trim()) {
      setError('8. Indica tus alergias conocidas o escribe "Ninguna".');
      return;
    }
    if (!anticoagulantes) {
      setError('9. Indica si tomas algún medicamento anticoagulante.');
      return;
    }
    if (!condicionPiel) {
      setError('10. Indica si tienes alguna condición de piel.');
      return;
    }
    if (!enfermedadSanguinea) {
      setError('Bioseguridad: indica si tienes alguna enfermedad sanguínea.');
      return;
    }
    if (!medicamentos) {
      setError('Bioseguridad: indica si tomas algún medicamento actualmente.');
      return;
    }
    if (medicamentos === 'Sí' && !medicamentosDetalle.trim()) {
      setError('Bioseguridad: especifica qué medicamento tomas actualmente.');
      return;
    }
    if (!embarazoLactancia) {
      setError('Bioseguridad: indica si estás embarazada o en periodo de lactancia.');
      return;
    }
    if (!diabetes) {
      setError('Bioseguridad: indica si tienes diabetes.');
      return;
    }
    if (!epilepsia) {
      setError('Bioseguridad: indica si tienes epilepsia o convulsiones.');
      return;
    }
    if (!consentimiento) {
      setError(
        '11. Debes aceptar el tratamiento de tus datos personales para enviar la solicitud.',
      );
      return;
    }
    if (!fechaTentativa) {
      setError('13. Selecciona una fecha tentativa para la sesión.');
      return;
    }
    if (!zonaCuerpo.trim() || zonaCuerpo.trim() === 'Otro') {
      setError('14. Indica o especifica la zona del cuerpo donde te gustaría el tatuaje.');
      return;
    }
    if (!ideaFrase.trim()) {
      setError('15. Cuéntame tu idea en una frase.');
      return;
    }
    if (!estiloDeseado) {
      setError('16. Selecciona el estilo que te atrae.');
      return;
    }
    if (!colorDeseado) {
      setError('17. Selecciona una opción de color.');
      return;
    }
    if (!nivelDetalleDeseado) {
      setError('18. Selecciona el nivel de detalle.');
      return;
    }

    setEnviando(true);
    try {
      const marcaTemporal = new Date().toISOString();
      const res = await enviarFormularioPublico({
        nombre,
        correo: correoLimpio,
        mayorDeEdad,
        tutorConsentimiento: requiereTutor ? tutorConsentimiento : null,
        telefono,
        cedula,
        edad,
        genero,
        canalCaptacion,
        alergias,
        anticoagulantes,
        condicionPiel,
        enfermedadSanguinea,
        medicamentos,
        medicamentosDetalle:
          medicamentos === 'Sí' ? medicamentosDetalle : '',
        embarazoLactancia,
        diabetes,
        epilepsia,
        consentimiento: true,
        timestampConsentimiento: marcaTemporal,
        fechaTentativa,
        zonaCuerpo,
        ideaFrase,
        estiloDeseado,
        colorDeseado,
        nivelDetalleDeseado,
        imagenReferenciaUrl,
        ...(tieneDescubrimientoPreseleccionado && resultadoDescubrimiento
          ? {
              bloqueI,
              bloqueII,
              bloqueIII,
              bloqueIV,
              matizIII,
              rangoPresupuesto,
              diagnostico: resultadoDescubrimiento,
              intento1: intento1.trim(),
              intento2: intento2.trim(),
              categoriaVerbalizacion,
              sintesisFigura: calcularSintesisPublica({ intento1, intento2 }),
            }
          : {}),
      });
      setConfirmacion({
        nombre: res.nombre,
        clienteExistente: res.clienteExistente,
        codigoCita: res.codigoCita,
        sesionId: res.sesionId,
      });
      setCodigoCopiado(false);
      setSesionIdCopiado(false);
    } catch (err) {
      let msg = 'No pudimos registrar tu solicitud. Intenta de nuevo.';
      if (err instanceof Error) {
        if (err.message.startsWith('{')) {
          try {
            const parsed = JSON.parse(err.message) as { error?: string };
            msg = parsed.error || msg;
          } catch {
            msg = err.message;
          }
        } else {
          msg = err.message;
        }
      }
      setError(msg);
    } finally {
      setEnviando(false);
    }
  };

  const limpiarDescubrimiento = () => {
    setBloqueI('');
    setBloqueII('');
    setBloqueIII('');
    setMatizIII('');
    setBloqueIV('');
    setIntento1('');
    setIntento2('');
    setCategoriaVerbalizacion('');
    setRangoPresupuesto('');
    setPasoBloque(1);
    setPasoVerbalizacion(0);
    setAyudaPantalla1Abierta(false);
    setAyudaPantalla2Abierta(false);
    setSugerenciaConectorId(null);
    setContinuacionConector('');
    setIdeaSorpresa1(null);
    setIdeaSorpresa2(null);
    setResultadoDescubrimiento(null);
    setErrorDescubrimiento(null);
    setCalculandoArquetipo(false);
    setModalSalirRitualAbierto(false);
    setModalGuardarAlSalirAbierto(false);
    setMostrarFormCorreoArquetipo(false);
    setErrorCorreoArquetipo(null);
    setCorreoArquetipoEnviado(null);
    setEnviandoCorreoArquetipo(false);
  };

  const sugerenciaConectorActiva: SugerenciaConector | null =
    SUGERENCIAS_VERBALIZACION_1.find((s) => s.id === sugerenciaConectorId) ?? null;

  const puedeContinuarPantalla1 = sugerenciaConectorActiva
    ? continuacionConector.trim().length > 0
    : intento1.trim().length > 0;

  const hayProgresoRitual = Boolean(
    bloqueI ||
      bloqueII ||
      bloqueIII ||
      bloqueIV ||
      intento1.trim() ||
      intento2.trim() ||
      categoriaVerbalizacion ||
      rangoPresupuesto,
  );

  const enFlujoRitual =
    modo === 'descubrimiento_carta0' ||
    modo === 'descubrimiento_datos' ||
    modo === 'descubrimiento_bloques' ||
    modo === 'descubrimiento_verbalizacion' ||
    modo === 'descubrimiento_presupuesto' ||
    modo === 'descubrimiento_revelacion';

  const solicitarVolverInicioRitual = () => {
    if (calculandoArquetipo) return;
    if (enFlujoRitual && hayProgresoRitual && !correoArquetipoEnviado) {
      setModalSalirRitualAbierto(true);
      return;
    }
    limpiarDescubrimiento();
    setConfirmacion(null);
    setError(null);
    setMensajeDespedida(null);
    setMiCitaPrefill({ sesionId: '', codigo: '' });
    setModo('portada');
  };

  const confirmarSalirRitual = () => {
    limpiarDescubrimiento();
    setError(null);
    setModo('portada');
  };

  const reiniciar = () => {
    setNombre('');
    setCorreo('');
    setMayorDeEdad('');
    setTutorConsentimiento(null);
    setModalTutorAbierto(false);
    setTelefono('');
    setCedula('');
    setEdad('');
    setGenero('');
    setCanalCaptacion('');
    setAlergias('');
    setAnticoagulantes('');
    setCondicionPiel('');
    setEnfermedadSanguinea('');
    setMedicamentos('');
    setMedicamentosDetalle('');
    setEmbarazoLactancia('');
    setDiabetes('');
    setEpilepsia('');
    setConsentimiento(false);
    setFechaTentativa('');
    setZonaCuerpo('');
    setIdeaFrase('');
    setEstiloDeseado('');
    setColorDeseado('');
    setNivelDetalleDeseado('');
    setImagenReferenciaUrl('');
    limpiarDescubrimiento();
    setCorreoArquetipoInput('');
    setNombreArquetipoInput('');
    setConsentimientoArquetipo(true);
    setMensajeDespedida(null);
    setError(null);
    setConfirmacion(null);
    setCodigoCopiado(false);
    setSesionIdCopiado(false);
    setMiCitaPrefill({ sesionId: '', codigo: '' });
    setModo('portada');
  };

  const finalizarSalidaSoloDescubrir = () => {
    setNombre('');
    setCorreo('');
    limpiarDescubrimiento();
    setError(null);
    setMensajeDespedida(MENSAJE_DESPEDIDA_ARQUETIPO);
    setModo('portada');
  };

  const handleSoloQueriaDescubrir = async () => {
    if (correoArquetipoEnviado) {
      finalizarSalidaSoloDescubrir();
      return;
    }

    const correoExistente = correo.trim().toLowerCase();
    if (
      resultadoDescubrimiento &&
      correoExistente &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoExistente)
    ) {
      setErrorCorreoArquetipo(null);
      setEnviandoCorreoArquetipo(true);
      try {
        await guardarArquetipoPendienteSinCita({
          correo: correoExistente,
          nombre: nombre.trim(),
          bloqueI,
          bloqueII,
          bloqueIII,
          bloqueIV,
          rangoPresupuesto,
          diagnostico: resultadoDescubrimiento,
          intento1: intento1.trim(),
          intento2: intento2.trim(),
          categoriaVerbalizacion,
          sintesisFigura: calcularSintesisPublica({ intento1, intento2 }),
        });
        finalizarSalidaSoloDescubrir();
        return;
      } catch (err) {
        setErrorCorreoArquetipo(
          err instanceof Error
            ? err.message
            : 'No pudimos guardar tu resultado. Intenta de nuevo.',
        );
        return;
      } finally {
        setEnviandoCorreoArquetipo(false);
      }
    }

    setErrorCorreoArquetipo(null);
    setCorreoArquetipoInput(correoExistente);
    setNombreArquetipoInput(nombre);
    setModalGuardarAlSalirAbierto(true);
  };

  const handleAgendarConArquetipo = () => {
    setError(null);
    setMensajeDespedida(null);
    setModo('cita');
  };

  const ejecutarEnvioCorreoArquetipo = async (
    correoObjetivo: string,
    nombreObjetivo?: string,
    salirDespues?: boolean,
  ) => {
    if (!resultadoDescubrimiento) return;
    const correoLimpio = correoObjetivo.trim().toLowerCase();
    if (!correoLimpio || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      setErrorCorreoArquetipo('Ingresa un correo electrónico válido.');
      return;
    }
    if (!consentimientoArquetipo) {
      setErrorCorreoArquetipo(
        'Autoriza el envío para poder guardar tu arquetipo y enviártelo.',
      );
      return;
    }

    setErrorCorreoArquetipo(null);
    setEnviandoCorreoArquetipo(true);
    try {
      const res = await guardarArquetipoPendienteSinCita({
        correo: correoLimpio,
        nombre: (nombreObjetivo ?? nombre).trim(),
        bloqueI,
        bloqueII,
        bloqueIII,
        bloqueIV,
        rangoPresupuesto,
        diagnostico: resultadoDescubrimiento,
        intento1: intento1.trim(),
        intento2: intento2.trim(),
        categoriaVerbalizacion,
        sintesisFigura: calcularSintesisPublica({ intento1, intento2 }),
      });
      if (salirDespues) {
        finalizarSalidaSoloDescubrir();
        return;
      }
      setCorreo(res.correo);
      if (nombreObjetivo?.trim() && !nombre.trim()) {
        setNombre(nombreObjetivo.trim());
      }
      setCorreoArquetipoEnviado(res.correo);
      setMostrarFormCorreoArquetipo(false);
      setModalGuardarAlSalirAbierto(false);
    } catch (err) {
      setErrorCorreoArquetipo(
        err instanceof Error
          ? err.message
          : 'No pudimos registrar tu solicitud. Intenta de nuevo.',
      );
    } finally {
      setEnviandoCorreoArquetipo(false);
    }
  };

  const handleClickEnviarArquetipoCorreo = () => {
    setErrorCorreoArquetipo(null);
    const correoExistente = correo.trim().toLowerCase();
    if (correoExistente && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoExistente)) {
      void ejecutarEnvioCorreoArquetipo(correoExistente, nombre);
      return;
    }
    setCorreoArquetipoInput(correoExistente);
    setNombreArquetipoInput(nombre);
    setMostrarFormCorreoArquetipo(true);
  };

  const handleIniciarBloques = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorDescubrimiento(null);
    if (!nombre.trim()) {
      setErrorDescubrimiento('Ingresa tu nombre para comenzar.');
      return;
    }
    const correoLimpio = correo.trim().toLowerCase();
    if (!correoLimpio || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      setErrorDescubrimiento('Ingresa un correo electrónico válido.');
      return;
    }
    setPasoBloque(1);
    setModo('descubrimiento_bloques');
  };

  const handleRevelarArquetipo = async () => {
    if (!bloqueIV) {
      setErrorDescubrimiento('Elige una opción del bloque 4.');
      return;
    }
    if (!rangoPresupuesto) {
      setErrorDescubrimiento('Elige un rango de presupuesto para continuar.');
      return;
    }
    setErrorDescubrimiento(null);
    setCalculandoArquetipo(true);
    try {
      const [diag] = await Promise.all([
        calcularDiagnosticoPublico({
          Bloque_I: bloqueI,
          Bloque_II: bloqueII,
          Bloque_III: bloqueIII,
          Bloque_IV: bloqueIV,
          Matiz_III: matizIII,
        }),
        new Promise<void>((resolve) => {
          setTimeout(resolve, 2000);
        }),
      ]);
      setResultadoDescubrimiento(diag);
      setModo('descubrimiento_revelacion');
    } catch (err) {
      setErrorDescubrimiento(
        err instanceof Error
          ? err.message
          : 'No pudimos revelar tu arquetipo. Intenta de nuevo.',
      );
    } finally {
      setCalculandoArquetipo(false);
    }
  };

  const bloqueActualValor =
    pasoBloque === 1
      ? bloqueI
      : pasoBloque === 2
        ? bloqueII
        : pasoBloque === 3
          ? bloqueIII
          : bloqueIV;

  const bloqueActualOpciones =
    pasoBloque === 1
      ? BLOQUE_I_OPCIONES
      : pasoBloque === 2
        ? BLOQUE_II_OPCIONES
        : pasoBloque === 3
          ? BLOQUE_III_OPCIONES
          : BLOQUE_IV_OPCIONES;

  const setBloqueActualValor = (valor: string) => {
    if (pasoBloque === 1) setBloqueI(valor);
    else if (pasoBloque === 2) setBloqueII(valor);
    else if (pasoBloque === 3) {
      setBloqueIII(valor);
      setMatizIII('');
    } else setBloqueIV(valor);
    setErrorDescubrimiento(null);
  };

  return (
    <div className="min-h-screen bg-[#F7F6F3] flex flex-col">
      <ClientTopBar
        variant="light"
        onIrInicio={solicitarVolverInicioRitual}
        onIrAAccesoTatuador={onIrAAccesoTatuador}
      />

      <main className="flex-1 px-4 sm:px-6 py-8 sm:py-10 max-w-3xl w-full mx-auto">
        {confirmacion ? (
          <section className="bg-white border border-[#E5E3DD] rounded-xl p-8 sm:p-10 text-center space-y-5">
            <CheckCircle2
              className="w-10 h-10 text-[#9E2A2B] mx-auto"
              aria-hidden="true"
            />
            <h1 className="text-2xl font-semibold text-[#141413] leading-snug">
              {confirmacion.clienteExistente
                ? 'Ya tienes una cita registrada con este correo. Hemos creado una nueva sesión pendiente para ti.'
                : `Gracias, ${confirmacion.nombre}. Hemos recibido tu solicitud. Nos pondremos en contacto contigo pronto.`}
            </h1>
            <div className="max-w-md mx-auto p-5 bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl space-y-4">
              <p className="text-sm font-semibold text-[#141413] leading-relaxed">
                Tu código de cita es{' '}
                <span className="font-mono text-[#9E2A2B] tracking-wider">
                  {confirmacion.codigoCita}
                </span>
                . Guárdalo para consultar o reagendar.
              </p>

              <div className="space-y-2.5 pt-2 border-t border-[#E5E3DD]">
                <div className="flex items-center justify-between gap-2 bg-white border border-[#E5E3DD] rounded-lg px-3.5 py-2.5">
                  <div className="text-left">
                    <div className="text-[11px] text-[#5C5B57]">
                      Código de cita
                    </div>
                    <div className="font-mono text-base font-bold tracking-wider text-[#141413] tabular-nums">
                      {confirmacion.codigoCita}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard
                        ?.writeText(confirmacion.codigoCita)
                        .then(() => {
                          setCodigoCopiado(true);
                        })
                        .catch(() => {});
                    }}
                    className="px-2.5 py-1.5 border border-[#E5E3DD] bg-white hover:bg-[#F4F1EA] text-xs font-medium text-[#141413] rounded-md inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                  >
                    {codigoCopiado ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copiar código
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 bg-white border border-[#E5E3DD] rounded-lg px-3.5 py-2.5">
                  <div className="text-left">
                    <div className="text-[11px] text-[#5C5B57]">
                      ID de la sesión
                    </div>
                    <div className="font-mono text-base font-bold tracking-wider text-[#141413] tabular-nums">
                      {confirmacion.sesionId}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard
                        ?.writeText(confirmacion.sesionId)
                        .then(() => {
                          setSesionIdCopiado(true);
                        })
                        .catch(() => {});
                    }}
                    className="px-2.5 py-1.5 border border-[#E5E3DD] bg-white hover:bg-[#F4F1EA] text-xs font-medium text-[#141413] rounded-md inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                  >
                    {sesionIdCopiado ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copiar ID
                      </>
                    )}
                  </button>
                </div>
              </div>

              <p className="text-xs text-[#5C5B57] leading-relaxed">
                Necesitarás tanto tu <strong className="text-[#141413]">ID de la sesión</strong> como tu <strong className="text-[#141413]">código de cita</strong> para consultar o reagendar en <strong className="text-[#141413]">Mi cita</strong>.
              </p>
            </div>

            <div className="max-w-lg mx-auto p-5 bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl text-left space-y-2.5">
              <h2 className="text-sm font-semibold text-[#141413]">
                Condiciones de abono
              </h2>
              <p className="text-xs sm:text-sm text-[#141413] leading-relaxed whitespace-pre-line">
                {CONDICIONES_ABONO_TEXTO}
              </p>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const sesionGuardada = confirmacion.sesionId;
                  const codigoGuardado = confirmacion.codigoCita;
                  setConfirmacion(null);
                  setMiCitaPrefill({
                    sesionId: sesionGuardada,
                    codigo: codigoGuardado,
                  });
                  setModo('mi_cita');
                }}
                className="px-5 py-2.5 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <CalendarSearch className="w-4 h-4" aria-hidden="true" />
                Ver en Mi cita
              </button>
              <button
                type="button"
                onClick={reiniciar}
                className="px-5 py-2.5 border border-[#E5E3DD] text-sm font-medium text-[#141413] rounded-lg hover:bg-[#FAF9F6] transition-colors whitespace-nowrap"
              >
                Volver al inicio
              </button>
            </div>
          </section>
        ) : modo === 'mi_cita' ? (
          <MiCitaView
            sesionIdInicial={miCitaPrefill.sesionId}
            codigoInicial={miCitaPrefill.codigo}
          />
        ) : modo === 'consulta_servicios' ? (
          <ConsultaServiciosView />
        ) : modo === 'portada' ? (
          <section className="space-y-6">
            {mensajeDespedida && (
              <div
                role="status"
                className="bg-white border border-[#E5E3DD] rounded-xl p-5 flex items-start justify-between gap-4"
              >
                <p className="text-sm text-[#141413] leading-relaxed">
                  {mensajeDespedida}
                </p>
                <button
                  type="button"
                  onClick={() => setMensajeDespedida(null)}
                  className="text-xs font-medium text-[#5C5B57] hover:text-[#141413] whitespace-nowrap shrink-0"
                >
                  Cerrar
                </button>
              </div>
            )}

            <div className="bg-white border border-[#E5E3DD] rounded-xl p-8 sm:p-10 space-y-6">
              <div className="space-y-3">
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#141413] leading-tight">
                  {PORTADA_NARRATIVA.titulo}
                </h1>
                <p className="text-sm sm:text-base text-[#5C5B57] leading-relaxed max-w-xl">
                  {PORTADA_NARRATIVA.subtitulo}
                </p>
              </div>

              <div className="pt-2 space-y-4">
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMensajeDespedida(null);
                      setErrorDescubrimiento(null);
                      setModo('descubrimiento_carta0');
                    }}
                    className="w-full py-5 px-6 bg-[#9E2A2B] hover:bg-[#822223] text-white rounded-xl transition-colors flex items-center justify-between gap-4 text-left"
                  >
                    <div className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                      {PORTADA_NARRATIVA.boton}
                    </div>
                    <ArrowRight className="w-6 h-6 shrink-0" aria-hidden="true" />
                  </button>
                  <p className="text-xs sm:text-sm text-[#5C5B57]">
                    {PORTADA_NARRATIVA.bajoBoton}
                  </p>
                </div>

                <div className="pt-4 flex flex-col gap-3 border-t border-[#E5E3DD]">
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMensajeDespedida(null);
                        limpiarDescubrimiento();
                        setModo('cita');
                      }}
                      className="w-full py-3.5 px-5 border border-[#141413] bg-white hover:bg-[#FAF9F6] text-[#141413] rounded-xl transition-colors flex items-center justify-between gap-3 text-left"
                    >
                      <span className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold">
                        <Calendar className="w-4 h-4" aria-hidden="true" />
                        Agendar directamente
                      </span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>
                    <p className="text-xs sm:text-sm text-[#5C5B57] leading-relaxed">
                      {PORTADA_NARRATIVA.enlaceSecundario}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMensajeDespedida(null);
                        setMiCitaPrefill({ sesionId: '', codigo: '' });
                        setModo('mi_cita');
                      }}
                      className="px-4 py-2 border border-[#141413] bg-white text-xs font-semibold text-[#141413] hover:bg-[#FAF9F6] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <CalendarSearch className="w-3.5 h-3.5" aria-hidden="true" />
                      Mi cita
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMensajeDespedida(null);
                        setModo('consulta_servicios');
                      }}
                      className="px-4 py-2 border border-[#E5E3DD] bg-white text-xs font-semibold text-[#141413] hover:bg-[#FAF9F6] rounded-lg transition-colors whitespace-nowrap"
                    >
                      Consulta de servicios
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : modo === 'descubrimiento_carta0' ? (
          <CartaCeroOverlay
            onComenzar={() => {
              setErrorDescubrimiento(null);
              setPasoBloque(1);
              setModo('descubrimiento_bloques');
            }}
            onVolver={solicitarVolverInicioRitual}
            onIrAAccesoTatuador={onIrAAccesoTatuador}
          />
        ) : modo === 'descubrimiento_datos' ? (
          <section className="bg-white border border-[#E5E3DD] rounded-xl p-6 sm:p-8 space-y-6">
            <div className="border-b border-[#E5E3DD] pb-4">
              <h1 className="text-2xl font-bold tracking-tight text-[#141413]">
                Antes de comenzar el ritual
              </h1>
              <p className="text-sm text-[#5C5B57] mt-1">
                Solo necesitamos tu nombre y correo para personalizar tu resultado.
              </p>
            </div>

            <form onSubmit={handleIniciarBloques} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-[#141413] mb-1.5">
                  Nombre completo *
                </label>
                <input
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="¿Cómo te llamas?"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#141413] mb-1.5">
                  Correo electrónico *
                </label>
                <input
                  type="email"
                  required
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="tu@correo.com"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>

              {errorDescubrimiento && (
                <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
                  {errorDescubrimiento}
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-[#E5E3DD]">
                <button
                  type="button"
                  onClick={() => setModo('portada')}
                  className="px-4 py-2.5 border border-[#E5E3DD] text-xs font-medium text-[#141413] rounded-lg hover:bg-[#FAF9F6] transition-colors whitespace-nowrap"
                >
                  Atrás
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  Comenzar las 4 elecciones
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          </section>
        ) : modo === 'descubrimiento_bloques' ? (
          <section
            key={`bloques-${pasoBloque}`}
            className="ritual-screen-fade bg-white border border-[#E5E3DD] rounded-xl p-6 sm:p-8 space-y-6"
          >
            <div className="space-y-3 border-b border-[#E5E3DD] pb-4">
              <div className="text-xs font-medium text-[#5C5B57] tabular-nums">
                Bloque {pasoBloque} de 4
              </div>

              <div>
                <h1 className="text-xl font-bold tracking-tight text-[#141413]">
                  {BLOQUE_INTRODUCCIONES[pasoBloque] ||
                    'Elige la carta que más resuena contigo'}
                </h1>
              </div>

              <div
                className="w-full h-1.5 bg-[#EFECE6] rounded-full overflow-hidden"
                aria-hidden="true"
              >
                <div
                  className="h-full bg-[#9E2A2B] transition-all duration-200"
                  style={{ width: `${(pasoBloque / 4) * 100}%` }}
                />
              </div>
            </div>

            {calculandoArquetipo ? (
              <div
                role="status"
                aria-live="polite"
                className="relative overflow-hidden rounded-xl bg-[#141413] text-[#FAF9F6] py-16 px-6 text-center flex flex-col items-center justify-center min-h-[260px]"
              >
                <div
                  aria-hidden="true"
                  className="revelacion-luz-centro pointer-events-none absolute w-48 h-48 rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(250,249,246,0.72) 0%, rgba(212,163,115,0.42) 38%, rgba(158,42,43,0.18) 65%, rgba(20,20,19,0) 78%)',
                  }}
                />
                <p className="relative z-10 font-display text-2xl font-semibold text-[#FAF9F6]">
                  Interpretando tus cuatro elecciones...
                </p>
                <p className="relative z-10 text-xs text-[#C9C6BE] mt-2">
                  Un instante antes de revelar tu arquetipo.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 py-2">
                {bloqueActualOpciones.map((op) => {
                  const seleccionado = bloqueActualValor === op;
                  const personalidad = obtenerPersonalidadCarta(op);
                  return (
                    <button
                      key={op}
                      type="button"
                      onClick={() => setBloqueActualValor(op)}
                      className={`ritual-card-option p-4 text-left border rounded-xl flex flex-col justify-start ${
                        seleccionado
                          ? 'ritual-card-option-selected border-[#9E2A2B] bg-[#FAF9F6] text-[#141413]'
                          : 'border-[#E5E3DD] bg-white text-[#5C5B57] hover:border-[#141413] hover:text-[#141413]'
                      }`}
                    >
                      <div className="font-semibold text-sm text-[#141413]">{op}</div>
                      {personalidad && (
                        <p className="text-xs text-[#5C5B57] leading-relaxed mt-1.5">
                          {personalidad}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {errorDescubrimiento && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
                {errorDescubrimiento}
              </div>
            )}

            {!calculandoArquetipo && (
              <div className="flex items-center justify-between pt-4 border-t border-[#E5E3DD]">
                <button
                  type="button"
                  onClick={() => {
                    setErrorDescubrimiento(null);
                    if (pasoBloque === 1) {
                      solicitarVolverInicioRitual();
                    } else {
                      setPasoBloque((p) => p - 1);
                    }
                  }}
                  className="px-4 py-2.5 border border-[#E5E3DD] text-xs font-medium text-[#141413] rounded-lg hover:bg-[#FAF9F6] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Atrás
                </button>

                {pasoBloque < 4 ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (!bloqueActualValor) {
                        setErrorDescubrimiento('Elige una opción para continuar.');
                        return;
                      }
                      setErrorDescubrimiento(null);
                      setPasoBloque((p) => p + 1);
                    }}
                    className="px-5 py-2.5 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    Siguiente
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!bloqueIV) {
                        setErrorDescubrimiento('Elige una opción para continuar.');
                        return;
                      }
                      setErrorDescubrimiento(null);
                      setPasoVerbalizacion(0);
                      setAyudaPantalla1Abierta(false);
                      setAyudaPantalla2Abierta(false);
                      setSugerenciaConectorId(null);
                      setContinuacionConector('');
                      setIdeaSorpresa1(null);
                      setIdeaSorpresa2(null);
                      setModo('descubrimiento_verbalizacion');
                    }}
                    className="px-5 py-2.5 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    Siguiente
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </section>
        ) : modo === 'descubrimiento_verbalizacion' ? (
          <section
            key={`verbalizacion-${pasoVerbalizacion}`}
            className="ritual-screen-fade bg-white border border-[#E5E3DD] rounded-xl p-6 sm:p-8 space-y-6"
          >
            {pasoVerbalizacion === 0 && (
              <div className="space-y-6">
                <div className="space-y-3 border-b border-[#E5E3DD] pb-4">
                  <div className="text-xs font-medium text-[#5C5B57] tabular-nums">
                    Verbalización · Antes de comenzar
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight text-[#141413]">
                    Una imagen que te represente
                  </h1>
                  <p className="text-sm text-[#5C5B57] leading-relaxed">
                    Cuanto más me cuentes, más preciso será tu resultado. No hay respuestas correctas: solo lo que sientas.
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      setPasoBloque(4);
                      setModo('descubrimiento_bloques');
                    }}
                    className="px-4 py-2.5 border border-[#E5E3DD] text-xs font-medium text-[#141413] rounded-lg hover:bg-[#FAF9F6] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Atrás
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      setAyudaPantalla1Abierta(false);
                      setPasoVerbalizacion(1);
                    }}
                    className="px-6 py-2.5 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    Comenzar
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {pasoVerbalizacion === 1 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const valorFinal = sugerenciaConectorActiva
                    ? continuacionConector.trim()
                      ? `${sugerenciaConectorActiva.prefijoGuardado} ${continuacionConector.trim()}`
                      : ''
                    : intento1.trim();
                  if (!valorFinal) return;
                  setIntento1(valorFinal);
                  setSugerenciaConectorId(null);
                  setContinuacionConector('');
                  setIdeaSorpresa1(null);
                  setIdeaSorpresa2(null);
                  setAyudaPantalla1Abierta(false);
                  setAyudaPantalla2Abierta(false);
                  setErrorDescubrimiento(null);
                  setPasoVerbalizacion(2);
                }}
                className="space-y-6"
              >
                <div className="space-y-3 border-b border-[#E5E3DD] pb-4">
                  <div className="text-xs font-medium text-[#5C5B57] tabular-nums">
                    Verbalización · Paso 1 de 3
                  </div>
                  <h1 className="text-xl font-bold tracking-tight text-[#141413]">
                    Una imagen que te represente
                  </h1>
                </div>

                <div className="space-y-3">
                  <label
                    htmlFor="publico-verbalizacion-intento1"
                    className="block text-sm font-medium text-[#141413]"
                  >
                    ¿Hay algún animal, planta, objeto o símbolo que sientas que te representa?
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      ref={inputIntento1Ref}
                      id="publico-verbalizacion-intento1"
                      type="text"
                      value={intento1}
                      onChange={(e) => {
                        setSugerenciaConectorId(null);
                        setContinuacionConector('');
                        setIntento1(e.target.value);
                        setErrorDescubrimiento(null);
                      }}
                      placeholder="Ej. Un colibrí, una brújula, un roble..."
                      className="flex-1 px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIdeaSorpresa1((prev) => elegirIdeaAleatoriaSegura(prev));
                        setErrorDescubrimiento(null);
                      }}
                      className="px-4 py-2.5 border border-[#E5E3DD] bg-[#FAF9F6] hover:border-[#141413] text-xs sm:text-sm font-medium text-[#141413] rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-[#9E2A2B]" aria-hidden="true" />
                      Sorpréndeme
                    </button>
                  </div>

                  {ideaSorpresa1 && (
                    <div
                      role="region"
                      aria-label="Idea sugerida"
                      className="p-4 bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#5C5B57]">
                          Idea para inspirarte
                        </span>
                        <button
                          type="button"
                          onClick={() => setIdeaSorpresa1(null)}
                          className="text-xs text-[#5C5B57] hover:text-[#141413]"
                        >
                          Cerrar
                        </button>
                      </div>
                      <p className="font-serif italic text-base sm:text-lg text-[#141413]">
                        &ldquo;{ideaSorpresa1}&rdquo;
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSugerenciaConectorId(null);
                            setContinuacionConector('');
                            setIntento1(ideaSorpresa1);
                            setIdeaSorpresa1(null);
                            setErrorDescubrimiento(null);
                          }}
                          className="px-3.5 py-2 bg-[#141413] hover:bg-[#2B2B29] text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Aceptar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIdeaSorpresa1((prev) =>
                              elegirIdeaAleatoriaSegura(prev),
                            );
                          }}
                          className="px-3.5 py-2 border border-[#E5E3DD] bg-white hover:border-[#141413] text-xs font-medium text-[#141413] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                          Otra idea
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSugerenciaConectorId(null);
                            setContinuacionConector('');
                            setIntento1(ideaSorpresa1);
                            setIdeaSorpresa1(null);
                            setErrorDescubrimiento(null);
                            setTimeout(() => {
                              inputIntento1Ref.current?.focus();
                            }, 0);
                          }}
                          className="px-3.5 py-2 border border-[#E5E3DD] bg-white hover:border-[#141413] text-xs font-medium text-[#5C5B57] hover:text-[#141413] rounded-lg transition-colors whitespace-nowrap"
                        >
                          Editar
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {ayudaPantalla1Abierta && (
                  <div className="p-4 sm:p-5 bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-[#141413]">
                          Te ayudo a empezar
                        </div>
                        <p className="text-xs text-[#5C5B57] leading-relaxed">
                          Elige una dirección para recibir un inicio de frase o pide una idea al azar:
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIdeaSorpresa1((prev) =>
                            elegirIdeaAleatoriaSegura(prev),
                          );
                          setErrorDescubrimiento(null);
                        }}
                        className="px-3 py-1.5 border border-[#E5E3DD] bg-white hover:border-[#141413] text-xs font-medium text-[#141413] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start"
                      >
                        <Shuffle className="w-3.5 h-3.5 text-[#9E2A2B]" aria-hidden="true" />
                        Dame una idea
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {SUGERENCIAS_VERBALIZACION_1.map((sugerencia) => {
                        const activa = sugerenciaConectorId === sugerencia.id;
                        return (
                          <button
                            key={sugerencia.id}
                            type="button"
                            onClick={() => {
                              setSugerenciaConectorId(sugerencia.id);
                              setIdeaSorpresa1(null);
                              setIntento1(
                                continuacionConector.trim()
                                  ? `${sugerencia.prefijoGuardado} ${continuacionConector.trim()}`
                                  : '',
                              );
                              setErrorDescubrimiento(null);
                              setTimeout(() => {
                                inputConector1Ref.current?.focus();
                              }, 0);
                            }}
                            className={`px-3.5 py-2 text-xs font-medium border rounded-lg transition-colors ${
                              activa
                                ? 'border-[#9E2A2B] bg-white text-[#9E2A2B] font-semibold'
                                : 'border-[#E5E3DD] bg-white text-[#141413] hover:border-[#141413]'
                            }`}
                          >
                            {sugerencia.label}
                          </button>
                        );
                      })}
                    </div>

                    {sugerenciaConectorActiva ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="publico-verbalizacion-intento1-conector"
                            className="block text-xs font-medium text-[#5C5B57]"
                          >
                            Completa la frase que empieza con tu elección:
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setSugerenciaConectorId(null);
                              setContinuacionConector('');
                              setIntento1('');
                            }}
                            className="text-xs text-[#5C5B57] hover:text-[#141413] underline underline-offset-4 whitespace-nowrap"
                          >
                            Escribir libre
                          </button>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <div className="flex-1 flex items-center bg-white border border-[#E5E3DD] rounded-lg overflow-hidden focus-within:border-[#141413]">
                            <span className="px-3 py-2 bg-[#F4F1EA] border-r border-[#E5E3DD] text-xs sm:text-sm font-medium text-[#141413] whitespace-nowrap shrink-0 select-none">
                              {sugerenciaConectorActiva.conector}
                            </span>
                            <input
                              ref={inputConector1Ref}
                              id="publico-verbalizacion-intento1-conector"
                              type="text"
                              value={continuacionConector}
                              onChange={(e) => {
                                const resto = e.target.value;
                                setContinuacionConector(resto);
                                setIntento1(
                                  resto.trim()
                                    ? `${sugerenciaConectorActiva.prefijoGuardado} ${resto.trim()}`
                                    : '',
                                );
                                setErrorDescubrimiento(null);
                              }}
                              placeholder="escribe aquí lo que sigue..."
                              className="w-full px-3 py-2 bg-white text-sm text-[#141413] focus:outline-none"
                            />
                          </div>
                          <span className="text-xs text-[#5C5B57] whitespace-nowrap shrink-0">
                            (completar idea)
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <label
                          htmlFor="publico-verbalizacion-intento1-ayuda"
                          className="block text-xs font-medium text-[#5C5B57] mb-1.5"
                        >
                          O escribe libremente lo primero que te venga:
                        </label>
                        <input
                          id="publico-verbalizacion-intento1-ayuda"
                          type="text"
                          value={intento1}
                          onChange={(e) => {
                            setIntento1(e.target.value);
                            setErrorDescubrimiento(null);
                          }}
                          placeholder="Ej. Un animal nocturno, unas llaves viejas..."
                          className="w-full px-3.5 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[#E5E3DD]">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      setIdeaSorpresa1(null);
                      setPasoVerbalizacion(0);
                    }}
                    className="px-4 py-2.5 border border-[#E5E3DD] text-xs font-medium text-[#141413] rounded-lg hover:bg-[#FAF9F6] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Atrás
                  </button>

                  <div className="flex flex-wrap items-center justify-end gap-2.5">
                    {!ayudaPantalla1Abierta && (
                      <button
                        type="button"
                        onClick={() => {
                          setAyudaPantalla1Abierta(true);
                          setErrorDescubrimiento(null);
                        }}
                        className="px-4 py-2.5 border border-[#E5E3DD] bg-white text-xs sm:text-sm font-medium text-[#5C5B57] hover:text-[#141413] hover:bg-[#FAF9F6] rounded-lg transition-colors whitespace-nowrap"
                      >
                        No sé, ayúdame
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={!puedeContinuarPantalla1}
                      className="px-5 py-2.5 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Continuar
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </form>
            )}

            {pasoVerbalizacion === 2 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const valor = intento2.trim();
                  if (!valor) return;
                  setIntento2(valor);
                  setIdeaSorpresa2(null);
                  setAyudaPantalla2Abierta(false);
                  setErrorDescubrimiento(null);
                  setPasoVerbalizacion(3);
                }}
                className="space-y-6"
              >
                <div className="space-y-3 border-b border-[#E5E3DD] pb-4">
                  <div className="text-xs font-medium text-[#5C5B57] tabular-nums">
                    Verbalización · Paso 2 de 3
                  </div>
                  <h1 className="text-xl font-bold tracking-tight text-[#141413]">
                    Otra forma de mirarlo
                  </h1>
                  <p className="text-xs sm:text-sm text-[#5C5B57] leading-relaxed">
                    A veces la imagen no llega como un objeto, sino como una escena.
                  </p>
                </div>

                <div className="space-y-3">
                  <label
                    htmlFor="publico-verbalizacion-intento2"
                    className="block text-sm font-medium text-[#141413]"
                  >
                    ¿Qué imagen te viene a la mente cuando piensas en las tres opciones juntas?
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      ref={inputIntento2Ref}
                      id="publico-verbalizacion-intento2"
                      type="text"
                      value={intento2}
                      onChange={(e) => {
                        setIntento2(e.target.value);
                        setErrorDescubrimiento(null);
                      }}
                      placeholder="Ej. Un camino entre montañas, fuego..."
                      className="flex-1 px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIdeaSorpresa2((prev) => elegirIdeaAleatoriaSegura(prev));
                        setErrorDescubrimiento(null);
                      }}
                      className="px-4 py-2.5 border border-[#E5E3DD] bg-[#FAF9F6] hover:border-[#141413] text-xs sm:text-sm font-medium text-[#141413] rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-[#9E2A2B]" aria-hidden="true" />
                      Sorpréndeme
                    </button>
                  </div>

                  {ideaSorpresa2 && (
                    <div
                      role="region"
                      aria-label="Idea de escena sugerida"
                      className="p-4 bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#5C5B57]">
                          Idea para inspirarte
                        </span>
                        <button
                          type="button"
                          onClick={() => setIdeaSorpresa2(null)}
                          className="text-xs text-[#5C5B57] hover:text-[#141413]"
                        >
                          Cerrar
                        </button>
                      </div>
                      <p className="font-serif italic text-base sm:text-lg text-[#141413]">
                        &ldquo;{ideaSorpresa2}&rdquo;
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setIntento2(ideaSorpresa2);
                            setIdeaSorpresa2(null);
                            setErrorDescubrimiento(null);
                          }}
                          className="px-3.5 py-2 bg-[#141413] hover:bg-[#2B2B29] text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Aceptar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIdeaSorpresa2((prev) =>
                              elegirIdeaAleatoriaSegura(prev),
                            );
                          }}
                          className="px-3.5 py-2 border border-[#E5E3DD] bg-white hover:border-[#141413] text-xs font-medium text-[#141413] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                          Otra idea
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIntento2(ideaSorpresa2);
                            setIdeaSorpresa2(null);
                            setErrorDescubrimiento(null);
                            setTimeout(() => {
                              inputIntento2Ref.current?.focus();
                            }, 0);
                          }}
                          className="px-3.5 py-2 border border-[#E5E3DD] bg-white hover:border-[#141413] text-xs font-medium text-[#5C5B57] hover:text-[#141413] rounded-lg transition-colors whitespace-nowrap"
                        >
                          Editar
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {ayudaPantalla2Abierta && (
                  <div className="p-4 sm:p-5 bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-[#141413]">
                          Ejemplo para inspirarte
                        </div>
                        <p className="text-xs text-[#5C5B57] leading-relaxed">
                          Por ejemplo: &ldquo;Una fogata encendida bajo la lluvia&rdquo;, &ldquo;Un puente colgante entre dos rocas&rdquo; o simplemente &ldquo;calma antes de una tormenta&rdquo;.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIdeaSorpresa2((prev) =>
                            elegirIdeaAleatoriaSegura(prev),
                          );
                          setErrorDescubrimiento(null);
                        }}
                        className="px-3 py-1.5 border border-[#E5E3DD] bg-white hover:border-[#141413] text-xs font-medium text-[#141413] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start"
                      >
                        <Shuffle className="w-3.5 h-3.5 text-[#9E2A2B]" aria-hidden="true" />
                        Dame una idea
                      </button>
                    </div>

                    <div>
                      <label
                        htmlFor="publico-verbalizacion-intento2-ayuda"
                        className="block text-xs font-medium text-[#5C5B57] mb-1.5"
                      >
                        Escribe cualquier escena, lugar o sensación que te aparezca:
                      </label>
                      <input
                        id="publico-verbalizacion-intento2-ayuda"
                        type="text"
                        value={intento2}
                        onChange={(e) => {
                          setIntento2(e.target.value);
                          setErrorDescubrimiento(null);
                        }}
                        placeholder="Ej. Un faro en la niebla..."
                        className="w-full px-3.5 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                      />
                    </div>

                    <div className="pt-1 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setIntento2('');
                          setIdeaSorpresa2(null);
                          setAyudaPantalla2Abierta(false);
                          setErrorDescubrimiento(null);
                          setPasoVerbalizacion(3);
                        }}
                        className="text-xs font-medium text-[#5C5B57] hover:text-[#141413] underline underline-offset-4"
                      >
                        Sigo sin imaginar una escena, pasar a categorías
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[#E5E3DD]">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      setIdeaSorpresa2(null);
                      setPasoVerbalizacion(1);
                    }}
                    className="px-4 py-2.5 border border-[#E5E3DD] text-xs font-medium text-[#141413] rounded-lg hover:bg-[#FAF9F6] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Atrás
                  </button>

                  <div className="flex flex-wrap items-center justify-end gap-2.5">
                    {!ayudaPantalla2Abierta && (
                      <button
                        type="button"
                        onClick={() => {
                          setAyudaPantalla2Abierta(true);
                          setErrorDescubrimiento(null);
                        }}
                        className="px-4 py-2.5 border border-[#E5E3DD] bg-white text-xs sm:text-sm font-medium text-[#5C5B57] hover:text-[#141413] hover:bg-[#FAF9F6] rounded-lg transition-colors whitespace-nowrap"
                      >
                        No sé, ayúdame
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={!intento2.trim()}
                      className="px-5 py-2.5 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Continuar
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </form>
            )}

            {pasoVerbalizacion === 3 && (
              <div className="space-y-6">
                <div className="space-y-3 border-b border-[#E5E3DD] pb-4">
                  <div className="text-xs font-medium text-[#5C5B57] tabular-nums">
                    Verbalización · Paso 3 de 3
                  </div>
                  <h1 className="text-xl font-bold tracking-tight text-[#141413]">
                    Una última pista
                  </h1>
                  <p className="text-xs sm:text-sm text-[#5C5B57] leading-relaxed">
                    Si aún no hay una figura, elige la categoría que más te llame. Con eso trabajamos en consulta.
                  </p>
                </div>

                <fieldset className="space-y-3">
                  <legend className="block text-sm font-medium text-[#141413]">
                    ¿Qué categoría te representa más?
                  </legend>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 py-1">
                    {CATEGORIAS_VERBALIZACION.map((cat) => {
                      const seleccionada = categoriaVerbalizacion === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setCategoriaVerbalizacion(cat);
                            setErrorDescubrimiento(null);
                          }}
                          className={`ritual-card-option p-4 text-left border rounded-xl text-sm ${
                            seleccionada
                              ? 'ritual-card-option-selected border-[#9E2A2B] bg-[#FAF9F6] font-semibold text-[#141413]'
                              : 'border-[#E5E3DD] bg-white font-medium text-[#5C5B57] hover:border-[#141413] hover:text-[#141413]'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {errorDescubrimiento && (
                  <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
                    {errorDescubrimiento}
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[#E5E3DD]">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorDescubrimiento(null);
                      setPasoVerbalizacion(2);
                    }}
                    className="px-4 py-2.5 border border-[#E5E3DD] text-xs font-medium text-[#141413] rounded-lg hover:bg-[#FAF9F6] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Atrás
                  </button>

                  <button
                    type="button"
                    disabled={!categoriaVerbalizacion}
                    onClick={() => {
                      if (!categoriaVerbalizacion) return;
                      setErrorDescubrimiento(null);
                      setModo('descubrimiento_presupuesto');
                    }}
                    className="px-5 py-2.5 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    Continuar
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </section>
        ) : modo === 'descubrimiento_presupuesto' ? (
          <section
            key="presupuesto"
            className="ritual-screen-fade bg-white border border-[#E5E3DD] rounded-xl p-6 sm:p-8 space-y-6"
          >
            <div className="space-y-3 border-b border-[#E5E3DD] pb-4">
              <div className="text-xs font-medium text-[#5C5B57] tabular-nums">
                Paso final · Antes de revelar tu arquetipo
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-[#141413]">
                  ¿Cuánto tienes pensado invertir en tu tatuaje?
                </h1>
              </div>

              <div
                className="w-full h-1.5 bg-[#EFECE6] rounded-full overflow-hidden"
                aria-hidden="true"
              >
                <div className="h-full bg-[#9E2A2B] w-full transition-all duration-200" />
              </div>
            </div>

            {calculandoArquetipo ? (
              <div
                role="status"
                aria-live="polite"
                className="relative overflow-hidden rounded-xl bg-[#141413] text-[#FAF9F6] py-16 px-6 text-center flex flex-col items-center justify-center min-h-[260px]"
              >
                <div
                  aria-hidden="true"
                  className="revelacion-luz-centro pointer-events-none absolute w-48 h-48 rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(250,249,246,0.75) 0%, rgba(212,163,115,0.45) 38%, rgba(158,42,43,0.18) 65%, rgba(20,20,19,0) 78%)',
                  }}
                />
                <p className="relative z-10 font-display text-2xl font-semibold text-[#FAF9F6]">
                  Interpretando tus elecciones...
                </p>
                <p className="relative z-10 text-xs text-[#C9C6BE] mt-2">
                  Un instante antes de revelar tu arquetipo.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {RANGOS_PRESUPUESTO_OPCIONES.map((op) => {
                  const seleccionado = rangoPresupuesto === op;
                  return (
                    <button
                      key={op}
                      type="button"
                      onClick={() => {
                        setRangoPresupuesto(op);
                        setErrorDescubrimiento(null);
                      }}
                      className={`p-4 text-left border rounded-xl transition-colors ${
                        seleccionado
                          ? 'border-[#9E2A2B] bg-[#FAF9F6] text-[#141413]'
                          : 'border-[#E5E3DD] bg-white text-[#5C5B57] hover:border-[#141413] hover:text-[#141413]'
                      }`}
                    >
                      <div className="font-semibold text-sm font-mono tabular-nums text-[#141413]">
                        {op}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {errorDescubrimiento && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
                {errorDescubrimiento}
              </div>
            )}

            {!calculandoArquetipo && (
              <div className="flex items-center justify-between pt-4 border-t border-[#E5E3DD]">
                <button
                  type="button"
                  onClick={() => {
                    setErrorDescubrimiento(null);
                    setPasoVerbalizacion(3);
                    setModo('descubrimiento_verbalizacion');
                  }}
                  className="px-4 py-2.5 border border-[#E5E3DD] text-xs font-medium text-[#141413] rounded-lg hover:bg-[#FAF9F6] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Atrás
                </button>

                <button
                  type="button"
                  onClick={() => void handleRevelarArquetipo()}
                  className="px-5 py-2.5 bg-[#9E2A2B] text-white text-sm font-medium rounded-lg hover:bg-[#822223] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  Revelar mi arquetipo
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </section>
        ) : modo === 'descubrimiento_revelacion' && resultadoDescubrimiento ? (
          <section
            key="revelacion"
            className="ritual-screen-fade bg-[#141413] text-[#FAF9F6] border border-[#2B2B29] rounded-xl p-8 sm:p-12 space-y-8"
          >
            <div className="space-y-3 border-b border-white/15 pb-7">
              <div className="text-xs text-[#C9C6BE] flex items-center gap-2">
                <span>{nombre.trim() || 'Ritual DINKY'}</span>
                <span aria-hidden="true">·</span>
                <span>Resultado de tus cuatro elecciones</span>
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#FAF9F6] leading-tight pt-1">
                Tu arquetipo es {resultadoDescubrimiento.Arquetipo}
              </h1>
            </div>

            {resultadoDescubrimiento.Frase_autor && (
              <blockquote className="text-lg sm:text-2xl italic text-[#F4F1EA] leading-relaxed font-serif">
                {resultadoDescubrimiento.Frase_autor}
              </blockquote>
            )}

            <div className="pt-2 border-t border-white/15 space-y-4">
              <div>
                <div className="text-xs text-[#C9C6BE]">Estilo recomendado</div>
                <div className="text-lg font-semibold text-[#D4A373] mt-1">
                  {resultadoDescubrimiento.Estilo_recomendado || 'Personalizado en estudio'}
                </div>
              </div>

              {(() => {
                const analisis = analizarPresupuestoCliente(
                  rangoPresupuesto,
                  resultadoDescubrimiento,
                );
                if (!analisis) return null;
                return (
                  <div className="space-y-3">
                    <div className="p-4 bg-[#1C1B19] border border-white/15 rounded-xl">
                      <p className="text-xs sm:text-sm text-[#F4F1EA] leading-relaxed">
                        {analisis.mensajeAdaptado}
                      </p>
                    </div>
                    {analisis.avisoDesviacion && (
                      <div
                        role="status"
                        className={`p-4 rounded-xl border ${
                          analisis.estado === 'Atípico'
                            ? 'bg-[#2A1715] border-[#C87D55]/60'
                            : 'bg-[#1C1B19] border-[#D4A373]/40'
                        }`}
                      >
                        <p className="text-xs sm:text-sm text-[#F4F1EA] leading-relaxed">
                          {analisis.avisoDesviacion}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            <div className="bg-[#1C1B19] border border-[#C87D55]/35 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <div
                aria-hidden="true"
                className="w-20 h-24 sm:w-24 sm:h-28 rounded-lg bg-[#141413] border border-[#C87D55]/45 flex items-center justify-center shrink-0"
              >
                <svg
                  viewBox="0 0 80 96"
                  className="w-14 h-16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <rect
                    x="10"
                    y="14"
                    width="60"
                    height="68"
                    rx="5"
                    stroke="#C87D55"
                    strokeWidth="1.5"
                    strokeOpacity="0.85"
                  />
                  <rect
                    x="15"
                    y="19"
                    width="50"
                    height="58"
                    rx="3"
                    stroke="#D4A373"
                    strokeWidth="1"
                    strokeOpacity="0.35"
                  />
                  <path
                    d="M10 34L40 54L70 34"
                    stroke="#C87D55"
                    strokeWidth="1.5"
                    strokeOpacity="0.85"
                  />
                  <path
                    d="M40 43L48 53L40 63L32 53L40 43Z"
                    fill="#141413"
                    stroke="#E2B48A"
                    strokeWidth="1.5"
                  />
                  <circle cx="40" cy="53" r="2" fill="#E2B48A" />
                </svg>
              </div>

              <div className="space-y-1.5">
                <h2 className="font-display text-lg sm:text-xl font-semibold text-[#FAF9F6] tracking-tight">
                  Tu Cédula de Autor está casi lista
                </h2>
                <p className="text-xs sm:text-sm text-[#C9C6BE] leading-relaxed">
                  Falta la última parte del ritual, que haremos juntos el día de tu primera cita. Ahí completaremos los detalles y te la entregaremos.
                </p>
              </div>
            </div>

            {/* F.3 Enviar arquetipo por correo (aunque no agende) */}
            <div className="bg-[#1C1B19] border border-white/15 rounded-xl p-5 space-y-4">
              {correoArquetipoEnviado ? (
                <div
                  role="status"
                  className="flex items-start gap-3 text-xs sm:text-sm text-[#FAF9F6]"
                >
                  <CheckCircle2
                    className="w-5 h-5 text-[#D4A373] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <p className="leading-relaxed">
                    Tu arquetipo se enviará a{' '}
                    <strong className="font-semibold text-[#D4A373]">
                      {correoArquetipoEnviado}
                    </strong>
                    . Próximamente habilitaremos el envío automático.
                  </p>
                </div>
              ) : mostrarFormCorreoArquetipo ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void ejecutarEnvioCorreoArquetipo(
                      correoArquetipoInput,
                      nombreArquetipoInput,
                    );
                  }}
                  className="space-y-3"
                >
                  <div className="text-sm font-medium text-[#FAF9F6]">
                    Ingresa tu correo para enviarte tu arquetipo
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="revelacion-correo-input"
                        className="block text-xs text-[#C9C6BE] mb-1"
                      >
                        Correo electrónico *
                      </label>
                      <input
                        id="revelacion-correo-input"
                        type="email"
                        required
                        value={correoArquetipoInput}
                        onChange={(e) => setCorreoArquetipoInput(e.target.value)}
                        placeholder="tu@correo.com"
                        className="w-full px-3.5 py-2 bg-[#141413] border border-white/25 rounded-lg text-sm text-[#FAF9F6] placeholder:text-[#8E8C84] focus:outline-none focus:border-[#D4A373]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="revelacion-nombre-input"
                        className="block text-xs text-[#C9C6BE] mb-1"
                      >
                        Tu nombre (opcional)
                      </label>
                      <input
                        id="revelacion-nombre-input"
                        type="text"
                        value={nombreArquetipoInput}
                        onChange={(e) => setNombreArquetipoInput(e.target.value)}
                        placeholder="Cómo quieres que te llamemos"
                        className="w-full px-3.5 py-2 bg-[#141413] border border-white/25 rounded-lg text-sm text-[#FAF9F6] placeholder:text-[#8E8C84] focus:outline-none focus:border-[#D4A373]"
                      />
                    </div>
                  </div>
                  <label className="flex items-start gap-2.5 text-xs text-[#C9C6BE] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentimientoArquetipo}
                      onChange={(e) =>
                        setConsentimientoArquetipo(e.target.checked)
                      }
                      className="mt-0.5 w-3.5 h-3.5 accent-[#9E2A2B] shrink-0"
                    />
                    <span>
                      Autorizo guardar mi correo y resultado para que el estudio pueda enviarme mi arquetipo.
                    </span>
                  </label>
                  {errorCorreoArquetipo && (
                    <div className="p-2.5 bg-[#2A1715] border border-[#C87D55]/60 rounded-lg text-xs text-[#FECACA]">
                      {errorCorreoArquetipo}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMostrarFormCorreoArquetipo(false);
                        setErrorCorreoArquetipo(null);
                      }}
                      className="px-3.5 py-2 border border-white/20 text-xs font-medium text-[#C9C6BE] hover:text-[#FAF9F6] rounded-lg transition-colors whitespace-nowrap"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={enviandoCorreoArquetipo}
                      className="px-4 py-2 bg-[#D4A373] hover:bg-[#C87D55] text-[#141413] text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
                    >
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      {enviandoCorreoArquetipo
                        ? 'Guardando...'
                        : 'Confirmar envío'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="text-xs text-[#C9C6BE]">
                    ¿Prefieres guardar tu resultado sin agendar fecha todavía?
                  </div>
                  <button
                    type="button"
                    disabled={enviandoCorreoArquetipo}
                    onClick={handleClickEnviarArquetipoCorreo}
                    className="px-4 py-2.5 border border-[#D4A373]/60 bg-white/5 hover:bg-white/10 text-xs sm:text-sm font-medium text-[#FAF9F6] rounded-lg transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Mail className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                    {enviandoCorreoArquetipo
                      ? 'Guardando...'
                      : 'Enviar mi arquetipo a mi correo'}
                  </button>
                </div>
              )}
              {!mostrarFormCorreoArquetipo && errorCorreoArquetipo && (
                <div className="p-2.5 bg-[#2A1715] border border-[#C87D55]/60 rounded-lg text-xs text-[#FECACA]">
                  {errorCorreoArquetipo}
                </div>
              )}
            </div>

            <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <button
                type="button"
                disabled={enviandoCorreoArquetipo}
                onClick={() => void handleSoloQueriaDescubrir()}
                className="px-5 py-3 border border-white/25 text-xs sm:text-sm font-medium text-[#FAF9F6] hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
              >
                {enviandoCorreoArquetipo
                  ? 'Guardando perfil...'
                  : 'Solo quería descubrir mi arquetipo'}
              </button>

              <button
                type="button"
                onClick={handleAgendarConArquetipo}
                className="px-6 py-3 bg-[#9E2A2B] hover:bg-[#822223] text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                Quiero agendar mi cita con este arquetipo
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        ) : (
          <section className="bg-white border border-[#E5E3DD] rounded-xl p-6 sm:p-8 space-y-8">
            <div className="border-b border-[#E5E3DD] pb-5">
              <h1 className="text-2xl font-bold tracking-tight text-[#141413]">
                Solicitud de cita — DINKY Estudio de Tatuajes
              </h1>
              <p className="text-sm text-[#5C5B57] mt-1.5">
                Completa tus datos personales, información de bioseguridad y detalles de tu idea para coordinar tu sesión.
              </p>
            </div>

            {tieneDescubrimientoPreseleccionado && resultadoDescubrimiento && (
              <div className="p-5 bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#E5E3DD] pb-3">
                  <div>
                    <div className="text-xs text-[#5C5B57]">
                      Arquetipo descubierto preseleccionado
                    </div>
                    <div className="text-base font-bold text-[#9E2A2B] mt-0.5">
                      {resultadoDescubrimiento.Arquetipo} ·{' '}
                      <span className="text-[#141413] font-medium text-sm">
                        {resultadoDescubrimiento.Estilo_recomendado}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPasoBloque(1);
                      setModo('descubrimiento_bloques');
                    }}
                    className="text-xs font-medium text-[#5C5B57] hover:text-[#141413] self-start sm:self-auto whitespace-nowrap"
                  >
                    Modificar bloques
                  </button>
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <dt className="text-[#5C5B57]">Bloque I</dt>
                    <dd className="font-medium text-[#141413] mt-0.5">{bloqueI}</dd>
                  </div>
                  <div>
                    <dt className="text-[#5C5B57]">Bloque II</dt>
                    <dd className="font-medium text-[#141413] mt-0.5">{bloqueII}</dd>
                  </div>
                  <div>
                    <dt className="text-[#5C5B57]">Bloque III</dt>
                    <dd className="font-medium text-[#141413] mt-0.5">
                      {bloqueIII}
                      {matizIII ? ` (${matizIII})` : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#5C5B57]">Bloque IV</dt>
                    <dd className="font-medium text-[#141413] mt-0.5">{bloqueIV}</dd>
                  </div>
                </dl>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Sección 1: Datos personales */}
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-[#141413] border-b border-[#E5E3DD] pb-2">
                  Sección 1: Datos personales
                </h2>

                <div>
                  <label className="block text-sm font-medium text-[#141413] mb-1.5">
                    1. Nombre completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#141413] mb-1.5">
                    2. Correo electrónico *
                  </label>
                  <input
                    type="email"
                    required
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                  />
                </div>

                <fieldset>
                  <legend className="block text-sm font-medium text-[#141413] mb-2">
                    ¿Eres mayor de 18 años? *
                  </legend>
                  <div className="flex flex-wrap gap-3">
                    {SI_NO_OPCIONES.map((op) => (
                      <label
                        key={op}
                        className={`px-4 py-2 border rounded-lg text-sm cursor-pointer transition-colors flex items-center gap-2 ${
                          mayorDeEdad === op
                            ? 'border-[#141413] bg-[#F4F1EA] font-medium text-[#141413]'
                            : 'border-[#E5E3DD] bg-white text-[#5C5B57] hover:border-[#B7B4AC]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="mayorDeEdad"
                          value={op}
                          checked={mayorDeEdad === op}
                          onChange={(e) => {
                            const nuevo = e.target.value;
                            setMayorDeEdad(nuevo);
                            if (
                              nuevo === 'Sí' &&
                              (edadValida === null || edadValida >= 19)
                            ) {
                              setTutorConsentimiento(null);
                              setModalTutorAbierto(false);
                            }
                          }}
                          className="accent-[#9E2A2B]"
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="max-w-xs">
                  <label className="block text-sm font-medium text-[#141413] mb-1.5">
                    3. Edad *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={130}
                    required
                    value={edad}
                    onChange={(e) => setEdad(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
                  />
                </div>

                {requiereTutor && !tutorConsentimiento?.consentimiento && (
                  <div
                    role="status"
                    className="p-4 bg-[#FFFBEB] border border-[#F59E0B] rounded-xl space-y-3"
                  >
                    <p className="text-xs sm:text-sm font-medium text-[#92400E]">
                      {mensajeTutorRequerido}
                    </p>
                    <button
                      type="button"
                      onClick={() => setModalTutorAbierto(true)}
                      className="px-4 py-2 bg-[#141413] hover:bg-[#2B2B29] text-white text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
                    >
                      Completar consentimiento para menores
                    </button>
                  </div>
                )}

                {requiereTutor && tutorConsentimiento?.consentimiento && (
                  <div className="p-4 bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="space-y-0.5 text-xs text-[#141413]">
                      <div className="font-semibold flex items-center gap-1.5">
                        <CheckCircle2
                          className="w-4 h-4 text-[#9E2A2B] shrink-0"
                          aria-hidden="true"
                        />
                        <span>Consentimiento del tutor registrado</span>
                      </div>
                      <p className="text-[#5C5B57]">
                        {tutorConsentimiento.nombre} · Cédula {tutorConsentimiento.cedula}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setModalTutorAbierto(true)}
                      className="px-3.5 py-1.5 border border-[#E5E3DD] bg-white text-xs font-medium text-[#141413] hover:bg-[#F4F1EA] rounded-lg transition-colors whitespace-nowrap self-start sm:self-center"
                    >
                      Editar consentimiento
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[#141413] mb-1.5">
                      4. Teléfono *
                    </label>
                    <input
                      type="text"
                      required
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#141413] mb-1.5">
                      5. Número de cédula *
                    </label>
                    <input
                      type="text"
                      required
                      value={cedula}
                      onChange={(e) => setCedula(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                </div>

                <fieldset>
                  <legend className="block text-sm font-medium text-[#141413] mb-2">
                    6. Género *
                  </legend>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {GENERO_OPCIONES.map((op) => (
                      <label
                        key={op}
                        className={`px-3.5 py-2.5 border rounded-lg text-sm cursor-pointer transition-colors flex items-center gap-2 ${
                          genero === op
                            ? 'border-[#141413] bg-[#F4F1EA] font-medium text-[#141413]'
                            : 'border-[#E5E3DD] bg-white text-[#5C5B57] hover:border-[#B7B4AC]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="genero"
                          value={op}
                          checked={genero === op}
                          onChange={(e) => setGenero(e.target.value)}
                          className="accent-[#9E2A2B]"
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="block text-sm font-medium text-[#141413] mb-2">
                    7. ¿Cómo te enteraste de este servicio? *
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {CANAL_CAPTACION_PUBLICO_OPCIONES.map((op) => (
                      <label
                        key={op}
                        className={`px-3.5 py-2.5 border rounded-lg text-sm cursor-pointer transition-colors flex items-center gap-2 ${
                          canalCaptacion === op
                            ? 'border-[#141413] bg-[#F4F1EA] font-medium text-[#141413]'
                            : 'border-[#E5E3DD] bg-white text-[#5C5B57] hover:border-[#B7B4AC]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="canalCaptacion"
                          value={op}
                          checked={canalCaptacion === op}
                          onChange={(e) => setCanalCaptacion(e.target.value)}
                          className="accent-[#9E2A2B]"
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>

              {/* Sección 2: Bioseguridad */}
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-[#141413] border-b border-[#E5E3DD] pb-2">
                  Sección 2: Bioseguridad
                </h2>

                <div>
                  <label className="block text-sm font-medium text-[#141413] mb-1.5">
                    8. ¿Tienes alguna alergia conocida? (&ldquo;Ninguna&rdquo; si no) *
                  </label>
                  <input
                    type="text"
                    required
                    value={alergias}
                    onChange={(e) => setAlergias(e.target.value)}
                    placeholder="Ninguna"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                  />
                </div>

                <fieldset>
                  <legend className="block text-sm font-medium text-[#141413] mb-2">
                    9. ¿Tomas algún medicamento anticoagulante? *
                  </legend>
                  <div className="flex flex-wrap gap-3">
                    {ANTICOAGULANTES_OPCIONES.map((op) => (
                      <label
                        key={op}
                        className={`px-4 py-2 border rounded-lg text-sm cursor-pointer transition-colors flex items-center gap-2 ${
                          anticoagulantes === op
                            ? 'border-[#141413] bg-[#F4F1EA] font-medium text-[#141413]'
                            : 'border-[#E5E3DD] bg-white text-[#5C5B57] hover:border-[#B7B4AC]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="anticoagulantes"
                          value={op}
                          checked={anticoagulantes === op}
                          onChange={(e) => setAnticoagulantes(e.target.value)}
                          className="accent-[#9E2A2B]"
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="block text-sm font-medium text-[#141413] mb-2">
                    10. ¿Tienes alguna condición de piel (psoriasis, vitíligo, queloides)? *
                  </legend>
                  <div className="flex flex-wrap gap-3">
                    {CONDICION_PIEL_OPCIONES.map((op) => (
                      <label
                        key={op}
                        className={`px-4 py-2 border rounded-lg text-sm cursor-pointer transition-colors flex items-center gap-2 ${
                          condicionPiel === op
                            ? 'border-[#141413] bg-[#F4F1EA] font-medium text-[#141413]'
                            : 'border-[#E5E3DD] bg-white text-[#5C5B57] hover:border-[#B7B4AC]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="condicionPiel"
                          value={op}
                          checked={condicionPiel === op}
                          onChange={(e) => setCondicionPiel(e.target.value)}
                          className="accent-[#9E2A2B]"
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="block text-sm font-medium text-[#141413] mb-2">
                    ¿Tienes alguna enfermedad sanguínea (hemofilia, trombosis, etc.)? *
                  </legend>
                  <div className="flex flex-wrap gap-3">
                    {SI_NO_NO_SE_OPCIONES.map((op) => (
                      <label
                        key={op}
                        className={`px-4 py-2 border rounded-lg text-sm cursor-pointer transition-colors flex items-center gap-2 ${
                          enfermedadSanguinea === op
                            ? 'border-[#141413] bg-[#F4F1EA] font-medium text-[#141413]'
                            : 'border-[#E5E3DD] bg-white text-[#5C5B57] hover:border-[#B7B4AC]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="enfermedadSanguinea"
                          value={op}
                          checked={enfermedadSanguinea === op}
                          onChange={(e) => setEnfermedadSanguinea(e.target.value)}
                          className="accent-[#9E2A2B]"
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="block text-sm font-medium text-[#141413] mb-2">
                    ¿Tomas algún medicamento actualmente? *
                  </legend>
                  <div className="flex flex-wrap gap-3">
                    {SI_NO_OPCIONES.map((op) => (
                      <label
                        key={op}
                        className={`px-4 py-2 border rounded-lg text-sm cursor-pointer transition-colors flex items-center gap-2 ${
                          medicamentos === op
                            ? 'border-[#141413] bg-[#F4F1EA] font-medium text-[#141413]'
                            : 'border-[#E5E3DD] bg-white text-[#5C5B57] hover:border-[#B7B4AC]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="medicamentos"
                          value={op}
                          checked={medicamentos === op}
                          onChange={(e) => {
                            const nuevo = e.target.value;
                            setMedicamentos(nuevo);
                            if (nuevo !== 'Sí') {
                              setMedicamentosDetalle('');
                            }
                          }}
                          className="accent-[#9E2A2B]"
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>

                  {medicamentos === 'Sí' && (
                    <div className="mt-3">
                      <label
                        htmlFor="publico-medicamentos-detalle"
                        className="block text-sm font-medium text-[#141413] mb-1.5"
                      >
                        ¿Cuál? *
                      </label>
                      <input
                        id="publico-medicamentos-detalle"
                        type="text"
                        required
                        value={medicamentosDetalle}
                        onChange={(e) => setMedicamentosDetalle(e.target.value)}
                        placeholder="Indica el nombre del medicamento"
                        className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                      />
                    </div>
                  )}
                </fieldset>

                <fieldset>
                  <legend className="block text-sm font-medium text-[#141413] mb-2">
                    ¿Estás embarazada o en periodo de lactancia? *
                  </legend>
                  <div className="flex flex-wrap gap-3">
                    {EMBARAZO_LACTANCIA_OPCIONES.map((op) => (
                      <label
                        key={op}
                        className={`px-4 py-2 border rounded-lg text-sm cursor-pointer transition-colors flex items-center gap-2 ${
                          embarazoLactancia === op
                            ? 'border-[#141413] bg-[#F4F1EA] font-medium text-[#141413]'
                            : 'border-[#E5E3DD] bg-white text-[#5C5B57] hover:border-[#B7B4AC]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="embarazoLactancia"
                          value={op}
                          checked={embarazoLactancia === op}
                          onChange={(e) => setEmbarazoLactancia(e.target.value)}
                          className="accent-[#9E2A2B]"
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="block text-sm font-medium text-[#141413] mb-2">
                    ¿Tienes diabetes? *
                  </legend>
                  <div className="flex flex-wrap gap-3">
                    {SI_NO_NO_SE_OPCIONES.map((op) => (
                      <label
                        key={op}
                        className={`px-4 py-2 border rounded-lg text-sm cursor-pointer transition-colors flex items-center gap-2 ${
                          diabetes === op
                            ? 'border-[#141413] bg-[#F4F1EA] font-medium text-[#141413]'
                            : 'border-[#E5E3DD] bg-white text-[#5C5B57] hover:border-[#B7B4AC]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="diabetes"
                          value={op}
                          checked={diabetes === op}
                          onChange={(e) => setDiabetes(e.target.value)}
                          className="accent-[#9E2A2B]"
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="block text-sm font-medium text-[#141413] mb-2">
                    ¿Tienes epilepsia o convulsiones? *
                  </legend>
                  <div className="flex flex-wrap gap-3">
                    {SI_NO_NO_SE_OPCIONES.map((op) => (
                      <label
                        key={op}
                        className={`px-4 py-2 border rounded-lg text-sm cursor-pointer transition-colors flex items-center gap-2 ${
                          epilepsia === op
                            ? 'border-[#141413] bg-[#F4F1EA] font-medium text-[#141413]'
                            : 'border-[#E5E3DD] bg-white text-[#5C5B57] hover:border-[#B7B4AC]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="epilepsia"
                          value={op}
                          checked={epilepsia === op}
                          onChange={(e) => setEpilepsia(e.target.value)}
                          className="accent-[#9E2A2B]"
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>

              {/* Sección 3: Consentimiento */}
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-[#141413] border-b border-[#E5E3DD] pb-2">
                  Sección 3: Consentimiento
                </h2>

                <div className="p-5 bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl space-y-3">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentimiento}
                      onChange={(e) => setConsentimiento(e.target.checked)}
                      className="mt-1 w-4 h-4 accent-[#9E2A2B] rounded shrink-0"
                    />
                    <span className="text-xs sm:text-sm text-[#141413] leading-relaxed">
                      {CONSENTIMIENTO_TEXTO}
                    </span>
                  </label>
                </div>
              </div>

              {/* Sección 4: Pre-cita y preferencias (13-19) */}
              <div className="space-y-6">
                <h2 className="text-base font-semibold text-[#141413] border-b border-[#E5E3DD] pb-2">
                  Sección 4: Pre-cita
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[#141413] mb-1.5">
                      13. Fecha tentativa de la sesión *
                    </label>
                    <input
                      type="date"
                      required
                      value={fechaTentativa}
                      onChange={(e) => setFechaTentativa(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                  <ZonaSelectField
                    value={zonaCuerpo}
                    onChange={setZonaCuerpo}
                    label="14. Zona del cuerpo donde te gustaría el tatuaje *"
                    required
                    labelClassName="block text-sm font-medium text-[#141413] mb-1.5"
                    selectClassName="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                    inputClassName="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                  />
                </div>

                {/* 15. Cuéntame tu idea en una frase */}
                <div>
                  <label className="block text-sm font-medium text-[#141413] mb-1.5">
                    15. Cuéntame tu idea en una frase *
                  </label>
                  <input
                    type="text"
                    required
                    value={ideaFrase}
                    onChange={(e) => setIdeaFrase(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                  />
                </div>

                {/* 16. Estilo que te atrae */}
                <fieldset>
                  <legend className="block text-sm font-medium text-[#141413] mb-2">
                    16. Estilo que te atrae *
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {ESTILO_DESEADO_OPCIONES.map((op) => (
                      <label
                        key={op}
                        className={`px-3.5 py-2.5 border rounded-lg text-sm cursor-pointer transition-colors flex items-center gap-2 ${
                          estiloDeseado === op
                            ? 'border-[#141413] bg-[#F4F1EA] font-medium text-[#141413]'
                            : 'border-[#E5E3DD] bg-white text-[#5C5B57] hover:border-[#B7B4AC]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="estiloDeseado"
                          value={op}
                          checked={estiloDeseado === op}
                          onChange={(e) => setEstiloDeseado(e.target.value)}
                          className="accent-[#9E2A2B]"
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {/* 17. ¿Con color o sin color? */}
                <fieldset>
                  <legend className="block text-sm font-medium text-[#141413] mb-2">
                    17. ¿Con color o sin color? *
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {COLOR_DESEADO_OPCIONES.map((op) => (
                      <label
                        key={op}
                        className={`px-3.5 py-2.5 border rounded-lg text-sm cursor-pointer transition-colors flex items-center gap-2 ${
                          colorDeseado === op
                            ? 'border-[#141413] bg-[#F4F1EA] font-medium text-[#141413]'
                            : 'border-[#E5E3DD] bg-white text-[#5C5B57] hover:border-[#B7B4AC]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="colorDeseado"
                          value={op}
                          checked={colorDeseado === op}
                          onChange={(e) => setColorDeseado(e.target.value)}
                          className="accent-[#9E2A2B]"
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {/* 18. Nivel de detalle */}
                <fieldset>
                  <legend className="block text-sm font-medium text-[#141413] mb-2">
                    18. Nivel de detalle *
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {NIVEL_DETALLE_DESEADO_OPCIONES.map((op) => (
                      <label
                        key={op}
                        className={`px-3.5 py-2.5 border rounded-lg text-sm cursor-pointer transition-colors flex items-center gap-2 ${
                          nivelDetalleDeseado === op
                            ? 'border-[#141413] bg-[#F4F1EA] font-medium text-[#141413]'
                            : 'border-[#E5E3DD] bg-white text-[#5C5B57] hover:border-[#B7B4AC]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="nivelDetalleDeseado"
                          value={op}
                          checked={nivelDetalleDeseado === op}
                          onChange={(e) => setNivelDetalleDeseado(e.target.value)}
                          className="accent-[#9E2A2B]"
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {/* 19. Imagen de referencia (opcional) */}
                <div className="space-y-2.5">
                  <label className="block text-sm font-medium text-[#141413]">
                    19. Imagen de referencia (opcional)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="url"
                      value={imagenReferenciaUrl}
                      onChange={(e) => setImagenReferenciaUrl(e.target.value)}
                      placeholder="https://... (pega un enlace externo de tu imagen de referencia)"
                      className="flex-1 px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                    />
                    {imagenReferenciaUrl && (
                      <button
                        type="button"
                        onClick={() => setImagenReferenciaUrl('')}
                        className="px-4 py-2.5 border border-[#E5E3DD] bg-[#FAF9F6] text-xs font-medium text-[#5C5B57] hover:text-[#141413] rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {error && (
                <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
                  {error}
                </div>
              )}

              {requiereTutor && !tutorConsentimiento?.consentimiento && (
                <div
                  role="status"
                  className="p-4 bg-[#FFFBEB] border border-[#F59E0B] rounded-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <p className="text-xs sm:text-sm font-medium text-[#92400E]">
                    {mensajeTutorRequerido}
                  </p>
                  <button
                    type="button"
                    onClick={() => setModalTutorAbierto(true)}
                    className="px-4 py-2 bg-[#141413] hover:bg-[#2B2B29] text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    Completar consentimiento para menores
                  </button>
                </div>
              )}

              <div className="flex items-center justify-end pt-4 border-t border-[#E5E3DD]">
                <button
                  type="submit"
                  disabled={
                    enviando ||
                    (requiereTutor && !tutorConsentimiento?.consentimiento)
                  }
                  className="px-6 py-3 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  {enviando ? 'Enviando solicitud...' : 'Enviar solicitud'}
                </button>
              </div>
            </form>

            <ConsentimientoTutorModal
              abierto={modalTutorAbierto}
              nombreMenor={nombre}
              datosIniciales={tutorConsentimiento}
              onCerrar={() => setModalTutorAbierto(false)}
              onConfirmar={(datos) => {
                setTutorConsentimiento(datos);
                setModalTutorAbierto(false);
                setError(null);
              }}
            />
          </section>
        )}

        {modalSalirRitualAbierto && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="salir-ritual-titulo"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <div className="bg-white border border-[#E5E3DD] rounded-xl max-w-md w-full p-6 space-y-4">
              <h2
                id="salir-ritual-titulo"
                className="text-base font-semibold text-[#141413]"
              >
                ¿Salir del ritual? Perderás las respuestas que ya elegiste.
              </h2>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalSalirRitualAbierto(false)}
                  className="px-4 py-2 border border-[#E5E3DD] bg-white text-xs font-medium text-[#141413] hover:bg-[#FAF9F6] rounded-lg transition-colors whitespace-nowrap"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={confirmarSalirRitual}
                  className="px-4 py-2 bg-[#9E2A2B] hover:bg-[#822223] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  Salir
                </button>
              </div>
            </div>
          </div>
        )}

        {modalGuardarAlSalirAbierto && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="guardar-salir-ritual-titulo"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void ejecutarEnvioCorreoArquetipo(
                  correoArquetipoInput,
                  nombreArquetipoInput,
                  true,
                );
              }}
              className="bg-white border border-[#E5E3DD] rounded-xl max-w-md w-full p-6 space-y-4"
            >
              <div className="space-y-1.5">
                <h2
                  id="guardar-salir-ritual-titulo"
                  className="text-base font-semibold text-[#141413]"
                >
                  Guarda tu perfil antes de salir
                </h2>
                <p className="text-xs text-[#5C5B57] leading-relaxed">
                  Déjanos tu correo para registrar tus elecciones, tu verbalización y tu arquetipo sin fecha agendada, por si luego deseas retomar tu proyecto con el estudio.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="salir-guardar-correo"
                    className="block text-xs font-medium text-[#141413] mb-1"
                  >
                    Correo electrónico *
                  </label>
                  <input
                    id="salir-guardar-correo"
                    type="email"
                    required
                    value={correoArquetipoInput}
                    onChange={(e) => setCorreoArquetipoInput(e.target.value)}
                    placeholder="tu@correo.com"
                    className="w-full px-3.5 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="salir-guardar-nombre"
                    className="block text-xs font-medium text-[#141413] mb-1"
                  >
                    Tu nombre (opcional)
                  </label>
                  <input
                    id="salir-guardar-nombre"
                    type="text"
                    value={nombreArquetipoInput}
                    onChange={(e) => setNombreArquetipoInput(e.target.value)}
                    placeholder="Cómo quieres que te llamemos"
                    className="w-full px-3.5 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                  />
                </div>
                <label className="flex items-start gap-2.5 text-xs text-[#5C5B57] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentimientoArquetipo}
                    onChange={(e) =>
                      setConsentimientoArquetipo(e.target.checked)
                    }
                    className="mt-0.5 w-3.5 h-3.5 accent-[#9E2A2B] shrink-0"
                  />
                  <span>
                    Autorizo guardar mi correo y mi resultado para seguimiento del estudio.
                  </span>
                </label>
              </div>

              {errorCorreoArquetipo && (
                <div className="p-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
                  {errorCorreoArquetipo}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5E3DD]">
                <button
                  type="button"
                  disabled={enviandoCorreoArquetipo}
                  onClick={finalizarSalidaSoloDescubrir}
                  className="px-3.5 py-2 text-xs font-medium text-[#5C5B57] hover:text-[#141413] transition-colors whitespace-nowrap"
                >
                  Salir sin guardar
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={enviandoCorreoArquetipo}
                    onClick={() => {
                      setModalGuardarAlSalirAbierto(false);
                      setErrorCorreoArquetipo(null);
                    }}
                    className="px-3.5 py-2 border border-[#E5E3DD] bg-white text-xs font-medium text-[#141413] hover:bg-[#FAF9F6] rounded-lg transition-colors whitespace-nowrap"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={enviandoCorreoArquetipo}
                    className="px-4 py-2 bg-[#141413] hover:bg-[#2B2B29] text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap"
                  >
                    {enviandoCorreoArquetipo ? 'Guardando...' : 'Guardar y salir'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};
