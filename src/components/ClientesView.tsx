import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2, UserPlus, X } from 'lucide-react';
import { normalizarCorreo } from '../engine/archetypeEngine';
import {
  actualizarCliente,
  crearCliente,
  eliminarClienteYSesiones,
} from '../services/dinkyDb';
import {
  CANAL_CAPTACION_OPCIONES,
  Cliente,
  COLOR_DESEADO_OPCIONES,
  CONSENTIMIENTO_TEXTO,
  ESTILO_DESEADO_OPCIONES,
  GENERO_OPCIONES,
  NIVEL_DETALLE_DESEADO_OPCIONES,
  Sesion,
  TIPO_CLIENTE_OPCIONES,
} from '../types/dinky';

interface ClientesViewProps {
  clientes: Cliente[];
  sesiones: Sesion[];
  cargando: boolean;
  onSeleccionarSesion: (sesionId: string) => void;
  onNuevaSesionParaCliente: (clienteId: string) => void;
}

interface ClienteFormState {
  ID_cliente: string;
  Nombre: string;
  Correo: string;
  CorreoAnterior: string;
  Teléfono: string;
  Nro_cedula: string;
  Edad: string;
  Género: string;
  Canal_captacion: string;
  Alergias: string;
  Consentimiento: boolean;
  Timestamp_consentimiento: string;
  Tipo_cliente: string;
  Notas: string;
  Estilo_deseado: string;
  Color_deseado: string;
  Nivel_detalle_deseado: string;
  Imagen_referencia_url: string;
  Fecha_registro: string;
}

function crearEstadoInicial(): ClienteFormState {
  const ahora = new Date().toISOString();
  return {
    ID_cliente: '',
    Nombre: '',
    Correo: '',
    CorreoAnterior: '',
    Teléfono: '',
    Nro_cedula: '',
    Edad: '',
    Género: '',
    Canal_captacion: '',
    Alergias: '',
    Consentimiento: false,
    Timestamp_consentimiento: '',
    Tipo_cliente: 'Nuevo',
    Notas: '',
    Estilo_deseado: '',
    Color_deseado: '',
    Nivel_detalle_deseado: '',
    Imagen_referencia_url: '',
    Fecha_registro: ahora,
  };
}

