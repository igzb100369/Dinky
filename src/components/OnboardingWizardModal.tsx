import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  User,
} from 'lucide-react';
import {
  reproducirEfecto,
  reproducirNotificacionSonora,
} from '../utils/audioRitual';
import {
  guardarParametrosEstudio,
  guardarPerfilEstudio,
} from '../services/dinkyDb';
import {
  DIAS_SEMANA_CORTOS,
  type ModoSistema,
  PARAMETROS_ESTUDIO_INICIAL,
  type ParametrosEstudio,
  type PerfilEstudio,
} from '../types/dinky';
import { BRAND_CONFIG } from '../config/marca';
import {
  obtenerSaludoBienvenidaAleatorio,
  TONO_DINKY,
} from '../utils/personalidadDinky';
import {
  CODIGO_PAIS_POR_DEFECTO,
  formatearTelefono,
  validarTelefonoOpcional,
} from '../utils/telefono';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';
import {
  formatearHorarioDesdeSeleccion,
  parsearHorarioTexto,
} from './HorarioSelectorGrid';
import { RelojVisualCompacto } from './RelojVisualCompacto';
import { TelefonoInput } from './TelefonoInput';

interface OnboardingWizardModalProps {
  perfilActual: PerfilEstudio;
  parametrosActuales: ParametrosEstudio | null;
  correoDefecto: string;
  onCompletado: (res: {
    parametros: ParametrosEstudio;
    perfil: PerfilEstudio;
  }) => void;
}

