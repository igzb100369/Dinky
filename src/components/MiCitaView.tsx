import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Search,
} from 'lucide-react';
import {
  consultarCitaPublica,
  evaluarRegla48Horas,
  obtenerFechaMinimaReagendado,
  reagendarCitaPublica,
} from '../services/dinkyDb';
import {
  type CitaPublica,
  RESUMEN_CONDICIONES_REAGENDADO_TEXTO,
} from '../types/dinky';

interface MiCitaViewProps {
  sesionIdInicial?: string;
  codigoInicial?: string;
}

const MENSAJE_NO_ENCONTRADA =
  'No encontramos una cita activa con ese ID de sesión y código. Verifica tus datos o contacta al estudio.';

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

  const formatearError = (err: unknown, fallback: string): string => {
    if (err instanceof Error) {
      if (err.message.startsWith('{')) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          return parsed.error || fallback;
        } catch {
          return err.message;
        }
      }
      return err.message;
    }
    return fallback;
  };

  const handleBuscar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBusqueda(null);
    setNoEncontrada(false);
    setMensajeExito(null);
    setErrorAccion(null);
    setModoReagendar(false);

    const sesionIdLimpio = sesionId.trim().toUpperCase();
    const codigoLimpio = codigoCita.trim().toUpperCase();

    if (!/^SES-\d{4,}$/.test(sesionIdLimpio)) {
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

  return (
    <section className="bg-white border border-[#E5E3DD] rounded-xl p-6 sm:p-8 space-y-6">
      <div className="border-b border-[#E5E3DD] pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-[#141413]">
          Mi cita — Consultar o reagendar
        </h1>
        <p className="text-sm text-[#5C5B57] mt-1">
          Ingresa el ID de tu sesión y tu código de cita de 6 caracteres para ver tu sesión o cambiar la fecha.
        </p>
      </div>

      <form onSubmit={handleBuscar} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="mi-cita-sesion-id"
              className="block text-sm font-medium text-[#141413] mb-1.5"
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
              className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono uppercase focus:outline-none focus:border-[#141413]"
            />
            <p className="text-xs text-[#5C5B57] mt-1.5 leading-relaxed">
              Lo encuentras en tu pantalla de confirmación. Si no lo tienes, busca tu confirmación o contacta al estudio.
            </p>
          </div>

          <div>
            <label
              htmlFor="mi-cita-codigo"
              className="block text-sm font-medium text-[#141413] mb-1.5"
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
              className="w-full px-3.5 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono uppercase tracking-wider focus:outline-none focus:border-[#141413]"
            />
            <p className="text-xs text-[#5C5B57] mt-1.5 leading-relaxed">
              Código único de 6 caracteres (mayúsculas y números).
            </p>
          </div>
        </div>

        {errorBusqueda && (
          <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
            {errorBusqueda}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={buscando}
            className="px-5 py-2.5 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            {buscando ? 'Buscando...' : 'Buscar mi cita'}
          </button>
        </div>
      </form>

      {noEncontrada && (
        <div
          role="status"
          className="p-5 bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl text-sm text-[#141413] space-y-1.5"
        >
          <p className="font-medium">{MENSAJE_NO_ENCONTRADA}</p>
          <p className="text-xs text-[#5C5B57]">
            Solo se muestran citas activas (Pendiente o Confirmada). Si necesitas ayuda, comunícate directamente con el estudio.
          </p>
        </div>
      )}

      {cita && (
        <div className="border border-[#E5E3DD] bg-[#FAF9F6] rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#E5E3DD] pb-4">
            <div>
              <div className="text-xs text-[#5C5B57] font-mono tabular-nums">
                {cita.Sesion_ID} · Código: {cita.Codigo_cita}
              </div>
              <h2 className="text-lg font-semibold text-[#141413] mt-0.5">
                Detalles de tu cita
              </h2>
            </div>
            <span
              className={`px-3 py-1 border rounded-md text-xs font-semibold self-start sm:self-auto ${
                cita.Estado === 'Confirmada'
                  ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                  : 'bg-white border-[#E5E3DD] text-[#141413]'
              }`}
            >
              {cita.Estado}
            </span>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="bg-white border border-[#E5E3DD] rounded-lg p-3.5">
              <dt className="text-xs text-[#5C5B57]">Fecha de la cita</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#141413] mt-1">
                {cita.Fecha_sesión || 'Por coordinar'}
              </dd>
            </div>

            <div className="bg-white border border-[#E5E3DD] rounded-lg p-3.5">
              <dt className="text-xs text-[#5C5B57]">Zona del cuerpo</dt>
              <dd className="font-medium text-[#141413] mt-1">
                {cita.Zona || 'Por definir'}
              </dd>
            </div>

            {tieneArquetipoCalculado && (
              <div className="bg-white border border-[#E5E3DD] rounded-lg p-3.5">
                <dt className="text-xs text-[#5C5B57]">Arquetipo</dt>
                <dd className="font-semibold text-[#9E2A2B] mt-1">
                  {cita.Arquetipo}
                </dd>
              </div>
            )}

            <div className="bg-white border border-[#E5E3DD] rounded-lg p-3.5">
              <dt className="text-xs text-[#5C5B57]">Estado de la sesión</dt>
              <dd className="font-medium text-[#141413] mt-1">{cita.Estado}</dd>
            </div>
          </dl>

          {mensajeExito && (
            <div
              role="status"
              className="p-3.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg text-xs text-[#166534] flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {errorAccion && (
            <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
              {errorAccion}
            </div>
          )}

          {citaActiva && (
            <div className="space-y-4 pt-2 border-t border-[#E5E3DD]">
              {regla48 && !regla48.puedeReagendar && (
                <div
                  role="status"
                  className="p-3.5 bg-[#FFFBEB] border border-[#F59E0B] rounded-lg text-xs text-[#92400E] flex items-start gap-2.5"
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
                <button
                  type="button"
                  disabled={!regla48?.puedeReagendar || procesandoAccion}
                  onClick={() => {
                    setErrorAccion(null);
                    setMensajeExito(null);
                    setNuevaFecha('');
                    setModoReagendar((prev) => !prev);
                  }}
                  className="px-4 py-2.5 bg-[#141413] text-white text-xs font-medium rounded-lg hover:bg-[#2B2B29] disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  Reagendar
                </button>

                <span className="text-xs text-[#5C5B57]">
                  Para cancelar o modificar otros datos de tu cita, contacta directamente al estudio.
                </span>
              </div>

              {modoReagendar && regla48?.puedeReagendar && (
                <form
                  onSubmit={handleConfirmarReagendado}
                  className="p-4 bg-white border border-[#E5E3DD] rounded-xl space-y-3"
                >
                  <div>
                    <label
                      htmlFor="nueva-fecha-cita"
                      className="block text-xs font-medium text-[#141413] mb-1.5"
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
                      className="w-full sm:w-64 px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                  <div className="p-3.5 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg space-y-1.5">
                    <div className="text-xs font-semibold text-[#141413]">
                      Condiciones de reagendado
                    </div>
                    <p className="text-xs text-[#5C5B57] leading-relaxed whitespace-pre-line">
                      {RESUMEN_CONDICIONES_REAGENDADO_TEXTO}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="submit"
                      disabled={procesandoAccion}
                      className="px-4 py-2 bg-[#9E2A2B] hover:bg-[#822223] text-white text-xs font-semibold rounded-lg disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      {procesandoAccion
                        ? 'Guardando...'
                        : 'Confirmar reagendado'}
                    </button>
                    <button
                      type="button"
                      disabled={procesandoAccion}
                      onClick={() => setModoReagendar(false)}
                      className="px-3.5 py-2 border border-[#E5E3DD] text-xs font-medium text-[#5C5B57] hover:text-[#141413] rounded-lg whitespace-nowrap"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
