import { formatMoneda } from './formatoRegional';

export function parsearMontoNumerico(valor: string | undefined | null): number | null {
  const limpio = (valor ?? '').trim();
  if (!limpio) return null;
  // Evitar rangos ambiguos como "$40-$80"
  if (/\d\s*[-–—]\s*\d/.test(limpio)) return null;
  const sinSimbolos = limpio.replace(/[^0-9.,-]/g, '');
  if (!sinSimbolos) return null;
  const ultimaComa = sinSimbolos.lastIndexOf(',');
  const ultimoPunto = sinSimbolos.lastIndexOf('.');
  let normalizado = sinSimbolos;
  if (ultimaComa > ultimoPunto) {
    normalizado = sinSimbolos.replace(/\./g, '').replace(',', '.');
  } else if (ultimoPunto > ultimaComa) {
    normalizado = sinSimbolos.replace(/,/g, '');
  }
  const num = Number(normalizado);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

export function formatearMonto(valor: number, moneda?: string): string {
  const redondeado = Math.round(valor * 100) / 100;
  const minFrac = redondeado % 1 === 0 ? 0 : 2;
  return formatMoneda(
    redondeado,
    moneda === 'Bs a tasa BCV' ? 'VES' : 'USD',
    undefined,
    {
      minimumFractionDigits: minFrac,
      maximumFractionDigits: 2,
    },
  );
}

export function formatearDuracionMinutos(min: number | null | undefined): string {
  if (typeof min !== 'number' || !Number.isFinite(min) || min <= 0) {
    return 'Sin definir';
  }
  const horas = Math.floor(min / 60);
  const resto = min % 60;
  if (horas === 0) return `${resto} min`;
  if (resto === 0) return `${horas} h`;
  return `${horas} h ${resto} min`;
}

export function extraerMesYYYYMM(fecha: string | undefined | null): string {
  const match = /^(\d{4}-\d{2})/.exec((fecha ?? '').trim());
  return match ? match[1] : '';
}

export function mesActualYYYYMM(base: Date = new Date()): string {
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}
