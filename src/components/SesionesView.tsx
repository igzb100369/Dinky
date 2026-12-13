import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  Info,
  Search,
} from 'lucide-react';
import {
  calcularConsistenciaValidacion,
  normalizarCorreo,
} from '../engine/archetypeEngine';
import {
  crearSesion,
  ResultadoNotificacionCorreo,
} from '../services/dinkyDb';
import {
  ARQUETIPOS_OPCIONES,
  BLOQUE_I_OPCIONES,
  BLOQUE_II_OPCIONES,
  BLOQUE_III_OPCIONES,
  BLOQUE_IV_OPCIONES,
  Cliente,
  CONSISTENCIA_PESO_OPCIONES,
  CONSISTENCIA_RITMO_OPCIONES,
  CONSISTENCIA_VACIO_OPCIONES,
  DETALLE_V_OPCIONES,
  ESTADOS_SESION,
  ORIGEN_V_OPCIONES,
  PerfilEstudio,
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
import { TamanoSelectField } from './TamanoSelectField';
import { ZonaSelectField } from './ZonaSelectField';
import {
  BLOQUE_INTRODUCCIONES,
  obtenerPersonalidadCarta,
} from '../utils/narrativaRitual';

interface SesionesViewProps {
  clientes: Cliente[];
  sesiones: Sesion[];
  sesionCodigos?: Record<string, string>;
  perfilEstudio?: PerfilEstudio | null;
  cargando: boolean;
  clientePreseleccionadoId: string | null;
  mensajeNotificacion?: string | null;
  onLimpiarMensajeNotificacion?: () => void;
  onLimpiarPreseleccion: () => void;
  onVerDetalleSesion: (sesionId: string) => void;
}

export const SesionesView: React.FC<SesionesViewProps> = ({
  clientes,
  sesiones,
  sesionCodigos = {},
  perfilEstudio,
  cargando,
  clientePreseleccionadoId,
  mensajeNotificacion,
  onLimpiarMensajeNotificacion,
  onLimpiarPreseleccion,
  onVerDetalleSesion,
}) => {
  const [clienteId, setClienteId] = useState<string>('');
  const [fechaSesion, setFechaSesion] = useState<string>(
    new Date().toISOString().slice(0, 10),
  );
  const [bloqueI, setBloqueI] = useState<string>('');
  const [bloqueII, setBloqueII] = useState<string>('');
  const [bloqueIII, setBloqueIII] = useState<string>('');
  const [matizIII, setMatizIII] = useState<string>('');
  const [bloqueIV, setBloqueIV] = useState<string>('');
  const [consistenciaPeso, setConsistenciaPeso] = useState<string>('');
  const [consistenciaRitmo, setConsistenciaRitmo] = useState<string>('');
  const [consistenciaVacio, setConsistenciaVacio] = useState<string>('');
  const [detalleV, setDetalleV] = useState<string>('');
  const [origenV, setOrigenV] = useState<string>('');
  const [transformacionV, setTransformacionV] = useState<string>('');
  const [nombreV, setNombreV] = useState<string>('');
  const [zona, setZona] = useState<string>('');
  const [estilo, setEstilo] = useState<string>('');
  const [tamano, setTamano] = useState<string>('');
  const [sesionesEstimadas, setSesionesEstimadas] = useState<string>('');
  const [nivelDetalle, setNivelDetalle] = useState<string>('');
  const [coverUp, setCoverUp] = useState<string>('No');
  const [montoAcordado, setMontoAcordado] = useState<string>('');
  const [estado, setEstado] = useState<string>('Pendiente');
  const [notasSesion, setNotasSesion] = useState<string>('');

  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [avisoCorreo, setAvisoCorreo] =
    useState<ResultadoNotificacionCorreo | null>(null);
  const [ultimaSesionGuardada, setUltimaSesionGuardada] = useState<Sesion | null>(
    null,
  );

  // Filtros: código de cita, cliente, estado, arquetipo
  const [busquedaCodigo, setBusquedaCodigo] = useState<string>('');
  const [filtroClienteId, setFiltroClienteId] = useState<string>('TODOS');
  const [filtroEstado, setFiltroEstado] = useState<string>('TODOS');
  const [filtroArquetipo, setFiltroArquetipo] = useState<string>('TODOS');

  useEffect(() => {
    if (clientePreseleccionadoId) {
      setClienteId(clientePreseleccionadoId);
      setFiltroClienteId(clientePreseleccionadoId);
      onLimpiarPreseleccion();
    }
  }, [clientePreseleccionadoId, onLimpiarPreseleccion]);

  const mapaClientes = useMemo(() => {
    const map = new Map<string, Cliente>();
    for (const c of clientes) {
      map.set(c.ID_cliente, c);
    }
    return map;
  }, [clientes]);

  const clienteSeleccionado = useMemo(
    () => mapaClientes.get(clienteId) ?? null,
    [mapaClientes, clienteId],
  );

  const sesionesFiltradas = useMemo(() => {
    const codigoFiltro = busquedaCodigo.trim().toUpperCase();
    return sesiones.filter((s) => {
      if (codigoFiltro) {
        const codigoSesion = (
          s.Codigo_cita ||
          sesionCodigos[s.ID_sesion] ||
          ''
        )
          .trim()
          .toUpperCase();
        if (!codigoSesion.includes(codigoFiltro)) {
          return false;
        }
      }
      if (filtroClienteId !== 'TODOS') {
        const cli = mapaClientes.get(filtroClienteId);
        const coincideId = s.Cliente_ID === filtroClienteId;
        const coincideCorreo =
          cli && normalizarCorreo(s.Correo_cliente) === normalizarCorreo(cli.Correo);
        if (!coincideId && !coincideCorreo) return false;
      }
      if (filtroEstado !== 'TODOS' && s.Estado !== filtroEstado) {
        return false;
      }
      if (filtroArquetipo !== 'TODOS' && (s.Arquetipo || 'No definido') !== filtroArquetipo) {
        return false;
      }
      return true;
    });
  }, [
    sesiones,
    sesionCodigos,
    busquedaCodigo,
    filtroClienteId,
    filtroEstado,
    filtroArquetipo,
    mapaClientes,
  ]);

  const sesionesPendientesAnalizar = useMemo(
    () => sesionesFiltradas.filter(sesionTieneArquetipoPendienteDeAnalizar),
    [sesionesFiltradas],
  );

  const consistenciaPreview = useMemo(
    () =>
      calcularConsistenciaValidacion({
        Consistencia_peso: consistenciaPeso,
        Consistencia_ritmo: consistenciaRitmo,
        Consistencia_vacio: consistenciaVacio,
      }),
    [consistenciaPeso, consistenciaRitmo, consistenciaVacio],
  );

  const handleSeleccionBloqueIII = (valor: string) => {
    setBloqueIII(valor);
    setMatizIII('');
  };

  const limpiarFormulario = () => {
    setBloqueI('');
    setBloqueII('');
    setBloqueIII('');
    setMatizIII('');
    setBloqueIV('');
    setConsistenciaPeso('');
    setConsistenciaRitmo('');
    setConsistenciaVacio('');
    setDetalleV('');
    setOrigenV('');
    setTransformacionV('');
    setNombreV('');
    setZona('');
    setEstilo('');
    setTamano('');
    setSesionesEstimadas('');
    setNivelDetalle('');
    setCoverUp('No');
    setMontoAcordado('');
    setEstado('Pendiente');
    setNotasSesion('');
  };

  const handleGuardarSesion = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorForm(null);
    setAvisoCorreo(null);

    if (!clienteSeleccionado) {
      setErrorForm('No se puede crear una sesión sin un cliente existente.');
      return;
    }

    setGuardando(true);
    try {
      const creada = await crearSesion(
        {
          Cliente_ID: clienteSeleccionado.ID_cliente,
          Correo_cliente: normalizarCorreo(clienteSeleccionado.Correo),
          Fecha_sesión: fechaSesion,
          Bloque_I: bloqueI,
          Bloque_II: bloqueII,
          Bloque_III: bloqueIII,
          Matiz_III: matizIII,
          Bloque_IV: bloqueIV,
          Consistencia_peso: consistenciaPeso,
          Consistencia_ritmo: consistenciaRitmo,
          Consistencia_vacio: consistenciaVacio,
          Consistencia_puntaje: consistenciaPreview.puntaje,
          Detalle_V: detalleV,
          Origen_V: origenV,
          Transformación_V: transformacionV,
          Nombre_V: nombreV,
          Notas_sesión: notasSesion,
          Estilo: estilo,
          Tamaño: tamano,
          Zona: zona,
          Sesiones_estimadas: sesionesEstimadas,
          Nivel_detalle: nivelDetalle,
          Cover_up: coverUp,
          Monto_acordado: montoAcordado,
          Estado: estado,
        },
        {
          nombreCliente: clienteSeleccionado.Nombre,
          onNotificacion: (res) => setAvisoCorreo(res),
        },
      );

      setUltimaSesionGuardada(creada);
      setFiltroClienteId(clienteSeleccionado.ID_cliente);
      limpiarFormulario();
    } catch (err) {
      setErrorForm(
        err instanceof Error ? err.message : 'No se pudo guardar la sesión.',
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-8">
      {mensajeNotificacion && (
        <div className="no-print px-4 py-3 bg-white border border-[#E5E3DD] rounded-lg text-sm text-[#141413] flex items-center justify-between gap-3">
          <span>{mensajeNotificacion}</span>
          {onLimpiarMensajeNotificacion && (
            <button
              type="button"
              onClick={onLimpiarMensajeNotificacion}
              className="text-xs text-[#5C5B57] hover:text-[#141413] whitespace-nowrap"
            >
              Cerrar
            </button>
          )}
        </div>
      )}
      {/* Resultado automático + Cédula de Autor tras guardar */}
      {ultimaSesionGuardada && (
        <section
          aria-live="polite"
          className="space-y-4"
        >
          <div className="no-print bg-white border border-[#E5E3DD] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-3">
              {ultimaSesionGuardada.Arquetipo === 'No definido' ? (
                <Info className="w-5 h-5 text-[#5C5B57] shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <CheckCircle2
                  className="w-5 h-5 text-[#9E2A2B] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              <div>
                <div className="text-sm font-semibold text-[#141413]">
                  Sesión {ultimaSesionGuardada.ID_sesion} guardada
                </div>
                <div className="text-xs text-[#5C5B57]">
                  {ultimaSesionGuardada.Arquetipo === 'No definido'
                    ? 'Falta uno o más bloques (I–IV): el arquetipo quedó sin definir y el diagnóstico automático vacío.'
                    : 'Cálculo determinista completado en el servidor.'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onVerDetalleSesion(ultimaSesionGuardada.ID_sesion)}
                className="px-3.5 py-2 bg-[#141413] text-white text-xs font-medium rounded-lg hover:bg-[#2B2B29] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                Ver detalle completo
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setUltimaSesionGuardada(null)}
                className="text-xs text-[#5C5B57] hover:text-[#141413] whitespace-nowrap"
              >
                Cerrar
              </button>
            </div>
          </div>

          {avisoCorreo?.mensaje && (
            <div
              className={`no-print p-3 border rounded-xl text-xs ${
                avisoCorreo.enviado
                  ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                  : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
              }`}
            >
              {avisoCorreo.mensaje}
            </div>
          )}

          {sesionTieneArquetipoPendienteDeAnalizar(ultimaSesionGuardada) && (
            <div
              role="status"
              className="no-print p-4 bg-[#FFFBEB] border border-[#F59E0B] rounded-xl flex items-start gap-3"
            >
              <AlertTriangle
                className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-[#92400E]">
                Arquetipo pendiente de analizar. Este cliente hizo el descubrimiento. Completa los bloques V en la sesión.
              </p>
            </div>
          )}

          <CedulaAutorCard
            sesion={ultimaSesionGuardada}
            cliente={mapaClientes.get(ultimaSesionGuardada.Cliente_ID) ?? null}
            perfilEstudio={perfilEstudio}
          />
        </section>
      )}

      {/* Formulario de nueva sesión */}
      <section className="no-print bg-white border border-[#E5E3DD] rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#E5E3DD] pb-4 mb-6">
          <div>
            <h2 className="text-lg font-semibold text-[#141413]">
              Nueva sesión — Ritual de cartas y datos técnicos
            </h2>
            <p className="text-xs text-[#5C5B57] mt-0.5">
              El diagnóstico y las recomendaciones se calculan automáticamente en el servidor al guardar. Si falta algún bloque I–IV, se guarda como &ldquo;No definido&rdquo;.
            </p>
          </div>
          <CalendarPlus className="w-5 h-5 text-[#5C5B57] shrink-0" aria-hidden="true" />
        </div>

        <form onSubmit={handleGuardarSesion} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#141413] mb-1">
                Cliente existente *
              </label>
              <select
                required
                value={clienteId}
                onChange={(e) => setClienteId(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
              >
                <option value="">Seleccionar cliente...</option>
                {clientes.map((c) => (
                  <option key={c.ID_cliente} value={c.ID_cliente}>
                    {c.Nombre} — {c.Correo} ({c.ID_cliente})
                  </option>
                ))}
              </select>
              {clienteSeleccionado && (
                <p className="mt-1.5 text-xs font-mono text-[#5C5B57] tabular-nums">
                  Correo vinculado: {normalizarCorreo(clienteSeleccionado.Correo)}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">
                Fecha de sesión
              </label>
              <input
                type="date"
                value={fechaSesion}
                onChange={(e) => setFechaSesion(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
              />
            </div>
          </div>

          <div className="border-t border-[#E5E3DD] pt-6">
            <h3 className="text-sm font-semibold text-[#141413] mb-4">
              Bloques I–IV del ritual
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-0.5">
                  Bloque I
                </label>
                <p className="text-[11px] text-[#5C5B57] mb-1.5">
                  {BLOQUE_INTRODUCCIONES[1]}
                </p>
                <select
                  value={bloqueI}
                  onChange={(e) => setBloqueI(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                >
                  <option value="">Sin definir</option>
                  {BLOQUE_I_OPCIONES.map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>
                {obtenerPersonalidadCarta(bloqueI) && (
                  <p className="mt-1.5 text-xs text-[#5C5B57] leading-relaxed">
                    {obtenerPersonalidadCarta(bloqueI)}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141413] mb-0.5">
                  Bloque II
                </label>
                <p className="text-[11px] text-[#5C5B57] mb-1.5">
                  {BLOQUE_INTRODUCCIONES[2]}
                </p>
                <select
                  value={bloqueII}
                  onChange={(e) => setBloqueII(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                >
                  <option value="">Sin definir</option>
                  {BLOQUE_II_OPCIONES.map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>
                {obtenerPersonalidadCarta(bloqueII) && (
                  <p className="mt-1.5 text-xs text-[#5C5B57] leading-relaxed">
                    {obtenerPersonalidadCarta(bloqueII)}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141413] mb-0.5">
                  Bloque III
                </label>
                <p className="text-[11px] text-[#5C5B57] mb-1.5">
                  {BLOQUE_INTRODUCCIONES[3]}
                </p>
                <select
                  value={bloqueIII}
                  onChange={(e) => handleSeleccionBloqueIII(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                >
                  <option value="">Sin definir</option>
                  {BLOQUE_III_OPCIONES.map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>
                {obtenerPersonalidadCarta(bloqueIII) && (
                  <p className="mt-1.5 text-xs text-[#5C5B57] leading-relaxed">
                    {obtenerPersonalidadCarta(bloqueIII)}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141413] mb-0.5">
                  Bloque IV
                </label>
                <p className="text-[11px] text-[#5C5B57] mb-1.5">
                  {BLOQUE_INTRODUCCIONES[4]}
                </p>
                <select
                  value={bloqueIV}
                  onChange={(e) => setBloqueIV(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                >
                  <option value="">Sin definir</option>
                  {BLOQUE_IV_OPCIONES.map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>
                {obtenerPersonalidadCarta(bloqueIV) && (
                  <p className="mt-1.5 text-xs text-[#5C5B57] leading-relaxed">
                    {obtenerPersonalidadCarta(bloqueIV)}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#E5E3DD] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h4 className="text-xs font-semibold text-[#141413]">
                    Validación de consistencia (0–6 puntos)
                  </h4>
                  <p className="text-xs text-[#5C5B57] mt-0.5">
                    Completa estas tres preguntas en estudio después del Bloque IV.
                  </p>
                </div>
                <div className="text-xs font-mono tabular-nums px-2.5 py-1 bg-[#FAF9F6] border border-[#E5E3DD] rounded-md text-[#141413] self-start sm:self-auto">
                  {consistenciaPreview.puntaje !== null
                    ? `${consistenciaPreview.puntaje}/6 · ${consistenciaPreview.nivel}`
                    : 'Sin validar'}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    1. El Peso: ¿Hubo una opción más pesada o ligera que las otras? ¿Cuál y por qué?
                  </label>
                  <select
                    value={consistenciaPeso}
                    onChange={(e) => setConsistenciaPeso(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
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
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    2. El Ritmo: ¿Fue un proceso natural o tuviste que forzarlo?
                  </label>
                  <select
                    value={consistenciaRitmo}
                    onChange={(e) => setConsistenciaRitmo(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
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
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    3. El Vacío: ¿Sientes que falta algo o las opciones cubren lo que necesitas?
                  </label>
                  <select
                    value={consistenciaVacio}
                    onChange={(e) => setConsistenciaVacio(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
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
          </div>

          <div className="border-t border-[#E5E3DD] pt-6">
            <h3 className="text-sm font-semibold text-[#141413] mb-4">
              Bloque V
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Detalle (Bloque V)
                </label>
                <select
                  value={detalleV}
                  onChange={(e) => setDetalleV(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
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
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Origen (Bloque V)
                </label>
                <select
                  value={origenV}
                  onChange={(e) => setOrigenV(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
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
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Transformación (Bloque V)
                </label>
                <select
                  value={transformacionV}
                  onChange={(e) => setTransformacionV(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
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
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Nombre verbalizado (Bloque V)
                </label>
                <input
                  type="text"
                  value={nombreV}
                  onChange={(e) => setNombreV(e.target.value)}
                  placeholder='Ej. "El Guardián"'
                  className="w-full px-3 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-[#E5E3DD] pt-6">
            <h3 className="text-sm font-semibold text-[#141413] mb-4">
              Decisiones del tatuador y estado
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <ZonaSelectField
                value={zona}
                onChange={setZona}
              />
              <EstiloSelectField
                value={estilo}
                onChange={setEstilo}
              />
              <TamanoSelectField
                value={tamano}
                onChange={setTamano}
              />
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Sesiones estimadas
                </label>
                <input
                  type="text"
                  value={sesionesEstimadas}
                  onChange={(e) => setSesionesEstimadas(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Nivel de detalle
                </label>
                <input
                  type="text"
                  value={nivelDetalle}
                  onChange={(e) => setNivelDetalle(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Cover up
                </label>
                <select
                  value={coverUp}
                  onChange={(e) => setCoverUp(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                >
                  <option value="No">No</option>
                  <option value="Sí">Sí</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Estado
                </label>
                <select
                  value={estado}
                  onChange={(e) => setEstado(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                >
                  {ESTADOS_SESION.map((est) => (
                    <option key={est} value={est}>
                      {est}
                    </option>
                  ))}
                </select>
              </div>

              <MontoAcordadoField
                montoAcordado={montoAcordado}
                notasSesion={notasSesion}
                onChange={({ Monto_acordado, Notas_sesión }) => {
                  setMontoAcordado(Monto_acordado);
                  setNotasSesion(Notas_sesión);
                }}
              />

              <div className="sm:col-span-2 lg:col-span-4">
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Notas de la sesión
                </label>
                <textarea
                  rows={2}
                  value={obtenerNotasGenerales(notasSesion)}
                  onChange={(e) =>
                    setNotasSesion(
                      actualizarNotasGeneralesConPago(
                        notasSesion,
                        e.target.value,
                      ),
                    )
                  }
                  className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                />
              </div>
            </div>
          </div>

          {errorForm && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
              {errorForm}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E5E3DD]">
            <button
              type="button"
              onClick={limpiarFormulario}
              className="px-4 py-2 text-sm font-medium text-[#5C5B57] hover:text-[#141413] whitespace-nowrap"
            >
              Limpiar
            </button>
            <button
              type="submit"
              disabled={guardando || clientes.length === 0}
              className="px-5 py-2.5 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {guardando ? 'Calculando en servidor...' : 'Guardar sesión y calcular'}
            </button>
          </div>
        </form>
      </section>

      {/* Historial de sesiones filtrable por cliente, estado o arquetipo */}
      <section className="no-print bg-white border border-[#E5E3DD] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E3DD] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#141413]">
              Todas las sesiones
            </h2>
            <p className="text-xs text-[#5C5B57] mt-0.5 tabular-nums">
              {sesionesFiltradas.length} sesiones mostradas
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#8A8882] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={busquedaCodigo}
                onChange={(e) => setBusquedaCodigo(e.target.value)}
                placeholder="Código de cita (ej. BGRR63)"
                aria-label="Buscar por código de cita"
                className="w-full sm:w-56 pl-8 pr-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-xs font-mono uppercase placeholder:normal-case placeholder:font-sans focus:outline-none focus:border-[#141413]"
              />
            </div>

            <select
              value={filtroClienteId}
              onChange={(e) => setFiltroClienteId(e.target.value)}
              aria-label="Filtrar por cliente"
              className="px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-xs focus:outline-none focus:border-[#141413]"
            >
              <option value="TODOS">Todos los clientes</option>
              {clientes.map((c) => (
                <option key={c.ID_cliente} value={c.ID_cliente}>
                  {c.Nombre} ({c.Correo})
                </option>
              ))}
            </select>

            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              aria-label="Filtrar por estado"
              className="px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-xs focus:outline-none focus:border-[#141413]"
            >
              <option value="TODOS">Todos los estados</option>
              {ESTADOS_SESION.map((est) => (
                <option key={est} value={est}>
                  {est}
                </option>
              ))}
            </select>

            <select
              value={filtroArquetipo}
              onChange={(e) => setFiltroArquetipo(e.target.value)}
              aria-label="Filtrar por arquetipo"
              className="px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-xs focus:outline-none focus:border-[#141413]"
            >
              <option value="TODOS">Todos los arquetipos</option>
              {ARQUETIPOS_OPCIONES.map((arq) => (
                <option key={arq} value={arq}>
                  {arq}
                </option>
              ))}
            </select>
          </div>
        </div>

        {sesionesPendientesAnalizar.length > 0 && (
          <div
            role="status"
            className="mx-6 mt-4 p-4 bg-[#FFFBEB] border border-[#F59E0B] rounded-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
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
            <div className="flex flex-wrap items-center gap-2 shrink-0 pl-8 sm:pl-0">
              {sesionesPendientesAnalizar.slice(0, 4).map((s) => (
                <button
                  key={s.ID_sesion}
                  type="button"
                  onClick={() => onVerDetalleSesion(s.ID_sesion)}
                  className="px-2.5 py-1 bg-white border border-[#F59E0B] text-[#92400E] hover:bg-[#FEF3C7] rounded-md font-mono text-xs tabular-nums transition-colors whitespace-nowrap"
                >
                  {s.ID_sesion}
                </button>
              ))}
              {sesionesPendientesAnalizar.length > 4 && (
                <span className="text-xs font-medium text-[#92400E] tabular-nums">
                  +{sesionesPendientesAnalizar.length - 4} más
                </span>
              )}
            </div>
          </div>
        )}

        {cargando ? (
          <div className="p-8 space-y-3">
            <div className="h-10 bg-[#F7F6F3] rounded animate-pulse" />
            <div className="h-10 bg-[#F7F6F3] rounded animate-pulse" />
          </div>
        ) : sesionesFiltradas.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5C5B57]">
            No hay sesiones que coincidan con los filtros seleccionados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E3DD] bg-[#FAF9F6] text-xs font-medium text-[#5C5B57]">
                  <th className="py-3 px-4 whitespace-nowrap">Sesión</th>
                  <th className="py-3 px-4 whitespace-nowrap">Cliente</th>
                  <th className="py-3 px-4 whitespace-nowrap">Fecha</th>
                  <th className="py-3 px-4 whitespace-nowrap">Estado</th>
                  <th className="py-3 px-4 whitespace-nowrap">Arquetipo</th>
                  <th className="py-3 px-4 whitespace-nowrap">Consistencia</th>
                  <th className="py-3 px-4 whitespace-nowrap">Presupuesto est.</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E3DD] text-sm">
                {sesionesFiltradas.map((s) => {
                  const cli = mapaClientes.get(s.Cliente_ID);
                  const codigoSesion = (
                    s.Codigo_cita ||
                    sesionCodigos[s.ID_sesion] ||
                    ''
                  ).trim();
                  return (
                    <tr
                      key={s.ID_sesion}
                      onClick={() => onVerDetalleSesion(s.ID_sesion)}
                      className="cursor-pointer hover:bg-[#FAF9F6] transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-mono text-xs text-[#141413] tabular-nums flex items-center gap-1.5">
                          <span>{s.ID_sesion}</span>
                          {codigoSesion && (
                            <span className="px-1.5 py-0.5 bg-[#FAF9F6] border border-[#E5E3DD] rounded text-[11px] text-[#5C5B57]">
                              {codigoSesion}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#5C5B57] truncate max-w-[180px]">
                          {s.Zona || 'Zona sin definir'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#141413]">
                          {cli?.Nombre ?? 'Cliente'}
                        </div>
                        <div className="text-xs font-mono text-[#5C5B57]">
                          {s.Correo_cliente}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#5C5B57] whitespace-nowrap">
                        {s.Fecha_sesión || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#141413] whitespace-nowrap">
                        {s.Estado}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-sm font-medium text-[#141413] whitespace-nowrap">
                          {s.Arquetipo || 'No definido'}
                        </div>
                        {!s.Fecha_sesión && s.Arquetipo && s.Arquetipo !== 'No definido' && (
                          <div className="mt-0.5 text-[11px] font-medium text-[#9E2A2B] whitespace-nowrap">
                            Sin fecha · Enviar arquetipo
                          </div>
                        )}
                        {sesionTieneArquetipoPendienteDeAnalizar(s) && (
                          <div
                            className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#B45309] whitespace-nowrap"
                            title="Arquetipo pendiente de analizar. Este cliente hizo el descubrimiento. Completa los bloques V en la sesión."
                          >
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Completar bloques V</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#5C5B57] whitespace-nowrap">
                        {s.Consistencia || '—'}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#141413] whitespace-nowrap">
                        {s.Presupuesto_estimado || '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className="text-xs font-medium text-[#9E2A2B] hover:underline">
                          Ver diagnóstico
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
