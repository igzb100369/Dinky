import { $ as leerUltimoBackupLocal, Di as Download, Ji as require_react, Nr as formatFechaHora, Pi as CircleCheck, Q as guardarUltimoBackupLocal, Qi as __toESM, Si as HardDriveDownload, Wr as require_jsx_runtime, bi as Info, ei as ShieldCheck, et as limpiarSilencioAvisoBackup, gt as MetalBadge, mt as DinkyMotionButton, pt as BinderClip, qi as createLucideIcon, vt as useTranslation, zt as exportarBackupCompletoFirestore } from "./index-Cyie3Ftb.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Database = createLucideIcon("database", [
	["ellipse", {
		cx: "12",
		cy: "5",
		rx: "9",
		ry: "3",
		key: "msslwz"
	}],
	["path", {
		d: "M3 5V19A9 3 0 0 0 21 19V5",
		key: "1wlel7"
	}],
	["path", {
		d: "M3 12A9 3 0 0 0 21 12",
		key: "mv7ke4"
	}]
]);
// src/components/BackupView.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function formatearFechaHora(iso) {
	return formatFechaHora(iso, void 0, {
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit"
	});
}
function descargarJsonEnNavegador(nombreArchivo, contenidoJson) {
	const blob = new Blob([contenidoJson], { type: "application/json;charset=utf-8" });
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = nombreArchivo;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	setTimeout(() => {
		URL.revokeObjectURL(url);
	}, 1500);
}
var ETIQUETAS_COLECCIONES = [
	{
		clave: "clientes",
		titulo: "Clientes",
		descripcion: "Fichas completas, consentimientos y preferencias."
	},
	{
		clave: "sesiones",
		titulo: "Sesiones",
		descripcion: "Bloques I-V, arquetipos, piezas, pagos y notas."
	},
	{
		clave: "correos_unicos",
		titulo: "Correos únicos",
		descripcion: "Índice de unicidad por correo vinculado a clientes."
	},
	{
		clave: "contadores",
		titulo: "Contadores",
		descripcion: "Secuencias CLI-XXXX y SES-XXXX (documento dinky)."
	},
	{
		clave: "perfil_estudio",
		titulo: "Perfil del estudio",
		descripcion: "Datos de contacto, dirección y horarios públicos."
	},
	{
		clave: "clientes_recurrentes_publico",
		titulo: "Clientes recurrentes (proyección)",
		descripcion: "Proyección con hash para doble validación."
	},
	{
		clave: "citas_publicas",
		titulo: "Citas públicas",
		descripcion: "Proyección pública usada en \"Mi cita\"."
	},
	{
		clave: "sesion_codigos",
		titulo: "Códigos de sesión",
		descripcion: "Mapa privado Sesion_ID -> Codigo_cita."
	},
	{
		clave: "errores",
		titulo: "Errores",
		descripcion: "Registro técnico silencioso de incidencias."
	},
	{
		clave: "bloqueos",
		titulo: "Bloqueos de agenda",
		descripcion: "Viajes, descansos y bloques horarios reservados."
	},
	{
		clave: "artistas",
		titulo: "Artistas y roles",
		descripcion: "Cuentas del equipo del estudio y sus permisos."
	},
	{
		clave: "logs",
		titulo: "Historial de cambios",
		descripcion: "Registro de auditoría de modificaciones en sesiones."
	},
	{
		clave: "items",
		titulo: "Inventario (ítems)",
		descripcion: "Catálogo de materiales, stock actual, mínimos y precios."
	},
	{
		clave: "recetas",
		titulo: "Recetas por estilo",
		descripcion: "Materiales base y cantidades necesarias según estilo."
	},
	{
		clave: "movimientos",
		titulo: "Movimientos de inventario",
		descripcion: "Historial de entradas, salidas y ajustes de stock."
	},
	{
		clave: "proveedores",
		titulo: "Proveedores",
		descripcion: "Catálogo de proveedores, contactos, teléfonos y correos."
	},
	{
		clave: "parametros",
		titulo: "Parámetros del estudio",
		descripcion: "Costo por hora, margen, moneda base, tasa BCV y duración estándar (dinky)."
	}
];
var BackupView = ({ autoExportar = false, onAutoExportarConsumido, onBackupCompletado }) => {
	useTranslation();
	const [exportando, setExportando] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [ultimoExport, setUltimoExport] = (0, import_react.useState)(() => leerUltimoBackupLocal());
	const [descargaReciente, setDescargaReciente] = (0, import_react.useState)(null);
	const exportandoRef = (0, import_react.useRef)(false);
	const autoDisparadoRef = (0, import_react.useRef)(false);
	const onAutoConsumidoRef = (0, import_react.useRef)(onAutoExportarConsumido);
	onAutoConsumidoRef.current = onAutoExportarConsumido;
	const onBackupCompletadoRef = (0, import_react.useRef)(onBackupCompletado);
	onBackupCompletadoRef.current = onBackupCompletado;
	const diasDesdeUltimo = (0, import_react.useMemo)(() => {
		if (!ultimoExport?.exportadoEn) return null;
		const ms = Date.parse(ultimoExport.exportadoEn);
		if (!Number.isFinite(ms)) return null;
		return Math.floor((Date.now() - ms) / 864e5);
	}, [ultimoExport]);
	const handleExportarDatos = (0, import_react.useCallback)(async () => {
		if (exportandoRef.current) return;
		exportandoRef.current = true;
		setError(null);
		setDescargaReciente(null);
		setExportando(true);
		try {
			const resultado = await exportarBackupCompletoFirestore();
			const jsonFormateado = JSON.stringify(resultado.payload, null, 2);
			descargarJsonEnNavegador(resultado.nombreArchivo, jsonFormateado);
			const registro = {
				exportadoEn: resultado.exportadoEn,
				nombreArchivo: resultado.nombreArchivo,
				conteos: resultado.conteos
			};
			guardarUltimoBackupLocal(registro);
			limpiarSilencioAvisoBackup();
			setUltimoExport(registro);
			setDescargaReciente(resultado.nombreArchivo);
			onBackupCompletadoRef.current?.();
		} catch (err) {
			let msg = "No pudimos exportar los datos de Firestore. Intenta de nuevo.";
			if (err instanceof Error) {
				if (err.message.startsWith("{")) try {
					msg = JSON.parse(err.message).error || msg;
				} catch {
					msg = err.message;
				}
				else msg = err.message;
			}
			setError(msg);
		} finally {
			exportandoRef.current = false;
			setExportando(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		if (!autoExportar) {
			autoDisparadoRef.current = false;
			return;
		}
		if (autoDisparadoRef.current) return;
		autoDisparadoRef.current = true;
		onAutoConsumidoRef.current?.();
		handleExportarDatos();
	}, [autoExportar, handleExportarDatos]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "dinky-paper-sheet p-6 sm:p-8 space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BinderClip, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[#181818]/15 pb-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5 flex-wrap",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HardDriveDownload, {
							className: "w-5 h-5 text-[#9E2A2B]",
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-heading text-xl font-semibold uppercase tracking-wide text-[#181818]",
							children: "Respaldo manual de datos"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetalBadge, {
							label: "Spark · Sin Service Account",
							tono: "ok"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-[#55534D] mt-1.5 leading-relaxed max-w-2xl",
					children: "Exporta una copia completa en formato JSON directamente desde tu sesión autenticada de tatuador usando el SDK cliente de Firestore."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DinkyMotionButton, {
					type: "button",
					disabled: exportando,
					onClick: () => void handleExportarDatos(),
					className: "px-5 py-2.5 bg-[#181818] hover:bg-[#2A2C30] text-[#F5F5F3] text-sm font-medium rounded-[4px] disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap self-start",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
						className: "w-4 h-4",
						"aria-hidden": "true"
					}), exportando ? "Exportando datos..." : "Exportar ahora"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "note",
				className: `p-4 rounded-[4px] border text-xs leading-relaxed flex items-start gap-3 ${!ultimoExport || diasDesdeUltimo !== null && diasDesdeUltimo >= 7 ? "bg-[#FFFBEB] border-[#F59E0B] text-[#92400E]" : "bg-[#F4F1EA] border-[#181818]/20 text-[#181818]"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, {
					className: "w-4 h-4 shrink-0 mt-0.5 text-[#9E2A2B]",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-semibold",
						children: "Este backup es manual. Hazlo cada semana. Guárdalo en un lugar seguro (Google Drive, disco externo, etc.)."
					}), ultimoExport ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-[#55534D]",
						children: [
							"Último respaldo en este navegador:",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-[#181818]",
								children: formatearFechaHora(ultimoExport.exportadoEn)
							}),
							" ",
							"(",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono",
								children: ultimoExport.nombreArchivo
							}),
							")",
							diasDesdeUltimo !== null && diasDesdeUltimo >= 7 ? ` · Han pasado ${diasDesdeUltimo} días, te recomendamos exportar uno nuevo hoy.` : ""
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-[#55534D]",
						children: [
							"Aún no registras una descarga en este navegador. Haz clic en ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Exportar ahora" }),
							" para generar tu primer respaldo",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono",
								children: "dinky-backup-YYYY-MM-DD.json"
							}),
							"."
						]
					})]
				})]
			}),
			descargaReciente && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "status",
				className: "p-3.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-[4px] text-xs text-[#166534] flex items-center gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
					className: "w-4 h-4 shrink-0",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
					"Respaldo generado y descargado correctamente:",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
						className: "font-mono",
						children: descargaReciente
					}),
					"."
				] })]
			}),
			error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]",
				children: error
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 text-xs font-heading uppercase tracking-wider font-semibold text-[#181818]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Database, {
						className: "w-4 h-4 text-[#55534D]",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Colecciones incluidas en la exportación" })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3",
					children: ETIQUETAS_COLECCIONES.map((col) => {
						const total = ultimoExport?.conteos?.[col.clave];
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "dinky-paper-inset p-3.5 border border-[#181818]/15 space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-semibold text-[#181818]",
									children: col.titulo
								}), typeof total === "number" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-white/80 border border-[#181818]/15 text-[#181818] tabular-nums",
									children: total
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-[#55534D] leading-relaxed",
								children: col.descripcion
							})]
						}, col.clave);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pt-3 border-t border-[#181818]/15 flex items-start gap-2.5 text-[11px] text-[#55534D] leading-relaxed",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
					className: "w-4 h-4 shrink-0 mt-0.5 text-[#55534D]",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "El archivo se genera localmente en tu navegador con tu sesión verificada, sin usar credenciales de servidor ni llaves Service Account, y respeta íntegramente las reglas de seguridad de Firestore." })]
			})
		]
	});
};
export { BackupView };