export const OnboardingWizardModal: React.FC<OnboardingWizardModalProps> = ({
  perfilActual,
  parametrosActuales,
  correoDefecto,
  onCompletado,
}) => {
  const reducedMotion = useReducedMotion();
  const [paso, setPaso] = useState<0 | 1 | 2 | 3>(0);
  const [saludoBienvenida] = useState<string>(() =>
    obtenerSaludoBienvenidaAleatorio(),
  );
  const [modo, setModo] = useState<ModoSistema>(
    parametrosActuales?.Modo_sistema ?? 'independiente',
  );
  const [nombreEstudio, setNombreEstudio] = useState<string>(
    parametrosActuales?.Nombre_estudio ?? BRAND_CONFIG.nombreEstudio,
  );
  const [cantidadArtistas, setCantidadArtistas] = useState<string>(
    parametrosActuales?.Cantidad_artistas
      ? String(parametrosActuales.Cantidad_artistas)
      : '2',
  );
  const [nombreTatuador, setNombreTatuador] = useState<string>(
    perfilActual.nombreTatuador || BRAND_CONFIG.nombreCorto,
  );
  const [telefono, setTelefono] = useState<string>(perfilActual.telefono || '');
  const [correo, setCorreo] = useState<string>(
    perfilActual.correo || correoDefecto || '',
  );
  const [instagram, setInstagram] = useState<string>(
    perfilActual.instagram || '',
  );
  const [whatsapp, setWhatsapp] = useState<string>(perfilActual.whatsapp || '');
  const [direccion, setDireccion] = useState<string>(
    perfilActual.direccion || '',
  );
  const [horarios, setHorarios] = useState<string>(perfilActual.horarios || '');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const codigoPais = parametrosActuales?.Codigo_pais ?? CODIGO_PAIS_POR_DEFECTO;

  const validarPaso2 = (): string | null => {
    if (!nombreTatuador.trim()) {
      return modo === 'independiente'
        ? 'Indica el nombre del tatuador.'
        : 'Indica el nombre del dueño o responsable.';
    }
    if (modo === 'estudio') {
      if (!nombreEstudio.trim()) {
        return 'Indica el nombre del estudio.';
      }
      const cant = Number(cantidadArtistas);
      if (!Number.isInteger(cant) || cant < 1 || cant > 100) {
        return 'Indica una cantidad válida de artistas (entre 1 y 100).';
      }
    }
    const telCheck = validarTelefonoOpcional(telefono, codigoPais);
    if (!telCheck.valido) {
      return telCheck.error ?? 'Número de teléfono inválido.';
    }
    const waCheck = validarTelefonoOpcional(whatsapp, codigoPais);
    if (!waCheck.valido) {
      return waCheck.error ?? 'Número de WhatsApp inválido.';
    }
    return null;
  };

  const avanzarPaso = () => {
    setError(null);
    if (paso === 1) {
      setPaso(2);
      return;
    }
    if (paso === 2) {
      const msg = validarPaso2();
      if (msg) {
        setError(msg);
        return;
      }
      setPaso(3);
    }
  };

  const handleGuardar = async () => {
    const msg = validarPaso2();
    if (msg) {
      setError(msg);
      setPaso(2);
      return;
    }
    setGuardando(true);
    setError(null);
    try {
      const base = parametrosActuales ?? PARAMETROS_ESTUDIO_INICIAL;
      const cantNum =
        modo === 'estudio'
          ? Math.max(1, Math.min(100, Math.round(Number(cantidadArtistas) || 2)))
          : 1;

      const telNorm = validarTelefonoOpcional(telefono, codigoPais).valor;
      const waNorm = validarTelefonoOpcional(whatsapp, codigoPais).valor;
      const perfilAGuardar: PerfilEstudio = {
        nombreTatuador: nombreTatuador.trim(),
        telefono: telNorm,
        correo: correo.trim(),
        instagram: instagram.trim(),
        whatsapp: waNorm,
        direccion: direccion.trim(),
        horarios: horarios.trim(),
        actualizadoEn: new Date().toISOString(),
      };

      const [paramsGuardados, resPerfil] = await Promise.all([
        guardarParametrosEstudio({
          Costo_hora: base.Costo_hora,
          Margen_seguridad: base.Margen_seguridad,
          Moneda_base: base.Moneda_base,
          Tasa_bcv: base.Tasa_bcv,
          Horas_sesion_estandar: base.Horas_sesion_estandar,
          Notas: base.Notas ?? '',
          Modo_sistema: modo,
          Nombre_estudio: modo === 'estudio' ? nombreEstudio.trim() : '',
          Cantidad_artistas: cantNum,
        }),
        guardarPerfilEstudio(perfilAGuardar),
      ]);

      reproducirNotificacionSonora('agendado', { forzar: true });
      onCompletado({
        parametros: paramsGuardados,
        perfil: resPerfil.perfil,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos guardar la configuración inicial. Intenta de nuevo.',
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-titulo"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reducedMotion ? 0.15 : 0.35 }}
      className="fixed inset-0 z-50 bg-[#141517]/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <motion.div
        initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: reducedMotion ? 0.15 : 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="dinky-paper-sheet w-full max-w-2xl p-6 sm:p-8 space-y-6 my-auto"
      >
        <BinderClip />

        <AnimatePresence mode="wait">
        {paso === 0 ? (
          <motion.div
            key="onboarding-paso-0"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: reducedMotion ? 0.15 : 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="py-6 sm:py-8 text-center space-y-6"
          >
            <span className="inline-block text-[11px] font-heading uppercase tracking-[0.22em] text-[#9E2A2B] font-semibold">
              {BRAND_CONFIG.nombreEstudio}
            </span>
            <h2
              id="onboarding-titulo"
              className="font-heading text-2xl sm:text-3xl font-semibold tracking-wide text-[#181818]"
            >
              {saludoBienvenida}
            </h2>
            <p className="text-sm sm:text-base text-[#55534D] max-w-md mx-auto leading-relaxed">
              {BRAND_CONFIG.bienvenida.saludoInicial}
            </p>
            <div className="pt-2">
              <DinkyMotionButton
                type="button"
                onClick={() => {
                  reproducirEfecto('papyrus-write', { forzar: true });
                  setPaso(1);
                }}
                className="px-6 py-2.5 bg-[#9E2A2B] hover:bg-[#7F1D1D] text-[#F5F5F3] text-sm font-semibold rounded-[4px] inline-flex items-center gap-2 transition-colors"
              >
                Comenzar
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </DinkyMotionButton>
            </div>
          </motion.div>
        ) : (
        <motion.div
          key={`onboarding-paso-${paso}`}
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -12 }}
          transition={{ duration: reducedMotion ? 0.15 : 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-6"
        >
        <div className="space-y-2 border-b border-[#181818]/15 pb-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-heading uppercase tracking-[0.16em] text-[#9E2A2B] font-semibold">
              Configuración inicial
            </span>
            <span className="font-mono text-xs text-[#55534D] tabular-nums">
              Paso {paso} de 3
            </span>
          </div>
          <h2
            id="onboarding-titulo"
            className="font-heading text-xl font-semibold uppercase tracking-wide text-[#181818]"
          >
            {paso === 1
              ? `¿Cómo planeas trabajar con ${BRAND_CONFIG.nombreCorto}?`
              : paso === 2
                ? modo === 'independiente'
                  ? 'Datos del tatuador'
                  : 'Datos del estudio y dueño'
                : 'Resumen de configuración'}
          </h2>
          <div className="flex gap-1.5 pt-1" aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  n <= paso ? 'bg-[#9E2A2B]' : 'bg-[#181818]/15'
                }`}
              />
            ))}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-[4px] bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
          >
            {error}
          </div>
        )}

        {paso === 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                setModo('independiente');
                reproducirEfecto('select', { forzar: true });
              }}
              className={`p-5 rounded-[4px] border-2 text-left transition-all space-y-2.5 hover:-translate-y-0.5 ${
                modo === 'independiente'
                  ? 'border-[#9E2A2B] bg-[#FDF8F6] shadow-sm'
                  : 'border-[#181818]/15 bg-white/70 hover:border-[#181818]/35'
              }`}
            >
              <User
                className={`w-6 h-6 ${
                  modo === 'independiente' ? 'text-[#9E2A2B]' : 'text-[#55534D]'
                }`}
                aria-hidden="true"
              />
              <div className="font-heading text-sm font-semibold uppercase tracking-wide text-[#181818]">
                Soy tatuador independiente
              </div>
              <p className="text-xs text-[#55534D] leading-relaxed">
                Gestiona tus propios clientes, agenda, inventario y sesiones sin mostrar la pestaña de Artistas.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setModo('estudio');
                reproducirEfecto('select', { forzar: true });
              }}
              className={`p-5 rounded-[4px] border-2 text-left transition-all space-y-2.5 hover:-translate-y-0.5 ${
                modo === 'estudio'
                  ? 'border-[#9E2A2B] bg-[#FDF8F6] shadow-sm'
                  : 'border-[#181818]/15 bg-white/70 hover:border-[#181818]/35'
              }`}
            >
              <Building2
                className={`w-6 h-6 ${
                  modo === 'estudio' ? 'text-[#9E2A2B]' : 'text-[#55534D]'
                }`}
                aria-hidden="true"
              />
              <div className="font-heading text-sm font-semibold uppercase tracking-wide text-[#181818]">
                Soy un estudio con varios artistas
              </div>
              <p className="text-xs text-[#55534D] leading-relaxed">
                Activa la pestaña de Artistas para invitar colaboradores, asignar sesiones y controlar roles.
              </p>
            </button>
          </div>
        )}

        {paso === 2 && (
          <div className="space-y-4">
            <p className="dinky-paper-inset px-4 py-3 rounded-[4px] border border-[#181818]/15 text-xs sm:text-sm text-[#181818] italic">
              {modo === 'independiente'
                ? `${BRAND_CONFIG.nombreCorto} se adapta a tu ritmo. Un solo tatuador, un solo estudio, una sola visión.`
                : `${BRAND_CONFIG.nombreCorto} se adapta a tu equipo. Varios artistas, varias agendas, una sola visión.`}
            </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {modo === 'estudio' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#55534D] mb-1">
                    Nombre del estudio *
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={nombreEstudio}
                    onChange={(e) => setNombreEstudio(e.target.value)}
                    placeholder={`Ej. ${BRAND_CONFIG.nombreEstudio}`}
                    className="dinky-input-paper w-full px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#55534D] mb-1">
                    ¿Cuántos artistas? *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={cantidadArtistas}
                    onChange={(e) => setCantidadArtistas(e.target.value)}
                    className="dinky-input-paper w-full px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#55534D] mb-1">
                {modo === 'independiente'
                  ? 'Nombre del tatuador *'
                  : 'Nombre del dueño *'}
              </label>
              <input
                type="text"
                maxLength={120}
                value={nombreTatuador}
                onChange={(e) => setNombreTatuador(e.target.value)}
                className="dinky-input-paper w-full px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#55534D] mb-1">
                Teléfono
              </label>
              <TelefonoInput
                value={telefono}
                codigoPais={codigoPais}
                onChange={setTelefono}
                inputClassName="px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#55534D] mb-1">
                Correo
              </label>
              <input
                type="email"
                maxLength={180}
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                className="dinky-input-paper w-full px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#55534D] mb-1">
                Instagram
              </label>
              <input
                type="text"
                maxLength={120}
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="@tu_estudio"
                className="dinky-input-paper w-full px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#55534D] mb-1">
                WhatsApp
              </label>
              <TelefonoInput
                value={whatsapp}
                codigoPais={codigoPais}
                onChange={setWhatsapp}
                inputClassName="px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#55534D] mb-1">
                Dirección
              </label>
              <input
                type="text"
                maxLength={300}
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                placeholder="Dirección del estudio o espacio privado"
                className="dinky-input-paper w-full px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2 dinky-paper-inset p-3.5 rounded-[4px] border border-[#181818]/15 space-y-3">
              {(() => {
                const parsed = parsearHorarioTexto(horarios);
                const actualizar = (dias: number[], hi: string, hf: string) => {
                  setHorarios(
                    formatearHorarioDesdeSeleccion({
                      dias,
                      horaInicio: hi,
                      horaFin: hf,
                    }),
                  );
                };
                return (
                  <>
                    <RelojVisualCompacto
                      diasActivos={parsed.dias}
                      horaInicio={parsed.horaInicio}
                      horaFin={parsed.horaFin}
                      estadoLaboral="activo"
                      tema="papel"
                      size={74}
                    />
                    <div className="grid grid-cols-7 gap-1">
                      {DIAS_SEMANA_CORTOS.map((dia, idx) => {
                        const on = parsed.dias.includes(idx);
                        return (
                          <button
                            key={dia}
                            type="button"
                            onClick={() => {
                              const nextDias = on
                                ? parsed.dias.filter((d) => d !== idx)
                                : [...parsed.dias, idx].sort((a, b) => a - b);
                              actualizar(nextDias, parsed.horaInicio, parsed.horaFin);
                            }}
                            className={`h-7 rounded-[3px] text-[11px] font-semibold border transition-colors ${
                              on
                                ? 'bg-[#181818] text-[#F4F1EA] border-[#181818]'
                                : 'bg-white text-[#55534D] border-[#181818]/15'
                            }`}
                          >
                            {dia}
                          </button>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block space-y-1 text-[11px] text-[#55534D]">
                        <span>Desde</span>
                        <input
                          type="time"
                          value={parsed.horaInicio}
                          onChange={(e) =>
                            actualizar(parsed.dias, e.target.value, parsed.horaFin)
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-[#181818]/20 rounded-[4px] text-[#181818]"
                        />
                      </label>
                      <label className="block space-y-1 text-[11px] text-[#55534D]">
                        <span>Hasta</span>
                        <input
                          type="time"
                          value={parsed.horaFin}
                          onChange={(e) =>
                            actualizar(parsed.dias, parsed.horaInicio, e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-[#181818]/20 rounded-[4px] text-[#181818]"
                        />
                      </label>
                    </div>
                    <p className="text-[10px] text-[#55534D]">
                      Este reloj único se sincroniza después con tu enlace de invitación y estado laboral desde la vista Hoy.
                    </p>
                  </>
                );
              })()}
            </div>
          </div>
          </div>
        )}

        {paso === 3 && (
          <div className="dinky-paper-inset p-4 rounded-[4px] border border-[#181818]/15 space-y-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2 text-[#166534] font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Revisa tu configuración antes de guardar:</span>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
              <div>
                <dt className="text-[#55534D]">Modo del sistema</dt>
                <dd className="font-semibold text-[#181818]">
                  {modo === 'independiente'
                    ? 'Tatuador independiente (sin pestaña Artistas)'
                    : `Estudio con varios artistas (${cantidadArtistas} artistas)`}
                </dd>
              </div>
              {modo === 'estudio' && (
                <div>
                  <dt className="text-[#55534D]">Nombre del estudio</dt>
                  <dd className="font-semibold text-[#181818]">
                    {nombreEstudio || '—'}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-[#55534D]">
                  {modo === 'independiente' ? 'Tatuador' : 'Dueño'}
                </dt>
                <dd className="font-semibold text-[#181818]">
                  {nombreTatuador || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[#55534D]">Teléfono / WhatsApp</dt>
                <dd className="text-[#181818] font-mono tabular-nums">
                  {formatearTelefono(telefono || whatsapp, codigoPais) || 'Sin registrar'}
                </dd>
              </div>
              <div>
                <dt className="text-[#55534D]">Correo</dt>
                <dd className="text-[#181818]">{correo || 'Sin registrar'}</dd>
              </div>
              <div>
                <dt className="text-[#55534D]">Instagram</dt>
                <dd className="text-[#181818]">{instagram || 'Sin registrar'}</dd>
              </div>
              <div>
                <dt className="text-[#55534D]">Horarios</dt>
                <dd className="text-[#181818]">{horarios || 'Sin registrar'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[#55534D]">Dirección</dt>
                <dd className="text-[#181818]">{direccion || 'Sin registrar'}</dd>
              </div>
            </dl>
            <p className="pt-2 border-t border-[#181818]/10 text-[11px] text-[#55534D] leading-relaxed">
              Tu correo verificado queda asociado como cuenta principal del <strong className="text-[#181818]">Estudio (Dueño)</strong>. Cuando quieras, puedes activar una clave extra de 2º paso en <strong className="text-[#181818]">Perfil del estudio → Seguridad</strong> y pre-autorizar correos de tatuadores en <strong className="text-[#181818]">Artistas y roles</strong>.
            </p>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#181818]/15">
          {paso > 1 ? (
            <DinkyMotionButton
              type="button"
              disabled={guardando}
              onClick={() => {
                setError(null);
                setPaso((p) => (p === 3 ? 2 : 1));
              }}
              className="px-4 py-2 border border-[#181818]/25 bg-white text-xs font-medium text-[#181818] rounded-[4px] hover:bg-[#F4F1EA] disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Anterior
            </DinkyMotionButton>
          ) : (
            <span />
          )}

          {paso < 3 ? (
            <DinkyMotionButton
              type="button"
              onClick={avanzarPaso}
              className="px-5 py-2 bg-[#181818] text-[#F5F5F3] text-xs font-medium rounded-[4px] hover:bg-[#232629] inline-flex items-center gap-1.5"
            >
              Siguiente
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </DinkyMotionButton>
          ) : (
            <DinkyMotionButton
              type="button"
              disabled={guardando}
              onClick={() => void handleGuardar()}
              className="px-5 py-2 bg-[#9E2A2B] text-[#F5F5F3] text-xs font-semibold rounded-[4px] hover:bg-[#7F1D1D] disabled:opacity-60 inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              {guardando ? TONO_DINKY.cargando : 'Guardar configuración'}
            </DinkyMotionButton>
          )}
        </div>
        </motion.div>
        )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
};
