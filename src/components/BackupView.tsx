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
import { formatFechaHora } from '../utils/formatoRegional';
import {
  guardarUltimoBackupLocal,
  leerUltimoBackupLocal,
  limpiarSilencioAvisoBackup,
  type UltimoBackupGuardado,
} from '../utils/backupLocal';
import { useTranslation } from '../i18n';
import { BRAND_CONFIG } from '../config/marca';

function formatearFechaHora(iso: string): string {
  return formatFechaHora(iso, undefined, {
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
  useTranslation();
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

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[var(--color-texto-oscuro)]/15 pb-5">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <HardDriveDownload
              className="w-5 h-5 text-[var(--color-acento-secundario)]"
              aria-hidden="true"
            />
            <h2 className="font-heading text-xl font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]">
              Respaldo manual de datos
            </h2>
            <MetalBadge label="Spark · Sin Service Account" tono="ok" />
          </div>
          <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-1.5 leading-relaxed max-w-2xl">
            Exporta una copia completa en formato JSON directamente desde tu sesión autenticada de tatuador usando el SDK cliente de Firestore.
          </p>
        </div>

        <DinkyMotionButton
          type="button"
          disabled={exportando}
          onClick={() => void handleExportarDatos()}
          className="px-5 py-2.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-texto-claro)] text-sm font-medium rounded-[4px] disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap self-start"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          {exportando ? 'Exportando datos...' : 'Exportar ahora'}
        </DinkyMotionButton>
      </div>

      <div
        role="note"
        className={`p-4 rounded-[4px] border text-xs leading-relaxed flex items-start gap-3 ${
          !ultimoExport || (diasDesdeUltimo !== null && diasDesdeUltimo >= 7)
            ? 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-media)] text-[var(--color-advertencia)]'
            : 'bg-[var(--color-papel-claro)] border-[var(--color-texto-oscuro)]/20 text-[var(--color-texto-oscuro)]'
        }`}
      >
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold">
            Este backup es manual. Hazlo cada semana. Guárdalo en un lugar seguro (Google Drive, disco externo, etc.).
          </p>
          {ultimoExport ? (
            <p className="text-[var(--color-texto-oscuro-suave)]">
              Último respaldo en este navegador:{' '}
              <strong className="text-[var(--color-texto-oscuro)]">
                {formatearFechaHora(ultimoExport.exportadoEn)}
              </strong>{' '}
              (<span className="font-mono">{ultimoExport.nombreArchivo}</span>)
              {diasDesdeUltimo !== null && diasDesdeUltimo >= 7
                ? ` · Han pasado ${diasDesdeUltimo} días, te recomendamos exportar uno nuevo hoy.`
                : ''}
            </p>
          ) : (
            <p className="text-[var(--color-texto-oscuro-suave)]">
              Aún no registras una descarga en este navegador. Haz clic en <strong>Exportar ahora</strong> para generar tu primer respaldo{' '}
              <span className="font-mono">{`${BRAND_CONFIG.slugInvitacion}-backup-YYYY-MM-DD.json`}</span>.
            </p>
          )}
        </div>
      </div>

      {descargaReciente && (
        <div
          role="status"
          className="p-3.5 bg-[var(--color-exito-fondo)] border border-[var(--color-exito-borde)] rounded-[4px] text-xs text-[var(--color-exito)] flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            Respaldo generado y descargado correctamente:{' '}
            <strong className="font-mono">{descargaReciente}</strong>.
          </span>
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]">
          {error}
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
          <Database className="w-4 h-4 text-[var(--color-texto-oscuro-suave)]" aria-hidden="true" />
          <span>Colecciones incluidas en la exportación</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ETIQUETAS_COLECCIONES.map((col) => {
            const total = ultimoExport?.conteos?.[col.clave];
            return (
              <div
                key={col.clave}
                className="dinky-paper-inset p-3.5 border border-[var(--color-texto-oscuro)]/15 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--color-texto-oscuro)]">
                    {col.titulo}
                  </span>
                  {typeof total === 'number' && (
                    <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-white/80 border border-[var(--color-texto-oscuro)]/15 text-[var(--color-texto-oscuro)] tabular-nums">
                      {total}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                  {col.descripcion}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-3 border-t border-[var(--color-texto-oscuro)]/15 flex items-start gap-2.5 text-[11px] text-[var(--color-texto-oscuro-suave)] leading-relaxed">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[var(--color-texto-oscuro-suave)]" aria-hidden="true" />
        <span>
          El archivo se genera localmente en tu navegador con tu sesión verificada, sin usar credenciales de servidor ni llaves Service Account, y respeta íntegramente las reglas de seguridad de Firestore.
        </span>
      </div>
    </section>
  );
};
