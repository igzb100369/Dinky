import React from 'react';
import {
  BLUEPRINT_LIMITS,
  TIPOS_MONTO_OPCIONES,
  TipoMonto,
} from '../types/dinky';
import {
  actualizarVerbalizacionEnNotas,
  extraerVerbalizacion,
  quitarBloqueVerbalizacionDeNotas,
} from '../utils/verbalizacion';

interface MontoAcordadoFieldProps {
  montoAcordado: string;
  tipoMonto?: string;
  notasPago?: string;
  onChange: (cambio: {
    Monto_acordado: string;
    Tipo_monto: string;
    Notas_pago: string;
  }) => void;
  labelClassName?: string;
}

const REGEX_TAG_PAGO_LINEA =
  /^\s*\[Pago:\s*(Fijo|Por sesión|A convenir|Permuta|Seña \+ saldo)\](?:[ \t]*(.*))?$/i;

const REGEX_TIPO_MONTO_LINEA =
  /^\s*Tipo de monto:\s*([^|\r\n]+?)(?:\s*\|\s*Notas de pago:\s*(.*))?$/i;

const TIPOS_CON_MONTO: ReadonlySet<TipoMonto> = new Set([
  'Fijo',
  'Por sesión',
  'Seña + saldo',
]);

export function normalizarTipoMonto(raw: string | undefined | null): TipoMonto | '' {
  const limpio = (raw ?? '').trim().toLowerCase();
  if (!limpio) return '';
  for (const op of TIPOS_MONTO_OPCIONES) {
    if (op.toLowerCase() === limpio) {
      return op;
    }
  }
  return '';
}

function limpiarNumeroPuro(raw: string): string {
  return raw
    .trim()
    .replace(/^\$\s*/, '')
    .replace(/\s*(?:usd|dólares|dolares)$/i, '')
    .trim();
}

function esNumeroValido(valor: string): boolean {
  return /^\d+(?:[.,]\d+)?$/.test(valor);
}

export function extraerYLimpiarPagoDeNotas(notasSesion: string): {
  notasLimpias: string;
  tipoMonto: TipoMonto | '';
  notasPago: string;
  encontrado: boolean;
} {
  const texto = notasSesion || '';
  if (!texto) {
    return {
      notasLimpias: '',
      tipoMonto: '',
      notasPago: '',
      encontrado: false,
    };
  }

  const lineas = texto.split(/\r?\n/);
  const restantes: string[] = [];
  let tipoMonto: TipoMonto | '' = '';
  let notasPago = '';
  let encontrado = false;

  for (const linea of lineas) {
    const matchTag = linea.match(REGEX_TAG_PAGO_LINEA);
    if (matchTag) {
      encontrado = true;
      const tipoNorm = normalizarTipoMonto(matchTag[1]);
      if (tipoNorm && !tipoMonto) {
        tipoMonto = tipoNorm;
      }
      const notaTag = (matchTag[2] ?? '').trim();
      if (notaTag && !notasPago) {
        notasPago = notaTag.slice(0, BLUEPRINT_LIMITS.sesion.Notas_pago);
      }
      continue;
    }

    const matchTexto = linea.match(REGEX_TIPO_MONTO_LINEA);
    if (matchTexto) {
      encontrado = true;
      const tipoNorm = normalizarTipoMonto(matchTexto[1]);
      if (tipoNorm && !tipoMonto) {
        tipoMonto = tipoNorm;
      }
      const notaTexto = (matchTexto[2] ?? '').trim();
      if (notaTexto && !notasPago) {
        notasPago = notaTexto.slice(0, BLUEPRINT_LIMITS.sesion.Notas_pago);
      }
      continue;
    }

    restantes.push(linea);
  }

  return {
    notasLimpias: restantes.join('\n').replace(/^\n+|\n+$/g, ''),
    tipoMonto,
    notasPago,
    encontrado,
  };
}

export function obtenerNotasGenerales(notasSesion: string): string {
  const sinVerb = quitarBloqueVerbalizacionDeNotas(notasSesion);
  return extraerYLimpiarPagoDeNotas(sinVerb).notasLimpias;
}

export function actualizarNotasGenerales(
  notasSesionActual: string,
  nuevasNotasGenerales: string,
): string {
  const verb = extraerVerbalizacion(notasSesionActual);
  const limpias = nuevasNotasGenerales.slice(0, BLUEPRINT_LIMITS.sesion.Notas_sesión);
  return actualizarVerbalizacionEnNotas(limpias, verb);
}

