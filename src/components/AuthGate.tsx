import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { ArrowLeft, Check, Copy, ShieldCheck } from 'lucide-react';
import { auth, db, googleProvider, testConnection } from '../firebase';
import { obtenerArtistaPorUid } from '../services/dinkyDb';
import { limpiarTokenGoogleCalendar } from '../services/googleCalendar';
import { type ArtistaSesionActual, STUDIO_OWNER_EMAIL } from '../types/dinky';
import { obtenerMensajeCargaAleatorio } from '../utils/personalidadDinky';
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

export async function resolverPerfilPanel(
  currentUser: User | null,
): Promise<ArtistaSesionActual | null> {
  if (!currentUser || !currentUser.emailVerified) {
    return null;
  }

  const email = (currentUser.email ?? '').trim().toLowerCase();
  const nombreFallback = (currentUser.displayName ?? '').trim();

  if (email === STUDIO_OWNER_EMAIL.toLowerCase()) {
    return {
      uid: currentUser.uid,
      nombre: nombreFallback || 'Dueño',
      correo: email,
      rol: 'Dueño',
      estado: 'Activo',
      esDueno: true,
    };
  }

  try {
    const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
    if (adminSnap.exists()) {
      return {
        uid: currentUser.uid,
        nombre: nombreFallback || 'Dueño',
        correo: email,
        rol: 'Dueño',
        estado: 'Activo',
        esDueno: true,
      };
    }
  } catch {
    // Continuar verificando la colección de artistas
  }

  try {
    const artista = await obtenerArtistaPorUid(currentUser.uid);
    if (artista && artista.Estado === 'Activo') {
      return {
        uid: currentUser.uid,
        nombre: artista.Nombre || nombreFallback || 'Artista',
        correo: artista.Correo || email,
        rol: artista.Rol,
        estado: 'Activo',
        esDueno: artista.Rol === 'Dueño',
      };
    }
  } catch {
    return null;
  }

  return null;
}

export async function verificarIdentidadTatuador(
  currentUser: User | null,
): Promise<boolean> {
  return (await resolverPerfilPanel(currentUser)) !== null;
}

const MENSAJE_CUENTA_NO_AUTORIZADA =
  'Esta cuenta no está autorizada para acceder al panel del estudio. Inicia sesión con una cuenta autorizada.';

