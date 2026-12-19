import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';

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
    <section className="dinky-paper-sheet p-6 sm:p-8 space-y-8">
      <BinderClip align="right" />

      <div className="border-b border-[#181818]/18 pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide uppercase text-[#181818]">
          Consulta de servicios
        </h1>
        <p className="text-sm text-[#55534D] mt-1">
          Información sobre modalidades especiales del estudio DINKY y contacto directo con el tatuador.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="dinky-paper-inset p-6 space-y-3">
          <div className="text-xs font-mono text-[#55534D]">
            01. Modalidad artística
          </div>
          <h2 className="font-heading text-xl uppercase tracking-wide font-bold text-[#181818]">
            Lienzo
          </h2>
          <p className="text-sm text-[#181818] leading-relaxed">
            Cliente que acepta un diseño propuesto por el estudio a cambio de un precio reducido.
          </p>
          <p className="text-xs text-[#55534D] leading-relaxed pt-2 border-t border-[#181818]/15">
            Ideal si confías en el criterio visual del estudio y estás abierto a piezas de portafolio o propuestas seleccionadas directamente por el tatuador.
          </p>
        </article>

        <article className="dinky-paper-inset p-6 space-y-3">
          <div className="text-xs font-mono text-[#55534D]">
            02. Beneficio para clientes
          </div>
          <h2 className="font-heading text-xl uppercase tracking-wide font-bold text-[#181818]">
            Programa de referido
          </h2>
          <p className="text-sm text-[#181818] leading-relaxed">
            Traer a alguien que se tatúe a precio full, y tu próxima pieza simple en negro sale a mitad de precio.
          </p>
          <p className="text-xs text-[#55534D] leading-relaxed pt-2 border-t border-[#181818]/15">
            Condición: no acumulable con dúo, Dúo + 1 ni color.
          </p>
        </article>
      </div>

      <div className="pt-2 border-t border-[#181818]/18 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-sm text-[#55534D]">
            ¿Quieres postularte como lienzo o consultar cómo aplicar el programa de referido?
          </p>
          <DinkyMotionButton
            type="button"
            onClick={() => {
              setEnviado(false);
              setError(null);
              setFormularioAbierto((prev) => !prev);
            }}
            className="px-5 py-2.5 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-sm font-semibold rounded-[4px] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            {formularioAbierto ? 'Cerrar solicitud' : 'Quiero más información'}
          </DinkyMotionButton>
        </div>

        {enviado && (
          <div
            role="status"
            className="p-4 bg-[#F0FDF4] border border-[#BBF7D0] rounded-[4px] text-xs sm:text-sm text-[#166534] flex items-center gap-2.5"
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
            className="dinky-paper-inset p-5 sm:p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="consulta-servicio-nombre"
                  className="block text-sm font-medium text-[#181818] mb-1.5"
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
                  className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="consulta-servicio-correo"
                  className="block text-sm font-medium text-[#181818] mb-1.5"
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
                  className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="consulta-servicio-interes"
                className="block text-sm font-medium text-[#181818] mb-1.5"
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
                className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            {error && (
              <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <DinkyMotionButton
                type="button"
                disabled={enviando}
                onClick={() => setFormularioAbierto(false)}
                className="px-4 py-2.5 border border-[#181818]/20 bg-white/80 text-xs font-medium text-[#55534D] hover:text-[#181818] rounded-[4px] whitespace-nowrap"
              >
                Cancelar
              </DinkyMotionButton>
              <DinkyMotionButton
                type="submit"
                disabled={enviando}
                className="px-5 py-2.5 bg-[#181818] hover:bg-[#2A2C30] text-[#F5F5F3] text-xs sm:text-sm font-medium rounded-[4px] disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                {enviando ? 'Enviando...' : 'Enviar consulta'}
              </DinkyMotionButton>
            </div>
          </form>
        )}
      </div>
    </section>
  );
};
