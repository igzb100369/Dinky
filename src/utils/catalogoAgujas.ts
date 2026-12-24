import type { CategoriaItemInventario } from '../types/dinky';

export type FamiliaAgujaId =
  | 'RL'
  | 'RS'
  | 'M1'
  | 'RM'
  | 'M2'
  | 'F'
  | 'RT'
  | 'FT'
  | 'DT';

export interface FamiliaAgujaPreset {
  id: FamiliaAgujaId;
  etiqueta: string;
  grupo: 'aguja' | 'punta';
  descripcion: string;
  categoriaSugerida: CategoriaItemInventario;
  calibres: readonly string[];
  /** Prefijo de punta sugerida para máquina de bobina cuando se elige aguja tradicional. */
  puntaSugeridaPrefijo?: 'RT' | 'FT' | 'DT';
}

export const FAMILIAS_AGUJAS_PRESETS: readonly FamiliaAgujaPreset[] = [
  {
    id: 'RL',
    etiqueta: 'RL · Línea',
    grupo: 'aguja',
    descripcion: 'Round Liner (trazo y detalle fino)',
    categoriaSugerida: 'Aguja',
    calibres: ['1RL', '3RL', '5RL', '7RL', '9RL', '11RL', '14RL', '18RL'],
    puntaSugeridaPrefijo: 'RT',
  },
  {
    id: 'RS',
    etiqueta: 'RS · Sombra',
    grupo: 'aguja',
    descripcion: 'Round Shader (sombreado suave y relleno pequeño)',
    categoriaSugerida: 'Aguja',
    calibres: ['3RS', '5RS', '7RS', '9RS', '11RS', '14RS'],
    puntaSugeridaPrefijo: 'RT',
  },
  {
    id: 'M1',
    etiqueta: 'M1 · Magnum',
    grupo: 'aguja',
    descripcion: 'Magnum clásica (sombra media y relleno sólido)',
    categoriaSugerida: 'Aguja',
    calibres: ['5M1', '7M1', '9M1', '11M1', '13M1', '15M1', '17M1', '23M1'],
    puntaSugeridaPrefijo: 'FT',
  },
  {
    id: 'RM',
    etiqueta: 'RM · Magnum Curva',
    grupo: 'aguja',
    descripcion: 'Round / Curved Magnum (degradados suaves / Soft Edge)',
    categoriaSugerida: 'Aguja',
    calibres: ['5RM', '7RM', '9RM', '11RM', '13RM', '15RM', '17RM', '23RM'],
    puntaSugeridaPrefijo: 'FT',
  },
  {
    id: 'M2',
    etiqueta: 'M2 · Magnum Doble',
    grupo: 'aguja',
    descripcion: 'Double Stack Magnum (empaque denso de tinta)',
    categoriaSugerida: 'Aguja',
    calibres: ['7M2', '9M2', '11M2', '13M2', '15M2'],
    puntaSugeridaPrefijo: 'FT',
  },
  {
    id: 'F',
    etiqueta: 'F · Flat',
    grupo: 'aguja',
    descripcion: 'Flat plana (líneas anchas y bordes rectos)',
    categoriaSugerida: 'Aguja',
    calibres: ['5F', '7F', '9F', '11F', '15F'],
    puntaSugeridaPrefijo: 'FT',
  },
  {
    id: 'RT',
    etiqueta: 'RT · Punta Redonda',
    grupo: 'punta',
    descripcion: 'Punta para bobina (compatible con RL y RS)',
    categoriaSugerida: 'Maquinaria',
    calibres: ['1RT', '3RT', '5RT', '7RT', '9RT', '11RT', '14RT', '18RT'],
  },
  {
    id: 'FT',
    etiqueta: 'FT · Punta Plana',
    grupo: 'punta',
    descripcion: 'Punta para bobina (compatible con Magnum y Flat)',
    categoriaSugerida: 'Maquinaria',
    calibres: ['5FT', '7FT', '9FT', '11FT', '13FT', '15FT', '17FT', '23FT'],
  },
  {
    id: 'DT',
    etiqueta: 'DT · Punta Diamante',
    grupo: 'punta',
    descripcion: 'Punta de diamante para bobina (estabilidad en RL/RS)',
    categoriaSugerida: 'Maquinaria',
    calibres: ['3DT', '5DT', '7DT', '9DT', '11DT', '14DT'],
  },
] as const;

export function extraerNumeroCalibre(calibre: string): string {
  const m = calibre.match(/^(\d+)/);
  return m ? m[1] : '';
}

export function sugerirPuntasBobina(
  familiaId: FamiliaAgujaId,
  calibre: string,
): string[] {
  const numero = extraerNumeroCalibre(calibre);
  if (!numero) return [];
  if (familiaId === 'RL' || familiaId === 'RS') {
    return [`${numero}RT`, `${numero}DT`];
  }
  if (
    familiaId === 'M1' ||
    familiaId === 'RM' ||
    familiaId === 'M2' ||
    familiaId === 'F'
  ) {
    return [`${numero}FT`];
  }
  return [];
}

export function construirNombreItemDesdePreset(params: {
  categoria: CategoriaItemInventario;
  familia: FamiliaAgujaPreset;
  calibre: string;
  puntaBobina?: string;
}): { nombre: string; notaConfig: string } {
  const { categoria, familia, calibre, puntaBobina } = params;
  const punta = (puntaBobina ?? '').trim().toUpperCase();

  if (familia.grupo === 'punta') {
    return {
      nombre: `Punta bobina ${calibre} (${familia.etiqueta.split('·')[1]?.trim() ?? familia.id})`,
      notaConfig: `Configuración: ${calibre} · ${familia.descripcion}`,
    };
  }

  const prefijo = categoria === 'Cartucho' ? 'Cartucho' : 'Aguja';
  const sufijoFamilia = familia.etiqueta.split('·')[1]?.trim() ?? familia.id;
  const textoPunta = punta ? ` + Punta ${punta}` : '';
  return {
    nombre: `${prefijo} ${calibre} (${sufijoFamilia})${textoPunta}`,
    notaConfig: `Configuración: ${calibre} (${familia.descripcion})${
      punta ? ` · Punta bobina: ${punta}` : ''
    }`,
  };
}

export function aplicarNotaConfiguracion(
  notasActuales: string,
  notaConfig: string,
): string {
  const lineas = (notasActuales ?? '')
    .split('\n')
    .filter((l) => !l.trim().startsWith('Configuración:'));
  const limpia = lineas.join('\n').trim();
  return limpia ? `${notaConfig}\n${limpia}` : notaConfig;
}
