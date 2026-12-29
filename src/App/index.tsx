import React, { Suspense, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { DinkyFooter } from '../components/DinkyFooter';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { LazyViewFallback } from '../components/LazyViewFallback';
import { LegalPagesView } from '../components/LegalPagesView';
import {
  debeMostrarIntroPrimeraVez,
  IntroPrimeraVezOverlay,
} from '../components/IntroPrimeraVezOverlay';
import {
  esUrlEnModoInvitado,
  leerCodigoInvitacionUrl,
} from '../utils/invitacionUrl';
import { obtenerPerfilEstudio } from '../services/dinkyDb';
import {
  PERFIL_ESTUDIO_INICIAL,
  type PerfilEstudio,
} from '../types/dinky';
import { AuthGate } from './AuthGate';
import { PanelTatuador } from './PanelTatuador';
import { type NivelApp } from './Router';

const FormularioPublicoView = React.lazy(() =>
  import('../components/FormularioPublicoView').then((m) => ({
    default: m.FormularioPublicoView,
  })),
);

const FaqPublicoView = React.lazy(() =>
  import('../components/FaqPublicoView').then((m) => ({
    default: m.FaqPublicoView,
  })),
);

export default function App() {
  const [invitacionCodigo, setInvitacionCodigo] = useState<string>(() =>
    leerCodigoInvitacionUrl(),
  );
  const [modoInvitado, setModoInvitado] = useState<boolean>(() =>
    esUrlEnModoInvitado(),
  );
  const leerNivelDesdeHash = (invitado: boolean): NivelApp => {
    const hash = window.location.hash;
    if (hash === '#privacidad') return 'privacidad';
    if (hash === '#terminos') return 'terminos';
    if (hash === '#faq') return 'faq';
    if (invitado) return 'publico';
    return hash === '#tatuador' ? 'tatuador' : 'publico';
  };

  const [nivel, setNivel] = useState<NivelApp>(() =>
    leerNivelDesdeHash(esUrlEnModoInvitado()),
  );
  const [perfilFooter, setPerfilFooter] = useState<PerfilEstudio>(
    PERFIL_ESTUDIO_INICIAL,
  );
  const nivelAnteriorRef = useRef<'publico' | 'tatuador'>('publico');

  useEffect(() => {
    let cancelado = false;
    void obtenerPerfilEstudio()
      .then((perfil) => {
        if (!cancelado) setPerfilFooter(perfil);
      })
      .catch(() => {
        // Mantener valores por defecto si aún no hay conexión
      });
    return () => {
      cancelado = true;
    };
  }, []);

  useEffect(() => {
    const sincronizarUrl = () => {
      const invitado = esUrlEnModoInvitado();
      const codigo = leerCodigoInvitacionUrl();
      setModoInvitado(invitado);
      setInvitacionCodigo(codigo);
      if (invitado && window.location.hash === '#tatuador') {
        window.history.replaceState(
          {},
          '',
          `${window.location.pathname}${window.location.search}`,
        );
        setNivel('publico');
        return;
      }
      setNivel(leerNivelDesdeHash(invitado));
    };
    sincronizarUrl();
    window.addEventListener('hashchange', sincronizarUrl);
    window.addEventListener('popstate', sincronizarUrl);
    return () => {
      window.removeEventListener('hashchange', sincronizarUrl);
      window.removeEventListener('popstate', sincronizarUrl);
    };
  }, []);

  const irATatuador = () => {
    if (modoInvitado) return;
    nivelAnteriorRef.current = 'tatuador';
    window.location.hash = '#tatuador';
    setNivel('tatuador');
  };

  const irAPublico = () => {
    nivelAnteriorRef.current = 'publico';
    window.location.hash = '';
    setNivel('publico');
  };

  const irAFaq = () => {
    window.location.hash = '#faq';
    setNivel('faq');
  };

  const irALegal = (tipo: 'privacidad' | 'terminos') => {
    if (nivel === 'publico' || nivel === 'tatuador') {
      nivelAnteriorRef.current = nivel;
    }
    window.location.hash = `#${tipo}`;
    setNivel(tipo);
  };

  const volverDeLegal = () => {
    if (nivelAnteriorRef.current === 'tatuador' && !modoInvitado) {
      irATatuador();
    } else {
      irAPublico();
    }
  };

  const [mostrarIntroInicial, setMostrarIntroInicial] = useState<boolean>(
    () =>
      !esUrlEnModoInvitado() &&
      window.location.hash !== '#privacidad' &&
      window.location.hash !== '#terminos' &&
      window.location.hash !== '#faq' &&
      debeMostrarIntroPrimeraVez(),
  );

  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <AnimatePresence>
          {mostrarIntroInicial &&
            !modoInvitado &&
            nivel !== 'privacidad' &&
            nivel !== 'terminos' &&
            nivel !== 'faq' && (
              <IntroPrimeraVezOverlay
                key="dinky-intro-primera-vez"
                onEntrar={() => setMostrarIntroInicial(false)}
                onIrATatuador={() => {
                  setMostrarIntroInicial(false);
                  irATatuador();
                }}
              />
            )}
        </AnimatePresence>

        <div className="min-h-[100dvh] flex flex-col">
          <div className="flex-1 flex flex-col">
            {nivel === 'privacidad' || nivel === 'terminos' ? (
              <LegalPagesView
                tipo={nivel}
                onVolver={volverDeLegal}
                onCambiarTipo={irALegal}
              />
            ) : nivel === 'faq' ? (
              <Suspense
                fallback={
                  <LazyViewFallback
                    variant="page"
                    labelKey="faq.loading"
                  />
                }
              >
                <FaqPublicoView
                  onVolverInicio={irAPublico}
                  onIrAAccesoTatuador={irATatuador}
                  ocultarAccesoTatuador={modoInvitado}
                />
              </Suspense>
            ) : nivel === 'publico' || modoInvitado ? (
              <Suspense
                fallback={
                  <LazyViewFallback
                    variant="page"
                    labelKey="lazy.loadingForm"
                  />
                }
              >
                <FormularioPublicoView
                  onIrAAccesoTatuador={irATatuador}
                  onIrAFaq={irAFaq}
                  invitacionCodigoInicial={invitacionCodigo}
                  esModoInvitado={modoInvitado}
                />
              </Suspense>
            ) : (
              <AuthGate onVolverPublico={irAPublico}>
                {(user, onLogout, artistaActual) => (
                  <PanelTatuador
                    userEmail={user.email ?? 'Tatuador'}
                    artistaInicial={artistaActual}
                    onLogout={onLogout}
                    onVerFormularioPublico={irAPublico}
                    onPerfilActualizado={setPerfilFooter}
                  />
                )}
              </AuthGate>
            )}
          </div>

          <DinkyFooter
            onAbrirPrivacidad={() => irALegal('privacidad')}
            onAbrirTerminos={() => irALegal('terminos')}
            conSidebarDesktop={nivel === 'tatuador' && !modoInvitado}
            perfilEstudio={perfilFooter}
          />
        </div>
      </ErrorBoundary>
    </MotionConfig>
  );
}

