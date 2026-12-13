import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { auth, db, googleProvider, testConnection } from '../firebase';
import { STUDIO_OWNER_EMAIL } from '../types/dinky';

interface AuthGateProps {
  onVolverPublico: () => void;
  children: (user: User, onLogout: () => Promise<void>) => React.ReactNode;
}

export async function verificarIdentidadTatuador(
  currentUser: User | null,
): Promise<boolean> {
  if (!currentUser || !currentUser.emailVerified) {
    return false;
  }

  const email = (currentUser.email ?? '').trim().toLowerCase();
  if (email === STUDIO_OWNER_EMAIL.toLowerCase()) {
    return true;
  }

  try {
    const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

const MENSAJE_CUENTA_NO_AUTORIZADA =
  'Esta cuenta no está autorizada para acceder al panel del estudio. Inicia sesión con la cuenta del tatuador.';

export const AuthGate: React.FC<AuthGateProps> = ({
  onVolverPublico,
  children,
}) => {
  const [authReady, setAuthReady] = useState(false);
  const [verificando, setVerificando] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [autorizado, setAutorizado] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const checkSeqRef = useRef(0);
  const onVolverPublicoRef = useRef(onVolverPublico);
  onVolverPublicoRef.current = onVolverPublico;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      const seq = ++checkSeqRef.current;

      if (!currentUser) {
        setUser(null);
        setAutorizado(false);
        setVerificando(false);
        setAuthReady(true);
        return;
      }

      setVerificando(true);
      setAutorizado(false);

      void (async () => {
        const esAutorizado = await verificarIdentidadTatuador(currentUser);
        if (seq !== checkSeqRef.current) return;

        if (!esAutorizado) {
          setUser(null);
          setAutorizado(false);
          setAuthError(MENSAJE_CUENTA_NO_AUTORIZADA);
          setVerificando(false);
          setAuthReady(true);
          await signOut(auth).catch(() => {});
          return;
        }

        setUser(currentUser);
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
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setAuthError(
        'No pudimos iniciar sesión. Verifica que estás usando la cuenta autorizada del estudio.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = useCallback(async () => {
    setAuthError(null);
    setAutorizado(false);
    setUser(null);
    await signOut(auth);
    onVolverPublicoRef.current();
  }, []);

  if (!authReady || verificando) {
    return (
      <div className="min-h-screen bg-[#F7F6F3] flex items-center justify-center p-6">
        <div className="text-sm text-[#5C5B57]">Verificando acceso del tatuador...</div>
      </div>
    );
  }

  if (!user || !autorizado) {
    return (
      <div className="min-h-screen bg-[#F7F6F3] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E5E3DD] rounded-xl p-8">
          <div className="flex items-center justify-between border-b border-[#E5E3DD] pb-5">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#141413]">
                DINKY
              </h1>
              <p className="text-sm text-[#5C5B57] mt-1">
                Panel del Tatuador · Acceso privado
              </p>
            </div>
            <ShieldCheck className="w-5 h-5 text-[#9E2A2B]" aria-hidden="true" />
          </div>

          <p className="mt-6 text-sm text-[#5C5B57] leading-relaxed">
            Inicia sesión con tu cuenta autorizada de Google para gestionar
            clientes, registrar sesiones del ritual de cartas y emitir Cédulas de
            Autor.
          </p>

          {authError && (
            <div className="mt-4 p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="mt-6 w-full py-2.5 px-4 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#2B2B29] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
          >
            {signingIn ? 'Conectando...' : 'Iniciar sesión con Google'}
          </button>

          <button
            type="button"
            onClick={onVolverPublico}
            className="mt-4 w-full py-2.5 px-4 border border-[#E5E3DD] text-xs font-medium text-[#141413] hover:bg-[#FAF9F6] rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Volver al formulario público
          </button>
        </div>
      </div>
    );
  }

  return <>{children(user, handleLogout)}</>;
};
