import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  ArrowLeft,
  Building2,
  Check,
  Copy,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { auth, db, googleProvider, testConnection } from '../firebase';
import {
  obtenerAccesoAutorizadoPorCorreo,
  obtenerArtistaPorUid,
  vincularArtistaDesdeAccesoAutorizado,
} from '../services/dinkyDb';
import { limpiarTokenGoogleCalendar } from '../services/googleCalendar';
import {
  consultarEstadoSeguridadEstudio,
  limpiarTokenSegundoPaso,
  verificarClaveSeguridadEstudio,
} from '../services/seguridadEstudio';
import { type ArtistaSesionActual, STUDIO_OWNER_EMAIL } from '../types/dinky';
import { reproducirNotificacionSonora } from '../utils/audioRitual';
import { obtenerMensajeCargaAleatorio } from '../utils/personalidadDinky';
import { BRAND_CONFIG } from '../config/marca';
import { translateNow, useTranslation } from '../i18n';
import { DinkyLogo } from './DinkyLogo';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';
import { LanguageSelector } from './LanguageSelector';

interface AuthGateProps {
  onVolverPublico: () => void;
  children: (
    user: User,
    onLogout: () => Promise<void>,
    artistaActual: ArtistaSesionActual,
  ) => React.ReactNode;
}

type MotivoRechazo =
  | 'correo_no_verificado'
  | 'inactivo'
  | 'no_autorizado'
  | null;

interface ResolucionPanelDetalle {
  perfil: ArtistaSesionActual | null;
  motivo: MotivoRechazo;
  origen: 'artista_uid' | 'artista_correo' | 'dueno_principal' | 'admin' | null;
}

export async function resolverPerfilPanelDetalle(
  currentUser: User | null,
): Promise<ResolucionPanelDetalle> {
  if (!currentUser) {
    return { perfil: null, motivo: null, origen: null };
  }

  if (!currentUser.emailVerified) {
    return { perfil: null, motivo: 'correo_no_verificado', origen: null };
  }

  const email = (currentUser.email ?? '').trim().toLowerCase();
  const nombreFallback = (currentUser.displayName ?? '').trim();

  // 1) Si ya existe una ficha vinculada en artistas/{uid}, respetamos su rol/estado
  try {
    const artista = await obtenerArtistaPorUid(currentUser.uid);
    if (artista) {
      if (artista.Estado === 'Activo') {
        return {
          perfil: {
            uid: currentUser.uid,
            nombre: artista.Nombre || nombreFallback || 'Artista',
            correo: artista.Correo || email,
            rol: artista.Rol,
            estado: 'Activo',
            esDueno: artista.Rol === 'Dueño',
          },
          motivo: null,
          origen: 'artista_uid',
        };
      }
      // Si es el dueño principal, nunca se auto-bloquea; cualquier otro artista inactivo sí.
      if (email !== STUDIO_OWNER_EMAIL.toLowerCase()) {
        return { perfil: null, motivo: 'inactivo', origen: null };
      }
    }
  } catch {
    // Continuar con las siguientes verificaciones
  }

  // 2) Pre-autorización por correo verificado (accesos_autorizados/{correo})
  if (email) {
    try {
      const acceso = await obtenerAccesoAutorizadoPorCorreo(email);
      if (acceso) {
        if (acceso.Estado !== 'Activo') {
          if (email !== STUDIO_OWNER_EMAIL.toLowerCase()) {
            return { perfil: null, motivo: 'inactivo', origen: null };
          }
        } else {
          const vinculado = await vincularArtistaDesdeAccesoAutorizado(
            currentUser.uid,
            acceso,
          );
          if (vinculado) {
            return {
              perfil: {
                uid: currentUser.uid,
                nombre: vinculado.Nombre || nombreFallback || 'Artista',
                correo: vinculado.Correo || email,
                rol: vinculado.Rol,
                estado: 'Activo',
                esDueno: vinculado.Rol === 'Dueño',
              },
              motivo: null,
              origen: 'artista_correo',
            };
          }
        }
      }
    } catch {
      // Continuar con verificación de dueño principal / admins
    }
  }

  // 3) Dueño principal del estudio (correo maestro verificado)
  if (email === STUDIO_OWNER_EMAIL.toLowerCase()) {
    return {
      perfil: {
        uid: currentUser.uid,
        nombre: nombreFallback || 'Dueño',
        correo: email,
        rol: 'Dueño',
        estado: 'Activo',
        esDueno: true,
      },
      motivo: null,
      origen: 'dueno_principal',
    };
  }

  // 4) Administradores explícitos en admins/{uid}
  try {
    const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
    if (adminSnap.exists()) {
      return {
        perfil: {
          uid: currentUser.uid,
          nombre: nombreFallback || 'Dueño',
          correo: email,
          rol: 'Dueño',
          estado: 'Activo',
          esDueno: true,
        },
        motivo: null,
        origen: 'admin',
      };
    }
  } catch {
    // Continuar
  }

  return { perfil: null, motivo: 'no_autorizado', origen: null };
}

