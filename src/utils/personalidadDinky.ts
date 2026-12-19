export const SALUDOS_BIENVENIDA_DINKY = [
  'Preparando el transfer...',
  'Mezclando tintas...',
  'Alineando las agujas...',
  'Limpiando la mesa...',
  'El estudio está listo.',
] as const;

export const MENSAJES_CARGA_DINKY = [
  'Preparando el transfer...',
  'Mezclando tintas...',
  'Alineando las agujas...',
  'Limpiando la mesa...',
  'Secando la piel...',
  'El mazo está listo.',
] as const;

export const TONO_DINKY = {
  guardado: 'Sellado.',
  errorGenerico: 'Algo no salió. Intenta de nuevo.',
  cargando: 'Preparando el transfer...',
  sinDatos: 'El mazo está vacío.',
  exito: 'Listo.',
} as const;

export function obtenerSaludoBienvenidaAleatorio(): string {
  const idx = Math.floor(Math.random() * SALUDOS_BIENVENIDA_DINKY.length);
  return SALUDOS_BIENVENIDA_DINKY[idx] ?? SALUDOS_BIENVENIDA_DINKY[0];
}

export function obtenerMensajeCargaAleatorio(): string {
  const idx = Math.floor(Math.random() * MENSAJES_CARGA_DINKY.length);
  return MENSAJES_CARGA_DINKY[idx] ?? MENSAJES_CARGA_DINKY[0];
}
