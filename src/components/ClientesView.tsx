import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Edit3,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '../config/marca';
import { formatFechaHora } from '../utils/formatoRegional';
import { useTranslation } from '../i18n';
import { normalizarCorreo } from '../engine/archetypeEngine';
import {
  actualizarCliente,
  crearCliente,
  eliminarClienteYSesiones,
} from '../services/dinkyDb';
import { obtenerVecesRitualCliente } from '../utils/panelOperativo';
import {
  ARQUETIPOS_OPCIONES,
  BLUEPRINT_LIMITS,
  CANAL_CAPTACION_OPCIONES,
  CANAL_CAPTACION_OTRO_PREFIX,
  Cliente,
  COLOR_DESEADO_OPCIONES,
  CONSENTIMIENTO_TEXTO,
  ESTILO_DESEADO_OPCIONES,
  GENERO_OPCIONES,
  NIVEL_DETALLE_DESEADO_OPCIONES,
  Sesion,
  TIPO_CLIENTE_OPCIONES,
} from '../types/dinky';
import {
  CODIGO_PAIS_POR_DEFECTO,
  formatearTelefono,
  validarTelefonoOpcional,
} from '../utils/telefono';
import {
  normalizarCedulaFiltro,
  normalizarNombreCompleto,
  soloDigitosFiltro,
} from '../utils/nombreCliente';
import {
  BinderClip,
  DinkyMotionButton,
  EstadoMetalBadge,
  MetalBadge,
} from './DinkyMotifs';
import { TelefonoInput } from './TelefonoInput';

