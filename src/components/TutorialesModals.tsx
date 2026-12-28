import React, { useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  HelpCircle,
  Settings,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';

const PASOS_TUTORIAL_SESION = [
  {
    titulo: 'Alertas críticas',
    texto: 'Revisa las alertas críticas en la parte superior.',
    detalle:
      'Verifica alergias, medicamentos, edad, complejidad y presupuesto antes de iniciar la consulta.',
  },
  {
    titulo: 'Ritual completo',
    texto: 'Completa el ritual: bloques I-IV, verbalización, bloques V.',
    detalle:
      'Si el cliente hizo el ritual, registra la verbalización guiada y los campos del bloque V para afinar el diagnóstico.',
  },
  {
    titulo: 'Cédula de Autor',
    texto: 'Revisa la Cédula de Autor.',
    detalle:
      'Comprueba el arquetipo resultante, la consistencia, el estilo recomendado y la frase de autor antes de diseñar.',
  },
  {
    titulo: 'Presupuesto y seña',
    texto: 'Define el presupuesto: monto acordado y seña.',
    detalle:
      'Establece el tipo de monto, valor acordado, abono inicial, moneda y método de pago en el grupo Dinero.',
  },
  {
    titulo: 'Flujo de estados',
    texto:
      'Cambia el estado: Pendiente → Confirmada → En proceso → Finalizada.',
    detalle:
      'Al confirmar se activa la sincronización con Google Calendar y los recordatorios; al cancelar se elimina el evento.',
  },
  {
    titulo: 'Material al finalizar',
    texto: 'Al finalizar, verifica el material descontado.',
    detalle:
      'Ajusta el material usado real de la sesión y confirma los movimientos descontados del inventario.',
  },
] as const;

export const TutorialSesionModal: React.FC<{
  abierto: boolean;
  onCerrar: () => void;
}> = ({ abierto, onCerrar }) => {
  const [indice, setIndice] = useState(0);

  if (!abierto) return null;

  const paso = PASOS_TUTORIAL_SESION[indice];
  const esUltimo = indice === PASOS_TUTORIAL_SESION.length - 1;

  const cerrarYReiniciar = () => {
    setIndice(0);
    onCerrar();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-sesion-titulo"
      className="no-print fixed inset-0 z-50 bg-[var(--color-fondo-oscuro)]/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="dinky-paper-sheet w-full max-w-lg p-6 space-y-5">
        <BinderClip />

        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-heading uppercase tracking-[0.16em] text-[var(--color-acento-secundario)] font-semibold">
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              Tutorial de sesión
            </div>
            <h2
              id="tutorial-sesion-titulo"
              className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
            >
              Paso {indice + 1}: {paso.titulo}
            </h2>
          </div>
          <button
            type="button"
            onClick={cerrarYReiniciar}
            aria-label="Cerrar tutorial"
            className="p-1 text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] rounded"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex gap-1" aria-hidden="true">
          {PASOS_TUTORIAL_SESION.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                i <= indice ? 'bg-[var(--color-acento-secundario)]' : 'bg-[var(--color-texto-oscuro)]/15'
              }`}
            />
          ))}
        </div>

        <div className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-2">
          <p className="text-sm font-semibold text-[var(--color-texto-oscuro)] leading-snug">
            {paso.texto}
          </p>
          <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
            {paso.detalle}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2">
          <DinkyMotionButton
            type="button"
            disabled={indice === 0}
            onClick={() => setIndice((i) => Math.max(0, i - 1))}
            className="px-3.5 py-2 border border-[var(--color-texto-oscuro)]/25 bg-white text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-[var(--color-papel-claro)] disabled:opacity-40 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Anterior
          </DinkyMotionButton>

          <span className="font-mono text-[11px] text-[var(--color-texto-oscuro-suave)] tabular-nums">
            {indice + 1} / {PASOS_TUTORIAL_SESION.length}
          </span>

          {esUltimo ? (
            <DinkyMotionButton
              type="button"
              onClick={cerrarYReiniciar}
              className="px-4 py-2 bg-[var(--color-acento-secundario)] text-[var(--color-texto-claro)] text-xs font-semibold rounded-[4px] hover:bg-[var(--color-acento-secundario-oscuro)]"
            >
              Cerrar
            </DinkyMotionButton>
          ) : (
            <DinkyMotionButton
              type="button"
              onClick={() =>
                setIndice((i) =>
                  Math.min(PASOS_TUTORIAL_SESION.length - 1, i + 1),
                )
              }
              className="px-4 py-2 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)] inline-flex items-center gap-1.5"
            >
              Siguiente
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </DinkyMotionButton>
          )}
        </div>
      </div>
    </div>
  );
};

export const TutorialPanelModal: React.FC<{
  abierto: boolean;
  onCerrar: () => void;
  mostrarArtistas?: boolean;
}> = ({ abierto, onCerrar, mostrarArtistas = true }) => {
  if (!abierto) return null;

  const grupos = [
    {
      id: 'dia-a-dia',
      titulo: 'Día a día',
      icono: <CalendarCheck className="w-4 h-4 text-[var(--color-acento-secundario)] shrink-0" aria-hidden="true" />,
      vistas: 'Hoy, Agenda, Recordatorios',
      descripcion:
        'Consulta tus citas de hoy, organiza horarios y bloqueos en la agenda y responde los recordatorios y campos pendientes.',
    },
    {
      id: 'clientes-y-sesiones',
      titulo: 'Clientes y sesiones',
      icono: <Users className="w-4 h-4 text-[var(--color-acento-secundario)] shrink-0" aria-hidden="true" />,
      vistas: 'Clientes, Sesiones, Clientes recurrentes, Seguimiento',
      descripcion:
        'Administra fichas de clientes, abre el detalle de cada sesión, revisa quienes vuelven y sigue bocetos y curación.',
    },
    {
      id: 'dinero-y-operacion',
      titulo: 'Dinero y operación',
      icono: <Wallet className="w-4 h-4 text-[var(--color-acento-secundario)] shrink-0" aria-hidden="true" />,
      vistas: mostrarArtistas
        ? 'Finanzas, Inventario, Estadísticas, Artistas, Integraciones'
        : 'Finanzas, Inventario, Estadísticas, Integraciones',
      descripcion:
        'Controla pagos y señas, gestiona stock, recetas y desviación de material, consulta métricas y conecta Google Calendar y WhatsApp.',
    },
    {
      id: 'sistema',
      titulo: 'Sistema',
      icono: <Settings className="w-4 h-4 text-[var(--color-acento-secundario)] shrink-0" aria-hidden="true" />,
      vistas: 'Perfil del estudio, Errores, Backup',
      descripcion:
        'Edita los datos públicos del estudio, revisa el registro silencioso de errores y exporta respaldos periódicos.',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-panel-titulo"
      className="no-print fixed inset-0 z-50 bg-[var(--color-fondo-oscuro)]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="dinky-paper-sheet w-full max-w-2xl p-6 space-y-5 my-auto">
        <BinderClip />

        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-heading uppercase tracking-[0.16em] text-[var(--color-acento-secundario)] font-semibold">
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              Guía del panel
            </div>
            <h2
              id="tutorial-panel-titulo"
              className="font-heading text-lg font-semibold uppercase tracking-wide text-[var(--color-texto-oscuro)]"
            >
              Recorrido general de {BRAND_CONFIG.nombreCorto}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar tutorial general"
            className="p-1 text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] rounded"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {grupos.map((g) => (
            <div
              key={g.id}
              className="dinky-paper-inset p-4 rounded-[4px] border border-[var(--color-texto-oscuro)]/15 space-y-1.5"
            >
              <div className="flex items-center gap-2">
                {g.icono}
                <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[var(--color-texto-oscuro)]">
                  {g.titulo}
                </h3>
              </div>
              <p className="text-[11px] font-medium text-[var(--color-acento-secundario)]">
                {g.vistas}
              </p>
              <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed">
                {g.descripcion}
              </p>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-2 border-t border-[var(--color-texto-oscuro)]/15">
          <DinkyMotionButton
            type="button"
            onClick={onCerrar}
            className="px-5 py-2 bg-[var(--color-texto-oscuro)] text-[var(--color-texto-claro)] text-xs font-medium rounded-[4px] hover:bg-[var(--color-superficie-oscura)]"
          >
            Cerrar
          </DinkyMotionButton>
        </div>
      </div>
    </div>
  );
};
