import { Cliente, PERFIL_ESTUDIO_INICIAL, PerfilEstudio, Sesion } from '../types/dinky';
import { obtenerFraseSecundariaArquetipo } from './narrativaRitual';

export function formatearInstagramUsuario(raw: string): string {
  const limpio = (raw ?? '').trim().replace(/^@+/, '');
  return limpio ? `@${limpio}` : '';
}

export function normalizarNumeroWhatsApp(raw: string): string {
  return (raw ?? '').replace(/[^\d]/g, '');
}

export function construirLineasSelloEstudio(
  perfil?: PerfilEstudio | null,
): { titulo: string; contacto: string; ubicacion: string } {
  const p = perfil ?? PERFIL_ESTUDIO_INICIAL;
  const nombreTatuador = (p.nombreTatuador ?? '').trim();
  const titulo =
    nombreTatuador && nombreTatuador.toUpperCase() !== 'DINKY'
      ? `DINKY Estudio de Tatuajes · ${nombreTatuador}`
      : 'DINKY Estudio de Tatuajes';

  const ig = formatearInstagramUsuario(p.instagram);
  const wa = (p.whatsapp ?? '').trim();
  const tel = (p.telefono ?? '').trim();
  const correo = (p.correo ?? '').trim();

  const partesContacto: string[] = [];
  if (ig) partesContacto.push(`IG: ${ig}`);
  if (wa) partesContacto.push(`WhatsApp: ${wa}`);
  if (tel && tel !== wa) partesContacto.push(`Tel: ${tel}`);
  if (correo) partesContacto.push(correo);

  const dir = (p.direccion ?? '').trim();
  const hor = (p.horarios ?? '').trim();
  const partesUbicacion: string[] = [];
  if (dir) partesUbicacion.push(dir);
  if (hor) partesUbicacion.push(`Horario: ${hor}`);

  return {
    titulo,
    contacto: partesContacto.join(' · '),
    ubicacion: partesUbicacion.join(' · '),
  };
}

export function construirMensajeEnvioArquetipo(opts: {
  sesion: Sesion;
  cliente: Cliente | null;
  perfil?: PerfilEstudio | null;
}): { asunto: string; cuerpo: string; whatsappUrl: string | null; mailtoUrl: string } {
  const { sesion, cliente, perfil } = opts;
  const nombreCliente = (cliente?.Nombre || sesion.Correo_cliente || 'hola').trim();
  const fraseSecundaria = obtenerFraseSecundariaArquetipo(sesion.Arquetipo);
  const sello = construirLineasSelloEstudio(perfil);

  const lineas = [
    `Hola ${nombreCliente},`,
    '',
    `Aquí tienes el resultado de tu ritual en ${sello.titulo}:`,
    '',
    `• Arquetipo: ${sesion.Arquetipo || 'No definido'}`,
    ...(sesion.Estilo_recomendado
      ? [`• Estilo recomendado: ${sesion.Estilo_recomendado}`]
      : []),
    ...(sesion.Tamaño_recomendado
      ? [`• Tamaño sugerido: ${sesion.Tamaño_recomendado}`]
      : []),
    ...(sesion.Frase_autor ? ['', sesion.Frase_autor] : []),
    ...(fraseSecundaria ? [fraseSecundaria] : []),
    '',
    'Cuando quieras coordinar tu fecha o conversar tu idea, escríbenos:',
    sello.titulo,
    ...(sello.contacto ? [sello.contacto] : []),
    ...(sello.ubicacion ? [sello.ubicacion] : []),
  ];

  const cuerpo = lineas.join('\n');
  const asunto = `Tu arquetipo en DINKY: ${sesion.Arquetipo || 'Resultado del ritual'}`;
  const mailtoUrl = `mailto:${encodeURIComponent(sesion.Correo_cliente)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;

  const telCliente = normalizarNumeroWhatsApp(cliente?.Teléfono || '');
  const whatsappUrl = telCliente
    ? `https://wa.me/${telCliente}?text=${encodeURIComponent(cuerpo)}`
    : null;

  return { asunto, cuerpo, whatsappUrl, mailtoUrl };
}
