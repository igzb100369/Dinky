import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  Loader2,
  ShieldAlert,
  Sparkles,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { normalizarCorreo } from '../engine/archetypeEngine';
import {
  actualizarSesion,
  crearCliente,
  crearSesion,
} from '../services/dinkyDb';
import type { Artista, Cliente, Sesion } from '../types/dinky';
import {
  extraerIdEnvioDeNotas,
  formatearNotasParaSesionImportada,
  type PaqueteInvitacionDinky,
  parsearPaqueteInvitacion,
} from '../utils/invitacionExport';
import { BinderClip, DinkyMotionButton } from './DinkyMotifs';

interface ImportarInvitacionModalProps {
  abierto: boolean;
  onCerrar: () => void;
  clientes: Cliente[];
  sesiones?: Sesion[];
  artistas?: Artista[];
  artistaActualUid?: string;
  esDueno?: boolean;
  onImportado: (sesion: Sesion, clienteNombre: string, fueClienteNuevo: boolean) => void;
}

export const ImportarInvitacionModal: React.FC<ImportarInvitacionModalProps> = ({
  abierto,
  onCerrar,
  clientes,
  sesiones = [],
  artistas = [],
  artistaActualUid = '',
  esDueno = false,
  onImportado,
}) => {
  const [textoPegado, setTextoPegado] = useState('');
  const [correoManual, setCorreoManual] = useState('');
  const [nombreManual, setNombreManual] = useState('');
  const [importando, setImportando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!abierto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !importando) onCerrar();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [abierto, importando, onCerrar]);

  const resultadoParseo = useMemo(() => {
    if (!textoPegado.trim()) return null;
    return parsearPaqueteInvitacion(textoPegado);
  }, [textoPegado]);

  const paquete: PaqueteInvitacionDinky | null =
    resultadoParseo && resultadoParseo.ok ? resultadoParseo.paquete : null;

  useEffect(() => {
    if (paquete) {
      setCorreoManual(paquete.cliente.correo || '');
      setNombreManual(paquete.cliente.nombre || '');
      setErrorGuardado(null);
    }
  }, [paquete]);

  const correoEfectivo = normalizarCorreo(
    paquete?.cliente.correo || correoManual,
  );
  const nombreEfectivo = (paquete?.cliente.nombre || nombreManual).trim();

  const clienteExistente = useMemo(() => {
    if (!correoEfectivo) return null;
    return (
      clientes.find((c) => normalizarCorreo(c.Correo) === correoEfectivo) ?? null
    );
  }, [clientes, correoEfectivo]);

  const sesionPorActualizar = useMemo(() => {
    const refEnvio = (paquete?.idEnvio || '').trim().toUpperCase();
    if (!refEnvio || !correoEfectivo) return null;
    return (
      sesiones.find(
        (s) =>
          normalizarCorreo(s.Correo_cliente) === correoEfectivo &&
          extraerIdEnvioDeNotas(s.Notas_sesión) === refEnvio,
      ) ?? null
    );
  }, [sesiones, paquete, correoEfectivo]);

  const artistaDestinoInfo = useMemo(() => {
    const idObjetivo = paquete?.invitacion.artistaId || '';
    if (!idObjetivo) return null;
    return artistas.find((a) => a.UID === idObjetivo) ?? null;
  }, [artistas, paquete]);

  const esOtroArtista = Boolean(
    paquete?.invitacion.artistaId &&
      artistaActualUid &&
      paquete.invitacion.artistaId !== artistaActualUid,
  );
  const bloqueadoPorCruce = esOtroArtista && !esDueno;

  const artistaAsignadoUid = useMemo(() => {
    if (paquete?.invitacion.artistaId) {
      return paquete.invitacion.artistaId;
    }
    return artistaActualUid || '';
  }, [paquete, artistaActualUid]);

  if (!abierto) return null;

  const handleArchivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorGuardado(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setTextoPegado(reader.result);
      }
    };
    reader.onerror = () => {
      setErrorGuardado('No pudimos leer el archivo seleccionado.');
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleConfirmarImportacion = async () => {
    if (!paquete || bloqueadoPorCruce) return;
    if (!correoEfectivo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoEfectivo)) {
      setErrorGuardado(
        'Este mensaje no traía correo. Ingresa un correo electrónico válido del cliente para evitar duplicados.',
      );
      return;
    }
    if (!nombreEfectivo) {
      setErrorGuardado('Ingresa el nombre del cliente antes de importar.');
      return;
    }

    setImportando(true);
    setErrorGuardado(null);
    try {
      let clienteId = clienteExistente?.ID_cliente ?? '';
      let clienteNombreFinal = clienteExistente?.Nombre || nombreEfectivo;
      let fueNuevo = false;

      if (!clienteExistente) {
        const edadNum = Number.parseInt(paquete.cliente.edad, 10);
        const edadValida =
          Number.isFinite(edadNum) && edadNum >= 1 && edadNum <= 120
            ? edadNum
            : null;
        const nuevo = await crearCliente({
          Nombre: nombreEfectivo,
          Correo: correoEfectivo,
          Teléfono: paquete.cliente.telefono || '',
          Nro_cedula: '',
          Edad: edadValida,
          Género: '',
          Canal_captacion: paquete.invitacion.codigo
            ? `Invitación ${paquete.invitacion.codigo}`
            : 'WhatsApp / Correo',
          Alergias: paquete.cliente.alergias || '',
          Consentimiento: false,
          Tipo_cliente: 'Nuevo',
          Notas: `Importado desde ${paquete.tipo === 'cita' ? 'solicitud de cita' : 'ritual'} exportado.`,
          Estilo_deseado: paquete.cita.estiloDeseado || '',
          Color_deseado: paquete.cita.colorDeseado || '',
          Nivel_detalle_deseado: paquete.cita.nivelDetalleDeseado || '',
          Imagen_referencia_url: '',
          Ya_tatuado: paquete.cliente.yaTatuado || '',
          Cantidad_tatuajes: paquete.cliente.cantidadTatuajes || '',
          Modificaciones: paquete.cliente.modificaciones || '',
          Estilo_interes: paquete.cliente.estiloInteres || '',
          Estilo_interes_otro: paquete.cliente.estiloInteresOtro || '',
          Tamano_ideal: paquete.cliente.tamanoIdeal || '',
          ...(paquete.invitacion.codigo
            ? { Invitacion_codigo: paquete.invitacion.codigo }
            : {}),
          ...(artistaAsignadoUid
            ? { Artistas_autorizados: [artistaAsignadoUid] }
            : {}),
        });
        clienteId = nuevo.ID_cliente;
        clienteNombreFinal = nuevo.Nombre;
        fueNuevo = true;
      }

      const notasSesion = formatearNotasParaSesionImportada(paquete);
      const fechaSesion =
        paquete.cita.fechaTentativa ||
        sesionPorActualizar?.Fecha_sesión ||
        new Date().toISOString().slice(0, 10);

      let sesionFinal: Sesion;
      if (sesionPorActualizar) {
        sesionFinal = await actualizarSesion(
          {
            ...sesionPorActualizar,
            Fecha_sesión: fechaSesion,
            Bloque_I: paquete.ritual.bloqueI || sesionPorActualizar.Bloque_I,
            Bloque_II: paquete.ritual.bloqueII || sesionPorActualizar.Bloque_II,
            Bloque_III: paquete.ritual.bloqueIII || sesionPorActualizar.Bloque_III,
            Bloque_IV: paquete.ritual.bloqueIV || sesionPorActualizar.Bloque_IV,
            Matiz_III: paquete.ritual.matizIII || sesionPorActualizar.Matiz_III,
            Notas_sesión: notasSesion,
            Estilo:
              paquete.cita.estiloDeseado ||
              paquete.diagnostico?.estilo ||
              sesionPorActualizar.Estilo,
            Tamaño: paquete.diagnostico?.tamano || sesionPorActualizar.Tamaño,
            Zona: paquete.cita.zona || sesionPorActualizar.Zona,
            Sesiones_estimadas:
              paquete.diagnostico?.sesiones ||
              sesionPorActualizar.Sesiones_estimadas,
            Nivel_detalle:
              paquete.cita.nivelDetalleDeseado ||
              sesionPorActualizar.Nivel_detalle,
            Presupuesto_cliente:
              paquete.cita.rangoPresupuesto ||
              sesionPorActualizar.Presupuesto_cliente,
            ...(paquete.invitacion.codigo
              ? { Invitacion_codigo: paquete.invitacion.codigo }
              : {}),
            ...(artistaAsignadoUid ? { Artista_ID: artistaAsignadoUid } : {}),
          },
          {
            nombreCliente: clienteNombreFinal,
            motivoCambio: `Actualización importada (Ref. ${paquete.idEnvio})`,
          },
        );
      } else {
        sesionFinal = await crearSesion(
          {
            Cliente_ID: clienteId,
            Correo_cliente: correoEfectivo,
            Fecha_sesión: fechaSesion,
            Bloque_I: paquete.ritual.bloqueI || '',
            Bloque_II: paquete.ritual.bloqueII || '',
            Bloque_III: paquete.ritual.bloqueIII || '',
            Bloque_IV: paquete.ritual.bloqueIV || '',
            Matiz_III: paquete.ritual.matizIII || '',
            Detalle_V: '',
            Origen_V: '',
            Transformación_V: '',
            Nombre_V: '',
            Notas_sesión: notasSesion,
            Estilo:
              paquete.cita.estiloDeseado ||
              paquete.diagnostico?.estilo ||
              '',
            Tamaño: paquete.diagnostico?.tamano || '',
            Zona: paquete.cita.zona || '',
            Sesiones_estimadas: paquete.diagnostico?.sesiones || '',
            Nivel_detalle: paquete.cita.nivelDetalleDeseado || '',
            Cover_up: 'No',
            Monto_acordado: '',
            Presupuesto_cliente: paquete.cita.rangoPresupuesto || '',
            Estado: 'Pendiente',
            Pendiente_consulta: true,
            ...(paquete.invitacion.codigo
              ? { Invitacion_codigo: paquete.invitacion.codigo }
              : {}),
            ...(artistaAsignadoUid ? { Artista_ID: artistaAsignadoUid } : {}),
          },
          { nombreCliente: clienteNombreFinal },
        );
      }

      setTextoPegado('');
      setCorreoManual('');
      setNombreManual('');
      onImportado(sesionFinal, clienteNombreFinal, fueNuevo);
      onCerrar();
    } catch (err) {
      setErrorGuardado(
        err instanceof Error
          ? err.message
          : 'No pudimos guardar los datos importados. Intenta de nuevo.',
      );
    } finally {
      setImportando(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-importar-invitacion"
    >
      <div className="dinky-paper-sheet relative w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-7 space-y-5">
        <BinderClip align="right" />

        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-texto-oscuro)]/15 pb-3">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--color-acento-secundario)] font-semibold">
              Sincronización manual verificada
            </div>
            <h2
              id="titulo-importar-invitacion"
              className="font-heading text-lg sm:text-xl font-bold uppercase tracking-wide text-[var(--color-texto-oscuro)] mt-0.5"
            >
              Importar desde WhatsApp o Correo
            </h2>
            <p className="text-xs text-[var(--color-texto-oscuro-suave)] mt-1 leading-relaxed">
              Pega el mensaje completo que te envió el cliente (o sube el archivo <strong>.txt</strong> / <strong>.json</strong>) para crear su ficha y sesión pendiente en un clic sin duplicados ni cruces.
            </p>
          </div>
          <button
            type="button"
            disabled={importando}
            onClick={onCerrar}
            aria-label="Cerrar importador"
            className="p-1.5 text-[var(--color-texto-oscuro-suave)] hover:text-[var(--color-texto-oscuro)] rounded-[4px] hover:bg-[var(--color-texto-oscuro)]/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="texto-importar-dinky"
              className="text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]"
            >
              Mensaje o bloque [DINKY-DATA:...]
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.json,text/plain,application/json"
                onChange={handleArchivo}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1.5 transition-colors"
              >
                <FileUp className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                Subir .txt / .json
              </button>
            </div>
          </div>

          <textarea
            id="texto-importar-dinky"
            value={textoPegado}
            onChange={(e) => {
              setTextoPegado(e.target.value);
              setErrorGuardado(null);
            }}
            rows={5}
            placeholder="Pega aquí el mensaje completo recibido por WhatsApp o correo que contiene [DINKY-DATA:...]"
            className="dinky-input-paper w-full p-3 text-xs font-mono leading-relaxed"
          />
        </div>

        {resultadoParseo && !resultadoParseo.ok && (
          <div
            role="alert"
            className="p-3.5 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)] flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{resultadoParseo.error}</span>
          </div>
        )}

        {paquete && (
          <div className="space-y-4">
            {/* Protección anti-cruce */}
            {bloqueadoPorCruce ? (
              <div
                role="alert"
                className="p-3.5 bg-[var(--color-error-fondo)] border border-[var(--color-acento-secundario)]/50 rounded-[4px] text-xs text-[var(--color-error)] flex items-start gap-2.5"
              >
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <div className="font-semibold">
                    Enlace de otro tatuador — importación bloqueada
                  </div>
                  <p>
                    Este mensaje proviene del enlace de{' '}
                    <strong>
                      {paquete.invitacion.artistaNombre ||
                        artistaDestinoInfo?.Nombre ||
                        paquete.invitacion.codigo}
                    </strong>
                    . Para evitar cruces entre perfiles, solo ese artista o el dueño del estudio puede importarlo.
                  </p>
                </div>
              </div>
            ) : esOtroArtista && esDueno ? (
              <div className="p-3.5 bg-[var(--color-advertencia-fondo)] border border-[var(--color-advertencia-media)]/50 rounded-[4px] text-xs text-[var(--color-advertencia)] flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  Este enlace pertenece a{' '}
                  <strong>
                    {paquete.invitacion.artistaNombre ||
                      artistaDestinoInfo?.Nombre ||
                      paquete.invitacion.codigo}
                  </strong>
                  . Al confirmar, se asignará directamente a su perfil.
                </p>
              </div>
            ) : null}

            {/* Estado de duplicado / actualización */}
            <div
              className={`p-3 rounded-[4px] border text-xs flex items-start gap-2 ${
                sesionPorActualizar
                  ? 'bg-[var(--color-info-fondo)] border-[var(--color-info-borde)] text-[var(--color-info)]'
                  : clienteExistente
                    ? 'bg-[var(--color-advertencia-fondo)] border-[var(--color-advertencia-media)]/40 text-[var(--color-advertencia)]'
                    : 'bg-[var(--color-exito-fondo)] border-[var(--color-exito-borde)] text-[var(--color-exito)]'
              }`}
            >
              {sesionPorActualizar ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Actualización de la misma solicitud (Ref.{' '}
                    <strong className="font-mono">{paquete.idEnvio}</strong>): se actualizará la sesión{' '}
                    <strong>{sesionPorActualizar.ID_sesion}</strong> de{' '}
                    <strong>{clienteExistente?.Nombre || nombreEfectivo}</strong> sin crear duplicados.
                  </span>
                </>
              ) : clienteExistente ? (
                <>
                  <UserCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Cliente ya registrado:{' '}
                    <strong>
                      {clienteExistente.Nombre} ({clienteExistente.ID_cliente})
                    </strong>
                    . Se agregará una nueva sesión pendiente sin duplicar la ficha.
                  </span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Cliente nuevo. Se creará su ficha y su sesión pendiente con el arquetipo recalculado en el servidor.
                  </span>
                </>
              )}
            </div>

            {/* Vista previa */}
            <div className="dinky-paper-inset p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-texto-oscuro)]/10 pb-2">
                <div className="flex items-center gap-1.5 text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
                  {paquete.actualizacion
                    ? 'Actualización unificada verificada'
                    : 'Vista previa verificada'}
                </div>
                <div className="text-[11px] font-mono text-[var(--color-texto-oscuro-suave)]">
                  {paquete.idEnvio ? `Ref. ${paquete.idEnvio} · ` : ''}
                  Origen: {paquete.invitacion.codigo || 'directo'}
                  {paquete.invitacion.artistaNombre
                    ? ` · ${paquete.invitacion.artistaNombre}`
                    : ''}
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                <div>
                  <dt className="text-[var(--color-texto-oscuro-suave)]">Cliente</dt>
                  <dd className="font-semibold text-[var(--color-texto-oscuro)]">
                    {paquete.cliente.nombre || 'Sin nombre'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-texto-oscuro-suave)]">Correo</dt>
                  <dd className="font-medium text-[var(--color-texto-oscuro)] break-all">
                    {paquete.cliente.correo || 'No incluido'}
                  </dd>
                </div>
                {paquete.cliente.telefono && (
                  <div>
                    <dt className="text-[var(--color-texto-oscuro-suave)]">Teléfono</dt>
                    <dd className="font-medium text-[var(--color-texto-oscuro)]">
                      {paquete.cliente.telefono}
                    </dd>
                  </div>
                )}
                {paquete.diagnostico?.arquetipo && (
                  <div>
                    <dt className="text-[var(--color-texto-oscuro-suave)]">Arquetipo</dt>
                    <dd className="font-semibold text-[var(--color-acento-secundario)]">
                      {paquete.diagnostico.arquetipo}
                      {paquete.diagnostico.estilo
                        ? ` · ${paquete.diagnostico.estilo}`
                        : ''}
                    </dd>
                  </div>
                )}
                {(paquete.ritual.bloqueI ||
                  paquete.ritual.bloqueII ||
                  paquete.ritual.bloqueIII ||
                  paquete.ritual.bloqueIV) && (
                  <div className="sm:col-span-2">
                    <dt className="text-[var(--color-texto-oscuro-suave)]">Cartas elegidas</dt>
                    <dd className="font-medium text-[var(--color-texto-oscuro)]">
                      {[
                        paquete.ritual.bloqueI,
                        paquete.ritual.bloqueII,
                        paquete.ritual.bloqueIII,
                        paquete.ritual.bloqueIV,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </dd>
                  </div>
                )}
                {paquete.cita.fechaTentativa && (
                  <div>
                    <dt className="text-[var(--color-texto-oscuro-suave)]">Fecha tentativa</dt>
                    <dd className="font-medium text-[var(--color-texto-oscuro)]">
                      {paquete.cita.fechaTentativa}
                    </dd>
                  </div>
                )}
                {paquete.cita.zona && (
                  <div>
                    <dt className="text-[var(--color-texto-oscuro-suave)]">Zona</dt>
                    <dd className="font-medium text-[var(--color-texto-oscuro)]">
                      {paquete.cita.zona}
                    </dd>
                  </div>
                )}
                {paquete.cita.rangoPresupuesto && (
                  <div>
                    <dt className="text-[var(--color-texto-oscuro-suave)]">Presupuesto</dt>
                    <dd className="font-medium text-[var(--color-texto-oscuro)]">
                      {paquete.cita.rangoPresupuesto}
                    </dd>
                  </div>
                )}
                {paquete.cita.idea && (
                  <div className="sm:col-span-2">
                    <dt className="text-[var(--color-texto-oscuro-suave)]">Idea</dt>
                    <dd className="text-[var(--color-texto-oscuro)]">{paquete.cita.idea}</dd>
                  </div>
                )}
              </dl>

              {(!paquete.cliente.correo || !paquete.cliente.nombre) && (
                <div className="pt-2 border-t border-[var(--color-texto-oscuro)]/10 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {!paquete.cliente.nombre && (
                    <div>
                      <label
                        htmlFor="import-nombre-manual"
                        className="block text-[11px] font-medium text-[var(--color-texto-oscuro)] mb-1"
                      >
                        Completar nombre del cliente
                      </label>
                      <input
                        id="import-nombre-manual"
                        type="text"
                        value={nombreManual}
                        onChange={(e) => setNombreManual(e.target.value)}
                        placeholder="Nombre y apellido"
                        className="dinky-input-paper w-full px-3 py-2 text-xs"
                      />
                    </div>
                  )}
                  {!paquete.cliente.correo && (
                    <div>
                      <label
                        htmlFor="import-correo-manual"
                        className="block text-[11px] font-medium text-[var(--color-texto-oscuro)] mb-1"
                      >
                        Completar correo electrónico
                      </label>
                      <input
                        id="import-correo-manual"
                        type="email"
                        value={correoManual}
                        onChange={(e) => setCorreoManual(e.target.value)}
                        placeholder="cliente@correo.com"
                        className="dinky-input-paper w-full px-3 py-2 text-xs"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {errorGuardado && (
          <div
            role="alert"
            className="p-3 bg-[var(--color-error-fondo)] border border-[var(--color-error-borde)] rounded-[4px] text-xs text-[var(--color-error)]"
          >
            {errorGuardado}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[var(--color-texto-oscuro)]/15">
          <button
            type="button"
            disabled={importando}
            onClick={onCerrar}
            className="px-4 py-2 border border-[var(--color-texto-oscuro)]/25 bg-white hover:bg-[var(--color-papel-claro)] text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <DinkyMotionButton
            type="button"
            disabled={!paquete || bloqueadoPorCruce || importando}
            onClick={() => void handleConfirmarImportacion()}
            className="px-5 py-2 bg-[var(--color-acento-secundario)] hover:bg-[var(--color-acento-secundario-oscuro)] text-[var(--color-texto-claro)] text-xs sm:text-sm font-semibold rounded-[4px] inline-flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            {importando ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Importando...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                {sesionPorActualizar
                  ? 'Actualizar sesión existente'
                  : clienteExistente
                    ? 'Agregar sesión al cliente'
                    : 'Crear cliente y sesión'}
              </>
            )}
          </DinkyMotionButton>
        </div>
      </div>
    </div>
  );
};
