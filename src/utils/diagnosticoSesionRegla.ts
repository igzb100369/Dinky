import { extraerCmMaxDeTamano } from '../engine/archetypeEngine';

export const MENSAJE_SESION_DIAGNOSTICA_Q2 =
  'Por el tamaño y el detalle de tu pieza, te recomendamos una sesión diagnóstica antes de tatuar. Ahí definimos el diseño, la zona y las sesiones.';

export interface PiezaMedidaQ2 {
  Tamaño?: string;
  Bloque_III?: string;
}

export interface ResultadoReglaQ2 {
  requiere: boolean;
  totalCm: number;
  porTamano: boolean;
  porEstiloYDetalle: boolean;
  motivo: string;
  mensajeCliente: string;
}

export function evaluarSesionDiagnosticaQ2(input: {
  piezas?: PiezaMedidaQ2[];
  tamano?: string | null;
  tamanoRecomendado?: string | null;
  bloqueIII?: string | null;
  estiloRecomendado?: string | null;
  estilo?: string | null;
  estiloDeseado?: string | null;
  nivelDetalle?: string | null;
  nivelDetalleDeseado?: string | null;
}): ResultadoReglaQ2 {
  const listaPiezas =
    Array.isArray(input.piezas) && input.piezas.length > 0
      ? input.piezas
      : [
          {
            Tamaño: input.tamano || input.tamanoRecomendado || '',
            Bloque_III: input.bloqueIII || '',
          },
        ];

  let totalCm = 0;
  for (const pieza of listaPiezas) {
    const cm = extraerCmMaxDeTamano(
      (pieza.Tamaño ?? '').trim() || (input.tamanoRecomendado ?? '').trim(),
      (pieza.Bloque_III ?? '').trim() || (input.bloqueIII ?? '').trim(),
    );
    totalCm += cm;
  }
  totalCm = Math.round(totalCm * 10) / 10;

  const porTamano = totalCm > 30;

  const estilos = [
    input.estiloRecomendado ?? '',
    input.estilo ?? '',
    input.estiloDeseado ?? '',
  ]
    .map((s) => s.trim())
    .filter(Boolean);
  const textoEstilos = estilos.join(' ');
  const matchRealismo = /realismo/i.test(textoEstilos);
  const matchBlackwork = /blackwork/i.test(textoEstilos);
  const estiloCritico = matchRealismo || matchBlackwork;

  const detalles = [
    input.nivelDetalle ?? '',
    input.nivelDetalleDeseado ?? '',
  ]
    .map((d) => d.trim())
    .filter(Boolean)
    .join(' ');
  const detalleAlto =
    /(?:^|\b)(?:alto|alta|muy detallado|detallado extremo|extremo)(?:\b|$)/i.test(
      detalles,
    );

  const porEstiloYDetalle = estiloCritico && detalleAlto;
  const requiere = porTamano || porEstiloYDetalle;

  const etiquetaEstilo = matchRealismo
    ? 'Realismo'
    : matchBlackwork
      ? 'Blackwork'
      : '';

  let motivo =
    'No supera 30 cm ni combina Realismo/Blackwork con detalle alto.';
  if (porTamano && porEstiloYDetalle) {
    motivo = `Suma de piezas ${totalCm} cm (> 30 cm) y estilo ${etiquetaEstilo} con detalle alto.`;
  } else if (porTamano) {
    motivo = `La suma de tamaño de las piezas es ${totalCm} cm (> 30 cm).`;
  } else if (porEstiloYDetalle) {
    motivo = `Estilo ${etiquetaEstilo} con nivel de detalle alto.`;
  }

  return {
    requiere,
    totalCm,
    porTamano,
    porEstiloYDetalle,
    motivo,
    mensajeCliente: MENSAJE_SESION_DIAGNOSTICA_Q2,
  };
}
