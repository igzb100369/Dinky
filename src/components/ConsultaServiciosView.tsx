import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  Link2,
  MessageCircle,
  Send,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  CATALOGO_SERVICIOS_DEFAULT,
  type CatalogoServiciosEstudio,
  construirEnlaceWhatsAppPromo,
  construirUrlDirectaServicio,
  evaluarEstadoVigenciaServicio,
  formatearTextoCupos,
  obtenerCategoriasCatalogo,
  obtenerNombreCategoria,
  obtenerSlugServicio,
  type ServicioEstudioItem,
} from '../data/serviciosEstudio';
import {
  obtenerCatalogoServiciosEstudio,
  obtenerServicioPublicoPorSlug,
} from '../services/dinkyDb';
import {
  anotarMontosUsdConBs,
  formatearEquivalenteBsEtiqueta,
  formatearTasaBcv,
} from '../utils/tasaBcv';
import type { PerfilEstudio } from '../types/dinky';
import { useTranslation } from '../i18n';
import {
  contieneHtmlOPeligro,
  esCorreoValido,
  esTelefonoValidoOpcional,
  sanitizarTextoPlano,
} from '../utils/sanitizacion';
import { obtenerTokenCaptcha } from '../utils/botProtection';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';

interface ConsultaServiciosViewProps {
  perfilEstudio?: Partial<PerfilEstudio> | null;
  promoSlugInicial?: string;
  onLimpiarPromo?: () => void;
}

function normalizarTelefonoWhatsApp(tel: string): string {
  return tel.replace(/[^0-9]/g, '');
}

