import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  HardDriveDownload,
  Info,
  ShieldCheck,
} from 'lucide-react';
import { exportarBackupCompletoFirestore } from '../services/dinkyDb';
import { type BackupExportResult } from '../types/dinky';
import { BinderClip, DinkyMotionButton, MetalBadge } from './DinkyMotifs';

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

function guardarUltimoBackupLocal(info: UltimoBackupGuardado): void {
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

function limpiarSilencioAvisoBackup(): void {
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

function formatearFechaHora(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-VE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function descargarJsonEnNavegador(
  nombreArchivo: string,
  contenidoJson: string,
): void {
  const blob = new Blob([contenidoJson], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nombreArchivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}

const ETIQUETAS_COLECCIONES: Array<{
  clave: keyof BackupExportResult['conteos'];
  titulo: string;
  descripcion: string;
}> = [
  {
    clave: 'clientes',
    titulo: 'Clientes',
    descripcion: 'Fichas completas, consentimientos y preferencias.',
  },
  {
    clave: 'sesiones',
    titulo: 'Sesiones',
    descripcion: 'Bloques I-V, arquetipos, piezas, pagos y notas.',
  },
  {
    clave: 'correos_unicos',
    titulo: 'Correos únicos',
    descripcion: 'Índice de unicidad por correo vinculado a clientes.',
  },
  {
    clave: 'contadores',
    titulo: 'Contadores',
    descripcion: 'Secuencias CLI-XXXX y SES-XXXX (documento dinky).',
  },
  {
    clave: 'perfil_estudio',
    titulo: 'Perfil del estudio',
    descripcion: 'Datos de contacto, dirección y horarios públicos.',
  },
  {
    clave: 'clientes_recurrentes_publico',
    titulo: 'Clientes recurrentes (proyección)',
    descripcion: 'Proyección con hash para doble validación.',
  },
  {
    clave: 'citas_publicas',
    titulo: 'Citas públicas',
    descripcion: 'Proyección pública usada en "Mi cita".',
  },
  {
    clave: 'sesion_codigos',
    titulo: 'Códigos de sesión',
    descripcion: 'Mapa privado Sesion_ID -> Codigo_cita.',
  },
  {
    clave: 'errores',
    titulo: 'Errores',
    descripcion: 'Registro técnico silencioso de incidencias.',
  },
  {
    clave: 'bloqueos',
    titulo: 'Bloqueos de agenda',
    descripcion: 'Viajes, descansos y bloques horarios reservados.',
  },
  {
    clave: 'artistas',
    titulo: 'Artistas y roles',
    descripcion: 'Cuentas del equipo del estudio y sus permisos.',
  },
  {
    clave: 'logs',
    titulo: 'Historial de cambios',
    descripcion: 'Registro de auditoría de modificaciones en sesiones.',
  },
  {
    clave: 'items',
    titulo: 'Inventario (ítems)',
    descripcion: 'Catálogo de materiales, stock actual, mínimos y precios.',
  },
  {
    clave: 'recetas',
    titulo: 'Recetas por estilo',
    descripcion: 'Materiales base y cantidades necesarias según estilo.',
  },
  {
    clave: 'movimientos',
    titulo: 'Movimientos de inventario',
    descripcion: 'Historial de entradas, salidas y ajustes de stock.',
  },
  {
    clave: 'proveedores',
    titulo: 'Proveedores',
    descripcion: 'Catálogo de proveedores, contactos, teléfonos y correos.',
  },
  {
    clave: 'parametros',
    titulo: 'Parámetros del estudio',
    descripcion: 'Costo por hora, margen, moneda base, tasa BCV y duración estándar (dinky).',
  },
];

interface BackupViewProps {
  autoExportar?: boolean;
  onAutoExportarConsumido?: () => void;
  onBackupCompletado?: () => void;
}

export const BackupView: React.FC<BackupViewProps> = ({
  autoExportar = false,
  onAutoExportarConsumido,
  onBackupCompletado,
}) => {
  const [exportando, setExportando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ultimoExport, setUltimoExport] = useState<UltimoBackupGuardado | null>(
    () => leerUltimoBackupLocal(),
  );
  const [descargaReciente, setDescargaReciente] = useState<string | null>(null);
  const exportandoRef = useRef(false);
  const autoDisparadoRef = useRef(false);
  const onAutoConsumidoRef = useRef(onAutoExportarConsumido);
  onAutoConsumidoRef.current = onAutoExportarConsumido;
  const onBackupCompletadoRef = useRef(onBackupCompletado);
  onBackupCompletadoRef.current = onBackupCompletado;

  const diasDesdeUltimo = useMemo(() => {
    if (!ultimoExport?.exportadoEn) return null;
    const ms = Date.parse(ultimoExport.exportadoEn);
    if (!Number.isFinite(ms)) return null;
    return Math.floor((Date.now() - ms) / 86_400_000);
  }, [ultimoExport]);

  const handleExportarDatos = useCallback(async () => {
    if (exportandoRef.current) return;
    exportandoRef.current = true;
    setError(null);
    setDescargaReciente(null);
    setExportando(true);
    try {
      const resultado = await exportarBackupCompletoFirestore();
      const jsonFormateado = JSON.stringify(resultado.payload, null, 2);
      descargarJsonEnNavegador(resultado.nombreArchivo, jsonFormateado);

      const registro: UltimoBackupGuardado = {
        exportadoEn: resultado.exportadoEn,
        nombreArchivo: resultado.nombreArchivo,
        conteos: resultado.conteos,
      };
      guardarUltimoBackupLocal(registro);
      limpiarSilencioAvisoBackup();
      setUltimoExport(registro);
      setDescargaReciente(resultado.nombreArchivo);
      onBackupCompletadoRef.current?.();
    } catch (err) {
      let msg = 'No pudimos exportar los datos de Firestore. Intenta de nuevo.';
      if (err instanceof Error) {
        if (err.message.startsWith('{')) {
          try {
            const parsed = JSON.parse(err.message) as { error?: string };
            msg = parsed.error || msg;
          } catch {
            msg = err.message;
          }
        } else {
          msg = err.message;
        }
      }
      setError(msg);
    } finally {
      exportandoRef.current = false;
      setExportando(false);
    }
  }, []);

  useEffect(() => {
    if (!autoExportar) {
      autoDisparadoRef.current = false;
      return;
    }
    if (autoDisparadoRef.current) return;
    autoDisparadoRef.current = true;
    onAutoConsumidoRef.current?.();
    void handleExportarDatos();
  }, [autoExportar, handleExportarDatos]);

  return (
    <section className="dinky-paper-sheet p-6 sm:p-8 space-y-6">
      <BinderClip />

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[#181818]/15 pb-5">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <HardDriveDownload
              className="w-5 h-5 text-[#9E2A2B]"
              aria-hidden="true"
            />
            <h2 className="font-heading text-xl font-semibold uppercase tracking-wide text-[#181818]">
              Respaldo manual de datos
            </h2>
            <MetalBadge label="Spark · Sin Service Account" tono="ok" />
          </div>
          <p className="text-xs text-[#55534D] mt-1.5 leading-relaxed max-w-2xl">
            Exporta una copia completa en formato JSON directamente desde tu sesión autenticada de tatuador usando el SDK cliente de Firestore.
          </p>
        </div>

        <DinkyMotionButton
          type="button"
          disabled={exportando}
          onClick={() => void handleExportarDatos()}
          className="px-5 py-2.5 bg-[#181818] hover:bg-[#2A2C30] text-[#F5F5F3] text-sm font-medium rounded-[4px] disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap self-start"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          {exportando ? 'Exportando datos...' : 'Exportar ahora'}
        </DinkyMotionButton>
      </div>

      <div
        role="note"
        className={`p-4 rounded-[4px] border text-xs leading-relaxed flex items-start gap-3 ${
          !ultimoExport || (diasDesdeUltimo !== null && diasDesdeUltimo >= 7)
            ? 'bg-[#FFFBEB] border-[#F59E0B] text-[#92400E]'
            : 'bg-[#F4F1EA] border-[#181818]/20 text-[#181818]'
        }`}
      >
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#9E2A2B]" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold">
            Este backup es manual. Hazlo cada semana. Guárdalo en un lugar seguro (Google Drive, disco externo, etc.).
          </p>
          {ultimoExport ? (
            <p className="text-[#55534D]">
              Último respaldo en este navegador:{' '}
              <strong className="text-[#181818]">
                {formatearFechaHora(ultimoExport.exportadoEn)}
              </strong>{' '}
              (<span className="font-mono">{ultimoExport.nombreArchivo}</span>)
              {diasDesdeUltimo !== null && diasDesdeUltimo >= 7
                ? ` · Han pasado ${diasDesdeUltimo} días, te recomendamos exportar uno nuevo hoy.`
                : ''}
            </p>
          ) : (
            <p className="text-[#55534D]">
              Aún no registras una descarga en este navegador. Haz clic en <strong>Exportar ahora</strong> para generar tu primer respaldo{' '}
              <span className="font-mono">dinky-backup-YYYY-MM-DD.json</span>.
            </p>
          )}
        </div>
      </div>

      {descargaReciente && (
        <div
          role="status"
          className="p-3.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-[4px] text-xs text-[#166534] flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            Respaldo generado y descargado correctamente:{' '}
            <strong className="font-mono">{descargaReciente}</strong>.
          </span>
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-heading uppercase tracking-wider font-semibold text-[#181818]">
          <Database className="w-4 h-4 text-[#55534D]" aria-hidden="true" />
          <span>Colecciones incluidas en la exportación</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ETIQUETAS_COLECCIONES.map((col) => {
            const total = ultimoExport?.conteos?.[col.clave];
            return (
              <div
                key={col.clave}
                className="dinky-paper-inset p-3.5 border border-[#181818]/15 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#181818]">
                    {col.titulo}
                  </span>
                  {typeof total === 'number' && (
                    <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-white/80 border border-[#181818]/15 text-[#181818] tabular-nums">
                      {total}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#55534D] leading-relaxed">
                  {col.descripcion}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-3 border-t border-[#181818]/15 flex items-start gap-2.5 text-[11px] text-[#55534D] leading-relaxed">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#55534D]" aria-hidden="true" />
        <span>
          El archivo se genera localmente en tu navegador con tu sesión verificada, sin usar credenciales de servidor ni llaves Service Account, y respeta íntegramente las reglas de seguridad de Firestore.
        </span>
      </div>
    </section>
  );
};
