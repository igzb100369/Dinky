import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const GOOGLE_CALENDAR_SCOPES = [
  'https://www.googleapis.com/auth/calendar.events.owned',
] as const;

export function crearGoogleCalendarProvider(
  loginHint?: string | null,
): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  for (const scope of GOOGLE_CALENDAR_SCOPES) {
    provider.addScope(scope);
  }
  const correo = (loginHint ?? '').trim();
  provider.setCustomParameters({
    prompt: 'consent',
    ...(correo ? { login_hint: correo } : {}),
  });
  return provider;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function generarErrorLogId(): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `ERR-${Date.now()}-${rand}`;
}

export async function registrarErrorSilencioso(params: {
  error: unknown;
  contexto: string;
  usuario?: string | null;
  stackExtra?: string;
}): Promise<void> {
  try {
    const rawMsg =
      params.error instanceof Error
        ? params.error.message
        : typeof params.error === 'string'
          ? params.error
          : JSON.stringify(params.error) || 'Error desconocido';

    const mensaje = (rawMsg || 'Error desconocido').trim().slice(0, 1000) || 'Error desconocido';
    const contexto =
      (params.contexto || 'Aplicación').trim().slice(0, 240) || 'Aplicación';
    const usuario =
      (params.usuario ?? auth.currentUser?.email ?? 'público')
        .trim()
        .slice(0, 180) || 'público';

    const rawStack =
      params.stackExtra ||
      (params.error instanceof Error ? params.error.stack : '') ||
      '';
    const stack = rawStack.trim().slice(0, 4000);

    const id = generarErrorLogId();
    await setDoc(doc(db, 'errores', id), {
      Timestamp: serverTimestamp(),
      Mensaje: mensaje,
      Contexto: contexto,
      Usuario: usuario,
      ...(stack ? { Stack: stack } : {}),
    });
  } catch {
    // Registro silencioso: nunca interrumpe el flujo ni genera recursión.
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  if (!path || !path.startsWith('errores')) {
    void registrarErrorSilencioso({
      error,
      contexto: `Firestore ${operationType}: ${path ?? 'desconocido'}`,
      usuario: auth.currentUser?.email ?? 'público',
    });
  }
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Por favor verifica la configuración de Firebase.');
    }
  }
}