export const ConsultaServiciosView: React.FC<ConsultaServiciosViewProps> = ({
  perfilEstudio,
  promoSlugInicial = '',
  onLimpiarPromo,
}) => {
  const { t } = useTranslation();
  const [catalogo, setCatalogo] = useState<CatalogoServiciosEstudio>(
    CATALOGO_SERVICIOS_DEFAULT,
  );
  const [cargando, setCargando] = useState(true);
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [servicioInteres, setServicioInteres] = useState<{
    id: string;
    titulo: string;
  } | null>(null);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [interes, setInteres] = useState('');
  const [websiteHp, setWebsiteHp] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [erroresCampo, setErroresCampo] = useState<{
    nombre?: string;
    correo?: string;
    telefono?: string;
    interes?: string;
  }>({});
  const [enviado, setEnviado] = useState(false);
  const [enlaceCopiadoId, setEnlaceCopiadoId] = useState<string | null>(null);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    });
    return () => window.cancelAnimationFrame(raf);
  }, [promoSlugInicial, cargando]);

  useEffect(() => {
    if (!formularioAbierto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) {
        setFormularioAbierto(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [formularioAbierto, enviando]);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    const slugBuscado = (promoSlugInicial ?? '').trim().toLowerCase();
    void (async () => {
      try {
        const { catalogo: remoto } = await obtenerCatalogoServiciosEstudio({
          soloActivos: true,
        });
        let finalCatalogo = remoto;
        if (
          slugBuscado &&
          !remoto.servicios.some(
            (s) =>
              obtenerSlugServicio(s) === slugBuscado ||
              s.id.toLowerCase() === slugBuscado,
          )
        ) {
          const encontrado = await obtenerServicioPublicoPorSlug(slugBuscado);
          if (encontrado) {
            finalCatalogo = {
              ...remoto,
              servicios: [encontrado, ...remoto.servicios],
            };
          }
        }
        if (!cancelado) {
          setCatalogo(finalCatalogo);
        }
      } catch {
        // Mantiene el catálogo base local si Firestore no está disponible temporalmente
      } finally {
        if (!cancelado) setCargando(false);
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [promoSlugInicial]);

  const tasaBcv =
    typeof catalogo.tasaBcvPublica === 'number' &&
    Number.isFinite(catalogo.tasaBcvPublica) &&
    catalogo.tasaBcvPublica > 0
      ? catalogo.tasaBcvPublica
      : 0;

  const todasCategorias = useMemo(
    () => obtenerCategoriasCatalogo(catalogo),
    [catalogo],
  );

  const categorias = useMemo(
    () => todasCategorias.filter((c) => c.activa !== false),
    [todasCategorias],
  );

  const idsCategoriasInactivas = useMemo(
    () =>
      new Set(
        todasCategorias.filter((c) => c.activa === false).map((c) => c.id),
      ),
    [todasCategorias],
  );

  // Solo se muestran en el portal público los servicios activos, vigentes, con cupos y cuya categoría esté activa
  const serviciosDisponibles = useMemo(
    () =>
      catalogo.servicios.filter(
        (s) =>
          evaluarEstadoVigenciaServicio(s).disponiblePublico &&
          !idsCategoriasInactivas.has(s.categoria),
      ),
    [catalogo.servicios, idsCategoriasInactivas],
  );

  const promoSlugLimpio = (promoSlugInicial ?? '').trim().toLowerCase();

  const servicioDestacadoPorEnlace = useMemo(() => {
    if (!promoSlugLimpio) return null;
    return (
      serviciosDisponibles.find(
        (s) =>
          obtenerSlugServicio(s) === promoSlugLimpio ||
          s.id.toLowerCase() === promoSlugLimpio,
      ) ?? null
    );
  }, [serviciosDisponibles, promoSlugLimpio]);

  const promoNoDisponible =
    Boolean(promoSlugLimpio) && !cargando && !servicioDestacadoPorEnlace;

  // Agrupar servicios por categorías activas del estudio (y cualquier categoría huérfana no desactivada)
  const gruposPorCategoria = useMemo(() => {
    const grupos: Array<{
      id: string;
      nombre: string;
      items: ServicioEstudioItem[];
    }> = [];
    const asignados = new Set<string>();

    for (const cat of categorias) {
      const items = serviciosDisponibles.filter((s) => s.categoria === cat.id);
      if (items.length > 0) {
        grupos.push({ id: cat.id, nombre: cat.nombre, items });
        items.forEach((i) => asignados.add(i.id));
      }
    }

    const restantes = serviciosDisponibles.filter((s) => !asignados.has(s.id));
    if (restantes.length > 0) {
      grupos.push({
        id: 'otras',
        nombre: 'Otras modalidades',
        items: restantes,
      });
    }

    return grupos;
  }, [categorias, serviciosDisponibles]);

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

  const abrirConsultaConTema = (item?: ServicioEstudioItem) => {
    setEnviado(false);
    setError(null);
    if (item) {
      setServicioInteres({ id: item.id, titulo: item.titulo });
      setInteres(`Me interesa: ${item.titulo}. `);
    } else {
      setServicioInteres(null);
    }
    setFormularioAbierto(true);
  };

  const copiarEnlaceServicio = async (item: ServicioEstudioItem) => {
    const url = construirUrlDirectaServicio(item);
    try {
      await navigator.clipboard.writeText(url);
      setEnlaceCopiadoId(item.id);
      window.setTimeout(() => setEnlaceCopiadoId(null), 1800);
    } catch {
      // Silencioso si el navegador restringe el portapapeles
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (websiteHp.trim()) {
      setError('Solicitud rechazada por validación de seguridad.');
      return;
    }

    const nombreLimpio = sanitizarTextoPlano(nombre, 160);
    const correoLimpio = sanitizarTextoPlano(correo, 180).toLowerCase();
    const telefonoLimpio = sanitizarTextoPlano(telefono, 40);
    const interesLimpio = sanitizarTextoPlano(interes, 1500);

    const nuevosErrores: {
      nombre?: string;
      correo?: string;
      telefono?: string;
      interes?: string;
    } = {};
    if (!nombreLimpio) {
      nuevosErrores.nombre = t('servicios.errNameRequired');
    } else if (contieneHtmlOPeligro(nombreLimpio)) {
      nuevosErrores.nombre = 'El nombre no puede contener código HTML ni scripts.';
    }
    if (!esCorreoValido(correoLimpio)) {
      nuevosErrores.correo = t('servicios.errEmailInvalid');
    }
    if (!esTelefonoValidoOpcional(telefonoLimpio)) {
      nuevosErrores.telefono = 'Ingresa un número de teléfono válido.';
    }
    if (!interesLimpio) {
      nuevosErrores.interes = t('servicios.errMessageRequired');
    } else if (contieneHtmlOPeligro(interesLimpio)) {
      nuevosErrores.interes = 'El mensaje no puede contener código HTML ni scripts.';
    }
    if (Object.keys(nuevosErrores).length > 0) {
      setErroresCampo(nuevosErrores);
      setError('Revisa los campos marcados antes de enviar tu consulta.');
      return;
    }
    setErroresCampo({});

    setEnviando(true);
    try {
      const captchaToken = await obtenerTokenCaptcha('consulta_servicio');
      const response = await fetch('/api/consultas-servicios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: nombreLimpio,
          correo: correoLimpio,
          telefono: telefonoLimpio,
          interes: interesLimpio,
          website: websiteHp,
          ...(captchaToken ? { captchaToken } : {}),
          ...(servicioInteres
            ? {
                servicioInteresId: servicioInteres.id,
                servicioInteresTitulo: servicioInteres.titulo,
              }
            : {}),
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
      setTelefono('');
      setInteres('');
      setWebsiteHp('');
      setServicioInteres(null);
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
    esSpotlight = false,
  ) => {
    const vig = evaluarEstadoVigenciaServicio(item);
    const textoCupos =
      typeof item.cupoDisponible === 'number' &&
      Number.isFinite(item.cupoDisponible) &&
      item.cupoDisponible > 0
        ? formatearTextoCupos(item.cupoDisponible, item.cupoTotal)
        : null;
    const tieneCuposLimitados = Boolean(textoCupos);

    return (
      <article
        key={esSpotlight ? `spotlight-${item.id}` : item.id}
        id={!esSpotlight ? `oferta-${obtenerSlugServicio(item)}` : undefined}
        className={`dinky-paper-inset p-4 sm:p-5 rounded-[6px] space-y-3 flex flex-col justify-between ${
          esSpotlight
            ? 'border-2 border-[var(--color-acento-secundario)] bg-[var(--color-papel-suave)] shadow-[0_12px_28px_rgba(158,42,43,0.16)]'
            : item.destacado
              ? 'border-[var(--color-acento-secundario)]/45 bg-[var(--color-papel-suave)]'
              : ''
        }`}
      >
        <div className="space-y-3">
          {mostrarImagenEnTarjeta && item.imagenUrl && (
            <div className="overflow-hidden rounded-[5px] border border-[var(--color-tinta-acento)]/40 bg-[var(--color-fondo-oscuro)] shadow-[0_6px_16px_rgba(24,24,24,0.16)]">
              <img
                src={item.imagenUrl}
                alt={`Flyer de ${item.titulo}`}
                className="w-full max-h-[340px] object-contain mx-auto block bg-[var(--color-fondo-oscuro)]"
              />
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {esSpotlight && (
                  <span className="px-2 py-0.5 rounded-[3px] bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] text-[9px] font-mono uppercase tracking-wider font-semibold">
                    {t('servicios.featuredPromo')}
                  </span>
                )}
                {item.codigo && (
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-tinta-acento)] font-semibold">
                    {item.codigo}
                  </span>
                )}
                {esSpotlight && (
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                    · {obtenerNombreCategoria(catalogo, item.categoria)}
                  </span>
                )}
              </div>
              <h3 className="font-heading text-base sm:text-lg uppercase tracking-wide font-bold text-[var(--color-texto-oscuro)] leading-snug">
                {item.titulo}
              </h3>
              {item.subtitulo && (
                <p className="text-[11px] sm:text-xs font-medium text-[var(--color-texto-oscuro-suave)]">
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
                  <span className="px-2.5 py-1 rounded-[4px] bg-[var(--color-texto-oscuro)] text-[var(--color-acento)] font-display text-xs sm:text-sm font-bold break-words max-w-full">
                    {item.precioEtiqueta}
                  </span>
                  {eqBs && (
                    <span className="text-[10px] font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums">
                      {eqBs}
                    </span>
                  )}
                </div>
              );
            })()}
          </div>

          {(vig.detalleFecha || tieneCuposLimitados) && (
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              {vig.detalleFecha && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border border-[var(--color-tinta-acento-claro)]/35 bg-[var(--color-acento-fondo)] text-[var(--color-tinta-acento)] font-medium">
                  <CalendarClock className="w-3 h-3 shrink-0" aria-hidden="true" />
                  Válido hasta {vig.detalleFecha}
                </span>
              )}
              {tieneCuposLimitados && textoCupos && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border border-[var(--color-acento-secundario)]/30 bg-[var(--color-error-fondo)] text-[var(--color-acento-secundario-oscuro)] font-medium">
                  <Users className="w-3 h-3 shrink-0" aria-hidden="true" />
                  {textoCupos}
                </span>
              )}
            </div>
          )}

          {item.explicacionCliente && (
            <p className="text-xs sm:text-sm text-[var(--color-texto-oscuro)] leading-relaxed">
              {item.explicacionCliente}
            </p>
          )}

          {item.incluyeCliente.length > 0 && (
            <ul className="space-y-1 text-xs text-[var(--color-superficie-borde)] pt-1">
              {item.incluyeCliente.map((linea, idx) => (
                <li key={`${item.id}-inc-${idx}`} className="flex items-start gap-2 leading-relaxed">
                  <span className="text-[var(--color-acento-secundario)] select-none shrink-0" aria-hidden="true">
                    ✦
                  </span>
                  <span>{linea}</span>
                </li>
              ))}
            </ul>
          )}

          {item.variables.length > 0 && (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t border-[var(--color-texto-oscuro)]/12 text-[11px]">
              {item.variables.map((v, idx) => (
                <div
                  key={`${item.id}-${v.clave}-${idx}`}
                  className="bg-white/65 border border-[var(--color-texto-oscuro)]/10 rounded-[3px] px-2.5 py-1.5"
                >
                  <dt className="font-mono uppercase text-[9px] text-[var(--color-texto-oscuro-suave)]">
                    {v.etiqueta}
                  </dt>
                  <dd className="text-[var(--color-texto-oscuro)] font-medium leading-snug">
                    {anotarMontosUsdConBs(v.valor, tasaBcv)}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {item.condicionesCliente && (
            <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] leading-relaxed pt-2 border-t border-[var(--color-texto-oscuro)]/12">
              {item.condicionesCliente}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 pt-2">
          {waNumero && item.mensajeWhatsApp && (
            <a
              href={crearEnlaceWhatsApp(
                `Hola! Vengo desde la web de ${nombreEstudio}. ${item.mensajeWhatsApp} (${construirUrlDirectaServicio(item)})`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 sm:py-1.5 bg-[var(--color-exito-oscuro)] hover:bg-[var(--color-exito-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors text-center"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Escribir por WhatsApp
            </a>
          )}
          <button
            type="button"
            onClick={() => abrirConsultaConTema(item)}
            className="px-3 py-2 sm:py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white hover:border-[var(--color-acento-secundario)] hover:text-[var(--color-acento-secundario)] text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] transition-colors text-center"
          >
            Consultar aquí
          </button>
          <button
            type="button"
            onClick={() => void copiarEnlaceServicio(item)}
            className="px-2.5 py-2 sm:py-1.5 border border-[var(--color-texto-oscuro)]/18 bg-white/75 hover:border-[var(--color-tinta-acento-claro)] text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] inline-flex items-center justify-center gap-1 transition-colors"
            title="Copiar enlace directo de esta oferta"
          >
            {enlaceCopiadoId === item.id ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                Enlace copiado
              </>
            ) : (
              <>
                <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Copiar enlace
              </>
            )}
          </button>
          {esSpotlight && (
            <a
              href={construirEnlaceWhatsAppPromo(item)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-2 sm:py-1.5 border border-[var(--color-exito-oscuro)]/35 bg-[var(--color-exito-fondo)] hover:bg-[var(--color-exito-borde)] text-[var(--color-exito)] text-xs font-medium rounded-[4px] inline-flex items-center justify-center gap-1 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Compartir promo
            </a>
          )}
        </div>
      </article>
    );
  };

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
    <section className="w-full max-w-full min-w-0 overflow-x-clip space-y-4 sm:space-y-6">
      <div className="dinky-paper-sheet p-3.5 sm:p-8 space-y-4 sm:space-y-6 min-w-0">
        <BinderClip align="right" />

        <div className="border-b border-[var(--color-texto-oscuro)]/18 pb-3 sm:pb-4 space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-heading uppercase tracking-wider text-[var(--color-acento-secundario)] font-semibold">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Modalidades, promociones y convocatorias
          </div>
          <h1 className="font-display text-xl sm:text-3xl font-bold tracking-wide uppercase text-[var(--color-texto-oscuro)] leading-tight">
            Servicios y promociones
          </h1>
          <p className="text-xs sm:text-sm text-[var(--color-texto-oscuro-suave)]">
            Toda la información clara antes de agendar: qué incluye cada modalidad, condiciones y variables vigentes.
          </p>
        </div>

        {/* Destacado por enlace directo /promo/:slug */}
        {servicioDestacadoPorEnlace && (
          <div className="space-y-2.5 pb-4 border-b border-[var(--color-texto-oscuro)]/15">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-[var(--color-acento-secundario)]">
                Estuviste viendo esta oferta por enlace directo:
              </p>
              {onLimpiarPromo && (
                <button
                  type="button"
                  onClick={onLimpiarPromo}
                  className="text-[11px] text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] inline-flex items-center gap-1 underline underline-offset-4"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                  Ver catálogo completo
                </button>
              )}
            </div>
            {renderTarjetaServicio(servicioDestacadoPorEnlace, true, true)}
          </div>
        )}

        {promoNoDisponible && (
          <div className="p-4 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-claro)] rounded-[5px] text-xs sm:text-sm text-[var(--color-advertencia)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Esta promoción ya no está disponible (venció, agotó sus cupos o fue pausada). Aquí abajo puedes explorar las modalidades vigentes.
              </span>
            </div>
            {onLimpiarPromo && (
              <button
                type="button"
                onClick={onLimpiarPromo}
                className="text-xs font-semibold underline underline-offset-4 shrink-0 self-start sm:self-center"
              >
                Cerrar aviso
              </button>
            )}
          </div>
        )}

        {serviciosDisponibles.length === 0 && (
          <div className="dinky-paper-inset p-6 text-center text-sm text-[var(--color-texto-oscuro-suave)] rounded-[4px]">
            En este momento no hay promociones o convocatorias activas. Puedes dejarnos una consulta aquí abajo.
          </div>
        )}

        {/* Secciones dinámicas por categoría configurada por el estudio */}
        {gruposPorCategoria.map((grupo, grupoIdx) => {
          const flyerPrincipal = grupo.items.find((s) => Boolean(s.imagenUrl));
          const mostrarLayoutLateral = Boolean(flyerPrincipal?.imagenUrl) && grupo.items.length >= 1 && grupoIdx < 2;

          return (
            <div
              key={grupo.id}
              className={`${
                grupoIdx > 0 ? 'pt-5 border-t border-[var(--color-texto-oscuro)]/15' : ''
              } space-y-4`}
            >
              {mostrarLayoutLateral && flyerPrincipal?.imagenUrl ? (
                <div className="flex flex-col md:flex-row gap-5 items-start">
                  <div className="w-full md:w-[230px] shrink-0 overflow-hidden rounded-[6px] border border-[var(--color-tinta-acento)]/45 bg-[var(--color-fondo-oscuro)] shadow-[0_10px_24px_rgba(24,24,24,0.22)]">
                    <img
                      src={flyerPrincipal.imagenUrl}
                      alt={`Flyer de ${flyerPrincipal.titulo}`}
                      className="w-full h-auto block object-cover"
                    />
                  </div>
                  <div className="flex-1 space-y-3 min-w-0 w-full">
                    <h2 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                      {grupo.nombre}
                    </h2>
                    {grupoIdx === 0 && catalogo.condicionesGenerales.notaGarantia && (
                      <p className="text-xs sm:text-sm text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                        {catalogo.condicionesGenerales.notaGarantia}
                      </p>
                    )}
                    <div className="grid grid-cols-1 gap-3">
                      {grupo.items.map((item) =>
                        renderTarjetaServicio(
                          item,
                          Boolean(item.imagenUrl && item.id !== flyerPrincipal.id),
                        ),
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <h2 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                    {grupo.nombre}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {grupo.items.map((item) => renderTarjetaServicio(item, true))}
                  </div>
                </>
              )}
            </div>
          );
        })}

        {/* Aviso legal/moneda, tasa BCV unificada y contacto configurable */}
        {(tasaBcv > 0 || catalogo.condicionesGenerales.notaPreciosBcv || metadataContacto) && (
          <div className="pt-4 border-t border-[var(--color-texto-oscuro)]/15 text-[11px] sm:text-xs text-[var(--color-texto-oscuro-suave)] space-y-1">
            {tasaBcv > 0 && (
              <p className="font-mono text-[11px] font-semibold text-[var(--color-texto-oscuro)]">
                Tasa BCV vigente: {formatearTasaBcv(tasaBcv)} (cálculo automático en Bs)
              </p>
            )}
            {catalogo.condicionesGenerales.notaPreciosBcv && (
              <p className="font-medium text-[var(--color-borde-oscuro)]">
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
        <div className="pt-4 border-t border-[var(--color-texto-oscuro)]/18 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-sm text-[var(--color-texto-oscuro-suave)]">
              ¿Tienes dudas sobre alguna modalidad, promoción o quieres enviar una propuesta?
            </p>
            <DinkyMotionButton
              type="button"
              onClick={() => {
                setEnviado(false);
                setError(null);
                setFormularioAbierto((prev) => !prev);
              }}
              className="px-5 py-2.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-sm font-semibold rounded-[4px] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              {formularioAbierto ? 'Cerrar solicitud' : 'Quiero más información'}
            </DinkyMotionButton>
          </div>

          {enviado && (
            <div
              role="status"
              className="p-4 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] text-xs sm:text-sm text-[var(--color-exito)] flex items-center gap-2.5"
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
              noValidate
              className="dinky-paper-inset p-4 sm:p-6 space-y-4"
            >
              {servicioInteres && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-[4px] bg-[var(--color-acento-fondo)] border border-[var(--color-tinta-acento)]/35 text-xs text-[var(--color-tinta-acento)]">
                  <span>
                    Consulta sobre: <strong>{servicioInteres.titulo}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setServicioInteres(null)}
                    aria-label="Quitar referencia de oferta"
                    className="min-w-[28px] min-h-[28px] p-1 inline-flex items-center justify-center rounded-[3px] hover:text-[var(--color-texto-oscuro)]"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="consulta-servicio-nombre"
                    className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5"
                  >
                    Nombre *
                  </label>
                  <input
                    id="consulta-servicio-nombre"
                    type="text"
                    required
                    aria-required="true"
                    aria-invalid={Boolean(erroresCampo.nombre)}
                    aria-describedby={
                      erroresCampo.nombre ? 'error-consulta-nombre' : undefined
                    }
                    value={nombre}
                    onChange={(e) => {
                      setNombre(e.target.value);
                      if (erroresCampo.nombre) {
                        setErroresCampo((prev) => ({ ...prev, nombre: undefined }));
                      }
                    }}
                    placeholder="Tu nombre completo"
                    className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                  />
                  {erroresCampo.nombre && (
                    <p
                      id="error-consulta-nombre"
                      role="alert"
                      className="mt-1 text-xs text-[var(--color-error)]"
                    >
                      {erroresCampo.nombre}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="consulta-servicio-correo"
                    className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5"
                  >
                    Correo *
                  </label>
                  <input
                    id="consulta-servicio-correo"
                    type="email"
                    required
                    aria-required="true"
                    aria-invalid={Boolean(erroresCampo.correo)}
                    aria-describedby={
                      erroresCampo.correo ? 'error-consulta-correo' : undefined
                    }
                    value={correo}
                    onChange={(e) => {
                      setCorreo(e.target.value);
                      if (erroresCampo.correo) {
                        setErroresCampo((prev) => ({ ...prev, correo: undefined }));
                      }
                    }}
                    placeholder="tu@correo.com"
                    className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                  />
                  {erroresCampo.correo && (
                    <p
                      id="error-consulta-correo"
                      role="alert"
                      className="mt-1 text-xs text-[var(--color-error)]"
                    >
                      {erroresCampo.correo}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="consulta-servicio-telefono"
                    className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5"
                  >
                    WhatsApp (opcional)
                  </label>
                  <input
                    id="consulta-servicio-telefono"
                    type="tel"
                    maxLength={40}
                    aria-invalid={Boolean(erroresCampo.telefono)}
                    aria-describedby={
                      erroresCampo.telefono ? 'error-consulta-telefono' : undefined
                    }
                    value={telefono}
                    onChange={(e) => {
                      setTelefono(e.target.value);
                      if (erroresCampo.telefono) {
                        setErroresCampo((prev) => ({ ...prev, telefono: undefined }));
                      }
                    }}
                    placeholder="+58 412 000 0000"
                    className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                  />
                  {erroresCampo.telefono && (
                    <p
                      id="error-consulta-telefono"
                      role="alert"
                      className="mt-1 text-xs text-[var(--color-error)]"
                    >
                      {erroresCampo.telefono}
                    </p>
                  )}
                </div>
              </div>

              {/* Campo honeypot anti-bots (oculto a usuarios reales) */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="consulta-servicio-website">Sitio web</label>
                <input
                  id="consulta-servicio-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={websiteHp}
                  onChange={(e) => setWebsiteHp(e.target.value)}
                />
              </div>

              <div>
                <label
                  htmlFor="consulta-servicio-interes"
                  className="block text-sm font-medium text-[var(--color-texto-oscuro)] mb-1.5"
                >
                  ¿Qué te interesa? *
                </label>
                <textarea
                  id="consulta-servicio-interes"
                  rows={4}
                  required
                  aria-required="true"
                  aria-invalid={Boolean(erroresCampo.interes)}
                  aria-describedby={
                    erroresCampo.interes ? 'error-consulta-interes' : undefined
                  }
                  value={interes}
                  onChange={(e) => {
                    setInteres(e.target.value);
                    if (erroresCampo.interes) {
                      setErroresCampo((prev) => ({ ...prev, interes: undefined }));
                    }
                  }}
                  placeholder="Cuéntanos qué modalidad o promoción te interesa, tu idea y cualquier pregunta."
                  className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
                />
                {erroresCampo.interes && (
                  <p
                    id="error-consulta-interes"
                    role="alert"
                    className="mt-1 text-xs text-[var(--color-error)]"
                  >
                    {erroresCampo.interes}
                  </p>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]"
                >
                  {error}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2">
                <DinkyMotionButton
                  type="button"
                  disabled={enviando}
                  onClick={() => setFormularioAbierto(false)}
                  className="px-4 py-2.5 border border-[var(--color-texto-oscuro)]/20 bg-white/80 text-xs font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] rounded-[4px] whitespace-nowrap"
                >
                  {t('common.cancel')}
                </DinkyMotionButton>
                <DinkyMotionButton
                  type="submit"
                  disabled={enviando}
                  className="px-5 py-2.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs sm:text-sm font-medium rounded-[4px] disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  {enviando ? t('auth.sending') : t('servicios.sendInquiry')}
                </DinkyMotionButton>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