interface ClientesViewProps {
  clientes: Cliente[];
  sesiones: Sesion[];
  cargando: boolean;
  onSeleccionarSesion: (sesionId: string) => void;
  onNuevaSesionParaCliente: (clienteId: string) => void;
  codigoPais?: string;
  filtroRitualRecurrenteInicial?: boolean;
  onLimpiarFiltroRitualRecurrente?: () => void;
  clienteSeleccionadoInicialId?: string | null;
  onLimpiarClienteSeleccionadoInicial?: () => void;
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
  Canal_captacion_otro: string;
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
    Canal_captacion_otro: '',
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
  return formatFechaHora(iso, undefined, {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

const COLUMNAS_CSV_CLIENTES = [
  'ID_cliente',
  'Nombre_completo',
  'Correo',
  'Teléfono',
  'Nro_cedula',
  'Edad',
  'Género',
  'Canal_captacion',
  'Alergias',
  'Tipo_cliente',
  'Ya_tatuado',
  'Cantidad_tatuajes',
  'Modificaciones',
  'Estilo_interes',
  'Estilo_interes_otro',
  'Tamano_ideal',
  'Fecha_registro',
] as const;

function escaparCeldaCsv(valor: string | number | null | undefined): string {
  if (valor === null || valor === undefined) return '';
  let texto = String(valor);
  if (/^[=+\-@\t\r]/.test(texto)) {
    texto = `'${texto}`;
  }
  if (/[",\r\n]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

function fechaLocalIsoArchivo(): string {
  const hoy = new Date();
  const y = hoy.getFullYear();
  const m = String(hoy.getMonth() + 1).padStart(2, '0');
  const d = String(hoy.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const ClientesView: React.FC<ClientesViewProps> = ({
  clientes,
  sesiones,
  cargando,
  onSeleccionarSesion,
  onNuevaSesionParaCliente,
  filtroRitualRecurrenteInicial = false,
  onLimpiarFiltroRitualRecurrente,
  clienteSeleccionadoInicialId = null,
  onLimpiarClienteSeleccionadoInicial,
  codigoPais = CODIGO_PAIS_POR_DEFECTO,
}) => {
  useTranslation();
  const [busqueda, setBusqueda] = useState('');
  const [filtroArquetipo, setFiltroArquetipo] = useState<string>('TODOS');
  const [soloRitualRecurrente, setSoloRitualRecurrente] = useState(false);
  const [clienteActivoId, setClienteActivoId] = useState<string | null>(null);
  const fichaClienteRef = useRef<HTMLDivElement | null>(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [form, setForm] = useState<ClienteFormState>(crearEstadoInicial);
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [mensajeOk, setMensajeOk] = useState<string | null>(null);
  const [avisoCsv, setAvisoCsv] = useState<string | null>(null);
  const [imagenRefError, setImagenRefError] = useState(false);
  const [modalEliminarAbierto, setModalEliminarAbierto] = useState(false);
  const [eliminandoCliente, setEliminandoCliente] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null);

  useEffect(() => {
    if (filtroRitualRecurrenteInicial) {
      setSoloRitualRecurrente(true);
      onLimpiarFiltroRitualRecurrente?.();
    }
  }, [filtroRitualRecurrenteInicial, onLimpiarFiltroRitualRecurrente]);

  useEffect(() => {
    if (!modalAbierto && !modalEliminarAbierto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (modalEliminarAbierto && !eliminandoCliente) {
        setModalEliminarAbierto(false);
      } else if (modalAbierto && !guardando) {
        setModalAbierto(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalAbierto, modalEliminarAbierto, guardando, eliminandoCliente]);

  const pendienteScrollFichaRef = useRef(false);

  useEffect(() => {
    if (!clienteSeleccionadoInicialId) return;
    setBusqueda('');
    setFiltroArquetipo('TODOS');
    setSoloRitualRecurrente(false);
    setModalAbierto(false);
    pendienteScrollFichaRef.current = true;
    setClienteActivoId(clienteSeleccionadoInicialId);
    onLimpiarClienteSeleccionadoInicial?.();
  }, [clienteSeleccionadoInicialId, onLimpiarClienteSeleccionadoInicial]);

  useEffect(() => {
    if (!clienteActivoId || !pendienteScrollFichaRef.current) return;
    pendienteScrollFichaRef.current = false;
    const frameId = window.requestAnimationFrame(() => {
      const reduceMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      fichaClienteRef.current?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [clienteActivoId]);

  const vecesRitualPorCliente = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const c of clientes) {
      mapa.set(c.ID_cliente, obtenerVecesRitualCliente(c, sesiones));
    }
    return mapa;
  }, [clientes, sesiones]);

  const ultimoArquetipoPorCliente = useMemo(() => {
    const sesionesPorId = new Map<string, Sesion[]>();
    const sesionesPorCorreo = new Map<string, Sesion[]>();
    for (const s of sesiones) {
      if (s.Cliente_ID) {
        const listaId = sesionesPorId.get(s.Cliente_ID) ?? [];
        listaId.push(s);
        sesionesPorId.set(s.Cliente_ID, listaId);
      }
      const correoSes = normalizarCorreo(s.Correo_cliente);
      if (correoSes) {
        const listaCorreo = sesionesPorCorreo.get(correoSes) ?? [];
        listaCorreo.push(s);
        sesionesPorCorreo.set(correoSes, listaCorreo);
      }
    }

    const mapa = new Map<string, string>();
    for (const c of clientes) {
      const vistas = new Set<string>();
      const asociadas: Sesion[] = [];
      const agregar = (lista?: Sesion[]) => {
        if (!lista) return;
        for (const s of lista) {
          const clave = s.ID_sesion || `${s.Fecha_sesión}_${s.Arquetipo}`;
          if (vistas.has(clave)) continue;
          vistas.add(clave);
          asociadas.push(s);
        }
      };
      agregar(sesionesPorId.get(c.ID_cliente));
      agregar(sesionesPorCorreo.get(normalizarCorreo(c.Correo)));

      if (asociadas.length === 0) {
        mapa.set(c.ID_cliente, 'No definido');
        continue;
      }

      let masReciente = asociadas[0];
      for (let i = 1; i < asociadas.length; i += 1) {
        const candidata = asociadas[i];
        const fCand = (candidata.Fecha_sesión || '').trim();
        const fAct = (masReciente.Fecha_sesión || '').trim();
        if (
          fCand.localeCompare(fAct) > 0 ||
          (fCand === fAct &&
            (candidata.ID_sesion || '').localeCompare(
              masReciente.ID_sesion || '',
            ) > 0)
        ) {
          masReciente = candidata;
        }
      }

      const arq = (masReciente.Arquetipo || '').trim();
      mapa.set(c.ID_cliente, arq || 'No definido');
    }
    return mapa;
  }, [clientes, sesiones]);

  const clientesFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const qCedula = normalizarCedulaFiltro(busqueda);
    const qDigitos = soloDigitosFiltro(busqueda);
    return clientes.filter((c) => {
      if (soloRitualRecurrente && (vecesRitualPorCliente.get(c.ID_cliente) ?? 0) <= 3) {
        return false;
      }
      if (filtroArquetipo !== 'TODOS') {
        const ultimo = ultimoArquetipoPorCliente.get(c.ID_cliente) ?? 'No definido';
        if (ultimo !== filtroArquetipo) return false;
      }
      if (!q) return true;
      const coincideNombre = normalizarNombreCompleto(c.Nombre)
        .toLowerCase()
        .includes(q);
      const coincideCorreo = (c.Correo || '').toLowerCase().includes(q);
      const coincideId = (c.ID_cliente || '').toLowerCase().includes(q);
      const coincideCedula =
        Boolean(qCedula) &&
        normalizarCedulaFiltro(c.Nro_cedula).includes(qCedula);
      const coincideTelefono =
        qDigitos.length >= 3 &&
        soloDigitosFiltro(c.Teléfono).includes(qDigitos);
      return (
        coincideNombre ||
        coincideCorreo ||
        coincideId ||
        coincideCedula ||
        coincideTelefono
      );
    });
  }, [
    clientes,
    busqueda,
    filtroArquetipo,
    soloRitualRecurrente,
    vecesRitualPorCliente,
    ultimoArquetipoPorCliente,
  ]);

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
    return sesiones
      .filter(
        (s) =>
          s.Cliente_ID === clienteActivo.ID_cliente ||
          normalizarCorreo(s.Correo_cliente) === correoNorm,
      )
      .sort((a, b) => {
        const fechaCmp = (a.Fecha_sesión || '').localeCompare(
          b.Fecha_sesión || '',
        );
        if (fechaCmp !== 0) return fechaCmp;
        return a.ID_sesion.localeCompare(b.ID_sesion);
      });
  }, [clienteActivo, sesiones]);

  const sesionesConArquetipo = useMemo(() => {
    return sesionesClienteActivo.filter((s) => {
      const arq = (s.Arquetipo || '').trim();
      return arq.length > 0 && arq !== 'No definido';
    });
  }, [sesionesClienteActivo]);

  const evolucionArquetiposCliente = useMemo(() => {
    const definidos = sesionesConArquetipo.map((s) => (s.Arquetipo || '').trim());
    const distintos = Array.from(new Set(definidos));
    const transiciones: string[] = [];
    for (const arq of definidos) {
      if (transiciones[transiciones.length - 1] !== arq) {
        transiciones.push(arq);
      }
    }
    return {
      totalDefinidos: definidos.length,
      distintosCount: distintos.length,
      trayectoria: transiciones,
    };
  }, [sesionesConArquetipo]);

  const vecesRitualClienteActivo = useMemo(() => {
    if (!clienteActivo) return 0;
    return vecesRitualPorCliente.get(clienteActivo.ID_cliente) ?? 0;
  }, [clienteActivo, vecesRitualPorCliente]);

  const abrirNuevoCliente = () => {
    setForm(crearEstadoInicial());
    setModoEdicion(false);
    setErrorForm(null);
    setModalAbierto(true);
  };

  const abrirEditarCliente = (c: Cliente) => {
    const canalBruto = (c.Canal_captacion || '').trim();
    const esOtroPrefijo = canalBruto.startsWith(CANAL_CAPTACION_OTRO_PREFIX);
    const esOpcionConocida = (CANAL_CAPTACION_OPCIONES as readonly string[]).includes(
      canalBruto,
    );
    const canalSelect = esOtroPrefijo
      ? 'Otro'
      : canalBruto && !esOpcionConocida
        ? 'Otro'
        : canalBruto;
    const canalOtroTexto = esOtroPrefijo
      ? canalBruto.slice(CANAL_CAPTACION_OTRO_PREFIX.length)
      : canalBruto && !esOpcionConocida
        ? canalBruto
        : '';

    setForm({
      ID_cliente: c.ID_cliente,
      Nombre: c.Nombre,
      Correo: c.Correo,
      CorreoAnterior: c.Correo,
      Teléfono: c.Teléfono,
      Nro_cedula: c.Nro_cedula,
      Edad: c.Edad === null || c.Edad === undefined ? '' : String(c.Edad),
      Género: c.Género,
      Canal_captacion: canalSelect,
      Canal_captacion_otro: canalOtroTexto,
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

    const nombreNorm = normalizarNombreCompleto(form.Nombre);
    if (!nombreNorm) {
      setErrorForm('El nombre completo del cliente es obligatorio.');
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

    const telCheck = validarTelefonoOpcional(form.Teléfono, codigoPais);
    if (!telCheck.valido) {
      setErrorForm(telCheck.error ?? 'Número de teléfono inválido.');
      return;
    }

    const edadStr = form.Edad.trim();
    const edadNum = Number(edadStr);
    if (edadStr !== '' && (Number.isNaN(edadNum) || edadNum < 1 || edadNum > 130)) {
      setErrorForm('La edad debe ser un número válido entre 1 y 130.');
      return;
    }
    const edadFinal = edadStr === '' ? null : Math.round(edadNum);
    const canalOtroLimpio = form.Canal_captacion_otro.trim();
    const canalFinal =
      form.Canal_captacion === 'Otro'
        ? canalOtroLimpio
          ? `${CANAL_CAPTACION_OTRO_PREFIX}${canalOtroLimpio}`.slice(
              0,
              BLUEPRINT_LIMITS.cliente.Canal_captacion,
            )
          : 'Otro'
        : form.Canal_captacion;

    setGuardando(true);
    try {
      if (modoEdicion) {
        const actualizado = await actualizarCliente(
          {
            ID_cliente: form.ID_cliente,
            Nombre: nombreNorm,
            Correo: correoNorm,
            Teléfono: telCheck.valor,
            Nro_cedula: form.Nro_cedula.trim(),
            Edad: edadFinal,
            Género: form.Género,
            Canal_captacion: canalFinal,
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
            Veces_ritual: clientes.find((c) => c.ID_cliente === form.ID_cliente)
              ?.Veces_ritual,
          },
          form.CorreoAnterior,
        );
        setClienteActivoId(actualizado.ID_cliente);
        setImagenRefError(false);
        setMensajeOk(`Cliente ${actualizado.Nombre} actualizado correctamente.`);
      } else {
        const creado = await crearCliente({
          Nombre: nombreNorm,
          Correo: correoNorm,
          Teléfono: telCheck.valor,
          Nro_cedula: form.Nro_cedula.trim(),
          Edad: edadFinal,
          Género: form.Género,
          Canal_captacion: canalFinal,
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
    } catch {
      setErrorEliminar('No pudimos eliminar el cliente. Intenta de nuevo.');
    } finally {
      setEliminandoCliente(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Búsqueda y acciones sobre fondo oscuro */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[var(--color-texto-claro-suave)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, correo, teléfono, cédula o ID..."
              className="dinky-input-dark w-full pl-10 pr-4 py-2.5 text-sm"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="filtro-clientes-arquetipo"
              className="text-xs font-medium text-[var(--color-texto-claro-suave)] whitespace-nowrap"
            >
              Arquetipo
            </label>
            <select
              id="filtro-clientes-arquetipo"
              value={filtroArquetipo}
              onChange={(e) => setFiltroArquetipo(e.target.value)}
              aria-label="Filtrar clientes por arquetipo"
              className="dinky-input-dark px-3 py-2.5 text-sm"
            >
              <option value="TODOS" className="bg-[var(--color-fondo-elevado)] text-[var(--color-texto-claro)]">
                Todos
              </option>
              {ARQUETIPOS_OPCIONES.map((arq) => (
                <option
                  key={arq}
                  value={arq}
                  className="bg-[var(--color-fondo-elevado)] text-[var(--color-texto-claro)]"
                >
                  {arq}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="text-xs text-[var(--color-texto-claro-suave)] tabular-nums flex items-center gap-2 mr-1">
            <span>
              {busqueda.trim() || filtroArquetipo !== 'TODOS' || soloRitualRecurrente
                ? `${clientesFiltrados.length} de ${clientes.length} clientes`
                : `${clientes.length} clientes`}
            </span>
            <span aria-hidden="true">·</span>
            <span>{sesiones.length} sesiones</span>
          </div>
          <DinkyMotionButton
            type="button"
            disabled={cargando}
            onClick={() => {
              if (clientes.length === 0) {
                setMensajeOk(null);
                setAvisoCsv('No hay clientes para exportar.');
                return;
              }
              setAvisoCsv(null);
              const filas = [
                COLUMNAS_CSV_CLIENTES.join(','),
                ...clientes.map((c) =>
                  [
                    c.ID_cliente,
                    normalizarNombreCompleto(c.Nombre),
                    c.Correo,
                    c.Teléfono,
                    c.Nro_cedula,
                    c.Edad,
                    c.Género,
                    c.Canal_captacion,
                    c.Alergias,
                    c.Tipo_cliente,
                    c.Ya_tatuado,
                    c.Cantidad_tatuajes,
                    c.Modificaciones,
                    c.Estilo_interes,
                    c.Estilo_interes_otro,
                    c.Tamano_ideal,
                    c.Fecha_registro,
                  ]
                    .map(escaparCeldaCsv)
                    .join(','),
                ),
              ];
              const contenido = `\uFEFF${filas.join('\r\n')}`;
              const nombreArchivo = `${BRAND_CONFIG.prefijoArchivo.toLowerCase()}-clientes-${fechaLocalIsoArchivo()}.csv`;
              const blob = new Blob([contenido], {
                type: 'text/csv;charset=utf-8;',
              });
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = nombreArchivo;
              document.body.appendChild(link);
              link.click();
              link.remove();
              window.setTimeout(() => URL.revokeObjectURL(url), 1000);
              setMensajeOk(
                `Se ${clientes.length === 1 ? 'exportó 1 cliente' : `exportaron ${clientes.length} clientes`} en ${nombreArchivo}.`,
              );
            }}
            className="px-3.5 py-2.5 border border-[var(--color-borde)]/70 bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:border-[var(--color-acento)] disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 text-[var(--color-acento)]" aria-hidden="true" />
            Exportar a CSV
          </DinkyMotionButton>
          <DinkyMotionButton
            type="button"
            onClick={abrirNuevoCliente}
            className="px-4 py-2.5 bg-[var(--color-papel)] text-[var(--color-texto-oscuro)] text-sm font-semibold rounded-[4px] hover:bg-[var(--color-papel-claro)] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Nuevo cliente
          </DinkyMotionButton>
        </div>
      </div>

      {avisoCsv && (
        <div
          role="status"
          className="dinky-paper-sheet px-4 py-3 text-sm text-[var(--color-texto-oscuro)] flex items-center justify-between gap-3"
        >
          <span>{avisoCsv}</span>
          <button
            type="button"
            onClick={() => setAvisoCsv(null)}
            className="text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] whitespace-nowrap"
          >
            Cerrar
          </button>
        </div>
      )}

      {mensajeOk && (
        <div className="dinky-paper-sheet px-4 py-3 text-sm text-[var(--color-texto-oscuro)] flex items-center justify-between">
          <span>{mensajeOk}</span>
          <button
            type="button"
            onClick={() => setMensajeOk(null)}
            className="text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] whitespace-nowrap"
          >
            Cerrar
          </button>
        </div>
      )}

      {soloRitualRecurrente && (
        <div
          role="status"
          className="dinky-paper-sheet px-4 py-3 text-xs sm:text-sm text-[var(--color-texto-oscuro)] flex flex-wrap items-center justify-between gap-2"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 text-[var(--color-advertencia)] shrink-0" aria-hidden="true" />
            Filtro activo: clientes que han repetido el ritual más de 3 veces.
          </span>
          <button
            type="button"
            onClick={() => setSoloRitualRecurrente(false)}
            className="text-xs font-medium text-[var(--color-acento-secundario)] hover:underline whitespace-nowrap"
          >
            Ver todos los clientes
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className={`${
            clienteActivo ? 'lg:col-span-7' : 'lg:col-span-12'
          } dinky-paper-sheet`}
        >
          <BinderClip />
          {cargando ? (
            <div className="p-8 space-y-3">
              <div className="h-5 bg-[var(--color-papel-borde)] rounded w-1/3 animate-pulse" />
              <div className="h-10 bg-[var(--color-papel-claro)] rounded animate-pulse" />
              <div className="h-10 bg-[var(--color-papel-claro)] rounded animate-pulse" />
            </div>
          ) : clientesFiltrados.length === 0 ? (
            <div className="p-12 text-center">
              <UserPlus className="w-8 h-8 text-[var(--color-texto-oscuro-suave)] mx-auto mb-3" aria-hidden="true" />
              <h2 className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                {filtroArquetipo !== 'TODOS'
                  ? 'Sin coincidencias'
                  : busqueda
                    ? 'Sin coincidencias'
                    : 'Aún no hay clientes registrados'}
              </h2>
              <p className="mt-1.5 text-sm text-[var(--color-texto-oscuro-suave)] max-w-md mx-auto">
                {filtroArquetipo !== 'TODOS'
                  ? 'No hay clientes con ese arquetipo.'
                  : busqueda
                    ? 'Prueba con otro nombre, correo, teléfono, cédula o ID.'
                    : 'Registra el primer cliente manualmente o espera solicitudes desde el formulario público.'}
              </p>
              {filtroArquetipo !== 'TODOS' ? (
                <DinkyMotionButton
                  type="button"
                  onClick={() => setFiltroArquetipo('TODOS')}
                  className="mt-5 px-4 py-2 border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-papel)] transition-colors whitespace-nowrap"
                >
                  Ver todos los arquetipos
                </DinkyMotionButton>
              ) : (
                !busqueda && (
                  <DinkyMotionButton
                    type="button"
                    onClick={abrirNuevoCliente}
                    className="mt-5 px-4 py-2 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] transition-colors whitespace-nowrap"
                  >
                    Registrar primer cliente
                  </DinkyMotionButton>
                )
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)]/70 text-xs font-medium text-[var(--color-texto-oscuro-suave)]">
                    <th className="py-3 px-4 whitespace-nowrap">Cliente</th>
                    <th className="py-3 px-4 whitespace-nowrap">Correo</th>
                    <th className="py-3 px-4 whitespace-nowrap">Teléfono</th>
                    <th className="py-3 px-4 whitespace-nowrap">Consentimiento</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Sesiones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-texto-oscuro)]/12 text-sm">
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
                          seleccionado ? 'bg-[var(--color-papel-claro)]' : 'hover:bg-[var(--color-papel-claro)]/60'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="font-medium text-[var(--color-texto-oscuro)]">{c.Nombre}</div>
                          <div className="text-xs font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span>
                              {c.ID_cliente} · {c.Tipo_cliente || 'Nuevo'}
                            </span>
                            {(vecesRitualPorCliente.get(c.ID_cliente) ?? 0) > 3 && (
                              <MetalBadge
                                label={`${vecesRitualPorCliente.get(c.ID_cliente)} rituales`}
                                tono={
                                  (vecesRitualPorCliente.get(c.ID_cliente) ?? 0) > 5
                                    ? 'critico'
                                    : 'alerta'
                                }
                              />
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[var(--color-texto-oscuro)] font-mono text-xs">
                          {c.Correo}
                        </td>
                        <td className="py-3 px-4 text-[var(--color-texto-oscuro-suave)] font-mono text-xs tabular-nums whitespace-nowrap">
                          {formatearTelefono(c.Teléfono, codigoPais) || '—'}
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          <MetalBadge
                            label={c.Consentimiento ? 'Aceptado' : 'Pendiente'}
                            tono={c.Consentimiento ? 'ok' : 'critico'}
                          />
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[var(--color-texto-oscuro)]">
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
          <div
            ref={fichaClienteRef}
            className="lg:col-span-5 dinky-paper-sheet p-6 space-y-6 scroll-mt-32"
          >
            <BinderClip />
            <div className="flex items-start justify-between gap-4 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
              <div>
                <h2 className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                  {clienteActivo.Nombre}
                </h2>
                <p className="text-xs font-mono text-[var(--color-texto-oscuro-suave)] mt-0.5 tabular-nums">
                  {clienteActivo.ID_cliente} · {clienteActivo.Correo}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                <DinkyMotionButton
                  type="button"
                  onClick={() => abrirEditarCliente(clienteActivo)}
                  className="px-3 py-1.5 text-xs font-medium border border-[var(--color-texto-oscuro)]/25 bg-[var(--color-papel-claro)] text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-[var(--color-papel)] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  Editar
                </DinkyMotionButton>
                <DinkyMotionButton
                  type="button"
                  onClick={() => {
                    setErrorEliminar(null);
                    setModalEliminarAbierto(true);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold bg-[var(--color-error)] text-[var(--color-texto-claro)] rounded-[4px] hover:bg-[var(--color-acento-secundario-oscuro)] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Eliminar cliente
                </DinkyMotionButton>
                <button
                  type="button"
                  onClick={() => setClienteActivoId(null)}
                  aria-label="Cerrar ficha de cliente"
                  className="p-1.5 text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-[var(--color-papel-claro)]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4 text-xs pb-4 border-b border-[var(--color-texto-oscuro)]/15">
                <div>
                  <span className="text-[var(--color-texto-oscuro-suave)] block">ID de cliente</span>
                  <span className="font-mono text-[var(--color-texto-oscuro)] tabular-nums mt-0.5 block">
                    {clienteActivo.ID_cliente}
                  </span>
                </div>
                <div>
                  <span className="text-[var(--color-texto-oscuro-suave)] block">Fecha de registro</span>
                  <span className="font-mono text-[var(--color-texto-oscuro)] tabular-nums mt-0.5 block">
                    {formatearFecha(clienteActivo.Fecha_registro)}
                  </span>
                </div>
              </div>

              <section className="space-y-3">
                <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)] border-b border-[var(--color-texto-oscuro)]/15 pb-1.5">
                  Datos de contacto
                </h3>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-[var(--color-texto-oscuro-suave)]">Nombre completo</dt>
                    <dd className="text-[var(--color-texto-oscuro)] mt-0.5">{clienteActivo.Nombre}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--color-texto-oscuro-suave)]">Correo</dt>
                    <dd className="font-mono text-xs text-[var(--color-texto-oscuro)] break-all mt-0.5">
                      {clienteActivo.Correo}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--color-texto-oscuro-suave)]">Teléfono</dt>
                    <dd className="font-mono text-xs text-[var(--color-texto-oscuro)] tabular-nums mt-0.5">
                      {formatearTelefono(clienteActivo.Teléfono, codigoPais) || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--color-texto-oscuro-suave)]">Número de cédula</dt>
                    <dd className="font-mono text-xs text-[var(--color-texto-oscuro)] tabular-nums mt-0.5">
                      {clienteActivo.Nro_cedula || '—'}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="space-y-3">
                <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)] border-b border-[var(--color-texto-oscuro)]/15 pb-1.5">
                  Datos personales
                </h3>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-[var(--color-texto-oscuro-suave)]">Edad</dt>
                    <dd className="font-mono text-xs text-[var(--color-texto-oscuro)] tabular-nums mt-0.5">
                      {clienteActivo.Edad !== null && clienteActivo.Edad !== undefined
                        ? clienteActivo.Edad
                        : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--color-texto-oscuro-suave)]">Género</dt>
                    <dd className="text-[var(--color-texto-oscuro)] mt-0.5">{clienteActivo.Género || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--color-texto-oscuro-suave)]">Canal de captación</dt>
                    <dd className="text-[var(--color-texto-oscuro)] mt-0.5">
                      {clienteActivo.Canal_captacion || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--color-texto-oscuro-suave)]">Tipo de cliente</dt>
                    <dd className="text-[var(--color-texto-oscuro)] mt-0.5">
                      {clienteActivo.Tipo_cliente || '—'}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="space-y-3">
                <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)] border-b border-[var(--color-texto-oscuro)]/15 pb-1.5">
                  Bioseguridad
                </h3>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  <div
                    className={`col-span-2 p-3 rounded-[4px] border ${
                      clienteActivo.Alergias
                        ? 'dinky-paper-inset'
                        : 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-media)]'
                    }`}
                  >
                    <dt className="text-xs font-medium text-[var(--color-texto-oscuro-suave)]">Alergias</dt>
                    {clienteActivo.Alergias ? (
                      <dd className="text-[var(--color-texto-oscuro)] font-medium mt-0.5">
                        {clienteActivo.Alergias}
                      </dd>
                    ) : (
                      <dd className="text-[var(--color-advertencia)] font-medium text-xs mt-0.5">
                        Sin alergias declaradas
                      </dd>
                    )}
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--color-texto-oscuro-suave)]">Consentimiento</dt>
                    <dd className="text-[var(--color-texto-oscuro)] mt-0.5">
                      {clienteActivo.Consentimiento ? 'Sí (Aceptado)' : 'No'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--color-texto-oscuro-suave)]">Fecha de consentimiento</dt>
                    <dd className="font-mono text-xs text-[var(--color-texto-oscuro)] tabular-nums mt-0.5">
                      {formatearFecha(clienteActivo.Timestamp_consentimiento)}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="space-y-3">
                <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)] border-b border-[var(--color-texto-oscuro)]/15 pb-1.5">
                  Preferencias
                </h3>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-[var(--color-texto-oscuro-suave)]">Estilo deseado</dt>
                    <dd className="text-[var(--color-texto-oscuro)] mt-0.5">
                      {clienteActivo.Estilo_deseado || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--color-texto-oscuro-suave)]">Color deseado</dt>
                    <dd className="text-[var(--color-texto-oscuro)] mt-0.5">
                      {clienteActivo.Color_deseado || '—'}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-[var(--color-texto-oscuro-suave)]">Nivel de detalle deseado</dt>
                    <dd className="text-[var(--color-texto-oscuro)] mt-0.5">
                      {clienteActivo.Nivel_detalle_deseado || '—'}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-[var(--color-texto-oscuro-suave)]">Imagen de referencia</dt>
                    <dd className="mt-1 space-y-2">
                      {clienteActivo.Imagen_referencia_url ? (
                        <>
                          <a
                            href={clienteActivo.Imagen_referencia_url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono text-xs text-[var(--color-acento-secundario)] hover:underline break-all inline-block"
                          >
                            {clienteActivo.Imagen_referencia_url}
                          </a>
                          {!imagenRefError ? (
                            <div className="border border-[var(--color-texto-oscuro)]/20 rounded-[4px] overflow-hidden bg-[var(--color-papel-claro)] max-w-xs">
                              <img
                                src={clienteActivo.Imagen_referencia_url}
                                alt={`Referencia visual de ${clienteActivo.Nombre}`}
                                referrerPolicy="no-referrer"
                                onError={() => setImagenRefError(true)}
                                className="w-full max-h-48 object-contain"
                              />
                            </div>
                          ) : (
                            <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                              Enlace adjunto (sin vista previa directa disponible).
                            </p>
                          )}
                        </>
                      ) : (
                        <span className="text-[var(--color-texto-oscuro)]">—</span>
                      )}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-[var(--color-texto-oscuro-suave)]">Notas</dt>
                    <dd className="text-[var(--color-texto-oscuro)] whitespace-pre-wrap mt-0.5">
                      {clienteActivo.Notas || '—'}
                    </dd>
                  </div>
                </dl>
              </section>
            </div>

            <div className="border-t border-[var(--color-texto-oscuro)]/15 pt-4 space-y-5">
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                    Evolución de arquetipos ({sesionesConArquetipo.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => onNuevaSesionParaCliente(clienteActivo.ID_cliente)}
                    className="text-xs font-medium text-[var(--color-acento-secundario)] hover:underline whitespace-nowrap"
                  >
                    + Nueva sesión
                  </button>
                </div>

                <div className="border border-[var(--color-texto-oscuro)]/20 rounded-[4px] bg-[var(--color-papel-claro)]/80 px-3.5 py-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs sm:text-sm font-medium text-[var(--color-texto-oscuro)]">
                      {vecesRitualClienteActivo === 1
                        ? 'Este cliente ha hecho el ritual 1 vez.'
                        : `Este cliente ha hecho el ritual ${vecesRitualClienteActivo} veces.`}
                    </p>
                    <MetalBadge
                      label={`${vecesRitualClienteActivo} ${
                        vecesRitualClienteActivo === 1 ? 'vez' : 'veces'
                      }`}
                      tono={
                        vecesRitualClienteActivo > 5
                          ? 'critico'
                          : vecesRitualClienteActivo > 3
                            ? 'alerta'
                            : 'neutral'
                      }
                    />
                  </div>

                  {vecesRitualClienteActivo > 5 ? (
                    <div
                      role="alert"
                      className="p-2.5 bg-[var(--color-error-fondo)] border border-[var(--color-error)] rounded-[4px] text-xs text-[var(--color-acento-secundario-oscuro)] flex items-start gap-2 leading-relaxed"
                    >
                      <AlertTriangle
                        className="w-4 h-4 text-[var(--color-error)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="font-medium">
                        Este cliente ha repetido el ritual {vecesRitualClienteActivo} veces. El resultado puede no ser fiable. Validar en consulta.
                      </span>
                    </div>
                  ) : vecesRitualClienteActivo > 3 ? (
                    <div
                      role="status"
                      className="p-2.5 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)] rounded-[4px] text-xs text-[var(--color-advertencia)] flex items-start gap-2 leading-relaxed"
                    >
                      <AlertTriangle
                        className="w-4 h-4 text-[var(--color-advertencia)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="font-medium">
                        Este cliente ha repetido el ritual {vecesRitualClienteActivo} veces. El resultado puede ser inestable. Considerar sesión diagnóstica.
                      </span>
                    </div>
                  ) : null}
                </div>

                {evolucionArquetiposCliente.totalDefinidos > 0 && (
                  <div className="border border-[var(--color-texto-oscuro)]/20 rounded-[4px] bg-[var(--color-papel)]/45 px-3.5 py-2.5 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                      <span>Trayectoria de arquetipos</span>
                      <span className="tabular-nums">
                        {evolucionArquetiposCliente.distintosCount > 1
                          ? `${evolucionArquetiposCliente.distintosCount} arquetipos distintos`
                          : evolucionArquetiposCliente.totalDefinidos > 1
                            ? `${evolucionArquetiposCliente.totalDefinidos} sesiones con el mismo arquetipo`
                            : '1 sesión registrada'}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-[var(--color-texto-oscuro)] flex flex-wrap items-center gap-1.5">
                      {evolucionArquetiposCliente.trayectoria.map((arq, idx) => (
                        <React.Fragment key={`${arq}-${idx}`}>
                          {idx > 0 && (
                            <span aria-hidden="true" className="text-[var(--color-acento-secundario)]">
                              →
                            </span>
                          )}
                          <span
                            className={
                              idx === evolucionArquetiposCliente.trayectoria.length - 1
                                ? 'text-[var(--color-acento-secundario)]'
                                : 'text-[var(--color-texto-oscuro)]'
                            }
                          >
                            {arq}
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                )}

                {sesionesConArquetipo.length === 0 ? (
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)] border border-[var(--color-texto-oscuro)]/15 rounded-[4px] bg-[var(--color-papel-claro)]/55 px-3.5 py-3">
                    Este cliente aún no tiene arquetipos calculados.
                  </p>
                ) : (
                  <div className="overflow-x-auto border border-[var(--color-texto-oscuro)]/20 rounded-[4px] bg-[var(--color-papel-claro)]/60">
                    <table className="w-full min-w-[540px] text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel)]/60 text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)]">
                          <th className="py-2 px-3">Sesión</th>
                          <th className="py-2 px-3">Fecha</th>
                          <th className="py-2 px-3">Arquetipo</th>
                          <th className="py-2 px-3">Bloques (I–IV)</th>
                          <th className="py-2 px-3">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--color-texto-oscuro)]/12 text-xs">
                        {sesionesConArquetipo.map((s, idx) => {
                          const previo = idx > 0 ? sesionesConArquetipo[idx - 1] : null;
                          const cambioArquetipo = Boolean(
                            previo &&
                              (previo.Arquetipo || '').trim() !==
                                (s.Arquetipo || '').trim(),
                          );
                          const bloquesLista = [
                            s.Bloque_I,
                            s.Bloque_II,
                            s.Bloque_III,
                            s.Bloque_IV,
                          ];
                          const bloquesCorto = bloquesLista
                            .map((b) => (b || '').trim().split(/\s+/)[0] || '—')
                            .join(' · ');
                          const bloquesDetalle = bloquesLista
                            .map((b, bIdx) => {
                              const rom = ['I', 'II', 'III', 'IV'][bIdx];
                              const limpio = (b || '').trim();
                              return limpio ? `${rom}: ${limpio}` : `${rom}: —`;
                            })
                            .join(' | ');
                          return (
                            <tr
                              key={s.ID_sesion}
                              className="hover:bg-[var(--color-papel)]/55 transition-colors align-top"
                            >
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => onSeleccionarSesion(s.ID_sesion)}
                                  className="font-mono font-semibold text-[var(--color-acento-secundario)] hover:underline tabular-nums"
                                >
                                  {s.ID_sesion}
                                </button>
                              </td>
                              <td className="py-2.5 px-3 font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums whitespace-nowrap">
                                {s.Fecha_sesión || 'Sin fecha'}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <div className="font-semibold text-[var(--color-texto-oscuro)]">
                                  {s.Arquetipo}
                                </div>
                                {cambioArquetipo && (
                                  <div className="text-[10px] font-medium text-[var(--color-acento-secundario)] mt-0.5">
                                    Cambio desde {previo?.Arquetipo}
                                  </div>
                                )}
                              </td>
                              <td
                                className="py-2.5 px-3 font-mono text-[11px] text-[var(--color-texto-oscuro-suave)] tabular-nums whitespace-nowrap"
                                title={bloquesDetalle}
                              >
                                {bloquesCorto}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <EstadoMetalBadge estado={s.Estado} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="border-t border-[var(--color-texto-oscuro)]/12 pt-4 space-y-2.5">
                <h3 className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro-suave)]">
                  Sesiones registradas ({sesionesClienteActivo.length})
                </h3>

                {sesionesClienteActivo.length === 0 ? (
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                    Este cliente aún no tiene sesiones registradas.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--color-texto-oscuro)]/15 border border-[var(--color-texto-oscuro)]/20 rounded-[4px] bg-[var(--color-papel-claro)]/60">
                    {sesionesClienteActivo.map((s, idx) => (
                      <button
                        key={s.ID_sesion}
                        type="button"
                        onClick={() => onSeleccionarSesion(s.ID_sesion)}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-[var(--color-papel)]/70 transition-colors flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[var(--color-texto-oscuro)] truncate">
                            <span className="font-mono text-xs text-[var(--color-texto-oscuro-suave)] mr-1.5 tabular-nums">
                              #{idx + 1}
                            </span>
                            <span
                              className={
                                s.Arquetipo && s.Arquetipo !== 'No definido'
                                  ? 'text-[var(--color-acento-secundario)] font-semibold'
                                  : 'text-[var(--color-texto-oscuro-suave)]'
                              }
                            >
                              {s.Arquetipo || 'No definido'}
                            </span>
                            {' · '}
                            {s.Zona || 'Zona sin definir'}
                          </div>
                          <div className="text-xs font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums mt-0.5">
                            {s.Fecha_sesión || 'Sin fecha'} · {s.Estado} · {s.ID_sesion}
                          </div>
                        </div>
                        <span className="text-xs font-medium text-[var(--color-acento-secundario)] whitespace-nowrap shrink-0">
                          Ver detalle
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </div>

      {/* Modal de creación / edición de Cliente */}
      {modalAbierto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-cliente-titulo"
          className="fixed inset-0 z-50 bg-[var(--color-fondo-oscuro)]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="dinky-paper-sheet max-w-2xl w-full p-6 my-8 max-h-[90vh] overflow-y-auto">
            <BinderClip />
            <div className="flex items-center justify-between border-b border-[var(--color-texto-oscuro)]/15 pb-4 mb-5">
              <div>
                <h2
                  id="modal-cliente-titulo"
                  className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
                >
                  {modoEdicion ? 'Editar cliente' : 'Crear cliente manualmente'}
                </h2>
                <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
                  Registro completo de la ficha del cliente.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalAbierto(false)}
                aria-label="Cerrar modal"
                className="p-2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] rounded-[4px]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleGuardar} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                    ID de cliente
                  </label>
                  <input
                    type="text"
                    value={form.ID_cliente || 'Autogenerado al guardar (CLI-XXXX)'}
                    readOnly
                    className="w-full px-3 py-2 bg-[var(--color-papel)]/60 border border-[var(--color-texto-oscuro)]/20 rounded-[4px] text-xs font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                    Fecha de registro
                  </label>
                  <input
                    type="text"
                    value={formatearFecha(form.Fecha_registro)}
                    readOnly
                    className="w-full px-3 py-2 bg-[var(--color-papel)]/60 border border-[var(--color-texto-oscuro)]/20 rounded-[4px] text-xs font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums"
                  />
                </div>
              </div>

              <section className="space-y-3 border-t border-[var(--color-texto-oscuro)]/15 pt-4">
                <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                  Datos de contacto
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="cliente-nombre-completo"
                      className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
                    >
                      Nombre completo *
                    </label>
                    <input
                      id="cliente-nombre-completo"
                      type="text"
                      required
                      aria-required="true"
                      value={form.Nombre}
                      onChange={(e) => setForm({ ...form, Nombre: e.target.value })}
                      placeholder="Nombre y apellido"
                      className="dinky-input-paper w-full px-3 py-2 text-sm"
                    />
                    <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] mt-1">
                      Se guarda y exporta igual que en la Cédula y el ritual.
                    </p>
                  </div>
                  <div>
                    <label
                      htmlFor="cliente-correo-unico"
                      className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
                    >
                      Correo (único) *
                    </label>
                    <input
                      id="cliente-correo-unico"
                      type="email"
                      required
                      aria-required="true"
                      value={form.Correo}
                      onChange={(e) => setForm({ ...form, Correo: e.target.value })}
                      className="dinky-input-paper w-full px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                      Teléfono
                    </label>
                    <TelefonoInput
                      value={form.Teléfono}
                      codigoPais={codigoPais}
                      onChange={(val) => setForm({ ...form, Teléfono: val })}
                      inputClassName="px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                      Número de cédula
                    </label>
                    <input
                      type="text"
                      value={form.Nro_cedula}
                      onChange={(e) => setForm({ ...form, Nro_cedula: e.target.value })}
                      className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>
              </section>

              <section className="space-y-3 border-t border-[var(--color-texto-oscuro)]/15 pt-4">
                <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                  Datos personales
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                      Edad
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={130}
                      value={form.Edad}
                      placeholder="Opcional"
                      onChange={(e) => setForm({ ...form, Edad: e.target.value })}
                      className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                      Género
                    </label>
                    <select
                      value={form.Género}
                      onChange={(e) => setForm({ ...form, Género: e.target.value })}
                      className="dinky-input-paper w-full px-3 py-2 text-sm"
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
                    <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                      Canal de captación
                    </label>
                    <select
                      value={form.Canal_captacion}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm({
                          ...form,
                          Canal_captacion: val,
                          Canal_captacion_otro:
                            val === 'Otro' ? form.Canal_captacion_otro : '',
                        });
                      }}
                      className="dinky-input-paper w-full px-3 py-2 text-sm"
                    >
                      <option value="">Seleccionar...</option>
                      {CANAL_CAPTACION_OPCIONES.map((op) => (
                        <option key={op} value={op}>
                          {op}
                        </option>
                      ))}
                    </select>
                    {form.Canal_captacion === 'Otro' && (
                      <div className="mt-2">
                        <label
                          htmlFor="cliente-canal-otro"
                          className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1"
                        >
                          ¿Cuál?
                        </label>
                        <input
                          id="cliente-canal-otro"
                          type="text"
                          maxLength={
                            BLUEPRINT_LIMITS.cliente.Canal_captacion -
                            CANAL_CAPTACION_OTRO_PREFIX.length
                          }
                          value={form.Canal_captacion_otro}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              Canal_captacion_otro: e.target.value,
                            })
                          }
                          placeholder="Especifica el canal..."
                          className="dinky-input-paper w-full px-3 py-2 text-sm"
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                      Tipo de cliente
                    </label>
                    <select
                      value={form.Tipo_cliente}
                      onChange={(e) =>
                        setForm({ ...form, Tipo_cliente: e.target.value })
                      }
                      className="dinky-input-paper w-full px-3 py-2 text-sm"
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

              <section className="space-y-3 border-t border-[var(--color-texto-oscuro)]/15 pt-4">
                <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                  Bioseguridad
                </h3>
                <div
                  className={`p-3.5 rounded-[4px] border ${
                    form.Alergias.trim()
                      ? 'dinky-paper-inset'
                      : 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-media)]'
                  }`}
                >
                  <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                    Alergias
                  </label>
                  <input
                    type="text"
                    value={form.Alergias}
                    placeholder='Ej. Látex, penicilina o escribe "Ninguna" si lo confirma'
                    onChange={(e) => setForm({ ...form, Alergias: e.target.value })}
                    className="dinky-input-paper w-full px-3 py-2 text-sm"
                  />
                  {!form.Alergias.trim() && (
                    <p className="mt-1.5 text-xs text-[var(--color-advertencia)] font-medium">
                      Sin alergias declaradas
                    </p>
                  )}
                </div>

                <div className="p-4 dinky-paper-inset rounded-[4px] space-y-2">
                  <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                    {CONSENTIMIENTO_TEXTO}
                  </p>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2">
                    <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm font-medium text-[var(--color-texto-oscuro)]">
                      <input
                        type="checkbox"
                        checked={form.Consentimiento}
                        onChange={(e) => toggleConsentimiento(e.target.checked)}
                        className="w-4 h-4 accent-[var(--color-acento-secundario)] rounded"
                      />
                      Consentimiento aceptado
                    </label>
                    <span className="text-xs font-mono text-[var(--color-texto-oscuro-suave)] tabular-nums">
                      Fecha de aceptación: {formatearFecha(form.Timestamp_consentimiento)}
                    </span>
                  </div>
                </div>
              </section>

              <section className="space-y-3 border-t border-[var(--color-texto-oscuro)]/15 pt-4">
                <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                  Preferencias
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                      Estilo deseado
                    </label>
                    <select
                      value={form.Estilo_deseado}
                      onChange={(e) =>
                        setForm({ ...form, Estilo_deseado: e.target.value })
                      }
                      className="dinky-input-paper w-full px-3 py-2 text-sm"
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
                    <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                      Color deseado
                    </label>
                    <select
                      value={form.Color_deseado}
                      onChange={(e) =>
                        setForm({ ...form, Color_deseado: e.target.value })
                      }
                      className="dinky-input-paper w-full px-3 py-2 text-sm"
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
                    <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                      Nivel de detalle deseado
                    </label>
                    <select
                      value={form.Nivel_detalle_deseado}
                      onChange={(e) =>
                        setForm({ ...form, Nivel_detalle_deseado: e.target.value })
                      }
                      className="dinky-input-paper w-full px-3 py-2 text-sm"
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
                    <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                      Imagen de referencia (URL)
                    </label>
                    <input
                      type="text"
                      value={form.Imagen_referencia_url}
                      onChange={(e) =>
                        setForm({ ...form, Imagen_referencia_url: e.target.value })
                      }
                      placeholder="https://..."
                      className="dinky-input-paper w-full px-3 py-2 text-sm font-mono"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1">
                      Notas
                    </label>
                    <textarea
                      rows={3}
                      value={form.Notas}
                      onChange={(e) => setForm({ ...form, Notas: e.target.value })}
                      className="dinky-input-paper w-full px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </section>

              {errorForm && (
                <div className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
                  {errorForm}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--color-texto-oscuro)]/15">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="px-4 py-2 text-sm font-medium text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] whitespace-nowrap"
                >
                  Cancelar
                </button>
                <DinkyMotionButton
                  type="submit"
                  disabled={guardando}
                  className="px-5 py-2 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  {guardando
                    ? 'Guardando...'
                    : modoEdicion
                      ? 'Guardar cambios'
                      : 'Guardar cliente'}
                </DinkyMotionButton>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal de confirmación para eliminar cliente */}
      {modalEliminarAbierto && clienteActivo && (
        <div className="fixed inset-0 z-50 bg-[var(--color-fondo-oscuro)]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-eliminar-cliente-titulo"
            className="dinky-paper-sheet max-w-md w-full p-6 space-y-5"
          >
            <BinderClip />
            <div className="flex items-start gap-3">
              <div className="p-2 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-[var(--color-error)] shrink-0">
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2
                  id="modal-eliminar-cliente-titulo"
                  className="font-heading text-base font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
                >
                  Eliminar cliente
                </h2>
                <p className="text-sm text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                  ¿Eliminar a <strong className="text-[var(--color-texto-oscuro)]">{clienteActivo.Nombre}</strong>? Se borrarán también sus{' '}
                  <strong className="font-mono tabular-nums text-[var(--color-texto-oscuro)]">
                    {sesionesClienteActivo.length}
                  </strong>{' '}
                  sesiones. No se puede deshacer.
                </p>
              </div>
            </div>

            {errorEliminar && (
              <div
                role="alert"
                className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]"
              >
                {errorEliminar}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--color-texto-oscuro)]/15">
              <DinkyMotionButton
                type="button"
                disabled={eliminandoCliente}
                onClick={() => setModalEliminarAbierto(false)}
                className="px-4 py-2 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] text-xs sm:text-sm font-medium text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel)] rounded-[4px] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                Cancelar
              </DinkyMotionButton>
              <DinkyMotionButton
                type="button"
                disabled={eliminandoCliente}
                onClick={() => void handleConfirmarEliminarCliente()}
                className="px-4 py-2 bg-[var(--color-error)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs sm:text-sm font-semibold rounded-[4px] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {eliminandoCliente ? 'Eliminando...' : 'Eliminar definitivamente'}
              </DinkyMotionButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
