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
  notasSesion: string;
  onChange: (cambio: { Monto_acordado: string; Notas_sesión: string }) => void;
  labelClassName?: string;
}

const REGEX_TAG_PAGO =
  /(?:^|\r?\n)\[Pago:\s*(Fijo|Por sesión|A convenir|Permuta|Seña \+ saldo)\](?:[ \t]*([^\r\n]*))?$/;

const TIPOS_CON_MONTO: ReadonlySet<TipoMonto> = new Set([
  'Fijo',
  'Por sesión',
  'Seña + saldo',
]);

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

export function separarNotasYPago(notasSesion: string): {
  notasGenerales: string;
  tipoGuardado: TipoMonto | null;
  notasPago: string;
} {
  const texto = notasSesion || '';
  const match = texto.match(REGEX_TAG_PAGO);
  if (!match) {
    return {
      notasGenerales: texto,
      tipoGuardado: null,
      notasPago: '',
    };
  }
  const idx = match.index ?? texto.length;
  const notasGenerales = texto.slice(0, idx).replace(/\r?\n$/, '');
  return {
    notasGenerales,
    tipoGuardado: match[1] as TipoMonto,
    notasPago: (match[2] ?? '').trimStart(),
  };
}

export function combinarNotasYPago(
  notasGenerales: string,
  tipo: TipoMonto,
  notasPago: string,
): string {
  const general = notasGenerales.replace(/\r?\n$/, '');
  const notaLimpia = notasPago.replace(/[\r\n]+/g, ' ');
  const necesitaTag = tipo !== 'Fijo' || Boolean(notaLimpia.trim());
  if (!necesitaTag) {
    return general.slice(0, BLUEPRINT_LIMITS.sesion.Notas_sesión);
  }
  const tag = notaLimpia
    ? `[Pago: ${tipo}] ${notaLimpia}`
    : `[Pago: ${tipo}]`;
  const maxGeneral = Math.max(
    0,
    BLUEPRINT_LIMITS.sesion.Notas_sesión - tag.length - (general ? 1 : 0),
  );
  const generalRecortado = general.slice(0, maxGeneral);
  return generalRecortado ? `${generalRecortado}\n${tag}` : tag;
}

export function obtenerNotasGenerales(notasSesion: string): string {
  return quitarBloqueVerbalizacionDeNotas(
    separarNotasYPago(notasSesion).notasGenerales,
  );
}

export function actualizarNotasGeneralesConPago(
  notasSesionActual: string,
  nuevasNotasGenerales: string,
): string {
  const verb = extraerVerbalizacion(notasSesionActual);
  const { tipoGuardado, notasPago } = separarNotasYPago(notasSesionActual);
  const conPago = tipoGuardado
    ? combinarNotasYPago(nuevasNotasGenerales, tipoGuardado, notasPago)
    : nuevasNotasGenerales.slice(0, BLUEPRINT_LIMITS.sesion.Notas_sesión);
  return actualizarVerbalizacionEnNotas(conPago, verb);
}

function parsearEstadoPago(
  montoAcordado: string,
  notasSesion: string,
): {
  tipo: TipoMonto;
  monto: string;
  notasPago: string;
  notasGenerales: string;
} {
  const { notasGenerales, tipoGuardado, notasPago } =
    separarNotasYPago(notasSesion);
  const rawMonto = (montoAcordado || '').trim();
  const sinMoneda = limpiarNumeroPuro(rawMonto);
  const montoNumerico = esNumeroValido(sinMoneda)
    ? sinMoneda.replace(',', '.')
    : '';

  if (tipoGuardado) {
    return {
      tipo: tipoGuardado,
      monto: TIPOS_CON_MONTO.has(tipoGuardado) ? montoNumerico : '',
      notasPago,
      notasGenerales,
    };
  }

  if (!rawMonto) {
    return {
      tipo: 'Fijo',
      monto: '',
      notasPago: '',
      notasGenerales,
    };
  }

  if (montoNumerico) {
    return {
      tipo: 'Fijo',
      monto: montoNumerico,
      notasPago: '',
      notasGenerales,
    };
  }

  return {
    tipo: 'A convenir',
    monto: '',
    notasPago: rawMonto,
    notasGenerales,
  };
}

export const MontoAcordadoField: React.FC<MontoAcordadoFieldProps> = ({
  montoAcordado,
  notasSesion,
  onChange,
  labelClassName = 'block text-xs font-medium text-[#141413] mb-1',
}) => {
  const { tipo, monto, notasPago, notasGenerales } = parsearEstadoPago(
    montoAcordado,
    notasSesion,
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
      Notas_sesión: combinarNotasYPago(
        notasGenerales,
        nuevoTipo,
        nuevasNotasPago,
      ),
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
          className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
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
          <div className="flex items-center bg-white border border-[#E5E3DD] rounded-lg focus-within:border-[#141413] overflow-hidden">
            <span
              aria-hidden="true"
              className="pl-3 pr-1.5 text-sm font-mono text-[#5C5B57] select-none"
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
              className="w-full pr-3 pl-1 py-2 bg-transparent text-sm font-mono tabular-nums focus:outline-none"
            />
          </div>
        </div>
      )}

      <div>
        <label className={labelClassName}>Notas de pago</label>
        <input
          type="text"
          value={notasPago}
          onChange={(e) => emitir(tipo, monto, e.target.value)}
          placeholder="Seña, permuta, forma de pago..."
          className="w-full px-3 py-2 bg-white border border-[#E5E3DD] rounded-lg text-sm focus:outline-none focus:border-[#141413]"
        />
      </div>
    </div>
  );
};
