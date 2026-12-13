import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';

export const ConsultaServiciosView: React.FC = () => {
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [interes, setInteres] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const nombreLimpio = nombre.trim();
    const correoLimpio = correo.trim().toLowerCase();
    const interesLimpio = interes.trim();

    if (!nombreLimpio) {
      setError('Ingresa tu nombre completo.');
      return;
    }
    if (!correoLimpio || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }
    if (!interesLimpio) {
      setError('Cuéntanos qué te interesa para que el tatuador te contacte.');
      return;
    }

    setEnviando(true);
    try {
      const response = await fetch('/api/consultas-servicios', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nombre: nombreLimpio,
          correo: correoLimpio,
          interes: interesLimpio,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(
          data.error || 'No pudimos enviar tu consulta. Intenta de nuevo.',
        );
      }

      setEnviado(true);
      setNombre('');
      setCorreo('');
      setInteres('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos enviar tu consulta. Intenta de nuevo.',
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="bg-white border border-[#E5E3DD] rounded-xl p-6 sm:p-8 space-y-8">
      <div className="border-b border-[#E5E3DD] pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-[#141413]">
          Consulta de servicios
        </h1>
        <p className="text-sm text-[#5C5B57] mt-1">
          Información sobre modalidades especiales del estudio DINKY y contacto directo con el tatuador.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl p-6 space-y-3">
          <div className="text-xs font-medium text-[#5C5B57]">
            01. Modalidad artística
          </div>
          <h2 className="text-xl font-bold text-[#141413] tracking-tight">
            Lienzo
          </h2>
          <p className="text-sm text-[#141413] leading-relaxed">
            Cliente que acepta un diseño propuesto por el estudio a cambio de un precio reducido.
          </p>
          <p className="text-xs text-[#5C5B57] leading-relaxed pt-1 border-t border-[#E5E3DD]">
            Ideal si confías en el criterio visual del estudio y estás abierto a piezas de portafolio o propuestas seleccionadas directamente por el tatuador.
          </p>
        </article>

        <article className="bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl p-6 space-y-3">
          <div className="text-xs font-medium text-[#5C5B57]">
            02. Beneficio para clientes
          </div>
          <h2 className="text-xl font-bold text-[#141413] tracking-tight">
            Programa de referido
          </h2>
          <p className="text-sm text-[#141413] leading-relaxed">
            Traer a alguien que se tatúe a precio full, y tu próxima pieza simple en negro sale a mitad de precio.
          </p>
          <p className="text-xs text-[#5C5B57] leading-relaxed pt-1 border-t border-[#E5E3DD]">
            Condición: no acumulable con dúo, Dúo + 1 ni color.
          </p>
        </article>
      </div>

      <div className="pt-2 border-t border-[#E5E3DD] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-sm text-[#5C5B57]">
            ¿Quieres postularte como lienzo o consultar cómo aplicar el programa de referido?
          </p>
          <button
            type="button"
            onClick={() => {
              setEnviado(false);
              setError(null);
              setFormularioAbierto((prev) => !prev);
            }}
            className="px-5 py-2.5 bg-[#9E2A2B] hover:bg-[#822223] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            {formularioAbierto ? 'Cerrar solicitud' : 'Quiero más información'}
          </button>
        </div>

        {enviado && (
          <div
            role="status"
            className="p-4 bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl text-xs sm:text-sm text-[#166534] flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Recibimos tu consulta. El tatuador revisará tu mensaje y te contactará pronto.
            </span>
          </div>
        )}

        {formularioAbierto && !enviado && (
          <form
            onSubmit={handleSubmit}
            className="bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl p-5 sm:p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="consulta-servicio-nombre"
                  className="block text-sm font-medium text-[#141413] mb-1.5"
                >
                  Nombre *
                </label>
                <input
                  id="consulta-servicio-nombre"
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Tu nombre completo"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>

              <div>
                <label
                  htmlFor="consulta-servicio-correo"
                  className="block text-sm font-medium text-[#141413] mb-1.5"
                >
                  Correo *
                </label>
                <input
                  id="consulta-servicio-correo"
                  type="email"
                  required
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="tu@correo.com"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="consulta-servicio-interes"
                className="block text-sm font-medium text-[#141413] mb-1.5"
              >
                ¿Qué te interesa? *
              </label>
              <textarea
                id="consulta-servicio-interes"
                rows={4}
                required
                value={interes}
                onChange={(e) => setInteres(e.target.value)}
                placeholder="Cuéntanos si te interesa ser lienzo, consultar por el programa de referido u otra duda sobre estos servicios."
                className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              />
            </div>

            {error && (
              <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={enviando}
                onClick={() => setFormularioAbierto(false)}
                className="px-4 py-2.5 border border-[#E5E3DD] bg-white text-xs font-medium text-[#5C5B57] hover:text-[#141413] rounded-lg whitespace-nowrap"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={enviando}
                className="px-5 py-2.5 bg-[#141413] hover:bg-[#2B2B29] text-white text-xs sm:text-sm font-medium rounded-lg disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                {enviando ? 'Enviando...' : 'Enviar consulta'}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
};
