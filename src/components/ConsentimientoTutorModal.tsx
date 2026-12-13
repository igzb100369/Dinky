import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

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
}

export const ConsentimientoTutorModal: React.FC<ConsentimientoTutorModalProps> = ({
  abierto,
  nombreMenor,
  datosIniciales,
  onCerrar,
  onConfirmar,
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
    if (!telefono.trim()) {
      setError('El teléfono del padre, madre o tutor es obligatorio.');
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
      telefono: telefono.trim(),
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
      className="fixed inset-0 z-50 bg-[#141413]/70 backdrop-blur-xs overflow-y-auto px-4 py-8 flex items-start sm:items-center justify-center"
    >
      <div className="w-full max-w-xl bg-white border border-[#E5E3DD] rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E3DD] pb-4">
          <div>
            <h2
              id="tutor-consentimiento-titulo"
              className="text-lg font-semibold text-[#141413]"
            >
              Consentimiento para menores de edad
            </h2>
            <p className="text-xs text-[#5C5B57] mt-1">
              Datos y autorización del padre, madre o adulto responsable.
            </p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar autorización de consentimiento"
            className="p-1.5 text-[#5C5B57] hover:text-[#141413] border border-[#E5E3DD] rounded-lg transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleConfirmar} className="space-y-4">
          <div>
            <label
              htmlFor="tutor-nombre"
              className="block text-sm font-medium text-[#141413] mb-1.5"
            >
              Nombre completo del padre/madre/tutor *
            </label>
            <input
              id="tutor-nombre"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="tutor-cedula"
                className="block text-sm font-medium text-[#141413] mb-1.5"
              >
                Cédula del padre/madre/tutor *
              </label>
              <input
                id="tutor-cedula"
                type="text"
                value={cedula}
                onChange={(e) => setCedula(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
              />
            </div>

            <div>
              <label
                htmlFor="tutor-telefono"
                className="block text-sm font-medium text-[#141413] mb-1.5"
              >
                Teléfono del padre/madre/tutor *
              </label>
              <input
                id="tutor-telefono"
                type="text"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tutor-correo"
              className="block text-sm font-medium text-[#141413] mb-1.5"
            >
              Correo del padre/madre/tutor *
            </label>
            <input
              id="tutor-correo"
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
            />
          </div>

          <div className="space-y-3 pt-1">
            <div>
              <label
                htmlFor="tutor-foto-menor"
                className="block text-sm font-medium text-[#141413] mb-1.5"
              >
                Foto del menor con cédula en mano (URL opcional)
              </label>
              <input
                id="tutor-foto-menor"
                type="text"
                value={fotoMenorUrl}
                onChange={(e) => setFotoMenorUrl(e.target.value)}
                placeholder="https://... (Google Drive, Imgur u otro enlace a imagen JPG o PNG)"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              />
            </div>

            <div>
              <label
                htmlFor="tutor-foto-representante"
                className="block text-sm font-medium text-[#141413] mb-1.5"
              >
                Foto del representante con cédula en mano (URL opcional)
              </label>
              <input
                id="tutor-foto-representante"
                type="text"
                value={fotoRepresentanteUrl}
                onChange={(e) => setFotoRepresentanteUrl(e.target.value)}
                placeholder="https://... (Google Drive, Imgur u otro enlace a imagen JPG o PNG)"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              />
            </div>
          </div>

          <div className="p-4 bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl space-y-3">
            <div className="space-y-1.5 text-xs text-[#5C5B57] leading-relaxed border-b border-[#E5E3DD] pb-3">
              <p className="font-semibold text-[#141413]">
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
                className="mt-1 w-4 h-4 accent-[#9E2A2B] rounded shrink-0"
              />
              <span className="text-xs sm:text-sm text-[#141413] leading-relaxed">
                Yo, {nombreTutorTexto}, con cédula {cedulaTutorTexto}, autorizo a {nombreMenorTexto} a realizarse el tatuaje en DINKY Estudio de Tatuajes, acepto las condiciones anteriores y asumo la responsabilidad legal como adulto responsable.
              </span>
            </label>
          </div>

          {error && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E5E3DD]">
            <button
              type="button"
              onClick={onCerrar}
              className="px-4 py-2 border border-[#E5E3DD] text-xs font-medium text-[#141413] rounded-lg hover:bg-[#FAF9F6] transition-colors whitespace-nowrap"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#141413] text-white text-xs sm:text-sm font-medium rounded-lg hover:bg-[#2B2B29] transition-colors whitespace-nowrap"
            >
              Confirmar consentimiento del tutor
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
