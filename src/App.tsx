import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  ExternalLink,
  LogOut,
  MessageSquare,
  Store,
  Users,
} from 'lucide-react';
import { AuthGate, verificarIdentidadTatuador } from './components/AuthGate';
import { CedulaAutorCard } from './components/CedulaAutorCard';
import { ClientesView } from './components/ClientesView';
import { ConsultasServiciosPanelView } from './components/ConsultasServiciosPanelView';
import { DetalleSesionView } from './components/DetalleSesionView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EstadisticasView } from './components/EstadisticasView';
import { FormularioPublicoView } from './components/FormularioPublicoView';
import { PerfilEstudioView } from './components/PerfilEstudioView';
import { SesionesView } from './components/SesionesView';
import { auth } from './firebase';
import {
  asegurarCodigosCitasFaltantes,
  obtenerPerfilEstudio,
  subscribeClientes,
  subscribeSesionCodigos,
  subscribeSesiones,
} from './services/dinkyDb';
import {
  Cliente,
  PERFIL_ESTUDIO_INICIAL,
  PerfilEstudio,
  Sesion,
} from './types/dinky';

type NivelApp = 'publico' | 'tatuador';
type VistaTatuador =
  | 'clientes'
  | 'sesiones'
  | 'diagnostico'
  | 'estadisticas'
  | 'consultas'
  | 'perfil';

const TITULOS_VISTA: Record<VistaTatuador, string> = {
  clientes: 'Clientes',
  sesiones: 'Sesiones',
  diagnostico: 'Diagnóstico · Cédula de Autor',
  estadisticas: 'Estadísticas',
  consultas: 'Consultas de servicios',
  perfil: 'Perfil del estudio',
};

