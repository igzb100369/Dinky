import React, { useEffect, useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';
import { ArrowRight, CheckCircle2, Coins, Heart, Save, Store } from 'lucide-react';
import { guardarPerfilEstudio, obtenerHorarioArtista } from '../services/dinkyDb';
import {
  type HorarioArtista,
  PERFIL_ESTUDIO_INICIAL,
  PerfilEstudio,
} from '../types/dinky';
import { formatearDiasCompacto } from './HorarioSelectorGrid';
import { horarioPorDefecto } from '../utils/monitoreoOrigen';
import { construirLineasSelloEstudio } from '../utils/perfilEstudioHelpers';
import {
  obtenerMensajeCargaAleatorio,
  TONO_DINKY,
} from '../utils/personalidadDinky';
import {
  CODIGO_PAIS_POR_DEFECTO,
  formatearTelefono,
  validarTelefonoOpcional,
} from '../utils/telefono';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';
import { InvitacionQrCard } from './InvitacionQrCard';
import { RelojVisualCompacto } from './RelojVisualCompacto';
import { SeguridadEstudioCard } from './SeguridadEstudioCard';
import { TelefonoInput } from './TelefonoInput';
import { LanguageSelector, RegionalLocaleSelector } from './LanguageSelector';
import { useTranslation } from '../i18n';

interface PerfilEstudioViewProps {
  perfilActual: PerfilEstudio;
  cargando: boolean;
  onPerfilGuardado: (perfil: PerfilEstudio) => void;
  codigoPais?: string;
  artistaUid?: string;
  onIrAHoy?: () => void;
}

export const PerfilEstudioView: React.FC<PerfilEstudioViewProps> = ({
  perfilActual,
  cargando,
  onPerfilGuardado,
  codigoPais = CODIGO_PAIS_POR_DEFECTO,
  artistaUid = '',
  onIrAHoy,
}) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<PerfilEstudio>(
    perfilActual ?? PERFIL_ESTUDIO_INICIAL,
  );
  const [horarioUnico, setHorarioUnico] = useState<HorarioArtista | null>(null);

  useEffect(() => {
    if (!artistaUid) return;
    void obtenerHorarioArtista(artistaUid)
      .then((h) => setHorarioUnico(h ?? horarioPorDefecto(artistaUid)))
      .catch(() => setHorarioUnico(horarioPorDefecto(artistaUid)));
  }, [artistaUid]);
  const [guardando, setGuardando] = useState(false);
  const [guardadoOk, setGuardadoOk] = useState(false);
  const [avisoPersistencia, setAvisoPersistencia] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setForm(perfilActual ?? PERFIL_ESTUDIO_INICIAL);
  }, [perfilActual]);

  const selloPreview = construirLineasSelloEstudio({
    ...form,
    telefono: formatearTelefono(form.telefono, codigoPais),
    whatsapp: formatearTelefono(form.whatsapp, codigoPais),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setGuardadoOk(false);
    setAvisoPersistencia(null);

    if (!form.nombreTatuador.trim()) {
      setError('El nombre del tatuador es obligatorio.');
      return;
    }

    const telCheck = validarTelefonoOpcional(form.telefono, codigoPais);
    if (!telCheck.valido) {
      setError(telCheck.error ?? 'Número de teléfono inválido.');
      return;
    }
    const waCheck = validarTelefonoOpcional(form.whatsapp, codigoPais);
    if (!waCheck.valido) {
      setError(waCheck.error ?? 'Número de WhatsApp inválido.');
      return;
    }

    const paypalTrim = (form.paypalUrl ?? '').trim();
    if (paypalTrim && !/^https?:\/\/[^\s]+$/i.test(paypalTrim)) {
      setError('El enlace de PayPal debe comenzar por https:// (o déjalo vacío).');
      return;
    }
    const binanceTrim = (form.binanceUrl ?? '').trim();
    if (binanceTrim && !/^https?:\/\/[^\s]+$/i.test(binanceTrim)) {
      setError('El enlace de Binance Pay debe comenzar por https:// (o déjalo vacío).');
      return;
    }

    setGuardando(true);
    try {
      const horarioResumen = horarioUnico
        ? `${formatearDiasCompacto(horarioUnico.Dias_activos)} · ${horarioUnico.Hora_inicio}–${horarioUnico.Hora_fin}`
        : form.horarios;
      const res = await guardarPerfilEstudio({
        ...form,
        horarios: horarioResumen,
        telefono: telCheck.valor,
        whatsapp: waCheck.valor,
        donacionesActivas: form.donacionesActivas !== false,
        paypalUrl: paypalTrim,
        binanceUrl: binanceTrim,
        donacionesNota: (form.donacionesNota ?? '').trim(),
      });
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
      <div className="dinky-paper-sheet p-10 text-center text-sm text-[var(--color-texto-oscuro-suave)]">
        <BinderClip />
        {obtenerMensajeCargaAleatorio()}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="dinky-paper-sheet p-6 sm:p-8 space-y-4">
        <BinderClip />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
          <div>
            <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              {t('region.title')}
            </h2>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
              {t('region.help')}
            </p>
          </div>
          <LanguageSelector variant="light" />
        </div>
        <RegionalLocaleSelector variant="light" showPreview />
      </section>

      <section className="dinky-paper-sheet p-6 sm:p-8 space-y-6">
        <BinderClip />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
          <div>
            <h2 className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              Perfil del estudio
            </h2>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
              Estos datos aparecen en el sello de la Cédula de Autor y en los mensajes de correo o WhatsApp al enviar un arquetipo.
            </p>
          </div>
          <Store className="w-5 h-5 text-[var(--color-texto-oscuro-suave)] shrink-0" aria-hidden="true" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="perfil-nombre-tatuador"
                className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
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
                placeholder={`Ej. Ibrahim Gómez / ${BRAND_CONFIG.nombreCorto}`}
                className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="perfil-correo"
                className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
              >
                Correo del estudio
              </label>
              <input
                id="perfil-correo"
                type="email"
                value={form.correo}
                onChange={(e) => setForm({ ...form, correo: e.target.value })}
                placeholder="estudio@correo.com"
                className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="perfil-telefono"
                className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
              >
                Teléfono
              </label>
              <TelefonoInput
                id="perfil-telefono"
                value={form.telefono}
                codigoPais={codigoPais}
                onChange={(val) => setForm({ ...form, telefono: val })}
                inputClassName="px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="perfil-whatsapp"
                className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
              >
                WhatsApp (número)
              </label>
              <TelefonoInput
                id="perfil-whatsapp"
                value={form.whatsapp}
                codigoPais={codigoPais}
                onChange={(val) => setForm({ ...form, whatsapp: val })}
                inputClassName="px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="perfil-instagram"
                className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
              >
                Instagram (usuario)
              </label>
              <input
                id="perfil-instagram"
                type="text"
                value={form.instagram}
                onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                placeholder={BRAND_CONFIG.redesSociales.instagram}
                className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="perfil-direccion"
                className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
              >
                Dirección del estudio
              </label>
              <input
                id="perfil-direccion"
                type="text"
                value={form.direccion}
                onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                placeholder="Calle, edificio, ciudad..."
                className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--color-texto-oscuro)]">
                  Horario y estado laboral (reloj único)
                </span>
                {onIrAHoy && (
                  <button
                    type="button"
                    onClick={onIrAHoy}
                    className="text-xs font-medium text-[var(--color-acento-secundario)] hover:underline inline-flex items-center gap-1"
                  >
                    Editar estado y reloj en Hoy
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              <RelojVisualCompacto
                diasActivos={horarioUnico?.Dias_activos ?? [0, 1, 2, 3, 4, 5]}
                horaInicio={horarioUnico?.Hora_inicio ?? '10:00'}
                horaFin={horarioUnico?.Hora_fin ?? '18:00'}
                estadoLaboral={horarioUnico?.Estado_laboral ?? 'activo'}
                tema="papel"
                size={84}
              />
              <p className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
                Este mismo reloj controla tanto tu horario en la Cédula como la activación automática de tu enlace de invitación (cualquier estado en laburo mantiene el enlace abierto).
              </p>
            </div>

            {/* Apoyo voluntario / Donaciones */}
            <div className="md:col-span-2 pt-4 mt-1 border-t border-[var(--color-texto-oscuro)]/15 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h3 className="font-heading text-xs sm:text-sm font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)] inline-flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                    Apoyo voluntario (Donaciones)
                  </h3>
                  <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] mt-0.5">
                    Configura tus enlaces de PayPal y Binance. Se muestran automáticamente en el portal del cliente y en el pie de página.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--color-texto-oscuro)] cursor-pointer shrink-0 select-none">
                  <input
                    type="checkbox"
                    checked={form.donacionesActivas !== false}
                    onChange={(e) =>
                      setForm({ ...form, donacionesActivas: e.target.checked })
                    }
                    className="h-4 w-4 accent-[var(--color-acento-secundario)] rounded-[3px]"
                  />
                  Mostrar sección de donaciones
                </label>
              </div>

              {!(form.paypalUrl ?? '').trim() && !(form.binanceUrl ?? '').trim() && (
                <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] bg-[var(--color-papel-crema)] border border-[var(--color-texto-oscuro)]/10 rounded-[4px] px-3 py-2">
                  Los botones de donación permanecen ocultos en el pie de página hasta que configures al menos un enlace real de PayPal o Binance aquí.
                </p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="perfil-paypal-url"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
                  >
                    Enlace de PayPal.me
                  </label>
                  <input
                    id="perfil-paypal-url"
                    type="url"
                    value={form.paypalUrl ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, paypalUrl: e.target.value })
                    }
                    placeholder="https://paypal.me/tu_usuario"
                    className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="perfil-binance-url"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
                  >
                    Enlace de Binance Pay
                  </label>
                  <input
                    id="perfil-binance-url"
                    type="url"
                    value={form.binanceUrl ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, binanceUrl: e.target.value })
                    }
                    placeholder="https://pay.binance.com/..."
                    className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="md:col-span-2">
                  <label
                    htmlFor="perfil-donaciones-nota"
                    className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
                  >
                    Mensaje de agradecimiento
                  </label>
                  <input
                    id="perfil-donaciones-nota"
                    type="text"
                    maxLength={260}
                    value={form.donacionesNota ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, donacionesNota: e.target.value })
                    }
                    placeholder="Aporte voluntario de agradecimiento; no otorga funciones ni beneficios dentro de la app."
                    className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              {form.donacionesActivas !== false && (
                <div className="p-3 dinky-paper-inset rounded-[4px] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--color-texto-oscuro-suave)]">
                  <span>Vista previa rápida de botones:</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-[4px] border border-[var(--color-texto-oscuro)]/25 bg-white text-[var(--color-texto-oscuro)] font-medium inline-flex items-center gap-1.5">
                      <Heart className="w-3 h-3 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                      Apóyanos con una donación
                    </span>
                    <span className="px-2.5 py-1 rounded-[4px] border border-[var(--color-tinta-acento-claro)]/45 bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro)] font-medium inline-flex items-center gap-1.5">
                      <Coins className="w-3 h-3 text-[var(--color-tinta-acento-claro)]" aria-hidden="true" />
                      Donar con Binance
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {error && (
            <div className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
              {error}
            </div>
          )}

          {guardadoOk && (
            <div className="p-3 dinky-paper-inset rounded-[4px] text-xs text-[var(--color-texto-oscuro)] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-acento-secundario)] shrink-0" aria-hidden="true" />
              <span>
                {avisoPersistencia ||
                  `${TONO_DINKY.guardado} Perfil del estudio actualizado.`}
              </span>
            </div>
          )}

          <div className="flex items-center justify-end pt-2 border-t border-[var(--color-texto-oscuro)]/15">
            <DinkyMotionButton
              type="submit"
              disabled={guardando}
              className="px-5 py-2.5 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              {guardando ? TONO_DINKY.cargando : 'Guardar perfil del estudio'}
            </DinkyMotionButton>
          </div>
        </form>
      </section>

      {/* Vista previa del sello del estudio en Cédula de Autor */}
      <section className="dinky-paper-sheet p-6 space-y-3">
        <BinderClip />
        <div className="text-xs font-heading font-semibold text-[var(--color-texto-oscuro-suave)] uppercase tracking-wider">
          Vista previa · Sello en la Cédula de Autor
        </div>
        <div className="p-4 dinky-paper-inset rounded-[4px] space-y-1">
          <div className="text-sm font-semibold text-[var(--color-texto-oscuro)]">
            {selloPreview.titulo}
          </div>
          {selloPreview.contacto && (
            <div className="text-xs text-[var(--color-texto-oscuro-suave)]">{selloPreview.contacto}</div>
          )}
          {selloPreview.ubicacion && (
            <div className="text-xs text-[var(--color-texto-oscuro-suave)]">{selloPreview.ubicacion}</div>
          )}
          {!selloPreview.contacto && !selloPreview.ubicacion && (
            <div className="text-xs text-[var(--color-texto-oscuro-suave)]">
              Completa tus datos de contacto y ubicación para incluirlos en el sello.
            </div>
          )}
        </div>
      </section>

      {/* Panel de seguridad y verificación en 2 pasos (solo Dueño) */}
      <SeguridadEstudioCard />

      {/* Enlace y QR de invitación en modo invitado */}
      <section className="dinky-paper-sheet p-6 space-y-3">
        <BinderClip />
        <div className="text-xs font-heading font-semibold text-[var(--color-texto-oscuro-suave)] uppercase tracking-wider">
          Invitación pública sin acceso de tatuador
        </div>
        <InvitacionQrCard
          codigoSugerido={BRAND_CONFIG.slugInvitacion}
          artistaId=""
          nombrePublico={form.nombreTatuador || BRAND_CONFIG.nombreEstudio}
          nombreEstudio={BRAND_CONFIG.nombreEstudio}
          whatsappPublico={form.whatsapp || form.telefono}
          correoPublico={form.correo}
          instagram={form.instagram}
        />
      </section>
    </div>
  );
};
