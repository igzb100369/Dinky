import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { createRoot } from 'react-dom/client';
import App from './App/index';
import { aplicarTemaMarcaEnDocumento } from './config/marca';
import { LanguageProvider } from './i18n';
import './index.css';

aplicarTemaMarcaEnDocumento();

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
);

if (Capacitor.isNativePlatform()) {
  window.requestAnimationFrame(() => {
    void SplashScreen.hide({ fadeOutDuration: 300 }).catch(() => {
      // Ignorar si el splash ya fue ocultado por la configuración automática
    });
  });
}
