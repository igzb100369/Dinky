const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/jspdf.es.min-DAKcA8hX.js","assets/index-Cyie3Ftb.js","assets/index-DTD83jQw.css"])))=>i.map(i=>d[i]);
import { Br as BRAND_CONFIG, D as obtenerGuiaTatuajeArquetipo, Di as Download, E as obtenerFraseSecundariaArquetipo, Ji as require_react, Qi as __toESM, Ri as ChevronDown, Wr as require_jsx_runtime, Yi as __vitePreload, g as construirLineasSelloEstudio, gt as MetalBadge, jn as extraerVerbalizacion, jr as obtenerPerfilArquetipo, k as obtenerRecomendacionesArquetipo, li as Printer, lt as DinkyLogo, mt as DinkyMotionButton, ni as Share2, pt as BinderClip, wi as FileDown, y as AVISO_REFERENCIA_CULTURAL } from "./index-Cyie3Ftb.js";
import { a as obtenerCartaRitualVisual, r as CartaRitualVisual } from "./cartasVisuales-CtFUcIgK.js";
import { _ as dibujarLogoDinkyCanvas, b as dibujarSelloLacre, c as FORMATOS_CEDULA_IMAGEN, d as cargarImagenCartaRitual, f as cargarImagenLogoDinky, g as dibujarImagenEnmarcada, h as dibujarFondoPapiroCarta, i as descargarOCompartirImagen, m as dibujarBocetosArquetipo, p as cargarImagenReversoCarta, u as cargarImagenArquetipo, v as dibujarMarcoTripleCarta, x as obtenerPaletaArquetipo, y as dibujarOrnamentoDivisor } from "./cedulaImagen-CnzApmV2.js";
// src/components/CedulaAutorCard.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function envolverTexto(ctx, texto, maxAncho) {
	const palabras = texto.split(" ");
	const lineas = [];
	let lineaActual = "";
	for (const palabra of palabras) {
		const prueba = lineaActual ? `${lineaActual} ${palabra}` : palabra;
		if (ctx.measureText(prueba).width > maxAncho && lineaActual) {
			lineas.push(lineaActual);
			lineaActual = palabra;
		} else lineaActual = prueba;
	}
	if (lineaActual) lineas.push(lineaActual);
	return lineas;
}
var CedulaAutorCard = ({ sesion, cliente, perfilEstudio, accionesExtra, avisoExtra }) => {
	const [recomendacionesAbiertas, setRecomendacionesAbiertas] = (0, import_react.useState)(false);
	const [generandoPdf, setGenerandoPdf] = (0, import_react.useState)(false);
	const [errorPdf, setErrorPdf] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		setErrorPdf(null);
	}, [sesion.ID_sesion]);
	const nombreCliente = cliente?.Nombre || sesion.Correo_cliente;
	const esNoDefinido = !sesion.Arquetipo || sesion.Arquetipo === "No definido";
	const perfil = obtenerPerfilArquetipo(sesion.Arquetipo);
	const fraseSecundaria = obtenerFraseSecundariaArquetipo(sesion.Arquetipo);
	const selloEstudio = construirLineasSelloEstudio(perfilEstudio);
	const verbalizacion = extraerVerbalizacion(sesion.Notas_sesión);
	const figuraVerbalizada = sesion.Nombre_V || verbalizacion.Sintesis_figura || verbalizacion.Intento_1 || verbalizacion.Intento_2 || "";
	const recomendacion = !esNoDefinido ? obtenerRecomendacionesArquetipo({
		arquetipo: sesion.Arquetipo,
		estilo: sesion.Estilo_recomendado || sesion.Estilo,
		tamano: sesion.Tamaño_recomendado || sesion.Tamaño,
		zona: sesion.Zona || sesion.Piezas?.[0]?.Zona,
		etapaEmocional: perfil?.Etapa_proceso,
		figuraVerbalizada
	}) : null;
	const consistenciaDisplay = sesion.Consistencia ? typeof sesion.Consistencia_puntaje === "number" ? `${sesion.Consistencia} (${sesion.Consistencia_puntaje}/6)` : sesion.Consistencia : "—";
	const handleImprimir = () => {
		window.print();
	};
	const renderizarCanvasCedula = (reversoImg = null) => {
		const canvas = document.createElement("canvas");
		const baseHeight = perfil ? 1060 : 900;
		canvas.width = 1200;
		canvas.height = baseHeight;
		const ctx = canvas.getContext("2d");
		if (!ctx) return null;
		let lineasSecundaria = [];
		if (fraseSecundaria) {
			ctx.font = "italic 18px Georgia, serif";
			lineasSecundaria = envolverTexto(ctx, fraseSecundaria, 1e3).slice(0, 3);
		}
		const extraFraseSecundaria = lineasSecundaria.length > 0 ? 22 + lineasSecundaria.length * 26 : 0;
		const extraSelloEstudio = 128 + (selloEstudio.contacto ? 44 : 0) + (selloEstudio.ubicacion ? 44 : 0);
		let offsetExtra = 0;
		let lineasNombreV = [];
		if (sesion.Nombre_V) {
			const etiquetaFigura = "Figura verbalizada: ";
			ctx.font = "500 16px sans-serif";
			const etiquetaAncho = ctx.measureText(etiquetaFigura).width;
			const maxLinea1 = 1008 - etiquetaAncho;
			const maxLinea2 = 1008;
			ctx.font = "600 16px sans-serif";
			const palabras = sesion.Nombre_V.trim().split(/\s+/).filter(Boolean);
			const truncarConPuntos = (texto, maxAncho) => {
				if (ctx.measureText(texto).width <= maxAncho) return texto;
				let recorte = texto;
				while (recorte.length > 0 && ctx.measureText(`${recorte}...`).width > maxAncho) recorte = recorte.slice(0, -1);
				return `${recorte.trimEnd()}...`;
			};
			let linea1 = "";
			let idx = 0;
			while (idx < palabras.length) {
				const prueba = linea1 ? `${linea1} ${palabras[idx]}` : palabras[idx];
				if (ctx.measureText(prueba).width <= maxLinea1) {
					linea1 = prueba;
					idx += 1;
				} else break;
			}
			if (idx < palabras.length) {
				const restante = palabras.slice(idx).join(" ");
				let linea2 = "";
				let j = idx;
				while (j < palabras.length) {
					const prueba = linea2 ? `${linea2} ${palabras[j]}` : palabras[j];
					if (ctx.measureText(prueba).width <= maxLinea2) {
						linea2 = prueba;
						j += 1;
					} else break;
				}
				if (j < palabras.length) linea2 = truncarConPuntos(linea2 ? `${linea2} ${palabras.slice(j).join(" ")}` : restante, maxLinea2);
				if (linea1) lineasNombreV = [{
					texto: linea1,
					x: 96 + etiquetaAncho,
					y: 316
				}, {
					texto: linea2,
					x: 96,
					y: 338
				}];
				else lineasNombreV = [{
					texto: linea2,
					x: 96,
					y: 338
				}];
				offsetExtra = 22;
			} else if (linea1) lineasNombreV = [{
				texto: linea1,
				x: 96 + etiquetaAncho,
				y: 316
			}];
		}
		const piezasLista = sesion.Piezas && sesion.Piezas.length > 1 ? sesion.Piezas : [];
		const extraPiezas = piezasLista.length > 0 ? 64 + piezasLista.length * 34 : 0;
		const bloquesRecCedula = [];
		let extraRecomendaciones = 0;
		if (recomendacion) {
			ctx.font = "600 15px sans-serif";
			const pTrad = envolverTexto(ctx, recomendacion.tradicion, 1008).slice(0, 2);
			ctx.font = "500 16px sans-serif";
			const p1 = envolverTexto(ctx, recomendacion.narrativaBreveCedula.parrafo1, 1008).slice(0, 2);
			const p2 = envolverTexto(ctx, recomendacion.narrativaBreveCedula.parrafo2, 1008).slice(0, 3);
			const p4 = envolverTexto(ctx, recomendacion.narrativaBreveCedula.parrafo4, 1008).slice(0, 2);
			ctx.font = "italic 14px sans-serif";
			const pAviso = envolverTexto(ctx, AVISO_REFERENCIA_CULTURAL, 1008).slice(0, 2);
			if (pTrad.length > 0) bloquesRecCedula.push({
				lineas: pTrad,
				color: "#9E2A2B",
				font: "600 15px sans-serif",
				altoLinea: 22,
				espacioAntes: 0
			});
			if (p1.length > 0) bloquesRecCedula.push({
				lineas: p1,
				color: "#181818",
				font: "500 16px sans-serif",
				altoLinea: 23,
				espacioAntes: 8
			});
			if (p2.length > 0) bloquesRecCedula.push({
				lineas: p2,
				color: "#181818",
				font: "500 16px sans-serif",
				altoLinea: 23,
				espacioAntes: 8
			});
			if (p4.length > 0) bloquesRecCedula.push({
				lineas: p4,
				color: "#9E2A2B",
				font: "500 16px sans-serif",
				altoLinea: 23,
				espacioAntes: 8
			});
			if (pAviso.length > 0) bloquesRecCedula.push({
				lineas: pAviso,
				color: "#55534D",
				font: "italic 14px sans-serif",
				altoLinea: 20,
				espacioAntes: 10
			});
			extraRecomendaciones = 88 + bloquesRecCedula.reduce((acc, bloque, idx) => acc + (idx > 0 ? bloque.espacioAntes : 0) + bloque.lineas.length * bloque.altoLinea, 0);
		}
		canvas.height = baseHeight + offsetExtra + extraPiezas + extraRecomendaciones + extraFraseSecundaria + extraSelloEstudio;
		ctx.fillStyle = "#141517";
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		const paletaCed = obtenerPaletaArquetipo(sesion.Arquetipo);
		dibujarFondoPapiroCarta(ctx, 48, 48, 1104, canvas.height - 96, reversoImg, .42);
		dibujarMarcoTripleCarta(ctx, 48, 1200, canvas.height, paletaCed);
		dibujarBocetosArquetipo(ctx, 66, 66, 1068, canvas.height - 132, sesion.Arquetipo);
		ctx.fillStyle = "#181818";
		ctx.font = "700 38px \"Cinzel\", Georgia, serif";
		ctx.fillText(BRAND_CONFIG.nombreCorto, 96, 126);
		ctx.fillStyle = "#9E2A2B";
		ctx.font = "italic 30px \"Alex Brush\", Georgia, cursive";
		ctx.fillText(BRAND_CONFIG.subtitulo, 96, 160);
		ctx.fillStyle = "#55534D";
		ctx.font = "500 16px monospace";
		const meta = `${sesion.ID_sesion} · ${sesion.Fecha_sesión || "Sin fecha"}`;
		const metaWidth = ctx.measureText(meta).width;
		ctx.fillText(meta, 1104 - metaWidth, 122);
		ctx.fillStyle = "#55534D";
		ctx.font = "600 13px sans-serif";
		const docLabel = "CÉDULA DE AUTOR";
		const docLabelW = ctx.measureText(docLabel).width;
		ctx.fillText(docLabel, 1104 - docLabelW, 148);
		ctx.strokeStyle = "rgba(24, 24, 24, 0.18)";
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.moveTo(96, 192);
		ctx.lineTo(1104, 192);
		ctx.stroke();
		ctx.fillStyle = "#55534D";
		ctx.font = "600 13px sans-serif";
		ctx.fillText("PORTADOR DE LA PIEZA", 96, 244);
		ctx.fillStyle = "#181818";
		ctx.font = "600 28px sans-serif";
		ctx.fillText(nombreCliente, 96, 282);
		if (sesion.Nombre_V) {
			ctx.fillStyle = "#55534D";
			ctx.font = "500 16px sans-serif";
			ctx.fillText("Figura verbalizada: ", 96, 316);
			ctx.fillStyle = "#181818";
			ctx.font = "600 16px sans-serif";
			for (const linea of lineasNombreV) ctx.fillText(linea.texto, linea.x, linea.y);
		}
		ctx.fillStyle = "#55534D";
		ctx.font = "600 13px sans-serif";
		ctx.fillText("ARQUETIPO REVELADO", 96, 354 + offsetExtra);
		ctx.fillStyle = "#9E2A2B";
		ctx.font = "700 46px \"Cinzel\", Georgia, serif";
		ctx.fillText((sesion.Arquetipo || "No definido").toUpperCase(), 96, 408 + offsetExtra);
		if (perfil) {
			ctx.fillStyle = "#55534D";
			ctx.font = "600 13px sans-serif";
			const etapaEtiqueta = "ETAPA DEL PROCESO";
			const etapaEtiquetaW = ctx.measureText(etapaEtiqueta).width;
			ctx.fillText(etapaEtiqueta, 1104 - etapaEtiquetaW, 354 + offsetExtra);
			ctx.fillStyle = "#181818";
			ctx.font = "600 22px sans-serif";
			const etapaW = ctx.measureText(perfil.Etapa_proceso).width;
			ctx.fillText(perfil.Etapa_proceso, 1104 - etapaW, 392 + offsetExtra);
		}
		const campos = [
			["Consistencia", consistenciaDisplay],
			["Estilo recomendado", sesion.Estilo_recomendado || "—"],
			["Tamaño recomendado", sesion.Tamaño_recomendado || "—"],
			["Sesiones recomendadas", sesion.Sesiones_recomendadas || "—"],
			["Presupuesto estimado", sesion.Presupuesto_estimado || "—"],
			["Figura (Nombre_V)", sesion.Nombre_V || "—"]
		];
		let x = 96;
		let y = 474 + offsetExtra;
		const colW = 336;
		campos.forEach(([etiqueta, valor], idx) => {
			if (idx === 3) {
				x = 96;
				y += 96;
			}
			ctx.fillStyle = "#55534D";
			ctx.font = "500 14px sans-serif";
			ctx.fillText(etiqueta, x, y);
			ctx.fillStyle = "#181818";
			ctx.font = "600 21px sans-serif";
			ctx.fillText(valor, x, y + 30);
			x += colW;
		});
		let cursorY = 660 + offsetExtra;
		if (piezasLista.length > 0) {
			ctx.strokeStyle = "rgba(24, 24, 24, 0.16)";
			ctx.beginPath();
			ctx.moveTo(96, cursorY);
			ctx.lineTo(1104, cursorY);
			ctx.stroke();
			ctx.fillStyle = "#55534D";
			ctx.font = "600 13px sans-serif";
			ctx.fillText(`DESGLOSE DE PIEZAS (${piezasLista.length})`, 96, cursorY + 32);
			piezasLista.forEach((p, idx) => {
				const py = cursorY + 62 + idx * 34;
				ctx.fillStyle = "#181818";
				ctx.font = "600 16px sans-serif";
				const detallePieza = `Pieza ${idx + 1}: ${p.Zona || "Zona por definir"} · ${p.Tamaño || "Tamaño por definir"}${p.Arquetipo && p.Arquetipo !== "No definido" ? ` · ${p.Arquetipo}` : ""}`;
				ctx.fillText(detallePieza, 96, py);
			});
			cursorY += extraPiezas;
		}
		if (perfil) {
			ctx.strokeStyle = "rgba(24, 24, 24, 0.16)";
			ctx.beginPath();
			ctx.moveTo(96, cursorY);
			ctx.lineTo(1104, cursorY);
			ctx.stroke();
			ctx.fillStyle = "#55534D";
			ctx.font = "600 13px sans-serif";
			ctx.fillText("RESPUESTA SOCIAL", 96, cursorY + 38);
			ctx.fillStyle = "#181818";
			ctx.font = "500 20px sans-serif";
			envolverTexto(ctx, perfil.Respuesta_social, 1e3).slice(0, 3).forEach((linea, idx) => {
				ctx.fillText(linea, 96, cursorY + 72 + idx * 30);
			});
			cursorY += 160;
		}
		if (recomendacion) {
			ctx.strokeStyle = "rgba(24, 24, 24, 0.16)";
			ctx.beginPath();
			ctx.moveTo(96, cursorY);
			ctx.lineTo(1104, cursorY);
			ctx.stroke();
			ctx.fillStyle = "#55534D";
			ctx.font = "600 13px sans-serif";
			ctx.fillText("LO QUE TE RECOMENDAMOS", 96, cursorY + 34);
			let recY = cursorY + 64;
			bloquesRecCedula.forEach((bloque, bIdx) => {
				if (bIdx > 0) recY += bloque.espacioAntes;
				ctx.font = bloque.font;
				ctx.fillStyle = bloque.color;
				bloque.lineas.forEach((linea) => {
					ctx.fillText(linea, 96, recY);
					recY += bloque.altoLinea;
				});
			});
			cursorY += extraRecomendaciones;
		}
		ctx.strokeStyle = "rgba(24, 24, 24, 0.16)";
		ctx.beginPath();
		ctx.moveTo(96, cursorY);
		ctx.lineTo(1104, cursorY);
		ctx.stroke();
		ctx.fillStyle = "#55534D";
		ctx.font = "600 13px sans-serif";
		ctx.fillText("FRASE DE AUTOR", 96, cursorY + 40);
		ctx.fillStyle = "#181818";
		ctx.font = "italic 22px Georgia, serif";
		const lineasPrincipales = envolverTexto(ctx, sesion.Frase_autor || "Sin diagnóstico calculado.", 1e3).slice(0, 3);
		lineasPrincipales.forEach((linea, idx) => {
			ctx.fillText(linea, 96, cursorY + 78 + idx * 32);
		});
		if (lineasSecundaria.length > 0) {
			const secundariaY = cursorY + 78 + lineasPrincipales.length * 32 + 12;
			ctx.fillStyle = "#55534D";
			ctx.font = "italic 18px Georgia, serif";
			lineasSecundaria.forEach((linea, idx) => {
				ctx.fillText(linea, 96, secundariaY + idx * 26);
			});
		}
		const selloBaseY = cursorY + 78 + lineasPrincipales.length * 32 + extraFraseSecundaria + 28;
		ctx.strokeStyle = "rgba(24, 24, 24, 0.16)";
		ctx.beginPath();
		ctx.moveTo(96, selloBaseY);
		ctx.lineTo(1104, selloBaseY);
		ctx.stroke();
		ctx.fillStyle = "#55534D";
		ctx.font = "600 12px sans-serif";
		ctx.fillText("SELLO DEL ESTUDIO · CONTACTO Y REDES", 96, selloBaseY + 32);
		ctx.fillStyle = "#181818";
		ctx.font = "italic 30px \"Alex Brush\", Georgia, cursive";
		ctx.fillText(selloEstudio.titulo, 96, selloBaseY + 66);
		let selloCursorY = selloBaseY + 92;
		ctx.fillStyle = "#55534D";
		ctx.font = "500 14px sans-serif";
		if (selloEstudio.contacto) {
			const lineasContacto = envolverTexto(ctx, selloEstudio.contacto, 780).slice(0, 2);
			for (const lc of lineasContacto) {
				ctx.fillText(lc, 96, selloCursorY);
				selloCursorY += 22;
			}
		}
		if (selloEstudio.ubicacion) {
			const lineasUbi = envolverTexto(ctx, selloEstudio.ubicacion, 780).slice(0, 2);
			for (const lu of lineasUbi) {
				ctx.fillText(lu, 96, selloCursorY);
				selloCursorY += 22;
			}
		}
		const sealX = 1042;
		const sealY = selloBaseY + 66;
		ctx.fillStyle = "#232629";
		ctx.beginPath();
		ctx.arc(sealX, sealY, 38, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = "#6E7378";
		ctx.lineWidth = 2;
		ctx.stroke();
		ctx.strokeStyle = "#D4A373";
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.arc(sealX, sealY, 31, 0, Math.PI * 2);
		ctx.stroke();
		ctx.fillStyle = "#F5F5F3";
		ctx.font = "700 11px \"Cinzel\", Georgia, serif";
		const dinkySealW = ctx.measureText(BRAND_CONFIG.nombreCorto).width;
		ctx.fillText(BRAND_CONFIG.nombreCorto, sealX - dinkySealW / 2, sealY + 4);
		return canvas;
	};
	const cargarImagenOpcional = (src) => new Promise((resolve) => {
		if (!src) {
			resolve(null);
			return;
		}
		const img = new Image();
		img.onload = () => resolve(img);
		img.onerror = () => resolve(null);
		img.src = src;
	});
	const cargarRecursosVisualesCanvas = async (canvas) => {
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		const logoImg = await cargarImagenLogoDinky();
		if (logoImg) dibujarLogoDinkyCanvas(ctx, logoImg, 342, 92, 74, { radio: 8 });
		const cartaBloqueII = obtenerCartaRitualVisual(sesion.Bloque_II || "");
		if (cartaBloqueII?.imagenUrl) {
			const cartaImg = await cargarImagenOpcional(cartaBloqueII.imagenUrl);
			if (cartaImg) {
				const boxH = 144;
				const boxW = Math.round(boxH * (385 / 600));
				const x = 1012;
				const y = 178;
				ctx.save();
				const scale = Math.max(boxW / Math.max(cartaImg.width, 1), boxH / Math.max(cartaImg.height, 1));
				const sw = boxW / scale;
				const sh = boxH / scale;
				const sx = (cartaImg.width - sw) / 2;
				const sy = (cartaImg.height - sh) / 2;
				ctx.drawImage(cartaImg, sx, sy, sw, sh, x, y, boxW, boxH);
				ctx.strokeStyle = "rgba(200, 125, 85, 0.8)";
				ctx.lineWidth = 1.5;
				ctx.strokeRect(x, y, boxW, boxH);
				ctx.restore();
			}
		}
	};
	const cargarFirmaTatuadorCanvas = async (canvas) => {
		const firma = sesion.Firma_tatuador?.trim();
		if (!firma) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		await new Promise((resolve) => {
			const img = new Image();
			img.onload = () => {
				const boxW = 220;
				const boxH = 66;
				const x = 790;
				const y = canvas.height - 132;
				const ratio = Math.min(boxW / Math.max(img.width, 1), boxH / Math.max(img.height, 1));
				const dw = img.width * ratio;
				const dh = img.height * ratio;
				ctx.drawImage(img, x + (boxW - dw) / 2, y + (boxH - dh) / 2, dw, dh);
				ctx.fillStyle = "#55534D";
				ctx.font = "600 10px sans-serif";
				const label = "FIRMA DE AUTOR";
				ctx.fillText(label, x + (boxW - ctx.measureText(label).width) / 2, y + boxH + 14);
				resolve();
			};
			img.onerror = () => resolve();
			img.src = firma;
		});
	};
	const handleDescargarPng = async () => {
		if (document.fonts?.ready) await document.fonts.ready.catch(() => {});
		const reversoImg = await cargarImagenReversoCarta();
		const canvas = renderizarCanvasCedula(reversoImg);
		if (!canvas) return;
		await cargarRecursosVisualesCanvas(canvas);
		await cargarFirmaTatuadorCanvas(canvas);
		const url = canvas.toDataURL("image/png");
		const link = document.createElement("a");
		link.href = url;
		link.download = `${BRAND_CONFIG.prefijoArchivo}-Cedula-${sesion.ID_sesion}.png`;
		link.click();
	};
	const handleDescargarSocial = async (formato) => {
		if (document.fonts?.ready) await document.fonts.ready.catch(() => {});
		const esWA = formato === "estado_wa";
		const formatoBase = esWA ? "historia" : formato;
		const dim = FORMATOS_CEDULA_IMAGEN[formatoBase];
		const esCuadrado = formatoBase === "cuadricula";
		const [reversoImg, logoImg, arquetipoImg, imgI, imgII, imgIII, imgIV] = await Promise.all([
			cargarImagenReversoCarta(),
			cargarImagenLogoDinky(),
			!esNoDefinido ? cargarImagenArquetipo(sesion.Arquetipo) : Promise.resolve(null),
			cargarImagenCartaRitual(sesion.Bloque_I),
			cargarImagenCartaRitual(sesion.Bloque_II),
			cargarImagenCartaRitual(sesion.Bloque_III),
			cargarImagenCartaRitual(sesion.Bloque_IV)
		]);
		const ESCALA = 2;
		const F_DISP = "\"Cinzel\", Georgia, serif";
		const F_LBL = "\"Oswald\", \"Inter\", system-ui, sans-serif";
		const F_BODY = "\"Inter\", system-ui, -apple-system, sans-serif";
		const F_QUO = "Georgia, \"Times New Roman\", serif";
		const F_MONO = "\"IBM Plex Mono\", ui-monospace, monospace";
		const TINTA = "#15110E";
		const TINTA_SEC = "#332920";
		const TINTA_MUTED = "#4C3E30";
		const CREMA = esWA ? "rgba(252, 247, 236, 0.85)" : "rgba(252, 247, 236, 0.78)";
		const FONDO_SI = esWA ? "rgba(221, 237, 223, 0.86)" : "rgba(220, 236, 222, 0.78)";
		const BORDE_SI = "rgba(72, 112, 80, 0.50)";
		const TITULO_SI = "#244D2E";
		const ACENTO_SI = "#3A7448";
		const FONDO_NO = esWA ? "rgba(228, 227, 224, 0.87)" : "rgba(226, 225, 222, 0.80)";
		const BORDE_NO = "rgba(98, 96, 92, 0.48)";
		const TITULO_NO = "#42403C";
		const ACENTO_NO = "#6E6B66";
		const canvas = document.createElement("canvas");
		canvas.width = dim.ancho * ESCALA;
		canvas.height = dim.alto * ESCALA;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		ctx.scale(ESCALA, ESCALA);
		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = "high";
		const ancho = dim.ancho;
		const alto = dim.alto;
		const margen = 48;
		const paleta = obtenerPaletaArquetipo(sesion.Arquetipo);
		const guia = obtenerGuiaTatuajeArquetipo(sesion.Arquetipo);
		dibujarFondoPapiroCarta(ctx, 0, 0, ancho, alto, reversoImg, esWA ? .35 : .42, esWA);
		dibujarMarcoTripleCarta(ctx, margen, ancho, alto, paleta);
		dibujarBocetosArquetipo(ctx, 66, 66, ancho - 132, alto - 132, sesion.Arquetipo);
		const yTop = esCuadrado ? 88 : 122;
		if (logoImg) {
			const logoSize = esCuadrado ? 66 : 82;
			dibujarLogoDinkyCanvas(ctx, logoImg, 86, yTop - (esCuadrado ? 14 : 18), logoSize, { colorOro: paleta.oro });
		}
		ctx.textAlign = "center";
		ctx.fillStyle = paleta.primario;
		ctx.font = `600 ${esCuadrado ? 19 : 22}px ${F_LBL}`;
		ctx.fillText(selloEstudio.titulo.toUpperCase(), ancho / 2, yTop);
		ctx.fillStyle = TINTA;
		ctx.font = `700 ${esCuadrado ? 40 : 48}px ${F_DISP}`;
		ctx.fillText("CÉDULA DE AUTOR", ancho / 2, yTop + (esCuadrado ? 44 : 52));
		ctx.fillStyle = TINTA_SEC;
		ctx.font = `italic ${esCuadrado ? 19 : 22}px ${F_QUO}`;
		ctx.fillText(`Portador: ${nombreCliente}`, ancho / 2, yTop + (esCuadrado ? 69 : 82));
		const sepY = yTop + (esCuadrado ? 84 : 104);
		dibujarOrnamentoDivisor(ctx, ancho / 2, sepY, ancho - 96 - 140, "#3B2B1B", paleta.primario);
		const xPad = 90;
		const wUtil = ancho - 180;
		const cartasData = [
			{
				etiqueta: "I · Pulso",
				valor: sesion.Bloque_I || "—",
				img: imgI,
				rot: -.04
			},
			{
				etiqueta: "II · Núcleo",
				valor: sesion.Bloque_II || "—",
				img: imgII,
				rot: -.015
			},
			{
				etiqueta: "III · Forma",
				valor: sesion.Bloque_III || "—",
				img: imgIII,
				rot: .015
			},
			{
				etiqueta: "IV · Sombra",
				valor: sesion.Bloque_IV || "—",
				img: imgIV,
				rot: .04
			}
		];
		const dibujarColumnaCualidades = (opts) => {
			const { titulo, items, x, yTop: yt, w, h, fondo, borde, colorTitulo, colorMarca } = opts;
			ctx.save();
			ctx.fillStyle = fondo;
			ctx.fillRect(x, yt, w, h);
			ctx.strokeStyle = borde;
			ctx.lineWidth = 1.4;
			ctx.strokeRect(x, yt, w, h);
			const padX = esCuadrado ? 15 : 20;
			const innerW = w - padX * 2;
			const anchorX = x + padX;
			const bullet = "✦";
			const bulletW = esCuadrado ? 18 : 22;
			const textX = anchorX + bulletW;
			const textMaxW = Math.max(60, innerW - bulletW);
			ctx.textAlign = "left";
			ctx.fillStyle = colorTitulo;
			ctx.font = `700 ${esCuadrado ? 16 : 20}px ${F_LBL}`;
			ctx.fillText(titulo, anchorX, yt + (esCuadrado ? 28 : 36));
			const ruleY = yt + (esCuadrado ? 39 : 49);
			ctx.strokeStyle = colorMarca;
			ctx.lineWidth = 1.8;
			ctx.beginPath();
			ctx.moveTo(anchorX, ruleY);
			ctx.lineTo(anchorX + Math.min(130, innerW), ruleY);
			ctx.stroke();
			const lineH = esCuadrado ? 23 : 28;
			const gapItem = esCuadrado ? 9 : 14;
			let cy = ruleY + (esCuadrado ? 27 : 34);
			const maxY = yt + h - (esCuadrado ? 12 : 16);
			for (const item of items.slice(0, esCuadrado ? 4 : 5)) {
				ctx.font = `600 ${esCuadrado ? 18 : 22}px ${F_BODY}`;
				const lineas = envolverTexto(ctx, item, textMaxW).slice(0, 2);
				if (cy + (lineas.length - 1) * lineH > maxY) break;
				ctx.fillStyle = colorMarca;
				ctx.font = `700 ${esCuadrado ? 15 : 18}px ${F_BODY}`;
				ctx.fillText(bullet, anchorX, cy);
				ctx.fillStyle = TINTA;
				ctx.font = `600 ${esCuadrado ? 18 : 22}px ${F_BODY}`;
				lineas.forEach((ln) => {
					ctx.fillText(ln, textX, cy);
					cy += lineH;
				});
				cy += gapItem;
			}
			ctx.restore();
		};
		let cursorY = sepY + (esCuadrado ? 22 : 30);
		ctx.textAlign = "center";
		ctx.fillStyle = paleta.primario;
		ctx.font = `600 ${esCuadrado ? 16 : 19}px ${F_LBL}`;
		ctx.fillText("ARQUETIPO REVELADO", ancho / 2, cursorY);
		cursorY += esCuadrado ? 47 : 58;
		ctx.fillStyle = TINTA;
		ctx.font = `700 ${esCuadrado ? 52 : 66}px ${F_DISP}`;
		ctx.fillText(envolverTexto(ctx, sesion.Arquetipo || "No definido", wUtil - 24)[0] || sesion.Arquetipo || "No definido", ancho / 2, cursorY);
		cursorY += esCuadrado ? 24 : 32;
		const subIdentidad = [sesion.Estilo_recomendado || sesion.Estilo || "Lectura abierta", perfil?.Etapa_proceso ? `Etapa: ${perfil.Etapa_proceso}` : ""].filter(Boolean).join("  ·  ");
		ctx.fillStyle = paleta.primario;
		ctx.font = `italic ${esCuadrado ? 19 : 24}px ${F_QUO}`;
		ctx.fillText(envolverTexto(ctx, subIdentidad, wUtil - 20)[0] || subIdentidad, ancho / 2, cursorY);
		cursorY += esCuadrado ? 14 : 22;
		const artW = esCuadrado ? 170 : 248;
		const artH = Math.round(artW * 1.33);
		const gapCol = esCuadrado ? 16 : 18;
		const sideW = Math.floor((wUtil - artW - gapCol * 2) / 2);
		const sideH = esCuadrado ? 246 : 364;
		const artX = Math.round(ancho / 2 - artW / 2);
		const sideY = cursorY;
		const artY = sideY + Math.round((sideH - artH) / 2);
		ctx.save();
		ctx.strokeStyle = "rgba(166, 120, 63, 0.55)";
		ctx.lineWidth = 1.5;
		const midY = artY + artH / 2;
		ctx.beginPath();
		ctx.moveTo(xPad + sideW, midY);
		ctx.lineTo(artX, midY);
		ctx.moveTo(artX + artW, midY);
		ctx.lineTo(artX + artW + gapCol, midY);
		ctx.stroke();
		ctx.restore();
		dibujarColumnaCualidades({
			titulo: "TU ESENCIA",
			items: guia.cualidadesSi,
			x: xPad,
			yTop: sideY,
			w: sideW,
			h: sideH,
			fondo: FONDO_SI,
			borde: BORDE_SI,
			colorTitulo: TITULO_SI,
			colorMarca: ACENTO_SI
		});
		dibujarColumnaCualidades({
			titulo: "LEJOS DE TU TRAZO",
			items: guia.cualidadesNo,
			x: artX + artW + gapCol,
			yTop: sideY,
			w: sideW,
			h: sideH,
			fondo: FONDO_NO,
			borde: BORDE_NO,
			colorTitulo: TITULO_NO,
			colorMarca: ACENTO_NO
		});
		if (arquetipoImg) dibujarImagenEnmarcada(ctx, arquetipoImg, artX, artY, artW, artH, {
			radio: 10,
			colorMarco: TINTA,
			colorOro: paleta.oro
		});
		else {
			ctx.fillStyle = CREMA;
			ctx.fillRect(artX, artY, artW, artH);
			ctx.strokeStyle = paleta.oro;
			ctx.lineWidth = 1.5;
			ctx.strokeRect(artX, artY, artW, artH);
			ctx.fillStyle = paleta.primario;
			ctx.font = `700 ${esCuadrado ? 52 : 76}px ${F_DISP}`;
			ctx.textAlign = "center";
			ctx.fillText(paleta.emblema, artX + artW / 2, artY + artH / 2 + 20);
		}
		cursorY = sideY + sideH + (esCuadrado ? 14 : 24);
		const altoNorte = esCuadrado ? 122 : 264;
		ctx.fillStyle = CREMA;
		ctx.fillRect(xPad, cursorY, wUtil, altoNorte);
		ctx.strokeStyle = paleta.oro;
		ctx.lineWidth = 1.5;
		ctx.strokeRect(xPad, cursorY, wUtil, altoNorte);
		ctx.textAlign = "center";
		ctx.fillStyle = paleta.primario;
		ctx.font = `700 ${esCuadrado ? 16 : 20}px ${F_LBL}`;
		ctx.fillText("LA BRÚJULA DE TU CAMINO", ancho / 2, cursorY + (esCuadrado ? 26 : 34));
		ctx.fillStyle = TINTA;
		ctx.font = `600 ${esCuadrado ? 18 : 23}px ${F_BODY}`;
		let ny = cursorY + (esCuadrado ? 53 : 70);
		envolverTexto(ctx, guia.porQue, wUtil - (esCuadrado ? 32 : 48)).slice(0, esCuadrado ? 3 : 4).forEach((l) => {
			ctx.fillText(l, ancho / 2, ny);
			ny += esCuadrado ? 24 : 31;
		});
		if (!esCuadrado && perfil?.Respuesta_social && ny + 30 < cursorY + altoNorte - 18) {
			ctx.fillStyle = TINTA_SEC;
			ctx.font = `italic 20px ${F_QUO}`;
			ny += 8;
			envolverTexto(ctx, perfil.Respuesta_social, wUtil - 52).slice(0, 2).forEach((l) => {
				if (ny > cursorY + altoNorte - 38) return;
				ctx.fillText(l, ancho / 2, ny);
				ny += 26;
			});
		}
		if (!esCuadrado && recomendacion?.tradicion) {
			ctx.fillStyle = TINTA_MUTED;
			ctx.font = `600 17px ${F_BODY}`;
			const tradTxt = envolverTexto(ctx, recomendacion.tradicion, wUtil - 48)[0];
			if (tradTxt) ctx.fillText(tradTxt, ancho / 2, cursorY + altoNorte - 17);
		}
		cursorY += altoNorte + (esCuadrado ? 14 : 24);
		if (!esCuadrado && sesion.Frase_autor) {
			const altoF = 186;
			ctx.fillStyle = CREMA;
			ctx.fillRect(xPad, cursorY, wUtil, altoF);
			ctx.strokeStyle = "rgba(66, 46, 26, 0.34)";
			ctx.lineWidth = 1.4;
			ctx.strokeRect(xPad, cursorY, wUtil, altoF);
			ctx.textAlign = "center";
			ctx.fillStyle = paleta.primario;
			ctx.font = `700 18px ${F_LBL}`;
			ctx.fillText("FRASE DE AUTOR", ancho / 2, cursorY + 31);
			ctx.fillStyle = TINTA;
			ctx.font = `italic 27px ${F_QUO}`;
			let fy = cursorY + 72;
			envolverTexto(ctx, `“${sesion.Frase_autor}”`, wUtil - 48).slice(0, 3).forEach((l) => {
				ctx.fillText(l, ancho / 2, fy);
				fy += 34;
			});
			cursorY += 214;
		}
		ctx.textAlign = "center";
		ctx.fillStyle = paleta.primario;
		ctx.font = `700 ${esCuadrado ? 16 : 19}px ${F_LBL}`;
		ctx.fillText("LAS CUATRO CARTAS DE TU LECTURA", ancho / 2, cursorY);
		cursorY += esCuadrado ? 16 : 22;
		const cardW = esCuadrado ? 84 : 148;
		const cardH = Math.round(cardW * 1.54);
		const gapC = esCuadrado ? 48 : 46;
		const startX = ancho / 2 - (cardW * 4 + gapC * 3) / 2;
		cartasData.forEach((c, idx) => {
			const cx = startX + idx * (cardW + gapC);
			const liftY = esCuadrado ? 0 : idx === 1 || idx === 2 ? -4 : 4;
			if (c.img) dibujarImagenEnmarcada(ctx, c.img, cx, cursorY + liftY, cardW, cardH, {
				radio: esCuadrado ? 5 : 7,
				colorMarco: TINTA,
				colorOro: paleta.oro,
				rotacionRad: esCuadrado ? c.rot * .45 : c.rot * .8
			});
			ctx.textAlign = "center";
			ctx.fillStyle = paleta.primario;
			ctx.font = `700 ${esCuadrado ? 14 : 16}px ${F_LBL}`;
			ctx.fillText(c.etiqueta.toUpperCase(), cx + cardW / 2, cursorY + cardH + (esCuadrado ? 18 : 26));
			ctx.fillStyle = TINTA;
			ctx.font = `600 ${esCuadrado ? 15 : 17}px ${F_BODY}`;
			ctx.fillText(envolverTexto(ctx, c.valor, cardW + 44)[0] || "—", cx + cardW / 2, cursorY + cardH + (esCuadrado ? 36 : 48));
		});
		if (figuraVerbalizada && !esCuadrado && cursorY + cardH + 84 < alto - 254) {
			ctx.textAlign = "center";
			ctx.fillStyle = TINTA_SEC;
			ctx.font = `italic 20px ${F_QUO}`;
			const lv = envolverTexto(ctx, `Tu palabra clave: “${figuraVerbalizada}”`, wUtil - 40)[0];
			if (lv) ctx.fillText(lv, ancho / 2, cursorY + cardH + 84);
		}
		const altoPie = esCuadrado ? 188 : 242;
		const pieY = alto - altoPie;
		ctx.save();
		ctx.fillStyle = esWA ? "rgba(252, 247, 236, 0.80)" : "rgba(252, 247, 236, 0.70)";
		ctx.fillRect(70, pieY, ancho - 140, altoPie - margen - 18);
		ctx.restore();
		dibujarOrnamentoDivisor(ctx, ancho / 2, pieY, ancho - 96 - 96, "rgba(59, 43, 27, 0.55)", paleta.oro);
		dibujarSelloLacre(ctx, ancho - 142, alto - (esCuadrado ? 120 : 148), esCuadrado ? 42 : 52, "AUTOR");
		ctx.textAlign = "left";
		const xIzq = 88;
		const maxPieW = ancho - 96 - 208;
		let py = pieY + (esCuadrado ? 24 : 32);
		ctx.fillStyle = paleta.primario;
		ctx.font = `600 ${esCuadrado ? 14 : 16}px ${F_LBL}`;
		ctx.fillText("CONTACTO Y REDES DEL ESTUDIO", xIzq, py);
		py += esCuadrado ? 23 : 29;
		ctx.fillStyle = TINTA;
		ctx.font = `700 ${esCuadrado ? 19 : 23}px ${F_BODY}`;
		ctx.fillText(envolverTexto(ctx, selloEstudio.titulo, maxPieW)[0] || selloEstudio.titulo, xIzq, py);
		py += esCuadrado ? 22 : 28;
		ctx.fillStyle = TINTA_SEC;
		ctx.font = `600 ${esCuadrado ? 16 : 19}px ${F_BODY}`;
		if (selloEstudio.contacto) envolverTexto(ctx, selloEstudio.contacto, maxPieW).slice(0, 2).forEach((l) => {
			ctx.fillText(l, xIzq, py);
			py += esCuadrado ? 20 : 26;
		});
		if (selloEstudio.ubicacion) envolverTexto(ctx, selloEstudio.ubicacion, maxPieW).slice(0, 1).forEach((l) => {
			ctx.fillText(l, xIzq, py);
		});
		ctx.fillStyle = TINTA_MUTED;
		ctx.font = `600 ${esCuadrado ? 13 : 15}px ${F_MONO}`;
		ctx.fillText(`${sesion.ID_sesion}${sesion.Fecha_sesión ? `  ·  ${sesion.Fecha_sesión}` : ""}`, xIzq, alto - (esCuadrado ? 71 : 74));
		if (esWA) {
			const cWa = document.createElement("canvas");
			cWa.width = ancho;
			cWa.height = alto;
			const ctxWa = cWa.getContext("2d");
			if (ctxWa) {
				ctxWa.imageSmoothingEnabled = true;
				ctxWa.imageSmoothingQuality = "high";
				ctxWa.fillStyle = "#FBF5E6";
				ctxWa.fillRect(0, 0, ancho, alto);
				ctxWa.drawImage(canvas, 0, 0, ancho, alto);
				const blobWa = await new Promise((res) => cWa.toBlob(res, "image/jpeg", .94));
				if (blobWa) {
					await descargarOCompartirImagen(blobWa, `${BRAND_CONFIG.prefijoArchivo}-Cedula-${sesion.ID_sesion}-estado-wa.jpg`, `Cédula ${BRAND_CONFIG.nombreCorto} · ${sesion.Arquetipo || "Autor"}`, `Mi arquetipo en ${BRAND_CONFIG.nombreCorto}: ${sesion.Arquetipo || ""}`.trim());
					return;
				}
			}
		}
		const url = canvas.toDataURL("image/png");
		const link = document.createElement("a");
		link.href = url;
		link.download = `${BRAND_CONFIG.prefijoArchivo}-Cedula-${sesion.ID_sesion}-${dim.sufijoArchivo}.png`;
		link.click();
	};
	const handleDescargarPdf = async () => {
		if (generandoPdf) return;
		setErrorPdf(null);
		setGenerandoPdf(true);
		try {
			if (document.fonts?.ready) await document.fonts.ready.catch(() => {});
			const reversoImg = await cargarImagenReversoCarta();
			const canvas = renderizarCanvasCedula(reversoImg);
			if (!canvas) throw new Error("Canvas no disponible.");
			await cargarRecursosVisualesCanvas(canvas);
			await cargarFirmaTatuadorCanvas(canvas);
			const imgData = canvas.toDataURL("image/png");
			if (!imgData || !imgData.startsWith("data:image/png")) throw new Error("Imagen no disponible.");
			const { jsPDF } = await __vitePreload(async () => {
				const { jsPDF } = await import("./jspdf.es.min-DAKcA8hX.js");
				return { jsPDF };
			}, __vite__mapDeps([0,1,2]));
			const anchoMm = 210;
			const altoMm = Number((canvas.height * anchoMm / canvas.width).toFixed(2));
			const pdf = new jsPDF({
				orientation: altoMm >= anchoMm ? "portrait" : "landscape",
				unit: "mm",
				format: [anchoMm, altoMm],
				compress: true
			});
			pdf.setProperties({ title: `${BRAND_CONFIG.nombreCorto} Cédula de Autor — ${sesion.ID_sesion}` });
			const pageWidth = pdf.internal.pageSize.getWidth();
			const pageHeight = pdf.internal.pageSize.getHeight();
			pdf.addImage(imgData, "PNG", 0, 0, pageWidth, pageHeight, void 0, "FAST");
			pdf.save(`${BRAND_CONFIG.prefijoArchivo}-Cedula-${sesion.ID_sesion}.pdf`);
		} catch {
			setErrorPdf("No pudimos generar el PDF. Intenta de nuevo.");
		} finally {
			setGenerandoPdf(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "no-print flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "font-heading text-base uppercase tracking-wider text-[#F5F5F3]",
					children: "Cédula de Autor"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-[#B8BCC2]",
					children: "Carta oficial del diagnóstico lista para imprimir o descargar."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2.5 shrink-0",
					children: [
						recomendacion && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DinkyMotionButton, {
							type: "button",
							"aria-expanded": recomendacionesAbiertas,
							onClick: () => setRecomendacionesAbiertas((prev) => !prev),
							className: "px-3.5 py-2 border border-[#D4A373]/70 bg-[#232629] text-xs font-medium text-[#F5F5F3] rounded-[4px] hover:border-[#D4A373] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Lo que te recomendamos" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
								className: `w-3.5 h-3.5 text-[#D4A373] transition-transform duration-200 ${recomendacionesAbiertas ? "rotate-180" : ""}`,
								"aria-hidden": "true"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DinkyMotionButton, {
							type: "button",
							onClick: handleImprimir,
							className: "px-3.5 py-2 border border-[#6E7378] bg-[#232629] text-xs font-medium text-[#F5F5F3] rounded-[4px] hover:border-[#D4A373] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, {
								className: "w-3.5 h-3.5",
								"aria-hidden": "true"
							}), "Imprimir cédula"]
						}),
						accionesExtra,
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DinkyMotionButton, {
							type: "button",
							disabled: generandoPdf,
							onClick: () => void handleDescargarPdf(),
							className: "px-3.5 py-2 border border-[#D4A373]/70 bg-[#232629] hover:border-[#D4A373] text-[#F5F5F3] text-xs font-semibold rounded-[4px] disabled:opacity-60 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileDown, {
								className: "w-3.5 h-3.5 text-[#D4A373]",
								"aria-hidden": "true"
							}), generandoPdf ? "Generando PDF..." : "Descargar PDF"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DinkyMotionButton, {
							type: "button",
							onClick: () => void handleDescargarSocial("estado_wa"),
							className: "px-3 py-2 border border-[#3A7448]/75 bg-[#233228] hover:border-[#4D9A5F] text-[#E6F4E9] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, {
								className: "w-3.5 h-3.5 text-[#7FC491]",
								"aria-hidden": "true"
							}), "Estado WhatsApp"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DinkyMotionButton, {
							type: "button",
							onClick: () => void handleDescargarSocial("historia"),
							className: "px-3 py-2 border border-[#D4A373]/70 bg-[#232629] hover:border-[#D4A373] text-[#F5F5F3] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
								className: "w-3.5 h-3.5 text-[#D4A373]",
								"aria-hidden": "true"
							}), "Story IG (9:16)"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DinkyMotionButton, {
							type: "button",
							onClick: () => void handleDescargarSocial("cuadricula"),
							className: "px-3 py-2 border border-[#D4A373]/70 bg-[#232629] hover:border-[#D4A373] text-[#F5F5F3] text-xs font-medium rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
								className: "w-3.5 h-3.5 text-[#D4A373]",
								"aria-hidden": "true"
							}), "Cuadrícula (1:1)"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DinkyMotionButton, {
							type: "button",
							onClick: () => void handleDescargarPng(),
							className: "px-3.5 py-2 bg-[#9E2A2B] hover:bg-[#822223] text-[#F5F5F3] text-xs font-semibold rounded-[4px] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
								className: "w-3.5 h-3.5",
								"aria-hidden": "true"
							}), "Descargar imagen"]
						})
					]
				})]
			}),
			errorPdf && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "alert",
				className: "no-print px-4 py-2.5 bg-[#991B1B]/20 border border-[#F87171]/40 rounded-[4px] text-xs text-[#FECACA] flex items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: errorPdf }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setErrorPdf(null),
					className: "text-[#FECACA] hover:text-white underline whitespace-nowrap",
					children: "Cerrar"
				})]
			}),
			avisoExtra,
			recomendacion && recomendacionesAbiertas && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "no-print bg-[#141517] border border-[#D4A373]/45 rounded-[4px] p-5 space-y-2.5 text-sm text-[#F5F5F3]",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "font-heading text-xs uppercase tracking-wider text-[#D4A373]",
						children: ["Lo que te recomendamos · ", sesion.Arquetipo]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-medium text-[#E2B48A] leading-relaxed",
						children: recomendacion.tradicion
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs sm:text-sm text-[#F4F1EA]/90 leading-relaxed",
						children: recomendacion.narrativaBreveCedula.parrafo1
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs sm:text-sm text-[#F4F1EA]/90 leading-relaxed",
						children: recomendacion.narrativaBreveCedula.parrafo2
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-[#D4A373] font-medium pt-1",
						children: recomendacion.narrativaBreveCedula.parrafo4
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-[#B8BCC2] italic border-t border-white/10 pt-2 leading-relaxed",
						children: "Estas tradiciones se citan como referencia cultural, no como apropiación. Cada tradición tiene su propio contexto y significado."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: "cedula-imprimible dinky-deck-card relative overflow-hidden p-7 sm:p-10 space-y-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					"aria-hidden": "true",
					className: "pointer-events-none absolute inset-0 bg-[url('/cartas/reverso.jpg')] bg-cover bg-center opacity-[0.14]"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative z-10 space-y-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BinderClip, { align: "right" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
							className: "flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[#181818]/18 pb-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DinkyLogo, { className: "h-14 w-14 sm:h-16 sm:w-16 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-display text-3xl sm:text-4xl font-bold tracking-[0.12em] uppercase text-[#181818] leading-none",
									children: BRAND_CONFIG.nombreCorto
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-script text-2xl sm:text-3xl text-[#9E2A2B] leading-tight mt-0.5",
									children: BRAND_CONFIG.subtitulo
								})] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-left sm:text-right space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[10px] font-heading uppercase tracking-[0.18em] text-[#55534D]",
									children: "Cédula de Autor · Carta Oficial"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "font-mono text-xs text-[#181818] tabular-nums",
									children: [
										sesion.ID_sesion,
										" · ",
										sesion.Fecha_sesión || "Fecha por definir"
									]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `grid grid-cols-1 gap-6 items-end ${sesion.Bloque_II ? "md:grid-cols-[1fr_180px_1fr]" : "md:grid-cols-2"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-[11px] font-heading uppercase tracking-wider text-[#55534D]",
										children: "Portador"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xl sm:text-2xl font-semibold text-[#181818] mt-0.5",
										children: nombreCliente
									}),
									sesion.Nombre_V && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-xs text-[#55534D] mt-1",
										children: [
											"Figura verbalizada:",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[#181818] font-semibold",
												children: sesion.Nombre_V
											})
										]
									})
								] }),
								sesion.Bloque_II && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "w-full max-w-[180px] md:mx-auto space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-[10px] font-heading uppercase tracking-wider text-[#55534D] md:text-center",
										children: "Carta · Bloque II"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartaRitualVisual, {
										opcion: sesion.Bloque_II,
										compacto: true
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "md:text-right space-y-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[11px] font-heading uppercase tracking-wider text-[#55534D]",
											children: "Arquetipo"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: `font-display text-3xl sm:text-4xl font-bold tracking-[0.06em] uppercase leading-none ${esNoDefinido ? "text-[#55534D]" : "text-[#9E2A2B]"}`,
											children: sesion.Arquetipo || "No definido"
										}),
										perfil && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "pt-1 flex md:justify-end",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetalBadge, {
												label: perfil.Etapa_proceso,
												tono: "cobre"
											})
										})
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
							className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-4 border-t border-[#181818]/18",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-[11px] font-heading uppercase tracking-wider text-[#55534D]",
									children: "Consistencia"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "text-sm font-semibold text-[#181818] mt-1",
									children: consistenciaDisplay
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-[11px] font-heading uppercase tracking-wider text-[#55534D]",
									children: "Estilo recomendado"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "text-sm font-semibold text-[#181818] mt-1",
									children: sesion.Estilo_recomendado || "—"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-[11px] font-heading uppercase tracking-wider text-[#55534D]",
									children: "Tamaño recomendado"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "text-sm font-mono font-semibold tabular-nums text-[#181818] mt-1",
									children: sesion.Tamaño_recomendado || "—"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-[11px] font-heading uppercase tracking-wider text-[#55534D]",
									children: "Sesiones"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "text-sm font-mono font-semibold tabular-nums text-[#181818] mt-1",
									children: sesion.Sesiones_recomendadas || "—"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-[11px] font-heading uppercase tracking-wider text-[#55534D]",
									children: "Presupuesto est."
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "text-sm font-mono font-semibold tabular-nums text-[#9E2A2B] mt-1",
									children: sesion.Presupuesto_estimado || "—"
								})] })
							]
						}),
						sesion.Piezas && sesion.Piezas.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-4 border-t border-[#181818]/18 space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-[11px] font-heading uppercase tracking-wider text-[#55534D]",
								children: [
									"Desglose por pieza (",
									sesion.Piezas.length,
									")"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5",
								children: sesion.Piezas.map((p, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "dinky-paper-inset px-3.5 py-2.5 text-xs space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-heading uppercase tracking-wider font-semibold text-[#181818]",
											children: ["Pieza ", idx + 1]
										}), p.Arquetipo && p.Arquetipo !== "No definido" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-[#9E2A2B]",
											children: p.Arquetipo
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-[#55534D]",
										children: [
											p.Zona || "Zona por definir",
											" ·",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-[#181818] tabular-nums",
												children: p.Tamaño || "Tamaño por definir"
											}),
											p.Sesiones_recomendadas ? ` · ${p.Sesiones_recomendadas} sesión(es)` : ""
										]
									})]
								}, `cedula-pieza-${idx}`))
							})]
						}),
						perfil && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-5 border-t border-[#181818]/18 grid grid-cols-1 md:grid-cols-3 gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[11px] font-heading uppercase tracking-wider text-[#55534D] mb-1",
								children: "Etapa del proceso"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold text-[#181818]",
								children: perfil.Etapa_proceso
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "md:col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[11px] font-heading uppercase tracking-wider text-[#55534D] mb-1",
									children: "Respuesta social"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-[#181818] leading-relaxed",
									children: perfil.Respuesta_social
								})]
							})]
						}),
						recomendacion && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-5 border-t border-[#181818]/18 space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[11px] font-heading uppercase tracking-wider text-[#55534D]",
								children: "Lo que te recomendamos"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 text-xs text-[#181818] leading-relaxed",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-[#9E2A2B]",
										children: recomendacion.tradicion
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: recomendacion.narrativaBreveCedula.parrafo1 }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: recomendacion.narrativaBreveCedula.parrafo2 }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-medium text-[#9E2A2B]",
										children: recomendacion.narrativaBreveCedula.parrafo4
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-[#55534D] italic pt-1 border-t border-[#181818]/10",
										children: "Estas tradiciones se citan como referencia cultural, no como apropiación. Cada tradición tiene su propio contexto y significado."
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "dinky-paper-inset p-5 space-y-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[11px] font-heading uppercase tracking-wider text-[#55534D]",
									children: "Frase de autor"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-base sm:text-lg italic font-serif text-[#181818] leading-relaxed",
									children: [
										"“",
										sesion.Frase_autor || "Completa los 4 bloques del ritual para generar la frase de autor.",
										"”"
									]
								}),
								fraseSecundaria && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm italic font-serif text-[#55534D] leading-relaxed pt-1",
									children: fraseSecundaria
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
							className: "pt-5 border-t border-[#181818]/18 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1 text-xs text-[#55534D]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "uppercase tracking-[0.16em] text-[10px] font-heading font-semibold text-[#55534D]",
										children: "Sello del estudio · Contacto y redes"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-sm font-semibold text-[#181818]",
										children: selloEstudio.titulo
									}),
									selloEstudio.contacto && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: selloEstudio.contacto }),
									selloEstudio.ubicacion && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: selloEstudio.ubicacion })
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3.5 sm:justify-end",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-right",
									children: [sesion.Firma_tatuador ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col items-end",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: sesion.Firma_tatuador,
											alt: "Firma digital del tatuador",
											className: "h-12 w-auto max-w-[180px] object-contain"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-40 border-t border-[#181818]/40 mt-0.5" })]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "font-script text-2xl sm:text-3xl text-[#181818] leading-none",
										children: selloEstudio.titulo || BRAND_CONFIG.nombreCorto
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-[10px] font-heading uppercase tracking-[0.18em] text-[#55534D] mt-1",
										children: "Firma de Autor"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									"aria-hidden": "true",
									className: "w-14 h-14 rounded-full bg-gradient-to-b from-[#2F3338] to-[#1A1C1F] border-2 border-[#6E7378] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_10px_rgba(0,0,0,0.45)] flex items-center justify-center shrink-0",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "w-11 h-11 rounded-full border border-[#D4A373]/70 flex flex-col items-center justify-center text-center",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-display text-[9px] font-bold tracking-[0.14em] text-[#F5F5F3] leading-none",
											children: BRAND_CONFIG.nombreCorto
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[7px] font-mono text-[#D4A373] mt-0.5 leading-none",
											children: "AUTOR"
										})]
									})
								})]
							})]
						})
					]
				})]
			})
		]
	});
};
export { CedulaAutorCard };
