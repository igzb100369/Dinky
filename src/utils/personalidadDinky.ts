import { BRAND_CONFIG } from '../config/marca';
import { getCurrentLocale, getLoadingMessages, getWelcomeGreetings } from '../i18n';

export const SALUDOS_BIENVENIDA_DINKY = BRAND_CONFIG.bienvenida.saludos;

export const MENSAJES_CARGA_DINKY = BRAND_CONFIG.bienvenida.mensajesCarga;

export const TONO_DINKY = BRAND_CONFIG.bienvenida.tono;

export function obtenerSaludoBienvenidaAleatorio(): string {
  const lista = getWelcomeGreetings(getCurrentLocale());
  const idx = Math.floor(Math.random() * lista.length);
  return lista[idx] ?? lista[0];
}

export function obtenerMensajeCargaAleatorio(): string {
  const lista = getLoadingMessages(getCurrentLocale());
  const idx = Math.floor(Math.random() * lista.length);
  return lista[idx] ?? lista[0];
}
