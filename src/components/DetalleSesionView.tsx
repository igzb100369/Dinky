import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Mail,
  MessageCircle,
  Save,
  Trash2,
} from 'lucide-react';
import { auth } from '../firebase';
import { calcularConsistenciaValidacion } from '../engine/archetypeEngine';
import {
  actualizarSesion,
  eliminarSesion,
  ResultadoNotificacionCorreo,
} from '../services/dinkyDb';
import {
  BLOQUE_I_OPCIONES,
  BLOQUE_II_OPCIONES,
  BLOQUE_III_OPCIONES,
  BLOQUE_IV_OPCIONES,
  CATEGORIAS_VERBALIZACION,
  Cliente,
  CONDICIONES_ABONO_TEXTO,
  CONFIRMACIONES_VERBALIZACION,
  CONSISTENCIA_PESO_OPCIONES,
  CONSISTENCIA_RITMO_OPCIONES,
  CONSISTENCIA_VACIO_OPCIONES,
  DETALLE_V_OPCIONES,
  ESTADOS_SESION,
  ORIGEN_V_OPCIONES,
  PerfilEstudio,
  Sesion,
  sesionTieneArquetipoPendienteDeAnalizar,
  STUDIO_OWNER_EMAIL,
  TRANSFORMACION_V_OPCIONES,
  VerbalizacionGuiada,
} from '../types/dinky';
import { CedulaAutorCard } from './CedulaAutorCard';
import { EstiloSelectField } from './EstiloSelectField';
import {
  actualizarNotasGeneralesConPago,
  MontoAcordadoField,
  obtenerNotasGenerales,
} from './MontoAcordadoField';
import { RitualBloqueVModal, ValoresBloqueV } from './RitualBloqueVModal';
import { TamanoSelectField } from './TamanoSelectField';
import { ZonaSelectField } from './ZonaSelectField';
import { extraerAnalisisPresupuestoGuardado } from '../utils/presupuestoAnalisis';
import {
  BLOQUE_INTRODUCCIONES,
  obtenerFraseSecundariaArquetipo,
  obtenerPersonalidadCarta,
} from '../utils/narrativaRitual';
import { construirMensajeEnvioArquetipo } from '../utils/perfilEstudioHelpers';
import {
  actualizarVerbalizacionEnNotas,
  evaluarInconsistenciaVerbalizacion,
  extraerVerbalizacion,
} from '../utils/verbalizacion';

interface DetalleSesionViewProps {
  sesion: Sesion | null;
  clientes: Cliente[];
  codigoCita?: string;
  perfilEstudio?: PerfilEstudio | null;
  onSesionEliminada?: (sesionId: string) => void;
}

