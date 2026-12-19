import { BLUEPRINT_LIMITS, Cliente, Sesion } from '../types/dinky';

export const FOTO_CEDULA_MAX_CHARS = 320_000;
export const FIRMA_MAX_CHARS = BLUEPRINT_LIMITS.sesion.Firma_cliente; // 150_000

const DATA_IMAGE_REGEX = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function esDataImageOUrlValida(valor: string | undefined, maxLen: number): boolean {
  if (!valor) return false;
  if (valor.length > maxLen) return false;
  return valor.startsWith('https://') || DATA_IMAGE_REGEX.test(valor);
}

export function formatearTamanoAproxKB(dataUrl?: string): string {
  if (!dataUrl) return '0 KB';
  if (dataUrl.startsWith('https://')) return 'Enlace';
  const idx = dataUrl.indexOf(',');
  const base64Len = idx >= 0 ? dataUrl.length - idx - 1 : dataUrl.length;
  const bytes = Math.round((base64Len * 3) / 4);
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.round(bytes / 1024)} KB`;
}

function cargarImagenDesdeFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la imagen seleccionada.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Comprime una foto de cédula en el cliente para guardarla como data URL JPEG
 * en Firestore respetando el límite total de 1 MiB por documento (dos fotos
 * de hasta ~320 000 caracteres base64 ≈ 640 KB combinados).
 */
export async function comprimirFotoCedula(
  file: File,
  maxChars: number = FOTO_CEDULA_MAX_CHARS,
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona un archivo de imagen válido (JPG, PNG o WebP).');
  }

  const img = await cargarImagenDesdeFile(file);
  const anchos = [960, 800, 680, 560, 480];
  const calidades = [0.74, 0.62, 0.5, 0.4];

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Tu navegador no permite procesar la imagen.');
  }

  for (const maxAncho of anchos) {
    const escala = Math.min(1, maxAncho / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * escala));
    const height = Math.max(1, Math.round(img.height * escala));
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    for (const q of calidades) {
      const dataUrl = canvas.toDataURL('image/jpeg', q);
      if (dataUrl.length <= maxChars && DATA_IMAGE_REGEX.test(dataUrl)) {
        return dataUrl;
      }
    }
  }

  throw new Error(
    'La imagen sigue superando el límite permitido (aprox. 240 KB comprimida). Toma una foto con mejor encuadre o menor resolución.',
  );
}

/**
 * Exporta un canvas de firma a data URL PNG comprimido (reduciendo escala si excede maxChars).
 */
export function exportarFirmaCanvasDataUrl(
  canvas: HTMLCanvasElement,
  maxChars: number = FIRMA_MAX_CHARS,
): string {
  const directo = canvas.toDataURL('image/png');
  if (directo.length <= maxChars && DATA_IMAGE_REGEX.test(directo)) {
    return directo;
  }

  for (const factor of [0.75, 0.55, 0.4]) {
    const tmp = document.createElement('canvas');
    tmp.width = Math.max(120, Math.round(canvas.width * factor));
    tmp.height = Math.max(50, Math.round(canvas.height * factor));
    const ctx = tmp.getContext('2d');
    if (!ctx) continue;
    ctx.drawImage(canvas, 0, 0, tmp.width, tmp.height);
    const scaled = tmp.toDataURL('image/png');
    if (scaled.length <= maxChars && DATA_IMAGE_REGEX.test(scaled)) {
      return scaled;
    }
  }

  throw new Error('La firma es demasiado compleja para guardarse. Intenta un trazo más sencillo.');
}

export function extraerCampoBioseguridadDeNotas(
  notas: string | undefined,
  etiqueta: string,
): string {
  if (!notas) return '';
  const regex = new RegExp(`(?:^|[\\n|·])\\s*${etiqueta}:\\s*([^\\n|·]+)`, 'i');
  const match = notas.match(regex);
  return match?.[1]?.trim() ?? '';
}

export function detectarEsMenorDeEdad(
  cliente: Cliente | null | undefined,
  sesion: Sesion | null | undefined,
): boolean {
  if (cliente?.Edad !== null && cliente?.Edad !== undefined && cliente.Edad < 18) {
    return true;
  }
  const notasCombinadas = `${cliente?.Notas ?? ''}\n${sesion?.Notas_sesión ?? ''}`;
  if (/Menor de edad:\s*S[íi]/i.test(notasCombinadas)) return true;
  if (/Cita con menor:/i.test(notasCombinadas)) return true;
  if (/Incongruencia detectada:\s*S[íi]/i.test(notasCombinadas)) return true;
  return false;
}

export function obtenerCamposPendientesConsulta(
  sesion: Sesion,
  cliente?: Cliente | null,
): string[] {
  const faltantes: string[] = [];
  if (sesion.Pendiente_consulta) {
    if (!cliente?.Nro_cedula?.trim()) faltantes.push('Cédula');
    if (!cliente?.Alergias?.trim()) faltantes.push('Alergias / bioseguridad');
    if (!cliente?.Consentimiento) faltantes.push('Consentimiento legal');
    if (!cliente?.Foto_cedula_frontal?.trim() || !cliente?.Foto_cedula_trasera?.trim()) {
      faltantes.push('Fotos de cédula');
    }
    if (!sesion.Firma_cliente?.trim()) faltantes.push('Firma del cliente');
    if (detectarEsMenorDeEdad(cliente, sesion) && !sesion.Firma_tutor?.trim()) {
      faltantes.push('Firma del tutor');
    }
    return faltantes.length > 0 ? faltantes : ['Revisión presencial pendiente'];
  }
  return [];
}

export function sesionTieneCamposPendientesConsulta(
  sesion: Sesion,
  cliente?: Cliente | null,
): boolean {
  if (sesion.Estado === 'Cancelada') return false;
  return Boolean(sesion.Pendiente_consulta);
}

export function contarSesionesPendientesConsulta(
  sesiones: Sesion[],
): number {
  return sesiones.filter((s) => sesionTieneCamposPendientesConsulta(s)).length;
}
