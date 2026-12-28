import React, { useEffect, useState } from 'react';
import {
  Info,
  MailCheck,
  Pencil,
  Plus,
  QrCode,
  Shield,
  Trash2,
  UserCog,
} from 'lucide-react';
import {
  eliminarAccesoAutorizado,
  eliminarArtista,
  guardarAccesoAutorizado,
  guardarArtista,
  suscribirAccesosAutorizados,
} from '../services/dinkyDb';
import {
  type AccesoAutorizado,
  type Artista,
  BLUEPRINT_LIMITS,
  type EstadoArtista,
  ESTADOS_ARTISTA,
  type RolArtista,
  ROLES_ARTISTA,
} from '../types/dinky';
import { generarCodigoInvitacionParaArtista } from '../utils/invitacionUrl';
import {
  CODIGO_PAIS_POR_DEFECTO,
  formatearTelefono,
  validarTelefonoOpcional,
} from '../utils/telefono';
import { BinderClip, DinkyMotionButton, MetalBadge } from './DinkyMotifs';
import { InvitacionQrCard } from './InvitacionQrCard';
import { TelefonoInput } from './TelefonoInput';

function extraerError(err: unknown, fallback: string): string {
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

interface ArtistasViewProps {
  artistas: Artista[];
  cargando: boolean;
  uidActual: string;
  codigoPais?: string;
}

export const ArtistasView: React.FC<ArtistasViewProps> = ({
  artistas,
  cargando,
  uidActual,
  codigoPais = CODIGO_PAIS_POR_DEFECTO,
}) => {
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editandoUid, setEditandoUid] = useState<string | null>(null);
  const [uid, setUid] = useState('');
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [rol, setRol] = useState<RolArtista>('Artista');
  const [estado, setEstado] = useState<EstadoArtista>('Activo');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmarBorrarUid, setConfirmarBorrarUid] = useState<string | null>(null);
  const [invitacionAbiertaUid, setInvitacionAbiertaUid] = useState<string | null>(null);
  const [accesos, setAccesos] = useState<AccesoAutorizado[]>([]);

  useEffect(() => {
    const unsub = suscribirAccesosAutorizados(
      (items) => setAccesos(items),
      () => {},
    );
    return () => unsub();
  }, []);

  const correosVinculados = new Set(
    artistas.map((a) => (a.Correo || '').trim().toLowerCase()),
  );
  const accesosPendientes = accesos.filter(
    (ac) => !correosVinculados.has(ac.Correo.trim().toLowerCase()),
  );

  const abrirNuevo = () => {
    setEditandoUid(null);
    setUid('');
    setNombre('');
    setCorreo('');
    setTelefono('');
    setRol('Artista');
    setEstado('Activo');
    setError(null);
    setMostrarForm(true);
  };

  const abrirEdicion = (a: Artista) => {
    setEditandoUid(a.UID);
    setUid(a.UID);
    setNombre(a.Nombre);
    setCorreo(a.Correo);
    setTelefono(a['Teléfono'] ?? '');
    setRol(a.Rol);
    setEstado(a.Estado);
    setError(null);
    setMostrarForm(true);
  };

  const handleGuardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const telCheck = validarTelefonoOpcional(telefono, codigoPais);
    if (!telCheck.valido) {
      setError(telCheck.error ?? 'Número de teléfono inválido.');
      return;
    }
    setGuardando(true);
    try {
      const uidLimpio = (editandoUid ?? uid).trim();
      if (uidLimpio) {
        await guardarArtista(
          {
            UID: uidLimpio,
            Nombre: nombre,
            Correo: correo,
            Teléfono: telCheck.valor,
            Rol: rol,
            Estado: estado,
          },
          Boolean(editandoUid),
        );
      } else {
        await guardarAccesoAutorizado({
          Correo: correo,
          Nombre: nombre,
          Teléfono: telCheck.valor,
          Rol: rol,
          Estado: estado,
        });
      }
      setMostrarForm(false);
      setEditandoUid(null);
    } catch (err) {
      setError(extraerError(err, 'No se pudo guardar el miembro.'));
    } finally {
      setGuardando(false);
    }
  };

  const toggleEstadoAcceso = async (ac: AccesoAutorizado) => {
    setError(null);
    try {
      await guardarAccesoAutorizado({
        ...ac,
        Estado: ac.Estado === 'Activo' ? 'Inactivo' : 'Activo',
      });
    } catch (err) {
      setError(extraerError(err, 'No se pudo actualizar el acceso por correo.'));
    }
  };

  const handleEliminarAcceso = async (correoTarget: string) => {
    setError(null);
    try {
      await eliminarAccesoAutorizado(correoTarget);
    } catch (err) {
      setError(extraerError(err, 'No se pudo eliminar el correo pre-autorizado.'));
    }
  };

  const toggleEstado = async (a: Artista) => {
    setError(null);
    const nuevoEstado: EstadoArtista = a.Estado === 'Activo' ? 'Inactivo' : 'Activo';
    try {
      await guardarArtista({ ...a, Estado: nuevoEstado }, true);
    } catch (err) {
      setError(extraerError(err, 'No se pudo actualizar el estado.'));
    }
  };

  const handleEliminar = async (targetUid: string) => {
    setError(null);
    try {
      await eliminarArtista(targetUid);
      setConfirmarBorrarUid(null);
    } catch (err) {
      setError(extraerError(err, 'No se pudo eliminar el artista.'));
    }
  };

  return (
    <div className="space-y-6">
      <section className="dinky-paper-sheet p-5 sm:p-6 space-y-6">
        <BinderClip />

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
          <div className="flex items-center gap-2.5">
            <UserCog className="w-5 h-5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
            <div>
              <h2 className="font-heading text-xl font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                Artistas y roles
              </h2>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)]">
                Gestiona quién puede ingresar al panel. Solo el Dueño ve todos los datos y esta sección.
              </p>
            </div>
          </div>

          <DinkyMotionButton
            type="button"
            onClick={abrirNuevo}
            className="px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 whitespace-nowrap self-start"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Agregar miembro
          </DinkyMotionButton>
        </div>

        <div className="p-3.5 rounded-[4px] bg-[var(--color-papel-claro)] border border-[var(--color-texto-oscuro)]/15 text-xs text-[var(--color-texto-oscuro-suave)] flex items-start gap-2.5 leading-relaxed">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
          <div>
            Agrega a cualquier miembro solo con su <strong className="text-[var(--color-texto-oscuro)]">correo electrónico</strong> (el UID es opcional). Cuando inicie sesión por primera vez con Google o correo verificado, el sistema lo vinculará automáticamente a <strong className="text-[var(--color-texto-oscuro)]">su propia cuenta</strong> según el rol asignado — nunca a la cuenta general del estudio.
          </div>
        </div>

        {error && (
          <div className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
            {error}
          </div>
        )}

        {mostrarForm && (
          <form
            onSubmit={handleGuardar}
            className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/20 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                {editandoUid ? 'Editar miembro del equipo' : 'Nuevo miembro del equipo'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setMostrarForm(false);
                  setEditandoUid(null);
                }}
                className="text-xs text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]"
              >
                Cancelar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  UID de Firebase Auth <span className="font-normal opacity-75">(opcional)</span>
                </label>
                <input
                  type="text"
                  disabled={Boolean(editandoUid)}
                  maxLength={BLUEPRINT_LIMITS.artista.UID}
                  value={uid}
                  onChange={(e) => setUid(e.target.value)}
                  placeholder="Se vincula al primer ingreso"
                  className="dinky-input-paper w-full px-2.5 py-1.5 text-xs font-mono disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  Nombre
                </label>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.artista.Nombre}
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Nombre del artista"
                  className="dinky-input-paper w-full px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  Correo de Google
                </label>
                <input
                  type="email"
                  required
                  maxLength={BLUEPRINT_LIMITS.artista.Correo}
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="artista@gmail.com"
                  className="dinky-input-paper w-full px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  Teléfono
                </label>
                <TelefonoInput
                  value={telefono}
                  codigoPais={codigoPais}
                  onChange={setTelefono}
                  inputClassName="px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  Rol
                </label>
                <select
                  value={rol}
                  onChange={(e) => setRol(e.target.value as RolArtista)}
                  className="dinky-input-paper w-full px-2.5 py-1.5 text-xs"
                >
                  {ROLES_ARTISTA.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  Estado
                </label>
                <select
                  value={estado}
                  onChange={(e) => setEstado(e.target.value as EstadoArtista)}
                  className="dinky-input-paper w-full px-2.5 py-1.5 text-xs"
                >
                  {ESTADOS_ARTISTA.map((es) => (
                    <option key={es} value={es}>
                      {es}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <DinkyMotionButton
                  type="submit"
                  disabled={guardando}
                  className="w-full px-4 py-1.5 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] disabled:opacity-60"
                >
                  {guardando ? 'Guardando...' : editandoUid ? 'Guardar cambios' : 'Crear miembro'}
                </DinkyMotionButton>
              </div>
            </div>
          </form>
        )}

        {cargando ? (
          <div className="h-32 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
        ) : artistas.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--color-texto-oscuro-suave)] dinky-paper-inset rounded-[4px]">
            Aún no hay artistas adicionales registrados. Solo la cuenta principal del dueño tiene acceso actualmente.
          </div>
        ) : (
          <div className="overflow-x-auto border border-[var(--color-texto-oscuro)]/15 rounded-[4px]">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[var(--color-papel-crema)] text-[var(--color-texto-oscuro)] font-heading uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-3 py-2.5 border-b border-[var(--color-texto-oscuro)]/15">Nombre</th>
                  <th className="px-3 py-2.5 border-b border-[var(--color-texto-oscuro)]/15">Correo</th>
                  <th className="px-3 py-2.5 border-b border-[var(--color-texto-oscuro)]/15">Teléfono</th>
                  <th className="px-3 py-2.5 border-b border-[var(--color-texto-oscuro)]/15">UID</th>
                  <th className="px-3 py-2.5 border-b border-[var(--color-texto-oscuro)]/15">Rol</th>
                  <th className="px-3 py-2.5 border-b border-[var(--color-texto-oscuro)]/15">Estado</th>
                  <th className="px-3 py-2.5 border-b border-[var(--color-texto-oscuro)]/15 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-texto-oscuro)]/10 bg-white/75">
                {artistas.map((a) => (
                  <React.Fragment key={a.UID}>
                    <tr className="hover:bg-[var(--color-papel-claro)]/70">
                      <td className="px-3 py-2.5 font-semibold text-[var(--color-texto-oscuro)]">
                        <div className="inline-flex items-center gap-1.5">
                          {a.Rol === 'Dueño' && (
                            <Shield className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                          )}
                          <span>{a.Nombre}</span>
                          {a.UID === uidActual && (
                            <span className="text-[10px] font-normal text-[var(--color-texto-oscuro-suave)]">(tú)</span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-[var(--color-texto-oscuro-suave)]">{a.Correo}</td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-[var(--color-texto-oscuro-suave)] tabular-nums whitespace-nowrap">
                        {formatearTelefono(a['Teléfono'], codigoPais) || '—'}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-[var(--color-texto-oscuro-suave)] max-w-[160px] truncate" title={a.UID}>
                        {a.UID}
                      </td>
                      <td className="px-3 py-2.5">
                        <MetalBadge
                          label={a.Rol}
                          tono={a.Rol === 'Dueño' ? 'cobre' : 'neutral'}
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => void toggleEstado(a)}
                          title="Cambiar estado"
                        >
                          <MetalBadge
                            label={a.Estado}
                            tono={a.Estado === 'Activo' ? 'ok' : 'critico'}
                          />
                        </button>
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setInvitacionAbiertaUid((prev) =>
                                prev === a.UID ? null : a.UID,
                              )
                            }
                            className={`px-2 py-1 text-[11px] font-medium rounded-[4px] border inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                              invitacionAbiertaUid === a.UID
                                ? 'bg-[var(--color-texto-oscuro)] text-[var(--color-papel-claro)] border-[var(--color-texto-oscuro)]'
                                : 'border-[var(--color-texto-oscuro)]/20 bg-white text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel-crema)]'
                            }`}
                            aria-label={`Link y QR de ${a.Nombre}`}
                          >
                            <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                            Link y QR
                          </button>
                          <button
                            type="button"
                            onClick={() => abrirEdicion(a)}
                            className="p-1 text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel)] rounded"
                            aria-label={`Editar ${a.Nombre}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {confirmarBorrarUid === a.UID ? (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void handleEliminar(a.UID)}
                                className="px-2 py-0.5 bg-[var(--color-error)] text-white text-[10px] rounded"
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmarBorrarUid(null)}
                                className="px-1.5 py-0.5 text-[10px] text-[var(--color-texto-oscuro-suave)]"
                              >
                                No
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmarBorrarUid(a.UID)}
                              className="p-1 text-[var(--color-error)] hover:bg-[var(--color-error-borde)] rounded"
                              aria-label={`Eliminar ${a.Nombre}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {invitacionAbiertaUid === a.UID && (
                      <tr className="bg-[var(--color-papel-suave)]">
                        <td colSpan={7} className="px-3 py-3 border-t border-[var(--color-texto-oscuro)]/10">
                          <InvitacionQrCard
                            codigoSugerido={generarCodigoInvitacionParaArtista(
                              a.Nombre,
                              a.UID,
                            )}
                            artistaId={a.UID}
                            nombrePublico={a.Nombre}
                            whatsappPublico={a['Teléfono'] ?? ''}
                            correoPublico={a.Correo ?? ''}
                            compact
                          />
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {accesosPendientes.length > 0 && (
          <div className="pt-2 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
              <MailCheck className="w-4 h-4 text-[var(--color-acento-secundario)]" aria-hidden="true" />
              Correos pre-autorizados (esperando primer ingreso)
            </div>
            <div className="overflow-x-auto border border-[var(--color-texto-oscuro)]/15 rounded-[4px]">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[var(--color-papel-crema)] text-[var(--color-texto-oscuro)] font-heading uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-3 py-2 border-b border-[var(--color-texto-oscuro)]/15">Nombre</th>
                    <th className="px-3 py-2 border-b border-[var(--color-texto-oscuro)]/15">Correo autorizado</th>
                    <th className="px-3 py-2 border-b border-[var(--color-texto-oscuro)]/15">Rol</th>
                    <th className="px-3 py-2 border-b border-[var(--color-texto-oscuro)]/15">Estado</th>
                    <th className="px-3 py-2 border-b border-[var(--color-texto-oscuro)]/15 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-texto-oscuro)]/10 bg-white/75">
                  {accesosPendientes.map((ac) => (
                    <tr key={ac.Correo} className="hover:bg-[var(--color-papel-claro)]/70">
                      <td className="px-3 py-2 font-semibold text-[var(--color-texto-oscuro)]">
                        {ac.Nombre}
                      </td>
                      <td className="px-3 py-2 text-[var(--color-texto-oscuro-suave)]">{ac.Correo}</td>
                      <td className="px-3 py-2">
                        <MetalBadge
                          label={ac.Rol}
                          tono={ac.Rol === 'Dueño' ? 'cobre' : 'neutral'}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => void toggleEstadoAcceso(ac)}
                          title="Cambiar estado"
                        >
                          <MetalBadge
                            label={ac.Estado}
                            tono={ac.Estado === 'Activo' ? 'ok' : 'critico'}
                          />
                        </button>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => void handleEliminarAcceso(ac.Correo)}
                          className="p-1 text-[var(--color-error)] hover:bg-[var(--color-error-borde)] rounded"
                          aria-label={`Quitar autorización de ${ac.Correo}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
