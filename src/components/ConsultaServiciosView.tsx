import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  CATALOGO_SERVICIOS_DEFAULT,
  type CatalogoServiciosEstudio,
  type ServicioEstudioItem,
} from '../data/serviciosEstudio';
import { obtenerCatalogoServiciosEstudio } from '../services/dinkyDb';
import {
  anotarMontosUsdConBs,
  formatearEquivalenteBsEtiqueta,
  formatearTasaBcv,
} from '../utils/tasaBcv';
import type { PerfilEstudio } from '../types/dinky';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';

interface ConsultaServiciosViewProps {
  perfilEstudio?: Partial<PerfilEstudio> | null;
}

function normalizarTelefonoWhatsApp(tel: string): string {
  return tel.replace(/[^0-9]/g, '');
}

export const ConsultaServiciosView: React.FC<ConsultaServiciosViewProps> = ({
  perfilEstudio,
}) => {
  const [catalogo, setCatalogo] = useState<CatalogoServiciosEstudio>(
    CATALOGO_SERVICIOS_DEFAULT,
  );
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [interes, setInteres] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  useEffect(() => {
    let cancelado = false;
    void obtenerCatalogoServiciosEstudio({ soloActivos: true })
      .then(({ catalogo: remoto }) => {
        if (!cancelado) {
          setCatalogo(remoto);
        }
      })
      .catch(() => {
        // Mantiene el catálogo base local si Firestore no está disponible temporalmente
      });
    return () => {
      cancelado = true;
    };
  }, []);

  const tasaBcv =
    typeof catalogo.tasaBcvPublica === 'number' &&
    Number.isFinite(catalogo.tasaBcvPublica) &&
    catalogo.tasaBcvPublica > 0
      ? catalogo.tasaBcvPublica
      : 0;

  const serviciosActivos = useMemo(
    () => catalogo.servicios.filter((s) => s.activo !== false),
    [catalogo],
  );
  const promociones = useMemo(
    () => serviciosActivos.filter((s) => s.categoria === 'promocion'),
    [serviciosActivos],
  );
  const lienzos = useMemo(
    () => serviciosActivos.filter((s) => s.categoria === 'lienzo'),
    [serviciosActivos],
  );
  const otrosServicios = useMemo(
    () =>
      serviciosActivos.filter(
        (s) => s.categoria === 'referido' || s.categoria === 'personalizado',
      ),
    [serviciosActivos],
  );

  const nombreEstudio =
    (perfilEstudio?.nombreTatuador ?? '').trim() || 'el estudio';
  const waNumero = normalizarTelefonoWhatsApp(
    perfilEstudio?.whatsapp ||
      perfilEstudio?.telefono ||
      catalogo.condicionesGenerales.whatsappPublico ||
      '',
  );
  const crearEnlaceWhatsApp = (mensaje: string) =>
    waNumero
      ? `https://wa.me/${waNumero}?text=${encodeURIComponent(mensaje)}`
      : '#';

  const abrirConsultaConTema = (tema: string) => {
    setEnviado(false);
    setError(null);
    setInteres(`Me interesa: ${tema}. `);
    setFormularioAbierto(true);
  };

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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: nombreLimpio,
          correo: correoLimpio,
          interes: interesLimpio,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as { error?: string };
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

  const renderTarjetaServicio = (
    item: ServicioEstudioItem,
    mostrarImagenEnTarjeta = true,
  ) => (
    <article
      key={item.id}
      className={`dinky-paper-inset p-4 sm:p-5 rounded-[6px] space-y-3 flex flex-col justify-between ${
        item.destacado ? 'border-[#9E2A2B]/45 bg-[#FFFDF8]' : ''
      }`}
    >
      <div className="space-y-3">
        {mostrarImagenEnTarjeta && item.imagenUrl && (
          <div className="overflow-hidden rounded-[5px] border border-[#8C6D46]/40 bg-[#141517] shadow-[0_6px_16px_rgba(24,24,24,0.16)]">
            <img
              src={item.imagenUrl}
              alt={item.titulo}
              className="w-full max-h-[340px] object-contain mx-auto block bg-[#141517]"
            />
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
          <div className="min-w-0">
            {item.codigo && (
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#8C6D46] font-semibold">
                {item.codigo}
              </div>
            )}
            <h3 className="font-heading text-base sm:text-lg uppercase tracking-wide font-bold text-[#181818] leading-snug">
              {item.titulo}
            </h3>
            {item.subtitulo && (
              <p className="text-[11px] sm:text-xs font-medium text-[#55534D]">
                {item.subtitulo}
              </p>
            )}
          </div>
          {item.precioEtiqueta && (() => {
            const eqBs = formatearEquivalenteBsEtiqueta(
              item.precioEtiqueta,
              item.precioUsd,
              tasaBcv,
            );
            return (
              <div className="flex flex-col items-start sm:items-end gap-0.5 sm:shrink-0 max-w-full">
                <span className="px-2.5 py-1 rounded-[4px] bg-[#181818] text-[#D4A373] font-display text-xs sm:text-sm font-bold break-words max-w-full">
                  {item.precioEtiqueta}
                </span>
                {eqBs && (
                  <span className="text-[10px] font-mono text-[#55534D] tabular-nums">
                    {eqBs}
                  </span>
                )}
              </div>
            );
          })()}
        </div>

        {item.explicacionCliente && (
          <p className="text-xs sm:text-sm text-[#181818] leading-relaxed">
            {item.explicacionCliente}
          </p>
        )}

        {item.incluyeCliente.length > 0 && (
          <ul className="space-y-1 text-xs text-[#2B2926] pt-1">
            {item.incluyeCliente.map((linea, idx) => (
              <li key={`${item.id}-inc-${idx}`} className="flex items-start gap-2 leading-relaxed">
                <span className="text-[#9E2A2B] select-none shrink-0" aria-hidden="true">
                  ✦
                </span>
                <span>{linea}</span>
              </li>
            ))}
          </ul>
        )}

        {item.variables.length > 0 && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t border-[#181818]/12 text-[11px]">
            {item.variables.map((v, idx) => (
              <div
                key={`${item.id}-${v.clave}-${idx}`}
                className="bg-white/65 border border-[#181818]/10 rounded-[3px] px-2.5 py-1.5"
              >
                <dt className="font-mono uppercase text-[9px] text-[#6E6B64]">
                  {v.etiqueta}
                </dt>
                <dd className="text-[#181818] font-medium leading-snug">
                  {anotarMontosUsdConBs(v.valor, tasaBcv)}
                </dd>
              </div>
            ))}
          </dl>
        )}

        {item.condicionesCliente && (
          <p className="text-[11px] text-[#55534D] leading-relaxed pt-2 border-t border-[#181818]/12">
            {item.condicionesCliente}
          </p>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 pt-2">
        {waNumero && item.mensajeWhatsApp && (
          <a
            href={crearEnlaceWhatsApp(
              `Hola! Vengo desde la web de ${nombreEstudio}. ${item.mensajeWhatsApp}`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 sm:py-1.5 bg-[#2F5E3B] hover:bg-[#244A2E] text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors text-center"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Escribir por WhatsApp
          </a>
        )}
        <button
          type="button"
          onClick={() => abrirConsultaConTema(item.titulo)}
          className="px-3 py-2 sm:py-1.5 border border-[#181818]/25 bg-white hover:border-[#9E2A2B] hover:text-[#9E2A2B] text-[#181818] text-xs font-medium rounded-[4px] transition-colors text-center"
        >
          Consultar aquí
        </button>
      </div>
    </article>
  );

  const flyerPrincipalPromo = promociones.find((s) => Boolean(s.imagenUrl));
  const flyerPromoUrl = flyerPrincipalPromo?.imagenUrl ?? '';

  const metadataContacto = [
    catalogo.condicionesGenerales.whatsappPublico,
    catalogo.condicionesGenerales.instagramPublico,
    catalogo.condicionesGenerales.autorHandle
      ? `Por ${catalogo.condicionesGenerales.autorHandle}`
      : '',
    catalogo.condicionesGenerales.ciudad,
  ]
    .map((p) => p.trim())
    .filter(Boolean)
    .join(' · ');

  return (
    <section className="space-y-6">
      <div className="dinky-paper-sheet p-4 sm:p-8 space-y-6">
        <BinderClip align="right" />

        <div className="border-b border-[#181818]/18 pb-4 space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-heading uppercase tracking-wider text-[#9E2A2B] font-semibold">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Modalidades, promociones y convocatorias
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide uppercase text-[#181818]">
            Servicios y promociones
          </h1>
          <p className="text-xs sm:text-sm text-[#55534D]">
            Toda la información clara antes de agendar: qué incluye cada modalidad, condiciones y variables vigentes.
          </p>
        </div>

        {serviciosActivos.length === 0 && (
          <div className="dinky-paper-inset p-6 text-center text-sm text-[#55534D] rounded-[4px]">
            En este momento no hay promociones o convocatorias activas. Puedes dejarnos una consulta aquí abajo.
          </div>
        )}

        {/* Bloque 1: Promociones activas */}
        {promociones.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-5 items-start">
              {flyerPromoUrl && (
                <div className="w-full md:w-[230px] shrink-0 overflow-hidden rounded-[6px] border border-[#8C6D46]/45 bg-[#141517] shadow-[0_10px_24px_rgba(24,24,24,0.22)]">
                  <img
                    src={flyerPromoUrl}
                    alt={flyerPrincipalPromo?.titulo || 'Flyer promocional'}
                    className="w-full h-auto block object-cover"
                  />
                </div>
              )}
              <div className="flex-1 space-y-3 min-w-0">
                <h2 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-[#181818]">
                  Promociones activas
                </h2>
                {catalogo.condicionesGenerales.notaGarantia && (
                  <p className="text-xs sm:text-sm text-[#55534D] leading-relaxed">
                    {catalogo.condicionesGenerales.notaGarantia}
                  </p>
                )}
                <div className="grid grid-cols-1 gap-3">
                  {promociones.map((item) =>
                    renderTarjetaServicio(
                      item,
                      Boolean(item.imagenUrl && item.id !== flyerPrincipalPromo?.id),
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bloque 2: Convocatorias de lienzo */}
        {lienzos.length > 0 && (
          <div className="pt-5 border-t border-[#181818]/15 space-y-4">
            <h2 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-[#181818]">
              Convocatorias de lienzo
            </h2>
            <div className="space-y-4">
              {lienzos.map((item) => (
                <div
                  key={item.id}
                  className={
                    item.imagenUrl
                      ? 'flex flex-col md:flex-row gap-5 items-start'
                      : ''
                  }
                >
                  {item.imagenUrl && (
                    <div className="w-full md:w-[230px] shrink-0 overflow-hidden rounded-[6px] border border-[#8C6D46]/45 bg-[#141517] shadow-[0_10px_24px_rgba(24,24,24,0.22)]">
                      <img
                        src={item.imagenUrl}
                        alt={item.titulo}
                        className="w-full h-auto block object-cover"
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    {renderTarjetaServicio(item, false)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bloque 3: Beneficios y piezas personalizadas */}
        {otrosServicios.length > 0 && (
          <div className="pt-5 border-t border-[#181818]/15 space-y-4">
            <h2 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-[#181818]">
              Beneficios y piezas personalizadas
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {otrosServicios.map((item) => renderTarjetaServicio(item, true))}
            </div>
          </div>
        )}

        {/* Aviso legal/moneda, tasa BCV unificada y contacto configurable */}
        {(tasaBcv > 0 || catalogo.condicionesGenerales.notaPreciosBcv || metadataContacto) && (
          <div className="pt-4 border-t border-[#181818]/15 text-[11px] sm:text-xs text-[#55534D] space-y-1">
            {tasaBcv > 0 && (
              <p className="font-mono text-[11px] font-semibold text-[#181818]">
                Tasa BCV vigente: {formatearTasaBcv(tasaBcv)} (cálculo automático en Bs)
              </p>
            )}
            {catalogo.condicionesGenerales.notaPreciosBcv && (
              <p className="font-medium text-[#3B3935]">
                {catalogo.condicionesGenerales.notaPreciosBcv}
              </p>
            )}
            {metadataContacto && (
              <p className="font-mono text-[10px] sm:text-[11px]">
                {metadataContacto}
              </p>
            )}
          </div>
        )}

        {/* Formulario de consulta directa */}
        <div className="pt-4 border-t border-[#181818]/18 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-sm text-[#55534D]">
              ¿Tienes dudas sobre alguna modalidad, promoción o quieres enviar una propuesta?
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
                  placeholder="Cuéntanos qué modalidad o promoción te interesa, tu idea y cualquier pregunta."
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
      </div>
    </section>
  );
};
