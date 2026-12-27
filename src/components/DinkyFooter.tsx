import React from 'react';
import { Coins, Heart } from 'lucide-react';
import { BRAND_CONFIG } from '../config/marca';
import type { PerfilEstudio } from '../types/dinky';
import { DinkyLogo } from './DinkyLogo';

const NOTA_DONACION_DEFAULT =
  'Aporte voluntario de agradecimiento; no otorga funciones ni beneficios dentro de la app.';

export function resolverDatosDonacion(perfil?: Partial<PerfilEstudio> | null) {
  const paypal = (perfil?.paypalUrl ?? '').trim();
  const binance = (perfil?.binanceUrl ?? '').trim();
  const tieneAlgunEnlace = Boolean(paypal || binance);
  const activas = perfil?.donacionesActivas !== false && tieneAlgunEnlace;
  const nota = (perfil?.donacionesNota ?? '').trim() || NOTA_DONACION_DEFAULT;
  return { activas, paypal, binance, nota };
}

interface DinkyFooterProps {
  onAbrirPrivacidad: () => void;
  onAbrirTerminos: () => void;
  conSidebarDesktop?: boolean;
  perfilEstudio?: Partial<PerfilEstudio> | null;
}

export const DinkyFooter: React.FC<DinkyFooterProps> = ({
  onAbrirPrivacidad,
  onAbrirTerminos,
  conSidebarDesktop = false,
  perfilEstudio,
}) => {
  const anio = new Date().getFullYear();
  const donacion = resolverDatosDonacion(perfilEstudio);

  return (
    <footer
      className={`no-print w-full bg-[#141517] border-t border-[#6E7378]/30 text-[#B8BCC2] ${
        conSidebarDesktop ? 'md:pl-64' : ''
      }`}
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-5 py-5 sm:py-7 space-y-4 sm:space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <DinkyLogo className="h-10 w-10 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="font-display text-sm font-bold uppercase tracking-[0.16em] text-[#F5F5F3]">
                  {BRAND_CONFIG.nombreCorto}
                </span>
                <span className="font-script text-lg text-[#D4A373] leading-none">
                  {BRAND_CONFIG.subtitulo}
                </span>
              </div>
              <p className="text-[11px] font-serif italic text-[#8D929A] mt-0.5 leading-relaxed">
                {BRAND_CONFIG.eslogan}
              </p>
            </div>
          </div>

          <nav
            aria-label="Enlaces legales"
            className="flex flex-wrap items-center gap-x-4 sm:gap-x-5 gap-y-2 text-xs"
          >
            <a
              href="#privacidad"
              onClick={(e) => {
                e.preventDefault();
                onAbrirPrivacidad();
              }}
              className="text-[#D4A373] hover:text-[#F5F5F3] underline underline-offset-4 decoration-[#D4A373]/40 hover:decoration-[#F5F5F3]/70 transition-colors whitespace-nowrap"
            >
              Política de Privacidad
            </a>
            <span className="text-[#6E7378]/60 select-none" aria-hidden="true">
              ·
            </span>
            <a
              href="#terminos"
              onClick={(e) => {
                e.preventDefault();
                onAbrirTerminos();
              }}
              className="text-[#D4A373] hover:text-[#F5F5F3] underline underline-offset-4 decoration-[#D4A373]/40 hover:decoration-[#F5F5F3]/70 transition-colors whitespace-nowrap"
            >
              Términos de Servicio
            </a>
          </nav>
        </div>

        {/* Sección de apoyo voluntario */}
        {donacion.activas && (
          <div className="border-t border-white/10 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
            <p className="text-[10px] sm:text-[11px] text-[#8D929A] leading-relaxed">
              {donacion.nota}
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto sm:shrink-0">
              {donacion.paypal && (
                <a
                  href={donacion.paypal}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 sm:py-1.5 rounded-[4px] border border-[#D4A373]/55 bg-[#232629] hover:border-[#D4A373] hover:bg-[#2C2F33] text-[#F5F5F3] text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors text-center"
                >
                  <Heart className="w-3.5 h-3.5 text-[#D4A373] shrink-0" aria-hidden="true" />
                  <span>Apóyanos con una donación</span>
                </a>
              )}
              {donacion.binance && (
                <a
                  href={donacion.binance}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 sm:py-1.5 rounded-[4px] border border-[#6E7378]/60 bg-[#1B1D20] hover:border-[#D4A373]/80 hover:bg-[#26292D] text-[#F4F1EA] text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors text-center"
                >
                  <Coins className="w-3.5 h-3.5 text-[#D4A373] shrink-0" aria-hidden="true" />
                  <span>Donar con Binance</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-white/5 px-4 sm:px-5 py-2.5 text-center">
        <p className="text-[10px] font-mono tracking-wide text-[#6E7378]">
          © {anio} {BRAND_CONFIG.nombreEstudio} · Todos los derechos reservados
        </p>
      </div>
    </footer>
  );
};
