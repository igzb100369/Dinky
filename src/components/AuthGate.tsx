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
import { DinkyLogo } from './DinkyLogo';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';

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
      return 'Correo o contraseña incorrectos.';
    case 'auth/email-already-in-use':
      return 'Ese correo ya tiene una cuenta registrada. Inicia sesión con tu contraseña o con Google.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'Ingresa un correo electrónico válido.';
    case 'auth/operation-not-allowed':
      return 'El acceso con correo y contraseña aún no está activado en Firebase Authentication. Usa Google o actívalo en la consola.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos seguidos. Espera un momento e intenta de nuevo.';
    case 'auth/popup-closed-by-user':
      return 'Cerraste la ventana de inicio de sesión antes de completar.';
    default:
      return 'No pudimos completar el inicio de sesión. Verifica tus datos o usa tu cuenta de Google autorizada.';
  }
}

export const AuthGate: React.FC<AuthGateProps> = ({
  onVolverPublico,
  children,
}) => {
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
        setAuthError(
          'Tu correo electrónico aún no está verificado. Abre el enlace que enviamos a tu bandeja y pulsa "Ya verifiqué mi correo".',
        );
        setVerificando(false);
        setAuthReady(true);
        return;
      }

      setUsuarioSinVerificar(null);
      if (motivo === 'inactivo') {
        setAuthError(
          'Esta cuenta de equipo está desactivada temporalmente. Contacta al dueño del estudio para reactivarla.',
        );
      } else {
        setAuthError(
          'Este correo aún no está registrado ni autorizado como cuenta del estudio ni como tatuador.',
        );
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
      setAuthError('Ingresa un correo electrónico válido.');
      return;
    }

    setSigningIn(true);
    try {
      if (modoCorreo === 'recuperar') {
        await sendPasswordResetEmail(auth, correo);
        setAuthAviso(
          'Te enviamos un enlace para restablecer tu contraseña. Revisa tu bandeja o spam.',
        );
        return;
      }

      if (passwordInput.length < 6) {
        setAuthError('La contraseña debe tener al menos 6 caracteres.');
        return;
      }

      if (modoCorreo === 'crear') {
        const cred = await createUserWithEmailAndPassword(
          auth,
          correo,
          passwordInput,
        );
        await sendEmailVerification(cred.user);
        setAuthAviso(
          'Cuenta creada. Enviamos un enlace de verificación a tu correo para completar el acceso.',
        );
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
      setAuthAviso('Correo de verificación reenviado. Revisa tu bandeja.');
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
      setAuthError('No pudimos comprobar el estado del correo. Intenta de nuevo.');
      setVerificando(false);
    }
  };

  const handleVerificarPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorPin(null);
    if (!pinInput.trim()) {
      setErrorPin('Ingresa la clave de seguridad del estudio.');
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
        setErrorPin('Clave de seguridad incorrecta.');
      }
    } catch (err) {
      setErrorPin(
        err instanceof Error ? err.message : 'Clave de seguridad incorrecta.',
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
        <div className="text-sm text-[#B8BCC2]">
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
          <div className="flex items-center justify-between border-b border-[#181818]/15 pb-4 gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-[4px] bg-[#9E2A2B]/10 border border-[#9E2A2B]/25 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5 text-[#9E2A2B]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h1 className="font-heading text-lg font-semibold uppercase tracking-wide text-[#181818]">
                  Verificación en 2 pasos
                </h1>
                <p className="text-xs text-[#55534D] truncate">
                  Cuenta del Estudio · {artistaActual.correo}
                </p>
              </div>
            </div>
            <ShieldCheck className="w-5 h-5 text-[#9E2A2B] shrink-0" aria-hidden="true" />
          </div>

          <p className="text-xs sm:text-sm text-[#55534D] leading-relaxed">
            Tu correo está verificado como <strong className="text-[#181818]">Dueño del Estudio</strong>. Ingresa tu clave de seguridad del estudio para abrir el panel principal.
          </p>

          <form onSubmit={handleVerificarPin} className="space-y-4">
            <div>
              <label
                htmlFor="studio-2fa-pin"
                className="block text-xs font-medium text-[#181818] mb-1"
              >
                Clave de seguridad del estudio
              </label>
              <input
                id="studio-2fa-pin"
                type="password"
                autoFocus
                autoComplete="current-password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Ingresa tu clave de segundo paso"
                className="dinky-input-paper w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            {errorPin && (
              <p role="alert" className="p-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
                {errorPin}
              </p>
            )}

            <DinkyMotionButton
              type="submit"
              disabled={verificandoPin}
              className="w-full py-2.5 px-4 bg-[#9E2A2B] hover:bg-[#7F1D1D] text-[#F5F5F3] text-sm font-semibold rounded-[4px] disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              {verificandoPin ? 'Verificando...' : 'Desbloquear cuenta del estudio'}
            </DinkyMotionButton>
          </form>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full py-2 px-4 border border-[#181818]/20 bg-[#F4F1EA] text-xs font-medium text-[#181818] hover:bg-[#E6DEC8] rounded-[4px]"
          >
            Cerrar sesión y cambiar cuenta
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
          <div className="flex items-center justify-between border-b border-[#181818]/15 pb-4 gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <DinkyLogo className="h-14 w-14 shrink-0" />
              <div className="min-w-0">
                <h1 className="font-display text-2xl font-bold uppercase tracking-[0.16em] text-[#181818] leading-none">
                  {BRAND_CONFIG.nombreCorto}
                </h1>
                <p className="font-script text-lg text-[#7A4A2E] leading-none mt-1">
                  {BRAND_CONFIG.subtitulo}
                </p>
                <p className="text-[11px] font-heading uppercase tracking-wider text-[#55534D] mt-1.5">
                  Acceso privado · Estudio y Tatuadores
                </p>
              </div>
            </div>
            <ShieldCheck className="w-5 h-5 text-[#9E2A2B] shrink-0" aria-hidden="true" />
          </div>

          {/* Separación visual clara entre Estudio y Tatuador */}
          <div className="grid grid-cols-2 gap-2.5 text-[11px]">
            <div className="p-2.5 rounded-[4px] bg-[#FAF8F3] border border-[#181818]/15 space-y-1">
              <div className="flex items-center gap-1.5 font-heading font-semibold uppercase tracking-wide text-[#9E2A2B]">
                <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Estudio
              </div>
              <p className="text-[#55534D] leading-snug">
                Correo dueño + 2º paso de seguridad opcional.
              </p>
            </div>
            <div className="p-2.5 rounded-[4px] bg-[#FAF8F3] border border-[#181818]/15 space-y-1">
              <div className="flex items-center gap-1.5 font-heading font-semibold uppercase tracking-wide text-[#181818]">
                <UserIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Tatuador
              </div>
              <p className="text-[#55534D] leading-snug">
                Entra directo a su propia cuenta y agenda aislada.
              </p>
            </div>
          </div>

          {authAviso && (
            <div className="p-3 bg-[#F0FDF4] border border-[#BBF7D0] rounded-[4px] text-xs text-[#166534]">
              {authAviso}
            </div>
          )}

          {authError && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B] space-y-2.5">
              <p>{authError}</p>

              {motivoRechazo === 'correo_no_verificado' && usuarioSinVerificar && (
                <div className="pt-2 border-t border-[#FECACA] flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={reenviandoVerificacion}
                    onClick={() => void handleRefrescarVerificacion()}
                    className="px-2.5 py-1.5 bg-[#181818] text-white rounded text-[11px] font-medium inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3 h-3" aria-hidden="true" />
                    Ya verifiqué mi correo
                  </button>
                  <button
                    type="button"
                    disabled={reenviandoVerificacion}
                    onClick={() => void handleReenviarVerificacion()}
                    className="px-2.5 py-1.5 border border-[#181818]/25 bg-white text-[#181818] rounded text-[11px] font-medium"
                  >
                    {reenviandoVerificacion ? 'Enviando...' : 'Reenviar enlace'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="px-2.5 py-1.5 text-[11px] text-[#55534D] hover:text-[#181818]"
                  >
                    Usar otra cuenta
                  </button>
                </div>
              )}

              {motivoRechazo === 'no_autorizado' &&
                (correoRechazado || uidNoAutorizado) && (
                  <div className="pt-2 border-t border-[#FECACA] space-y-2 text-[#181818]">
                    <p className="text-[11px] text-[#55534D] leading-snug">
                      Si eres tatuador del equipo, envía tu correo al dueño para que lo agregue en <strong className="text-[#181818]">Artistas y roles</strong> (no hace falta crear otra cuenta):
                    </p>
                    {correoRechazado && (
                      <div className="flex items-center gap-2">
                        <code className="flex-1 px-2 py-1 bg-white border border-[#181818]/15 rounded text-[11px] font-mono break-all select-all">
                          {correoRechazado}
                        </code>
                        <button
                          type="button"
                          onClick={() => copiarTexto(correoRechazado, 'correo')}
                          className="px-2 py-1 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-[#E6DEC8] rounded text-[11px] font-medium text-[#181818] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          {copiadoCampo === 'correo' ? (
                            <Check className="w-3 h-3 text-[#166534]" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3 h-3" aria-hidden="true" />
                          )}
                          {copiadoCampo === 'correo' ? 'Copiado' : 'Correo'}
                        </button>
                      </div>
                    )}
                    {uidNoAutorizado && (
                      <div className="flex items-center gap-2">
                        <code className="flex-1 px-2 py-1 bg-white border border-[#181818]/15 rounded text-[11px] font-mono break-all select-all">
                          {uidNoAutorizado}
                        </code>
                        <button
                          type="button"
                          onClick={() => copiarTexto(uidNoAutorizado, 'uid')}
                          className="px-2 py-1 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-[#E6DEC8] rounded text-[11px] font-medium text-[#181818] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          {copiadoCampo === 'uid' ? (
                            <Check className="w-3 h-3 text-[#166534]" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3 h-3" aria-hidden="true" />
                          )}
                          {copiadoCampo === 'uid' ? 'Copiado' : 'UID'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
            </div>
          )}

          {/* Selector de método de ingreso */}
          <div className="grid grid-cols-2 p-1 rounded-[4px] bg-[#EFECE3] border border-[#181818]/10 text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setMetodoLogin('google');
                setAuthError(null);
                setAuthAviso(null);
              }}
              className={`py-1.5 rounded-[3px] transition-colors ${
                metodoLogin === 'google'
                  ? 'bg-white text-[#181818] shadow-sm'
                  : 'text-[#55534D] hover:text-[#181818]'
              }`}
            >
              Google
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
                  ? 'bg-white text-[#181818] shadow-sm'
                  : 'text-[#55534D] hover:text-[#181818]'
              }`}
            >
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              Correo y clave
            </button>
          </div>

          {metodoLogin === 'google' ? (
            <div className="space-y-3">
              <p className="text-xs text-[#55534D] leading-relaxed">
                El sistema verifica tu correo en la base de datos y abre automáticamente tu cuenta de <strong className="text-[#181818]">Estudio</strong> o tu cuenta individual de <strong className="text-[#181818]">Tatuador</strong>.
              </p>
              <DinkyMotionButton
                type="button"
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                className="w-full py-2.5 px-4 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                {signingIn ? 'Conectando...' : 'Iniciar sesión con Google'}
              </DinkyMotionButton>
            </div>
          ) : (
            <form onSubmit={handleCorreoSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-[#55534D] mb-1">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="tatuador@correo.com"
                  className="dinky-input-paper w-full px-3 py-2 text-sm"
                />
              </div>
              {modoCorreo !== 'recuperar' && (
                <div>
                  <label className="block text-[11px] font-medium text-[#55534D] mb-1">
                    Contraseña
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="dinky-input-paper w-full px-3 py-2 text-sm"
                  />
                </div>
              )}

              <DinkyMotionButton
                type="submit"
                disabled={signingIn}
                className="w-full py-2.5 px-4 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] disabled:opacity-60"
              >
                {signingIn
                  ? 'Procesando...'
                  : modoCorreo === 'entrar'
                    ? 'Ingresar'
                    : modoCorreo === 'crear'
                      ? 'Crear y verificar correo'
                      : 'Enviar enlace de recuperación'}
              </DinkyMotionButton>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#55534D]">
                {modoCorreo === 'entrar' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setModoCorreo('crear')}
                      className="underline hover:text-[#181818]"
                    >
                      Crear cuenta con correo
                    </button>
                    <button
                      type="button"
                      onClick={() => setModoCorreo('recuperar')}
                      className="underline hover:text-[#181818]"
                    >
                      Olvidé mi contraseña
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setModoCorreo('entrar')}
                    className="underline hover:text-[#181818]"
                  >
                    Ya tengo cuenta · Ingresar
                  </button>
                )}
              </div>
            </form>
          )}

          <p className="text-[11px] text-center text-[#55534D] pt-2 border-t border-[#181818]/10 leading-snug">
            ¿Eres cliente? No necesitas iniciar sesión aquí: usa el enlace de invitación que te envió tu tatuador.
          </p>

          <DinkyMotionButton
            type="button"
            onClick={onVolverPublico}
            className="w-full py-2.5 px-4 border border-[#181818]/20 bg-[#F4F1EA] text-xs font-medium text-[#181818] hover:bg-[#E6DEC8] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Volver al portal público
          </DinkyMotionButton>
        </motion.div>
      </div>
    );
  }

  return <>{children(user, handleLogout, artistaActual)}</>;
};