export const AuthGate: React.FC<AuthGateProps> = ({
  onVolverPublico,
  children,
}) => {
  const [authReady, setAuthReady] = useState(false);
  const [verificando, setVerificando] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [artistaActual, setArtistaActual] = useState<ArtistaSesionActual | null>(
    null,
  );
  const [autorizado, setAutorizado] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [uidNoAutorizado, setUidNoAutorizado] = useState<string | null>(null);
  const [uidCopiado, setUidCopiado] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const checkSeqRef = useRef(0);
  const onVolverPublicoRef = useRef(onVolverPublico);
  onVolverPublicoRef.current = onVolverPublico;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      const seq = ++checkSeqRef.current;

      if (!currentUser) {
        limpiarTokenGoogleCalendar();
        setUser(null);
        setArtistaActual(null);
        setAutorizado(false);
        setVerificando(false);
        setAuthReady(true);
        return;
      }

      setVerificando(true);
      setAutorizado(false);

      void (async () => {
        const perfil = await resolverPerfilPanel(currentUser);
        if (seq !== checkSeqRef.current) return;

        if (!perfil) {
          limpiarTokenGoogleCalendar();
          const uidRechazado = currentUser.emailVerified ? currentUser.uid : null;
          setUser(null);
          setArtistaActual(null);
          setAutorizado(false);
          setUidNoAutorizado(uidRechazado);
          setUidCopiado(false);
          setAuthError(MENSAJE_CUENTA_NO_AUTORIZADA);
          setVerificando(false);
          setAuthReady(true);
          await signOut(auth).catch(() => {});
          return;
        }

        setUidNoAutorizado(null);
        setUidCopiado(false);
        setUser(currentUser);
        setArtistaActual(perfil);
        setAutorizado(true);
        setAuthError(null);
        setVerificando(false);
        setAuthReady(true);
        void testConnection();
      })();
    });

    return () => {
      checkSeqRef.current += 1;
      unsubscribe();
    };
  }, []);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setUidNoAutorizado(null);
    setUidCopiado(false);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setAuthError(
        'No pudimos iniciar sesión. Verifica que estás usando una cuenta autorizada del estudio.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = useCallback(async () => {
    limpiarTokenGoogleCalendar();
    setAuthError(null);
    setUidNoAutorizado(null);
    setUidCopiado(false);
    setAutorizado(false);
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

  if (!user || !autorizado || !artistaActual) {
    return (
      <div className="min-h-screen dinky-bg-slate flex items-center justify-center p-6">
        <div className="max-w-md w-full dinky-paper-sheet p-8">
          <BinderClip />
          <div className="flex items-center justify-between border-b border-[#181818]/15 pb-5 gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <DinkyLogo className="h-11 w-11 object-contain rounded-[3px] shrink-0" />
              <div className="min-w-0">
                <h1 className="font-display text-2xl font-bold uppercase tracking-[0.16em] text-[#181818] leading-none">
                  DINKY
                </h1>
                <p className="font-script text-lg text-[#7A4A2E] leading-none mt-1">
                  Tatuajes de Autor
                </p>
                <p className="text-xs font-heading uppercase tracking-wider text-[#55534D] mt-2">
                  Panel del Tatuador · Acceso privado
                </p>
              </div>
            </div>
            <ShieldCheck className="w-5 h-5 text-[#9E2A2B] shrink-0" aria-hidden="true" />
          </div>

          <p className="mt-6 text-sm text-[#55534D] leading-relaxed">
            Inicia sesión con tu cuenta autorizada de Google para gestionar
            clientes, registrar sesiones del ritual de cartas y emitir Cédulas de
            Autor.
          </p>

          {authError && (
            <div className="mt-4 p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B] space-y-2.5">
              <p>{authError}</p>
              {uidNoAutorizado && (
                <div className="pt-2 border-t border-[#FECACA] space-y-1.5 text-[#181818]">
                  <p className="text-[11px] text-[#55534D]">
                    Si formas parte del equipo y aún no estás registrado, comparte este UID de acceso con el dueño del estudio:
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 px-2 py-1 bg-white border border-[#181818]/15 rounded text-[11px] font-mono break-all select-all">
                      {uidNoAutorizado}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard
                          ?.writeText(uidNoAutorizado)
                          .then(() => setUidCopiado(true))
                          .catch(() => {});
                      }}
                      className="px-2.5 py-1 border border-[#181818]/20 bg-[#F4F1EA] hover:bg-[#E6DEC8] rounded text-[11px] font-medium text-[#181818] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      {uidCopiado ? (
                        <>
                          <Check className="w-3 h-3 text-[#166534]" aria-hidden="true" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" aria-hidden="true" />
                          Copiar
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <DinkyMotionButton
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="mt-6 w-full py-2.5 px-4 bg-[#181818] text-[#F5F5F3] text-sm font-medium rounded-[4px] hover:bg-[#232629] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
          >
            {signingIn ? 'Conectando...' : 'Iniciar sesión con Google'}
          </DinkyMotionButton>

          <DinkyMotionButton
            type="button"
            onClick={onVolverPublico}
            className="mt-4 w-full py-2.5 px-4 border border-[#181818]/20 bg-[#F4F1EA] text-xs font-medium text-[#181818] hover:bg-[#E6DEC8] rounded-[4px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Volver al portal público
          </DinkyMotionButton>
        </div>
      </div>
    );
  }

  return <>{children(user, handleLogout, artistaActual)}</>;
};
