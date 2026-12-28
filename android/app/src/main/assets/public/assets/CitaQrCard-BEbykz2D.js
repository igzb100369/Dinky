import { Br as BRAND_CONFIG, Di as Download, Ji as require_react, Qi as __toESM, Wr as require_jsx_runtime, ci as QrCode, ki as Copy, mt as DinkyMotionButton, pi as MessageCircle, qi as createLucideIcon, ut as require_browser, zi as Check } from "./index-Cyie3Ftb.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Shuffle = createLucideIcon("shuffle", [
	["path", {
		d: "m18 14 4 4-4 4",
		key: "10pe0f"
	}],
	["path", {
		d: "m18 2 4 4-4 4",
		key: "pucp1d"
	}],
	["path", {
		d: "M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22",
		key: "1ailkh"
	}],
	["path", {
		d: "M2 6h1.972a4 4 0 0 1 3.6 2.2",
		key: "km57vx"
	}],
	["path", {
		d: "M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45",
		key: "os18l9"
	}]
]);
// src/components/CitaQrCard.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_browser = /* @__PURE__ */ __toESM(require_browser(), 1);
var import_jsx_runtime = require_jsx_runtime();
function construirUrlMiCita(sesionId, codigoCita) {
	const sesionLimpia = sesionId.trim().toUpperCase();
	const codigoLimpio = codigoCita.trim().toUpperCase();
	if (typeof window === "undefined") return `?vista=mi_cita&sesion=${encodeURIComponent(sesionLimpia)}&codigo=${encodeURIComponent(codigoLimpio)}`;
	return `${`${window.location.origin}${window.location.pathname}`}?${new URLSearchParams({
		vista: "mi_cita",
		sesion: sesionLimpia,
		codigo: codigoLimpio
	}).toString()}`;
}
var CitaQrCard = ({ sesionId, codigoCita, compact = false, telefonoCliente = "", nombreCliente = "", arquetipo = "", nombreTatuador = "" }) => {
	const [qrDataUrl, setQrDataUrl] = (0, import_react.useState)("");
	const [errorQr, setErrorQr] = (0, import_react.useState)(false);
	const [enlaceCopiado, setEnlaceCopiado] = (0, import_react.useState)(false);
	const sesionLimpia = sesionId.trim().toUpperCase();
	const codigoLimpio = codigoCita.trim().toUpperCase();
	const urlMiCita = construirUrlMiCita(sesionLimpia, codigoLimpio);
	const digitosTelefono = telefonoCliente.replace(/[^\d]/g, "");
	const lineasWhatsapp = [
		nombreCliente.trim() ? `Hola ${nombreCliente.trim()},` : "Hola,",
		`aquí tienes el acceso directo y código de tu cita en ${BRAND_CONFIG.nombreCorto}${nombreTatuador.trim() ? ` con ${nombreTatuador.trim()}` : ""}:`,
		"",
		`Sesión: ${sesionLimpia}`,
		`Código: ${codigoLimpio}`,
		arquetipo.trim() && arquetipo.trim() !== "No definido" ? `Arquetipo: ${arquetipo.trim()}` : "",
		"",
		"Consulta o gestiona tu cita aquí:",
		urlMiCita
	].filter((linea, idx, arr) => linea !== "" || idx > 0 && arr[idx - 1] !== "");
	const waHref = digitosTelefono ? `https://wa.me/${digitosTelefono}?text=${encodeURIComponent(lineasWhatsapp.join("\n"))}` : `https://wa.me/?text=${encodeURIComponent(lineasWhatsapp.join("\n"))}`;
	(0, import_react.useEffect)(() => {
		let cancelado = false;
		setErrorQr(false);
		import_browser.toDataURL(urlMiCita, {
			width: compact ? 168 : 208,
			margin: 2,
			errorCorrectionLevel: "M",
			color: {
				dark: "#181818",
				light: "#F4F1EA"
			}
		}).then((dataUrl) => {
			if (!cancelado) setQrDataUrl(dataUrl);
		}).catch(() => {
			if (!cancelado) setErrorQr(true);
		});
		return () => {
			cancelado = true;
		};
	}, [urlMiCita, compact]);
	if (!sesionLimpia || !codigoLimpio) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `dinky-paper-inset ${compact ? "p-4 flex flex-col sm:flex-row items-center gap-4" : "p-4 space-y-3 text-center"}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "shrink-0 flex items-center justify-center",
			children: qrDataUrl && !errorQr ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: qrDataUrl,
				alt: `Código QR para consultar la cita ${sesionLimpia}`,
				width: compact ? 128 : 168,
				height: compact ? 128 : 168,
				className: `border border-[#181818]/20 rounded-[4px] bg-[#F4F1EA] p-1.5 ${compact ? "w-32 h-32" : "w-40 h-40 mx-auto"}`
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `border border-[#181818]/20 rounded-[4px] bg-[#F4F1EA] flex flex-col items-center justify-center gap-1.5 text-xs text-[#55534D] ${compact ? "w-32 h-32" : "w-40 h-40 mx-auto"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, {
					className: "w-6 h-6 text-[#55534D]",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: errorQr ? "QR no disponible" : "Generando QR..." })]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `min-w-0 space-y-2 ${compact ? "flex-1 text-left" : ""}`,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-xs font-heading uppercase tracking-wider font-semibold text-[#181818]",
					children: "Acceso directo con código QR"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-[#55534D] leading-relaxed",
					children: [
						"Escanea para abrir ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "text-[#181818]",
							children: "Mi cita"
						}),
						" con tu sesión",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-[#181818]",
							children: sesionLimpia
						}),
						" y código",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-[#9E2A2B] font-semibold",
							children: codigoLimpio
						}),
						"."
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `flex flex-wrap items-center gap-2 pt-1 ${compact ? "" : "justify-center"}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: waHref,
							target: "_blank",
							rel: "noopener noreferrer",
							className: "px-3 py-1.5 border border-[#166534]/35 bg-[#F0FDF4] hover:bg-[#DCFCE7] text-xs font-semibold text-[#166534] rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
								className: "w-3.5 h-3.5",
								"aria-hidden": "true"
							}), "Enviar QR por WhatsApp"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DinkyMotionButton, {
							type: "button",
							onClick: () => {
								navigator.clipboard?.writeText(urlMiCita).then(() => {
									setEnlaceCopiado(true);
									setTimeout(() => setEnlaceCopiado(false), 2500);
								}).catch(() => {});
							},
							className: "px-3 py-1.5 border border-[#181818]/20 bg-white/80 hover:bg-white text-xs font-medium text-[#181818] rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap",
							children: enlaceCopiado ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
								className: "w-3.5 h-3.5 text-[#166534]",
								"aria-hidden": "true"
							}), "Enlace copiado"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, {
								className: "w-3.5 h-3.5",
								"aria-hidden": "true"
							}), "Copiar enlace"] })
						}),
						qrDataUrl && !errorQr && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: qrDataUrl,
							download: `${BRAND_CONFIG.prefijoArchivo}-${sesionLimpia}-${codigoLimpio}.png`,
							className: "px-3 py-1.5 border border-[#181818]/20 bg-white/80 hover:bg-white text-xs font-medium text-[#181818] rounded-[4px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
								className: "w-3.5 h-3.5",
								"aria-hidden": "true"
							}), "Descargar QR"]
						})
					]
				})
			]
		})]
	});
};
export { construirUrlMiCita as n, Shuffle as r, CitaQrCard as t };
