import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { auth } from '../firebase';

interface ConsultaServicioRegistro {
  id: string;
  nombre: string;
  correo: string;
  interes: string;
  creadaEn: string;
  correoEnviado: boolean;
}

export const ConsultasServiciosPanelView: React.FC = () => {
  const [consultas, setConsultas] = useState<ConsultaServicioRegistro[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargarConsultas = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        throw new Error('Sesión de tatuador no disponible.');
      }

      const response = await fetch('/api/consultas-servicios', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = (await response.json().catch(() => ({}))) as {
        consultas?: ConsultaServicioRegistro[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(
          data.error || 'No pudimos cargar las consultas de servicios.',
        );
      }
      setConsultas(Array.isArray(data.consultas) ? data.consultas : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos cargar las consultas de servicios.',
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarConsultas();
  }, [cargarConsultas]);

  return (
    <section className="space-y-6">
      <div className="bg-white border border-[#E5E3DD] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#141413]">
            Consultas de servicios
          </h2>
          <p className="text-xs text-[#5C5B57] mt-0.5">
            Solicitudes recibidas desde la sección pública de Lienzo y Programa de referido.
          </p>
        </div>
        <button
          type="button"
          disabled={cargando}
          onClick={() => void cargarConsultas()}
          className="px-3.5 py-2 border border-[#E5E3DD] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#141413] rounded-lg inline-flex items-center gap-1.5 transition-colors disabled:opacity-60 whitespace-nowrap self-start sm:self-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${cargando ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          Actualizar
        </button>
      </div>

      {error && (
        <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      {cargando ? (
        <div className="bg-white border border-[#E5E3DD] rounded-xl p-10 text-center text-sm text-[#5C5B57]">
          Cargando consultas...
        </div>
      ) : consultas.length === 0 ? (
        <div className="bg-white border border-[#E5E3DD] rounded-xl p-10 text-center text-sm text-[#5C5B57]">
          Aún no hay consultas registradas desde Consulta de servicios.
        </div>
      ) : (
        <div className="space-y-4">
          {consultas.map((item) => {
            const fechaTexto = (() => {
              try {
                return new Date(item.creadaEn).toLocaleString('es-VE', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                });
              } catch {
                return item.creadaEn;
              }
            })();

            return (
              <article
                key={item.id}
                className="bg-white border border-[#E5E3DD] rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#E5E3DD] pb-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#141413]">
                      {item.nombre}
                    </h3>
                    <div className="text-xs text-[#5C5B57] flex flex-wrap items-center gap-2 mt-0.5">
                      <span>{item.correo}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{fechaTexto}</span>
                    </div>
                  </div>
                  <div className="text-xs text-[#5C5B57]">
                    {item.correoEnviado ? 'Correo enviado' : 'Solo registro en panel'}
                  </div>
                </div>
                <p className="text-sm text-[#141413] leading-relaxed whitespace-pre-line">
                  {item.interes}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