function parsearEstadoPago(
  montoAcordado: string,
  tipoMontoProp?: string,
  notasPagoProp?: string,
): {
  tipo: TipoMonto;
  monto: string;
  notasPago: string;
} {
  const tipoDirecto = normalizarTipoMonto(tipoMontoProp);
  const notasDirectas = (notasPagoProp ?? '').slice(
    0,
    BLUEPRINT_LIMITS.sesion.Notas_pago,
  );
  const rawMonto = (montoAcordado || '').trim();
  const sinMoneda = limpiarNumeroPuro(rawMonto);
  const montoNumerico = esNumeroValido(sinMoneda)
    ? sinMoneda.replace(',', '.')
    : '';

  if (tipoDirecto) {
    return {
      tipo: tipoDirecto,
      monto: TIPOS_CON_MONTO.has(tipoDirecto) ? montoNumerico : '',
      notasPago: notasDirectas,
    };
  }

  if (!rawMonto) {
    return {
      tipo: 'Fijo',
      monto: '',
      notasPago: notasDirectas,
    };
  }

  if (montoNumerico) {
    return {
      tipo: 'Fijo',
      monto: montoNumerico,
      notasPago: notasDirectas,
    };
  }

  return {
    tipo: 'A convenir',
    monto: '',
    notasPago: notasDirectas || rawMonto.slice(0, BLUEPRINT_LIMITS.sesion.Notas_pago),
  };
}

export const MontoAcordadoField: React.FC<MontoAcordadoFieldProps> = ({
  montoAcordado,
  tipoMonto,
  notasPago: notasPagoProp,
  onChange,
  labelClassName = 'block text-xs font-medium text-[var(--color-texto-oscuro)] mb-1',
}) => {
  const { tipo, monto, notasPago } = parsearEstadoPago(
    montoAcordado,
    tipoMonto,
    notasPagoProp,
  );
  const mostrarMonto = TIPOS_CON_MONTO.has(tipo);

  const emitir = (
    nuevoTipo: TipoMonto,
    nuevoMonto: string,
    nuevasNotasPago: string,
  ) => {
    const montoLimpio = nuevoMonto
      .replace(/^\$\s*/, '')
      .replace(',', '.')
      .replace(/[^0-9.]/g, '');

    const nuevoMontoAcordado = TIPOS_CON_MONTO.has(nuevoTipo)
      ? montoLimpio.slice(0, BLUEPRINT_LIMITS.sesion.Monto_acordado)
      : nuevoTipo;

    onChange({
      Monto_acordado: nuevoMontoAcordado,
      Tipo_monto: nuevoTipo,
      Notas_pago: nuevasNotasPago.slice(0, BLUEPRINT_LIMITS.sesion.Notas_pago),
    });
  };

  return (
    <div
      className={`sm:col-span-2 lg:col-span-4 grid grid-cols-1 gap-4 ${
        mostrarMonto ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
      }`}
    >
      <div>
        <label className={labelClassName}>Tipo de monto</label>
        <select
          value={tipo}
          onChange={(e) => {
            const nuevoTipo = e.target.value as TipoMonto;
            emitir(nuevoTipo, monto, notasPago);
          }}
          aria-label="Tipo de monto"
          className="dinky-input-paper w-full px-3 py-2 text-sm"
        >
          {TIPOS_MONTO_OPCIONES.map((op) => (
            <option key={op} value={op}>
              {op}
            </option>
          ))}
        </select>
      </div>

      {mostrarMonto && (
        <div>
          <label className={labelClassName}>Monto</label>
          <div className="dinky-input-paper flex items-center overflow-hidden">
            <span
              aria-hidden="true"
              className="pl-3 pr-1.5 text-sm font-mono text-[var(--color-texto-oscuro-suave)] select-none"
            >
              $
            </span>
            <input
              type="number"
              min={0}
              step="any"
              inputMode="decimal"
              aria-label="Monto"
              value={monto}
              onChange={(e) => emitir(tipo, e.target.value, notasPago)}
              placeholder="0"
              className="w-full pr-3 pl-1 py-2 bg-transparent text-sm font-mono tabular-nums focus:outline-none text-[var(--color-texto-oscuro)]"
            />
          </div>
        </div>
      )}

      <div>
        <label className={labelClassName}>Notas de pago</label>
        <input
          type="text"
          maxLength={BLUEPRINT_LIMITS.sesion.Notas_pago}
          value={notasPago}
          onChange={(e) => emitir(tipo, monto, e.target.value)}
          placeholder="Seña, permuta, forma de pago..."
          className="dinky-input-paper w-full px-3 py-2 text-sm"
        />
      </div>
    </div>
  );
};
