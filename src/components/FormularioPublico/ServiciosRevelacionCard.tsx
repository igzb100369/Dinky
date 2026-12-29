import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CalendarClock,
  Check,
  Send,
  Users,
  X,
} from 'lucide-react';
import {
  type CatalogoServiciosEstudio,
  evaluarEstadoVigenciaServicio,
  obtenerNombreCategoria,
  type ServicioEstudioItem,
} from '../../data/serviciosEstudio';
import {
  crearConsultaServicioPublica,
  obtenerCatalogoServiciosEstudio,
} from '../../services/dinkyDb';
import { useTranslation } from '../../i18n';
import { DinkyMotionButton } from '../DinkyMotifs';

interface ServiciosRevelacionCardProps {
  arquetipo: string;
  nombreCliente: string;
  correoCliente: string;
  telefonoCliente: string;
  onAgendarServicio: (servicio: {
    titulo: string;
    categoria: string;
    precio: string;
  }) => void;
  onVerTodosServicios: () => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ServiciosRevelacionCard: React.FC<ServiciosRevelacionCardProps> = ({
  arquetipo,
  nombreCliente,
  correoCliente,
  telefonoCliente,
  onAgendarServicio,
  onVerTodosServicios,
}) => {
  const { t } = useTranslation();
  const [catalogo, setCatalogo] = useState<CatalogoServiciosEstudio | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);

