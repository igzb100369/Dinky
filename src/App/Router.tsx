import type { TranslationKey } from '../i18n';

export type NivelApp = 'publico' | 'tatuador' | 'privacidad' | 'terminos' | 'faq';
export type VistaTatuador =
  | 'hoy'
  | 'agenda'
  | 'recordatorios'
  | 'clientes'
  | 'recurrentes'
  | 'sesiones'
  | 'seguimiento'
  | 'finanzas'
  | 'inventario'
  | 'diagnostico'
  | 'integraciones'
  | 'estadisticas'
  | 'consultas'
  | 'perfil'
  | 'artistas'
  | 'manual'
  | 'backup'
  | 'errores';

export const VISTAS_SOLO_DUENO = new Set<VistaTatuador>([
  'perfil',
  'estadisticas',
  'consultas',
  'artistas',
  'backup',
  'errores',
]);

export const MODO_SIMPLIFICADO_STORAGE_KEY = 'dinky_modo_simplificado_v1';

export const ORDEN_MODO_SIMPLIFICADO: VistaTatuador[] = [
  'hoy',
  'clientes',
  'sesiones',
  'inventario',
  'finanzas',
  'perfil',
];

export const IDS_MODO_SIMPLIFICADO = new Set<VistaTatuador>(ORDEN_MODO_SIMPLIFICADO);

export const VIEW_TITLE_KEYS: Record<VistaTatuador, TranslationKey> = {
  hoy: 'viewTitle.hoy',
  agenda: 'viewTitle.agenda',
  recordatorios: 'viewTitle.recordatorios',
  clientes: 'viewTitle.clientes',
  recurrentes: 'viewTitle.recurrentes',
  sesiones: 'viewTitle.sesiones',
  seguimiento: 'viewTitle.seguimiento',
  finanzas: 'viewTitle.finanzas',
  inventario: 'viewTitle.inventario',
  diagnostico: 'viewTitle.diagnostico',
  integraciones: 'viewTitle.integraciones',
  estadisticas: 'viewTitle.estadisticas',
  consultas: 'viewTitle.consultas',
  perfil: 'viewTitle.perfil',
  artistas: 'viewTitle.artistas',
  manual: 'viewTitle.manual',
  backup: 'viewTitle.backup',
  errores: 'viewTitle.errores',
};


export function leerNivelDesdeHash(invitado: boolean): NivelApp {
  if (typeof window === 'undefined') return 'publico';
  const hash = window.location.hash;
  if (hash === '#privacidad') return 'privacidad';
  if (hash === '#terminos') return 'terminos';
  if (hash === '#faq') return 'faq';
  if (invitado) return 'publico';
  return hash === '#tatuador' ? 'tatuador' : 'publico';
}
