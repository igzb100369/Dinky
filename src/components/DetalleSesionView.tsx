import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Save,
} from 'lucide-react';
import {
  actualizarSesion,
  ResultadoNotificacionCorreo,
} from '../services/dinkyDb';
import {
  BLOQUE_I_OPCIONES,
  BLOQUE_II_OPCIONES,
  BLOQUE_III_OPCIONES,
  BLOQUE_IV_OPCIONES,
  Cliente,
  DETALLE_V_OPCIONES,
  ESTADOS_SESION,
  ORIGEN_V_OPCIONES,
  Sesion,
  sesionTieneArquetipoPendienteDeAnalizar,
  TRANSFORMACION_V_OPCIONES,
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

interface DetalleSesionViewProps {
  sesion: Sesion | null;
  clientes: Cliente[];
  codigoCita?: string;
  onVolver: () => void;
}

export const DetalleSesionView: React.FC<DetalleSesionViewProps> = ({
  sesion,
  clientes,
  codigoCita,
  onVolver,
}) => {
  const [form, setForm] = useState<Sesion | null>(sesion);
  const [guardando, setGuardando] = useState(false);
  const [guardadoOk, setGuardadoOk] = useState(false);
  const [codigoCopiado, setCodigoCopiado] = useState(false);
  const [avisoCorreo, setAvisoCorreo] =
    useState<ResultadoNotificacionCorreo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ritualAbierto, setRitualAbierto] = useState(false);

  useEffect(() => {
    setForm(sesion);
  }, [sesion]);

  useEffect(() => {
    setGuardadoOk(false);
    setAvisoCorreo(null);
    setError(null);
    setRitualAbierto(false);
    setCodigoCopiado(false);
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
        <button
          type="button"
          onClick={onVolver}
          className="mt-4 px-4 py-2 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] whitespace-nowrap"
        >
          Volver a Sesiones
        </button>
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

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <button
          type="button"
          onClick={onVolver}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#5C5B57] hover:text-[#141413] transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Volver al listado de sesiones
        </button>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#5C5B57] tabular-nums">
          <span>
            {form.ID_sesion} · Cliente: {form.Cliente_ID} · {form.Correo_cliente}
          </span>
          {(form.Codigo_cita || codigoCita) && (
            <button
              type="button"
              onClick={() => {
                const codigoVisible = form.Codigo_cita || codigoCita || '';
                void navigator.clipboard
                  ?.writeText(codigoVisible)
                  .then(() => setCodigoCopiado(true))
                  .catch(() => {});
              }}
              className="px-2 py-1 border border-[#E5E3DD] bg-white hover:bg-[#FAF9F6] rounded-md text-[#141413] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              title="Copiar código de cita para el cliente"
            >
              <span>Código: {form.Codigo_cita || codigoCita}</span>
              {codigoCopiado ? (
                <Check className="w-3 h-3 text-[#166534]" aria-hidden="true" />
              ) : (
                <Copy className="w-3 h-3 text-[#5C5B57]" aria-hidden="true" />
              )}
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

      {/* Cédula de Autor (visual, imprimible y descargable) */}
      <CedulaAutorCard sesion={form} cliente={clienteVinculado} />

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
            <label className="block text-xs font-medium text-[#5C5B57] mb-1">
              Bloque I
            </label>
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
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5B57] mb-1">
              Bloque II
            </label>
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
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5B57] mb-1">
              Bloque III
            </label>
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
            {form.Bloque_III.startsWith('III.A') && (
              <div className="mt-2">
                <label className="block text-xs text-[#5C5B57] mb-1">
                  Matiz del bloque III
                </label>
                <select
                  value={form.Matiz_III || ''}
                  onChange={(e) => setForm({ ...form, Matiz_III: e.target.value })}
                  aria-label="Matiz del bloque III (III.A)"
                  className="w-full px-2.5 py-1.5 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg text-xs"
                >
                  <option value="">Sin detalle (10-15 cm)</option>
                  <option value="Grande">Grande (15-20 cm)</option>
                  <option value="Pequeño">Pequeño (5-10 cm)</option>
                </select>
              </div>
            )}
            {form.Bloque_III.startsWith('III.D') && (
              <div className="mt-2">
                <label className="block text-xs text-[#5C5B57] mb-1">
                  Matiz del bloque III
                </label>
                <select
                  value={form.Matiz_III || ''}
                  onChange={(e) => setForm({ ...form, Matiz_III: e.target.value })}
                  aria-label="Matiz del bloque III (III.D)"
                  className="w-full px-2.5 py-1.5 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg text-xs"
                >
                  <option value="">Sin detalle (10-15 cm)</option>
                  <option value="Efímero">Efímero (5-10 cm)</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5B57] mb-1">
              Bloque IV
            </label>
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
        </div>
      </form>
    </div>
  );
};
