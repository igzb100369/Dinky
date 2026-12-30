import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { auth } from '../firebase';
import { useTranslation } from '../i18n';
import {
  guardarItemInventario,
  subscribeItemsInventario,
} from '../services/dinkyDb';
import {
  type CategoriaItemInventario,
  type Cliente,
  type InventarioItem,
  type Sesion,
  type UnidadInventario,
} from '../types/dinky';
import {
  type AccionClienteAsistente,
  construirAlertasEstudio,
  type ContextoAsistenteEstudio,
  type EstadoFlujoAsistente,
  type RespuestaAsistenteLocal,
} from '../utils/asistenteReglas';
import { leerUltimoBackupLocal } from '../utils/backupLocal';
import { fechaLocalHoyYYYYMMDD } from '../utils/panelOperativo';
import type { VistaTatuador } from '../App/Router';

interface EntradaHistorial {
  id: string;
  comando: string;
  respuesta: string;
  intent: string;
  hora: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface AsistenteVozProps {
  artistaNombre: string;
  clientes: Cliente[];
  sesiones: Sesion[];
  onNavegar: (vista: VistaTatuador) => void;
  onAbrirSesion: (sesionId: string) => void;
}

function normalizarCategoriaInventario(raw: string): CategoriaItemInventario {
  const mapa: Record<string, CategoriaItemInventario> = {
    Agujas: 'Aguja',
    Aguja: 'Aguja',
    Tintas: 'Tinta',
    Tinta: 'Tinta',
    Bioseguridad: 'Bioseguridad',
    Higiene: 'Bioseguridad',
    Diseño: 'Preparación',
    Preparación: 'Preparación',
    Otros: 'Otro',
    Otro: 'Otro',
  };
  return mapa[raw] ?? 'Otro';
}

function normalizarUnidadInventario(raw: string): UnidadInventario {
  const mapa: Record<string, UnidadInventario> = {
    unidad: 'Unidad',
    unidades: 'Unidad',
    Unidad: 'Unidad',
    botella: 'Botella',
    Botella: 'Botella',
    ml: 'ml',
    caja: 'Caja',
    cajas: 'Caja',
    Caja: 'Caja',
    rollo: 'Rollo',
    Rollo: 'Rollo',
    paquete: 'Otro',
    Otro: 'Otro',
  };
  return mapa[raw] ?? 'Unidad';
}

export const AsistenteVoz: React.FC<AsistenteVozProps> = ({
  artistaNombre,
  clientes,
  sesiones,
  onNavegar,
  onAbrirSesion,
}) => {
  const { lang: locale, t } = useTranslation();
  const [abierto, setAbierto] = useState(false);
  const [inventario, setInventario] = useState<InventarioItem[]>([]);
  const [textoInput, setTextoInput] = useState('');
  const [previewVoz, setPreviewVoz] = useState<string | null>(null);
  const [escuchando, setEscuchando] = useState(false);
  const [ttsActivo, setTtsActivo] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [avisoError, setAvisoError] = useState<string | null>(null);
  const [historial, setHistorial] = useState<EntradaHistorial[]>([]);
  const [sugerencias, setSugerencias] = useState<string[]>(() =>
    locale === 'en'
      ? ['Reminders', 'Today’s appointments', 'Inventory', 'Shopping list', 'Next step']
      : ['Recordatorios', 'Citas hoy', 'Inventario', 'Lista de compras', 'Siguiente paso'],
  );
  const [estadoFlujo, setEstadoFlujo] = useState<EstadoFlujoAsistente>({});
  const [restantesMin, setRestantesMin] = useState<number>(30);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const saludoInicialHechoRef = useRef(false);

  // Suscripción local al inventario para mantener el contexto fresco
  useEffect(() => {
    const unsub = subscribeItemsInventario(
      (items) => setInventario(items),
      () => {},
    );
    return () => unsub();
  }, []);

  const SpeechRecognitionCtor = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
  }, []);

  const construirContexto = useCallback((): ContextoAsistenteEstudio => {
    const ultimoBackup = leerUltimoBackupLocal();
    const diasDesdeBackup = ultimoBackup?.exportadoEn
      ? Math.max(
          0,
          Math.floor(
            (Date.now() - Date.parse(ultimoBackup.exportadoEn)) / 86_400_000,
          ),
        )
      : null;
    const clientesMap = new Map<string, string>();
    for (const c of clientes) {
      clientesMap.set(c.ID_cliente, c.Nombre);
      if (c.Correo) clientesMap.set(c.Correo.toLowerCase(), c.Nombre);
    }

    return {
      artistaNombre: artistaNombre || 'Artista',
      hoyIso: fechaLocalHoyYYYYMMDD(),
      diasDesdeBackup:
        diasDesdeBackup !== null && Number.isFinite(diasDesdeBackup)
          ? diasDesdeBackup
          : null,
      consultasPendientes: 0,
      inventario: inventario.slice(0, 150).map((item) => ({
        id: item.ID_item,
        nombre: item.Nombre,
        categoria: item['Categoría'],
        unidad: item.Unidad,
        stockActual: item.Stock_actual,
        stockMinimo: item.Stock_minimo,
      })),
      clientes: clientes.slice(0, 150).map((c) => ({
        id: c.ID_cliente,
        nombre: c.Nombre,
        arquetipo: c.Estilo_deseado || '',
        estiloPreferido: c.Estilo_deseado || '',
      })),
      sesiones: sesiones.slice(0, 150).map((s) => {
        const montoNum = Number(String(s.Monto_acordado ?? '').replace(/[^0-9.]/g, ''));
        return {
          id: s.ID_sesion,
          clienteId: s.Cliente_ID,
          clienteNombre:
            clientesMap.get(s.Cliente_ID) ||
            clientesMap.get((s.Correo_cliente ?? '').toLowerCase()) ||
            s.Correo_cliente ||
            'Cliente',
          fecha: s['Fecha_sesión'] || '',
          hora: s['Hora_sesión'] || '',
          estado: s.Estado || 'Pendiente',
          zona: s.Zona || '',
          arquetipo: s.Arquetipo || '',
          estiloRecomendado: s.Estilo_recomendado || '',
          tamanoRecomendado: s['Tamaño_recomendado'] || '',
          sesionesRecomendadas: s.Sesiones_recomendadas || '',
          presupuestoEstimado: s.Presupuesto_estimado || '',
          consistencia: s.Consistencia || '',
          montoAcordado: Number.isFinite(montoNum) ? montoNum : 0,
          fechaRetoque: s.Fecha_retoque || '',
          pendienteConsulta: Boolean(s.Pendiente_consulta),
          presupuestoCliente: s.Presupuesto_cliente || '',
        };
      }),
    };
  }, [artistaNombre, clientes, sesiones, inventario]);

  const hablar = useCallback(
    (texto: string) => {
      if (!ttsActivo || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(texto.replace(/[•⚠️]/g, ''));
        utter.lang = locale === 'en' ? 'en-US' : 'es-ES';
        utter.rate = 1.02;
        window.speechSynthesis.speak(utter);
      } catch {
        // Silencioso si TTS no está disponible
      }
    },
    [ttsActivo, locale],
  );

  // Saludo contextual automático con recordatorios del día al abrir por primera vez
  useEffect(() => {
    if (!abierto || saludoInicialHechoRef.current) return;
    saludoInicialHechoRef.current = true;
    const ctx = construirContexto();
    const alertas = construirAlertasEstudio(ctx, locale);
    const saludo =
      locale === 'en'
        ? alertas.length > 0
          ? `Good day, ${ctx.artistaNombre}. You have ${alertas.length} alert${alertas.length === 1 ? '' : 's'}:\n${alertas.slice(0, 4).map((a) => `• ${a.mensaje}`).join('\n')}`
          : `Good day, ${ctx.artistaNombre}. Everything looks up to date today.`
        : alertas.length > 0
          ? `Buenos días, ${ctx.artistaNombre}. Tienes ${alertas.length} ${alertas.length === 1 ? 'recordatorio' : 'recordatorios'}:\n${alertas.slice(0, 4).map((a) => `• ${a.mensaje}`).join('\n')}`
          : `Buenos días, ${ctx.artistaNombre}. Todo luce al día hoy.`;
    setHistorial([
      {
        id: `greet-${Date.now()}`,
        comando: locale === 'en' ? 'Daily briefing' : 'Resumen del día',
        respuesta: saludo,
        intent: 'saludo',
        hora: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  }, [abierto, construirContexto, locale]);

  // Limpiar voz/TTS al desmontar
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // noop
      }
    };
  }, []);

  const ejecutarAccionesCliente = useCallback(
    async (acciones: AccionClienteAsistente[]) => {
      for (const acc of acciones) {
        if (acc.type === 'navigate') {
          if (acc.sesionId) {
            onAbrirSesion(acc.sesionId);
          } else if (acc.vista !== 'finanzas' && acc.vista !== 'hoy') {
            onNavegar(acc.vista);
          } else {
            onNavegar(acc.vista);
          }
        } else if (acc.type === 'inventory_add') {
          const buscado = acc.itemNombre.toLowerCase();
          const existente = inventario.find((i) =>
            i.Nombre.toLowerCase().includes(buscado),
          );
          if (existente) {
            await guardarItemInventario(
              {
                Nombre: existente.Nombre,
                Categoría: existente['Categoría'],
                Tipo: existente.Tipo,
                Unidad: existente.Unidad,
                Stock_actual: existente.Stock_actual + acc.cantidad,
                Stock_minimo: existente.Stock_minimo,
                Precio_unitario: existente.Precio_unitario,
                Proveedor_ID: existente.Proveedor_ID,
                Notas: existente.Notas,
              },
              existente.ID_item,
            );
          } else {
            await guardarItemInventario({
              Nombre: acc.itemNombre.charAt(0).toUpperCase() + acc.itemNombre.slice(1),
              Categoría: normalizarCategoriaInventario(acc.categoriaSugerida),
              Tipo: 'Consumible',
              Unidad: normalizarUnidadInventario(acc.unidadSugerida),
              Stock_actual: acc.cantidad,
              Stock_minimo: Math.max(1, Math.min(5, Math.floor(acc.cantidad / 2))),
              Precio_unitario: 0,
            });
          }
        } else if (acc.type === 'inventory_out_of_stock') {
          const buscado = acc.itemNombre.toLowerCase();
          const existente = inventario.find((i) =>
            i.Nombre.toLowerCase().includes(buscado),
          );
          if (existente) {
            await guardarItemInventario(
              {
                Nombre: existente.Nombre,
                Categoría: existente['Categoría'],
                Tipo: existente.Tipo,
                Unidad: existente.Unidad,
                Stock_actual: 0,
                Stock_minimo: Math.max(1, existente.Stock_minimo),
                Precio_unitario: existente.Precio_unitario,
                Proveedor_ID: existente.Proveedor_ID,
                Notas: existente.Notas,
              },
              existente.ID_item,
            );
          }
        }
      }
    },
    [inventario, onNavegar, onAbrirSesion],
  );

  const enviarComando = useCallback(
    async (comandoRaw: string) => {
      const texto = comandoRaw.trim();
      if (!texto || procesando) return;
      setProcesando(true);
      setAvisoError(null);
      setPreviewVoz(null);
      try {
        const token = await auth.currentUser?.getIdToken();
        if (!token) {
          throw new Error(
            locale === 'en' ? 'Sign in required.' : 'Debes iniciar sesión.',
          );
        }
        const resp = await fetch('/api/asistente/comando', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            texto,
            idioma: locale,
            contexto: construirContexto(),
            estadoFlujo,
          }),
        });
        const data = (await resp.json().catch(() => ({}))) as Partial<RespuestaAsistenteLocal> & {
          error?: string;
          restantes?: number;
        };
        if (!resp.ok || !data.respuesta) {
          throw new Error(
            data.error ||
              (locale === 'en'
                ? 'Could not process command.'
                : 'No pudimos procesar el comando.'),
          );
        }

        if (typeof data.restantes === 'number') setRestantesMin(data.restantes);
        if (Array.isArray(data.sugerencias) && data.sugerencias.length > 0) {
          setSugerencias(data.sugerencias);
        }
        setEstadoFlujo(data.siguienteEstadoFlujo ?? {});

        let mensajeFinal = data.respuesta;
        if (Array.isArray(data.accionesCliente) && data.accionesCliente.length > 0) {
          try {
            await ejecutarAccionesCliente(data.accionesCliente);
          } catch (errAcc) {
            mensajeFinal += `\n(${
              errAcc instanceof Error
                ? errAcc.message
                : locale === 'en'
                  ? 'Could not update studio records.'
                  : 'No se pudo actualizar el registro.'
            })`;
          }
        }

        setHistorial((prev) =>
          [
            {
              id: `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              comando: texto,
              respuesta: mensajeFinal,
              intent: data.intent || 'ok',
              hora: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
            },
            ...prev,
          ].slice(0, 10),
        );
        setTextoInput('');
        hablar(mensajeFinal);
      } catch (err) {
        setAvisoError(
          err instanceof Error
            ? err.message
            : locale === 'en'
              ? 'Error sending command.'
              : 'Error al enviar el comando.',
        );
      } finally {
        setProcesando(false);
      }
    },
    [
      procesando,
      locale,
      construirContexto,
      estadoFlujo,
      ejecutarAccionesCliente,
      hablar,
    ],
  );

  const toggleMicrofono = () => {
    setAvisoError(null);
    if (escuchando) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // noop
      }
      setEscuchando(false);
      return;
    }

    if (!SpeechRecognitionCtor) {
      setAvisoError(t('assistant.unsupportedBrowser'));
      return;
    }

    try {
      const rec = new SpeechRecognitionCtor();
      rec.lang = locale === 'en' ? 'en-US' : 'es-ES';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.continuous = false;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript?.trim() || '';
        if (transcript) {
          setPreviewVoz(transcript);
          setTextoInput(transcript);
        }
      };
      rec.onerror = (ev) => {
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          setAvisoError(t('assistant.micDenied'));
        } else if (ev.error !== 'aborted') {
          setAvisoError(
            locale === 'en'
              ? 'Could not capture audio. You can use text mode.'
              : 'No se pudo captar el audio. Puedes usar el modo texto.',
          );
        }
        setEscuchando(false);
      };
      rec.onend = () => setEscuchando(false);
      recognitionRef.current = rec;
      setEscuchando(true);
      rec.start();
    } catch {
      setAvisoError(t('assistant.micDenied'));
      setEscuchando(false);
    }
  };

  return (
    <div className="no-print fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
      {abierto && (
        <section
          role="dialog"
          aria-label={t('assistant.title')}
          className="w-[calc(100vw-2rem)] max-w-sm rounded-[6px] border border-[var(--color-borde)]/50 bg-[var(--color-superficie-oscura)] text-[var(--color-texto-claro)] shadow-[0_18px_40px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden max-h-[75dvh]"
        >
          <header className="px-4 py-3 border-b border-[var(--color-borde)]/35 flex items-center justify-between gap-2 bg-[var(--color-fondo-oscuro)]">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wider text-[var(--color-acento)]">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{t('assistant.title')}</span>
              </div>
              <div className="text-[10px] text-[var(--color-texto-claro-suave)]">
                {t('assistant.subtitle')} ·{' '}
                {t('assistant.rateRemaining', { count: restantesMin })}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const next = !ttsActivo;
                  setTtsActivo(next);
                  if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                  }
                }}
                aria-label={
                  ttsActivo ? t('assistant.ttsDisable') : t('assistant.ttsEnable')
                }
                aria-pressed={ttsActivo}
                className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-[4px] border border-[var(--color-borde)]/35 text-[var(--color-texto-claro-suave)] hover:text-[var(--color-texto-claro)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)]"
              >
                {ttsActivo ? (
                  <Volume2 className="w-4 h-4 text-[var(--color-acento)]" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label={t('assistant.closeLabel')}
                className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-[4px] border border-[var(--color-borde)]/35 text-[var(--color-texto-claro-suave)] hover:text-[var(--color-texto-claro)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 min-h-[180px]">
            <div className="text-[10px] font-heading uppercase tracking-wider text-[var(--color-texto-claro-suave)]">
              {t('assistant.historyTitle')}
            </div>

            {historial.length === 0 ? (
              <p className="text-xs text-[var(--color-texto-claro-suave)]">
                {t('assistant.emptyHistory')}
              </p>
            ) : (
              <ul className="space-y-2.5">
                {historial.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-[4px] border border-[var(--color-borde)]/30 bg-[var(--color-fondo-oscuro)]/80 p-2.5 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--color-acento)] font-semibold">
                      <span className="truncate">{item.comando}</span>
                      <span className="font-mono shrink-0 text-[var(--color-texto-claro-suave)]">
                        {item.hora}
                      </span>
                    </div>
                    <p className="text-[var(--color-texto-claro)] whitespace-pre-line leading-relaxed">
                      {item.respuesta}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex flex-wrap gap-1.5 pt-1">
              {sugerencias.slice(0, 6).map((sug) => (
                <button
                  key={sug}
                  type="button"
                  disabled={procesando}
                  onClick={() => void enviarComando(sug)}
                  className="min-h-[28px] px-2.5 py-1 rounded-[4px] border border-[var(--color-borde)]/40 bg-[var(--color-fondo-oscuro)] hover:border-[var(--color-acento)] text-[11px] text-[var(--color-texto-claro-suave)] hover:text-[var(--color-texto-claro)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)]"
                >
                  {sug}
                </button>
              ))}
            </div>
          </div>

          <footer className="p-3 border-t border-[var(--color-borde)]/35 bg-[var(--color-fondo-oscuro)] space-y-2">
            {avisoError && (
              <div
                role="alert"
                className="p-2 rounded-[4px] bg-[var(--color-error)]/20 border border-[var(--color-error-claro)]/40 text-[11px] text-[var(--color-error-borde)]"
              >
                {avisoError}
              </div>
            )}

            {escuchando && (
              <div className="text-[11px] text-[var(--color-acento)] font-medium animate-pulse">
                {t('assistant.listening')}
              </div>
            )}

            {previewVoz && (
              <div className="text-[10px] text-[var(--color-texto-claro-suave)]">
                {t('assistant.previewLabel')}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void enviarComando(textoInput);
              }}
              className="flex items-center gap-1.5"
            >
              <button
                type="button"
                onClick={toggleMicrofono}
                aria-label={
                  escuchando ? t('assistant.micStop') : t('assistant.micStart')
                }
                aria-pressed={escuchando}
                className={`min-w-[40px] min-h-[40px] rounded-[4px] border flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)] ${
                  escuchando
                    ? 'bg-[var(--color-acento-secundario)] border-[var(--color-acento-secundario)] text-[var(--color-texto-claro)]'
                    : 'bg-[var(--color-superficie-oscura)] border-[var(--color-borde)]/40 text-[var(--color-texto-claro)] hover:border-[var(--color-acento)]'
                }`}
              >
                {escuchando ? (
                  <MicOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Mic className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
              <input
                type="text"
                value={textoInput}
                onChange={(e) => setTextoInput(e.target.value)}
                maxLength={500}
                placeholder={t('assistant.inputPlaceholder')}
                className="flex-1 min-w-0 min-h-[40px] px-3 py-2 rounded-[4px] border border-[var(--color-borde)]/40 bg-[var(--color-superficie-oscura)] text-xs text-[var(--color-texto-claro)] placeholder:text-[var(--color-texto-claro-suave)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-acento)]"
              />
              <button
                type="submit"
                disabled={procesando || !textoInput.trim()}
                aria-label={procesando ? t('assistant.sending') : t('assistant.send')}
                className="min-w-[40px] min-h-[40px] px-3 rounded-[4px] bg-[var(--color-acento)] hover:bg-[var(--color-acento-oscuro)] text-[var(--color-fondo-oscuro)] flex items-center justify-center shrink-0 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-texto-claro)]"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </footer>
        </section>
      )}

      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-label={abierto ? t('assistant.closeLabel') : t('assistant.openLabel')}
        aria-expanded={abierto}
        className="min-w-[48px] min-h-[48px] px-3.5 rounded-full bg-[var(--color-acento)] hover:bg-[var(--color-acento-oscuro)] text-[var(--color-fondo-oscuro)] shadow-[0_10px_24px_rgba(0,0,0,0.4)] inline-flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-texto-claro)]"
      >
        {abierto ? (
          <X className="w-5 h-5" aria-hidden="true" />
        ) : (
          <>
            <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t('assistant.title')}</span>
          </>
        )}
      </button>
    </div>
  );
};
