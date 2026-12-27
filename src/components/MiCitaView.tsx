import React, { useCallback, useEffect, useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Mail,
  MessageCircle,
  Search,
  XCircle,
} from 'lucide-react';
import {
  consultarCitaPublica,
  evaluarRegla48Horas,
  obtenerFechaMinimaReagendado,
  obtenerPerfilEstudio,
  reagendarCitaPublica,
} from '../services/dinkyDb';
import {
  BLUEPRINT_LIMITS,
  type CitaPublica,
  PERFIL_ESTUDIO_INICIAL,
  type PerfilEstudio,
  RESUMEN_CONDICIONES_REAGENDADO_TEXTO,
} from '../types/dinky';
import { BinderClip, DinkyMotionButton, EstadoMetalBadge } from './DinkyMotifs';

interface MiCitaViewProps {
  sesionIdInicial?: string;
  codigoInicial?: string;
}

const MENSAJE_NO_ENCONTRADA =
  'No encontramos una cita con esos datos. Verifica tu ID de sesión y tu código de cita.';

export const MiCitaView: React.FC<MiCitaViewProps> = ({
  sesionIdInicial = '',
  codigoInicial = '',
}) => {
  const [sesionId, setSesionId] = useState(sesionIdInicial);
  const [codigoCita, setCodigoCita] = useState(codigoInicial);
  const [buscando, setBuscando] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState<string | null>(null);
  const [noEncontrada, setNoEncontrada] = useState(false);
  const [cita, setCita] = useState<CitaPublica | null>(null);

  const [modoReagendar, setModoReagendar] = useState(false);
  const [nuevaFecha, setNuevaFecha] = useState('');
  const [procesandoAccion, setProcesandoAccion] = useState(false);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);

  const [modalCancelarAbierto, setModalCancelarAbierto] = useState(false);
  const [cancelacionConfirmada, setCancelacionConfirmada] = useState(false);
  const [perfilEstudio, setPerfilEstudio] = useState<PerfilEstudio>(
    PERFIL_ESTUDIO_INICIAL,
  );

  const formatearError = (err: unknown, fallback: string): string => {
    if (err instanceof Error) {
      if (err.message.startsWith('{')) {
        return fallback;
      }
      if (
        err.message.includes('Missing or insufficient permissions') ||
        err.message.includes('permission-denied')
      ) {
        return 'Esta cita requiere revisión del estudio. Contacta al estudio para reagendar.';
      }
      return err.message;
    }
    return fallback;
  };

  const ejecutarConsulta = useCallback(
    async (sesionIdRaw: string, codigoRaw: string) => {
      setErrorBusqueda(null);
      setNoEncontrada(false);
      setMensajeExito(null);
      setErrorAccion(null);
      setModoReagendar(false);
      setModalCancelarAbierto(false);
      setCancelacionConfirmada(false);

      const sesionIdLimpio = sesionIdRaw.trim().toUpperCase();
      const codigoLimpio = codigoRaw.trim().toUpperCase();

      if (
        !sesionIdLimpio ||
        sesionIdLimpio.length > BLUEPRINT_LIMITS.sesion.ID_sesion ||
        !BLUEPRINT_LIMITS.ID_PATTERN.test(sesionIdLimpio)
      ) {
        setErrorBusqueda('Ingresa un ID de sesión válido (ej. SES-0001).');
        return;
      }
      if (!/^[A-Z0-9]{6}$/.test(codigoLimpio)) {
        setErrorBusqueda(
          'Ingresa tu código de cita de 6 caracteres (mayúsculas y números).',
        );
        return;
      }

      setBuscando(true);
      try {
        const encontrada = await consultarCitaPublica(sesionIdLimpio, codigoLimpio);
        if (!encontrada) {
          setCita(null);
          setNoEncontrada(true);
          return;
        }
        setCita(encontrada);
      } catch (err) {
        setCita(null);
        setErrorBusqueda(
          formatearError(err, 'No pudimos consultar tu cita. Intenta de nuevo.'),
        );
      } finally {
        setBuscando(false);
      }
    },
    [],
  );

  useEffect(() => {
    const s = sesionIdInicial.trim().toUpperCase();
    const c = codigoInicial.trim().toUpperCase();
    if (!s && !c) return;
    setSesionId(s);
    setCodigoCita(c);
    if (s && /^[A-Z0-9]{6}$/.test(c)) {
      void ejecutarConsulta(s, c);
    }
  }, [sesionIdInicial, codigoInicial, ejecutarConsulta]);

  useEffect(() => {
    let cancelado = false;
    void obtenerPerfilEstudio().then((perfil) => {
      if (!cancelado) setPerfilEstudio(perfil);
    });
    return () => {
      cancelado = true;
    };
  }, []);

  const handleBuscar = async (e: React.FormEvent) => {
    e.preventDefault();
    await ejecutarConsulta(sesionId, codigoCita);
  };

  const handleConfirmarReagendado = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cita) return;
    setErrorAccion(null);
    setMensajeExito(null);

    if (!nuevaFecha) {
      setErrorAccion('Selecciona una fecha nueva para reagendar.');
      return;
    }

    setProcesandoAccion(true);
    try {
      const actualizada = await reagendarCitaPublica(
        cita.Sesion_ID,
        cita.Codigo_cita,
        nuevaFecha,
      );
      setCita(actualizada);
      setModoReagendar(false);
      setNuevaFecha('');
      setMensajeExito(
        `Tu cita fue reagendada correctamente para el ${actualizada.Fecha_sesión}.`,
      );
    } catch (err) {
      setErrorAccion(
        formatearError(err, 'No pudimos reagendar tu cita. Intenta de nuevo.'),
      );
    } finally {
      setProcesandoAccion(false);
    }
  };

  const regla48 = cita ? evaluarRegla48Horas(cita.Fecha_sesión) : null;
  const citaActiva =
    cita !== null &&
    (cita.Estado === 'Pendiente' || cita.Estado === 'Confirmada');
  const tieneArquetipoCalculado = Boolean(
    cita?.Arquetipo && cita.Arquetipo !== 'No definido',
  );
  const fechaMinima = obtenerFechaMinimaReagendado();

  const whatsappLimpio = (perfilEstudio.whatsapp || perfilEstudio.telefono || '').replace(
    /[^\d]/g,
    '',
  );
  const textoCancelacion = cita
    ? `Hola ${BRAND_CONFIG.nombreCorto}, deseo solicitar la cancelación de mi cita ${cita.Sesion_ID} (código ${cita.Codigo_cita}, fecha ${cita.Fecha_sesión || 'por coordinar'}).`
    : '';
  const urlWhatsappCancelar = whatsappLimpio
    ? `https://wa.me/${whatsappLimpio}?text=${encodeURIComponent(textoCancelacion)}`
    : null;
  const correoEstudio = (perfilEstudio.correo || 'IbrahimGomez13@gmail.com').trim();
  const urlMailtoCancelar = cita
    ? `mailto:${encodeURIComponent(correoEstudio)}?subject=${encodeURIComponent(`Solicitud de cancelación — ${cita.Sesion_ID}`)}&body=${encodeURIComponent(textoCancelacion)}`
    : null;

  return (
    <section className="dinky-paper-sheet p-4 sm:p-8 space-y-5 sm:space-y-6">
      <BinderClip align="right" />

      <div className="border-b border-[#181818]/18 pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide uppercase text-[#181818]">
          Mi cita — Consultar o reagendar
        </h1>
        <p className="text-sm text-[#55534D] mt-1">
          Ingresa el ID de tu sesión y tu código de cita de 6 caracteres para ver tu sesión o cambiar la fecha.
        </p>
      </div>

      <form onSubmit={handleBuscar} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="mi-cita-sesion-id"
              className="block text-sm font-medium text-[#181818] mb-1.5"
            >
              ID de la sesión *
            </label>
            <input
              id="mi-cita-sesion-id"
              type="text"
              required
              value={sesionId}
              onChange={(e) => setSesionId(e.target.value.toUpperCase())}
              placeholder="Ej. SES-0001"
              className="dinky-input-paper w-full px-3.5 py-2.5 text-sm font-mono uppercase"
            />
            <p className="text-xs text-[#55534D] mt-1.5 leading-relaxed">
              Lo encuentras en tu pantalla de confirmación. Si no lo tienes, busca tu confirmación o contacta al estudio.
            </p>
          </div>

          <div>
            <label
              htmlFor="mi-cita-codigo"
              className="block text-sm font-medium text-[#181818] mb-1.5"
            >
              Código de cita *
            </label>
            <input
              id="mi-cita-codigo"
              type="text"
              required
              maxLength={6}
              value={codigoCita}
              onChange={(e) => setCodigoCita(e.target.value.toUpperCase())}
              placeholder="Ej. A7K9P2"
              className="dinky-input-paper w-full px-3.5 py-2.5 text-sm font-mono uppercase tracking-wider"
            />
            <p className="text-xs text-[#55534D] mt-1.5 leading-relaxed">
              Código único de 6 caracteres (mayúsculas y números).
            </p>
          </div>
        </div>

        {errorBusqueda && (
          <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
            {errorBusqueda}
          </div>
        )}

        <div className="flex justify-end">
          <DinkyMotionButton
            type="submit"
            disabled={buscando}
            className="px-5 py-2.5 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#2A2C30] disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            {buscando ? 'Buscando...' : 'Buscar mi cita'}
          </DinkyMotionButton>
        </div>
      </form>

      {noEncontrada && (
        <div
          role="status"
          className="dinky-paper-inset p-5 text-sm text-[#181818] space-y-1.5"
        >
          <p className="font-medium">{MENSAJE_NO_ENCONTRADA}</p>
          <p className="text-xs text-[#55534D]">
            Solo se muestran citas activas (Pendiente o Confirmada). Si necesitas ayuda, comunícate directamente con el estudio.
          </p>
        </div>
      )}

      {cita && (
        <div className="dinky-paper-inset p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#181818]/15 pb-4">
            <div>
              <div className="text-xs text-[#55534D] font-mono tabular-nums">
                {cita.Sesion_ID} · Código: {cita.Codigo_cita}
              </div>
              <h2 className="font-heading text-lg uppercase tracking-wide text-[#181818] mt-0.5">
                Detalles de tu cita
              </h2>
            </div>
            <EstadoMetalBadge estado={cita.Estado} />
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="bg-white/75 border border-[#181818]/15 rounded-[4px] p-3.5">
              <dt className="text-xs text-[#55534D]">Fecha de la cita</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#181818] mt-1">
                {cita.Fecha_sesión || 'Por coordinar'}
              </dd>
            </div>

            <div className="bg-white/75 border border-[#181818]/15 rounded-[4px] p-3.5">
              <dt className="text-xs text-[#55534D]">Zona del cuerpo</dt>
              <dd className="font-medium text-[#181818] mt-1">
                {cita.Zona || 'Por definir'}
              </dd>
            </div>

            {tieneArquetipoCalculado && (
              <div className="bg-white/75 border border-[#181818]/15 rounded-[4px] p-3.5">
                <dt className="text-xs text-[#55534D]">Arquetipo</dt>
                <dd className="font-display font-bold uppercase text-[#9E2A2B] mt-1">
                  {cita.Arquetipo}
                </dd>
              </div>
            )}

            <div className="bg-white/75 border border-[#181818]/15 rounded-[4px] p-3.5">
              <dt className="text-xs text-[#55534D]">Estado de la sesión</dt>
              <dd className="mt-1.5">
                <EstadoMetalBadge estado={cita.Estado} />
              </dd>
            </div>
          </dl>

          {mensajeExito && (
            <div
              role="status"
              className="p-3.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-[4px] text-xs text-[#166534] flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {errorAccion && (
            <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
              {errorAccion}
            </div>
          )}

          {citaActiva && (
            <div className="space-y-4 pt-2 border-t border-[#181818]/15">
              {regla48 && !regla48.puedeReagendar && (
                <div
                  role="status"
                  className="p-3.5 bg-[#FFFBEB] border border-[#F59E0B] rounded-[4px] text-xs text-[#92400E] flex items-start gap-2.5"
                >
                  <AlertTriangle
                    className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]"
                    aria-hidden="true"
                  />
                  <span>
                    {regla48.motivoBloqueo ||
                      'No puedes reagendar con menos de 48 horas. Contacta al estudio.'}
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <DinkyMotionButton
                    type="button"
                    disabled={!regla48?.puedeReagendar || procesandoAccion}
                    onClick={() => {
                      setErrorAccion(null);
                      setMensajeExito(null);
                      setNuevaFecha('');
                      setModoReagendar((prev) => !prev);
                    }}
                    className="px-4 py-2.5 bg-[#181818] text-[#F5F5F3] text-xs font-medium rounded-[4px] hover:bg-[#2A2C30] disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    Reagendar
                  </DinkyMotionButton>

                  <DinkyMotionButton
                    type="button"
                    disabled={procesandoAccion}
                    onClick={() => {
                      setCancelacionConfirmada(false);
                      setModalCancelarAbierto(true);
                    }}
                    className="px-4 py-2.5 border border-[#181818]/25 bg-white/80 hover:border-[#9E2A2B] text-xs font-medium text-[#55534D] hover:text-[#9E2A2B] rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    Cancelar cita
                  </DinkyMotionButton>
                </div>

                <span className="text-xs text-[#55534D]">
                  Para modificar otros datos de tu cita, contacta directamente al estudio.
                </span>
              </div>

              {modoReagendar && regla48?.puedeReagendar && (
                <form
                  onSubmit={handleConfirmarReagendado}
                  className="p-4 bg-white/80 border border-[#181818]/18 rounded-[4px] space-y-3"
                >
                  <div>
                    <label
                      htmlFor="nueva-fecha-cita"
                      className="block text-xs font-medium text-[#181818] mb-1.5"
                    >
                      Nueva fecha de la cita *
                    </label>
                    <input
                      id="nueva-fecha-cita"
                      type="date"
                      required
                      min={fechaMinima}
                      value={nuevaFecha}
                      onChange={(e) => setNuevaFecha(e.target.value)}
                      className="dinky-input-paper w-full sm:w-64 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div className="p-3.5 bg-[#F4F1EA] border border-[#181818]/15 rounded-[4px] space-y-1.5">
                    <div className="text-xs font-semibold text-[#181818]">
                      Condiciones de reagendado
                    </div>
                    <p className="text-xs text-[#55534D] leading-relaxed whitespace-pre-line">
                      {RESUMEN_CONDICIONES_REAGENDADO_TEXTO}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <DinkyMotionButton
                      type="submit"
                      disabled={procesandoAccion}
                      className="px-4 py-2 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      {procesandoAccion
                        ? 'Guardando...'
                        : 'Confirmar reagendado'}
                    </DinkyMotionButton>
                    <DinkyMotionButton
                      type="button"
                      disabled={procesandoAccion}
                      onClick={() => setModoReagendar(false)}
                      className="px-3.5 py-2 border border-[#181818]/20 text-xs font-medium text-[#55534D] hover:text-[#181818] rounded-[4px] whitespace-nowrap"
                    >
                      Cancelar
                    </DinkyMotionButton>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      {modalCancelarAbierto && cita && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancelar-cita-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
        >
          <div className="dinky-paper-sheet max-w-md w-full p-6 space-y-4">
            <h2
              id="cancelar-cita-titulo"
              className="font-heading text-base uppercase tracking-wide font-semibold text-[#181818]"
            >
              ¿Deseas cancelar tu cita?
            </h2>

            {!cancelacionConfirmada ? (
              <>
                <div className="text-xs text-[#55534D] leading-relaxed space-y-2">
                  <p>
                    Al cancelar, el <strong className="text-[#181818]">30% de reserva de espacio</strong> no es reembolsable ni transferible, y el <strong className="text-[#181818]">20% de material</strong> queda a tu favor durante 45 días para una nueva cita.
                  </p>
                  <p>
                    Por seguridad, el estado de la cita solo puede ser actualizado por el tatuador. Confirma aquí para ver el canal directo y enviar tu solicitud de cancelación con tu ID{' '}
                    <span className="font-mono text-[#181818]">{cita.Sesion_ID}</span>.
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#181818]/15">
                  <DinkyMotionButton
                    type="button"
                    onClick={() => setModalCancelarAbierto(false)}
                    className="px-4 py-2 border border-[#181818]/20 bg-white/80 text-xs font-medium text-[#181818] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                  >
                    Volver
                  </DinkyMotionButton>
                  <DinkyMotionButton
                    type="button"
                    onClick={() => setCancelacionConfirmada(true)}
                    className="px-4 py-2 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap"
                  >
                    Confirmar solicitud
                  </DinkyMotionButton>
                </div>
              </>
            ) : (
              <>
                <p className="text-xs text-[#55534D] leading-relaxed">
                  Envía tu solicitud al estudio indicando tu ID{' '}
                  <strong className="font-mono text-[#181818]">{cita.Sesion_ID}</strong> y código{' '}
                  <strong className="font-mono text-[#181818]">{cita.Codigo_cita}</strong> para cerrar la cancelación y registrar tu saldo a favor:
                </p>
                <div className="flex flex-wrap gap-2">
                  {urlWhatsappCancelar && (
                    <a
                      href={urlWhatsappCancelar}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-[#181818] hover:bg-[#2A2C30] text-[#F5F5F3] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      Enviar por WhatsApp
                    </a>
                  )}
                  {urlMailtoCancelar && (
                    <a
                      href={urlMailtoCancelar}
                      className="px-4 py-2 border border-[#181818]/20 bg-white/80 hover:bg-white text-[#181818] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      Enviar por correo
                    </a>
                  )}
                </div>
                <div className="flex justify-end pt-2 border-t border-[#181818]/15">
                  <DinkyMotionButton
                    type="button"
                    onClick={() => setModalCancelarAbierto(false)}
                    className="px-4 py-2 border border-[#181818]/20 bg-white/80 text-xs font-medium text-[#181818] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                  >
                    Cerrar
                  </DinkyMotionButton>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
