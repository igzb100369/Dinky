import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarSearch,
  Check,
  CheckCircle2,
  Copy,
  Lock,
} from 'lucide-react';
import type { DiagnosticoCalculado } from '../engine/archetypeEngine';
import {
  calcularDiagnosticoPublico,
  enviarFormularioPublico,
} from '../services/dinkyDb';
import {
  ANTICOAGULANTES_OPCIONES,
  BLOQUE_I_OPCIONES,
  BLOQUE_II_OPCIONES,
  BLOQUE_III_OPCIONES,
  BLOQUE_IV_OPCIONES,
  CANAL_CAPTACION_OPCIONES,
  CANAL_CAPTACION_REFERIDO,
  COLOR_DESEADO_OPCIONES,
  CONDICION_PIEL_OPCIONES,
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
  ConsentimientoTutorModal,
  DatosTutorMenor,
} from './ConsentimientoTutorModal';
import { MiCitaView } from './MiCitaView';
import { ZonaSelectField } from './ZonaSelectField';

type ModoPublico =
  | 'portada'
  | 'mi_cita'
  | 'descubrimiento_datos'
  | 'descubrimiento_bloques'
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
  const [bloqueI, setBloqueI] = useState('');
  const [bloqueII, setBloqueII] = useState('');
  const [bloqueIII, setBloqueIII] = useState('');
  const [matizIII, setMatizIII] = useState('');
  const [bloqueIV, setBloqueIV] = useState('');
  const [rangoPresupuesto, setRangoPresupuesto] = useState('');
  const [calculandoArquetipo, setCalculandoArquetipo] = useState(false);
  const [resultadoDescubrimiento, setResultadoDescubrimiento] =
    useState<DiagnosticoCalculado | null>(null);
  const [mensajeDespedida, setMensajeDespedida] = useState<string | null>(null);
  const [errorDescubrimiento, setErrorDescubrimiento] = useState<string | null>(null);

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
  const [referenteNombre, setReferenteNombre] = useState('');
  const [referenteCedula, setReferenteCedula] = useState('');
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
    : 'Para agendar necesitas el consentimiento de un adulto responsable. Completa el formulario de consentimiento para menores.';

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
    if (
      canalCaptacion === CANAL_CAPTACION_REFERIDO &&
      (!referenteNombre.trim() || !referenteCedula.trim())
    ) {
      setError(
        'Para registrar el referido, necesitamos el nombre y la cédula del referente.',
      );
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
        referenteNombre:
          canalCaptacion === CANAL_CAPTACION_REFERIDO ? referenteNombre : '',
        referenteCedula:
          canalCaptacion === CANAL_CAPTACION_REFERIDO ? referenteCedula : '',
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
    setRangoPresupuesto('');
    setPasoBloque(1);
    setResultadoDescubrimiento(null);
    setErrorDescubrimiento(null);
    setCalculandoArquetipo(false);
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
    setReferenteNombre('');
    setReferenteCedula('');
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
    setMensajeDespedida(null);
    setError(null);
    setConfirmacion(null);
    setCodigoCopiado(false);
    setSesionIdCopiado(false);
    setMiCitaPrefill({ sesionId: '', codigo: '' });
    setModo('portada');
  };

  const handleSoloQueriaDescubrir = () => {
    setNombre('');
    setCorreo('');
    limpiarDescubrimiento();
    setError(null);
    setMensajeDespedida(MENSAJE_DESPEDIDA_ARQUETIPO);
    setModo('portada');
  };

  const handleAgendarConArquetipo = () => {
    setError(null);
    setMensajeDespedida(null);
    setModo('cita');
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
          setTimeout(resolve, 1100);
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
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E5E3DD] px-4 sm:px-6 py-3.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <div className="font-display text-xl font-bold tracking-tight text-[#141413] whitespace-nowrap shrink-0">
            DINKY
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setConfirmacion(null);
                setError(null);
                setModo('mi_cita');
              }}
              className="px-3.5 py-2 border border-[#E5E3DD] bg-white text-xs font-semibold text-[#141413] hover:bg-[#FAF9F6] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <CalendarSearch className="w-3.5 h-3.5" aria-hidden="true" />
              Mi cita
            </button>
            <button
              type="button"
              onClick={onIrAAccesoTatuador}
              className="px-3.5 py-2 border border-[#141413] bg-[#FAF9F6] text-xs font-semibold text-[#141413] hover:bg-[#141413] hover:text-white rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              Acceso Tatuador
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 sm:px-6 py-10 max-w-3xl w-full mx-auto">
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
            onVolver={() => {
              setMiCitaPrefill({ sesionId: '', codigo: '' });
              setModo('portada');
            }}
            sesionIdInicial={miCitaPrefill.sesionId}
            codigoInicial={miCitaPrefill.codigo}
          />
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
                  Tu tatuaje empieza antes de la tinta
                </h1>
                <p className="text-sm sm:text-base text-[#5C5B57] leading-relaxed max-w-xl">
                  Si aún no tienes definida tu pieza, vive el ritual rápido de 4 elecciones para descubrir tu arquetipo. Si ya tienes tu idea clara, puedes ir directo a agendar.
                </p>
              </div>

              <div className="pt-2 space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    setMensajeDespedida(null);
                    setErrorDescubrimiento(null);
                    setModo('descubrimiento_datos');
                  }}
                  className="w-full py-5 px-6 bg-[#9E2A2B] hover:bg-[#822223] text-white rounded-xl transition-colors flex items-center justify-between gap-4 text-left"
                >
                  <div>
                    <div className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                      Descubre tu arquetipo
                    </div>
                    <div className="text-xs sm:text-sm text-white/85 mt-1">
                      4 elecciones rápidas para conocer tu estilo sin llenar formularios largos
                    </div>
                  </div>
                  <ArrowRight className="w-6 h-6 shrink-0" aria-hidden="true" />
                </button>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-[#E5E3DD]">
                  <span className="text-xs text-[#5C5B57]">
                    ¿Ya tienes definida tu idea o quieres revisar una cita?
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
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
                        limpiarDescubrimiento();
                        setModo('cita');
                      }}
                      className="px-4 py-2 border border-[#E5E3DD] bg-[#FAF9F6] text-xs font-medium text-[#141413] hover:bg-white rounded-lg transition-colors whitespace-nowrap"
                    >
                      Ir al formulario de cita tradicional
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : modo === 'descubrimiento_datos' ? (
          <section className="bg-white border border-[#E5E3DD] rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between gap-4 border-b border-[#E5E3DD] pb-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#141413]">
                  Antes de comenzar el ritual
                </h1>
                <p className="text-sm text-[#5C5B57] mt-1">
                  Solo necesitamos tu nombre y correo para personalizar tu resultado.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModo('portada')}
                className="text-xs font-medium text-[#5C5B57] hover:text-[#141413] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Volver
              </button>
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
          <section className="bg-white border border-[#E5E3DD] rounded-xl p-6 sm:p-8 space-y-6">
            <div className="space-y-3 border-b border-[#E5E3DD] pb-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-[#5C5B57] tabular-nums">
                    Bloque {pasoBloque} de 4
                  </div>
                  <h1 className="text-xl font-bold tracking-tight text-[#141413] mt-0.5">
                    Elige la carta que más resuena contigo
                  </h1>
                </div>
                <button
                  type="button"
                  disabled={calculandoArquetipo}
                  onClick={() => setModo('portada')}
                  className="text-xs font-medium text-[#5C5B57] hover:text-[#141413] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  Salir
                </button>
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
                className="py-14 text-center space-y-3"
              >
                <p className="font-display text-2xl font-semibold text-[#141413]">
                  Interpretando tus cuatro elecciones...
                </p>
                <p className="text-xs text-[#5C5B57]">
                  Un instante antes de revelar tu arquetipo.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {bloqueActualOpciones.map((op) => {
                    const seleccionado = bloqueActualValor === op;
                    return (
                      <button
                        key={op}
                        type="button"
                        onClick={() => setBloqueActualValor(op)}
                        className={`p-4 text-left border rounded-xl transition-colors ${
                          seleccionado
                            ? 'border-[#9E2A2B] bg-[#FAF9F6] text-[#141413]'
                            : 'border-[#E5E3DD] bg-white text-[#5C5B57] hover:border-[#141413] hover:text-[#141413]'
                        }`}
                      >
                        <div className="font-semibold text-sm text-[#141413]">{op}</div>
                      </button>
                    );
                  })}
                </div>

                {pasoBloque === 3 && bloqueIII.startsWith('III.A') && (
                  <div className="pt-2">
                    <label className="block text-xs font-medium text-[#5C5B57] mb-1.5">
                      Matiz opcional de escala
                    </label>
                    <select
                      value={matizIII}
                      onChange={(e) => setMatizIII(e.target.value)}
                      className="w-full sm:w-64 px-3 py-2 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg text-xs focus:outline-none focus:border-[#141413]"
                    >
                      <option value="">Escala equilibrada (por defecto)</option>
                      <option value="Grande">Grande</option>
                      <option value="Pequeño">Pequeño</option>
                    </select>
                  </div>
                )}

                {pasoBloque === 3 && bloqueIII.startsWith('III.D') && (
                  <div className="pt-2">
                    <label className="block text-xs font-medium text-[#5C5B57] mb-1.5">
                      Matiz opcional del tiempo
                    </label>
                    <select
                      value={matizIII}
                      onChange={(e) => setMatizIII(e.target.value)}
                      className="w-full sm:w-64 px-3 py-2 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg text-xs focus:outline-none focus:border-[#141413]"
                    >
                      <option value="">Permanente (por defecto)</option>
                      <option value="Efímero">Efímero</option>
                    </select>
                  </div>
                )}
              </>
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
                      setModo('descubrimiento_datos');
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
                      setModo('descubrimiento_presupuesto');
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
        ) : modo === 'descubrimiento_presupuesto' ? (
          <section className="bg-white border border-[#E5E3DD] rounded-xl p-6 sm:p-8 space-y-6">
            <div className="space-y-3 border-b border-[#E5E3DD] pb-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-[#5C5B57] tabular-nums">
                    Paso final · Antes de revelar tu arquetipo
                  </div>
                  <h1 className="text-xl font-bold tracking-tight text-[#141413] mt-0.5">
                    ¿Cuánto tienes pensado invertir en tu tatuaje?
                  </h1>
                </div>
                <button
                  type="button"
                  disabled={calculandoArquetipo}
                  onClick={() => setModo('portada')}
                  className="text-xs font-medium text-[#5C5B57] hover:text-[#141413] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  Salir
                </button>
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
                className="py-14 text-center space-y-3"
              >
                <p className="font-display text-2xl font-semibold text-[#141413]">
                  Interpretando tus elecciones...
                </p>
                <p className="text-xs text-[#5C5B57]">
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
          <section className="bg-[#141413] text-[#FAF9F6] border border-[#2B2B29] rounded-xl p-8 sm:p-12 space-y-8">
            <div className="space-y-3 border-b border-white/15 pb-7">
              <div className="text-xs text-[#C9C6BE] flex items-center gap-2">
                <span>{nombre.trim() || 'Ritual DINKY'}</span>
                <span aria-hidden="true">·</span>
                <span>Resultado de tus cuatro elecciones</span>
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#FAF9F6] leading-tight">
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

            <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleSoloQueriaDescubrir}
                className="px-5 py-3 border border-white/25 text-xs sm:text-sm font-medium text-[#FAF9F6] hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap"
              >
                Solo quería descubrir mi arquetipo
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
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[#E5E3DD] pb-5">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#141413]">
                  Solicitud de cita — DINKY Estudio de Tatuajes
                </h1>
                <p className="text-sm text-[#5C5B57] mt-1.5">
                  Completa tus datos personales, información de bioseguridad y detalles de tu idea para coordinar tu sesión.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModo('portada')}
                className="text-xs font-medium text-[#5C5B57] hover:text-[#141413] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Volver al inicio
              </button>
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
                    {CANAL_CAPTACION_OPCIONES.map((op) => (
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
                            onChange={(e) => {
                              const nuevo = e.target.value;
                              setCanalCaptacion(nuevo);
                              if (nuevo !== CANAL_CAPTACION_REFERIDO) {
                                setReferenteNombre('');
                                setReferenteCedula('');
                              }
                            }}
                          className="accent-[#9E2A2B]"
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>

                  {canalCaptacion === CANAL_CAPTACION_REFERIDO && (
                    <div className="mt-3 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="publico-referente-nombre"
                            className="block text-sm font-medium text-[#141413] mb-1.5"
                          >
                            Nombre completo del referente *
                          </label>
                          <input
                            id="publico-referente-nombre"
                            type="text"
                            value={referenteNombre}
                            onChange={(e) => setReferenteNombre(e.target.value)}
                            placeholder="Ej. María González"
                            className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="publico-referente-cedula"
                            className="block text-sm font-medium text-[#141413] mb-1.5"
                          >
                            Cédula del referente *
                          </label>
                          <input
                            id="publico-referente-cedula"
                            type="text"
                            value={referenteCedula}
                            onChange={(e) => setReferenteCedula(e.target.value)}
                            placeholder="Ej. V-12345678"
                            className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
                          />
                        </div>
                      </div>

                      {(!referenteNombre.trim() || !referenteCedula.trim()) && (
                        <p
                          role="status"
                          className="p-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg text-xs text-[#92400E]"
                        >
                          Para registrar el referido, necesitamos el nombre y la cédula del referente.
                        </p>
                      )}
                    </div>
                  )}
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
      </main>
    </div>
  );
};
