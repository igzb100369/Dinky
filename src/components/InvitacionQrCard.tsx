import React, { useEffect, useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ImagePlus,
  Instagram,
  Link2,
  Loader2,
  MessageCircle,
  PauseCircle,
  PlayCircle,
  QrCode,
  Save,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import {
  guardarPerfilInvitacion,
  obtenerPerfilInvitacionPublico,
} from '../services/dinkyDb';
import {
  construirEnlaceWhatsAppInvitacion,
  construirUrlInvitacion,
  normalizarCodigoInvitacion,
} from '../utils/invitacionUrl';
import { DinkyLogo } from './DinkyLogo';
import { DinkyMotionButton } from './DinkyMotifs';
import {
  ARQUETIPOS_PORTAFOLIO_OPCIONES,
  type EstadoLaboralArtista,
  ESTILOS_CHECKLIST_ARTISTA,
  MODALIDADES_SERVICIO_OPCIONES,
} from '../types/dinky';

const MAX_FOTOS_PORTAFOLIO = 4;
const MAX_DATA_URL_FOTO = 135000;

async function comprimirFotoPortafolio(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no soportado.'));
      img.onload = () => {
        const intentos: Array<{ maxDim: number; calidad: number }> = [
          { maxDim: 720, calidad: 0.78 },
          { maxDim: 640, calidad: 0.68 },
          { maxDim: 540, calidad: 0.58 },
          { maxDim: 440, calidad: 0.5 },
        ];
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen en este navegador.'));
          return;
        }
        for (const intento of intentos) {
          const escala = Math.min(1, intento.maxDim / Math.max(img.width, img.height));
          canvas.width = Math.max(1, Math.round(img.width * escala));
          canvas.height = Math.max(1, Math.round(img.height * escala));
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', intento.calidad);
          if (dataUrl.length <= MAX_DATA_URL_FOTO) {
            resolve(dataUrl);
            return;
          }
        }
        reject(new Error('La imagen sigue siendo muy pesada. Prueba con una foto más pequeña.'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

interface InvitacionQrCardProps {
  codigoSugerido: string;
  artistaId: string;
  nombrePublico: string;
  nombreEstudio?: string;
  whatsappPublico?: string;
  correoPublico?: string;
  instagram?: string;
  compact?: boolean;
  onEstadoChange?: (activo: boolean) => void;
}

export const InvitacionQrCard: React.FC<InvitacionQrCardProps> = ({
  codigoSugerido,
  artistaId,
  nombrePublico,
  nombreEstudio = BRAND_CONFIG.nombreEstudio,
  whatsappPublico = '',
  correoPublico = '',
  instagram = '',
  compact = false,
  onEstadoChange,
}) => {
  const codigoNormalizado = normalizarCodigoInvitacion(codigoSugerido) || BRAND_CONFIG.slugInvitacion;
  const [activo, setActivo] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [registrado, setRegistrado] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [errorQr, setErrorQr] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(
    null,
  );

  // Portafolio y presentación pública del tatuador
  const [portafolioAbierto, setPortafolioAbierto] = useState(false);
  const [instagramEdit, setInstagramEdit] = useState(instagram);
  const [portafolioUrlEdit, setPortafolioUrlEdit] = useState('');
  const [especialidadEdit, setEspecialidadEdit] = useState('');
  const [bioEdit, setBioEdit] = useState('');
  const [ubicacionEdit, setUbicacionEdit] = useState('');
  const [estilosTrabajaEdit, setEstilosTrabajaEdit] = useState<string[]>([]);
  const [estilosNoTrabajaEdit, setEstilosNoTrabajaEdit] = useState<string[]>([]);
  const [modalidadesEdit, setModalidadesEdit] = useState<string[]>([]);
  const [condicionesEdit, setCondicionesEdit] = useState('');
  const [fotosEdit, setFotosEdit] = useState<string[]>([]);
  const [etiquetasEdit, setEtiquetasEdit] = useState<string[]>([]);
  const [comprimiendoFoto, setComprimiendoFoto] = useState(false);
  const relojSnapshotRef = React.useRef<{
    Estado_laboral?: EstadoLaboralArtista;
    Dias_activos?: number[];
    Hora_inicio?: string;
    Hora_fin?: string;
  }>({});

  const urlInvitacion = construirUrlInvitacion(codigoNormalizado);
  const waHref = construirEnlaceWhatsAppInvitacion({
    codigo: codigoNormalizado,
    nombrePublico,
    nombreEstudio,
  });

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    void obtenerPerfilInvitacionPublico(codigoNormalizado)
      .then((perfil) => {
        if (cancelado) return;
        if (perfil) {
          setActivo(perfil.Activo);
          setRegistrado(true);
          setInstagramEdit(perfil.Instagram || instagram);
          setPortafolioUrlEdit(perfil.Portafolio_url ?? '');
          setEspecialidadEdit(perfil.Especialidad_publica ?? '');
          setBioEdit(perfil.Bio_publica ?? '');
          setUbicacionEdit(perfil.Ubicacion_publica ?? '');
          setEstilosTrabajaEdit(perfil.Estilos_trabaja ?? []);
          setEstilosNoTrabajaEdit(perfil.Estilos_no_trabaja ?? []);
          setModalidadesEdit(perfil.Modalidades_servicio ?? []);
          setCondicionesEdit(perfil.Condiciones_publicas ?? '');
          const fotosLoaded = perfil.Fotos_portafolio ?? [];
          setFotosEdit(fotosLoaded);
          setEtiquetasEdit(
            fotosLoaded.map((_, i) => perfil.Etiquetas_portafolio?.[i] || 'General'),
          );
          relojSnapshotRef.current = {
            Estado_laboral: perfil.Estado_laboral,
            Dias_activos: perfil.Dias_activos,
            Hora_inicio: perfil.Hora_inicio,
            Hora_fin: perfil.Hora_fin,
          };
          onEstadoChange?.(perfil.Activo);
        } else {
          setActivo(false);
          setRegistrado(false);
          setInstagramEdit(instagram);
          setPortafolioUrlEdit('');
          setEspecialidadEdit('');
          setBioEdit('');
          setUbicacionEdit('');
          setEstilosTrabajaEdit([]);
          setEstilosNoTrabajaEdit([]);
          setModalidadesEdit([]);
          setCondicionesEdit('');
          setFotosEdit([]);
          setEtiquetasEdit([]);
          relojSnapshotRef.current = {};
          onEstadoChange?.(false);
        }
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });
    return () => {
      cancelado = true;
    };
  }, [codigoNormalizado, instagram, onEstadoChange]);

  useEffect(() => {
    let cancelado = false;
    setErrorQr(false);
    void QRCode.toDataURL(urlInvitacion, {
      width: compact ? 168 : 208,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#181818',
        light: '#F4F1EA',
      },
    })
      .then((dataUrl) => {
        if (!cancelado) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelado) setErrorQr(true);
      });
    return () => {
      cancelado = true;
    };
  }, [urlInvitacion, compact]);

  const persistirPerfil = async (nuevoActivo: boolean, avisoOk?: string) => {
    setGuardando(true);
    setMensaje(null);
    try {
      const guardado = await guardarPerfilInvitacion({
        Codigo: codigoNormalizado,
        Artista_ID: artistaId,
        Nombre_publico: nombrePublico.trim() || nombreEstudio,
        Nombre_estudio: nombreEstudio,
        WhatsApp_publico: whatsappPublico,
        Correo_publico: correoPublico,
        Instagram: instagramEdit.trim(),
        Portafolio_url: portafolioUrlEdit.trim(),
        Especialidad_publica: especialidadEdit.trim(),
        Bio_publica: bioEdit.trim(),
        Ubicacion_publica: ubicacionEdit.trim(),
        Estilos_trabaja: estilosTrabajaEdit,
        Estilos_no_trabaja: estilosNoTrabajaEdit,
        Modalidades_servicio: modalidadesEdit,
        Condiciones_publicas: condicionesEdit.trim(),
        Fotos_portafolio: fotosEdit,
        Etiquetas_portafolio: fotosEdit.map((_, i) => etiquetasEdit[i] || 'General'),
        Estado_laboral: relojSnapshotRef.current.Estado_laboral,
        Dias_activos: relojSnapshotRef.current.Dias_activos,
        Hora_inicio: relojSnapshotRef.current.Hora_inicio,
        Hora_fin: relojSnapshotRef.current.Hora_fin,
        Activo: nuevoActivo,
      });
      relojSnapshotRef.current = {
        Estado_laboral: guardado.Estado_laboral,
        Dias_activos: guardado.Dias_activos,
        Hora_inicio: guardado.Hora_inicio,
        Hora_fin: guardado.Hora_fin,
      };
      setActivo(guardado.Activo);
      setRegistrado(true);
      setInstagramEdit(guardado.Instagram);
      setPortafolioUrlEdit(guardado.Portafolio_url ?? '');
      setEspecialidadEdit(guardado.Especialidad_publica ?? '');
      setBioEdit(guardado.Bio_publica ?? '');
      setUbicacionEdit(guardado.Ubicacion_publica ?? '');
      setEstilosTrabajaEdit(guardado.Estilos_trabaja ?? []);
      setEstilosNoTrabajaEdit(guardado.Estilos_no_trabaja ?? []);
      setModalidadesEdit(guardado.Modalidades_servicio ?? []);
      setCondicionesEdit(guardado.Condiciones_publicas ?? '');
      const fotosSaved = guardado.Fotos_portafolio ?? [];
      setFotosEdit(fotosSaved);
      setEtiquetasEdit(
        fotosSaved.map((_, i) => guardado.Etiquetas_portafolio?.[i] || 'General'),
      );
      onEstadoChange?.(guardado.Activo);
      setMensaje({
        tipo: 'ok',
        texto:
          avisoOk ||
          (guardado.Activo
            ? 'Enlace y QR activos. Quien los abra entrará directo en modo invitado.'
            : 'Enlace pausado. Nadie nuevo podrá atribuir citas con este código hasta reactivarlo.'),
      });
    } catch (err) {
      setMensaje({
        tipo: 'error',
        texto:
          err instanceof Error
            ? err.message
            : 'No se pudo actualizar el enlace de invitación.',
      });
    } finally {
      setGuardando(false);
    }
  };

  const handleAgregarFotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivos = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (archivos.length === 0) return;
    const cupo = MAX_FOTOS_PORTAFOLIO - fotosEdit.length;
    if (cupo <= 0) {
      setMensaje({
        tipo: 'error',
        texto: `Puedes mostrar hasta ${MAX_FOTOS_PORTAFOLIO} fotos recientes.`,
      });
      return;
    }
    setComprimiendoFoto(true);
    setMensaje(null);
    try {
      const nuevas: string[] = [];
      for (const file of archivos.slice(0, cupo)) {
        const comprimida = await comprimirFotoPortafolio(file);
        nuevas.push(comprimida);
      }
      setFotosEdit((prev) => [...prev, ...nuevas].slice(0, MAX_FOTOS_PORTAFOLIO));
      setEtiquetasEdit((prev) =>
        [...prev, ...nuevas.map(() => 'General')].slice(0, MAX_FOTOS_PORTAFOLIO),
      );
    } catch (err) {
      setMensaje({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'No se pudo agregar la foto.',
      });
    } finally {
      setComprimiendoFoto(false);
    }
  };

  return (
    <div
      className={`dinky-paper-inset ${
        compact ? 'p-4 space-y-3' : 'p-5 space-y-4'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <DinkyLogo className="h-11 w-11 shrink-0 mt-0.5" />
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs font-heading uppercase tracking-wider font-semibold text-[var(--color-texto-oscuro)]">
              <Link2 className="w-3.5 h-3.5 text-[var(--color-acento-secundario)] shrink-0" aria-hidden="true" />
              <span>
                {artistaId
                  ? `Enlace y QR de invitación · ${nombrePublico}`
                  : 'Enlace y QR de invitación del estudio'}
              </span>
            </div>
          <p className="text-xs text-[var(--color-texto-oscuro-suave)] leading-relaxed max-w-xl">
            Quien abra este enlace o escanee el QR entra directo en modo invitado para descubrir su arquetipo y agendar{' '}
            {artistaId ? 'contigo ' : ''}sin iniciar sesión ni ver el panel de tatuador.
          </p>
          </div>
        </div>

        <div className="text-xs font-medium shrink-0">
          {cargando ? (
            <span className="inline-flex items-center gap-1.5 text-[var(--color-texto-oscuro-suave)]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              Verificando...
            </span>
          ) : (
            <span
              className={
                activo ? 'text-[var(--color-exito)] font-semibold' : 'text-[var(--color-cobre-oscuro)] font-semibold'
              }
            >
              {activo
                ? 'Estado: Activo'
                : registrado
                  ? 'Estado: Pausado'
                  : 'Sin activar'}
            </span>
          )}
        </div>
      </div>

      <div className={`flex flex-col ${compact ? 'sm:flex-row' : 'md:flex-row'} gap-4 items-start`}>
        <div className="shrink-0 mx-auto sm:mx-0">
          {qrDataUrl && !errorQr ? (
            <img
              src={qrDataUrl}
              alt={`Código QR de invitación para ${nombrePublico}`}
              width={compact ? 128 : 160}
              height={compact ? 128 : 160}
              className={`border border-[var(--color-texto-oscuro)]/20 rounded-[4px] bg-[var(--color-papel-claro)] p-1.5 ${
                compact ? 'w-32 h-32' : 'w-40 h-40'
              }`}
            />
          ) : (
            <div
              className={`border border-[var(--color-texto-oscuro)]/20 rounded-[4px] bg-[var(--color-papel-claro)] flex flex-col items-center justify-center gap-1.5 text-xs text-[var(--color-texto-oscuro-suave)] ${
                compact ? 'w-32 h-32' : 'w-40 h-40'
              }`}
            >
              <QrCode className="w-6 h-6 text-[var(--color-texto-oscuro-suave)]" aria-hidden="true" />
              <span>{errorQr ? 'QR no disponible' : 'Generando QR...'}</span>
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-3 w-full">
          <div className="px-3 py-2 border border-[var(--color-texto-oscuro)]/15 bg-white/80 rounded-[4px] text-xs font-mono text-[var(--color-texto-oscuro)] break-all select-all">
            {urlInvitacion}
          </div>

          <div className="text-[11px] text-[var(--color-texto-oscuro-suave)] leading-relaxed">
            Destino de respuestas exportadas:{' '}
            <strong className="text-[var(--color-texto-oscuro)]">
              {whatsappPublico.trim() ? `WhatsApp ${whatsappPublico.trim()}` : 'sin WhatsApp'}
            </strong>
            {' · '}
            <strong className="text-[var(--color-texto-oscuro)]">
              {correoPublico.trim() ? correoPublico.trim() : 'sin correo'}
            </strong>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <DinkyMotionButton
              type="button"
              disabled={guardando || cargando}
              onClick={() => void persistirPerfil(!activo)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 ${
                activo
                  ? 'border border-[var(--color-cobre-oscuro)]/35 bg-[var(--color-error-fondo)] text-[var(--color-cobre-oscuro)] hover:bg-[var(--color-error-borde)]'
                  : 'bg-[var(--color-texto-oscuro)] text-[var(--color-papel-claro)] hover:bg-[var(--color-superficie-borde)]'
              }`}
            >
              {guardando ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  Guardando...
                </>
              ) : activo ? (
                <>
                  <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  Pausar enlace
                </>
              ) : (
                <>
                  <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  {registrado ? 'Reactivar enlace' : 'Activar enlace y QR'}
                </>
              )}
            </DinkyMotionButton>

            <DinkyMotionButton
              type="button"
              onClick={() => {
                void navigator.clipboard
                  ?.writeText(urlInvitacion)
                  .then(() => {
                    setCopiado(true);
                    setTimeout(() => setCopiado(false), 2500);
                  })
                  .catch(() => {});
              }}
              className="px-3 py-2 border border-[var(--color-texto-oscuro)]/20 bg-white/85 hover:bg-white text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              {copiado ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[var(--color-exito)]" aria-hidden="true" />
                  Enlace copiado
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copiar enlace
                </>
              )}
            </DinkyMotionButton>

            {qrDataUrl && !errorQr && (
              <a
                href={qrDataUrl}
                download={`${BRAND_CONFIG.prefijoArchivo}-invitacion-${codigoNormalizado}.png`}
                className="px-3 py-2 border border-[var(--color-texto-oscuro)]/20 bg-white/85 hover:bg-white text-xs font-medium text-[var(--color-texto-oscuro)] rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Descargar QR
              </a>
            )}

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 border border-[var(--color-exito)]/35 bg-[var(--color-exito-fondo)] hover:bg-[var(--color-exito-borde)] text-xs font-semibold text-[var(--color-exito)] rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              Compartir por WhatsApp
            </a>
          </div>

          {!activo && !cargando && (
            <p className="text-[11px] text-[var(--color-cobre-oscuro)] leading-relaxed">
              Pulsa <strong>{registrado ? 'Reactivar enlace' : 'Activar enlace y QR'}</strong> antes de compartirlo para que las citas y arquetipos queden asociados a este perfil.
            </p>
          )}
        </div>
      </div>

      {/* Editor desplegable de Instagram, portafolio y hasta 4 fotos recientes */}
      <div className="pt-3 border-t border-[var(--color-texto-oscuro)]/12 space-y-3">
        <button
          type="button"
          onClick={() => setPortafolioAbierto((prev) => !prev)}
          className="w-full flex items-center justify-between gap-2 text-xs font-medium text-[var(--color-texto-oscuro)] hover:text-[var(--color-acento-secundario)] transition-colors"
        >
          <span className="inline-flex items-center gap-1.5">
            <Instagram className="w-3.5 h-3.5 text-[var(--color-acento-secundario)]" aria-hidden="true" />
            Portafolio, estilos y condiciones visibles
            {(fotosEdit.length > 0 || portafolioUrlEdit || instagramEdit || estilosTrabajaEdit.length > 0) && (
              <span className="text-[11px] font-normal text-[var(--color-texto-oscuro-suave)]">
                ({fotosEdit.length}/{MAX_FOTOS_PORTAFOLIO} fotos)
              </span>
            )}
          </span>
          {portafolioAbierto ? (
            <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
        </button>

        {portafolioAbierto && (
          <div className="space-y-3 pt-1">
            <p className="text-[11px] text-[var(--color-texto-oscuro-suave)] leading-relaxed">
              Se muestra justo debajo de «Conoce a tu tatuador». Etiqueta cada foto con su arquetipo para que el cliente vea primero trabajos alineados con su resultado.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[var(--color-texto-oscuro)]">Instagram</span>
                <input
                  type="text"
                  maxLength={80}
                  value={instagramEdit}
                  onChange={(e) => setInstagramEdit(e.target.value)}
                  placeholder="@tuusuario"
                  className="dinky-input-paper w-full px-3 py-1.5 text-xs"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[var(--color-texto-oscuro)]">Link de portafolio / web</span>
                <input
                  type="text"
                  maxLength={300}
                  value={portafolioUrlEdit}
                  onChange={(e) => setPortafolioUrlEdit(e.target.value)}
                  placeholder="https://miportafolio.com"
                  className="dinky-input-paper w-full px-3 py-1.5 text-xs"
                />
              </label>

              <label className="block space-y-1 sm:col-span-2">
                <span className="text-[11px] font-medium text-[var(--color-texto-oscuro)]">Ubicación breve</span>
                <input
                  type="text"
                  maxLength={160}
                  value={ubicacionEdit}
                  onChange={(e) => setUbicacionEdit(e.target.value)}
                  placeholder="Ej. Caracas · Chacao"
                  className="dinky-input-paper w-full px-3 py-1.5 text-xs"
                />
              </label>

              <label className="block space-y-1 sm:col-span-2">
                <span className="text-[11px] font-medium text-[var(--color-texto-oscuro)]">Especialidad principal</span>
                <input
                  type="text"
                  maxLength={120}
                  value={especialidadEdit}
                  onChange={(e) => setEspecialidadEdit(e.target.value)}
                  placeholder="Ej. Línea fina, botánica y piezas simbólicas"
                  className="dinky-input-paper w-full px-3 py-1.5 text-xs"
                />
              </label>

              <label className="block space-y-1 sm:col-span-2">
                <span className="text-[11px] font-medium text-[var(--color-texto-oscuro)]">Descripción / presentación breve</span>
                <textarea
                  rows={2}
                  maxLength={280}
                  value={bioEdit}
                  onChange={(e) => setBioEdit(e.target.value)}
                  placeholder="Cuenta brevemente cómo trabajas, tu enfoque y qué pueden esperar tus clientes."
                  className="dinky-input-paper w-full px-3 py-1.5 text-xs resize-none"
                />
              </label>
            </div>

            {/* Checklist interactivo de estilos (sí trabaja / no trabaja) */}
            <div className="space-y-2 pt-2 border-t border-[var(--color-texto-oscuro)]/10">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-[var(--color-texto-oscuro)]">
                  Checklist de estilos (toca para cambiar)
                </span>
                <span className="text-[10px] text-[var(--color-texto-oscuro-suave)]">
                  1 toque: Sí trabajo · 2 toques: No trabajo · 3 toques: Quitar
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ESTILOS_CHECKLIST_ARTISTA.map((estilo) => {
                  const enSi = estilosTrabajaEdit.includes(estilo);
                  const enNo = estilosNoTrabajaEdit.includes(estilo);
                  const alternar = () => {
                    if (!enSi && !enNo) {
                      setEstilosTrabajaEdit((prev) =>
                        prev.includes(estilo) ? prev : [...prev, estilo].slice(0, 12),
                      );
                    } else if (enSi) {
                      setEstilosTrabajaEdit((prev) => prev.filter((e) => e !== estilo));
                      setEstilosNoTrabajaEdit((prev) =>
                        prev.includes(estilo) ? prev : [...prev, estilo].slice(0, 12),
                      );
                    } else {
                      setEstilosNoTrabajaEdit((prev) => prev.filter((e) => e !== estilo));
                    }
                  };
                  return (
                    <button
                      key={estilo}
                      type="button"
                      onClick={alternar}
                      className={`px-2 py-1 rounded-[3px] border text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                        enSi
                          ? 'bg-[var(--color-exito-fondo)] border-[var(--color-exito)]/50 text-[var(--color-exito)]'
                          : enNo
                            ? 'bg-[var(--color-papel-crema)] border-[var(--color-texto-oscuro)]/25 text-[var(--color-texto-oscuro-suave)] line-through'
                            : 'bg-white border-[var(--color-texto-oscuro)]/15 text-[var(--color-texto-oscuro-suave)] hover:border-[var(--color-texto-oscuro)]/40'
                      }`}
                    >
                      {enSi && <Check className="w-3 h-3 shrink-0" aria-hidden="true" />}
                      {enNo && <X className="w-3 h-3 shrink-0" aria-hidden="true" />}
                      <span>{estilo}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Modalidades y condiciones de servicio modificables por artista */}
            <div className="space-y-2 pt-2 border-t border-[var(--color-texto-oscuro)]/10">
              <span className="block text-[11px] font-semibold text-[var(--color-texto-oscuro)]">
                Modalidades y sistemas que ofreces
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {MODALIDADES_SERVICIO_OPCIONES.map((mod) => {
                  const activoMod = modalidadesEdit.includes(mod);
                  return (
                    <button
                      key={mod}
                      type="button"
                      aria-pressed={activoMod}
                      onClick={() =>
                        setModalidadesEdit((prev) =>
                          prev.includes(mod)
                            ? prev.filter((m) => m !== mod)
                            : [...prev, mod].slice(0, 10),
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-[3px] border text-[11px] font-medium text-left flex items-center gap-2 transition-colors ${
                        activoMod
                          ? 'bg-[var(--color-acento-secundario-fondo)] border-[var(--color-acento-secundario)]/45 text-[var(--color-acento-secundario)]'
                          : 'bg-white/80 border-[var(--color-texto-oscuro)]/15 text-[var(--color-texto-oscuro-suave)] hover:border-[var(--color-texto-oscuro)]/35'
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-[2px] border flex items-center justify-center shrink-0 ${
                          activoMod
                            ? 'bg-[var(--color-acento-secundario)] border-[var(--color-acento-secundario)] text-white'
                            : 'bg-white border-[var(--color-texto-oscuro)]/30'
                        }`}
                        aria-hidden="true"
                      >
                        {activoMod && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                      <span className="truncate">{mod}</span>
                    </button>
                  );
                })}
              </div>

              <label className="block space-y-1 pt-1">
                <span className="text-[11px] font-medium text-[var(--color-texto-oscuro)]">
                  Condiciones personalizadas (abonos, cambios, referidos)
                </span>
                <textarea
                  rows={2}
                  maxLength={360}
                  value={condicionesEdit}
                  onChange={(e) => setCondicionesEdit(e.target.value)}
                  placeholder="Ej. Seña del 30% para reservar. Cambios con 48h de anticipación. Descuento del 10% por referido."
                  className="dinky-input-paper w-full px-3 py-1.5 text-xs resize-none"
                />
              </label>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[var(--color-texto-oscuro)]">
                  Últimos trabajos ({fotosEdit.length}/{MAX_FOTOS_PORTAFOLIO})
                </span>
                {fotosEdit.length < MAX_FOTOS_PORTAFOLIO && (
                  <label className="cursor-pointer px-2.5 py-1 border border-[var(--color-texto-oscuro)]/20 bg-white hover:bg-[var(--color-papel-claro)] rounded-[4px] text-[11px] font-medium text-[var(--color-texto-oscuro)] inline-flex items-center gap-1.5">
                    {comprimiendoFoto ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {comprimiendoFoto ? 'Procesando...' : 'Subir foto'}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={comprimiendoFoto}
                      onChange={(e) => void handleAgregarFotos(e)}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              {fotosEdit.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {fotosEdit.map((src, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="relative aspect-square rounded-[4px] overflow-hidden border border-[var(--color-texto-oscuro)]/15 bg-[var(--color-papel-claro)]">
                        <img
                          src={src}
                          alt={`Trabajo ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          aria-label={`Quitar foto ${idx + 1}`}
                          onClick={() => {
                            setFotosEdit((prev) => prev.filter((_, i) => i !== idx));
                            setEtiquetasEdit((prev) => prev.filter((_, i) => i !== idx));
                          }}
                          className="absolute top-1 right-1 p-0.5 rounded-full bg-black/75 text-white hover:bg-[var(--color-acento-secundario)]"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                      <select
                        aria-label={`Arquetipo de la foto ${idx + 1}`}
                        value={etiquetasEdit[idx] || 'General'}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEtiquetasEdit((prev) => {
                            const next = [...prev];
                            next[idx] = val;
                            return next;
                          });
                        }}
                        className="dinky-input-paper w-full px-1.5 py-1 text-[10px] font-medium"
                      >
                        {ARQUETIPOS_PORTAFOLIO_OPCIONES.map((arq) => (
                          <option key={arq} value={arq}>
                            {arq === 'General' ? 'General (todos)' : arq}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <DinkyMotionButton
                type="button"
                disabled={guardando || comprimiendoFoto}
                onClick={() =>
                  void persistirPerfil(
                    activo,
                    'Portafolio y presentación guardados para tus invitados.',
                  )
                }
                className="px-3.5 py-1.5 bg-[var(--color-texto-oscuro)] hover:bg-[var(--color-superficie-borde)] text-[var(--color-papel-claro)] text-xs font-semibold rounded-[4px] inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {guardando ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Guardar portafolio
              </DinkyMotionButton>
            </div>
          </div>
        )}
      </div>

      {mensaje && (
        <p
          className={`text-xs ${
            mensaje.tipo === 'ok' ? 'text-[var(--color-exito)]' : 'text-[var(--color-acento-secundario)]'
          }`}
        >
          {mensaje.texto}
        </p>
      )}
    </div>
  );
};