function DiagnosticoView({
  sesiones,
  clientes,
  perfilEstudio,
  sesionSeleccionadaId,
  onSeleccionarSesion,
  onIrASesiones,
}: {
  sesiones: Sesion[];
  clientes: Cliente[];
  perfilEstudio: PerfilEstudio;
  sesionSeleccionadaId: string | null;
  onSeleccionarSesion: (id: string) => void;
  onIrASesiones: () => void;
}) {
  const sesionActiva = useMemo(() => {
    if (sesionSeleccionadaId) {
      const found = sesiones.find((s) => s.ID_sesion === sesionSeleccionadaId);
      if (found) return found;
    }
    return sesiones[0] ?? null;
  }, [sesiones, sesionSeleccionadaId]);

  const clienteActiva = useMemo(() => {
    if (!sesionActiva) return null;
    return (
      clientes.find(
        (c) =>
          c.ID_cliente === sesionActiva.Cliente_ID ||
          c.Correo.toLowerCase() === sesionActiva.Correo_cliente.toLowerCase(),
      ) ?? null
    );
  }, [sesionActiva, clientes]);

  if (sesiones.length === 0) {
    return (
      <div className="bg-white border border-[#E5E3DD] rounded-xl p-10 text-center">
        <p className="text-sm text-[#5C5B57]">
          Aún no hay sesiones registradas para generar una Cédula de Autor.
        </p>
        <button
          type="button"
          onClick={onIrASesiones}
          className="mt-4 px-4 py-2 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] whitespace-nowrap"
        >
          Ir a Sesiones
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="no-print bg-white border border-[#E5E3DD] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="text-xs font-medium text-[#5C5B57]">
          Selecciona la sesión para visualizar su Cédula de Autor
        </div>
        <select
          value={sesionActiva?.ID_sesion ?? ''}
          onChange={(e) => onSeleccionarSesion(e.target.value)}
          aria-label="Seleccionar sesión para Cédula de Autor"
          className="px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
        >
          {sesiones.map((s) => {
            const cli = clientes.find((c) => c.ID_cliente === s.Cliente_ID);
            return (
              <option key={s.ID_sesion} value={s.ID_sesion}>
                {s.ID_sesion} — {cli?.Nombre ?? s.Correo_cliente} ({s.Arquetipo || 'No definido'})
              </option>
            );
          })}
        </select>
      </div>

      {sesionActiva && (
        <CedulaAutorCard
          sesion={sesionActiva}
          cliente={clienteActiva}
          perfilEstudio={perfilEstudio}
        />
      )}
    </div>
  );
}

function PanelTatuador({
  userEmail,
  onLogout,
  onVerFormularioPublico,
}: {
  userEmail: string;
  onLogout: () => Promise<void>;
  onVerFormularioPublico: () => void;
}) {
  const [vista, setVista] = useState<VistaTatuador>('clientes');

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [sesiones, setSesiones] = useState<Sesion[]>([]);
  const [sesionCodigos, setSesionCodigos] = useState<Record<string, string>>({});
  const [codigosCargados, setCodigosCargados] = useState(false);
  const [cargandoClientes, setCargandoClientes] = useState(true);
  const [cargandoSesiones, setCargandoSesiones] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const [sesionDetalleId, setSesionDetalleId] = useState<string | null>(null);
  const [clientePreseleccionadoId, setClientePreseleccionadoId] = useState<
    string | null
  >(null);
  const [mensajeSesion, setMensajeSesion] = useState<string | null>(null);
  const [perfilEstudio, setPerfilEstudio] = useState<PerfilEstudio>(
    PERFIL_ESTUDIO_INICIAL,
  );
  const [cargandoPerfil, setCargandoPerfil] = useState(true);

  const [identidadVerificada, setIdentidadVerificada] = useState<
    'verificando' | 'autorizado' | 'denegado'
  >('verificando');

  useEffect(() => {
    let cancelado = false;
    setIdentidadVerificada('verificando');

    void (async () => {
      const ok = await verificarIdentidadTatuador(auth.currentUser);
      if (cancelado) return;
      if (!ok) {
        setIdentidadVerificada('denegado');
        await onLogout();
        return;
      }
      setIdentidadVerificada('autorizado');
    })();

    return () => {
      cancelado = true;
    };
  }, [userEmail, onLogout]);

  useEffect(() => {
    if (identidadVerificada !== 'autorizado') return;

    const unsubClientes = subscribeClientes(
      (data) => {
        setClientes(data);
        setCargandoClientes(false);
      },
      (err) => {
        setDbError(err.message);
        setCargandoClientes(false);
      },
    );

    const unsubSesiones = subscribeSesiones(
      (data) => {
        setSesiones(data);
        setCargandoSesiones(false);
      },
      (err) => {
        setDbError(err.message);
        setCargandoSesiones(false);
      },
    );

    const unsubCodigos = subscribeSesionCodigos(
      (mapa) => {
        setSesionCodigos(mapa);
        setCodigosCargados(true);
      },
      (err) => {
        setDbError(err.message);
        setCodigosCargados(true);
      },
    );

    let perfilCancelado = false;
    setCargandoPerfil(true);
    void obtenerPerfilEstudio()
      .then((perfil) => {
        if (!perfilCancelado) setPerfilEstudio(perfil);
      })
      .finally(() => {
        if (!perfilCancelado) setCargandoPerfil(false);
      });

    return () => {
      perfilCancelado = true;
      unsubClientes();
      unsubSesiones();
      unsubCodigos();
    };
  }, [identidadVerificada]);

  useEffect(() => {
    if (
      identidadVerificada !== 'autorizado' ||
      cargandoSesiones ||
      !codigosCargados ||
      sesiones.length === 0
    ) {
      return;
    }
    const hayFaltantes = sesiones.some(
      (s) => s.ID_sesion && !sesionCodigos[s.ID_sesion],
    );
    if (!hayFaltantes) return;
    void asegurarCodigosCitasFaltantes(sesiones, sesionCodigos).catch(() => {});
  }, [identidadVerificada, cargandoSesiones, codigosCargados, sesiones, sesionCodigos]);

  const sesionDetalle = useMemo(
    () => sesiones.find((s) => s.ID_sesion === sesionDetalleId) ?? null,
    [sesiones, sesionDetalleId],
  );

  const abrirDetalleSesion = (sesionId: string) => {
    setMensajeSesion(null);
    setSesionDetalleId(sesionId);
    setVista('sesiones');
  };

  const abrirNuevaSesionParaCliente = (clienteId: string) => {
    setMensajeSesion(null);
    setClientePreseleccionadoId(clienteId);
    setSesionDetalleId(null);
    setVista('sesiones');
  };

  const navegar = (destino: VistaTatuador) => {
    setMensajeSesion(null);
    setVista(destino);
    if (destino !== 'sesiones' || vista === 'sesiones') {
      setSesionDetalleId(null);
    }
  };

  const irADashboard = () => {
    setMensajeSesion(null);
    setSesionDetalleId(null);
    setVista('clientes');
  };

  const navItems: { id: VistaTatuador; label: string; icon: React.ReactNode }[] = [
    {
      id: 'clientes',
      label: 'Clientes',
      icon: <Users className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'sesiones',
      label: 'Sesiones',
      icon: <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'perfil',
      label: 'Perfil del estudio',
      icon: <Store className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'estadisticas',
      label: 'Estadísticas',
      icon: <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'diagnostico',
      label: 'Cédula de Autor',
      icon: <Award className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'consultas',
      label: 'Consultas',
      icon: <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
  ];

  if (identidadVerificada !== 'autorizado') {
    return (
      <div className="min-h-screen bg-[#F7F6F3] flex items-center justify-center p-6">
        <div className="text-sm text-[#5C5B57]">Verificando acceso del tatuador...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F6F3] flex flex-col md:flex-row">
      {/* Sidebar fija en escritorio */}
      <aside className="no-print hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-[#E5E3DD]">
        <div className="px-6 py-5 border-b border-[#E5E3DD]">
          <button
            type="button"
            onClick={irADashboard}
            title="Ir al dashboard principal"
            className="text-left group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413] rounded"
          >
            <div className="font-display text-2xl font-bold tracking-tight text-[#141413] group-hover:opacity-75 transition-opacity">
              DINKY
            </div>
            <div className="text-xs text-[#5C5B57] mt-0.5">
              Panel del Tatuador
            </div>
          </button>
        </div>

        <nav aria-label="Navegación del panel" className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const activo = vista === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'sesiones') setSesionDetalleId(null);
                  navegar(item.id);
                }}
                className={`w-full px-3.5 py-2.5 rounded-lg text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                  activo
                    ? 'bg-[#141413] text-white'
                    : 'text-[#5C5B57] hover:text-[#141413] hover:bg-[#FAF9F6]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E5E3DD] space-y-2.5">
          <div className="text-xs text-[#5C5B57] truncate" title={userEmail}>
            {userEmail}
          </div>
          <button
            type="button"
            onClick={() => void onLogout()}
            className="w-full px-3 py-2 rounded-lg text-xs font-medium text-[#5C5B57] hover:text-[#141413] hover:bg-[#FAF9F6] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Barra superior fija en móvil */}
      <header className="no-print md:hidden sticky top-0 z-30 bg-white border-b border-[#E5E3DD]">
        <div className="h-12 px-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={irADashboard}
            title="Ir al dashboard principal"
            className="font-display text-lg font-bold tracking-tight text-[#141413] whitespace-nowrap shrink-0"
          >
            DINKY
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onVerFormularioPublico}
              className="px-2.5 py-1.5 text-xs font-medium text-[#5C5B57] hover:text-[#141413] rounded-md inline-flex items-center gap-1 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              Portal
            </button>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="px-2.5 py-1.5 text-xs font-medium text-[#5C5B57] hover:text-[#141413] rounded-md inline-flex items-center gap-1 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Cerrar sesión
            </button>
          </div>
        </div>

        <nav
          aria-label="Navegación móvil del panel"
          className="px-3 pb-2 flex items-center gap-1 overflow-x-auto"
        >
          {navItems.map((item) => {
            const activo = vista === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'sesiones') setSesionDetalleId(null);
                  navegar(item.id);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  activo
                    ? 'bg-[#141413] text-white'
                    : 'text-[#5C5B57] hover:text-[#141413] hover:bg-[#FAF9F6]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Contenido principal */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        <header className="no-print hidden md:flex bg-white border-b border-[#E5E3DD] px-6 py-4 items-center justify-between gap-8">
          <div className="flex items-center gap-2 min-w-0">
            {vista === 'sesiones' && sesionDetalle ? (
              <div className="flex items-center gap-2 text-lg font-semibold text-[#141413] truncate">
                <button
                  type="button"
                  onClick={() => setSesionDetalleId(null)}
                  className="text-[#5C5B57] hover:text-[#141413] transition-colors whitespace-nowrap"
                >
                  Sesiones
                </button>
                <span aria-hidden="true" className="text-[#8A8882]">
                  /
                </span>
                <span className="font-mono tabular-nums truncate">
                  {sesionDetalle.ID_sesion}
                </span>
              </div>
            ) : (
              <h1 className="text-lg font-semibold text-[#141413] truncate">
                {TITULOS_VISTA[vista]}
              </h1>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onVerFormularioPublico}
              className="px-3.5 py-2 border border-[#E5E3DD] bg-white text-[#141413] text-xs font-medium rounded-lg hover:bg-[#FAF9F6] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              Ver formulario público
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {dbError && (
            <div className="no-print mb-6 p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-xs text-[#991B1B]">
              Error al sincronizar con la base de datos: {dbError}
            </div>
          )}

          {vista === 'clientes' && (
            <ClientesView
              clientes={clientes}
              sesiones={sesiones}
              cargando={cargandoClientes || cargandoSesiones}
              onSeleccionarSesion={abrirDetalleSesion}
              onNuevaSesionParaCliente={abrirNuevaSesionParaCliente}
            />
          )}

          {vista === 'sesiones' &&
            (sesionDetalle ? (
              <DetalleSesionView
                sesion={sesionDetalle}
                clientes={clientes}
                codigoCita={sesionDetalle.Codigo_cita || sesionCodigos[sesionDetalle.ID_sesion]}
                perfilEstudio={perfilEstudio}
                onSesionEliminada={(sesionId) => {
                  setSesionDetalleId(null);
                  setMensajeSesion(`Cita ${sesionId} eliminada.`);
                }}
              />
            ) : (
              <SesionesView
                clientes={clientes}
                sesiones={sesiones}
                sesionCodigos={sesionCodigos}
                perfilEstudio={perfilEstudio}
                cargando={cargandoClientes || cargandoSesiones}
                clientePreseleccionadoId={clientePreseleccionadoId}
                mensajeNotificacion={mensajeSesion}
                onLimpiarMensajeNotificacion={() => setMensajeSesion(null)}
                onLimpiarPreseleccion={() => setClientePreseleccionadoId(null)}
                onVerDetalleSesion={abrirDetalleSesion}
              />
            ))}

          {vista === 'diagnostico' && (
            <DiagnosticoView
              sesiones={sesiones}
              clientes={clientes}
              perfilEstudio={perfilEstudio}
              sesionSeleccionadaId={sesionDetalleId}
              onSeleccionarSesion={setSesionDetalleId}
              onIrASesiones={() => navegar('sesiones')}
            />
          )}

          {vista === 'estadisticas' && (
            <EstadisticasView onIrASesiones={() => navegar('sesiones')} />
          )}

          {vista === 'consultas' && <ConsultasServiciosPanelView />}

          {vista === 'perfil' && (
            <PerfilEstudioView
              perfilActual={perfilEstudio}
              cargando={cargandoPerfil}
              onPerfilGuardado={(nuevo) => setPerfilEstudio(nuevo)}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const [nivel, setNivel] = useState<NivelApp>(() =>
    window.location.hash === '#tatuador' ? 'tatuador' : 'publico',
  );

  useEffect(() => {
    const onHashChange = () => {
      setNivel(window.location.hash === '#tatuador' ? 'tatuador' : 'publico');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const irATatuador = () => {
    window.location.hash = '#tatuador';
    setNivel('tatuador');
  };

  const irAPublico = () => {
    window.location.hash = '';
    setNivel('publico');
  };

  return (
    <ErrorBoundary>
      {nivel === 'publico' ? (
        <FormularioPublicoView onIrAAccesoTatuador={irATatuador} />
      ) : (
        <AuthGate onVolverPublico={irAPublico}>
          {(user, onLogout) => (
            <PanelTatuador
              userEmail={user.email ?? 'Tatuador'}
              onLogout={onLogout}
              onVerFormularioPublico={irAPublico}
            />
          )}
        </AuthGate>
      )}
    </ErrorBoundary>
  );
}
