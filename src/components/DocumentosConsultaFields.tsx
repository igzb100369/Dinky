import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Eraser,
  FileSignature,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CANAL_CAPTACION_OTRO_PREFIX,
  CANAL_CAPTACION_PUBLICO_OPCIONES,
  COLOR_DESEADO_OPCIONES,
  CONDICION_PIEL_OPCIONES,
  CONSENTIMIENTO_TEXTO,
  Cliente,
  ESTILO_DESEADO_OPCIONES,
  GENERO_OPCIONES,
  NIVEL_DETALLE_DESEADO_OPCIONES,
  SI_NO_NO_SE_OPCIONES,
  SI_NO_OPCIONES,
  Sesion,
} from '../types/dinky';
import {
  comprimirFotoCedula,
  detectarEsMenorDeEdad,
  exportarFirmaCanvasDataUrl,
  extraerCampoBioseguridadDeNotas,
  formatearTamanoAproxKB,
} from '../utils/imagenConsulta';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';

interface FotoCedulaCaptureProps {
  id: string;
  label: string;
  value: string;
  onChange: (dataUrl: string) => void;
  disabled?: boolean;
}

export const FotoCedulaCapture: React.FC<FotoCedulaCaptureProps> = ({
  id,
  label,
  value,
  onChange,
  disabled = false,
}) => {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);

  const manejarArchivo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorLocal(null);
    setProcesando(true);
    try {
      const comprimida = await comprimirFotoCedula(file);
      onChange(comprimida);
    } catch (err) {
      setErrorLocal(
        err instanceof Error ? err.message : 'No se pudo procesar la foto.',
      );
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="p-3.5 dinky-paper-inset rounded-[4px] space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#181818]">{label}</span>
        {value && (
          <span className="text-[11px] font-mono tabular-nums text-[#55534D]">
            {formatearTamanoAproxKB(value)}
          </span>
        )}
      </div>

      {value ? (
        <div className="space-y-2">
          <div className="relative rounded-[4px] overflow-hidden border border-[#181818]/20 bg-white">
            <img
              src={value}
              alt={label}
              className="w-full h-36 object-cover"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={disabled || procesando}
              onClick={() => cameraInputRef.current?.click()}
              className="px-2.5 py-1.5 text-[11px] font-medium border border-[#181818]/25 bg-white hover:bg-[#E6DEC8] text-[#181818] rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Camera className="w-3.5 h-3.5 text-[#9E2A2B]" aria-hidden="true" />
              Reemplazar foto
            </button>
            <button
              type="button"
              disabled={disabled || procesando}
              onClick={() => onChange('')}
              className="px-2.5 py-1.5 text-[11px] font-medium text-[#991B1B] hover:underline inline-flex items-center gap-1 disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Quitar
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center border border-dashed border-[#181818]/30 bg-white/70 rounded-[4px] px-3 py-5 text-center gap-2.5">
          <div className="text-[11px] text-[#55534D]">
            Sin foto capturada (se comprime automáticamente para Firestore).
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={disabled || procesando}
              onClick={() => cameraInputRef.current?.click()}
              className="px-3 py-2 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
            >
              {procesando ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Camera className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
              )}
              Tomar foto
            </button>
            <button
              type="button"
              disabled={disabled || procesando}
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2 border border-[#181818]/25 bg-[#F4F1EA] hover:bg-white text-[#181818] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Subir archivo
            </button>
          </div>
        </div>
      )}

      <input
        ref={cameraInputRef}
        id={`${id}-camera`}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={manejarArchivo}
      />
      <input
        ref={fileInputRef}
        id={`${id}-file`}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={manejarArchivo}
      />

      {errorLocal && (
        <p role="alert" className="text-[11px] text-[#991B1B]">
          {errorLocal}
        </p>
      )}
    </div>
  );
};

interface FirmaDigitalCanvasProps {
  label: string;
  helper?: string;
  value: string;
  onChange: (dataUrl: string) => void;
  disabled?: boolean;
}

export const FirmaDigitalCanvas: React.FC<FirmaDigitalCanvasProps> = ({
  label,
  helper,
  value,
  onChange,
  disabled = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dibujandoRef = useRef(false);
  const tieneTrazoRef = useRef(false);
  const [editando, setEditando] = useState(!value);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);

  useEffect(() => {
    setEditando(!value);
  }, [value]);

  const prepararCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#181818';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  useEffect(() => {
    if (editando) {
      prepararCanvas();
      tieneTrazoRef.current = false;
    }
  }, [editando]);

  const obtenerPunto = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(rect.width, 1);
    const scaleY = canvas.height / Math.max(rect.height, 1);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = obtenerPunto(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.1, y + 0.1);
    ctx.stroke();
    dibujandoRef.current = true;
    tieneTrazoRef.current = true;
    setErrorLocal(null);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dibujandoRef.current || disabled) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = obtenerPunto(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const finalizarTrazo = () => {
    if (!dibujandoRef.current) return;
    dibujandoRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas || !tieneTrazoRef.current) return;
    try {
      const dataUrl = exportarFirmaCanvasDataUrl(canvas);
      onChange(dataUrl);
    } catch (err) {
      setErrorLocal(
        err instanceof Error ? err.message : 'No se pudo capturar la firma.',
      );
    }
  };

  const limpiar = () => {
    prepararCanvas();
    tieneTrazoRef.current = false;
    setErrorLocal(null);
    onChange('');
    setEditando(true);
  };

  return (
    <div className="p-3.5 dinky-paper-inset rounded-[4px] space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-xs font-semibold text-[#181818] inline-flex items-center gap-1.5">
            <FileSignature className="w-3.5 h-3.5 text-[#9E2A2B]" aria-hidden="true" />
            {label}
          </span>
          {helper && <p className="text-[11px] text-[#55534D]">{helper}</p>}
        </div>
        <div className="flex items-center gap-2">
          {value && (
            <span className="text-[11px] font-mono tabular-nums text-[#55534D]">
              {formatearTamanoAproxKB(value)}
            </span>
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={limpiar}
            className="px-2 py-1 text-[11px] font-medium border border-[#181818]/20 bg-white hover:bg-[#E6DEC8] text-[#181818] rounded-[4px] inline-flex items-center gap-1 disabled:opacity-50"
          >
            <Eraser className="w-3 h-3" aria-hidden="true" />
            {value ? 'Volver a firmar' : 'Limpiar'}
          </button>
        </div>
      </div>

      {!editando && value ? (
        <div className="bg-white border border-[#181818]/20 rounded-[4px] p-2 flex items-center justify-center">
          <img
            src={value}
            alt={label}
            className="max-h-28 w-auto object-contain"
          />
        </div>
      ) : (
        <div className="space-y-1">
          <canvas
            ref={canvasRef}
            width={560}
            height={170}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={finalizarTrazo}
            onPointerCancel={finalizarTrazo}
            onPointerLeave={finalizarTrazo}
            className="w-full h-36 bg-white border border-[#181818]/30 rounded-[4px] touch-none cursor-crosshair"
            aria-label={label}
          />
          <p className="text-[10px] text-[#55534D]">
            Firma dentro del recuadro con dedo, lápiz o mouse.
          </p>
        </div>
      )}

      {errorLocal && (
        <p role="alert" className="text-[11px] text-[#991B1B]">
          {errorLocal}
        </p>
      )}
    </div>
  );
};

export interface PayloadConsultaPresencial {
  clientePatch: {
    Nro_cedula: string;
    Género: string;
    Canal_captacion: string;
    Alergias: string;
    Consentimiento: boolean;
    Timestamp_consentimiento: string;
    Notas: string;
    Estilo_deseado: string;
    Color_deseado: string;
    Nivel_detalle_deseado: string;
    Imagen_referencia_url: string;
    Foto_cedula_frontal: string;
    Foto_cedula_trasera: string;
  };
  sesionPatch: {
    Pendiente_consulta: boolean;
    Firma_cliente: string;
    Firma_tutor: string;
    Firma_tatuador: string;
    Notas_sesión: string;
  };
}

interface CompletarConsultaModalProps {
  abierto: boolean;
  sesion: Sesion;
  cliente: Cliente;
  guardando?: boolean;
  onCerrar: () => void;
  onGuardar: (payload: PayloadConsultaPresencial) => Promise<void>;
}

export const CompletarConsultaModal: React.FC<CompletarConsultaModalProps> = ({
  abierto,
  sesion,
  cliente,
  guardando = false,
  onCerrar,
  onGuardar,
}) => {
  const [paso, setPaso] = useState<1 | 2 | 3>(1);
  const [error, setError] = useState<string | null>(null);

  const esMenor = detectarEsMenorDeEdad(cliente, sesion);

  const [nroCedula, setNroCedula] = useState('');
  const [genero, setGenero] = useState('');
  const [canalCaptacion, setCanalCaptacion] = useState('');
  const [canalOtro, setCanalOtro] = useState('');
  const [fotoFrontal, setFotoFrontal] = useState('');
  const [fotoTrasera, setFotoTrasera] = useState('');

  const [alergias, setAlergias] = useState('');
  const [anticoagulantes, setAnticoagulantes] = useState('');
  const [condicionPiel, setCondicionPiel] = useState('');
  const [enfermedadSanguinea, setEnfermedadSanguinea] = useState('');
  const [medicamentos, setMedicamentos] = useState('');
  const [medicamentosDetalle, setMedicamentosDetalle] = useState('');
  const [embarazoLactancia, setEmbarazoLactancia] = useState('');
  const [diabetes, setDiabetes] = useState('');
  const [epilepsia, setEpilepsia] = useState('');
  const [estiloDeseado, setEstiloDeseado] = useState('');
  const [colorDeseado, setColorDeseado] = useState('');
  const [nivelDetalleDeseado, setNivelDetalleDeseado] = useState('');
  const [imagenReferenciaUrl, setImagenReferenciaUrl] = useState('');
  const [observaciones, setObservaciones] = useState('');

  const [tutorNombre, setTutorNombre] = useState('');
  const [tutorCedula, setTutorCedula] = useState('');
  const [tutorTelefono, setTutorTelefono] = useState('');
  const [consentimiento, setConsentimiento] = useState(false);
  const [firmaCliente, setFirmaCliente] = useState('');
  const [firmaTutor, setFirmaTutor] = useState('');
  const [firmaTatuador, setFirmaTatuador] = useState('');

  useEffect(() => {
    if (!abierto) return;
    setPaso(1);
    setError(null);
    setNroCedula(cliente.Nro_cedula || '');
    setGenero(cliente.Género || '');
    const canalRaw = (cliente.Canal_captacion || '').trim();
    if (canalRaw.startsWith(CANAL_CAPTACION_OTRO_PREFIX)) {
      setCanalCaptacion('Otro');
      setCanalOtro(canalRaw.slice(CANAL_CAPTACION_OTRO_PREFIX.length).trim());
    } else if (
      (CANAL_CAPTACION_PUBLICO_OPCIONES as readonly string[]).includes(canalRaw)
    ) {
      setCanalCaptacion(canalRaw);
      setCanalOtro('');
    } else if (canalRaw) {
      setCanalCaptacion('Otro');
      setCanalOtro(canalRaw);
    } else {
      setCanalCaptacion('');
      setCanalOtro('');
    }
    setFotoFrontal(cliente.Foto_cedula_frontal || '');
    setFotoTrasera(cliente.Foto_cedula_trasera || '');

    setAlergias(cliente.Alergias || '');
    setAnticoagulantes(
      extraerCampoBioseguridadDeNotas(cliente.Notas, 'Anticoagulantes') || '',
    );
    setCondicionPiel(
      extraerCampoBioseguridadDeNotas(cliente.Notas, 'Condición de piel') || '',
    );
    setEnfermedadSanguinea(
      extraerCampoBioseguridadDeNotas(cliente.Notas, 'Enfermedad sanguínea') || '',
    );
    const medRaw = extraerCampoBioseguridadDeNotas(cliente.Notas, 'Medicamentos');
    if (medRaw.startsWith('Sí (')) {
      setMedicamentos('Sí');
      setMedicamentosDetalle(medRaw.replace(/^Sí \(/, '').replace(/\)$/, ''));
    } else {
      setMedicamentos(medRaw || '');
      setMedicamentosDetalle('');
    }
    setEmbarazoLactancia(
      extraerCampoBioseguridadDeNotas(cliente.Notas, 'Embarazo/lactancia') || '',
    );
    setDiabetes(extraerCampoBioseguridadDeNotas(cliente.Notas, 'Diabetes') || '');
    setEpilepsia(extraerCampoBioseguridadDeNotas(cliente.Notas, 'Epilepsia') || '');
    setEstiloDeseado(cliente.Estilo_deseado || '');
    setColorDeseado(cliente.Color_deseado || '');
    setNivelDetalleDeseado(cliente.Nivel_detalle_deseado || '');
    setImagenReferenciaUrl(cliente.Imagen_referencia_url || '');
    setObservaciones('');

    setTutorNombre(extraerCampoBioseguridadDeNotas(cliente.Notas, 'Tutor') || '');
    setTutorCedula('');
    setTutorTelefono('');
    setConsentimiento(Boolean(cliente.Consentimiento));
    setFirmaCliente(sesion.Firma_cliente || '');
    setFirmaTutor(sesion.Firma_tutor || '');
    setFirmaTatuador(sesion.Firma_tatuador || '');
  }, [abierto, cliente, sesion]);

  if (!abierto) return null;

  const canalFinal =
    canalCaptacion === 'Otro' && canalOtro.trim()
      ? `${CANAL_CAPTACION_OTRO_PREFIX}${canalOtro.trim()}`.slice(0, 80)
      : canalCaptacion;

  const handleGuardar = async () => {
    setError(null);
    if (!nroCedula.trim()) {
      setPaso(1);
      setError('Ingresa el número de cédula del cliente.');
      return;
    }
    if (!alergias.trim()) {
      setPaso(2);
      setError('Indica las alergias conocidas o escribe "Ninguna".');
      return;
    }
    if (!consentimiento) {
      setPaso(3);
      setError('Marca la aceptación del consentimiento legal.');
      return;
    }
    if (!firmaCliente.trim()) {
      setPaso(3);
      setError('Captura la firma digital del cliente.');
      return;
    }
    if (esMenor && !firmaTutor.trim()) {
      setPaso(3);
      setError('Al ser menor de edad, se requiere la firma digital del tutor.');
      return;
    }

    const ahoraIso =
      cliente.Consentimiento && cliente.Timestamp_consentimiento
        ? cliente.Timestamp_consentimiento
        : new Date().toISOString();

    const lineasNotasCliente = [
      `Anticoagulantes: ${anticoagulantes || 'No especificado'} · Condición de piel: ${condicionPiel || 'No especificado'}`,
      `Enfermedad sanguínea: ${enfermedadSanguinea || 'No especificado'} | Medicamentos: ${
        medicamentos === 'Sí' && medicamentosDetalle.trim()
          ? `Sí (${medicamentosDetalle.trim()})`
          : medicamentos || 'No especificado'
      } | Embarazo/lactancia: ${embarazoLactancia || 'No especificado'} | Diabetes: ${
        diabetes || 'No especificado'
      } | Epilepsia: ${epilepsia || 'No especificado'}`,
      `Menor de edad: ${esMenor ? 'Sí' : 'No'}`,
      esMenor && tutorNombre.trim()
        ? `Tutor: ${tutorNombre.trim()}${tutorCedula.trim() ? ` | Cédula: ${tutorCedula.trim()}` : ''}${tutorTelefono.trim() ? ` | Teléfono: ${tutorTelefono.trim()}` : ''} | Consentimiento: Sí | Fecha: ${ahoraIso}`
        : '',
      imagenReferenciaUrl.trim() ? `Imagen de referencia: ${imagenReferenciaUrl.trim()}` : '',
      observaciones.trim() ? `Observaciones consulta: ${observaciones.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const notasSesionLimpia = (sesion.Notas_sesión || '')
      .replace(
        /Pendiente de completar en consulta:[^\n]*\n?/gi,
        '',
      )
      .trim();
    const extrasSesion = [
      estiloDeseado || colorDeseado || nivelDetalleDeseado
        ? `Preferencias: ${estiloDeseado || '—'} · ${colorDeseado || '—'} · ${nivelDetalleDeseado || '—'}`
        : '',
      observaciones.trim() ? `Observaciones consulta: ${observaciones.trim()}` : '',
      imagenReferenciaUrl.trim() ? `Referencia: ${imagenReferenciaUrl.trim()}` : '',
      'Consulta presencial completada.',
    ]
      .filter(Boolean)
      .join('\n');

    const notasSesionFinal = [notasSesionLimpia, extrasSesion]
      .filter(Boolean)
      .join('\n');

    try {
      await onGuardar({
        clientePatch: {
          Nro_cedula: nroCedula.trim(),
          Género: genero,
          Canal_captacion: canalFinal,
          Alergias: alergias.trim(),
          Consentimiento: true,
          Timestamp_consentimiento: ahoraIso,
          Notas: lineasNotasCliente.slice(0, 2000),
          Estilo_deseado: estiloDeseado,
          Color_deseado: colorDeseado,
          Nivel_detalle_deseado: nivelDetalleDeseado,
          Imagen_referencia_url: imagenReferenciaUrl.trim().slice(0, 500),
          Foto_cedula_frontal: fotoFrontal,
          Foto_cedula_trasera: fotoTrasera,
        },
        sesionPatch: {
          Pendiente_consulta: false,
          Firma_cliente: firmaCliente,
          Firma_tutor: firmaTutor,
          Firma_tatuador: firmaTatuador,
          Notas_sesión: notasSesionFinal.slice(0, 4000),
        },
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos guardar los datos de consulta.',
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="completar-consulta-titulo"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141517]/80 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
    >
      <div className="dinky-paper-sheet max-w-3xl w-full p-5 sm:p-7 space-y-5 my-auto max-h-[92vh] overflow-y-auto">
        <BinderClip align="right" />

        <div className="flex items-start justify-between gap-3 border-b border-[#181818]/15 pb-3">
          <div>
            <span className="text-[11px] font-heading uppercase tracking-wider text-[#9E2A2B] font-semibold">
              Completar en consulta · Paso {paso} de 3
            </span>
            <h2
              id="completar-consulta-titulo"
              className="font-heading text-lg font-semibold uppercase tracking-wide text-[#181818] mt-0.5"
            >
              {cliente.Nombre}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            disabled={guardando}
            aria-label="Cerrar"
            className="p-1.5 text-[#55534D] hover:text-[#181818] rounded-[4px]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progreso */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { num: 1 as const, label: '1. Cédula y fotos' },
            { num: 2 as const, label: '2. Bioseguridad y diseño' },
            { num: 3 as const, label: '3. Consentimiento y firmas' },
          ].map((item) => (
            <button
              key={item.num}
              type="button"
              onClick={() => setPaso(item.num)}
              className={`py-2 px-2 text-xs font-heading uppercase tracking-wider rounded-[4px] border transition-colors ${
                paso === item.num
                  ? 'border-[#9E2A2B] bg-[#9E2A2B] text-[#F5F5F3] font-semibold'
                  : 'border-[#181818]/20 bg-[#F4F1EA] text-[#181818] hover:bg-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {paso === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#181818] mb-1">
                  Número de cédula *
                </label>
                <input
                  type="text"
                  value={nroCedula}
                  onChange={(e) => setNroCedula(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                  placeholder="V-12345678"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#181818] mb-1">
                  Género
                </label>
                <select
                  value={genero}
                  onChange={(e) => setGenero(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Selecciona...</option>
                  {GENERO_OPCIONES.map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#181818] mb-1">
                  Canal de captación
                </label>
                <select
                  value={canalCaptacion}
                  onChange={(e) => setCanalCaptacion(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Selecciona...</option>
                  {CANAL_CAPTACION_PUBLICO_OPCIONES.map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {canalCaptacion === 'Otro' && (
              <div>
                <label className="block text-xs font-medium text-[#181818] mb-1">
                  Especificar canal
                </label>
                <input
                  type="text"
                  value={canalOtro}
                  onChange={(e) => setCanalOtro(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <FotoCedulaCapture
                id="consulta-cedula-frontal"
                label="Foto de cédula (frontal)"
                value={fotoFrontal}
                onChange={setFotoFrontal}
                disabled={guardando}
              />
              <FotoCedulaCapture
                id="consulta-cedula-trasera"
                label="Foto de cédula (trasera)"
                value={fotoTrasera}
                onChange={setFotoTrasera}
                disabled={guardando}
              />
            </div>
          </div>
        )}

        {paso === 2 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#181818] mb-1">
                Alergias conocidas *
              </label>
              <input
                type="text"
                value={alergias}
                onChange={(e) => setAlergias(e.target.value)}
                placeholder='Ej. látex, tintas rojas o "Ninguna"'
                className="dinky-input-paper w-full px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#181818] mb-1">
                  Anticoagulantes
                </label>
                <select
                  value={anticoagulantes}
                  onChange={(e) => setAnticoagulantes(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Selecciona...</option>
                  {SI_NO_OPCIONES.map((op) => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#181818] mb-1">
                  Condición de piel
                </label>
                <select
                  value={condicionPiel}
                  onChange={(e) => setCondicionPiel(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Selecciona...</option>
                  {CONDICION_PIEL_OPCIONES.map((op) => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#181818] mb-1">
                  Enfermedad sanguínea
                </label>
                <select
                  value={enfermedadSanguinea}
                  onChange={(e) => setEnfermedadSanguinea(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Selecciona...</option>
                  {SI_NO_NO_SE_OPCIONES.map((op) => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#181818] mb-1">
                  Medicamentos actuales
                </label>
                <select
                  value={medicamentos}
                  onChange={(e) => setMedicamentos(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Selecciona...</option>
                  {SI_NO_OPCIONES.map((op) => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#181818] mb-1">
                  Embarazo / lactancia
                </label>
                <select
                  value={embarazoLactancia}
                  onChange={(e) => setEmbarazoLactancia(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Selecciona...</option>
                  {SI_NO_NO_SE_OPCIONES.map((op) => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#181818] mb-1">
                  Diabetes
                </label>
                <select
                  value={diabetes}
                  onChange={(e) => setDiabetes(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Selecciona...</option>
                  {SI_NO_NO_SE_OPCIONES.map((op) => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#181818] mb-1">
                  Epilepsia / convulsiones
                </label>
                <select
                  value={epilepsia}
                  onChange={(e) => setEpilepsia(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Selecciona...</option>
                  {SI_NO_NO_SE_OPCIONES.map((op) => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              </div>
              {medicamentos === 'Sí' && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#181818] mb-1">
                    ¿Qué medicamento toma?
                  </label>
                  <input
                    type="text"
                    value={medicamentosDetalle}
                    onChange={(e) => setMedicamentosDetalle(e.target.value)}
                    className="dinky-input-paper w-full px-3 py-2 text-sm"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#181818]/15">
              <div>
                <label className="block text-xs font-medium text-[#181818] mb-1">
                  Estilo deseado
                </label>
                <select
                  value={estiloDeseado}
                  onChange={(e) => setEstiloDeseado(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Selecciona...</option>
                  {ESTILO_DESEADO_OPCIONES.map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#181818] mb-1">
                  Color deseado
                </label>
                <select
                  value={colorDeseado}
                  onChange={(e) => setColorDeseado(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Selecciona...</option>
                  {COLOR_DESEADO_OPCIONES.map((op) => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#181818] mb-1">
                  Nivel de detalle
                </label>
                <select
                  value={nivelDetalleDeseado}
                  onChange={(e) => setNivelDetalleDeseado(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                >
                  <option value="">Selecciona...</option>
                  {NIVEL_DETALLE_DESEADO_OPCIONES.map((op) => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#181818] mb-1">
                  Imagen de referencia (URL opcional)
                </label>
                <input
                  type="url"
                  value={imagenReferenciaUrl}
                  onChange={(e) => setImagenReferenciaUrl(e.target.value)}
                  placeholder="https://..."
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#181818] mb-1">
                  Observaciones (opcional)
                </label>
                <input
                  type="text"
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {paso === 3 && (
          <div className="space-y-4">
            {esMenor && (
              <div className="p-3.5 bg-[#FFFBEB] border border-[#D97706] rounded-[4px] space-y-2.5">
                <div className="text-xs font-semibold text-[#92400E]">
                  Cliente menor de edad — Datos del representante legal
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={tutorNombre}
                    onChange={(e) => setTutorNombre(e.target.value)}
                    placeholder="Nombre del tutor"
                    className="dinky-input-paper px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={tutorCedula}
                    onChange={(e) => setTutorCedula(e.target.value)}
                    placeholder="Cédula del tutor"
                    className="dinky-input-paper px-3 py-2 text-xs font-mono"
                  />
                  <input
                    type="text"
                    value={tutorTelefono}
                    onChange={(e) => setTutorTelefono(e.target.value)}
                    placeholder="Teléfono del tutor"
                    className="dinky-input-paper px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>
            )}

            <div className="p-3.5 dinky-paper-inset rounded-[4px] space-y-2">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentimiento}
                  onChange={(e) => setConsentimiento(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#9E2A2B] shrink-0"
                />
                <span className="text-xs text-[#181818] leading-relaxed">
                  <strong>Acepto el consentimiento informado:</strong>{' '}
                  {CONSENTIMIENTO_TEXTO}
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FirmaDigitalCanvas
                label="Firma digital del cliente *"
                value={firmaCliente}
                onChange={setFirmaCliente}
                disabled={guardando}
              />
              {esMenor && (
                <FirmaDigitalCanvas
                  label="Firma digital del tutor *"
                  helper="Requerida por ser menor de edad."
                  value={firmaTutor}
                  onChange={setFirmaTutor}
                  disabled={guardando}
                />
              )}
              <FirmaDigitalCanvas
                label="Firma digital del tatuador (opcional)"
                helper="También se muestra en la Cédula de Autor."
                value={firmaTatuador}
                onChange={setFirmaTatuador}
                disabled={guardando}
              />
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]"
          >
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-[#181818]/15">
          <div className="flex items-center gap-2">
            {paso > 1 && (
              <DinkyMotionButton
                type="button"
                disabled={guardando}
                onClick={() => setPaso((p) => (p - 1) as 1 | 2 | 3)}
                className="px-4 py-2 border border-[#181818]/25 bg-[#F4F1EA] text-xs font-medium text-[#181818] rounded-[4px] hover:bg-white"
              >
                Anterior
              </DinkyMotionButton>
            )}
            <button
              type="button"
              disabled={guardando}
              onClick={onCerrar}
              className="px-3 py-2 text-xs text-[#55534D] hover:text-[#181818]"
            >
              Cancelar
            </button>
          </div>

          {paso < 3 ? (
            <DinkyMotionButton
              type="button"
              disabled={guardando}
              onClick={() => setPaso((p) => (p + 1) as 1 | 2 | 3)}
              className="px-5 py-2 bg-[#181818] hover:bg-[#232629] text-[#F5F5F3] text-xs font-semibold rounded-[4px]"
            >
              Siguiente
            </DinkyMotionButton>
          ) : (
            <DinkyMotionButton
              type="button"
              disabled={guardando}
              onClick={() => void handleGuardar()}
              className="px-5 py-2.5 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center gap-2 disabled:opacity-60"
            >
              {guardando ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {guardando ? 'Guardando...' : 'Guardar consulta completa'}
            </DinkyMotionButton>
          )}
        </div>
      </div>
    </div>
  );
};