export const DetalleSesionView: React.FC<DetalleSesionViewProps> = ({
  sesion,
  clientes,
  codigoCita,
  perfilEstudio,
  onSesionEliminada,
}) => {
  const [form, setForm] = useState<Sesion | null>(sesion);
  const [guardando, setGuardando] = useState(false);
  const [guardadoOk, setGuardadoOk] = useState(false);
  const [codigoCopiado, setCodigoCopiado] = useState(false);
  const [condicionesCopiadas, setCondicionesCopiadas] = useState(false);
  const [mensajeArquetipoCopiado, setMensajeArquetipoCopiado] = useState(false);
  const [avisoCorreo, setAvisoCorreo] =
    useState<ResultadoNotificacionCorreo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ritualAbierto, setRitualAbierto] = useState(false);
  const [modalEliminarAbierto, setModalEliminarAbierto] = useState(false);
  const [eliminandoCita, setEliminandoCita] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null);

  useEffect(() => {
    setForm(sesion);
  }, [sesion]);

  useEffect(() => {
    setGuardadoOk(false);
    setAvisoCorreo(null);
    setError(null);
    setRitualAbierto(false);
    setCodigoCopiado(false);
    setCondicionesCopiadas(false);
    setMensajeArquetipoCopiado(false);
    setModalEliminarAbierto(false);
    setErrorEliminar(null);
  }, [sesion?.ID_sesion]);

  const clienteVinculado = useMemo(() => {
    if (!sesion) return null;
    return (
      clientes.find(
        (c) =>
          c.ID_cliente === sesion.Cliente_ID ||
          c.Correo.toLowerCase() === sesion.Correo_cliente.toLowerCase(),
      ) ?? null
    );
  }, [sesion, clientes]);

  if (!sesion || !form) {
    return (
      <div className="bg-white border border-[#E5E3DD] rounded-xl p-10 text-center">
        <p className="text-sm text-[#5C5B57]">
          Selecciona una sesión desde el historial o desde la ficha de un cliente para ver su diagnóstico completo y Cédula de Autor.
        </p>
      </div>
    );
  }

  const guardarSesionCompleta = async (sesionAGuardar: Sesion) => {
    setGuardando(true);
    setGuardadoOk(false);
    setAvisoCorreo(null);
    setError(null);
    try {
      const actualizada = await actualizarSesion(sesionAGuardar, {
        estadoAnterior: sesion.Estado,
        nombreCliente: clienteVinculado?.Nombre,
        onNotificacion: (res) => setAvisoCorreo(res),
      });
      setForm(actualizada);
      setGuardadoOk(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudieron guardar los cambios.',
      );
    } finally {
      setGuardando(false);
    }
  };

  const handleGuardarCambios = async (e: React.FormEvent) => {
    e.preventDefault();
    await guardarSesionCompleta(form);
  };

  const handleGuardarRitualBloqueV = async (valores: ValoresBloqueV) => {
    const sesionConBloqueV: Sesion = {
      ...form,
      Detalle_V: valores.Detalle_V,
      Origen_V: valores.Origen_V,
      Transformación_V: valores.Transformación_V,
      Nombre_V: valores.Nombre_V,
    };

    setGuardando(true);
    setGuardadoOk(false);
    setAvisoCorreo(null);
    setError(null);
    try {
      const actualizada = await actualizarSesion(sesionConBloqueV, {
        estadoAnterior: sesion.Estado,
        nombreCliente: clienteVinculado?.Nombre,
        onNotificacion: (res) => setAvisoCorreo(res),
      });
      setForm(actualizada);
      setGuardadoOk(true);
      setRitualAbierto(false);
    } finally {
      setGuardando(false);
    }
  };

  const handleCambioEstado = async (nuevoEstado: string) => {
    const actualizada = {
      ...form,
      Estado: nuevoEstado,
    };
    setForm(actualizada);
    await guardarSesionCompleta(actualizada);
  };

  const esNoDefinido = form.Arquetipo === 'No definido' || !form.Arquetipo;
  const pendienteAnalizarBloqueV = sesionTieneArquetipoPendienteDeAnalizar(form);
  const analisisPresupuesto = extraerAnalisisPresupuestoGuardado(
    form.Notas_sesión,
    clienteVinculado?.Notas,
    form.Presupuesto_estimado,
  );
  const esTatuadorAutenticado = Boolean(
    auth.currentUser &&
      auth.currentUser.emailVerified &&
      auth.currentUser.email?.trim().toLowerCase() === STUDIO_OWNER_EMAIL.toLowerCase(),
  );
  const codigoCitaActual = (form.Codigo_cita || codigoCita || '').trim();
  const codigoCitaMostrar = codigoCitaActual || 'Sin código';
  const verbalizacion = extraerVerbalizacion(form.Notas_sesión);
  const actualizarCampoVerbalizacion = (parcial: Partial<VerbalizacionGuiada>) => {
    const siguiente: VerbalizacionGuiada = {
      ...verbalizacion,
      ...parcial,
    };
    setForm({
      ...form,
      Notas_sesión: actualizarVerbalizacionEnNotas(form.Notas_sesión, siguiente),
    });
  };
  const inconsistencia = evaluarInconsistenciaVerbalizacion({
    Bloque_I: form.Bloque_I,
    Bloque_II: form.Bloque_II,
    Bloque_III: form.Bloque_III,
    Bloque_IV: form.Bloque_IV,
    Arquetipo: form.Arquetipo,
    Consistencia: form.Consistencia,
    Nombre_V: form.Nombre_V,
    verbalizacion,
  });
  const fraseSecundaria = obtenerFraseSecundariaArquetipo(form.Arquetipo);
  const envioArquetipo = !esNoDefinido
    ? construirMensajeEnvioArquetipo({
        sesion: form,
        cliente: clienteVinculado,
        perfil: perfilEstudio,
      })
    : null;

  const handleConfirmarEliminarCita = async () => {
    setErrorEliminar(null);
    setEliminandoCita(true);
    try {
      await eliminarSesion(form, codigoCitaActual);
      setModalEliminarAbierto(false);
      onSesionEliminada?.(form.ID_sesion);
    } catch (err) {
      let msg = 'No se pudo eliminar la cita.';
      if (err instanceof Error) {
        if (err.message.startsWith('{')) {
          try {
            const parsed = JSON.parse(err.message) as { error?: string };
            msg = parsed.error || msg;
          } catch {
            msg = err.message;
          }
        } else {
          msg = err.message;
        }
      }
      setErrorEliminar(msg);
    } finally {
      setEliminandoCita(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-mono text-[#5C5B57] tabular-nums">
          {form.ID_sesion} · Cliente: {form.Cliente_ID} · {form.Correo_cliente}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#5C5B57] tabular-nums">
          {codigoCitaActual && (
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard
                  ?.writeText(codigoCitaActual)
                  .then(() => setCodigoCopiado(true))
                  .catch(() => {});
              }}
              className="px-2 py-1 border border-[#E5E3DD] bg-white hover:bg-[#FAF9F6] rounded-md text-[#141413] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              title="Copiar código de cita para el cliente"
            >
              <span>Código: {codigoCitaActual}</span>
              {codigoCopiado ? (
                <Check className="w-3 h-3 text-[#166534]" aria-hidden="true" />
              ) : (
                <Copy className="w-3 h-3 text-[#5C5B57]" aria-hidden="true" />
              )}
            </button>
          )}
          {esTatuadorAutenticado && (
            <button
              type="button"
              disabled={guardando || eliminandoCita}
              onClick={() => {
                setErrorEliminar(null);
                setModalEliminarAbierto(true);
              }}
              className="px-3 py-1.5 font-sans text-xs font-semibold bg-[#991B1B] text-white rounded-lg hover:bg-[#7F1D1D] disabled:opacity-60 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Eliminar cita
            </button>
          )}
        </div>
      </div>

      {/* Flujo de estado y datos del cliente */}
      <section className="no-print bg-white border border-[#E5E3DD] rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-[#E5E3DD] pb-4">
          <div>
            <div className="text-xs text-[#5C5B57]">Cliente vinculado</div>
            <h2 className="text-lg font-semibold text-[#141413] mt-0.5">
              {clienteVinculado?.Nombre || form.Correo_cliente}
            </h2>
            <p className="text-xs text-[#5C5B57] mt-0.5">
              {clienteVinculado
                ? `Tel: ${clienteVinculado.Teléfono || '—'} · Cédula: ${clienteVinculado.Nro_cedula || '—'} · Alergias: ${clienteVinculado.Alergias || 'Sin alergias declaradas'}`
                : form.Correo_cliente}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {ESTADOS_SESION.map((est) => {
              const activo = form.Estado === est;
              return (
                <button
                  key={est}
                  type="button"
                  disabled={guardando}
                  onClick={() => void handleCambioEstado(est)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    activo
                      ? 'bg-[#141413] text-white border-[#141413]'
                      : 'bg-white text-[#5C5B57] border-[#E5E3DD] hover:text-[#141413]'
                  }`}
                >
                  {est}
                </button>
              );
            })}
          </div>
        </div>

        {esNoDefinido && (
          <div className="p-4 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg flex items-start gap-3">
            <Info className="w-5 h-5 text-[#5C5B57] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm text-[#5C5B57]">
              Falta al menos uno de los cuatro bloques (I, II, III o IV). El arquetipo es{' '}
              <strong className="text-[#141413]">No definido</strong> y los 6 campos calculados
              permanecen vacíos hasta completar los 4 bloques.
            </div>
          </div>
        )}

        {pendienteAnalizarBloqueV && (
          <div
            role="status"
            className="p-4 bg-[#FFFBEB] border border-[#F59E0B] rounded-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-[#92400E]">
                Arquetipo pendiente de analizar. Este cliente hizo el descubrimiento. Completa los bloques V en la sesión.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRitualAbierto(true)}
              className="px-4 py-2 bg-[#141413] hover:bg-[#2B2B29] text-[#FAF9F6] text-xs font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              Completar ritual
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {inconsistencia.tipo !== 'ninguna' && (
          <div
            role="status"
            className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-lg flex items-start gap-3"
          >
            <AlertTriangle
              className="w-5 h-5 text-[#991B1B] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-[#991B1B]">
              {inconsistencia.mensaje}
            </p>
          </div>
        )}
      </section>

      <RitualBloqueVModal
        abierto={ritualAbierto}
        nombreCliente={clienteVinculado?.Nombre || form.Correo_cliente}
        sesionId={form.ID_sesion}
        valoresIniciales={{
          Detalle_V: form.Detalle_V,
          Origen_V: form.Origen_V,
          Transformación_V: form.Transformación_V,
          Nombre_V: form.Nombre_V,
        }}
        guardando={guardando}
        onCerrar={() => setRitualAbierto(false)}
        onGuardar={handleGuardarRitualBloqueV}
      />

      {!esNoDefinido && envioArquetipo && (
        <section className="no-print bg-white border border-[#E5E3DD] rounded-xl p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-[#141413]">
                  Enviar arquetipo al cliente (correo / WhatsApp)
                </h3>
                {!form.Fecha_sesión && (
                  <span className="px-2 py-0.5 bg-[#FFFBEB] border border-[#F59E0B] rounded text-[11px] font-medium text-[#92400E]">
                    Sin fecha · Envío manual pendiente
                  </span>
                )}
              </div>
              <p className="text-xs text-[#5C5B57] mt-0.5">
                Incluye su arquetipo, frases, recomendación y la firma del perfil del estudio.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard
                    ?.writeText(envioArquetipo.cuerpo)
                    .then(() => setMensajeArquetipoCopiado(true))
                    .catch(() => {});
                }}
                className="px-3 py-1.5 border border-[#E5E3DD] bg-[#FAF9F6] hover:bg-[#F4F1EA] rounded-lg text-xs font-medium text-[#141413] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {mensajeArquetipoCopiado ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copiar mensaje
                  </>
                )}
              </button>
              <a
                href={envioArquetipo.mailtoUrl}
                className="px-3 py-1.5 border border-[#141413] bg-[#141413] text-white hover:bg-[#2B2B29] rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                Abrir correo
              </a>
              {envioArquetipo.whatsappUrl && (
                <a
                  href={envioArquetipo.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 border border-[#E5E3DD] bg-white hover:bg-[#FAF9F6] text-[#141413] rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  WhatsApp
                </a>
              )}
            </div>
          </div>
          <pre className="p-3.5 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg text-xs text-[#141413] font-sans whitespace-pre-wrap leading-relaxed">
            {envioArquetipo.cuerpo}
          </pre>
        </section>
      )}

      {/* Cédula de Autor (visual, imprimible y descargable) */}
      <CedulaAutorCard
        sesion={form}
        cliente={clienteVinculado}
        perfilEstudio={perfilEstudio}
      />

      {/* Edición de los 28 campos (campos 22-28 siempre calculados en backend) */}
      <form
        onSubmit={handleGuardarCambios}
        className="no-print bg-white border border-[#E5E3DD] rounded-xl p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E5E3DD] pb-4">
          <div>
            <h3 className="text-base font-semibold text-[#141413]">
              Ritual de cartas y edición operativa
            </h3>
            <p className="text-xs text-[#5C5B57] mt-0.5">
              Los valores del diagnóstico no se editan manualmente; se recalculan en el servidor al guardar.
            </p>
          </div>
          <button
            type="submit"
            disabled={guardando}
            className="px-4 py-2 bg-[#141413] text-white text-xs font-medium rounded-lg hover:bg-[#2B2B29] disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            {guardando ? 'Recalculando...' : 'Guardar y recalcular'}
          </button>
        </div>

        {guardadoOk && (
          <div className="p-3 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg text-xs text-[#141413] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#9E2A2B]" aria-hidden="true" />
            <span>Sesión guardada y diagnóstico recalculado en el servidor.</span>
          </div>
        )}

        {avisoCorreo?.mensaje && (
          <div
            className={`p-3 border rounded-lg text-xs ${
              avisoCorreo.enviado
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
            }`}
          >
            {avisoCorreo.mensaje}
          </div>
        )}

        {error && (
          <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#5C5B57] mb-0.5">
              Bloque I
            </label>
            <p className="text-[11px] text-[#5C5B57] mb-1.5">
              {BLOQUE_INTRODUCCIONES[1]}
            </p>
            <select
              value={form.Bloque_I}
              onChange={(e) => setForm({ ...form, Bloque_I: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
            >
              <option value="">Sin definir</option>
              {BLOQUE_I_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
            {obtenerPersonalidadCarta(form.Bloque_I) && (
              <p className="mt-1.5 text-xs text-[#5C5B57] leading-relaxed">
                {obtenerPersonalidadCarta(form.Bloque_I)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5B57] mb-0.5">
              Bloque II
            </label>
            <p className="text-[11px] text-[#5C5B57] mb-1.5">
              {BLOQUE_INTRODUCCIONES[2]}
            </p>
            <select
              value={form.Bloque_II}
              onChange={(e) => setForm({ ...form, Bloque_II: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
            >
              <option value="">Sin definir</option>
              {BLOQUE_II_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
            {obtenerPersonalidadCarta(form.Bloque_II) && (
              <p className="mt-1.5 text-xs text-[#5C5B57] leading-relaxed">
                {obtenerPersonalidadCarta(form.Bloque_II)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5B57] mb-0.5">
              Bloque III
            </label>
            <p className="text-[11px] text-[#5C5B57] mb-1.5">
              {BLOQUE_INTRODUCCIONES[3]}
            </p>
            <select
              value={form.Bloque_III}
              onChange={(e) =>
                setForm({ ...form, Bloque_III: e.target.value, Matiz_III: '' })
              }
              className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
            >
              <option value="">Sin definir</option>
              {BLOQUE_III_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
            {obtenerPersonalidadCarta(form.Bloque_III) && (
              <p className="mt-1.5 text-xs text-[#5C5B57] leading-relaxed">
                {obtenerPersonalidadCarta(form.Bloque_III)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5B57] mb-0.5">
              Bloque IV
            </label>
            <p className="text-[11px] text-[#5C5B57] mb-1.5">
              {BLOQUE_INTRODUCCIONES[4]}
            </p>
            <select
              value={form.Bloque_IV}
              onChange={(e) => setForm({ ...form, Bloque_IV: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
            >
              <option value="">Sin definir</option>
              {BLOQUE_IV_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
            {obtenerPersonalidadCarta(form.Bloque_IV) && (
              <p className="mt-1.5 text-xs text-[#5C5B57] leading-relaxed">
                {obtenerPersonalidadCarta(form.Bloque_IV)}
              </p>
            )}
          </div>

          {!esNoDefinido && (form.Frase_autor || fraseSecundaria) && (
            <div className="sm:col-span-2 lg:col-span-4 p-4 bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl space-y-2">
              <div className="text-xs font-semibold text-[#141413]">
                Frases del arquetipo · {form.Arquetipo}
              </div>
              {form.Frase_autor && (
                <p className="text-xs sm:text-sm italic text-[#141413] leading-relaxed">
                  {form.Frase_autor}
                </p>
              )}
              {fraseSecundaria && (
                <p className="text-xs sm:text-sm italic text-[#5C5B57] leading-relaxed">
                  {fraseSecundaria}
                </p>
              )}
            </div>
          )}

          <div className="sm:col-span-2 lg:col-span-4 border-t border-[#E5E3DD] pt-4 space-y-3">
            {(() => {
              const prev = calcularConsistenciaValidacion({
                Consistencia_peso: form.Consistencia_peso,
                Consistencia_ritmo: form.Consistencia_ritmo,
                Consistencia_vacio: form.Consistencia_vacio,
                Consistencia_puntaje: form.Consistencia_puntaje,
              });
              return (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-semibold text-[#141413]">
                      Validación de consistencia (0–6 puntos)
                    </h4>
                    <p className="text-xs text-[#5C5B57] mt-0.5">
                      Preguntas posteriores al Bloque IV para calcular el puntaje y nivel de consistencia.
                    </p>
                  </div>
                  <div className="text-xs font-mono tabular-nums px-2.5 py-1 bg-[#FAF9F6] border border-[#E5E3DD] rounded-md text-[#141413] self-start sm:self-auto">
                    {prev.puntaje !== null
                      ? `${prev.puntaje}/6 · ${prev.nivel}`
                      : 'Sin validar'}
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#5C5B57] mb-1">
                  1. El Peso: ¿Hubo una opción más pesada o ligera que las otras? ¿Cuál y por qué?
                </label>
                <select
                  value={form.Consistencia_peso || ''}
                  onChange={(e) => {
                    const peso = e.target.value;
                    const calc = calcularConsistenciaValidacion({
                      Consistencia_peso: peso,
                      Consistencia_ritmo: form.Consistencia_ritmo,
                      Consistencia_vacio: form.Consistencia_vacio,
                    });
                    setForm({
                      ...form,
                      Consistencia_peso: peso,
                      Consistencia_puntaje: calc.puntaje,
                    });
                  }}
                  className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                >
                  <option value="">Seleccionar...</option>
                  {CONSISTENCIA_PESO_OPCIONES.map((op) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C5B57] mb-1">
                  2. El Ritmo: ¿Fue un proceso natural o tuviste que forzarlo?
                </label>
                <select
                  value={form.Consistencia_ritmo || ''}
                  onChange={(e) => {
                    const ritmo = e.target.value;
                    const calc = calcularConsistenciaValidacion({
                      Consistencia_peso: form.Consistencia_peso,
                      Consistencia_ritmo: ritmo,
                      Consistencia_vacio: form.Consistencia_vacio,
                    });
                    setForm({
                      ...form,
                      Consistencia_ritmo: ritmo,
                      Consistencia_puntaje: calc.puntaje,
                    });
                  }}
                  className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                >
                  <option value="">Seleccionar...</option>
                  {CONSISTENCIA_RITMO_OPCIONES.map((op) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C5B57] mb-1">
                  3. El Vacío: ¿Sientes que falta algo o las opciones cubren lo que necesitas?
                </label>
                <select
                  value={form.Consistencia_vacio || ''}
                  onChange={(e) => {
                    const vacio = e.target.value;
                    const calc = calcularConsistenciaValidacion({
                      Consistencia_peso: form.Consistencia_peso,
                      Consistencia_ritmo: form.Consistencia_ritmo,
                      Consistencia_vacio: vacio,
                    });
                    setForm({
                      ...form,
                      Consistencia_vacio: vacio,
                      Consistencia_puntaje: calc.puntaje,
                    });
                  }}
                  className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                >
                  <option value="">Seleccionar...</option>
                  {CONSISTENCIA_VACIO_OPCIONES.map((op) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5B57] mb-1">
              Detalle (Bloque V)
            </label>
            <select
              value={form.Detalle_V}
              onChange={(e) => setForm({ ...form, Detalle_V: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
            >
              <option value="">Seleccionar...</option>
              {DETALLE_V_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5B57] mb-1">
              Origen (Bloque V)
            </label>
            <select
              value={form.Origen_V}
              onChange={(e) => setForm({ ...form, Origen_V: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
            >
              <option value="">Seleccionar...</option>
              {ORIGEN_V_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5B57] mb-1">
              Transformación (Bloque V)
            </label>
            <select
              value={form.Transformación_V}
              onChange={(e) =>
                setForm({ ...form, Transformación_V: e.target.value })
              }
              className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
            >
              <option value="">Seleccionar...</option>
              {TRANSFORMACION_V_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5B57] mb-1">
              Nombre verbalizado (Bloque V)
            </label>
            <input
              type="text"
              value={form.Nombre_V}
              onChange={(e) => setForm({ ...form, Nombre_V: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
            />
          </div>
        </div>

        {/* Bloque Verbalización guiada (V.2) y aviso de inconsistencia (V.3) */}
        <div className="border-t border-[#E5E3DD] pt-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-[#141413]">
                Verbalización guiada
              </h4>
              <p className="text-xs text-[#5C5B57] mt-0.5">
                Recorrido de la conversación con el cliente para concretar y confirmar la figura.
              </p>
            </div>
            {verbalizacion.Categoria && (
              <span className="text-xs font-medium px-2.5 py-1 bg-[#FAF9F6] border border-[#E5E3DD] rounded-md text-[#141413] self-start sm:self-auto">
                Categoría: {verbalizacion.Categoria}
              </span>
            )}
          </div>

          {inconsistencia.tipo !== 'ninguna' && (
            <div
              role="status"
              className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg flex items-start gap-2.5"
            >
              <AlertTriangle
                className="w-4 h-4 text-[#991B1B] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-xs sm:text-sm font-medium text-[#991B1B]">
                {inconsistencia.mensaje}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="detalle-verb-intento1"
                className="block text-xs font-medium text-[#5C5B57] mb-1"
              >
                Intento 1 (pregunta base)
              </label>
              <input
                id="detalle-verb-intento1"
                type="text"
                value={verbalizacion.Intento_1}
                onChange={(e) =>
                  actualizarCampoVerbalizacion({ Intento_1: e.target.value })
                }
                placeholder="Animal, planta, objeto o símbolo que siente que lo representa"
                className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              />
            </div>

            <div>
              <label
                htmlFor="detalle-verb-intento2"
                className="block text-xs font-medium text-[#5C5B57] mb-1"
              >
                Intento 2 (primer apoyo)
              </label>
              <input
                id="detalle-verb-intento2"
                type="text"
                value={verbalizacion.Intento_2}
                onChange={(e) =>
                  actualizarCampoVerbalizacion({ Intento_2: e.target.value })
                }
                placeholder="Imagen que le viene al pensar en las tres opciones juntas"
                className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              />
            </div>

            <div>
              <label
                htmlFor="detalle-verb-categoria"
                className="block text-xs font-medium text-[#5C5B57] mb-1"
              >
                Categoría (si no concretó imagen)
              </label>
              <select
                id="detalle-verb-categoria"
                value={verbalizacion.Categoria}
                onChange={(e) =>
                  actualizarCampoVerbalizacion({ Categoria: e.target.value })
                }
                className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              >
                <option value="">Sin categoría</option>
                {CATEGORIAS_VERBALIZACION.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="detalle-verb-sintesis"
                className="block text-xs font-medium text-[#5C5B57] mb-1"
              >
                Síntesis de figura
              </label>
              <input
                id="detalle-verb-sintesis"
                type="text"
                value={verbalizacion.Sintesis_figura}
                onChange={(e) =>
                  actualizarCampoVerbalizacion({
                    Sintesis_figura: e.target.value,
                  })
                }
                placeholder="Figura concreta acordada o verbalizada"
                className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              />
            </div>

            <div>
              <label
                htmlFor="detalle-verb-intento3"
                className="block text-xs font-medium text-[#5C5B57] mb-1"
              >
                Intento 3 (propuesta del tatuador)
              </label>
              <input
                id="detalle-verb-intento3"
                type="text"
                value={verbalizacion.Intento_3}
                onChange={(e) =>
                  actualizarCampoVerbalizacion({ Intento_3: e.target.value })
                }
                placeholder="Propuesta de figura sugerida en consulta"
                className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              />
            </div>

            <div>
              <label
                htmlFor="detalle-verb-intento3-conf"
                className="block text-xs font-medium text-[#5C5B57] mb-1"
              >
                Confirmación de propuesta (Intento 3)
              </label>
              <select
                id="detalle-verb-intento3-conf"
                value={verbalizacion.Intento_3_confirmacion}
                onChange={(e) =>
                  actualizarCampoVerbalizacion({
                    Intento_3_confirmacion: e.target.value,
                  })
                }
                className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              >
                <option value="">Sin definir</option>
                {CONFIRMACIONES_VERBALIZACION.map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="detalle-verb-confirmacion-cliente"
                className="block text-xs font-medium text-[#5C5B57] mb-1"
              >
                Confirmación del cliente
              </label>
              <select
                id="detalle-verb-confirmacion-cliente"
                value={verbalizacion.Confirmacion_cliente}
                onChange={(e) =>
                  actualizarCampoVerbalizacion({
                    Confirmacion_cliente: e.target.value,
                  })
                }
                className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              >
                <option value="">Sin confirmar</option>
                {CONFIRMACIONES_VERBALIZACION.map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="detalle-verb-observaciones"
                className="block text-xs font-medium text-[#5C5B57] mb-1"
              >
                Observaciones de verbalización
              </label>
              <textarea
                id="detalle-verb-observaciones"
                rows={2}
                value={verbalizacion.Observaciones_verbalizacion}
                onChange={(e) =>
                  actualizarCampoVerbalizacion({
                    Observaciones_verbalizacion: e.target.value,
                  })
                }
                placeholder="Matices de la conversación, resistencias o detalles simbólicos..."
                className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-[#E5E3DD] pt-6">
          <div>
            <label className="block text-xs font-medium text-[#5C5B57] mb-1">
              Fecha de sesión
            </label>
            <input
              type="date"
              value={form.Fecha_sesión}
              onChange={(e) => setForm({ ...form, Fecha_sesión: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
            />
          </div>
          <EstiloSelectField
            value={form.Estilo}
            onChange={(nuevoEstilo) => setForm({ ...form, Estilo: nuevoEstilo })}
            labelClassName="block text-xs font-medium text-[#5C5B57] mb-1"
          />
          <TamanoSelectField
            value={form.Tamaño}
            onChange={(nuevoTamano) => setForm({ ...form, Tamaño: nuevoTamano })}
            labelClassName="block text-xs font-medium text-[#5C5B57] mb-1"
          />
          <ZonaSelectField
            value={form.Zona}
            onChange={(nuevaZona) => setForm({ ...form, Zona: nuevaZona })}
            labelClassName="block text-xs font-medium text-[#5C5B57] mb-1"
          />

          <div>
            <label className="block text-xs font-medium text-[#5C5B57] mb-1">
              Sesiones estimadas
            </label>
            <input
              type="text"
              value={form.Sesiones_estimadas}
              onChange={(e) =>
                setForm({ ...form, Sesiones_estimadas: e.target.value })
              }
              className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5C5B57] mb-1">
              Nivel de detalle
            </label>
            <input
              type="text"
              value={form.Nivel_detalle}
              onChange={(e) =>
                setForm({ ...form, Nivel_detalle: e.target.value })
              }
              className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5C5B57] mb-1">
              Cover up
            </label>
            <select
              value={form.Cover_up}
              onChange={(e) => setForm({ ...form, Cover_up: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
            >
              <option value="">Sin especificar</option>
              <option value="No">No</option>
              <option value="Sí">Sí</option>
            </select>
          </div>
          {analisisPresupuesto && (
            <div className="sm:col-span-2 lg:col-span-4 p-4 bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-[#141413]">
                  Análisis de presupuesto
                </h4>
                {analisisPresupuesto.estado && (
                  <span
                    className={`px-2.5 py-0.5 border rounded-md text-xs font-medium ${
                      analisisPresupuesto.estado === 'Atípico'
                        ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                        : analisisPresupuesto.estado === 'Bajo' ||
                            analisisPresupuesto.estado === 'Alto'
                          ? 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]'
                          : 'bg-white text-[#141413] border-[#E5E3DD]'
                    }`}
                  >
                    {analisisPresupuesto.estado}
                  </span>
                )}
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-[#5C5B57]">Presupuesto del cliente</dt>
                  <dd className="font-mono font-semibold tabular-nums text-[#141413] mt-0.5">
                    {analisisPresupuesto.presupuestoCliente}
                  </dd>
                </div>
                {analisisPresupuesto.presupuestoArquetipo && (
                  <div>
                    <dt className="text-[#5C5B57]">Presupuesto del arquetipo</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#141413] mt-0.5">
                      {analisisPresupuesto.presupuestoArquetipo}
                    </dd>
                  </div>
                )}
              </dl>

              {analisisPresupuesto.recomendacion && (
                <p className="text-xs text-[#5C5B57] leading-relaxed border-t border-[#E5E3DD] pt-2">
                  <span className="font-medium text-[#141413]">
                    Recomendación:{' '}
                  </span>
                  {analisisPresupuesto.recomendacion}
                </p>
              )}
            </div>
          )}
          <MontoAcordadoField
            montoAcordado={form.Monto_acordado}
            notasSesion={form.Notas_sesión}
            onChange={({ Monto_acordado, Notas_sesión }) =>
              setForm({
                ...form,
                Monto_acordado,
                Notas_sesión,
              })
            }
            labelClassName="block text-xs font-medium text-[#5C5B57] mb-1"
          />

          <div className="sm:col-span-2 lg:col-span-4">
            <label className="block text-xs font-medium text-[#5C5B57] mb-1">
              Notas de la sesión
            </label>
            <textarea
              rows={3}
              value={obtenerNotasGenerales(form.Notas_sesión)}
              onChange={(e) =>
                setForm({
                  ...form,
                  Notas_sesión: actualizarNotasGeneralesConPago(
                    form.Notas_sesión,
                    e.target.value,
                  ),
                })
              }
              className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4 border-t border-[#E5E3DD] pt-4">
            <div className="flex items-center justify-between gap-3 mb-2">
              <label
                htmlFor="detalle-condiciones-abono"
                className="block text-xs font-semibold text-[#141413]"
              >
                Condiciones de abono
              </label>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard
                    ?.writeText(CONDICIONES_ABONO_TEXTO)
                    .then(() => setCondicionesCopiadas(true))
                    .catch(() => {});
                }}
                className="px-2.5 py-1 border border-[#E5E3DD] bg-[#FAF9F6] hover:bg-[#F4F1EA] rounded-md text-xs font-medium text-[#141413] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {condicionesCopiadas ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                    Copiadas
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copiar texto
                  </>
                )}
              </button>
            </div>
            <div
              id="detalle-condiciones-abono"
              className="p-4 bg-[#FAF9F6] border border-[#E5E3DD] rounded-xl text-xs text-[#141413] leading-relaxed whitespace-pre-line"
            >
              {CONDICIONES_ABONO_TEXTO}
            </div>
          </div>
        </div>
      </form>

      {modalEliminarAbierto && (
        <div className="no-print fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-eliminar-cita-titulo"
            className="bg-white border border-[#E5E3DD] rounded-xl max-w-md w-full p-6 space-y-5"
          >
            <div className="flex items-start gap-3">
              <div className="p-2 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-[#991B1B] shrink-0">
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2
                  id="modal-eliminar-cita-titulo"
                  className="text-base font-semibold text-[#141413]"
                >
                  Eliminar cita
                </h2>
                <p className="text-sm text-[#5C5B57] leading-relaxed">
                  ¿Eliminar la cita{' '}
                  <strong className="font-mono text-[#141413]">{form.ID_sesion}</strong>
                  ? Se borrará también su código de cita{' '}
                  <strong className="font-mono text-[#141413]">{codigoCitaMostrar}</strong>{' '}
                  y no se puede deshacer.
                </p>
              </div>
            </div>

            {errorEliminar && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
                {errorEliminar}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E5E3DD]">
              <button
                type="button"
                disabled={eliminandoCita}
                onClick={() => {
                  setModalEliminarAbierto(false);
                  setErrorEliminar(null);
                }}
                className="px-4 py-2 border border-[#E5E3DD] bg-white text-xs sm:text-sm font-medium text-[#141413] hover:bg-[#FAF9F6] rounded-lg disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={eliminandoCita}
                onClick={() => void handleConfirmarEliminarCita()}
                className="px-4 py-2 bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs sm:text-sm font-semibold rounded-lg disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {eliminandoCita ? 'Eliminando...' : 'Eliminar definitivamente'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
