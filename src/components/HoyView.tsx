import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';
import { formatFecha, formatHora } from '../utils/formatoRegional';
import { useTranslation } from '../i18n';
import {
  ArrowRight,
  Bell,
  CalendarCheck,
  Clock,
  Link2,
  Play,
  RefreshCw,
  Stethoscope,
  Users,
} from 'lucide-react';
import {
  guardarHorarioArtista,
  iniciarSesionReal,
  obtenerCapturasInvitadosUnaVez,
  obtenerDatosParaPanelOperativo,
  obtenerHorarioArtista,
  obtenerTurnosTrabajo,
} from '../services/dinkyDb';
import {
  type Artista,
  type ArtistaSesionActual,
  type CapturaInvitado,
  type Cliente,
  type HorarioArtista,
  type PerfilEstudio,
  type Sesion,
  type TurnoTrabajo,
} from '../types/dinky';
import {
  buscarClienteDeSesion,
  calcularIngresosEstimadosDia,
  calcularRecordatoriosOperativos,
  construirMapaClientes,
  type DestinoRecordatorio,
  esMismaFechaHoy,
  extraerHoraDeSesion,
  fechaLocalHoyYYYYMMDD,
  formatearUsd,
  obtenerSesionesRequierenDiagnostica,
  type RecordatorioAlerta,
} from '../utils/panelOperativo';
import {
  contarSesionesPendientesConsulta,
  sesionTieneCamposPendientesConsulta,
} from '../utils/imagenConsulta';
import { generarCodigoInvitacionParaArtista } from '../utils/invitacionUrl';
import { calcularMonitoreoOrigen } from '../utils/monitoreoOrigen';
import { leerUltimoBackupLocal } from '../utils/backupLocal';
import {
  BinderClip,
  DinkyMotionButton,
  EstadoMetalBadge,
  MetalBadge,
} from './DinkyMotifs';
import { calcularFaltantesSesion } from '../utils/flujoCliente';
import { HorarioRelojWidget } from './HorarioRelojWidget';
import { InvitacionQrCard } from './InvitacionQrCard';
import { ModoSesionModal } from './ModoSesionModal';
import { RecordatoriosLista } from './RecordatoriosView';

function capitalizarPrimera(texto: string): string {
  if (!texto) return '';
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function extraerMensajeError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  if (err.message.startsWith('{')) {
    try {
      const parsed = JSON.parse(err.message) as { error?: string };
      return parsed.error || fallback;
    } catch {
      return fallback;
    }
  }
  return err.message || fallback;
}

interface HoyViewProps {
  onVerDetalleSesion: (sesionId: string) => void;
  onNavegarRecordatorio: (destino: DestinoRecordatorio) => void;
  onIrARecordatorios: () => void;
  onIrASesiones?: () => void;
  artistaUidFiltro?: string | null;
  esDueno?: boolean;
  perfilActual?: ArtistaSesionActual | null;
  perfilEstudio?: PerfilEstudio | null;
  artistas?: Artista[];
}

