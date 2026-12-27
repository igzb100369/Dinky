import { BRAND_CONFIG } from '../config/marca';

export const SALUDOS_BIENVENIDA_DINKY = BRAND_CONFIG.bienvenida.saludos;

export const MENSAJES_CARGA_DINKY = BRAND_CONFIG.bienvenida.mensajesCarga;

export const TONO_DINKY = BRAND_CONFIG.bienvenida.tono;

export function obtenerSaludoBienvenidaAleatorio(): string {
  const idx = Math.floor(Math.random() * SALUDOS_BIENVENIDA_DINKY.length);
  return SALUDOS_BIENVENIDA_DINKY[idx] ?? SALUDOS_BIENVENIDA_DINKY[0];
}

export function obtenerMensajeCargaAleatorio(): string {
  const idx = Math.floor(Math.random() * MENSAJES_CARGA_DINKY.length);
  return MENSAJES_CARGA_DINKY[idx] ?? MENSAJES_CARGA_DINKY[0];
}