function formatearFecha(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-VE', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export const ClientesView: React.FC<ClientesViewProps> = ({
  clientes,
  sesiones,
  cargando,
  onSeleccionarSesion,
  onNuevaSesionParaCliente,
}) => {
  const [busqueda, setBusqueda] = useState('');
  const [clienteActivoId, setClienteActivoId] = useState<string | null>(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [form, setForm] = useState<ClienteFormState>(crearEstadoInicial);
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [mensajeOk, setMensajeOk] = useState<string | null>(null);
  const [imagenRefError, setImagenRefError] = useState(false);
  const [modalEliminarAbierto, setModalEliminarAbierto] = useState(false);
  const [eliminandoCliente, setEliminandoCliente] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null);

  const clientesFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return clientes;
    return clientes.filter(
      (c) =>
        c.Nombre.toLowerCase().includes(q) ||
        c.Correo.toLowerCase().includes(q),
    );
  }, [clientes, busqueda]);

  const clienteActivo = useMemo(
    () => clientes.find((c) => c.ID_cliente === clienteActivoId) ?? null,
    [clientes, clienteActivoId],
  );

  const sesionesPorCliente = useMemo(() => {
    const mapa = new Map<string, Sesion[]>();
    for (const s of sesiones) {
      const actual = mapa.get(s.Cliente_ID) ?? [];
      actual.push(s);
      mapa.set(s.Cliente_ID, actual);
    }
    return mapa;
  }, [sesiones]);

  const sesionesClienteActivo = useMemo(() => {
    if (!clienteActivo) return [];
    const correoNorm = normalizarCorreo(clienteActivo.Correo);
    return sesiones.filter(
      (s) =>
        s.Cliente_ID === clienteActivo.ID_cliente ||
        normalizarCorreo(s.Correo_cliente) === correoNorm,
    );
  }, [clienteActivo, sesiones]);

  const abrirNuevoCliente = () => {
    setForm(crearEstadoInicial());
    setModoEdicion(false);
    setErrorForm(null);
    setModalAbierto(true);
  };

  const abrirEditarCliente = (c: Cliente) => {
    setForm({
      ID_cliente: c.ID_cliente,
      Nombre: c.Nombre,
      Correo: c.Correo,
      CorreoAnterior: c.Correo,
      Teléfono: c.Teléfono,
      Nro_cedula: c.Nro_cedula,
      Edad: c.Edad === null || c.Edad === undefined ? '' : String(c.Edad),
      Género: c.Género,
      Canal_captacion: c.Canal_captacion,
      Alergias: c.Alergias || '',
      Consentimiento: c.Consentimiento,
      Timestamp_consentimiento: c.Timestamp_consentimiento,
      Tipo_cliente: c.Tipo_cliente || 'Nuevo',
      Notas: c.Notas || '',
      Estilo_deseado: c.Estilo_deseado || '',
      Color_deseado: c.Color_deseado || '',
      Nivel_detalle_deseado: c.Nivel_detalle_deseado || '',
      Imagen_referencia_url: c.Imagen_referencia_url || '',
      Fecha_registro: c.Fecha_registro,
    });
    setModoEdicion(true);
    setErrorForm(null);
    setModalAbierto(true);
  };

  const toggleConsentimiento = (checked: boolean) => {
    setForm((prev) => ({
      ...prev,
      Consentimiento: checked,
      Timestamp_consentimiento: checked
        ? prev.Timestamp_consentimiento || new Date().toISOString()
        : '',
    }));
  };

  const handleGuardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorForm(null);
    setMensajeOk(null);

    if (!form.Nombre.trim()) {
      setErrorForm('El nombre del cliente es obligatorio.');
      return;
    }
    const correoNorm = normalizarCorreo(form.Correo);
    if (!correoNorm || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoNorm)) {
      setErrorForm('Ingresa un correo electrónico válido.');
      return;
    }
    const duplicado = clientes.find(
      (c) =>
        normalizarCorreo(c.Correo) === correoNorm &&
        (!modoEdicion || c.ID_cliente !== form.ID_cliente),
    );
    if (duplicado) {
      setErrorForm('Ya existe un cliente registrado con ese correo electrónico.');
      return;
    }

    const edadStr = form.Edad.trim();
    const edadNum = Number(edadStr);
    if (edadStr !== '' && (Number.isNaN(edadNum) || edadNum < 1 || edadNum > 130)) {
      setErrorForm('La edad debe ser un número válido entre 1 y 130.');
      return;
    }
    const edadFinal = edadStr === '' ? null : Math.round(edadNum);

    setGuardando(true);
    try {
      if (modoEdicion) {
        const actualizado = await actualizarCliente(
          {
            ID_cliente: form.ID_cliente,
            Nombre: form.Nombre.trim(),
            Correo: correoNorm,
            Teléfono: form.Teléfono.trim(),
            Nro_cedula: form.Nro_cedula.trim(),
            Edad: edadFinal,
            Género: form.Género,
            Canal_captacion: form.Canal_captacion,
            Alergias: form.Alergias.trim(),
            Consentimiento: form.Consentimiento,
            Timestamp_consentimiento: form.Consentimiento
              ? form.Timestamp_consentimiento || new Date().toISOString()
              : '',
            Tipo_cliente: form.Tipo_cliente || 'Nuevo',
            Notas: form.Notas.trim(),
            Estilo_deseado: form.Estilo_deseado,
            Color_deseado: form.Color_deseado,
            Nivel_detalle_deseado: form.Nivel_detalle_deseado,
            Imagen_referencia_url: form.Imagen_referencia_url.trim(),
            Fecha_registro: form.Fecha_registro,
          },
          form.CorreoAnterior,
        );
        setClienteActivoId(actualizado.ID_cliente);
        setImagenRefError(false);
        setMensajeOk(`Cliente ${actualizado.Nombre} actualizado correctamente.`);
      } else {
        const creado = await crearCliente({
          Nombre: form.Nombre.trim(),
          Correo: correoNorm,
          Teléfono: form.Teléfono.trim(),
          Nro_cedula: form.Nro_cedula.trim(),
          Edad: edadFinal,
          Género: form.Género,
          Canal_captacion: form.Canal_captacion,
          Alergias: form.Alergias.trim(),
          Consentimiento: form.Consentimiento,
          Timestamp_consentimiento: form.Consentimiento
            ? form.Timestamp_consentimiento || new Date().toISOString()
            : '',
          Tipo_cliente: form.Tipo_cliente || 'Nuevo',
          Notas: form.Notas.trim(),
          Estilo_deseado: form.Estilo_deseado,
          Color_deseado: form.Color_deseado,
          Nivel_detalle_deseado: form.Nivel_detalle_deseado,
          Imagen_referencia_url: form.Imagen_referencia_url.trim(),
          Fecha_registro: form.Fecha_registro,
        });
        setClienteActivoId(creado.ID_cliente);
        setMensajeOk(`Cliente ${creado.Nombre} registrado (${creado.ID_cliente}).`);
      }
      setModalAbierto(false);
    } catch (err) {
      setErrorForm(
        err instanceof Error ? err.message : 'No se pudo guardar el cliente.',
      );
    } finally {
      setGuardando(false);
    }
  };

  const handleConfirmarEliminarCliente = async () => {
    if (!clienteActivo) return;
    setErrorEliminar(null);
    setEliminandoCliente(true);
    try {
      const nombreCliente = clienteActivo.Nombre;
      const res = await eliminarClienteYSesiones(clienteActivo);
      setModalEliminarAbierto(false);
      setClienteActivoId(null);
      setMensajeOk(
        `Cliente ${nombreCliente} y ${res.sesionesEliminadas} sesiones eliminados.`,
      );
    } catch (err) {
      let msg = 'No se pudo eliminar el cliente.';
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
      setEliminandoCliente(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Búsqueda y acciones */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#5C5B57] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre o correo..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E5E3DD] rounded-lg text-sm text-[#141413] placeholder:text-[#8A8882] focus:outline-none focus:border-[#141413] transition-colors"
          />
        </div>

        <div className="flex items-center gap-6">
          <div className="text-xs text-[#5C5B57] tabular-nums flex items-center gap-2">
            <span>{clientes.length} clientes</span>
            <span aria-hidden="true">·</span>
            <span>{sesiones.length} sesiones</span>
          </div>
          <button
            type="button"
            onClick={abrirNuevoCliente}
            className="px-4 py-2.5 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Nuevo cliente
          </button>
        </div>
      </div>

      {mensajeOk && (
        <div className="px-4 py-3 bg-white border border-[#E5E3DD] rounded-lg text-sm text-[#141413] flex items-center justify-between">
          <span>{mensajeOk}</span>
          <button
            type="button"
            onClick={() => setMensajeOk(null)}
            className="text-xs text-[#5C5B57] hover:text-[#141413] whitespace-nowrap"
          >
            Cerrar
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className={`${
            clienteActivo ? 'lg:col-span-7' : 'lg:col-span-12'
          } bg-white border border-[#E5E3DD] rounded-xl overflow-hidden`}
        >
          {cargando ? (
            <div className="p-8 space-y-3">
              <div className="h-5 bg-[#EFECE6] rounded w-1/3 animate-pulse" />
              <div className="h-10 bg-[#F7F6F3] rounded animate-pulse" />
              <div className="h-10 bg-[#F7F6F3] rounded animate-pulse" />
            </div>
          ) : clientesFiltrados.length === 0 ? (
            <div className="p-12 text-center">
              <UserPlus className="w-8 h-8 text-[#8A8882] mx-auto mb-3" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#141413]">
                {busqueda ? 'Sin coincidencias' : 'Aún no hay clientes registrados'}
              </h2>
              <p className="mt-1.5 text-sm text-[#5C5B57] max-w-md mx-auto">
                {busqueda
                  ? 'Prueba con otro nombre o correo electrónico.'
                  : 'Registra el primer cliente manualmente o espera solicitudes desde el formulario público.'}
              </p>
              {!busqueda && (
                <button
                  type="button"
                  onClick={abrirNuevoCliente}
                  className="mt-5 px-4 py-2 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] transition-colors whitespace-nowrap"
                >
                  Registrar primer cliente
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E3DD] bg-[#FAF9F6] text-xs font-medium text-[#5C5B57]">
                    <th className="py-3 px-4 whitespace-nowrap">Cliente</th>
                    <th className="py-3 px-4 whitespace-nowrap">Correo</th>
                    <th className="py-3 px-4 whitespace-nowrap">Teléfono</th>
                    <th className="py-3 px-4 whitespace-nowrap">Consentimiento</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Sesiones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E3DD] text-sm">
                  {clientesFiltrados.map((c) => {
                    const seleccionado = c.ID_cliente === clienteActivoId;
                    const cantSesiones = sesionesPorCliente.get(c.ID_cliente)?.length ?? 0;
                    return (
                      <tr
                        key={c.ID_cliente}
                        onClick={() => {
                          setClienteActivoId(c.ID_cliente);
                          setImagenRefError(false);
                        }}
                        className={`cursor-pointer transition-colors ${
                          seleccionado ? 'bg-[#F4F1EA]' : 'hover:bg-[#FAF9F6]'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#141413]">{c.Nombre}</div>
                          <div className="text-xs font-mono text-[#5C5B57] tabular-nums">
                            {c.ID_cliente} · {c.Tipo_cliente || 'Nuevo'}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#141413] font-mono text-xs">
                          {c.Correo}
                        </td>
                        <td className="py-3 px-4 text-[#5C5B57] font-mono text-xs tabular-nums whitespace-nowrap">
                          {c.Teléfono || '—'}
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          <span
                            className={
                              c.Consentimiento
                                ? 'text-[#166534] font-medium'
                                : 'text-[#9E2A2B] font-medium'
                            }
                          >
                            {c.Consentimiento ? 'Aceptado' : 'Pendiente'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#141413]">
                          {cantSesiones}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Detalle del cliente (18 campos) e historial */}
        {clienteActivo && (
          <div className="lg:col-span-5 bg-white border border-[#E5E3DD] rounded-xl p-6 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E3DD] pb-4">
              <div>
                <h2 className="text-lg font-semibold text-[#141413]">
                  {clienteActivo.Nombre}
                </h2>
                <p className="text-xs font-mono text-[#5C5B57] mt-0.5 tabular-nums">
                  {clienteActivo.ID_cliente} · {clienteActivo.Correo}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => abrirEditarCliente(clienteActivo)}
                  className="px-3 py-1.5 text-xs font-medium border border-[#E5E3DD] text-[#141413] rounded-lg hover:bg-[#FAF9F6] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setErrorEliminar(null);
                    setModalEliminarAbierto(true);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold bg-[#991B1B] text-white rounded-lg hover:bg-[#7F1D1D] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Eliminar cliente
                </button>
                <button
                  type="button"
                  onClick={() => setClienteActivoId(null)}
                  aria-label="Cerrar ficha de cliente"
                  className="p-1.5 text-[#5C5B57] hover:text-[#141413] rounded-lg hover:bg-[#FAF9F6]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4 text-xs pb-4 border-b border-[#E5E3DD]">
                <div>
                  <span className="text-[#5C5B57] block">ID de cliente</span>
                  <span className="font-mono text-[#141413] tabular-nums mt-0.5 block">
                    {clienteActivo.ID_cliente}
                  </span>
                </div>
                <div>
                  <span className="text-[#5C5B57] block">Fecha de registro</span>
                  <span className="font-mono text-[#141413] tabular-nums mt-0.5 block">
                    {formatearFecha(clienteActivo.Fecha_registro)}
                  </span>
                </div>
              </div>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold text-[#141413] border-b border-[#E5E3DD] pb-1.5">
                  Datos de contacto
                </h3>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-[#5C5B57]">Nombre</dt>
                    <dd className="text-[#141413] mt-0.5">{clienteActivo.Nombre}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5C5B57]">Correo</dt>
                    <dd className="font-mono text-xs text-[#141413] break-all mt-0.5">
                      {clienteActivo.Correo}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5C5B57]">Teléfono</dt>
                    <dd className="font-mono text-xs text-[#141413] tabular-nums mt-0.5">
                      {clienteActivo.Teléfono || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5C5B57]">Número de cédula</dt>
                    <dd className="font-mono text-xs text-[#141413] tabular-nums mt-0.5">
                      {clienteActivo.Nro_cedula || '—'}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold text-[#141413] border-b border-[#E5E3DD] pb-1.5">
                  Datos personales
                </h3>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-[#5C5B57]">Edad</dt>
                    <dd className="font-mono text-xs text-[#141413] tabular-nums mt-0.5">
                      {clienteActivo.Edad !== null && clienteActivo.Edad !== undefined
                        ? clienteActivo.Edad
                        : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5C5B57]">Género</dt>
                    <dd className="text-[#141413] mt-0.5">{clienteActivo.Género || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5C5B57]">Canal de captación</dt>
                    <dd className="text-[#141413] mt-0.5">
                      {clienteActivo.Canal_captacion || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5C5B57]">Tipo de cliente</dt>
                    <dd className="text-[#141413] mt-0.5">
                      {clienteActivo.Tipo_cliente || '—'}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold text-[#141413] border-b border-[#E5E3DD] pb-1.5">
                  Bioseguridad
                </h3>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  <div
                    className={`col-span-2 p-3 rounded-lg border ${
                      clienteActivo.Alergias
                        ? 'bg-[#FAF9F6] border-[#E5E3DD]'
                        : 'bg-[#FFFBEB] border-[#FDE68A]'
                    }`}
                  >
                    <dt className="text-xs font-medium text-[#5C5B57]">Alergias</dt>
                    {clienteActivo.Alergias ? (
                      <dd className="text-[#141413] font-medium mt-0.5">
                        {clienteActivo.Alergias}
                      </dd>
                    ) : (
                      <dd className="text-[#B45309] font-medium text-xs mt-0.5">
                        Sin alergias declaradas
                      </dd>
                    )}
                  </div>
                  <div>
                    <dt className="text-xs text-[#5C5B57]">Consentimiento</dt>
                    <dd className="text-[#141413] mt-0.5">
                      {clienteActivo.Consentimiento ? 'Sí (Aceptado)' : 'No'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5C5B57]">Fecha de consentimiento</dt>
                    <dd className="font-mono text-xs text-[#141413] tabular-nums mt-0.5">
                      {formatearFecha(clienteActivo.Timestamp_consentimiento)}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold text-[#141413] border-b border-[#E5E3DD] pb-1.5">
                  Preferencias
                </h3>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-[#5C5B57]">Estilo deseado</dt>
                    <dd className="text-[#141413] mt-0.5">
                      {clienteActivo.Estilo_deseado || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5C5B57]">Color deseado</dt>
                    <dd className="text-[#141413] mt-0.5">
                      {clienteActivo.Color_deseado || '—'}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-[#5C5B57]">Nivel de detalle deseado</dt>
                    <dd className="text-[#141413] mt-0.5">
                      {clienteActivo.Nivel_detalle_deseado || '—'}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-[#5C5B57]">Imagen de referencia</dt>
                    <dd className="mt-1 space-y-2">
                      {clienteActivo.Imagen_referencia_url ? (
                        <>
                          <a
                            href={clienteActivo.Imagen_referencia_url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono text-xs text-[#9E2A2B] hover:underline break-all inline-block"
                          >
                            {clienteActivo.Imagen_referencia_url}
                          </a>
                          {!imagenRefError ? (
                            <div className="border border-[#E5E3DD] rounded-lg overflow-hidden bg-[#FAF9F6] max-w-xs">
                              <img
                                src={clienteActivo.Imagen_referencia_url}
                                alt={`Referencia visual de ${clienteActivo.Nombre}`}
                                referrerPolicy="no-referrer"
                                onError={() => setImagenRefError(true)}
                                className="w-full max-h-48 object-contain"
                              />
                            </div>
                          ) : (
                            <p className="text-xs text-[#5C5B57]">
                              Enlace adjunto (sin vista previa directa disponible).
                            </p>
                          )}
                        </>
                      ) : (
                        <span className="text-[#141413]">—</span>
                      )}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-[#5C5B57]">Notas</dt>
                    <dd className="text-[#141413] whitespace-pre-wrap mt-0.5">
                      {clienteActivo.Notas || '—'}
                    </dd>
                  </div>
                </dl>
              </section>
            </div>

            <div className="border-t border-[#E5E3DD] pt-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold text-[#5C5B57]">
                  Historial de sesiones ({sesionesClienteActivo.length})
                </h3>
                <button
                  type="button"
                  onClick={() => onNuevaSesionParaCliente(clienteActivo.ID_cliente)}
                  className="text-xs font-medium text-[#9E2A2B] hover:underline whitespace-nowrap"
                >
                  + Nueva sesión
                </button>
              </div>

              {sesionesClienteActivo.length === 0 ? (
                <p className="text-xs text-[#5C5B57]">
                  Este cliente aún no tiene sesiones registradas.
                </p>
              ) : (
                <div className="divide-y divide-[#E5E3DD] border border-[#E5E3DD] rounded-lg">
                  {sesionesClienteActivo.map((s) => (
                    <button
                      key={s.ID_sesion}
                      type="button"
                      onClick={() => onSeleccionarSesion(s.ID_sesion)}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-[#FAF9F6] transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#141413] truncate">
                          {s.Arquetipo || 'No definido'} · {s.Zona || 'Zona sin definir'}
                        </div>
                        <div className="text-xs font-mono text-[#5C5B57] tabular-nums mt-0.5">
                          {s.ID_sesion} · {s.Fecha_sesión || 'Sin fecha'} · {s.Estado}
                        </div>
                      </div>
                      <span className="text-xs font-medium text-[#9E2A2B] whitespace-nowrap shrink-0">
                        Ver detalle
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal de creación / edición de Cliente */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#E5E3DD] rounded-xl max-w-2xl w-full p-6 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E5E3DD] pb-4 mb-5">
              <div>
                <h2 className="text-lg font-semibold text-[#141413]">
                  {modoEdicion ? 'Editar cliente' : 'Crear cliente manualmente'}
                </h2>
                <p className="text-xs text-[#5C5B57] mt-0.5">
                  Registro completo de la ficha del cliente.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalAbierto(false)}
                aria-label="Cerrar modal"
                className="p-1.5 text-[#5C5B57] hover:text-[#141413] rounded-lg"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleGuardar} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5C5B57] mb-1">
                    ID de cliente
                  </label>
                  <input
                    type="text"
                    value={form.ID_cliente || 'Autogenerado al guardar (CLI-XXXX)'}
                    readOnly
                    className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg text-xs font-mono text-[#5C5B57] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C5B57] mb-1">
                    Fecha de registro
                  </label>
                  <input
                    type="text"
                    value={formatearFecha(form.Fecha_registro)}
                    readOnly
                    className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg text-xs font-mono text-[#5C5B57] tabular-nums"
                  />
                </div>
              </div>

              <section className="space-y-3 border-t border-[#E5E3DD] pt-4">
                <h3 className="text-sm font-semibold text-[#141413]">
                  Datos de contacto
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Nombre *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.Nombre}
                      onChange={(e) => setForm({ ...form, Nombre: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Correo (único) *
                    </label>
                    <input
                      type="email"
                      required
                      value={form.Correo}
                      onChange={(e) => setForm({ ...form, Correo: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Teléfono
                    </label>
                    <input
                      type="text"
                      value={form.Teléfono}
                      onChange={(e) => setForm({ ...form, Teléfono: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Número de cédula
                    </label>
                    <input
                      type="text"
                      value={form.Nro_cedula}
                      onChange={(e) => setForm({ ...form, Nro_cedula: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                </div>
              </section>

              <section className="space-y-3 border-t border-[#E5E3DD] pt-4">
                <h3 className="text-sm font-semibold text-[#141413]">
                  Datos personales
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Edad
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={130}
                      value={form.Edad}
                      placeholder="Opcional"
                      onChange={(e) => setForm({ ...form, Edad: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Género
                    </label>
                    <select
                      value={form.Género}
                      onChange={(e) => setForm({ ...form, Género: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                    >
                      <option value="">Seleccionar...</option>
                      {GENERO_OPCIONES.map((op) => (
                        <option key={op} value={op}>
                          {op}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Canal de captación
                    </label>
                    <select
                      value={form.Canal_captacion}
                      onChange={(e) =>
                        setForm({ ...form, Canal_captacion: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                    >
                      <option value="">Seleccionar...</option>
                      {CANAL_CAPTACION_OPCIONES.map((op) => (
                        <option key={op} value={op}>
                          {op}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Tipo de cliente
                    </label>
                    <select
                      value={form.Tipo_cliente}
                      onChange={(e) =>
                        setForm({ ...form, Tipo_cliente: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                    >
                      {TIPO_CLIENTE_OPCIONES.map((op) => (
                        <option key={op} value={op}>
                          {op}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>

              <section className="space-y-3 border-t border-[#E5E3DD] pt-4">
                <h3 className="text-sm font-semibold text-[#141413]">
                  Bioseguridad
                </h3>
                <div
                  className={`p-3.5 rounded-lg border ${
                    form.Alergias.trim()
                      ? 'bg-[#FAF9F6] border-[#E5E3DD]'
                      : 'bg-[#FFFBEB] border-[#FDE68A]'
                  }`}
                >
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Alergias
                  </label>
                  <input
                    type="text"
                    value={form.Alergias}
                    placeholder='Ej. Látex, penicilina o escribe "Ninguna" si lo confirma'
                    onChange={(e) => setForm({ ...form, Alergias: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                  />
                  {!form.Alergias.trim() && (
                    <p className="mt-1.5 text-xs text-[#B45309] font-medium">
                      Sin alergias declaradas
                    </p>
                  )}
                </div>

                <div className="p-4 bg-[#FAF9F6] border border-[#E5E3DD] rounded-lg space-y-2">
                  <p className="text-xs text-[#5C5B57] leading-relaxed">
                    {CONSENTIMIENTO_TEXTO}
                  </p>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2">
                    <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm font-medium text-[#141413]">
                      <input
                        type="checkbox"
                        checked={form.Consentimiento}
                        onChange={(e) => toggleConsentimiento(e.target.checked)}
                        className="w-4 h-4 accent-[#9E2A2B] rounded"
                      />
                      Consentimiento aceptado
                    </label>
                    <span className="text-xs font-mono text-[#5C5B57] tabular-nums">
                      Fecha de aceptación: {formatearFecha(form.Timestamp_consentimiento)}
                    </span>
                  </div>
                </div>
              </section>

              <section className="space-y-3 border-t border-[#E5E3DD] pt-4">
                <h3 className="text-sm font-semibold text-[#141413]">
                  Preferencias
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Estilo deseado
                    </label>
                    <select
                      value={form.Estilo_deseado}
                      onChange={(e) =>
                        setForm({ ...form, Estilo_deseado: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                    >
                      <option value="">Seleccionar...</option>
                      {ESTILO_DESEADO_OPCIONES.map((op) => (
                        <option key={op} value={op}>
                          {op}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Color deseado
                    </label>
                    <select
                      value={form.Color_deseado}
                      onChange={(e) =>
                        setForm({ ...form, Color_deseado: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                    >
                      <option value="">Seleccionar...</option>
                      {COLOR_DESEADO_OPCIONES.map((op) => (
                        <option key={op} value={op}>
                          {op}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Nivel de detalle deseado
                    </label>
                    <select
                      value={form.Nivel_detalle_deseado}
                      onChange={(e) =>
                        setForm({ ...form, Nivel_detalle_deseado: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                    >
                      <option value="">Seleccionar...</option>
                      {NIVEL_DETALLE_DESEADO_OPCIONES.map((op) => (
                        <option key={op} value={op}>
                          {op}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Imagen de referencia (URL)
                    </label>
                    <input
                      type="text"
                      value={form.Imagen_referencia_url}
                      onChange={(e) =>
                        setForm({ ...form, Imagen_referencia_url: e.target.value })
                      }
                      placeholder="https://..."
                      className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm font-mono focus:outline-none focus:border-[#141413]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Notas
                    </label>
                    <textarea
                      rows={3}
                      value={form.Notas}
                      onChange={(e) => setForm({ ...form, Notas: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                </div>
              </section>

              {errorForm && (
                <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
                  {errorForm}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E5E3DD]">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="px-4 py-2 text-sm font-medium text-[#5C5B57] hover:text-[#141413] whitespace-nowrap"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className="px-5 py-2 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  {guardando
                    ? 'Guardando...'
                    : modoEdicion
                      ? 'Guardar cambios'
                      : 'Guardar cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal de confirmación para eliminar cliente */}
      {modalEliminarAbierto && clienteActivo && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-eliminar-cliente-titulo"
            className="bg-white border border-[#E5E3DD] rounded-xl max-w-md w-full p-6 space-y-5"
          >
            <div className="flex items-start gap-3">
              <div className="p-2 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-[#991B1B] shrink-0">
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2
                  id="modal-eliminar-cliente-titulo"
                  className="text-base font-semibold text-[#141413]"
                >
                  Eliminar cliente
                </h2>
                <p className="text-sm text-[#5C5B57] leading-relaxed">
                  ¿Eliminar a <strong className="text-[#141413]">{clienteActivo.Nombre}</strong>? Se borrarán también sus{' '}
                  <strong className="font-mono tabular-nums text-[#141413]">
                    {sesionesClienteActivo.length}
                  </strong>{' '}
                  sesiones. No se puede deshacer.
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
                disabled={eliminandoCliente}
                onClick={() => setModalEliminarAbierto(false)}
                className="px-4 py-2 border border-[#E5E3DD] bg-white text-xs sm:text-sm font-medium text-[#141413] hover:bg-[#FAF9F6] rounded-lg disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={eliminandoCliente}
                onClick={() => void handleConfirmarEliminarCliente()}
                className="px-4 py-2 bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs sm:text-sm font-semibold rounded-lg disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {eliminandoCliente ? 'Eliminando...' : 'Eliminar definitivamente'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
