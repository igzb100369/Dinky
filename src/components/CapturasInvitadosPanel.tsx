import React, { useEffect, useMemo, useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';
import { formatFecha } from '../utils/formatoRegional';
import { useTranslation } from '../i18n';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  ExternalLink,
  Loader2,
  MessageCircle,
  Radio,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { normalizarCorreo } from '../engine/archetypeEngine';
import {
  actualizarSesion,
  crearCliente,
  crearSesion,
  eliminarCapturaInvitado,
  marcarCapturaInvitadoImportada,
  obtenerCapturaInvitadoPorId,
  suscribirCapturasInvitados,
} from '../services/dinkyDb';
import type {
  CapturaInvitado,
  Cliente,
  EstadoCapturaInvitado,
  Sesion,
} from '../types/dinky';
import { extraerIdEnvioDeNotas } from '../utils/invitacionExport';
import {
  actualizarVerbalizacionEnNotas,
  calcularSintesisPublica,
  VERBALIZACION_VACIA,
} from '../utils/verbalizacion';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';

interface CapturasInvitadosPanelProps {
  clientes: Cliente[];
  sesiones: Sesion[];
  artistaActualUid: string;
  esDueno: boolean;
  onImportado: (sesion: Sesion, clienteNombre: string, fueClienteNuevo: boolean) => void;
  onVerDetalleSesion?: (sesionId: string) => void;
}

const INFO_ESTADO: Record<
  EstadoCapturaInvitado,
  { etiqueta: string; dotClass: string; textClass: string }
> = {
  entrada: {
    etiqueta: 'Entró al enlace',
    dotClass: 'bg-[var(--color-tinta-acento-claro)]',
    textClass: 'text-[var(--color-tinta-acento)]',
  },
  en_progreso: {
    etiqueta: 'En progreso',
    dotClass: 'bg-amber-500',
    textClass: 'text-[var(--color-advertencia)]',
  },
  arquetipo_listo: {
    etiqueta: 'Arquetipo listo',
    dotClass: 'bg-[var(--color-acento-secundario)]',
    textClass: 'text-[var(--color-acento-secundario)]',
  },
  cita_solicitada: {
    etiqueta: 'Cita solicitada',
    dotClass: 'bg-emerald-600',
    textClass: 'text-[var(--color-exito)]',
  },
  importada: {
    etiqueta: 'Importada',
    dotClass: 'bg-[var(--color-texto-oscuro-suave)]',
    textClass: 'text-[var(--color-texto-oscuro-suave)]',
  },
};

function formatearFechaHoraCorta(iso?: string): string {
  if (!iso) return 'Reciente';
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return 'Reciente';
  const diffMin = Math.floor((Date.now() - ms) / 60_000);
  if (diffMin < 1) return 'Hace un momento';
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `Hace ${diffH} h`;
  return formatFecha(ms, undefined, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function construirEnlaceWhatsAppSeguimiento(c: CapturaInvitado): string {
  const digitos = (c.Telefono || '').replace(/\D/g, '');
  if (digitos.length < 7) return '';
  const saludo = c.Nombre ? `Hola ${c.Nombre}` : 'Hola';
  const contexto = c.Arquetipo
    ? `vi que descubriste tu arquetipo (${c.Arquetipo})`
    : c.Idea
      ? `vi tu idea de tatuaje`
      : `vi que entraste al enlace de ${BRAND_CONFIG.nombreCorto}`;
  const texto = `${saludo}, ${contexto} (Ref. ${c.ID_envio}). ¿Te ayudo a continuar o agendar tu consulta?`;
  return `https://wa.me/${digitos}?text=${encodeURIComponent(texto)}`;
}

function construirNotasDesdeCaptura(c: CapturaInvitado): string {
  const lineas: string[] = [];
  if (c.Idea.trim()) lineas.push(`Idea: ${c.Idea.trim()}`);
  if (c.Presupuesto.trim()) {
    lineas.push(`Presupuesto cliente: ${c.Presupuesto.trim()}`);
  }
  if (c.Invitacion_codigo) {
    lineas.push(`Invitación: ${c.Invitacion_codigo}`);
  }
  lineas.push(`[DINKY-REF:${c.ID_envio}]`);
  let base = lineas.join('\n');
  if (
    c.Intento_1.trim() ||
    c.Intento_2.trim() ||
    c.Categoria_verbalizacion.trim()
  ) {
    base = actualizarVerbalizacionEnNotas(base, {
      ...VERBALIZACION_VACIA,
      Intento_1: c.Intento_1.trim(),
      Intento_2: c.Intento_2.trim(),
      Categoria: c.Categoria_verbalizacion.trim(),
      Sintesis_figura: calcularSintesisPublica({
        intento1: c.Intento_1,
        intento2: c.Intento_2,
      }),
    });
  }
  return base;
}

export const CapturasInvitadosPanel: React.FC<CapturasInvitadosPanelProps> = ({
  clientes,
  sesiones,
  artistaActualUid,
  esDueno,
  onImportado,
  onVerDetalleSesion,
}) => {
  useTranslation();
  const [capturas, setCapturas] = useState<CapturaInvitado[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorLista, setErrorLista] = useState<string | null>(null);
  const [expandido, setExpandido] = useState(true);
  const [filtro, setFiltro] = useState<'pendientes' | 'importadas' | 'todas'>(
    'pendientes',
  );
  const [procesandoId, setProcesandoId] = useState<string | null>(null);
  const [eliminandoId, setEliminandoId] = useState<string | null>(null);
  const [confirmarEliminarId, setConfirmarEliminarId] = useState<string | null>(
    null,
  );
  const [correoManualPorId, setCorreoManualPorId] = useState<
    Record<string, string>
  >({});
  const [nombreManualPorId, setNombreManualPorId] = useState<
    Record<string, string>
  >({});
  const [errorAccion, setErrorAccion] = useState<{
    id: string;
    msg: string;
  } | null>(null);
  const [codigoBusqueda, setCodigoBusqueda] = useState('');
  const [buscandoCodigo, setBuscandoCodigo] = useState(false);
  const [estadoCodigo, setEstadoCodigo] = useState<{
    tipo: 'ok' | 'error';
    texto: string;
  } | null>(null);

  const handleBuscarPorCodigo = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = codigoBusqueda.trim().toUpperCase();
    // Extraer SOL-... incluso si el artista pegó un mensaje completo por error
    const match = raw.match(/SOL-[A-Z0-9]{8,20}/);
    const idEnvio = match ? match[0] : raw;
    if (!/^SOL-[A-Z0-9]{8,20}$/.test(idEnvio)) {
      setEstadoCodigo({
        tipo: 'error',
        texto: 'Pega un código válido con formato SOL-XXXXXXXXXXXX.',
      });
      return;
    }
    setBuscandoCodigo(true);
    setEstadoCodigo(null);
    try {
      const encontrada = await obtenerCapturaInvitadoPorId(idEnvio);
      if (!encontrada) {
        setEstadoCodigo({
          tipo: 'error',
          texto: `No encontramos ninguna ficha con el código ${idEnvio}.`,
        });
        return;
      }
      setCapturas((prev) => {
        const sinDup = prev.filter((item) => item.ID_envio !== encontrada.ID_envio);
        return [encontrada, ...sinDup];
      });
      setFiltro(encontrada.Estado === 'importada' ? 'importadas' : 'pendientes');
      setExpandido(true);
      setCodigoBusqueda('');
      setEstadoCodigo({
        tipo: 'ok',
        texto: `Ficha ${encontrada.ID_envio} cargada en el panel. Ya puedes importarla o descargar su .txt.`,
      });
    } catch (err) {
      setEstadoCodigo({
        tipo: 'error',
        texto:
          err instanceof Error
            ? err.message
            : 'No pudimos consultar ese código en este momento.',
      });
    } finally {
      setBuscandoCodigo(false);
    }
  };

  const descargarResumenCapturaTxt = (c: CapturaInvitado) => {
    const lineas = [
      `${BRAND_CONFIG.nombreEstudio} · Resumen de cédula`,
      `Código de referencia: ${c.ID_envio}`,
      `Estado: ${INFO_ESTADO[c.Estado]?.etiqueta ?? c.Estado}`,
      `Artista destino: ${c.Artista_nombre || 'Estudio general'}`,
      c.Nombre ? `Nombre: ${c.Nombre}` : '',
      c.Correo ? `Correo: ${c.Correo}` : '',
      c.Telefono ? `Teléfono: ${c.Telefono}` : '',
      c.Edad ? `Edad: ${c.Edad}` : '',
      c.Arquetipo ? `Arquetipo: ${c.Arquetipo}` : '',
      c.Estilo_recomendado ? `Estilo recomendado: ${c.Estilo_recomendado}` : '',
      c.Bloque_I ? `Bloque I: ${c.Bloque_I}` : '',
      c.Bloque_II ? `Bloque II: ${c.Bloque_II}` : '',
      c.Bloque_III ? `Bloque III: ${c.Bloque_III}` : '',
      c.Bloque_IV ? `Bloque IV: ${c.Bloque_IV}` : '',
      c.Intento_1 ? `Verbalización 1: ${c.Intento_1}` : '',
      c.Intento_2 ? `Verbalización 2: ${c.Intento_2}` : '',
      c.Fecha_tentativa ? `Fecha tentativa: ${c.Fecha_tentativa}` : '',
      c.Zona ? `Zona: ${c.Zona}` : '',
      c.Idea ? `Idea: ${c.Idea}` : '',
      c.Presupuesto ? `Presupuesto: ${c.Presupuesto}` : '',
    ].filter(Boolean);
    const blob = new Blob([lineas.join('\n')], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${BRAND_CONFIG.prefijoArchivo}-${c.ID_envio}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  useEffect(() => {
    if (!esDueno && !artistaActualUid.trim()) {
      setCapturas([]);
      setCargando(false);
      return;
    }
    setCargando(true);
    setErrorLista(null);
    const unsub = suscribirCapturasInvitados({
      esDueno,
      artistaUid: artistaActualUid,
      onData: (lista) => {
        setCapturas(lista);
        setCargando(false);
      },
      onError: () => {
        setErrorLista(
          'No pudimos cargar las capturas en este momento. Verifica tu conexión o recarga la página.',
        );
        setCargando(false);
      },
    });
    return () => unsub();
  }, [esDueno, artistaActualUid]);

  const conteos = useMemo(() => {
    let pendientes = 0;
    let conArquetipoOCita = 0;
    let importadas = 0;
    for (const c of capturas) {
      if (c.Estado === 'importada') {
        importadas += 1;
      } else {
        pendientes += 1;
        if (
          c.Estado === 'arquetipo_listo' ||
          c.Estado === 'cita_solicitada'
        ) {
          conArquetipoOCita += 1;
        }
      }
    }
    return { total: capturas.length, pendientes, conArquetipoOCita, importadas };
  }, [capturas]);

  const filtradas = useMemo(() => {
    if (filtro === 'pendientes') {
      return capturas.filter((c) => c.Estado !== 'importada');
    }
    if (filtro === 'importadas') {
      return capturas.filter((c) => c.Estado === 'importada');
    }
    return capturas;
  }, [capturas, filtro]);

  const buscarSesionVinculada = (c: CapturaInvitado): Sesion | null => {
    if (c.Sesion_ID) {
      const exacta = sesiones.find((s) => s.ID_sesion === c.Sesion_ID);
      if (exacta) return exacta;
    }
    const porRef = sesiones.find(
      (s) => extraerIdEnvioDeNotas(s.Notas_sesión) === c.ID_envio,
    );
    return porRef ?? null;
  };

  const buscarClienteVinculado = (
    c: CapturaInvitado,
    correoEfectivo: string,
  ): Cliente | null => {
    if (c.Cliente_ID) {
      const exacto = clientes.find((cli) => cli.ID_cliente === c.Cliente_ID);
      if (exacto) return exacto;
    }
    if (!correoEfectivo) return null;
    return (
      clientes.find((cli) => normalizarCorreo(cli.Correo) === correoEfectivo) ??
      null
    );
  };

  const handleConvertir = async (c: CapturaInvitado) => {
    const correoEfectivo = normalizarCorreo(
      c.Correo || correoManualPorId[c.ID_envio] || '',
    );
    const nombreEfectivo = (
      c.Nombre ||
      nombreManualPorId[c.ID_envio] ||
      ''
    ).trim();

    if (!correoEfectivo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoEfectivo)) {
      setErrorAccion({
        id: c.ID_envio,
        msg: 'Escribe un correo electrónico válido para crear o vincular la ficha sin duplicados.',
      });
      return;
    }
    if (!nombreEfectivo) {
      setErrorAccion({
        id: c.ID_envio,
        msg: 'Escribe el nombre del cliente antes de convertir esta captura.',
      });
      return;
    }

    setProcesandoId(c.ID_envio);
    setErrorAccion(null);
    try {
      const clienteExistente = buscarClienteVinculado(c, correoEfectivo);
      const sesionExistente = buscarSesionVinculada(c);
      const artistaAsignado = c.Artista_ID || artistaActualUid || '';

      let clienteId = clienteExistente?.ID_cliente ?? '';
      let clienteNombreFinal = clienteExistente?.Nombre || nombreEfectivo;
      let fueNuevo = false;

      if (!clienteExistente) {
        const edadNum = Number.parseInt(c.Edad, 10);
        const edadValida =
          Number.isFinite(edadNum) && edadNum >= 1 && edadNum <= 120
            ? edadNum
            : null;
        const nuevo = await crearCliente({
          Nombre: nombreEfectivo,
          Correo: correoEfectivo,
          Teléfono: c.Telefono || '',
          Nro_cedula: '',
          Edad: edadValida,
          Género: '',
          Canal_captacion: c.Invitacion_codigo
            ? `Invitación ${c.Invitacion_codigo}`
            : 'Enlace web',
          Alergias: '',
          Consentimiento: false,
          Tipo_cliente: 'Nuevo',
          Notas: `Convertido desde captura automática (Ref. ${c.ID_envio}).`,
          Estilo_deseado: '',
          Color_deseado: '',
          Nivel_detalle_deseado: '',
          Imagen_referencia_url: '',
          Ya_tatuado: c.Ya_tatuado || '',
          Cantidad_tatuajes: c.Cantidad_tatuajes || '',
          Modificaciones: c.Modificaciones || '',
          Estilo_interes: c.Estilo_interes || '',
          Estilo_interes_otro: c.Estilo_interes_otro || '',
          Tamano_ideal: c.Tamano_ideal || '',
          ...(c.Invitacion_codigo
            ? { Invitacion_codigo: c.Invitacion_codigo }
            : {}),
          ...(artistaAsignado
            ? { Artistas_autorizados: [artistaAsignado] }
            : {}),
        });
        clienteId = nuevo.ID_cliente;
        clienteNombreFinal = nuevo.Nombre;
        fueNuevo = true;
      }

      const notasSesion = construirNotasDesdeCaptura(c);
      const fechaSesion =
        c.Fecha_tentativa ||
        sesionExistente?.Fecha_sesión ||
        new Date().toISOString().slice(0, 10);

      let sesionFinal: Sesion;
      if (sesionExistente) {
        sesionFinal = await actualizarSesion(
          {
            ...sesionExistente,
            Fecha_sesión: fechaSesion,
            Bloque_I: c.Bloque_I || sesionExistente.Bloque_I,
            Bloque_II: c.Bloque_II || sesionExistente.Bloque_II,
            Bloque_III: c.Bloque_III || sesionExistente.Bloque_III,
            Bloque_IV: c.Bloque_IV || sesionExistente.Bloque_IV,
            Matiz_III: c.Matiz_III || sesionExistente.Matiz_III,
            Notas_sesión: notasSesion,
            Estilo: c.Estilo_recomendado || sesionExistente.Estilo,
            Zona: c.Zona || sesionExistente.Zona,
            Presupuesto_cliente:
              c.Presupuesto || sesionExistente.Presupuesto_cliente,
            ...(c.Invitacion_codigo
              ? { Invitacion_codigo: c.Invitacion_codigo }
              : {}),
            ...(artistaAsignado ? { Artista_ID: artistaAsignado } : {}),
          },
          {
            nombreCliente: clienteNombreFinal,
            motivoCambio: `Actualización desde captura del enlace (Ref. ${c.ID_envio})`,
          },
        );
      } else {
        sesionFinal = await crearSesion(
          {
            Cliente_ID: clienteId,
            Correo_cliente: correoEfectivo,
            Fecha_sesión: fechaSesion,
            Bloque_I: c.Bloque_I || '',
            Bloque_II: c.Bloque_II || '',
            Bloque_III: c.Bloque_III || '',
            Bloque_IV: c.Bloque_IV || '',
            Matiz_III: c.Matiz_III || '',
            Detalle_V: '',
            Origen_V: '',
            Transformación_V: '',
            Nombre_V: '',
            Notas_sesión: notasSesion,
            Estilo: c.Estilo_recomendado || '',
            Tamaño: '',
            Zona: c.Zona || '',
            Sesiones_estimadas: '',
            Nivel_detalle: '',
            Cover_up: 'No',
            Monto_acordado: '',
            Presupuesto_cliente: c.Presupuesto || '',
            Estado: 'Pendiente',
            Pendiente_consulta: true,
            ...(c.Invitacion_codigo
              ? { Invitacion_codigo: c.Invitacion_codigo }
              : {}),
            ...(artistaAsignado ? { Artista_ID: artistaAsignado } : {}),
          },
          { nombreCliente: clienteNombreFinal },
        );
      }

      await marcarCapturaInvitadoImportada({
        envioId: c.ID_envio,
        clienteId,
        sesionId: sesionFinal.ID_sesion,
        actualizacionesActuales: c.Actualizaciones,
      });

      onImportado(sesionFinal, clienteNombreFinal, fueNuevo);
    } catch (err) {
      setErrorAccion({
        id: c.ID_envio,
        msg:
          err instanceof Error
            ? err.message
            : 'No pudimos convertir esta captura. Intenta de nuevo.',
      });
    } finally {
      setProcesandoId(null);
    }
  };

  const handleEliminar = async (envioId: string) => {
    setEliminandoId(envioId);
    setErrorAccion(null);
    try {
      await eliminarCapturaInvitado(envioId);
      setConfirmarEliminarId(null);
    } catch (err) {
      setErrorAccion({
        id: envioId,
        msg:
          err instanceof Error
            ? err.message
            : 'No pudimos eliminar este registro.',
      });
    } finally {
      setEliminandoId(null);
    }
  };

  return (
    <section className="no-print dinky-paper-sheet p-5 sm:p-6">
      <BinderClip />
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Radio
              className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]"
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-acento-secundario)]">
              Actividad en vivo del enlace
            </span>
          </div>
          <h2 className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
            Capturas del enlace ({conteos.pendientes} pendientes)
          </h2>
          <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
            Cada persona que abre tu enlace queda guardada aquí aunque no envíe el mensaje de WhatsApp.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setExpandido((prev) => !prev)}
          className="self-start sm:self-auto px-3 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-white text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          {expandido ? (
            <>
              Ocultar
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            </>
          ) : (
            <>
              Ver ({conteos.total})
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </>
          )}
        </button>
      </div>

      {/* Importador directo por código único (SOL-...) */}
      <form
        onSubmit={(e) => void handleBuscarPorCodigo(e)}
        className="mt-4 pt-3 border-t border-[var(--color-texto-oscuro)]/12 flex flex-col sm:flex-row sm:items-center gap-2"
      >
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-3.5 h-3.5 text-[var(--color-texto-oscuro-suave)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={codigoBusqueda}
            onChange={(e) => {
              setCodigoBusqueda(e.target.value);
              if (estadoCodigo) setEstadoCodigo(null);
            }}
            placeholder="Pega solo el código del cliente (ej. SOL-A1B2C3D4E5F6)"
            className="dinky-input-paper w-full pl-8 pr-3 py-2 text-xs font-mono"
            aria-label="Código de referencia para importar"
          />
        </div>
        <DinkyMotionButton
          type="submit"
          disabled={buscandoCodigo || !codigoBusqueda.trim()}
          className="px-3.5 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center justify-center gap-1.5 disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {buscandoCodigo ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              Buscando...
            </>
          ) : (
            <>
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              Traer al portal
            </>
          )}
        </DinkyMotionButton>
      </form>
      {estadoCodigo && (
        <p
          className={`mt-1.5 text-xs ${
            estadoCodigo.tipo === 'ok' ? 'text-[var(--color-exito)]' : 'text-[var(--color-acento-secundario)]'
          }`}
        >
          {estadoCodigo.texto}
        </p>
      )}

      {expandido && (
        <div className="mt-4 pt-4 border-t border-[var(--color-texto-oscuro)]/15 space-y-4">
          {/* Pestañas de filtro */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs">
              {(
                [
                  { id: 'pendientes', label: `Pendientes (${conteos.pendientes})` },
                  { id: 'importadas', label: `Importadas (${conteos.importadas})` },
                  { id: 'todas', label: `Todas (${conteos.total})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFiltro(tab.id)}
                  className={`px-3 py-1.5 rounded-[4px] font-medium transition-colors border ${
                    filtro === tab.id
                      ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] border-[var(--color-texto-oscuro)]'
                      : 'bg-white text-[var(--color-texto-oscuro-suave)] border-[var(--color-texto-oscuro)]/15 hover:text-[var(--color-texto-oscuro)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {conteos.conArquetipoOCita > 0 && (
              <span className="font-mono text-[11px] text-[var(--color-acento-secundario)]">
                {conteos.conArquetipoOCita} con arquetipo o solicitud lista
              </span>
            )}
          </div>

          {cargando ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-[var(--color-texto-oscuro-suave)]">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Cargando visitantes registrados...
            </div>
          ) : errorLista ? (
            <div
              role="alert"
              className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]"
            >
              {errorLista}
            </div>
          ) : filtradas.length === 0 ? (
            <div className="py-6 px-4 text-center bg-[var(--color-papel-claro)]/60 border border-dashed border-[var(--color-texto-oscuro)]/20 rounded-[4px] text-xs text-[var(--color-texto-oscuro-suave)]">
              {filtro === 'pendientes'
                ? 'Aún no hay visitantes pendientes. Cuando alguien abra tu enlace o QR aparecerá aquí automáticamente.'
                : 'No hay registros en esta categoría todavía.'}
            </div>
          ) : (
            <ul className="space-y-3">
              {filtradas.map((c) => {
                const info = INFO_ESTADO[c.Estado] ?? INFO_ESTADO.entrada;
                const sesionVinculada = buscarSesionVinculada(c);
                const correoEfectivo = normalizarCorreo(
                  c.Correo || correoManualPorId[c.ID_envio] || '',
                );
                const clienteExistente = buscarClienteVinculado(
                  c,
                  correoEfectivo,
                );
                const enlaceWa = construirEnlaceWhatsAppSeguimiento(c);
                const cartas = [
                  c.Bloque_I,
                  c.Bloque_II,
                  c.Bloque_III,
                  c.Bloque_IV,
                ]
                  .filter(Boolean)
                  .join(' · ');
                const procesando = procesandoId === c.ID_envio;
                const eliminando = eliminandoId === c.ID_envio;
                const confirmandoEliminar = confirmarEliminarId === c.ID_envio;
                const errItem =
                  errorAccion?.id === c.ID_envio ? errorAccion.msg : null;

                return (
                  <li
                    key={c.ID_envio}
                    className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-3"
                  >
                    {/* Cabecera */}
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/10 pb-2.5">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span
                            className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider ${info.textClass}`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${info.dotClass}`}
                              aria-hidden="true"
                            />
                            {info.etiqueta}
                          </span>
                          <span className="font-mono text-[11px] text-[var(--color-texto-oscuro-suave)]">
                            Ref. {c.ID_envio}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--color-texto-oscuro-suave)]">
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            {formatearFechaHoraCorta(
                              c.Actualizado_at || c.Creado_at,
                            )}
                          </span>
                        </div>
                        <div className="text-sm font-semibold text-[var(--color-texto-oscuro)]">
                          {c.Nombre || 'Visitante sin nombre aún'}
                          {c.Arquetipo && (
                            <span className="ml-2 font-normal text-xs text-[var(--color-acento-secundario)]">
                              · {c.Arquetipo}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--color-texto-oscuro-suave)]">
                        <span className="font-mono">
                          {c.Invitacion_codigo || 'directo'}
                          {esDueno && c.Artista_nombre
                            ? ` · ${c.Artista_nombre}`
                            : ''}
                        </span>
                        <span
                          className={
                            c.WhatsApp_abierto
                              ? 'text-[var(--color-exito)] font-medium'
                              : 'text-[var(--color-tinta-acento)]'
                          }
                        >
                          {c.WhatsApp_abierto
                            ? '· WhatsApp abierto'
                            : '· Solo en web'}
                        </span>
                      </div>
                    </div>

                    {/* Detalles */}
                    <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2 text-xs">
                      {(c.Correo || c.Telefono) && (
                        <div>
                          <dt className="text-[var(--color-texto-oscuro-suave)]">Contacto</dt>
                          <dd className="text-[var(--color-texto-oscuro)] break-all">
                            {c.Correo || 'Sin correo'}
                            {c.Telefono ? ` · ${c.Telefono}` : ''}
                          </dd>
                        </div>
                      )}
                      {c.Fecha_tentativa && (
                        <div>
                          <dt className="text-[var(--color-texto-oscuro-suave)]">Fecha tentativa</dt>
                          <dd className="text-[var(--color-texto-oscuro)]">{c.Fecha_tentativa}</dd>
                        </div>
                      )}
                      {c.Zona && (
                        <div>
                          <dt className="text-[var(--color-texto-oscuro-suave)]">Zona</dt>
                          <dd className="text-[var(--color-texto-oscuro)]">{c.Zona}</dd>
                        </div>
                      )}
                      {c.Presupuesto && (
                        <div>
                          <dt className="text-[var(--color-texto-oscuro-suave)]">Presupuesto</dt>
                          <dd className="text-[var(--color-texto-oscuro)]">{c.Presupuesto}</dd>
                        </div>
                      )}
                      {c.Estilo_recomendado && (
                        <div>
                          <dt className="text-[var(--color-texto-oscuro-suave)]">Estilo sugerido</dt>
                          <dd className="text-[var(--color-texto-oscuro)]">
                            {c.Estilo_recomendado}
                          </dd>
                        </div>
                      )}
                      {cartas && (
                        <div className="sm:col-span-2 lg:col-span-3">
                          <dt className="text-[var(--color-texto-oscuro-suave)]">Cartas elegidas</dt>
                          <dd className="text-[var(--color-texto-oscuro)]">{cartas}</dd>
                        </div>
                      )}
                      {c.Idea && (
                        <div className="sm:col-span-2 lg:col-span-3">
                          <dt className="text-[var(--color-texto-oscuro-suave)]">Idea</dt>
                          <dd className="text-[var(--color-texto-oscuro)]">{c.Idea}</dd>
                        </div>
                      )}
                    </dl>

                    {/* Completar datos mínimos si no llegó correo/nombre */}
                    {c.Estado !== 'importada' && (!c.Correo || !c.Nombre) && (
                      <div className="pt-2 border-t border-[var(--color-texto-oscuro)]/10 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {!c.Nombre && (
                          <input
                            type="text"
                            aria-label="Completar nombre para convertir"
                            placeholder="Nombre del visitante (requerido para importar)"
                            value={nombreManualPorId[c.ID_envio] ?? ''}
                            onChange={(e) =>
                              setNombreManualPorId((prev) => ({
                                ...prev,
                                [c.ID_envio]: e.target.value,
                              }))
                            }
                            className="dinky-input-paper px-3 py-1.5 text-xs"
                          />
                        )}
                        {!c.Correo && (
                          <input
                            type="email"
                            aria-label="Completar correo para convertir"
                            placeholder="Correo del visitante (requerido para importar)"
                            value={correoManualPorId[c.ID_envio] ?? ''}
                            onChange={(e) =>
                              setCorreoManualPorId((prev) => ({
                                ...prev,
                                [c.ID_envio]: e.target.value,
                              }))
                            }
                            className="dinky-input-paper px-3 py-1.5 text-xs"
                          />
                        )}
                      </div>
                    )}

                    {errItem && (
                      <p role="alert" className="text-xs text-[var(--color-error)]">
                        {errItem}
                      </p>
                    )}

                    {/* Acciones */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {enlaceWa && (
                          <a
                            href={enlaceWa}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 border border-[var(--color-exito)]/35 bg-[var(--color-exito-fondo)] hover:bg-[var(--color-exito-borde)] text-[var(--color-exito)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 transition-colors"
                          >
                            <MessageCircle
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            Escribir por WhatsApp
                            <ExternalLink
                              className="w-3 h-3"
                              aria-hidden="true"
                            />
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => descargarResumenCapturaTxt(c)}
                          title="Descargar resumen en .txt"
                          className="px-2.5 py-1.5 border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-texto-oscuro)]/5 text-[var(--color-texto-oscuro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          .txt
                        </button>

                        {confirmandoEliminar ? (
                          <span className="inline-flex items-center gap-1.5 text-xs">
                            <span className="text-[var(--color-texto-oscuro-suave)]">¿Eliminar?</span>
                            <button
                              type="button"
                              disabled={eliminando}
                              onClick={() => void handleEliminar(c.ID_envio)}
                              className="px-2.5 py-1 bg-[var(--color-acento-secundario)] text-white rounded-[4px] font-medium hover:bg-[var(--color-acento-secundario-oscuro)] disabled:opacity-50"
                            >
                              {eliminando ? '...' : 'Sí'}
                            </button>
                            <button
                              type="button"
                              disabled={eliminando}
                              onClick={() => setConfirmarEliminarId(null)}
                              className="px-2.5 py-1 border border-[var(--color-texto-oscuro)]/20 bg-white text-[var(--color-texto-oscuro)] rounded-[4px]"
                            >
                              No
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmarEliminarId(c.ID_envio)}
                            className="px-2.5 py-1.5 text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-acento-secundario)] inline-flex items-center gap-1 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Eliminar
                          </button>
                        )}
                      </div>

                      {c.Estado === 'importada' && sesionVinculada ? (
                        <button
                          type="button"
                          onClick={() =>
                            onVerDetalleSesion?.(sesionVinculada.ID_sesion)
                          }
                          className="px-3.5 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-texto-oscuro)] hover:text-[var(--color-texto-claro)] text-xs font-semibold text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1.5 transition-colors"
                        >
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-[var(--color-exito)]"
                            aria-hidden="true"
                          />
                          Ver sesión {sesionVinculada.ID_sesion}
                        </button>
                      ) : (
                        <DinkyMotionButton
                          type="button"
                          disabled={procesando}
                          onClick={() => void handleConvertir(c)}
                          className="px-3.5 py-1.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                        >
                          {procesando ? (
                            <>
                              <Loader2
                                className="w-3.5 h-3.5 animate-spin"
                                aria-hidden="true"
                              />
                              Guardando...
                            </>
                          ) : sesionVinculada ? (
                            <>
                              <Sparkles
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              Actualizar {sesionVinculada.ID_sesion}
                            </>
                          ) : clienteExistente ? (
                            <>
                              <UserCheck
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              Agregar sesión
                            </>
                          ) : (
                            <>
                              <UserPlus
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              Convertir a cliente y sesión
                            </>
                          )}
                        </DinkyMotionButton>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};
