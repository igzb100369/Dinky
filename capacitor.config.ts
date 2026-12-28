import fs from 'node:fs';
import path from 'node:path';
import type { CapacitorConfig } from '@capacitor/cli';

function leerValorMarca(clave: string, fallback: string): string {
  try {
    const marcaPath = path.resolve(process.cwd(), 'src/config/marca.ts');
    const contenido = fs.readFileSync(marcaPath, 'utf-8');
    const regex = new RegExp(`\\b${clave}\\s*[:=]\\s*['"]([^'"]+)['"]`);
    const match = contenido.match(regex);
    return match?.[1]?.trim() || fallback;
  } catch {
    return fallback;
  }
}

const nombreMarca = leerValorMarca('NOMBRE_CORTO', 'DINKY');
const fondoOscuro = leerValorMarca('fondoOscuro', '#141517');
const slugMarca =
  nombreMarca
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .trim() || 'dinky';

// Valores configurables mediante variables de entorno o heredados de src/config/marca.ts
const appName = process.env.CAP_APP_NAME?.trim() || nombreMarca;
const appId = process.env.CAP_APP_ID?.trim() || `com.${slugMarca}.app`;
const serverUrl = process.env.CAP_SERVER_URL?.trim() || undefined;

const config: CapacitorConfig = {
  appId,
  appName,
  webDir: 'dist',
  backgroundColor: fondoOscuro,
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    backgroundColor: fondoOscuro,
  },
  ...(serverUrl
    ? {
        server: {
          url: serverUrl,
          cleartext: false,
        },
      }
    : {
        server: {
          androidScheme: 'https',
        },
      }),
  plugins: {
    SplashScreen: {
      launchShowDuration: 1800,
      launchAutoHide: true,
      launchFadeOutDuration: 300,
      backgroundColor: fondoOscuro,
      androidSplashResourceName: 'splash_screen',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: false,
      splashImmersive: false,
    },
  },
};

export default config;