export async function resolverPerfilPanel(
  currentUser: User | null,
): Promise<ArtistaSesionActual | null> {
  return (await resolverPerfilPanelDetalle(currentUser)).perfil;
}

export async function verificarIdentidadTatuador(
  currentUser: User | null,
): Promise<boolean> {
  return (await resolverPerfilPanel(currentUser)) !== null;
}

function traducirErrorFirebaseAuth(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return translateNow('auth.err.invalidCredential');
    case 'auth/email-already-in-use':
      return translateNow('auth.err.emailInUse');
    case 'auth/weak-password':
      return translateNow('auth.err.weakPassword');
    case 'auth/invalid-email':
      return translateNow('auth.err.invalidEmail');
    case 'auth/operation-not-allowed':
      return translateNow('auth.err.operationNotAllowed');
    case 'auth/too-many-requests':
      return translateNow('auth.err.tooManyRequests');
    case 'auth/popup-closed-by-user':
      return translateNow('auth.err.popupClosed');
    default:
      return translateNow('auth.err.generic');
  }
}

export const AuthGate: React.FC<AuthGateProps> = ({
  onVolverPublico,
  children,
}) => {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [authReady, setAuthReady] = useState(false);
  const [verificando, setVerificando] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [artistaActual, setArtistaActual] = useState<ArtistaSesionActual | null>(
    null,
  );
  const [autorizado, setAutorizado] = useState(false);
  const [requiereSegundoPaso, setRequiereSegundoPaso] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [verificandoPin, setVerificandoPin] = useState(false);
  const [errorPin, setErrorPin] = useState<string | null>(null);

  const [authError, setAuthError] = useState<string | null>(null);
  const [authAviso, setAuthAviso] = useState<string | null>(null);
  const [motivoRechazo, setMotivoRechazo] = useState<MotivoRechazo>(null);
  const [correoRechazado, setCorreoRechazado] = useState<string | null>(null);
  const [uidNoAutorizado, setUidNoAutorizado] = useState<string | null>(null);
  const [copiadoCampo, setCopiadoCampo] = useState<'uid' | 'correo' | null>(null);
  const [usuarioSinVerificar, setUsuarioSinVerificar] = useState<User | null>(null);
  const [reenviandoVerificacion, setReenviandoVerificacion] = useState(false);

  const [metodoLogin, setMetodoLogin] = useState<'google' | 'correo'>('google');
  const [modoCorreo, setModoCorreo] = useState<'entrar' | 'crear' | 'recuperar'>(
    'entrar',
  );
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const checkSeqRef = useRef(0);
  const onVolverPublicoRef = useRef(onVolverPublico);
  onVolverPublicoRef.current = onVolverPublico;

  const procesarUsuario = useCallback(async (currentUser: User | null, seq: number) => {
    if (!currentUser) {
      limpiarTokenGoogleCalendar();
      limpiarTokenSegundoPaso();
      setUser(null);
      setArtistaActual(null);
      setAutorizado(false);
      setRequiereSegundoPaso(false);
      setUsuarioSinVerificar(null);
      setVerificando(false);
      setAuthReady(true);
      return;
    }

    setVerificando(true);
    setAutorizado(false);

    const { perfil, motivo } = await resolverPerfilPanelDetalle(currentUser);
    if (seq !== checkSeqRef.current) return;

    if (!perfil) {
      limpiarTokenGoogleCalendar();
      limpiarTokenSegundoPaso();
      setUser(null);
      setArtistaActual(null);
      setAutorizado(false);
      setRequiereSegundoPaso(false);
      setMotivoRechazo(motivo);
      setCorreoRechazado(currentUser.email ?? null);
      setUidNoAutorizado(currentUser.emailVerified ? currentUser.uid : null);
      setCopiadoCampo(null);

      if (motivo === 'correo_no_verificado') {
        setUsuarioSinVerificar(currentUser);
        setAuthError(translateNow('auth.err.emailNotVerified'));
        setVerificando(false);
        setAuthReady(true);
        return;
      }

      setUsuarioSinVerificar(null);
      if (motivo === 'inactivo') {
        setAuthError(translateNow('auth.err.inactive'));
      } else {
        setAuthError(translateNow('auth.err.notAuthorized'));
      }
      setVerificando(false);
      setAuthReady(true);
      await signOut(auth).catch(() => {});
      return;
    }

    // Factor 2: solo para cuenta del estudio (dueño) cuando está activado en el servidor
    let pedirSegundoPaso = false;
    if (perfil.esDueno) {
      try {
        const estadoSeg = await consultarEstadoSeguridadEstudio();
        pedirSegundoPaso =
          estadoSeg.configurado &&
          estadoSeg.pinRequeridoEnAcceso &&
          !estadoSeg.verificadoSesion;
      } catch {
        pedirSegundoPaso = false;
      }
    }
    if (seq !== checkSeqRef.current) return;

    setUsuarioSinVerificar(null);
    setMotivoRechazo(null);
    setCorreoRechazado(null);
    setUidNoAutorizado(null);
    setCopiadoCampo(null);
    setUser(currentUser);
    setArtistaActual(perfil);
    setAutorizado(true);
    setRequiereSegundoPaso(pedirSegundoPaso);
    setPinInput('');
    setErrorPin(null);
    setAuthError(null);
    setVerificando(false);
    setAuthReady(true);
    if (!pedirSegundoPaso) {
      void testConnection();
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      const seq = ++checkSeqRef.current;
      void procesarUsuario(currentUser, seq);
    });

    return () => {
      checkSeqRef.current += 1;
      unsubscribe();
    };
  }, [procesarUsuario]);

  const copiarTexto = (valor: string, campo: 'uid' | 'correo') => {
    void navigator.clipboard
      ?.writeText(valor)
      .then(() => setCopiadoCampo(campo))
      .catch(() => {});
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthAviso(null);
    setMotivoRechazo(null);
    setCorreoRechazado(null);
    setUidNoAutorizado(null);
    setCopiadoCampo(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(traducirErrorFirebaseAuth(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleCorreoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthAviso(null);
    const correo = emailInput.trim().toLowerCase();
    if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      setAuthError(t('auth.err.invalidEmail'));
      return;
    }

    setSigningIn(true);
    try {
      if (modoCorreo === 'recuperar') {
        await sendPasswordResetEmail(auth, correo);
        setAuthAviso(t('auth.msg.resetSent'));
        return;
      }

      if (passwordInput.length < 6) {
        setAuthError(t('auth.err.weakPassword'));
        return;
      }

      if (modoCorreo === 'crear') {
        const cred = await createUserWithEmailAndPassword(
          auth,
          correo,
          passwordInput,
        );
        await sendEmailVerification(cred.user);
        setAuthAviso(t('auth.msg.accountCreated'));
      } else {
        await signInWithEmailAndPassword(auth, correo, passwordInput);
      }
    } catch (err) {
      setAuthError(traducirErrorFirebaseAuth(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleReenviarVerificacion = async () => {
    if (!usuarioSinVerificar) return;
    setReenviandoVerificacion(true);
    setAuthAviso(null);
    try {
      await sendEmailVerification(usuarioSinVerificar);
      setAuthAviso(t('auth.msg.verificationResent'));
    } catch (err) {
      setAuthError(traducirErrorFirebaseAuth(err));
    } finally {
      setReenviandoVerificacion(false);
    }
  };

  const handleRefrescarVerificacion = async () => {
    if (!usuarioSinVerificar) return;
    setVerificando(true);
    try {
      await usuarioSinVerificar.reload();
      const seq = ++checkSeqRef.current;
      await procesarUsuario(auth.currentUser, seq);
    } catch {
      setAuthError(t('auth.err.reloadCheckFailed'));
      setVerificando(false);
    }
  };

  const handleVerificarPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorPin(null);
    if (!pinInput.trim()) {
      setErrorPin(t('auth.err.pinRequired'));
      return;
    }
    setVerificandoPin(true);
    try {
      const ok = await verificarClaveSeguridadEstudio(pinInput.trim());
      if (ok) {
        reproducirNotificacionSonora('sello', { forzar: true });
        setRequiereSegundoPaso(false);
        setPinInput('');
        void testConnection();
      } else {
        setErrorPin(t('auth.err.pinWrong'));
      }
    } catch (err) {
      setErrorPin(
        err instanceof Error ? err.message : t('auth.err.pinWrong'),
      );
    } finally {
      setVerificandoPin(false);
    }
  };

  const handleLogout = useCallback(async () => {
    limpiarTokenGoogleCalendar();
    limpiarTokenSegundoPaso();
    setAuthError(null);
    setAuthAviso(null);
    setMotivoRechazo(null);
    setCorreoRechazado(null);
    setUidNoAutorizado(null);
    setUsuarioSinVerificar(null);
    setCopiadoCampo(null);
    setAutorizado(false);
    setRequiereSegundoPaso(false);
    setArtistaActual(null);
    setUser(null);
    await signOut(auth);
    onVolverPublicoRef.current();
  }, []);

  if (!authReady || verificando) {
    return (
      <div className="min-h-screen dinky-bg-slate flex items-center justify-center p-6">
        <div className="text-sm text-[var(--color-texto-claro-suave)]">
          {obtenerMensajeCargaAleatorio()}
        </div>
      </div>
    );
  }

  // Pantalla de 2º paso para la cuenta del estudio (dueño)
  if (user && autorizado && artistaActual && requiereSegundoPaso) {
    return (
      <div className="min-h-screen w-full overflow-x-clip dinky-bg-slate flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-md w-full dinky-paper-sheet p-5 sm:p-8 space-y-5"
        >
          <BinderClip />
          <div className="flex items-center justify-between border-b border-[var(--color-texto-oscuro)]/15 pb-4 gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-[4px] bg-[var(--color-acento-secundario)]/10 border border-[var(--color-acento-secundario)]/25 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h1 className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                  {t('auth.twoStepTitle')}
                </h1>
                <p className="text-xs text-[var(--color-texto-oscuro-suave)] truncate">
                  {t('auth.twoStepSub', { email: artistaActual.correo })}
                </p>
              </div>
            </div>
            <ShieldCheck className="w-5 h-5 text-[var(--color-acento-secundario)] shrink-0" aria-hidden="true" />
          </div>

          <p className="text-xs sm:text-sm text-[var(--color-texto-oscuro-suave)] leading-relaxed">
            {t('auth.twoStepDescPrefix')}
            <strong className="text-[var(--color-texto-oscuro)]">{t('auth.twoStepOwnerRole')}</strong>
            {t('auth.twoStepDescSuffix')}
          </p>

          <form onSubmit={handleVerificarPin} className="space-y-4">
            <div>
              <label
                htmlFor="studio-2fa-pin"
                className="block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1"
              >
                {t('auth.twoStepLabel')}
              </label>
              <input
                id="studio-2fa-pin"
                type="password"
                autoFocus
                autoComplete="current-password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder={t('auth.twoStepPlaceholder')}
                className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            {errorPin && (
              <p role="alert" className="p-2.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
                {errorPin}
              </p>
            )}

            <DinkyMotionButton
              type="submit"
              disabled={verificandoPin}
              className="w-full py-2.5 px-4 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-sm font-semibold rounded-[4px] disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              {verificandoPin ? t('auth.twoStepVerifying') : t('auth.twoStepUnlock')}
            </DinkyMotionButton>
          </form>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full py-2 px-4 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel)] rounded-[4px]"
          >
            {t('auth.signOutAndSwitch')}
          </button>
        </motion.div>
      </div>
    );
  }

  if (!user || !autorizado || !artistaActual) {
    return (
      <div className="min-h-screen w-full overflow-x-clip dinky-bg-slate flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-md w-full dinky-paper-sheet p-5 sm:p-8 space-y-5"
        >
          <BinderClip />
          <div className="flex items-center justify-between border-b border-[var(--color-texto-oscuro)]/15 pb-4 gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <DinkyLogo className="h-14 w-14 shrink-0" />
              <div className="min-w-0">
                <h1 className="font-display text-2xl font-bold uppercase tracking-[0.16em] text-[var(--color-texto-oscuro)] leading-none">
                  {BRAND_CONFIG.nombreCorto}
                </h1>
                <p className="font-script text-lg text-[var(--color-cobre-oscuro)] leading-none mt-1">
                  {BRAND_CONFIG.subtitulo}
                </p>
                <p className="text-[11px] font-heading uppercase tracking-wider text-[var(--color-texto-oscuro-suave)] mt-1.5">
                  {t('auth.privateAccess')}
                </p>
              </div>
            </div>
            <ShieldCheck className="w-5 h-5 text-[var(--color-acento-secundario)] shrink-0" aria-hidden="true" />
          </div>

          <div className="flex justify-end -mt-2">
            <LanguageSelector variant="light" compact />
          </div>

          {/* Separación visual clara entre Estudio y Tatuador */}
          <div className="grid grid-cols-2 gap-2.5 text-[11px]">
            <div className="p-2.5 rounded-[4px] bg-[var(--color-papel-suave)] border border-[var(--color-texto-oscuro)]/15 space-y-1">
              <div className="flex items-center gap-1.5 font-heading font-semibold uppercase tracking-wide text-[var(--color-acento-secundario)]">
                <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {t('auth.studioCardTitle')}
              </div>
              <p className="text-[var(--color-texto-oscuro-suave)] leading-snug">
                {t('auth.studioCardDesc')}
              </p>
            </div>
            <div className="p-2.5 rounded-[4px] bg-[var(--color-papel-suave)] border border-[var(--color-texto-oscuro)]/15 space-y-1">
              <div className="flex items-center gap-1.5 font-heading font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
                <UserIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {t('auth.artistCardTitle')}
              </div>
              <p className="text-[var(--color-texto-oscuro-suave)] leading-snug">
                {t('auth.artistCardDesc')}
              </p>
            </div>
          </div>

          {authAviso && (
            <div className="p-3 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] text-xs text-[var(--color-exito)]">
              {authAviso}
            </div>
          )}

          {authError && (
            <div role="alert" className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)] space-y-2.5">
              <p>{authError}</p>

              {motivoRechazo === 'correo_no_verificado' && usuarioSinVerificar && (
                <div className="pt-2 border-t border-[var(--color-error-borde)] flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={reenviandoVerificacion}
                    onClick={() => void handleRefrescarVerificacion()}
                    className="px-2.5 py-1.5 bg-[var(--color-texto-oscuro)] text-white rounded text-[11px] font-medium inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3 h-3" aria-hidden="true" />
                    {t('auth.iVerifiedEmail')}
                  </button>
                  <button
                    type="button"
                    disabled={reenviandoVerificacion}
                    onClick={() => void handleReenviarVerificacion()}
                    className="px-2.5 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white text-[var(--color-texto-oscuro)] rounded text-[11px] font-medium"
                  >
                    {reenviandoVerificacion ? t('auth.sending') : t('auth.resendLink')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="px-2.5 py-1.5 text-[11px] text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]"
                  >
                    {t('auth.useAnotherAccount')}
                  </button>
                </div>
              )}

              {motivoRechazo === 'no_autorizado' &&
                (correoRechazado || uidNoAutorizado) && (
                  <div className="pt-2 border-t border-[var(--color-error-borde)] space-y-2 text-[var(--color-texto-oscuro)]">
                    <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] leading-snug">
                      {t('auth.unauthorizedHintPrefix')}
                      <strong className="text-[var(--color-texto-oscuro)]">{t('auth.unauthorizedHintRole')}</strong>
                      {t('auth.unauthorizedHintSuffix')}
                    </p>
                    {correoRechazado && (
                      <div className="flex items-center gap-2">
                        <code className="flex-1 px-2 py-1 bg-white border border-[var(--color-texto-oscuro)]/15 rounded text-[11px] font-mono break-all select-all">
                          {correoRechazado}
                        </code>
                        <button
                          type="button"
                          onClick={() => copiarTexto(correoRechazado, 'correo')}
                          className="px-2 py-1 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] rounded text-[11px] font-medium text-[var(--color-texto-oscuro)] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          {copiadoCampo === 'correo' ? (
                            <Check className="w-3 h-3 text-[var(--color-exito)]" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3 h-3" aria-hidden="true" />
                          )}
                          {copiadoCampo === 'correo' ? t('common.copied') : t('common.email')}
                        </button>
                      </div>
                    )}
                    {uidNoAutorizado && (
                      <div className="flex items-center gap-2">
                        <code className="flex-1 px-2 py-1 bg-white border border-[var(--color-texto-oscuro)]/15 rounded text-[11px] font-mono break-all select-all">
                          {uidNoAutorizado}
                        </code>
                        <button
                          type="button"
                          onClick={() => copiarTexto(uidNoAutorizado, 'uid')}
                          className="px-2 py-1 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] hover:bg-[var(--color-papel)] rounded text-[11px] font-medium text-[var(--color-texto-oscuro)] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          {copiadoCampo === 'uid' ? (
                            <Check className="w-3 h-3 text-[var(--color-exito)]" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3 h-3" aria-hidden="true" />
                          )}
                          {copiadoCampo === 'uid' ? t('common.copied') : 'UID'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
            </div>
          )}

          {/* Selector de método de ingreso */}
          <div className="grid grid-cols-2 p-1 rounded-[4px] bg-[var(--color-papel-crema)] border border-[var(--color-texto-oscuro)]/10 text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setMetodoLogin('google');
                setAuthError(null);
                setAuthAviso(null);
              }}
              className={`py-1.5 rounded-[3px] transition-colors ${
                metodoLogin === 'google'
                  ? 'bg-white text-[var(--color-texto-oscuro)] shadow-sm'
                  : 'text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]'
              }`}
            >
              {t('auth.tabGoogle')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMetodoLogin('correo');
                setAuthError(null);
                setAuthAviso(null);
              }}
              className={`py-1.5 rounded-[3px] transition-colors inline-flex items-center justify-center gap-1 ${
                metodoLogin === 'correo'
                  ? 'bg-white text-[var(--color-texto-oscuro)] shadow-sm'
                  : 'text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)]'
              }`}
            >
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              {t('auth.tabEmail')}
            </button>
          </div>

          {metodoLogin === 'google' ? (
            <div className="space-y-3">
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                {t('auth.googleDescPrefix')}
                <strong className="text-[var(--color-texto-oscuro)]">{t('auth.studioCardTitle')}</strong>
                {t('auth.googleDescMid')}
                <strong className="text-[var(--color-texto-oscuro)]">{t('auth.artistCardTitle')}</strong>.
              </p>
              <DinkyMotionButton
                type="button"
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                className="w-full py-2.5 px-4 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                {signingIn ? t('auth.connecting') : t('auth.signInGoogle')}
              </DinkyMotionButton>
            </div>
          ) : (
            <form onSubmit={handleCorreoSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                  {t('common.email')}
                </label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder={t('auth.emailPlaceholder')}
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                />
              </div>
              {modoCorreo !== 'recuperar' && (
                <div>
                  <label className="block text-[11px] font-medium text-[var(--color-texto-oscuro-suave)] mb-1">
                    {t('common.password')}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder={t('auth.passwordPlaceholder')}
                    className="dinky-input-paper w-full px-3 py-2 text-sm"
                  />
                </div>
              )}

              <DinkyMotionButton
                type="submit"
                disabled={signingIn}
                className="w-full py-2.5 px-4 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] disabled:opacity-60"
              >
                {signingIn
                  ? t('auth.processing')
                  : modoCorreo === 'entrar'
                    ? t('auth.signIn')
                    : modoCorreo === 'crear'
                      ? t('auth.createAndVerify')
                      : t('auth.sendResetLink')}
              </DinkyMotionButton>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--color-texto-oscuro-suave)]">
                {modoCorreo === 'entrar' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setModoCorreo('crear')}
                      className="underline hover:text-[var(--color-texto-oscuro)]"
                    >
                      {t('auth.createAccountLink')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setModoCorreo('recuperar')}
                      className="underline hover:text-[var(--color-texto-oscuro)]"
                    >
                      {t('auth.forgotPasswordLink')}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setModoCorreo('entrar')}
                    className="underline hover:text-[var(--color-texto-oscuro)]"
                  >
                    {t('auth.haveAccountLink')}
                  </button>
                )}
              </div>
            </form>
          )}

          <p className="text-[11px] text-center text-[var(--color-texto-oscuro-suave)] pt-2 border-t border-[var(--color-texto-oscuro)]/10 leading-snug">
            {t('auth.clientNote')}
          </p>

          <DinkyMotionButton
            type="button"
            onClick={onVolverPublico}
            className="w-full py-2.5 px-4 border border-[var(--color-texto-oscuro)]/20 bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] hover:bg-[var(--color-papel)] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            {t('common.backToPublic')}
          </DinkyMotionButton>
        </motion.div>
      </div>
    );
  }

  return <>{children(user, handleLogout, artistaActual)}</>;
};