  const [enviandoId, setEnviandoId] = useState<string | null>(null);
  const [enviados, setEnviados] = useState<Record<string, boolean>>({});
  const [mensajeConfirmacion, setMensajeConfirmacion] = useState<string | null>(null);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);

  const [servicioModal, setServicioModal] = useState<ServicioEstudioItem | null>(null);
  const [nombreInput, setNombreInput] = useState(nombreCliente);
  const [correoInput, setCorreoInput] = useState(correoCliente);
  const [errorModal, setErrorModal] = useState<string | null>(null);

  useEffect(() => {
    if (nombreCliente.trim()) setNombreInput(nombreCliente);
  }, [nombreCliente]);

  useEffect(() => {
    if (correoCliente.trim()) setCorreoInput(correoCliente);
  }, [correoCliente]);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setErrorCarga(false);
    void obtenerCatalogoServiciosEstudio({ soloActivos: true })
      .then(({ catalogo: remoto }) => {
        if (!cancelado) {
          setCatalogo(remoto);
        }
      })
      .catch(() => {
        if (!cancelado) {
          setErrorCarga(true);
        }
      })
      .finally(() => {
        if (!cancelado) {
          setCargando(false);
        }
      });
    return () => {
      cancelado = true;
    };
  }, []);

  const serviciosDisponibles = useMemo(() => {
    if (!catalogo?.servicios) return [];
    return catalogo.servicios.filter((item) => {
      if (!item.activo) return false;
      const vig = evaluarEstadoVigenciaServicio(item);
      return vig.disponiblePublico;
    });
  }, [catalogo]);

  const enviarConsulta = async (
    item: ServicioEstudioItem,
    nombreFinal: string,
    correoFinal: string,
  ) => {
    if (!catalogo) return;
    const categoriaNombre = obtenerNombreCategoria(catalogo, item.categoria);
    const interes = t('revelacion.servicesPrefillMessage', {
      nombre: item.titulo,
      categoria: categoriaNombre,
      arquetipo: arquetipo || 'No definido',
    });

    setErrorEnvio(null);
    setMensajeConfirmacion(null);
    setEnviandoId(item.id);
    try {
      await crearConsultaServicioPublica({
        nombre: nombreFinal.trim(),
        correo: correoFinal.trim().toLowerCase(),
        ...(telefonoCliente.trim() ? { telefono: telefonoCliente.trim() } : {}),
        interes,
        servicioInteresId: item.id,
        servicioInteresTitulo: item.titulo,
      });
      setEnviados((prev) => ({ ...prev, [item.id]: true }));
      setMensajeConfirmacion(t('revelacion.servicesSentMessage'));
      setServicioModal(null);
      setErrorModal(null);
    } catch (err) {
      const msg =
        err instanceof Error && err.message.trim()
          ? err.message
          : t('revelacion.servicesErrorSend');
      setErrorEnvio(msg);
      if (servicioModal) {
        setErrorModal(msg);
      }
    } finally {
      setEnviandoId(null);
    }
  };

  const handleClickMeInteresa = (item: ServicioEstudioItem) => {
    if (enviados[item.id] || enviandoId === item.id) return;
    const nom = nombreCliente.trim() || nombreInput.trim();
    const cor = correoCliente.trim().toLowerCase() || correoInput.trim().toLowerCase();
    if (!nom || !EMAIL_RE.test(cor)) {
      setNombreInput(nom);
      setCorreoInput(cor);
      setErrorModal(null);
      setServicioModal(item);
      return;
    }
    void enviarConsulta(item, nom, cor);
  };

  const handleSubmitModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!servicioModal) return;
    const nom = nombreInput.trim();
    const cor = correoInput.trim().toLowerCase();
    if (!nom) {
      setErrorModal(t('revelacion.servicesPromptErrorName'));
      return;
    }
    if (!cor || !EMAIL_RE.test(cor)) {
      setErrorModal(t('revelacion.servicesPromptErrorEmail'));
      return;
    }
    void enviarConsulta(servicioModal, nom, cor);
  };

  return (
    <section
      aria-labelledby="revelacion-servicios-heading"
      className="bg-[var(--color-fondo-oscuro)] border border-[var(--color-acento)]/45 rounded-[4px] p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-white/15 pb-3">
        <div className="space-y-1 min-w-0">
          <h3
            id="revelacion-servicios-heading"
            className="font-display text-base sm:text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-claro)]"
          >
            {t('revelacion.servicesTitle')}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--color-texto-claro-suave)] leading-relaxed">
            {t('revelacion.servicesSubtitle')}
          </p>
        </div>

        <DinkyMotionButton
          type="button"
          onClick={onVerTodosServicios}
          className="min-h-[38px] px-3.5 py-2 border border-[var(--color-acento)]/60 bg-transparent hover:bg-white/10 text-[var(--color-acento)] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)]"
        >
          {t('revelacion.servicesViewAll')}
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </DinkyMotionButton>
      </div>

      {mensajeConfirmacion && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 rounded-[4px] border border-[var(--color-exito-claro)]/45 bg-[var(--color-exito-oscuro)]/55 text-xs sm:text-sm text-[var(--color-exito-borde)] flex items-start gap-2"
        >
          <Check className="w-4 h-4 shrink-0 mt-0.5 text-[var(--color-exito-claro)]" aria-hidden="true" />
          <span>{mensajeConfirmacion}</span>
        </div>
      )}

      {errorEnvio && !servicioModal && (
        <div
          role="alert"
          className="p-3 rounded-[4px] border border-[var(--color-acento-secundario)]/60 bg-[var(--color-acento-secundario)]/20 text-xs sm:text-sm text-[var(--color-texto-claro)]"
        >
          {errorEnvio}
        </div>
      )}

      {cargando ? (
        <p className="text-xs sm:text-sm text-[var(--color-texto-claro-suave)] py-2">
          {t('revelacion.servicesLoading')}
        </p>
      ) : errorCarga ? (
        <p className="text-xs sm:text-sm text-[var(--color-texto-claro-suave)] py-2">
          {t('revelacion.servicesLoadError')}
        </p>
      ) : serviciosDisponibles.length === 0 ? (
        <p className="text-xs sm:text-sm text-[var(--color-papel-claro)]/85 py-3 leading-relaxed">
          {t('revelacion.servicesEmpty')}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {serviciosDisponibles.map((item) => {
            const vig = evaluarEstadoVigenciaServicio(item);
            const categoriaNombre = catalogo
              ? obtenerNombreCategoria(catalogo, item.categoria)
              : item.categoria;
            const yaEnviado = Boolean(enviados[item.id]);
            const enviando = enviandoId === item.id;
            const tieneCupo =
              typeof item.cupoDisponible === 'number' &&
              Number.isFinite(item.cupoDisponible) &&
              item.cupoDisponible > 0;
            const textoCupo = tieneCupo
              ? item.cupoDisponible === 1
                ? t('revelacion.servicesSpotsOne')
                : t('revelacion.servicesSpotsMany', {
                    count: String(item.cupoDisponible),
                  })
              : null;

            return (
              <article
                key={item.id}
                className="bg-[var(--color-fondo-elevado)] border border-white/15 rounded-[4px] overflow-hidden flex flex-col justify-between"
              >
                <div className="flex flex-col">
                  {item.imagenUrl && (
                    <div className="w-full aspect-[16/10] bg-[var(--color-fondo-oscuro)] border-b border-white/10 overflow-hidden">
                      <img
                        src={item.imagenUrl}
                        alt={item.titulo}
                        loading="lazy"
                        className="w-full h-full object-cover block"
                      />
                    </div>
                  )}

                  <div className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-acento)]">
                          {categoriaNombre}
                        </div>
                        <h4 className="font-heading text-sm sm:text-base font-bold uppercase tracking-wide text-[var(--color-texto-claro)] leading-snug">
                          {item.titulo}
                        </h4>
                      </div>
                      {item.precioEtiqueta && (
                        <span className="px-2 py-1 rounded-[4px] bg-[var(--color-acento)] text-[var(--color-fondo-oscuro)] font-display text-xs font-bold whitespace-nowrap shrink-0">
                          {item.precioEtiqueta}
                        </span>
                      )}
                    </div>

                    {(textoCupo || vig.detalleFecha) && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        {textoCupo && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border border-[var(--color-acento)]/35 bg-[var(--color-acento)]/10 text-[var(--color-acento-claro)] font-medium">
                            <Users className="w-3 h-3 shrink-0" aria-hidden="true" />
                            {textoCupo}
                          </span>
                        )}
                        {vig.detalleFecha && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border border-white/20 bg-white/5 text-[var(--color-papel-claro)]/90 font-medium">
                            <CalendarClock className="w-3 h-3 shrink-0" aria-hidden="true" />
                            {t('revelacion.servicesExpiresOn', {
                              date: vig.detalleFecha,
                            })}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <DinkyMotionButton
                    type="button"
                    disabled={yaEnviado || enviando}
                    aria-label={`${t('revelacion.servicesInterested')}: ${item.titulo}`}
                    onClick={() => handleClickMeInteresa(item)}
                    className={`min-h-[38px] px-3 py-2 rounded-[4px] border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)] ${
                      yaEnviado
                        ? 'border-[var(--color-exito-claro)]/45 bg-[var(--color-exito-oscuro)]/55 text-[var(--color-exito-borde)] cursor-default'
                        : 'border-white/25 bg-transparent hover:bg-white/10 text-[var(--color-texto-claro)] disabled:opacity-60'
                    }`}
                  >
                    {yaEnviado ? (
                      <>
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {t('revelacion.servicesSentButton')}
                      </>
                    ) : enviando ? (
                      t('revelacion.servicesSending')
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {t('revelacion.servicesInterested')}
                      </>
                    )}
                  </DinkyMotionButton>

                  <DinkyMotionButton
                    type="button"
                    aria-label={`${t('revelacion.servicesBook')}: ${item.titulo}`}
                    onClick={() =>
                      onAgendarServicio({
                        titulo: item.titulo,
                        categoria: categoriaNombre,
                        precio: item.precioEtiqueta || '',
                      })
                    }
                    className="min-h-[38px] px-3 py-2 rounded-[4px] bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)]"
                  >
                    <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {t('revelacion.servicesBook')}
                  </DinkyMotionButton>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {servicioModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="revelacion-consulta-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <form
            onSubmit={handleSubmitModal}
            className="w-full max-w-md bg-[var(--color-fondo-elevado)] border border-[var(--color-acento)]/55 rounded-[6px] p-5 space-y-4 shadow-[0_20px_48px_rgba(0,0,0,0.65)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <h4
                  id="revelacion-consulta-modal-title"
                  className="font-heading text-sm sm:text-base font-bold uppercase tracking-wide text-[var(--color-texto-claro)]"
                >
                  {t('revelacion.servicesPromptTitle')}
                </h4>
                <p className="text-xs text-[var(--color-texto-claro-suave)]">
                  {t('revelacion.servicesPromptSubtitle', {
                    title: servicioModal.titulo,
                  })}
                </p>
              </div>
              <button
                type="button"
                aria-label={t('revelacion.servicesPromptCancel')}
                onClick={() => {
                  setServicioModal(null);
                  setErrorModal(null);
                }}
                className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-[4px] border border-white/20 text-[var(--color-texto-claro-suave)] hover:text-[var(--color-texto-claro)] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {errorModal && (
              <div
                role="alert"
                className="p-2.5 rounded-[4px] border border-[var(--color-acento-secundario)]/60 bg-[var(--color-acento-secundario)]/20 text-xs text-[var(--color-texto-claro)]"
              >
                {errorModal}
              </div>
            )}

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--color-papel-claro)]">
                  {t('revelacion.servicesPromptName')}
                </span>
                <input
                  type="text"
                  autoComplete="name"
                  value={nombreInput}
                  onChange={(e) => {
                    setNombreInput(e.target.value);
                    setErrorModal(null);
                  }}
                  maxLength={160}
                  className="w-full min-h-[40px] px-3 py-2 rounded-[4px] border border-white/25 bg-[var(--color-fondo-oscuro)] text-sm text-[var(--color-texto-claro)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-acento)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--color-papel-claro)]">
                  {t('revelacion.servicesPromptEmail')}
                </span>
                <input
                  type="email"
                  autoComplete="email"
                  value={correoInput}
                  onChange={(e) => {
                    setCorreoInput(e.target.value);
                    setErrorModal(null);
                  }}
                  maxLength={180}
                  className="w-full min-h-[40px] px-3 py-2 rounded-[4px] border border-white/25 bg-[var(--color-fondo-oscuro)] text-sm text-[var(--color-texto-claro)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-acento)]"
                />
              </label>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setServicioModal(null);
                  setErrorModal(null);
                }}
                className="min-h-[38px] px-4 py-2 rounded-[4px] border border-white/25 bg-transparent hover:bg-white/10 text-xs font-medium text-[var(--color-texto-claro)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)]"
              >
                {t('revelacion.servicesPromptCancel')}
              </button>
              <button
                type="submit"
                disabled={enviandoId === servicioModal.id}
                className="min-h-[38px] px-4 py-2 rounded-[4px] bg-[var(--color-acento)] hover:bg-[var(--color-acento)] text-[var(--color-fondo-oscuro)] text-xs font-semibold disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)]"
              >
                {enviandoId === servicioModal.id
                  ? t('revelacion.servicesSending')
                  : t('revelacion.servicesPromptSubmit')}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
