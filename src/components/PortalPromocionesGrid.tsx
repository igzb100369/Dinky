import React from 'react';
import { ArrowUpRight, Handshake, Package, ShieldCheck, Sparkles } from 'lucide-react';

export interface ItemStockBajoResumen {
  id: string;
  nombre: string;
  categoria: string;
  faltante: number;
  unidad: string;
  sinStock: boolean;
}

export type VariantePortalPromocion =
  | 'inventario'
  | 'recordatorios'
  | 'hoy'
  | 'cliente_agenda';

interface PortalPromocionesGridProps {
  variante: VariantePortalPromocion;
  itemsBajoStock?: ItemStockBajoResumen[];
  totalAlertasActivas?: number;
  onAccionSecundaria?: () => void;
  etiquetaAccion?: string;
  tema?: 'papel' | 'oscuro';
  className?: string;
}

interface SlotEspacio {
  id: string;
  etiqueta: string;
  titulo: string;
  detalle: string;
  icono: React.ReactNode;
}

export const PortalPromocionesGrid: React.FC<PortalPromocionesGridProps> = ({
  variante,
  itemsBajoStock = [],
  totalAlertasActivas = 0,
  onAccionSecundaria,
  etiquetaAccion,
  tema = 'papel',
  className = '',
}) => {
  const esOscuro = tema === 'oscuro';

  let tituloSeccion = 'Espacio de aliados';
  let subtitulo =
    'Área diferenciada y opcional para futuras colaboraciones con proveedores y cuidado.';
  let slots: SlotEspacio[] = [];

  if (variante === 'inventario') {
    tituloSeccion = 'Espacio de aliados · Reposición';
    subtitulo =
      itemsBajoStock.length > 0
        ? 'Alineado discretamente a tus ítems con stock bajo para futuras opciones de reposición.'
        : 'Espacio reservado y aparte de tu inventario para futuras opciones de proveedores.';

    if (itemsBajoStock.length > 0) {
      slots = itemsBajoStock.slice(0, 3).map((it) => ({
        id: it.id,
        etiqueta: it.sinStock ? 'Sin stock · Aliado' : it.categoria,
        titulo: it.nombre,
        detalle: `Faltan ${it.faltante} ${it.unidad} · Disponible para catálogo de proveedor aliado.`,
        icono: <Package className="w-3.5 h-3.5 opacity-75 shrink-0" aria-hidden="true" />,
      }));
    } else {
      slots = [
        {
          id: 'inv-agujas',
          etiqueta: 'Agujas y cartuchos',
          titulo: 'Aliado de insumos',
          detalle: 'Espacio reservado para reposición de líneas, shaders y magnums.',
          icono: <Package className="w-3.5 h-3.5 opacity-75 shrink-0" aria-hidden="true" />,
        },
        {
          id: 'inv-tintas',
          etiqueta: 'Tintas y pigmentos',
          titulo: 'Aliado de pigmentos',
          detalle: 'Disponible según la proyección de tus recetas de estudio.',
          icono: <Sparkles className="w-3.5 h-3.5 opacity-75 shrink-0" aria-hidden="true" />,
        },
        {
          id: 'inv-bio',
          etiqueta: 'Bioseguridad',
          titulo: 'Aliado de barreras',
          detalle: 'Guantes, campos y apósitos para futuras colaboraciones.',
          icono: <ShieldCheck className="w-3.5 h-3.5 opacity-75 shrink-0" aria-hidden="true" />,
        },
      ];
    }
  } else if (variante === 'recordatorios') {
    tituloSeccion = 'Espacio de aliados · Recordatorios';
    subtitulo =
      totalAlertasActivas > 0
        ? `Separado de tus ${totalAlertasActivas} alerta(s) operativa(s); pensado para futuras opciones de reposición y post-cuidado.`
        : 'Área opcional separada de tus alertas para futuras colaboraciones de estudio.';
    slots = [
      {
        id: 'rem-reposicion',
        etiqueta: 'Reposición',
        titulo: 'Proveedores aliados',
        detalle: 'Opciones discretas de compra cuando necesites reponer materiales.',
        icono: <Package className="w-3.5 h-3.5 opacity-75 shrink-0" aria-hidden="true" />,
      },
      {
        id: 'rem-aftercare',
        etiqueta: 'Post-sesión',
        titulo: 'Cuidado recomendado',
        detalle: 'Espacio reservado para apósitos y cremas aliadas.',
        icono: <ShieldCheck className="w-3.5 h-3.5 opacity-75 shrink-0" aria-hidden="true" />,
      },
    ];
  } else if (variante === 'hoy') {
    tituloSeccion = 'Espacio de aliados del estudio';
    subtitulo =
      'Sección aparte y silenciosa al final de tu día para futuras colaboraciones de marcas o proveedores.';
    slots = [
      {
        id: 'hoy-insumos',
        etiqueta: 'Insumos',
        titulo: 'Colaboraciones de reposición',
        detalle: 'Espacio opcional para convenios de materiales del estudio.',
        icono: <Package className="w-3.5 h-3.5 opacity-75 shrink-0" aria-hidden="true" />,
      },
      {
        id: 'hoy-estudio',
        etiqueta: 'Comunidad',
        titulo: 'Marcas y talleres aliados',
        detalle: 'Separado de tu agenda, reloj y tareas operativas.',
        icono: <Handshake className="w-3.5 h-3.5 opacity-75 shrink-0" aria-hidden="true" />,
      },
    ];
  } else {
    tituloSeccion = 'Espacio de aliados · Cuidado';
    subtitulo =
      'Referencia opcional y separada de tu solicitud para recomendaciones de higiene y cicatrización.';
    slots = [
      {
        id: 'cli-bio',
        etiqueta: 'Bioseguridad',
        titulo: 'Aliado de higiene',
        detalle: 'Espacio opcional para marcas de barreras estériles.',
        icono: <ShieldCheck className="w-3.5 h-3.5 opacity-75 shrink-0" aria-hidden="true" />,
      },
      {
        id: 'cli-care',
        etiqueta: 'Aftercare',
        titulo: 'Aliado de cuidado posterior',
        detalle: 'Recomendaciones de cicatrización fuera del ritual.',
        icono: <Sparkles className="w-3.5 h-3.5 opacity-75 shrink-0" aria-hidden="true" />,
      },
    ];
  }

  return (
    <aside
      aria-label={tituloSeccion}
      className={`mt-2 pt-3 border-t ${
        esOscuro ? 'border-white/10' : 'border-[#181818]/10'
      } ${className}`}
    >
      <div
        className={`rounded-[4px] border p-3.5 sm:p-4 space-y-2.5 ${
          esOscuro
            ? 'border-white/10 bg-[#141517]/55 text-[#B8BCC2]'
            : 'border-[#181818]/12 bg-[#FAF8F3]/75 text-[#55534D]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Handshake
              className={`w-3.5 h-3.5 shrink-0 ${
                esOscuro ? 'text-[#C8B091]/80' : 'text-[#8C6D46]'
              }`}
              aria-hidden="true"
            />
            <h3
              className={`font-heading text-[10px] font-semibold uppercase tracking-[0.18em] ${
                esOscuro ? 'text-[#D8CBB8]' : 'text-[#4B443A]'
              }`}
            >
              {tituloSeccion}
            </h3>
            <span
              className={`text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded-[2px] border ${
                esOscuro
                  ? 'border-white/15 text-[#9CA3AF]'
                  : 'border-[#181818]/15 text-[#6E6A61]'
              }`}
            >
              Opcional
            </span>
          </div>

          {onAccionSecundaria && etiquetaAccion && (
            <button
              type="button"
              onClick={onAccionSecundaria}
              className={`text-[10px] font-medium inline-flex items-center gap-1 whitespace-nowrap hover:underline ${
                esOscuro ? 'text-[#C8B091]' : 'text-[#6B5436]'
              }`}
            >
              <span>{etiquetaAccion}</span>
              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
            </button>
          )}
        </div>

        <p className="text-[11px] leading-snug opacity-90">{subtitulo}</p>

        <div
          className={`grid grid-cols-1 gap-2 ${
            slots.length >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
          }`}
        >
          {slots.map((slot) => (
            <div
              key={slot.id}
              className={`px-3 py-2.5 rounded-[3px] border space-y-1 ${
                esOscuro
                  ? 'border-white/10 bg-[#1B1D20]/60'
                  : 'border-[#181818]/10 bg-white/55'
              }`}
            >
              <div
                className={`flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider ${
                  esOscuro ? 'text-[#C8B091]/85' : 'text-[#7A6142]'
                }`}
              >
                {slot.icono}
                <span className="truncate">{slot.etiqueta}</span>
              </div>
              <p
                className={`text-[11px] font-semibold leading-snug ${
                  esOscuro ? 'text-[#E5E2DC]' : 'text-[#2B2823]'
                }`}
              >
                {slot.titulo}
              </p>
              <p className="text-[10px] leading-snug opacity-85">{slot.detalle}</p>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
};
