import { auth } from '../firebase';

export interface EstadoSeguridadEstudio {
  configurado: boolean;
  origen: 'env' | 'db' | 'ninguno';
  pinRequeridoEnAcceso: boolean;
  verificadoSesion: boolean;
  actualizadoEn: string | null;
}

// Token de verificación de 2º paso guardado únicamente en memoria (nunca en localStorage).
let tokenSegundoPasoMemoria: { uid: string; token: string } | null = null;

export function limpiarTokenSegundoPaso(): void {
  tokenSegundoPasoMemoria = null;
}

function obtenerTokenActual(): string {
  const uid = auth.currentUser?.uid;
  if (!uid || !tokenSegundoPasoMemoria || tokenSegundoPasoMemoria.uid !== uid) {
    return '';
  }
  return tokenSegundoPasoMemoria.token;
}

function guardarTokenActual(token?: string): void {
  const uid = auth.currentUser?.uid;
  if (!uid || !token) return;
  tokenSegundoPasoMemoria = { uid, token };
}

async function obtenerHeadersAuth(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) throw new Error('Debes iniciar sesión primero.');
  const idToken = await user.getIdToken();
  const token2fa = obtenerTokenActual();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${idToken}`,
    ...(token2fa ? { 'x-studio-2fa-token': token2fa } : {}),
  };
}

export async function consultarEstadoSeguridadEstudio(): Promise<EstadoSeguridadEstudio> {
  const headers = await obtenerHeadersAuth();
  const res = await fetch('/api/seguridad/estado', { headers });
  const data = (await res.json().catch(() => ({}))) as Partial<EstadoSeguridadEstudio> & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'No se pudo consultar la seguridad del estudio.');
  }
  return {
    configurado: Boolean(data.configurado),
    origen:
      data.origen === 'env' || data.origen === 'db' ? data.origen : 'ninguno',
    pinRequeridoEnAcceso: Boolean(data.pinRequeridoEnAcceso),
    verificadoSesion: Boolean(data.verificadoSesion),
    actualizadoEn: data.actualizadoEn ?? null,
  };
}

export async function configurarClaveSeguridadEstudio(params: {
  clave: string;
  claveActual?: string;
  pinRequeridoEnAcceso: boolean;
}): Promise<EstadoSeguridadEstudio & { persistidoFirestore: boolean }> {
  const headers = await obtenerHeadersAuth();
  const res = await fetch('/api/seguridad/configurar', {
    method: 'POST',
    headers,
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    configurado?: boolean;
    origen?: 'env' | 'db' | 'ninguno';
    pinRequeridoEnAcceso?: boolean;
    persistidoFirestore?: boolean;
    tokenSegundoPaso?: string;
    actualizadoEn?: string | null;
  };
  if (!res.ok) {
    throw new Error(data.error || 'No se pudo guardar la clave de seguridad.');
  }
  guardarTokenActual(data.tokenSegundoPaso);
  return {
    configurado: Boolean(data.configurado),
    origen: data.origen === 'env' || data.origen === 'db' ? data.origen : 'db',
    pinRequeridoEnAcceso: Boolean(data.pinRequeridoEnAcceso),
    verificadoSesion: true,
    persistidoFirestore: Boolean(data.persistidoFirestore),
    actualizadoEn: data.actualizadoEn ?? null,
  };
}

export async function verificarClaveSeguridadEstudio(
  clave: string,
): Promise<boolean> {
  const headers = await obtenerHeadersAuth();
  const res = await fetch('/api/seguridad/verificar', {
    method: 'POST',
    headers,
    body: JSON.stringify({ clave }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    ok?: boolean;
    tokenSegundoPaso?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Clave de seguridad incorrecta.');
  }
  guardarTokenActual(data.tokenSegundoPaso);
  return Boolean(data.ok);
}

export async function desactivarSegundoPasoEstudio(
  claveActual: string,
): Promise<void> {
  const headers = await obtenerHeadersAuth();
  const res = await fetch('/api/seguridad/desactivar', {
    method: 'POST',
    headers,
    body: JSON.stringify({ claveActual }),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'No se pudo desactivar el segundo paso.');
  }
  limpiarTokenSegundoPaso();
}
