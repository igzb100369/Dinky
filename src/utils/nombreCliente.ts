/**
 * Helpers canónicos para manejar el nombre completo y los identificadores
 * de clientes recurrentes de forma consistente en formularios, búsqueda y CSV.
 *
 * El campo persistido en Firestore (`Cliente.Nombre`) almacena siempre el
 * nombre completo normalizado (un solo espacio entre palabras, sin bordes).
 */

export function normalizarNombreCompleto(valor: string | null | undefined): string {
  return String(valor ?? '')
    .trim()
    .replace(/\s+/g, ' ');
}

export function unirNombreCompleto(
  nombre: string | null | undefined,
  apellido: string | null | undefined,
): string {
  return normalizarNombreCompleto(`${nombre ?? ''} ${apellido ?? ''}`);
}

export function separarNombreCompleto(valor: string | null | undefined): {
  nombre: string;
  apellido: string;
} {
  const limpio = normalizarNombreCompleto(valor);
  if (!limpio) return { nombre: '', apellido: '' };
  const partes = limpio.split(' ');
  return {
    nombre: partes[0] ?? '',
    apellido: partes.slice(1).join(' '),
  };
}

export function normalizarCedulaFiltro(valor: string | null | undefined): string {
  return String(valor ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function soloDigitosFiltro(valor: string | null | undefined): string {
  return String(valor ?? '').replace(/\D+/g, '');
}
