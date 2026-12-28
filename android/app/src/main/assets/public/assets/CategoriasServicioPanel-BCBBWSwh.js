import { Ct as actualizarCategoriaServicio, Ji as require_react, Nt as eliminarCategoriaServicio, Qi as __toESM, Qr as Trash2, St as SERVICIOS_ESTUDIO_PRINCIPAL_ID, Ti as Eye, Wr as require_jsx_runtime, _i as LoaderCircle, kt as crearCategoriaServicio, mt as DinkyMotionButton, pt as BinderClip, qt as inicializarCategoriasServicioDefault, si as RefreshCw, ui as Plus, un as reordenarCategoriasServicio, vt as useTranslation, zi as Check } from "./index-Cyie3Ftb.js";
import { i as ArrowDown, n as EyeOff, r as ArrowUp, t as FolderKanban } from "./ConsultasServiciosPanelView-D12FXP6g.js";
// src/components/CategoriasServicioPanel.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var MAX_CATEGORIAS = 16;
var CategoriasServicioPanel = ({ estudioId = SERVICIOS_ESTUDIO_PRINCIPAL_ID, categorias, existeEnDb, servicios, onCategoriasChange, onRecargar }) => {
	const { t } = useTranslation();
	const [nuevaNombre, setNuevaNombre] = (0, import_react.useState)("");
	const [borradoresNombre, setBorradoresNombre] = (0, import_react.useState)({});
	const [confirmarEliminarId, setConfirmarEliminarId] = (0, import_react.useState)(null);
	const [ocupadoId, setOcupadoId] = (0, import_react.useState)(null);
	const [creando, setCreando] = (0, import_react.useState)(false);
	const [aviso, setAviso] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	const conteoServiciosPorCat = (0, import_react.useMemo)(() => {
		const mapa = /* @__PURE__ */ new Map();
		for (const s of servicios) mapa.set(s.categoria, (mapa.get(s.categoria) ?? 0) + 1);
		return mapa;
	}, [servicios]);
	const asegurarBaseEnFirestore = async () => {
		if (existeEnDb) return categorias.map((c, idx) => ({
			...c,
			orden: idx,
			activa: c.activa !== false,
			estudioId
		}));
		const sembradas = await inicializarCategoriasServicioDefault(estudioId, categorias);
		onCategoriasChange(sembradas, true);
		return sembradas;
	};
	const handleInicializarPropias = async () => {
		setError(null);
		setAviso(null);
		setOcupadoId("__init__");
		try {
			onCategoriasChange(await inicializarCategoriasServicioDefault(estudioId, categorias), true);
			setAviso(t("categorias.savedInitial"));
		} catch (err) {
			setError(err instanceof Error ? err.message : "No pudimos guardar las categorías iniciales en Firestore.");
		} finally {
			setOcupadoId(null);
		}
	};
	const handleCrear = async () => {
		const nombre = nuevaNombre.trim().slice(0, 60);
		if (!nombre) return;
		if (categorias.length >= MAX_CATEGORIAS) {
			setError(t("categorias.errMax", { max: MAX_CATEGORIAS }));
			return;
		}
		setError(null);
		setAviso(null);
		setCreando(true);
		try {
			const base = await asegurarBaseEnFirestore();
			const creada = await crearCategoriaServicio({
				nombre,
				orden: base.length,
				activa: true,
				estudioId,
				existentesIds: base.map((c) => c.id)
			});
			onCategoriasChange([...base, creada].map((c, idx) => ({
				...c,
				orden: idx
			})), true);
			setNuevaNombre("");
			setAviso(t("categorias.created", { name: creada.nombre }));
		} catch (err) {
			setError(err instanceof Error ? err.message : "No pudimos crear la categoría en Firestore.");
		} finally {
			setCreando(false);
		}
	};
	const handleGuardarNombre = async (cat) => {
		const draft = (borradoresNombre[cat.id] ?? cat.nombre).trim().slice(0, 60);
		if (!draft) {
			setError(t("categorias.errEmpty"));
			return;
		}
		if (draft === cat.nombre.trim()) {
			setBorradoresNombre((prev) => {
				const next = { ...prev };
				delete next[cat.id];
				return next;
			});
			return;
		}
		setError(null);
		setAviso(null);
		setOcupadoId(cat.id);
		try {
			const base = await asegurarBaseEnFirestore();
			await actualizarCategoriaServicio(cat.id, { nombre: draft }, estudioId);
			onCategoriasChange(base.map((c) => c.id === cat.id ? {
				...c,
				nombre: draft
			} : c), true);
			setBorradoresNombre((prev) => {
				const next = { ...prev };
				delete next[cat.id];
				return next;
			});
			setAviso(t("categorias.renamed", { name: draft }));
		} catch (err) {
			setError(err instanceof Error ? err.message : "No pudimos renombrar la categoría.");
		} finally {
			setOcupadoId(null);
		}
	};
	const handleToggleActiva = async (cat) => {
		const nuevoEstado = !(cat.activa !== false);
		setError(null);
		setAviso(null);
		setOcupadoId(cat.id);
		try {
			const base = await asegurarBaseEnFirestore();
			await actualizarCategoriaServicio(cat.id, { activa: nuevoEstado }, estudioId);
			onCategoriasChange(base.map((c) => c.id === cat.id ? {
				...c,
				activa: nuevoEstado
			} : c), true);
			setAviso(nuevoEstado ? `Categoría "${cat.nombre}" activada (visible en el portal público).` : `Categoría "${cat.nombre}" desactivada (oculta en el portal público).`);
		} catch (err) {
			setError(err instanceof Error ? err.message : "No pudimos actualizar la visibilidad de la categoría.");
		} finally {
			setOcupadoId(null);
		}
	};
	const handleMover = async (id, direccion) => {
		const idx = categorias.findIndex((c) => c.id === id);
		const destino = idx + direccion;
		if (idx < 0 || destino < 0 || destino >= categorias.length) return;
		setError(null);
		setAviso(null);
		setOcupadoId(id);
		try {
			const copia = [...categorias];
			const [movida] = copia.splice(idx, 1);
			copia.splice(destino, 0, movida);
			onCategoriasChange(await reordenarCategoriasServicio(copia, estudioId), true);
			setAviso(t("categorias.orderUpdated"));
		} catch (err) {
			setError(err instanceof Error ? err.message : "No pudimos reordenar las categorías.");
		} finally {
			setOcupadoId(null);
		}
	};
	const handleEliminar = async (cat) => {
		const usados = conteoServiciosPorCat.get(cat.id) ?? 0;
		if (usados > 0) {
			setConfirmarEliminarId(null);
			setError(t("categorias.errHasServices", {
				name: cat.nombre,
				count: usados,
				noun: usados === 1 ? t("categorias.serviceSingle") : t("categorias.servicePlural")
			}));
			return;
		}
		if (categorias.length <= 1) {
			setConfirmarEliminarId(null);
			setError(t("categorias.errMinOne"));
			return;
		}
		setError(null);
		setAviso(null);
		setOcupadoId(cat.id);
		setConfirmarEliminarId(null);
		try {
			const base = await asegurarBaseEnFirestore();
			await eliminarCategoriaServicio(cat.id, estudioId);
			const restantes = base.filter((c) => c.id !== cat.id).map((c, idx) => ({
				...c,
				orden: idx
			}));
			onCategoriasChange(await reordenarCategoriasServicio(restantes, estudioId), true);
			setAviso(t("categorias.deleted", { name: cat.nombre }));
		} catch (err) {
			setError(err instanceof Error ? err.message : "No pudimos eliminar la categoría.");
		} finally {
			setOcupadoId(null);
		}
	};
	const activasCount = categorias.filter((c) => c.activa !== false).length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "dinky-paper-sheet p-4 sm:p-6 space-y-5 max-w-4xl",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BinderClip, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3 border-b border-[#181818]/15 pb-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
						className: "font-heading text-sm font-semibold uppercase tracking-wider text-[#181818] inline-flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FolderKanban, {
							className: "w-4 h-4 text-[#6B4E2A]",
							"aria-hidden": "true"
						}), t("categorias.title")]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-[#55534D] mt-0.5",
						children: t("categorias.subtitle")
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[10px] font-mono uppercase px-2 py-1 rounded-[3px] border border-[#181818]/15 bg-white text-[#55534D]",
						children: t("categorias.activeCount", {
							active: activasCount,
							total: categorias.length
						})
					}), onRecargar && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => void onRecargar(),
						className: "px-2.5 py-1 border border-[#181818]/20 bg-white hover:border-[#8C6D46] text-[#181818] text-[11px] font-medium rounded-[4px] inline-flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
							className: "w-3 h-3",
							"aria-hidden": "true"
						}), t("common.reload")]
					})]
				})]
			}),
			!existeEnDb && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-[5px] border border-[#8C6D46]/40 bg-[#FAF5EB] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-[#5A4326] leading-relaxed",
					children: t("categorias.defaultNotice")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: ocupadoId === "__init__",
					onClick: () => void handleInicializarPropias(),
					className: "px-3 py-2 bg-[#6B4E2A] hover:bg-[#573E20] disabled:opacity-60 text-white text-xs font-semibold rounded-[4px] whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5",
					children: [ocupadoId === "__init__" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
						className: "w-3.5 h-3.5 animate-spin",
						"aria-hidden": "true"
					}), t("categorias.saveDefaultAsOwn")]
				})]
			}),
			aviso && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "status",
				"aria-live": "polite",
				className: "rounded-[4px] border border-[#86EFAC] bg-[#F0FDF4] px-3 py-2 text-xs text-[#166534]",
				children: aviso
			}),
			error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "alert",
				className: "rounded-[4px] border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]",
				children: error
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						htmlFor: "nueva-categoria-nombre",
						className: "sr-only",
						children: t("categorias.newLabel")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						id: "nueva-categoria-nombre",
						type: "text",
						"aria-required": "true",
						value: nuevaNombre,
						maxLength: 60,
						onChange: (e) => setNuevaNombre(e.target.value),
						onKeyDown: (e) => {
							if (e.key === "Enter") {
								e.preventDefault();
								handleCrear();
							}
						},
						placeholder: t("categorias.newPlaceholder"),
						className: "dinky-input-paper flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DinkyMotionButton, {
						type: "button",
						onClick: () => void handleCrear(),
						disabled: !nuevaNombre.trim() || creando || categorias.length >= MAX_CATEGORIAS,
						className: "px-4 py-2 bg-[#181818] hover:bg-[#2A2C30] disabled:opacity-50 text-[#F5F5F3] text-xs font-semibold rounded-[4px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap",
						children: [creando ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
							className: "w-3.5 h-3.5 animate-spin text-[#D4A373]",
							"aria-hidden": "true"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
							className: "w-3.5 h-3.5 text-[#D4A373]",
							"aria-hidden": "true"
						}), t("categorias.createBtn")]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "space-y-2",
				children: categorias.map((cat, idx) => {
					const usados = conteoServiciosPorCat.get(cat.id) ?? 0;
					const activa = cat.activa !== false;
					const valorInput = borradoresNombre[cat.id] ?? cat.nombre;
					const nombreModificado = valorInput.trim() !== cat.nombre.trim();
					const ocupado = ocupadoId === cat.id;
					const bloqueoEliminar = usados > 0 || categorias.length <= 1;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: `dinky-paper-inset p-3 rounded-[5px] flex flex-col lg:flex-row lg:items-center gap-2.5 transition-opacity ${activa ? "" : "opacity-80 bg-[#ECEAE4]"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 flex-1 min-w-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-[10px] font-semibold text-[#6B4E2A] w-5 text-center shrink-0",
									children: idx + 1
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: valorInput,
									maxLength: 60,
									onChange: (e) => setBorradoresNombre((prev) => ({
										...prev,
										[cat.id]: e.target.value
									})),
									onKeyDown: (e) => {
										if (e.key === "Enter") {
											e.preventDefault();
											handleGuardarNombre(cat);
										}
									},
									"aria-label": `Nombre de categoría ${cat.nombre}`,
									className: "dinky-input-paper flex-1 min-w-0 px-2.5 py-1.5 text-xs sm:text-sm font-medium bg-white"
								}),
								nombreModificado && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: ocupado || !valorInput.trim(),
									onClick: () => void handleGuardarNombre(cat),
									title: "Guardar nuevo nombre",
									className: "px-2 py-1.5 bg-[#9E2A2B] hover:bg-[#822223] disabled:opacity-50 text-white text-[10px] font-semibold rounded-[4px] inline-flex items-center gap-1 shrink-0 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
										className: "w-3 h-3",
										"aria-hidden": "true"
									}), "Guardar"]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between lg:justify-end gap-2 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-[10px] font-mono text-[#55534D] px-2 py-1 rounded-[3px] border border-[#181818]/15 bg-white/85 whitespace-nowrap",
									children: [
										usados,
										" ",
										usados === 1 ? t("categorias.serviceSingle") : t("categorias.servicePlural")
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: ocupado,
									onClick: () => void handleToggleActiva(cat),
									title: activa ? t("common.active") : t("common.hidden"),
									className: `min-h-[30px] px-2.5 py-1 rounded-[3px] border text-[10px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${activa ? "border-[#86EFAC] bg-[#F0FDF4] text-[#166534] hover:bg-[#DCFCE7]" : "border-[#B8B4AA] bg-white text-[#4A4842] hover:border-[#6B4E2A]"}`,
									children: activa ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
										className: "w-3 h-3",
										"aria-hidden": "true"
									}), t("common.active")] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, {
										className: "w-3 h-3",
										"aria-hidden": "true"
									}), t("common.hidden")] })
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: idx <= 0 || ocupado,
										onClick: () => void handleMover(cat.id, -1),
										title: "Subir categoría",
										"aria-label": `Subir ${cat.nombre}`,
										className: "min-w-[32px] min-h-[32px] p-1.5 inline-flex items-center justify-center rounded-[4px] border border-[#181818]/25 bg-white hover:border-[#6B4E2A] disabled:opacity-35",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, {
											className: "w-3.5 h-3.5",
											"aria-hidden": "true"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: idx >= categorias.length - 1 || ocupado,
										onClick: () => void handleMover(cat.id, 1),
										title: "Bajar categoría",
										"aria-label": `Bajar ${cat.nombre}`,
										className: "min-w-[32px] min-h-[32px] p-1.5 inline-flex items-center justify-center rounded-[4px] border border-[#181818]/25 bg-white hover:border-[#6B4E2A] disabled:opacity-35",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, {
											className: "w-3.5 h-3.5",
											"aria-hidden": "true"
										})
									}),
									confirmarEliminarId === cat.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: ocupado,
											onClick: () => void handleEliminar(cat),
											className: "min-h-[30px] px-2.5 py-1 bg-[#991B1B] text-white text-[10px] font-semibold rounded-[3px] whitespace-nowrap",
											children: "Sí, eliminar"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setConfirmarEliminarId(null),
											className: "min-h-[30px] px-2.5 py-1 border border-[#181818]/25 bg-white text-[#181818] text-[10px] rounded-[3px]",
											children: "No"
										})]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: bloqueoEliminar || ocupado,
										onClick: () => setConfirmarEliminarId(cat.id),
										title: usados > 0 ? `No se puede eliminar: tiene ${usados} ${usados === 1 ? "servicio asociado" : "servicios asociados"}` : categorias.length <= 1 ? "Debe existir al menos una categoría" : "Eliminar categoría",
										"aria-label": `Eliminar ${cat.nombre}`,
										className: "min-w-[32px] min-h-[32px] p-1.5 inline-flex items-center justify-center rounded-[4px] border border-[#FCA5A5] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#991B1B] disabled:opacity-35 disabled:cursor-not-allowed",
										children: ocupado ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
											className: "w-3.5 h-3.5 animate-spin",
											"aria-hidden": "true"
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, {
											className: "w-3.5 h-3.5",
											"aria-hidden": "true"
										})
									})
								]
							})]
						})]
					}, cat.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-[11px] text-[#55534D]",
				children: t("categorias.deleteHint")
			})
		]
	});
};
export { CategoriasServicioPanel };
