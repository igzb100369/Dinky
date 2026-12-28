import { Fi as CircleAlert, Ii as ChevronUp, Ji as require_react, Nr as formatFechaHora, Pt as eliminarErrorLog, Qi as __toESM, Qr as Trash2, Ri as ChevronDown, Wr as require_jsx_runtime, fn as subscribeErrores, gt as MetalBadge, ii as Search, mt as DinkyMotionButton, pt as BinderClip, rt as obtenerMensajeCargaAleatorio, vt as useTranslation } from "./index-Cyie3Ftb.js";
// src/components/ErroresView.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function formatearFechaHora(iso, locale) {
	if (!iso) return "Reciente";
	return formatFechaHora(iso, locale, {
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit"
	});
}
var ErroresView = () => {
	useTranslation();
	const [errores, setErrores] = (0, import_react.useState)([]);
	const [cargando, setCargando] = (0, import_react.useState)(true);
	const [errorCarga, setErrorCarga] = (0, import_react.useState)(null);
	const [busqueda, setBusqueda] = (0, import_react.useState)("");
	const [filtroOrigen, setFiltroOrigen] = (0, import_react.useState)("todos");
	const [expandidos, setExpandidos] = (0, import_react.useState)({});
	const [eliminandoId, setEliminandoId] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		setCargando(true);
		const unsub = subscribeErrores((items) => {
			setErrores(items);
			setErrorCarga(null);
			setCargando(false);
		}, (err) => {
			setErrorCarga(err.message);
			setCargando(false);
		}, 50);
		return () => unsub();
	}, []);
	const erroresFiltrados = (0, import_react.useMemo)(() => {
		const term = busqueda.trim().toLowerCase();
		return errores.filter((item) => {
			if (filtroOrigen === "publico" && item.Usuario !== "público") return false;
			if (filtroOrigen === "estudio" && item.Usuario === "público") return false;
			if (!term) return true;
			return item.Mensaje.toLowerCase().includes(term) || item.Contexto.toLowerCase().includes(term) || item.Usuario.toLowerCase().includes(term) || item.id.toLowerCase().includes(term);
		});
	}, [
		errores,
		busqueda,
		filtroOrigen
	]);
	const toggleStack = (id) => {
		setExpandidos((prev) => ({
			...prev,
			[id]: !prev[id]
		}));
	};
	const handleEliminar = async (id) => {
		setEliminandoId(id);
		try {
			await eliminarErrorLog(id);
		} finally {
			setEliminandoId(null);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "dinky-paper-sheet p-6 sm:p-8 space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BinderClip, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#181818]/15 pb-5",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
							className: "w-5 h-5 text-[#9E2A2B]",
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-heading text-xl font-semibold uppercase tracking-wide text-[#181818]",
							children: "Errores registrados"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetalBadge, {
							label: `${errores.length} / 50`,
							tono: errores.length > 0 ? "alerta" : "ok"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-[#55534D] mt-1",
					children: "Últimos 50 fallos técnicos registrados de forma silenciosa en Firestore sin exponer detalles al cliente."
				})] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative flex-1 max-w-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
						className: "w-4 h-4 text-[#55534D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "search",
						value: busqueda,
						onChange: (e) => setBusqueda(e.target.value),
						placeholder: "Buscar por mensaje, contexto o usuario...",
						"aria-label": "Buscar errores",
						className: "dinky-input-paper w-full pl-9 pr-3.5 py-2 text-xs"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-1.5 flex-wrap",
					children: [
						{
							id: "todos",
							label: "Todos"
						},
						{
							id: "publico",
							label: "Público"
						},
						{
							id: "estudio",
							label: "Estudio"
						}
					].map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setFiltroOrigen(f.id),
						className: `px-3 py-1.5 text-xs font-medium rounded-[4px] border transition-colors whitespace-nowrap ${filtroOrigen === f.id ? "bg-[#181818] text-[#F5F5F3] border-[#181818]" : "bg-[#F4F1EA] text-[#55534D] border-[#181818]/20 hover:text-[#181818]"}`,
						children: f.label
					}, f.id))
				})]
			}),
			errorCarga && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-xs text-[#991B1B]",
				children: ["No se pudo cargar el historial de errores: ", errorCarga]
			}),
			cargando ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "py-10 text-center text-xs text-[#55534D]",
				children: obtenerMensajeCargaAleatorio()
			}) : erroresFiltrados.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "dinky-paper-inset p-8 text-center space-y-1.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-medium text-[#181818]",
					children: errores.length === 0 ? "Sin errores registrados." : "No hay errores que coincidan con tu filtro."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-[#55534D]",
					children: errores.length === 0 ? "Cuando ocurra un fallo de red, validación o permisos, aparecerá aquí automáticamente." : "Prueba limpiando la búsqueda o cambiando el filtro de origen."
				})]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-3",
				children: erroresFiltrados.map((item) => {
					const abierto = Boolean(expandidos[item.id]);
					const esPublico = item.Usuario === "público";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						className: "dinky-paper-inset p-4 space-y-2.5 border border-[#181818]/15",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 text-[11px]",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono tabular-nums text-[#55534D]",
												children: formatearFechaHora(item.Timestamp)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetalBadge, {
												label: item.Usuario,
												tono: esPublico ? "cobre" : "neutral"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-[#55534D]",
												children: item.id
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs font-semibold text-[#9E2A2B] break-words",
										children: item.Contexto
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DinkyMotionButton, {
									type: "button",
									disabled: eliminandoId === item.id,
									onClick: () => void handleEliminar(item.id),
									title: "Eliminar registro",
									className: "self-start px-2.5 py-1 border border-[#181818]/20 bg-white/80 hover:border-[#9E2A2B] hover:text-[#9E2A2B] text-[#55534D] text-[11px] font-medium rounded-[4px] inline-flex items-center gap-1 transition-colors whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, {
										className: "w-3 h-3",
										"aria-hidden": "true"
									}), "Descartar"]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-[#181818] bg-white/80 border border-[#181818]/12 rounded-[4px] p-3 font-mono break-words whitespace-pre-wrap",
								children: item.Mensaje
							}),
							item.Stack && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => toggleStack(item.id),
								className: "text-[11px] font-medium text-[#55534D] hover:text-[#181818] inline-flex items-center gap-1",
								children: abierto ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
									className: "w-3.5 h-3.5",
									"aria-hidden": "true"
								}), "Ocultar traza técnica"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
									className: "w-3.5 h-3.5",
									"aria-hidden": "true"
								}), "Ver traza técnica"] })
							}), abierto && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
								className: "mt-2 p-3 bg-[#181818] text-[#E6DEC8] text-[11px] rounded-[4px] overflow-x-auto max-h-48 whitespace-pre-wrap break-words",
								children: item.Stack
							})] })
						]
					}, item.id);
				})
			})
		]
	});
};
export { ErroresView };
