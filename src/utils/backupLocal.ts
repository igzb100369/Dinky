import { type BackupExportResult } from '../types/dinky';

export const ULTIMO_BACKUP_STORAGE_KEY = 'dinky_ultimo_backup_manual_v1';
export const BACKUP_AVISO_SILENCIADO_KEY =
  'dinky_backup_aviso_silenciado_hasta_v1';
const SIETE_DIAS_MS = 7 * 86_400_000;

export interface UltimoBackupGuardado {
  exportadoEn: string;
  nombreArchivo: string;
  conteos: BackupExportResult['conteos'];
}

export function leerUltimoBackupLocal(): UltimoBackupGuardado | null {
  try {
    const raw = window.localStorage.getItem(ULTIMO_BACKUP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UltimoBackupGuardado>;
    if (!parsed.exportadoEn || !parsed.nombreArchivo || !parsed.conteos) {
      return null;
    }
    return parsed as UltimoBackupGuardado;
  } catch {
    return null;
  }
}

export function guardarUltimoBackupLocal(info: UltimoBackupGuardado): void {
  try {
    window.localStorage.setItem(
      ULTIMO_BACKUP_STORAGE_KEY,
      JSON.stringify(info),
    );
  } catch {
    // Ignorar error de almacenamiento local
  }
}

export function silenciarAvisoBackupUnaSemana(ahoraMs: number = Date.now()): void {
  try {
    window.localStorage.setItem(
      BACKUP_AVISO_SILENCIADO_KEY,
      String(ahoraMs + SIETE_DIAS_MS),
    );
  } catch {
    // Ignorar error de almacenamiento local
  }
}

export function limpiarSilencioAvisoBackup(): void {
  try {
    window.localStorage.removeItem(BACKUP_AVISO_SILENCIADO_KEY);
  } catch {
    // Ignorar error de almacenamiento local
  }
}

export function debeMostrarAvisoBackupSemanal(
  ahoraMs: number = Date.now(),
): boolean {
  try {
    const rawHasta = window.localStorage.getItem(BACKUP_AVISO_SILENCIADO_KEY);
    if (rawHasta) {
      const hasta = Number(rawHasta);
      if (Number.isFinite(hasta) && hasta > ahoraMs) {
        return false;
      }
    }
  } catch {
    // Ignorar error de lectura local
  }
  const ultimo = leerUltimoBackupLocal();
  if (!ultimo?.exportadoEn) return true;
  const ms = Date.parse(ultimo.exportadoEn);
  if (!Number.isFinite(ms)) return true;
  return ahoraMs - ms > SIETE_DIAS_MS;
}
