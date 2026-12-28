import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Lock,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import {
  configurarClaveSeguridadEstudio,
  consultarEstadoSeguridadEstudio,
  desactivarSegundoPasoEstudio,
  type EstadoSeguridadEstudio,
} from '../services/seguridadEstudio';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';

export const SeguridadEstudioCard: React.FC = () => {
  const [estado, setEstado] = useState<EstadoSeguridadEstudio | null>(null);
  const [cargando, setCargando] = useState(true);
  const [claveActual, setClaveActual] = useState('');
  const [claveNueva, setClaveNueva] = useState('');
  const [claveConfirm, setClaveConfirm] = useState('');
  const [requerirEnAcceso, setRequerirEnAcceso] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cargar = async () => {
    setCargando(true);
    setError(null);
    try {
      const res = await consultarEstadoSeguridadEstudio();
      setEstado(res);
      setRequerirEnAcceso(res.configurado ? res.pinRequeridoEnAcceso : true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos consultar el estado de seguridad.',
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    void cargar();
  }, []);

  const handleGuardarClave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);
    setError(null);

    if (estado?.configurado && estado.origen === 'db' && !claveActual.trim()) {
      setError('Ingresa tu clave actual para poder cambiarla.');
      return;
    }
    if (claveNueva.trim().length < 6) {
      setError('La clave de seguridad debe tener al menos 6 caracteres.');
      return;
    }
    if (claveNueva.trim() !== claveConfirm.trim()) {
      setError('Las dos claves nuevas no coinciden.');
      return;
    }

    setGuardando(true);
    try {
      const res = await configurarClaveSeguridadEstudio({
        clave: claveNueva.trim(),
        claveActual: claveActual.trim() || undefined,
        pinRequeridoEnAcceso: requerirEnAcceso,
      });
      setEstado(res);
      setClaveActual('');
      setClaveNueva('');
      setClaveConfirm('');
      setMensaje(
        res.pinRequeridoEnAcceso
          ? 'Clave guardada y verificación en 2 pasos activada para la cuenta del estudio.'
          : 'Clave guardada (actualmente no se solicita al iniciar sesión).',
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos guardar la clave de seguridad.',
      );
    } finally {
      setGuardando(false);
    }
  };

  const handleDesactivar = async () => {
    setMensaje(null);
    setError(null);
    if (!claveActual.trim()) {
      setError('Escribe tu clave actual en el campo correspondiente para desactivar el 2º paso.');
      return;
    }
    setGuardando(true);
    try {
      await desactivarSegundoPasoEstudio(claveActual.trim());
      setClaveActual('');
      setRequerirEnAcceso(false);
      await cargar();
      setMensaje('Verificación de 2º paso desactivada. Tu cuenta sigue protegida por correo verificado.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos desactivar el segundo paso.',
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <section className="dinky-paper-sheet p-6 sm:p-8 space-y-5">
      <BinderClip />
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-4">
        <div>
          <h2 className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
            Seguridad y verificación en 2 pasos
          </h2>
          <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-0.5">
            Solo la cuenta del estudio (dueño) y los correos autorizados en Artistas y roles pueden entrar al panel. Los clientes siempre usan enlaces de invitación.
          </p>
        </div>
        <ShieldCheck className="w-5 h-5 text-[var(--color-acento-secundario)] shrink-0" aria-hidden="true" />
      </div>

      {/* Paneles de seguridad marcados */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="dinky-paper-inset p-3.5 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-1">
          <div className="flex items-center gap-1.5 font-heading uppercase tracking-wider text-[11px] font-semibold text-[var(--color-exito)]">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            Paso 1 · Identidad y rol
          </div>
          <p className="text-[var(--color-texto-oscuro-suave)] leading-relaxed">
            Correo verificado (Google o correo y contraseña) validado contra la base de datos. Cada tatuador entra únicamente a su propia cuenta.
          </p>
        </div>

        <div className="dinky-paper-inset p-3.5 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-1">
          <div
            className={`flex items-center gap-1.5 font-heading uppercase tracking-wider text-[11px] font-semibold ${
              estado?.pinRequeridoEnAcceso ? 'text-[var(--color-exito)]' : 'text-[var(--color-tinta-acento)]'
            }`}
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            {estado?.pinRequeridoEnAcceso
              ? 'Paso 2 · Activo'
              : 'Paso 2 · Opcional'}
          </div>
          <p className="text-[var(--color-texto-oscuro-suave)] leading-relaxed">
            {estado?.origen === 'env'
              ? 'Gestionado por secreto del servidor (STUDIO_SECURITY_PIN).'
              : estado?.pinRequeridoEnAcceso
                ? 'La clave de seguridad del estudio se solicita al iniciar sesión como dueño (cifrada en servidor).'
                : 'Añade una clave extra cifrada en el servidor para blindar la cuenta principal del estudio.'}
          </p>
        </div>
      </div>

      {cargando ? (
        <div className="h-20 bg-[var(--color-papel-claro)] rounded-[4px] animate-pulse" />
      ) : estado?.origen === 'env' ? (
        <div className="p-3.5 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] text-xs text-[var(--color-exito)]">
          La clave de segundo paso está definida en los secretos del servidor (<code>STUDIO_SECURITY_PIN</code>). Para cambiarla o quitarla, edítala en Configuración → Secretos.
        </div>
      ) : (
        <form onSubmit={handleGuardarClave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {estado?.configurado && (
              <div>
                <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  Clave actual *
                </label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={claveActual}
                  onChange={(e) => setClaveActual(e.target.value)}
                  placeholder="Tu clave actual"
                  className="dinky-input-paper w-full px-3 py-2 text-xs"
                />
              </div>
            )}
            <div>
              <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                {estado?.configurado ? 'Nueva clave (mín. 6) *' : 'Crear clave del estudio (mín. 6) *'}
              </label>
              <input
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={claveNueva}
                onChange={(e) => setClaveNueva(e.target.value)}
                placeholder="Ej. Clave segura del estudio"
                className="dinky-input-paper w-full px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                Confirmar clave *
              </label>
              <input
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={claveConfirm}
                onChange={(e) => setClaveConfirm(e.target.value)}
                placeholder="Repite la clave"
                className="dinky-input-paper w-full px-3 py-2 text-xs"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[var(--color-texto-oscuro)] cursor-pointer">
            <input
              type="checkbox"
              checked={requerirEnAcceso}
              onChange={(e) => setRequerirEnAcceso(e.target.checked)}
              className="accent-[var(--color-acento-secundario)]"
            />
            Solicitar esta clave al iniciar sesión en la cuenta del estudio (dueño)
          </label>

          {error && (
            <p role="alert" className="p-2.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
              {error}
            </p>
          )}
          {mensaje && (
            <p className="p-2.5 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] text-xs text-[var(--color-exito)]">
              {mensaje}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <DinkyMotionButton
              type="submit"
              disabled={guardando}
              className="px-4 py-2 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
              {guardando
                ? 'Guardando...'
                : estado?.configurado
                  ? 'Actualizar clave de seguridad'
                  : 'Activar clave de seguridad'}
            </DinkyMotionButton>

            {estado?.configurado && estado.pinRequeridoEnAcceso && (
              <button
                type="button"
                disabled={guardando}
                onClick={() => void handleDesactivar()}
                className="px-3.5 py-2 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <ShieldOff className="w-3.5 h-3.5" aria-hidden="true" />
                Desactivar 2º paso
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
};
