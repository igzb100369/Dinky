import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from '../../firebase';
import type { Sesion } from '../../types/dinky';
import {
  COSTOS_OPERATIVOS_DEFAULT,
  COSTOS_OPERATIVOS_LIMITS,
  type CostosOperativosConfig,
} from '../../utils/costoHoraEstadistico';
import { SERVICIOS_ESTUDIO_PRINCIPAL_ID } from './servicios';

export const COSTOS_OPERATIVOS_COL = 'costos_operativos';

function normalizarEstudioId(estudioId?: string): string {
  const limpio = (estudioId ?? SERVICIOS_ESTUDIO_PRINCIPAL_ID)
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, COSTOS_OPERATIVOS_LIMITS.estudioIdMax);
  return limpio || SERVICIOS_ESTUDIO_PRINCIPAL_ID;
}

function redondear2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function normalizarCostoOperativoDoc(
  raw: Record<string, unknown>,
  estudioId: string,
): CostosOperativosConfig {
  const mesa = Number(raw.costoMesaPorHora);
  const mano = Number(raw.manoDeObraPorHora);
  const margen = Number(raw.margenGanancia);
  const muestra = Number(raw.sesionesMuestra);
  const actualizadoEn =
    typeof raw.actualizadoEn === 'string'
      ? raw.actualizadoEn.trim().slice(0, 64)
      : '';

  return {
    estudioId,
    costoMesaPorHora:
      Number.isFinite(mesa) && mesa >= 0
        ? Math.min(COSTOS_OPERATIVOS_LIMITS.maxCostoHora, redondear2(mesa))
        : 0,
    manoDeObraPorHora:
      Number.isFinite(mano) && mano >= 0
        ? Math.min(COSTOS_OPERATIVOS_LIMITS.maxCostoHora, redondear2(mano))
        : 0,
    margenGanancia:
      Number.isFinite(margen) && margen >= 0
        ? Math.min(COSTOS_OPERATIVOS_LIMITS.maxMargenGanancia, redondear2(margen))
        : COSTOS_OPERATIVOS_DEFAULT.margenGanancia,
    sesionesMuestra:
      Number.isFinite(muestra) && muestra >= COSTOS_OPERATIVOS_LIMITS.minSesionesMuestra
        ? Math.min(COSTOS_OPERATIVOS_LIMITS.maxSesionesMuestra, Math.round(muestra))
        : (COSTOS_OPERATIVOS_DEFAULT.sesionesMuestra ?? 20),
    ...(actualizadoEn ? { actualizadoEn } : {}),
  };
}

export async function obtenerCostosOperativos(
  estudioId: string = SERVICIOS_ESTUDIO_PRINCIPAL_ID,
): Promise<{
  config: CostosOperativosConfig;
  existeEnDb: boolean;
}> {
  const id = normalizarEstudioId(estudioId);
  const docRef = doc(db, COSTOS_OPERATIVOS_COL, id);
  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      return {
        config: {
          ...COSTOS_OPERATIVOS_DEFAULT,
          estudioId: id,
        },
        existeEnDb: false,
      };
    }
    return {
      config: normalizarCostoOperativoDoc(
        snap.data() as Record<string, unknown>,
        id,
      ),
      existeEnDb: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${COSTOS_OPERATIVOS_COL}/${id}`);
  }
}

export async function guardarCostosOperativos(datos: {
  estudioId?: string;
  costoMesaPorHora: number;
  manoDeObraPorHora: number;
  margenGanancia: number;
  sesionesMuestra?: number;
}): Promise<CostosOperativosConfig> {
  const estudioId = normalizarEstudioId(datos.estudioId);
  const costoMesaPorHora = redondear2(Number(datos.costoMesaPorHora));
  const manoDeObraPorHora = redondear2(Number(datos.manoDeObraPorHora));
  const margenGanancia = redondear2(Number(datos.margenGanancia));
  const sesionesMuestraRaw = Number(datos.sesionesMuestra ?? 20);
  const sesionesMuestra = Number.isFinite(sesionesMuestraRaw)
    ? Math.round(sesionesMuestraRaw)
    : 20;

  if (
    !Number.isFinite(costoMesaPorHora) ||
    costoMesaPorHora < 0 ||
    costoMesaPorHora > COSTOS_OPERATIVOS_LIMITS.maxCostoHora
  ) {
    throw new Error(
      `El costo de mesa por hora debe estar entre 0 y ${COSTOS_OPERATIVOS_LIMITS.maxCostoHora}.`,
    );
  }
  if (
    !Number.isFinite(manoDeObraPorHora) ||
    manoDeObraPorHora < 0 ||
    manoDeObraPorHora > COSTOS_OPERATIVOS_LIMITS.maxCostoHora
  ) {
    throw new Error(
      `La mano de obra por hora debe estar entre 0 y ${COSTOS_OPERATIVOS_LIMITS.maxCostoHora}.`,
    );
  }
  if (
    !Number.isFinite(margenGanancia) ||
    margenGanancia < 0 ||
    margenGanancia > COSTOS_OPERATIVOS_LIMITS.maxMargenGanancia
  ) {
    throw new Error(
      `El margen de ganancia debe estar entre 0% y ${COSTOS_OPERATIVOS_LIMITS.maxMargenGanancia}%.`,
    );
  }
  if (
    sesionesMuestra < COSTOS_OPERATIVOS_LIMITS.minSesionesMuestra ||
    sesionesMuestra > COSTOS_OPERATIVOS_LIMITS.maxSesionesMuestra
  ) {
    throw new Error(
      `La muestra de sesiones debe estar entre ${COSTOS_OPERATIVOS_LIMITS.minSesionesMuestra} y ${COSTOS_OPERATIVOS_LIMITS.maxSesionesMuestra}.`,
    );
  }

  const actualizadoEn = new Date().toISOString();
  const payload: CostosOperativosConfig = {
    estudioId,
    costoMesaPorHora,
    manoDeObraPorHora,
    margenGanancia,
    sesionesMuestra,
    actualizadoEn,
  };

  try {
    await setDoc(doc(db, COSTOS_OPERATIVOS_COL, estudioId), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `${COSTOS_OPERATIVOS_COL}/${estudioId}`,
    );
  }
}

export async function obtenerSesionesRecientesParaPricing(
  maxSesiones: number = 40,
): Promise<Sesion[]> {
  const lim = Math.min(100, Math.max(1, Math.round(maxSesiones || 40)));
  try {
    const q = query(collection(db, 'sesiones'), limit(lim));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Sesion);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'sesiones');
  }
}
