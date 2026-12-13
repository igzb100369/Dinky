import React, { useEffect, useState } from 'react';
import { CheckCircle2, Save, Store } from 'lucide-react';
import { guardarPerfilEstudio } from '../services/dinkyDb';
import { PERFIL_ESTUDIO_INICIAL, PerfilEstudio } from '../types/dinky';
import { construirLineasSelloEstudio } from '../utils/perfilEstudioHelpers';

interface PerfilEstudioViewProps {
  perfilActual: PerfilEstudio;
  cargando: boolean;
  onPerfilGuardado: (perfil: PerfilEstudio) => void;
}

export const PerfilEstudioView: React.FC<PerfilEstudioViewProps> = ({
  perfilActual,
  cargando,
  onPerfilGuardado,
}) => {
  const [form, setForm] = useState<PerfilEstudio>(
    perfilActual ?? PERFIL_ESTUDIO_INICIAL,
  );
  const [guardando, setGuardando] = useState(false);
  const [guardadoOk, setGuardadoOk] = useState(false);
  const [avisoPersistencia, setAvisoPersistencia] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setForm(perfilActual ?? PERFIL_ESTUDIO_INICIAL);
  }, [perfilActual]);

  const selloPreview = construirLineasSelloEstudio(form);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setGuardadoOk(false);
    setAvisoPersistencia(null);

    if (!form.nombreTatuador.trim()) {
      setError('El nombre del tatuador es obligatorio.');
      return;
    }

    setGuardando(true);
    try {
      const res = await guardarPerfilEstudio(form);
      setForm(res.perfil);
      onPerfilGuardado(res.perfil);
      setGuardadoOk(true);
      if (!res.persistidoFirestore) {
        setAvisoPersistencia(
          'Perfil guardado y activo en el estudio (respaldo local del servidor).',
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar el perfil del estudio.',
      );
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <div className="bg-white border border-[#E5E3DD] rounded-xl p-10 text-center text-sm text-[#5C5B57]">
        Cargando perfil del estudio...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#E5E3DD] rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E5E3DD] pb-4">
          <div>
            <h2 className="text-lg font-semibold text-[#141413]">
              Perfil del estudio
            </h2>
            <p className="text-xs text-[#5C5B57] mt-0.5">
              Estos datos aparecen en el sello de la Cédula de Autor y en los mensajes de correo o WhatsApp al enviar un arquetipo.
            </p>
          </div>
          <Store className="w-5 h-5 text-[#5C5B57] shrink-0" aria-hidden="true" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="perfil-nombre-tatuador"
                className="block text-xs font-medium text-[#141413] mb-1"
              >
                Nombre del tatuador *
              </label>
              <input
                id="perfil-nombre-tatuador"
                type="text"
                required
                value={form.nombreTatuador}
                onChange={(e) =>
                  setForm({ ...form, nombreTatuador: e.target.value })
                }
                placeholder="Ej. Ibrahim Gómez / DINKY"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              />
            </div>

            <div>
              <label
                htmlFor="perfil-correo"
                className="block text-xs font-medium text-[#141413] mb-1"
              >
                Correo del estudio
              </label>
              <input
                id="perfil-correo"
                type="email"
                value={form.correo}
                onChange={(e) => setForm({ ...form, correo: e.target.value })}
                placeholder="estudio@correo.com"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              />
            </div>

            <div>
              <label
                htmlFor="perfil-telefono"
                className="block text-xs font-medium text-[#141413] mb-1"
              >
                Teléfono
              </label>
              <input
                id="perfil-telefono"
                type="text"
                value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                placeholder="+58 412 000 0000"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
              />
            </div>

            <div>
              <label
                htmlFor="perfil-whatsapp"
                className="block text-xs font-medium text-[#141413] mb-1"
              >
                WhatsApp (número)
              </label>
              <input
                id="perfil-whatsapp"
                type="text"
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                placeholder="+58 412 000 0000"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
              />
            </div>

            <div>
              <label
                htmlFor="perfil-instagram"
                className="block text-xs font-medium text-[#141413] mb-1"
              >
                Instagram (usuario)
              </label>
              <input
                id="perfil-instagram"
                type="text"
                value={form.instagram}
                onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                placeholder="@dinkytattoo"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              />
            </div>

            <div>
              <label
                htmlFor="perfil-horarios"
                className="block text-xs font-medium text-[#141413] mb-1"
              >
                Horarios
              </label>
              <input
                id="perfil-horarios"
                type="text"
                value={form.horarios}
                onChange={(e) => setForm({ ...form, horarios: e.target.value })}
                placeholder="Mar–Sáb · 10:00 AM – 6:00 PM"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="perfil-direccion"
                className="block text-xs font-medium text-[#141413] mb-1"
              >
                Dirección del estudio
              </label>
              <input
                id="perfil-direccion"
                type="text"
                value={form.direccion}
                onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                placeholder="Calle, edificio, ciudad..."
                className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
              {error}
            </div>
          )}

          {guardadoOk && (
            <div className="p-3 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg text-xs text-[#141413] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#9E2A2B] shrink-0" aria-hidden="true" />
              <span>
                {avisoPersistencia ||
                  'Perfil del estudio guardado en Firestore correctamente.'}
              </span>
            </div>
          )}

          <div className="flex items-center justify-end pt-2 border-t border-[#E5E3DD]">
            <button
              type="submit"
              disabled={guardando}
              className="px-5 py-2.5 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              {guardando ? 'Guardando...' : 'Guardar perfil del estudio'}
            </button>
          </div>
        </form>
      </section>

      {/* Vista previa del sello del estudio en Cédula de Autor */}
      <section className="bg-white border border-[#E5E3DD] rounded-xl p-6 space-y-3">
        <div className="text-xs font-semibold text-[#5C5B57] uppercase tracking-wider">
          Vista previa · Sello en la Cédula de Autor
        </div>
        <div className="p-4 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg space-y-1">
          <div className="text-sm font-semibold text-[#141413]">
            {selloPreview.titulo}
          </div>
          {selloPreview.contacto && (
            <div className="text-xs text-[#5C5B57]">{selloPreview.contacto}</div>
          )}
          {selloPreview.ubicacion && (
            <div className="text-xs text-[#5C5B57]">{selloPreview.ubicacion}</div>
          )}
          {!selloPreview.contacto && !selloPreview.ubicacion && (
            <div className="text-xs text-[#5C5B57]">
              Completa tus datos de contacto y ubicación para incluirlos en el sello.
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