export const HoyView: React.FC<HoyViewProps> = ({
  onVerDetalleSesion,
  onNavegarRecordatorio,
  onIrARecordatorios,
  onIrASesiones,
  artistaUidFiltro = null,
  esDueno = true,
  perfilActual = null,
  perfilEstudio = null,
  artistas = [],
}) => {
  const { t, regionLocale } = useTranslation();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [sesiones, setSesiones] = useState<Sesion[]>([]);
  const [capturas, setCapturas] = useState<CapturaInvitado[]>([]);
  const [horarioArtista, setHorarioArtista] = useState<HorarioArtista | null>(null);
  const [turnos, setTurnos] = useState<TurnoTrabajo[]>([]);
  const [enlaceActivo, setEnlaceActivo] = useState<boolean | null>(null);
  const [alertas, setAlertas] = useState<RecordatorioAlerta[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [calculadoEn, setCalculadoEn] = useState<Date>(() => new Date());
  const [sesionModoId, setSesionModoId] = useState<string | null>(null);
  const [iniciandoSesionId, setIniciandoSesionId] = useState<string | null>(null);
  const [avisoModoSesion, setAvisoModoSesion] = useState<string | null>(null);

  const uidPropio = perfilActual?.uid?.trim() ?? '';
  const handleEstadoEnlaceChange = useCallback((activo: boolean) => {
    setEnlaceActivo(activo);
  }, []);

  const cargarVistaHoy = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const uidConsulta = (artistaUidFiltro ?? '').trim() || uidPropio;
      const [resOperativo, resCapturas, resHorario, resTurnos] = await Promise.allSettled([
        obtenerDatosParaPanelOperativo({
          artistaUidFiltro,
          esDueno,
        }),
        obtenerCapturasInvitadosUnaVez({
          esDueno: Boolean(esDueno && !artistaUidFiltro),
          artistaUid: uidConsulta,
        }),
        uidPropio ? obtenerHorarioArtista(uidPropio) : Promise.resolve(null),
        uidPropio
          ? obtenerTurnosTrabajo({
              esDueno: false,
              artistaUid: uidPropio,
            })
          : Promise.resolve([]),
      ]);

      if (resOperativo.status === 'rejected') {
        throw resOperativo.reason;
      }

      const datos = resOperativo.value;
      const ultimoBackup = leerUltimoBackupLocal();
      const ahora = new Date();
      const listaAlertasRaw = calcularRecordatoriosOperativos({
        clientes: datos.clientes,
        sesiones: datos.sesiones,
        erroresCount: datos.erroresCount,
        erroresAproximado: datos.erroresAproximado,
        ultimoBackupIso: ultimoBackup?.exportadoEn ?? null,
        ahora,
      });
      const listaAlertas =
        esDueno === false
          ? listaAlertasRaw.filter(
              (a) =>
                a.id !== 'sin_backup_semana' && a.id !== 'errores_sin_revisar',
            )
          : listaAlertasRaw;
      setClientes(datos.clientes);
      setSesiones(datos.sesiones);
      setCapturas(resCapturas.status === 'fulfilled' ? resCapturas.value : []);
      setHorarioArtista(resHorario.status === 'fulfilled' ? resHorario.value : null);
      setTurnos(resTurnos.status === 'fulfilled' ? resTurnos.value : []);
      setAlertas(listaAlertas);
      setCalculadoEn(ahora);
    } catch (err) {
      setError(
        extraerMensajeError(
          err,
          'No se pudo cargar el resumen del día. Intenta de nuevo.',
        ),
      );
    } finally {
      setCargando(false);
    }
  }, [artistaUidFiltro, esDueno, uidPropio]);

  useEffect(() => {
    void cargarVistaHoy();
  }, [cargarVistaHoy]);

  const monitoreoOrigen = useMemo(
    () => calcularMonitoreoOrigen({ sesiones, capturas }),
    [sesiones, capturas],
  );

  const configInvitacion = useMemo(() => {
    const nombreEstudio = perfilEstudio?.nombreTatuador?.trim() || BRAND_CONFIG.nombreEstudio;
    if (esDueno) {
      return {
        codigoSugerido: BRAND_CONFIG.slugInvitacion,
        artistaId: '',
        nombrePublico: nombreEstudio,
        nombreEstudio,
        whatsappPublico: perfilEstudio?.whatsapp || perfilEstudio?.telefono || '',
        correoPublico: perfilEstudio?.correo || perfilActual?.correo || '',
        instagram: perfilEstudio?.instagram || '',
      };
    }
    const fichaArtista = artistas.find((a) => a.UID === uidPropio);
    const nombre = fichaArtista?.Nombre || perfilActual?.nombre || 'Tatuador';
    return {
      codigoSugerido: generarCodigoInvitacionParaArtista(nombre, uidPropio),
      artistaId: uidPropio,
      nombrePublico: nombre,
      nombreEstudio,
      whatsappPublico: fichaArtista?.Teléfono || perfilEstudio?.whatsapp || '',
      correoPublico: fichaArtista?.Correo || perfilActual?.correo || '',
      instagram: perfilEstudio?.instagram || '',
    };
  }, [esDueno, perfilEstudio, perfilActual, artistas, uidPropio]);

  const mapaClientes = useMemo(() => construirMapaClientes(clientes), [clientes]);

  const hoyYmd = useMemo(
    () => fechaLocalHoyYYYYMMDD(calculadoEn),
    [calculadoEn],
  );

  const citasHoy = useMemo(() => {
    return sesiones
      .filter((s) => esMismaFechaHoy(s.Fecha_sesión, hoyYmd))
      .sort((a, b) => {
        const ha = extraerHoraDeSesion(a);
        const hb = extraerHoraDeSesion(b);
        const ka = ha === 'Sin hora' ? '99:99' : ha;
        const kb = hb === 'Sin hora' ? '99:99' : hb;
        if (ka !== kb) return ka.localeCompare(kb);
        return a.ID_sesion.localeCompare(b.ID_sesion);
      });
  }, [sesiones, hoyYmd]);

  const citasHoyActivas = useMemo(
    () => citasHoy.filter((s) => s.Estado !== 'Cancelada'),
    [citasHoy],
  );

  const citasHoyCanceladas = citasHoy.length - citasHoyActivas.length;

  const citasHoyConfirmadas = useMemo(
    () => citasHoyActivas.filter((s) => s.Estado === 'Confirmada').length,
    [citasHoyActivas],
  );

  const citasHoyPendientes = useMemo(
    () => citasHoyActivas.filter((s) => s.Estado === 'Pendiente').length,
    [citasHoyActivas],
  );

  const sesionDestacadaHoy = useMemo(() => {
    return (
      citasHoyActivas.find((s) => s.Estado === 'En proceso') ??
      citasHoyActivas.find(
        (s) => s.Estado === 'Confirmada' || s.Estado === 'Pendiente',
      ) ??
      null
    );
  }, [citasHoyActivas]);

  const sesionEnModo = useMemo(
    () => (sesionModoId ? sesiones.find((s) => s.ID_sesion === sesionModoId) ?? null : null),
    [sesionModoId, sesiones],
  );

  const actualizarEstadoLaboralBestEffort = useCallback(
    async (nuevoEstado: 'activo' | 'en_sesion') => {
      if (!uidPropio || !horarioArtista) return;
      try {
        const actualizado = await guardarHorarioArtista({
          ...horarioArtista,
          Artista_ID: uidPropio,
          Estado_laboral: nuevoEstado,
        });
        setHorarioArtista(actualizado);
      } catch {
        // Mejor esfuerzo: no bloquear el flujo de sesión
      }
    },
    [uidPropio, horarioArtista],
  );

  const handleEmpezarOContinuarSesion = useCallback(
    async (sesion: Sesion) => {
      setAvisoModoSesion(null);
      if (sesion.Estado === 'En proceso') {
        setSesionModoId(sesion.ID_sesion);
        return;
      }
      setIniciandoSesionId(sesion.ID_sesion);
      try {
        const res = await iniciarSesionReal(sesion);
        setSesiones((prev) =>
          prev.map((item) =>
            item.ID_sesion === sesion.ID_sesion ? { ...item, ...res } : item,
          ),
        );
        void actualizarEstadoLaboralBestEffort('en_sesion');
        setSesionModoId(sesion.ID_sesion);
      } catch (err) {
        setError(
          extraerMensajeError(
            err,
            'No se pudo iniciar la sesión. Intenta de nuevo.',
          ),
        );
      } finally {
        setIniciandoSesionId(null);
      }
    },
    [actualizarEstadoLaboralBestEffort],
  );

  const handleSesionCerradaDesdeModo = useCallback(
    (sesionActualizada: Sesion) => {
      setSesiones((prev) =>
        prev.map((item) =>
          item.ID_sesion === sesionActualizada.ID_sesion
            ? sesionActualizada
            : item,
        ),
      );
      setSesionModoId(null);
      setAvisoModoSesion(t('flujo.modo.cerradoOk'));
      void actualizarEstadoLaboralBestEffort('activo');
    },
    [actualizarEstadoLaboralBestEffort, t],
  );

  const ingresosDia = useMemo(
    () => calcularIngresosEstimadosDia(citasHoyActivas),
    [citasHoyActivas],
  );

  const pendientesConfirmar = useMemo(() => {
    return sesiones
      .filter((s) => s.Estado === 'Pendiente')
      .sort((a, b) => {
        const fa = (a.Fecha_sesión || '').trim() || '9999-99-99';
        const fb = (b.Fecha_sesión || '').trim() || '9999-99-99';
        if (fa !== fb) return fa.localeCompare(fb);
        return a.ID_sesion.localeCompare(b.ID_sesion);
      });
  }, [sesiones]);

  const diagnosticasPendientes = useMemo(
    () => obtenerSesionesRequierenDiagnostica(sesiones, clientes),
    [sesiones, clientes],
  );

  const sesionesPendientesConsulta = useMemo(
    () => sesiones.filter((s) => sesionTieneCamposPendientesConsulta(s)),
    [sesiones],
  );
  const pendientesConsultaCount = contarSesionesPendientesConsulta(sesiones);

  const fechaLegible = capitalizarPrimera(
    formatFecha(calculadoEn, regionLocale, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
  );
  const horaCalculo = formatHora(calculadoEn, regionLocale, {
    hour: '2-digit',
    minute: '2-digit',
  });

  const subtituloIngresos = useMemo(() => {
    if (citasHoyActivas.length === 0) return 'Sin citas activas hoy';
    const partes: string[] = [];
    if (ingresosDia.conAcordado > 0) {
      partes.push(`${ingresosDia.conAcordado} acordado${ingresosDia.conAcordado === 1 ? '' : 's'}`);
    }
    if (ingresosDia.conEstimado > 0) {
      partes.push(`${ingresosDia.conEstimado} estimado${ingresosDia.conEstimado === 1 ? '' : 's'}`);
    }
    if (ingresosDia.sinMonto > 0) {
      partes.push(`${ingresosDia.sinMonto} sin monto`);
    }
    return partes.join(' · ') || 'USD referencial';
  }, [citasHoyActivas.length, ingresosDia]);

  return (
    <div className="space-y-6">
      {/* Encabezado contextual sobre fondo oscuro */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-sm font-medium text-[var(--color-texto-claro)]">{fechaLegible}</div>
          <div className="text-xs text-[var(--color-texto-claro-suave)] flex flex-wrap items-center gap-2">
            <span>Corte calculado al abrir la pantalla</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums font-mono text-[var(--color-papel)]">
              {horaCalculo}
            </span>
          </div>
        </div>
        <DinkyMotionButton
          type="button"
          disabled={cargando}
          onClick={() => void cargarVistaHoy()}
          className="self-start sm:self-auto px-4 py-2 border border-[var(--color-borde)]/60 bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] hover:border-[var(--color-acento)]/70 disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${cargando ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {cargando ? 'Actualizando...' : 'Actualizar'}
        </DinkyMotionButton>
      </div>

      {error && (
        <div className="p-4 bg-[var(--color-error)]/20 border border-[var(--color-error-claro)]/40 rounded-[4px] text-xs text-[var(--color-error-borde)]">
          {error}
        </div>
      )}

      {!cargando && pendientesConsultaCount > 0 && (
        <div
          role="alert"
          className="p-4 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[var(--color-advertencia-oscuro)]"
        >
          <p className="text-xs sm:text-sm font-medium">
            Tienes {pendientesConsultaCount}{' '}
            {pendientesConsultaCount === 1
              ? 'sesión con campos pendientes de completar en consulta.'
              : 'sesiones con campos pendientes de completar en consulta.'}
          </p>
          {sesionesPendientesConsulta[0] && (
            <DinkyMotionButton
              type="button"
              onClick={() =>
                onVerDetalleSesion(sesionesPendientesConsulta[0].ID_sesion)
              }
              className="self-start sm:self-auto px-3.5 py-1.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] whitespace-nowrap inline-flex items-center gap-1.5"
            >
              Revisar primera
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </DinkyMotionButton>
          )}
        </div>
      )}

      {/* Resumen del día */}
      <section
        aria-label="Resumen del día"
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <div className="dinky-paper-sheet p-5">
          <div className="text-xs font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
            Citas de hoy
          </div>
          <div className="mt-2 text-3xl font-bold text-[var(--color-texto-oscuro)] tabular-nums font-display">
            {cargando ? '—' : citasHoyActivas.length}
          </div>
          <div className="mt-1 text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums">
            {cargando
              ? 'Calculando...'
              : citasHoy.length === 0
                ? 'Agenda libre por hoy'
                : `${citasHoyConfirmadas} confirmada${citasHoyConfirmadas === 1 ? '' : 's'} · ${citasHoyPendientes} pendiente${citasHoyPendientes === 1 ? '' : 's'}${
                    citasHoyCanceladas > 0
                      ? ` · ${citasHoyCanceladas} cancelada${citasHoyCanceladas === 1 ? '' : 's'}`
                      : ''
                  }`}
          </div>
        </div>

        <div className="dinky-paper-sheet p-5">
          <div className="text-xs font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
            Ingresos estimados
          </div>
          <div className="mt-2 text-3xl font-bold text-[var(--color-acento-secundario)] tabular-nums font-display">
            {cargando ? '—' : formatearUsd(ingresosDia.totalUsd)}
          </div>
          <div className="mt-1 text-xs text-[var(--color-texto-oscuro-suave)]">{subtituloIngresos}</div>
        </div>

        <div className="dinky-paper-sheet p-5">
          <div className="text-xs font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
            Sesiones pendientes
          </div>
          <div className="mt-2 text-3xl font-bold text-[var(--color-advertencia)] tabular-nums font-display">
            {cargando ? '—' : pendientesConfirmar.length}
          </div>
          <div className="mt-1 text-xs text-[var(--color-texto-oscuro-suave)]">
            Por confirmar en toda la agenda
          </div>
        </div>
      </section>

      {/* Panel directo de Enlace de invitación + Reloj de horario fijo y control de turno */}
      {perfilActual && (
        <section
          aria-label="Enlace de invitación y horario de trabajo"
          className="dinky-paper-sheet p-5 sm:p-6 space-y-5"
        >
          <BinderClip />
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />
              <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                Enlace de invitación y turno
              </h2>
            </div>
            {onIrASesiones && (
              <button
                type="button"
                onClick={onIrASesiones}
                className="text-xs font-medium text-[var(--color-acento-secundario)] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                Ver registros ({monitoreoOrigen.entraronEnlace})
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-7 space-y-3">
              <InvitacionQrCard
                compact
                codigoSugerido={configInvitacion.codigoSugerido}
                artistaId={configInvitacion.artistaId}
                nombrePublico={configInvitacion.nombrePublico}
                nombreEstudio={configInvitacion.nombreEstudio}
                whatsappPublico={configInvitacion.whatsappPublico}
                correoPublico={configInvitacion.correoPublico}
                instagram={configInvitacion.instagram}
                onEstadoChange={handleEstadoEnlaceChange}
              />

              {/* Registro directo en la app (independiente de WhatsApp / correo) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="dinky-paper-inset px-3 py-2.5">
                  <div className="text-[10px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                    Entraron
                  </div>
                  <div className="mt-0.5 text-xl font-display font-bold text-[var(--color-texto-oscuro)] tabular-nums">
                    {cargando ? '—' : monitoreoOrigen.entraronEnlace}
                  </div>
                  <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">por enlace</div>
                </div>
                <div className="dinky-paper-inset px-3 py-2.5">
                  <div className="text-[10px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                    Pendientes
                  </div>
                  <div className="mt-0.5 text-xl font-display font-bold text-[var(--color-advertencia)] tabular-nums">
                    {cargando ? '—' : monitoreoOrigen.capturasPendientes}
                  </div>
                  <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">sin importar</div>
                </div>
                <div className="dinky-paper-inset px-3 py-2.5">
                  <div className="text-[10px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                    Arquetipos
                  </div>
                  <div className="mt-0.5 text-xl font-display font-bold text-[var(--color-acento-secundario)] tabular-nums">
                    {cargando ? '—' : monitoreoOrigen.arquetipoPorEnlace}
                  </div>
                  <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">
                    {monitoreoOrigen.tasaArquetipoEnlacePct}% del enlace
                  </div>
                </div>
                <div className="dinky-paper-inset px-3 py-2.5">
                  <div className="text-[10px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                    Solicitudes
                  </div>
                  <div className="mt-0.5 text-xl font-display font-bold text-[var(--color-exito)] tabular-nums">
                    {cargando ? '—' : monitoreoOrigen.agendadoPorEnlace}
                  </div>
                  <div className="text-[10px] text-[var(--color-texto-oscuro-suave)]">
                    {monitoreoOrigen.tasaCitaEnlacePct}% del enlace
                  </div>
                </div>
              </div>
            </div>

            <div className="xl:col-span-5">
              <HorarioRelojWidget
                artistaUid={uidPropio}
                horarioInicial={horarioArtista}
                turnos={turnos}
                monitoreo={monitoreoOrigen}
                enlaceActivo={enlaceActivo}
                invitacionCodigo={configInvitacion.codigoSugerido}
                nombrePublicoFallback={configInvitacion.nombrePublico}
                nombreEstudioFallback={configInvitacion.nombreEstudio}
                whatsappFallback={configInvitacion.whatsappPublico}
                correoFallback={configInvitacion.correoPublico}
                instagramFallback={configInvitacion.instagram}
                cargando={cargando}
                onHorarioActualizado={setHorarioArtista}
                onTurnosActualizados={setTurnos}
                onEnlaceEstadoSync={handleEstadoEnlaceChange}
              />
            </div>
          </div>
        </section>
      )}

      {/* Monitoreo separado: Enlace de invitación vs. Presencial */}
      <section
        aria-label="Comparativa enlace vs presencial"
        className="dinky-paper-sheet p-5 sm:p-6 space-y-4"
      >
        <BinderClip />
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />
            <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              Origen: Enlace vs. Presencial
            </h2>
          </div>
          <span className="text-[11px] text-[var(--color-texto-oscuro-suave)]">
            Sin duplicar capturas importadas
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="dinky-paper-inset p-4 space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                Test de arquetipo
              </span>
              <span className="font-mono text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums">
                Total: {cargando ? '—' : monitoreoOrigen.totalArquetipos}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[var(--color-texto-oscuro)]/10 overflow-hidden flex">
              <div
                className="bg-[var(--color-acento-secundario)] h-full transition-all"
                style={{
                  width: `${
                    monitoreoOrigen.totalArquetipos > 0
                      ? monitoreoOrigen.participacionArquetipoEnlacePct
                      : 0
                  }%`,
                }}
              />
              <div
                className="bg-[var(--color-texto-oscuro)] h-full transition-all"
                style={{
                  width: `${
                    monitoreoOrigen.totalArquetipos > 0
                      ? 100 - monitoreoOrigen.participacionArquetipoEnlacePct
                      : 0
                  }%`,
                }}
              />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <div className="flex items-center gap-1.5 text-[var(--color-texto-oscuro-suave)]">
                  <span className="w-2 h-2 rounded-full bg-[var(--color-acento-secundario)]" aria-hidden="true" />
                  Por enlace
                </div>
                <div className="font-mono font-bold text-[var(--color-texto-oscuro)] tabular-nums mt-0.5">
                  {cargando ? '—' : monitoreoOrigen.arquetipoPorEnlace} ({monitoreoOrigen.participacionArquetipoEnlacePct}%)
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[var(--color-texto-oscuro-suave)]">
                  <span className="w-2 h-2 rounded-full bg-[var(--color-texto-oscuro)]" aria-hidden="true" />
                  Presencial
                </div>
                <div className="font-mono font-bold text-[var(--color-texto-oscuro)] tabular-nums mt-0.5">
                  {cargando ? '—' : monitoreoOrigen.arquetipoPresencial} ({monitoreoOrigen.totalArquetipos > 0 ? 100 - monitoreoOrigen.participacionArquetipoEnlacePct : 0}%)
                </div>
              </div>
            </div>
          </div>

          <div className="dinky-paper-inset p-4 space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                Agendamientos / citas
              </span>
              <span className="font-mono text-xs text-[var(--color-texto-oscuro-suave)] tabular-nums">
                Total: {cargando ? '—' : monitoreoOrigen.totalAgendados}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[var(--color-texto-oscuro)]/10 overflow-hidden flex">
              <div
                className="bg-[var(--color-acento-secundario)] h-full transition-all"
                style={{
                  width: `${
                    monitoreoOrigen.totalAgendados > 0
                      ? monitoreoOrigen.participacionCitaEnlacePct
                      : 0
                  }%`,
                }}
              />
              <div
                className="bg-[var(--color-texto-oscuro)] h-full transition-all"
                style={{
                  width: `${
                    monitoreoOrigen.totalAgendados > 0
                      ? 100 - monitoreoOrigen.participacionCitaEnlacePct
                      : 0
                  }%`,
                }}
              />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <div className="flex items-center gap-1.5 text-[var(--color-texto-oscuro-suave)]">
                  <span className="w-2 h-2 rounded-full bg-[var(--color-acento-secundario)]" aria-hidden="true" />
                  Por enlace
                </div>
                <div className="font-mono font-bold text-[var(--color-texto-oscuro)] tabular-nums mt-0.5">
                  {cargando ? '—' : monitoreoOrigen.agendadoPorEnlace} ({monitoreoOrigen.participacionCitaEnlacePct}%)
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[var(--color-texto-oscuro-suave)]">
                  <span className="w-2 h-2 rounded-full bg-[var(--color-texto-oscuro)]" aria-hidden="true" />
                  Presencial
                </div>
                <div className="font-mono font-bold text-[var(--color-texto-oscuro)] tabular-nums mt-0.5">
                  {cargando ? '—' : monitoreoOrigen.agendadoPresencial} ({monitoreoOrigen.totalAgendados > 0 ? 100 - monitoreoOrigen.participacionCitaEnlacePct : 0}%)
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna principal: Citas de hoy + Pendientes de confirmar */}
        <div className="lg:col-span-7 space-y-6">
          <section className="dinky-paper-sheet p-5 sm:p-6 space-y-4">
            <BinderClip />
            <div className="flex items-center justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3.5">
              <div className="flex items-center gap-2">
                <CalendarCheck
                  className="w-4 h-4 text-[var(--color-acento-secundario)]"
                  aria-hidden="true"
                />
                <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                  Citas de hoy
                </h2>
                {!cargando && (
                  <MetalBadge
                    label={String(citasHoy.length)}
                    tono={citasHoyActivas.length > 0 ? 'ok' : 'neutral'}
                  />
                )}
              </div>
              <span className="text-[11px] font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums">
                {hoyYmd}
              </span>
            </div>

            {avisoModoSesion && (
              <div
                role="status"
                className="p-3 rounded-[4px] border border-[var(--color-exito-borde)] bg-[var(--color-exito-fondo)] text-xs text-[var(--color-exito)] font-medium"
              >
                {avisoModoSesion}
              </div>
            )}

            {!cargando && sesionDestacadaHoy && (() => {
              const cliDest = buscarClienteDeSesion(sesionDestacadaHoy, mapaClientes);
              const nombreDest = cliDest?.Nombre || sesionDestacadaHoy.Correo_cliente;
              const faltantesDest = calcularFaltantesSesion(sesionDestacadaHoy, cliDest);
              const enProceso = sesionDestacadaHoy.Estado === 'En proceso';
              return (
                <div className="p-3.5 rounded-[4px] border border-[var(--color-acento-secundario)]/40 bg-[var(--color-papel-claro)]/85 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-semibold text-[var(--color-texto-oscuro)]">
                      {t('flujo.hoyBanner', { nombre: nombreDest })}
                    </p>
                    <p className="text-[11px] font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums">
                      {extraerHoraDeSesion(sesionDestacadaHoy)} · {sesionDestacadaHoy.Estado} · {sesionDestacadaHoy.ID_sesion}
                    </p>
                    {faltantesDest.length > 0 && (
                      <p className="text-[11px] text-[var(--color-advertencia)]">
                        {t('flujo.faltan', { items: faltantesDest.join(', ') })}
                      </p>
                    )}
                  </div>
                  <DinkyMotionButton
                    type="button"
                    disabled={iniciandoSesionId === sesionDestacadaHoy.ID_sesion}
                    onClick={() => void handleEmpezarOContinuarSesion(sesionDestacadaHoy)}
                    className="shrink-0 min-h-[38px] px-4 py-2 text-xs font-semibold rounded-[4px] bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] hover:bg-[var(--color-acento-secundario-oscuro)] inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {enProceso
                        ? t('flujo.btn.continuarSesion')
                        : t('flujo.btn.empezarSesion')}
                    </span>
                  </DinkyMotionButton>
                </div>
              );
            })()}

            {cargando ? (
              <div className="space-y-2.5">
                <div className="h-12 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
                <div className="h-12 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
              </div>
            ) : citasHoy.length === 0 ? (
              <div className="dinky-paper-inset p-6 text-center">
                <p className="text-sm font-medium text-[var(--color-texto-oscuro)]">
                  No tienes citas programadas para hoy.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto -mx-2 px-2">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--color-texto-oscuro)]/15 text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                      <th className="py-2 pr-3 whitespace-nowrap">Hora</th>
                      <th className="py-2 pr-3 whitespace-nowrap">Cliente</th>
                      <th className="py-2 pr-3 whitespace-nowrap">Estado</th>
                      <th className="py-2 text-right whitespace-nowrap">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-texto-oscuro)]/12 text-xs sm:text-sm">
                    {citasHoy.map((s) => {
                      const cli = buscarClienteDeSesion(s, mapaClientes);
                      const faltantes =
                        s.Estado !== 'Cancelada'
                          ? calcularFaltantesSesion(s, cli)
                          : [];
                      const puedeIniciar =
                        s.Estado === 'Pendiente' ||
                        s.Estado === 'Confirmada' ||
                        s.Estado === 'En proceso';
                      return (
                        <tr
                          key={s.ID_sesion}
                          className="hover:bg-[var(--color-papel-claro)]/70 transition-colors align-top"
                        >
                          <td className="py-3 pr-3 font-mono text-xs tabular-nums text-[var(--color-texto-oscuro-suave)] whitespace-nowrap">
                            {extraerHoraDeSesion(s)}
                          </td>
                          <td className="py-3 pr-3 min-w-[160px]">
                            <div className="font-medium text-[var(--color-texto-oscuro)] truncate max-w-[210px]">
                              {cli?.Nombre || s.Correo_cliente}
                            </div>
                            <div className="font-mono text-[11px] text-[var(--color-texto-oscuro-suave)] tabular-nums">
                              {s.ID_sesion} · {s.Zona || 'Por definir'}
                            </div>
                            {faltantes.length > 0 && (
                              <div className="text-[11px] text-[var(--color-advertencia)] mt-0.5 leading-snug">
                                {t('flujo.faltan', { items: faltantes.join(', ') })}
                              </div>
                            )}
                          </td>
                          <td className="py-3 pr-3 whitespace-nowrap">
                            <EstadoMetalBadge estado={s.Estado} />
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            <div className="inline-flex flex-col items-end gap-1.5">
                              {puedeIniciar && (
                                <button
                                  type="button"
                                  disabled={iniciandoSesionId === s.ID_sesion}
                                  onClick={() => void handleEmpezarOContinuarSesion(s)}
                                  className="min-h-[30px] px-2.5 py-1 text-[11px] font-semibold rounded-[4px] bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] hover:bg-[var(--color-acento-secundario-oscuro)] inline-flex items-center gap-1 disabled:opacity-50"
                                >
                                  <Play className="w-3 h-3" aria-hidden="true" />
                                  <span>
                                    {s.Estado === 'En proceso'
                                      ? t('flujo.btn.continuarSesion')
                                      : t('flujo.btn.empezarSesion')}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onVerDetalleSesion(s.ID_sesion)}
                                className="min-h-[26px] text-xs font-medium text-[var(--color-acento-secundario)] hover:underline inline-flex items-center gap-1"
                              >
                                Ver detalle
                                <ArrowRight className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {sesionEnModo && (
              <ModoSesionModal
                sesion={sesionEnModo}
                cliente={buscarClienteDeSesion(sesionEnModo, mapaClientes)}
                onClose={() => setSesionModoId(null)}
                onSesionCerrada={handleSesionCerradaDesdeModo}
              />
            )}
          </section>

          <section className="dinky-paper-sheet p-5 sm:p-6 space-y-4">
            <BinderClip />
            <div className="flex items-center justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3.5">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[var(--color-advertencia)]" aria-hidden="true" />
                <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                  Citas pendientes de confirmar
                </h2>
                {!cargando && (
                  <MetalBadge
                    label={String(pendientesConfirmar.length)}
                    tono={pendientesConfirmar.length > 0 ? 'alerta' : 'ok'}
                  />
                )}
              </div>
              {pendientesConfirmar.length > 8 && (
                <button
                  type="button"
                  onClick={() =>
                    onNavegarRecordatorio({
                      vista: 'sesiones',
                      filtroEstado: 'Pendiente',
                    })
                  }
                  className="text-xs font-medium text-[var(--color-acento-secundario)] hover:underline whitespace-nowrap"
                >
                  Ver todas
                </button>
              )}
            </div>

            {cargando ? (
              <div className="space-y-2.5">
                <div className="h-12 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
                <div className="h-12 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
              </div>
            ) : pendientesConfirmar.length === 0 ? (
              <div className="dinky-paper-inset p-5 text-center">
                <p className="text-xs sm:text-sm text-[var(--color-texto-oscuro-suave)]">
                  No hay citas pendientes de confirmar.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--color-texto-oscuro)]/12 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] bg-[var(--color-papel-claro)]/50">
                {pendientesConfirmar.slice(0, 8).map((s) => {
                  const cli = buscarClienteDeSesion(s, mapaClientes);
                  return (
                    <div
                      key={s.ID_sesion}
                      className="px-3.5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:bg-[var(--color-papel)]/45 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[var(--color-texto-oscuro)] truncate">
                          {cli?.Nombre || s.Correo_cliente}
                        </div>
                        <div className="text-xs text-[var(--color-texto-oscuro-suave)] flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                          <span className="font-mono tabular-nums">
                            {s.Fecha_sesión || 'Sin fecha'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{s.Zona || 'Zona por definir'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{s.ID_sesion}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onVerDetalleSesion(s.ID_sesion)}
                        className="self-start sm:self-auto text-xs font-medium text-[var(--color-acento-secundario)] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        Ver detalle
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Columna secundaria: Recordatorios pendientes + Sesiones diagnósticas */}
        <div className="lg:col-span-5 space-y-6">
          <section className="dinky-paper-sheet p-5 sm:p-6 space-y-4">
            <BinderClip />
            <div className="flex items-center justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3.5">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                  Recordatorios
                </h2>
                {!cargando && (
                  <MetalBadge
                    label={String(alertas.length)}
                    tono={alertas.length > 0 ? 'alerta' : 'ok'}
                  />
                )}
              </div>
              <button
                type="button"
                onClick={onIrARecordatorios}
                className="text-xs font-medium text-[var(--color-acento-secundario)] hover:underline whitespace-nowrap"
              >
                Abrir panel
              </button>
            </div>

            {cargando ? (
              <div className="space-y-2.5">
                <div className="h-14 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
                <div className="h-14 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
              </div>
            ) : (
              <RecordatoriosLista
                alertas={alertas}
                onNavegarRecordatorio={onNavegarRecordatorio}
                compacto
              />
            )}
          </section>

          <section className="dinky-paper-sheet p-5 sm:p-6 space-y-4">
            <BinderClip />
            <div className="flex items-center justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3.5">
              <div className="flex items-center gap-2">
                <Stethoscope
                  className="w-4 h-4 text-[var(--color-acento-secundario)]"
                  aria-hidden="true"
                />
                <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                  Requieren diagnóstica
                </h2>
                {!cargando && (
                  <MetalBadge
                    label={String(diagnosticasPendientes.length)}
                    tono={diagnosticasPendientes.length > 0 ? 'cobre' : 'ok'}
                  />
                )}
              </div>
              {diagnosticasPendientes.length > 6 && (
                <button
                  type="button"
                  onClick={() =>
                    onNavegarRecordatorio({
                      vista: 'sesiones',
                      filtroEspecial: 'diagnostica',
                    })
                  }
                  className="text-xs font-medium text-[var(--color-acento-secundario)] hover:underline whitespace-nowrap"
                >
                  Ver todas
                </button>
              )}
            </div>

            {cargando ? (
              <div className="space-y-2.5">
                <div className="h-14 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
              </div>
            ) : diagnosticasPendientes.length === 0 ? (
              <div className="dinky-paper-inset p-5 text-center">
                <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                  Ninguna sesión activa requiere sesión diagnóstica adicional.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {diagnosticasPendientes.slice(0, 6).map((item) => (
                  <div
                    key={item.sesion.ID_sesion}
                    className="dinky-paper-inset p-3.5 border border-[var(--color-texto-oscuro)]/15 rounded-[4px] space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-[var(--color-texto-oscuro)] truncate">
                          {item.cliente?.Nombre || item.sesion.Correo_cliente}
                        </div>
                        <div className="text-[11px] font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums">
                          {item.sesion.ID_sesion} ·{' '}
                          {item.sesion.Fecha_sesión || 'Sin fecha'}
                        </div>
                      </div>
                      <EstadoMetalBadge estado={item.sesion.Estado} />
                    </div>
                    <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                      {item.motivo}
                    </p>
                    <button
                      type="button"
                      onClick={() => onVerDetalleSesion(item.sesion.ID_sesion)}
                      className="text-xs font-medium text-[var(--color-acento-secundario)] hover:underline inline-flex items-center gap-1"
                    >
                      Ver detalle
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
