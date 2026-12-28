import React, { useEffect, useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';
import { X } from 'lucide-react';
import {
  CODIGO_PAIS_POR_DEFECTO,
  MENSAJE_ERROR_TELEFONO,
  normalizarTelefono,
} from '../utils/telefono';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';
import { TelefonoInput } from './TelefonoInput';

export interface DatosTutorMenor {
  nombre: string;
  cedula: string;
  telefono: string;
  correo: string;
  fotoMenorUrl: string;
  fotoRepresentanteUrl: string;
  consentimiento: boolean;
  timestamp: string;
}

interface ConsentimientoTutorModalProps {
  abierto: boolean;
  nombreMenor: string;
  datosIniciales: DatosTutorMenor | null;
  onCerrar: () => void;
  onConfirmar: (datos: DatosTutorMenor) => void;
  codigoPais?: string;
}

export const ConsentimientoTutorModal: React.FC<ConsentimientoTutorModalProps> = ({
  abierto,
  nombreMenor,
  datosIniciales,
  onCerrar,
  onConfirmar,
  codigoPais = CODIGO_PAIS_POR_DEFECTO,
}) => {
  const [nombre, setNombre] = useState('');
  const [cedula, setCedula] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [fotoMenorUrl, setFotoMenorUrl] = useState('');
  const [fotoRepresentanteUrl, setFotoRepresentanteUrl] = useState('');
  const [consentimiento, setConsentimiento] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!abierto) return;
    setNombre(datosIniciales?.nombre ?? '');
    setCedula(datosIniciales?.cedula ?? '');
    setTelefono(datosIniciales?.telefono ?? '');
    setCorreo(datosIniciales?.correo ?? '');
    setFotoMenorUrl(datosIniciales?.fotoMenorUrl ?? '');
    setFotoRepresentanteUrl(datosIniciales?.fotoRepresentanteUrl ?? '');
    setConsentimiento(datosIniciales?.consentimiento ?? false);
    setError(null);
  }, [abierto, datosIniciales]);

  useEffect(() => {
    if (!abierto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCerrar();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  const nombreTutorTexto = nombre.trim() || '[nombre del tutor]';
  const cedulaTutorTexto = cedula.trim() || '[cédula]';
  const nombreMenorTexto = nombreMenor.trim() || '[nombre del menor]';

  const handleConfirmar = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!nombre.trim()) {
      setError('El nombre completo del padre, madre o tutor es obligatorio.');
      return;
    }
    if (!cedula.trim()) {
      setError('La cédula del padre, madre o tutor es obligatoria.');
      return;
    }
    const telNorm = normalizarTelefono(telefono, codigoPais);
    if (!telNorm) {
      setError(MENSAJE_ERROR_TELEFONO);
      return;
    }
    const correoLimpio = correo.trim().toLowerCase();
    if (!correoLimpio || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      setError('Ingresa un correo electrónico válido para el padre, madre o tutor.');
      return;
    }
    if (!consentimiento) {
      setError('Debes marcar la casilla de autorización del adulto responsable.');
      return;
    }

    onConfirmar({
      nombre: nombre.trim(),
      cedula: cedula.trim(),
      telefono: telNorm,
      correo: correoLimpio,
      fotoMenorUrl: fotoMenorUrl.trim(),
      fotoRepresentanteUrl: fotoRepresentanteUrl.trim(),
      consentimiento: true,
      timestamp: new Date().toISOString(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutor-consentimiento-titulo"
      className="fixed inset-0 z-50 bg-[var(--color-fondo-oscuro)]/80 backdrop-blur-xs overflow-y-auto px-4 py-8 flex items-start sm:items-center justify-center"
    >
      <div className="dinky-paper-sheet w-full max-w-xl p-6 sm:p-8 space-y-6">
        <BinderClip align="right" />

        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-texto-oscuro)]/18 pb-4">
          <div>
            <h2
              id="tutor-consentimiento-titulo"
              className="font-heading text-lg uppercase tracking-wide font-semibold text-[var(--color-texto-oscuro)]"
            >
              Consentimiento para menores de edad
            </h2>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-1">
              Datos y autorización del padre, madre o adulto responsable.
            </p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar autorización de consentimiento"
            className="p-1.5 text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] border border-[var(--color-texto-oscuro)]/20 rounded-[4px] transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleConfirmar} className="space-y-4">
          <div>
            <label
              htmlFor="tutor-nombre"
              className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5"
            >
              Nombre completo del padre/madre/tutor *
            </label>
            <input
              id="tutor-nombre"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="tutor-cedula"
                className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5"
              >
                Cédula del padre/madre/tutor *
              </label>
              <input
                id="tutor-cedula"
                type="text"
                value={cedula}
                onChange={(e) => setCedula(e.target.value)}
                className="dinky-input-paper w-full px-3.5 py-2.5 text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="tutor-telefono"
                className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5"
              >
                Teléfono del padre/madre/tutor *
              </label>
              <TelefonoInput
                id="tutor-telefono"
                value={telefono}
                codigoPais={codigoPais}
                onChange={setTelefono}
                inputClassName="px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tutor-correo"
              className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5"
            >
              Correo del padre/madre/tutor *
            </label>
            <input
              id="tutor-correo"
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-3 pt-1">
            <div>
              <label
                htmlFor="tutor-foto-menor"
                className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5"
              >
                Foto del menor con cédula en mano (URL opcional)
              </label>
              <input
                id="tutor-foto-menor"
                type="text"
                value={fotoMenorUrl}
                onChange={(e) => setFotoMenorUrl(e.target.value)}
                placeholder="https://... (Google Drive, Imgur u otro enlace a imagen JPG o PNG)"
                className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="tutor-foto-representante"
                className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5"
              >
                Foto del representante con cédula en mano (URL opcional)
              </label>
              <input
                id="tutor-foto-representante"
                type="text"
                value={fotoRepresentanteUrl}
                onChange={(e) => setFotoRepresentanteUrl(e.target.value)}
                placeholder="https://... (Google Drive, Imgur u otro enlace a imagen JPG o PNG)"
                className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="dinky-paper-inset p-4 space-y-3">
            <div className="space-y-1.5 text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed border-b border-[var(--color-texto-oscuro)]/15 pb-3">
              <p className="font-semibold text-[var(--color-texto-oscuro)]">
                Condiciones obligatorias para citas con menores de edad:
              </p>
              <p>
                • El representante legal debe estar presente el día de la cita, con cédula de identidad en mano.
              </p>
              <p>
                • La cita no se acepta automáticamente. Queda en evaluación con seguimiento estricto hasta que el estudio confirme la documentación.
              </p>
            </div>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={consentimiento}
                onChange={(e) => setConsentimiento(e.target.checked)}
                className="mt-1 w-4 h-4 accent-[var(--color-acento-secundario)] rounded shrink-0"
              />
              <span className="text-xs sm:text-sm text-[var(--color-texto-oscuro)] leading-relaxed">
                Yo, {nombreTutorTexto}, con cédula {cedulaTutorTexto}, autorizo a {nombreMenorTexto} a realizarse el tatuaje en {BRAND_CONFIG.nombreEstudio}, acepto las condiciones anteriores y asumo la responsabilidad legal como adulto responsable.
              </span>
            </label>
          </div>

          {error && (
            <div className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--color-texto-oscuro)]/18">
            <DinkyMotionButton
              type="button"
              onClick={onCerrar}
              className="px-4 py-2 border border-[var(--color-texto-oscuro)]/20 text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-white/80 transition-colors whitespace-nowrap"
            >
              Cancelar
            </DinkyMotionButton>
            <DinkyMotionButton
              type="submit"
              className="px-5 py-2 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-xs sm:text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-borde)] transition-colors whitespace-nowrap"
            >
              Confirmar consentimiento del tutor
            </DinkyMotionButton>
          </div>
        </form>
      </div>
    </div>
  );
};
