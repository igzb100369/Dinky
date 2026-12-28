import { Br as BRAND_CONFIG, D as obtenerGuiaTatuajeArquetipo, E as obtenerFraseSecundariaArquetipo, Mr as formatFecha, jr as obtenerPerfilArquetipo, k as obtenerRecomendacionesArquetipo } from "./index-Cyie3Ftb.js";
// src/utils/papiroArquetipoCanvas.ts
var FORMATOS_CEDULA_IMAGEN = {
	documento: {
		id: "documento",
		etiqueta: "Carta",
		subtitulo: "Documento clásico",
		ancho: 1080,
		alto: 1560,
		sufijoArchivo: "carta"
	},
	historia: {
		id: "historia",
		etiqueta: "Story IG",
		subtitulo: "9:16 vertical",
		ancho: 1080,
		alto: 1920,
		sufijoArchivo: "story-9x16"
	},
	cuadricula: {
		id: "cuadricula",
		etiqueta: "Cuadrícula",
		subtitulo: "1:1 redes",
		ancho: 1080,
		alto: 1080,
		sufijoArchivo: "post-1x1"
	}
};
var LISTA_FORMATOS_CEDULA = [
	FORMATOS_CEDULA_IMAGEN.historia,
	FORMATOS_CEDULA_IMAGEN.cuadricula,
	FORMATOS_CEDULA_IMAGEN.documento
];
var MAPA_IMAGEN_ARQUETIPO = {
	estructuralista: "/arquetipos/estructuralista.jpg",
	alquimista: "/arquetipos/alquimista.jpg",
	centinela: "/arquetipos/centinela.jpg",
	nomada: "/arquetipos/nomada.jpg",
	ancla: "/arquetipos/ancla.jpg",
	observador: "/arquetipos/observador.jpg"
};
var MAPA_IMAGEN_CARTA = {
	"I.A": "/cartas/I.A-linea-recta.jpg",
	"I.B": "/cartas/I.B-mancha.jpg",
	"I.C": "/cartas/I.C-nucleo-organico.jpg",
	"I.D": "/cartas/I.D-vacio.jpg",
	"II.A": "/cartas/II.A-umbral.jpg",
	"II.B": "/cartas/II.B-escudo.jpg",
	"II.C": "/cartas/II.C-espejo.jpg",
	"II.D": "/cartas/II.D-eje.jpg",
	"III.A": "/cartas/III.A-escala-grande.jpg",
	"III.B": "/cartas/III.B-escala-pequeno.jpg",
	"III.C": "/cartas/III.C-camino.jpg",
	"III.D": "/cartas/III.D-fragmentado.jpg",
	"IV.A": "/cartas/IV.A-peso.jpg",
	"IV.B": "/cartas/IV.B-ritmo.jpg",
	"IV.C": "/cartas/IV.C-ausencia.jpg",
	"IV.D": "/cartas/IV.D-espacio.jpg"
};
var cacheImagenes = /* @__PURE__ */ new Map();
var promesasImagenes = /* @__PURE__ */ new Map();
function cargarImagenPorUrl(url) {
	if (!url) return Promise.resolve(null);
	if (cacheImagenes.has(url)) return Promise.resolve(cacheImagenes.get(url) ?? null);
	const pendiente = promesasImagenes.get(url);
	if (pendiente) return pendiente;
	if (typeof Image === "undefined") {
		cacheImagenes.set(url, null);
		return Promise.resolve(null);
	}
	const promesa = new Promise((resolve) => {
		const img = new Image();
		img.crossOrigin = "anonymous";
		img.onload = () => {
			cacheImagenes.set(url, img);
			promesasImagenes.delete(url);
			resolve(img);
		};
		img.onerror = () => {
			cacheImagenes.set(url, null);
			promesasImagenes.delete(url);
			resolve(null);
		};
		img.src = url;
	});
	promesasImagenes.set(url, promesa);
	return promesa;
}
function normalizarArquetipoKey(arquetipo) {
	return (arquetipo || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function obtenerUrlImagenArquetipo(arquetipo) {
	const key = normalizarArquetipoKey(arquetipo);
	if (!key) return "";
	for (const [nombre, url] of Object.entries(MAPA_IMAGEN_ARQUETIPO)) if (key.includes(nombre)) return url;
	return "";
}
function obtenerUrlImagenCarta(opcion) {
	const limpio = (opcion ?? "").trim();
	if (!limpio) return "";
	return MAPA_IMAGEN_CARTA[limpio.split(/\s+/)[0]?.toUpperCase() || ""] || "";
}
var DINKY_LOGO_URL = BRAND_CONFIG.logoUrl;
/** Carga y almacena en caché el emblema oficial sin fondo de DINKY Tatuajes de Autor. */
function cargarImagenLogoDinky() {
	return cargarImagenPorUrl(DINKY_LOGO_URL);
}
/**
* Dibuja el emblema oficial transparente de DINKY directamente sobre papiro o lienzo oscuro,
* conservando su proporción natural y una sombra ambiental suave (sin caja ni borde de calcomanía).
*/
function dibujarLogoDinkyCanvas(ctx, logoImg, x, y, size, opciones) {
	const conSombra = opciones?.conSombra ?? true;
	ctx.save();
	if (conSombra) {
		ctx.shadowColor = "rgba(20, 14, 8, 0.32)";
		ctx.shadowBlur = Math.max(4, Math.round(size * .14));
		ctx.shadowOffsetY = Math.max(1, Math.round(size * .04));
	}
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = "high";
	const ratio = Math.max(1, logoImg.naturalWidth || logoImg.width) / Math.max(1, logoImg.naturalHeight || logoImg.height);
	let drawW = size;
	let drawH = size;
	if (ratio > 1) drawH = size / ratio;
	else drawW = size * ratio;
	const dx = x + (size - drawW) / 2;
	const dy = y + (size - drawH) / 2;
	ctx.drawImage(logoImg, dx, dy, drawW, drawH);
	ctx.restore();
}
/** Carga y almacena en caché el arte del reverso de las cartas (/cartas/reverso.jpg). */
function cargarImagenReversoCarta() {
	return cargarImagenPorUrl("/cartas/reverso.jpg");
}
/** Carga y almacena en caché la ilustración principal del arquetipo (/arquetipos/*.jpg). */
function cargarImagenArquetipo(arquetipo) {
	return cargarImagenPorUrl(obtenerUrlImagenArquetipo(arquetipo));
}
/** Carga y almacena en caché la ilustración de una carta del ritual (/cartas/*.jpg). */
function cargarImagenCartaRitual(opcion) {
	return cargarImagenPorUrl(obtenerUrlImagenCarta(opcion));
}
function obtenerPaletaArquetipo(arquetipo) {
	const key = normalizarArquetipoKey(arquetipo);
	if (key.includes("estructuralista")) return {
		primario: "#7D2326",
		oro: "#A6783F",
		tinta: "#1E1B18",
		sombraSuave: "rgba(58, 39, 22, 0.28)",
		tinteGlow: "rgba(166, 120, 63, 0.24)",
		emblema: "I"
	};
	if (key.includes("alquimista")) return {
		primario: "#6F2432",
		oro: "#B37A3C",
		tinta: "#1F1816",
		sombraSuave: "rgba(72, 34, 42, 0.28)",
		tinteGlow: "rgba(179, 122, 60, 0.26)",
		emblema: "II"
	};
	if (key.includes("centinela")) return {
		primario: "#6B1A1B",
		oro: "#8F6A3B",
		tinta: "#141312",
		sombraSuave: "rgba(20, 18, 16, 0.34)",
		tinteGlow: "rgba(107, 26, 27, 0.22)",
		emblema: "III"
	};
	if (key.includes("nomada")) return {
		primario: "#7C2B22",
		oro: "#A87D44",
		tinta: "#1E1B17",
		sombraSuave: "rgba(66, 45, 25, 0.26)",
		tinteGlow: "rgba(168, 125, 68, 0.26)",
		emblema: "IV"
	};
	if (key.includes("ancla")) return {
		primario: "#782224",
		oro: "#9A713E",
		tinta: "#1A1816",
		sombraSuave: "rgba(42, 33, 24, 0.30)",
		tinteGlow: "rgba(154, 113, 62, 0.24)",
		emblema: "V"
	};
	if (key.includes("observador")) return {
		primario: "#6D2428",
		oro: "#A27A43",
		tinta: "#1C1A17",
		sombraSuave: "rgba(48, 36, 26, 0.28)",
		tinteGlow: "rgba(162, 122, 67, 0.25)",
		emblema: "VI"
	};
	return {
		primario: "#8A2527",
		oro: "#A37742",
		tinta: "#1D1916",
		sombraSuave: "rgba(45, 34, 24, 0.28)",
		tinteGlow: "rgba(163, 119, 66, 0.22)",
		emblema: "✦"
	};
}
/**
* Dibuja un fondo estilo papiro iluminado inspirado en el reverso real de las cartas DINKY,
* preservando la riqueza grabada del borde mientras mantiene un centro cálido y legible.
*/
function dibujarFondoPapiroCarta(ctx, x, y, w, h, reversoImg, opacidadReverso = .42, optimizadoParaRedes = false) {
	ctx.save();
	const grad = ctx.createRadialGradient(x + w / 2, y + h * .44, Math.min(w, h) * .08, x + w / 2, y + h / 2, Math.max(w, h) * .72);
	grad.addColorStop(0, "#FBF5E6");
	grad.addColorStop(.5, "#F0E1C2");
	grad.addColorStop(.82, "#DFC798");
	grad.addColorStop(1, "#BC9963");
	ctx.fillStyle = grad;
	ctx.fillRect(x, y, w, h);
	ctx.beginPath();
	ctx.rect(x, y, w, h);
	ctx.clip();
	if (reversoImg && reversoImg.width > 0 && reversoImg.height > 0) {
		const scale = Math.max(w / reversoImg.width, h / reversoImg.height);
		const dw = reversoImg.width * scale;
		const dh = reversoImg.height * scale;
		const dx = x + (w - dw) / 2;
		const dy = y + (h - dh) / 2;
		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = "high";
		ctx.globalAlpha = Math.min(optimizadoParaRedes ? .36 : .46, Math.max(.28, opacidadReverso));
		ctx.drawImage(reversoImg, dx, dy, dw, dh);
		ctx.globalAlpha = 1;
		const veloCentral = ctx.createRadialGradient(x + w / 2, y + h * .46, Math.min(w, h) * .14, x + w / 2, y + h / 2, Math.max(w, h) * .68);
		veloCentral.addColorStop(0, optimizadoParaRedes ? "rgba(252, 246, 232, 0.82)" : "rgba(252, 246, 232, 0.78)");
		veloCentral.addColorStop(.55, optimizadoParaRedes ? "rgba(246, 234, 208, 0.70)" : "rgba(246, 234, 208, 0.66)");
		veloCentral.addColorStop(.82, "rgba(228, 206, 166, 0.44)");
		veloCentral.addColorStop(1, "rgba(156, 118, 68, 0.34)");
		ctx.fillStyle = veloCentral;
		ctx.fillRect(x, y, w, h);
	} else {
		const vineta = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * .22, x + w / 2, y + h / 2, Math.max(w, h) * .72);
		vineta.addColorStop(0, "rgba(252, 246, 232, 0.72)");
		vineta.addColorStop(1, "rgba(148, 114, 68, 0.34)");
		ctx.fillStyle = vineta;
		ctx.fillRect(x, y, w, h);
	}
	const halo = ctx.createRadialGradient(x + w / 2, y + h * .29, 18, x + w / 2, y + h * .29, Math.min(w, h) * .42);
	halo.addColorStop(0, "rgba(222, 178, 108, 0.22)");
	halo.addColorStop(.6, "rgba(158, 42, 43, 0.05)");
	halo.addColorStop(1, "rgba(222, 178, 108, 0)");
	ctx.fillStyle = halo;
	ctx.fillRect(x, y, w, h);
	const sombraBordeTop = ctx.createLinearGradient(x, y, x, y + 86);
	sombraBordeTop.addColorStop(0, "rgba(68, 42, 18, 0.24)");
	sombraBordeTop.addColorStop(1, "rgba(68, 42, 18, 0)");
	ctx.fillStyle = sombraBordeTop;
	ctx.fillRect(x, y, w, 86);
	const sombraBordeBot = ctx.createLinearGradient(x, y + h, x, y + h - 94);
	sombraBordeBot.addColorStop(0, "rgba(68, 42, 18, 0.26)");
	sombraBordeBot.addColorStop(1, "rgba(68, 42, 18, 0)");
	ctx.fillStyle = sombraBordeBot;
	ctx.fillRect(x, y + h - 94, w, 94);
	if (!optimizadoParaRedes) {
		ctx.strokeStyle = "rgba(84, 56, 28, 0.04)";
		ctx.lineWidth = 1;
		for (let ly = y + 18; ly < y + h; ly += 24) {
			ctx.beginPath();
			ctx.moveTo(x, ly);
			ctx.lineTo(x + w, ly);
			ctx.stroke();
		}
	}
	const totalPuntos = optimizadoParaRedes ? 64 : 180;
	for (let i = 0; i < totalPuntos; i += 1) {
		const px = x + (i * 197 + 41) % Math.max(1, Math.floor(w));
		const py = y + (i * 313 + 89) % Math.max(1, Math.floor(h));
		const r = i % 7 === 0 ? 1.9 : i % 3 === 0 ? 1.2 : .85;
		ctx.fillStyle = i % 11 === 0 ? "rgba(182, 134, 62, 0.20)" : "rgba(88, 56, 24, 0.06)";
		ctx.beginPath();
		ctx.arc(px, py, r, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}
/**
* Dibuja un ornamento de filigrana horizontal (divisor con rombo, puntos y alas de grabado).
*/
function dibujarOrnamentoDivisor(ctx, cx, y, anchoTotal, colorLinea = "#3B2B1B", colorAcento = "#8A2527") {
	const half = anchoTotal / 2;
	ctx.save();
	ctx.strokeStyle = colorLinea;
	ctx.lineWidth = 1.6;
	ctx.beginPath();
	ctx.moveTo(cx - half, y);
	ctx.lineTo(cx - 42, y);
	ctx.moveTo(cx + 42, y);
	ctx.lineTo(cx + half, y);
	ctx.stroke();
	ctx.strokeStyle = "rgba(166, 120, 63, 0.55)";
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(cx - half + 28, y + 4);
	ctx.lineTo(cx - 56, y + 4);
	ctx.moveTo(cx + 56, y + 4);
	ctx.lineTo(cx + half - 28, y + 4);
	ctx.stroke();
	ctx.fillStyle = colorAcento;
	for (const side of [-1, 1]) {
		ctx.beginPath();
		ctx.arc(cx + side * 30, y, 2.8, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.moveTo(cx + side * half, y - 4);
		ctx.lineTo(cx + side * (half + 8), y);
		ctx.lineTo(cx + side * half, y + 4);
		ctx.lineTo(cx + side * (half - 6), y);
		ctx.closePath();
		ctx.fill();
	}
	ctx.fillStyle = colorAcento;
	ctx.beginPath();
	ctx.moveTo(cx, y - 11);
	ctx.lineTo(cx + 12, y);
	ctx.lineTo(cx, y + 11);
	ctx.lineTo(cx - 12, y);
	ctx.closePath();
	ctx.fill();
	ctx.strokeStyle = "#F7EEDB";
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.moveTo(cx, y - 5.5);
	ctx.lineTo(cx + 6, y);
	ctx.lineTo(cx, y + 5.5);
	ctx.lineTo(cx - 6, y);
	ctx.closePath();
	ctx.stroke();
	ctx.restore();
}
/**
* Dibuja un marco triple estilo grimorio / carta de colección alrededor del papiro.
*/
function dibujarMarcoTripleCarta(ctx, margen, ancho, alto, paleta) {
	ctx.save();
	ctx.strokeStyle = "#2A1F16";
	ctx.lineWidth = 4;
	ctx.strokeRect(margen, margen, ancho - margen * 2, alto - margen * 2);
	ctx.strokeStyle = paleta.oro;
	ctx.lineWidth = 1.6;
	ctx.strokeRect(margen + 10, margen + 10, ancho - (margen + 10) * 2, alto - (margen + 10) * 2);
	ctx.strokeStyle = "rgba(138, 37, 39, 0.55)";
	ctx.lineWidth = 1.2;
	ctx.strokeRect(margen + 18, margen + 18, ancho - (margen + 18) * 2, alto - (margen + 18) * 2);
	ctx.strokeStyle = paleta.tinta;
	ctx.lineWidth = 2.2;
	const r = 14;
	const esquinas = [
		[
			margen + 18,
			margen + 18,
			1,
			1
		],
		[
			ancho - margen - 18,
			margen + 18,
			-1,
			1
		],
		[
			margen + 18,
			alto - margen - 18,
			1,
			-1
		],
		[
			ancho - margen - 18,
			alto - margen - 18,
			-1,
			-1
		]
	];
	for (const [ex, ey, sx, sy] of esquinas) {
		ctx.beginPath();
		ctx.moveTo(ex, ey + sy * r);
		ctx.quadraticCurveTo(ex + sx * r * .85, ey + sy * r * .85, ex + sx * r, ey);
		ctx.stroke();
	}
	ctx.restore();
}
/**
* Dibuja grabados ornamentales más densos y mágicos en esquinas, laterales y eje central,
* fieles al lenguaje simbólico de cada arquetipo DINKY.
*/
function dibujarBocetosArquetipo(ctx, x, y, w, h, arquetipo) {
	const key = normalizarArquetipoKey(arquetipo);
	const paleta = obtenerPaletaArquetipo(arquetipo);
	const cx = x + w / 2;
	const cy = y + h / 2;
	ctx.save();
	ctx.strokeStyle = "rgba(46, 30, 18, 0.56)";
	ctx.fillStyle = "rgba(138, 37, 39, 0.45)";
	ctx.lineWidth = 1.9;
	ctx.lineCap = "round";
	ctx.lineJoin = "round";
	const dibujarEsquinas = (fn) => {
		fn(x + 22, y + 22, 1, 1);
		fn(x + w - 22, y + 22, -1, 1);
		fn(x + 22, y + h - 22, 1, -1);
		fn(x + w - 22, y + h - 22, -1, -1);
	};
	const estrella4 = (sx, sy, rExt, rInt, rellenar = true) => {
		ctx.beginPath();
		for (let i = 0; i < 8; i += 1) {
			const ang = i * Math.PI / 4 - Math.PI / 2;
			const rad = i % 2 === 0 ? rExt : rInt;
			const px = sx + Math.cos(ang) * rad;
			const py = sy + Math.sin(ang) * rad;
			if (i === 0) ctx.moveTo(px, py);
			else ctx.lineTo(px, py);
		}
		ctx.closePath();
		if (rellenar) ctx.fill();
		ctx.stroke();
	};
	ctx.save();
	ctx.strokeStyle = "rgba(166, 120, 63, 0.15)";
	ctx.lineWidth = 1.3;
	ctx.beginPath();
	ctx.arc(cx, y + Math.min(w, h) * .24, Math.min(w, h) * .24, 0, Math.PI * 2);
	ctx.stroke();
	ctx.setLineDash([4, 9]);
	ctx.beginPath();
	ctx.arc(cx, y + Math.min(w, h) * .24, Math.min(w, h) * .275, 0, Math.PI * 2);
	ctx.stroke();
	ctx.restore();
	if (key.includes("estructuralista")) {
		dibujarEsquinas((ex, ey, sx, sy) => {
			ctx.strokeStyle = "rgba(42, 28, 16, 0.62)";
			ctx.beginPath();
			ctx.moveTo(ex, ey + sy * 124);
			ctx.lineTo(ex, ey);
			ctx.lineTo(ex + sx * 124, ey);
			ctx.moveTo(ex + sx * 16, ey + sy * 88);
			ctx.lineTo(ex + sx * 16, ey + sy * 16);
			ctx.lineTo(ex + sx * 88, ey + sy * 16);
			ctx.stroke();
			ctx.strokeStyle = paleta.oro;
			ctx.beginPath();
			ctx.moveTo(ex + sx * 16, ey + sy * 78);
			ctx.lineTo(ex + sx * 78, ey + sy * 16);
			ctx.stroke();
			const aInicio = sx > 0 ? sy > 0 ? 0 : -Math.PI / 2 : sy > 0 ? Math.PI / 2 : Math.PI;
			ctx.beginPath();
			ctx.arc(ex, ey, 64, aInicio, aInicio + Math.PI / 2);
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(ex, ey, 42, aInicio, aInicio + Math.PI / 2);
			ctx.stroke();
			ctx.strokeStyle = "rgba(42, 28, 16, 0.55)";
			for (let t = 22; t <= 110; t += 14) {
				const largo = t % 28 === 0 ? 9 : 5;
				ctx.beginPath();
				ctx.moveTo(ex + sx * t, ey - sy * 3);
				ctx.lineTo(ex + sx * t, ey + sy * largo);
				ctx.moveTo(ex - sx * 3, ey + sy * t);
				ctx.lineTo(ex + sx * largo, ey + sy * t);
				ctx.stroke();
			}
			ctx.fillStyle = paleta.primario;
			estrella4(ex + sx * 22, ey + sy * 22, 11, 3.5);
		});
		for (const my of [y + 20, y + h - 20]) {
			ctx.strokeStyle = paleta.tinta;
			ctx.fillStyle = paleta.oro;
			ctx.beginPath();
			ctx.moveTo(cx, my - 12);
			ctx.lineTo(cx + 18, my);
			ctx.lineTo(cx, my + 12);
			ctx.lineTo(cx - 18, my);
			ctx.closePath();
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(cx, my, 4, 0, Math.PI * 2);
			ctx.fill();
		}
	} else if (key.includes("alquimista")) {
		dibujarEsquinas((ex, ey, sx, sy) => {
			ctx.strokeStyle = "rgba(44, 28, 18, 0.62)";
			ctx.beginPath();
			ctx.moveTo(ex, ey + sy * 114);
			ctx.bezierCurveTo(ex + sx * 10, ey + sy * 28, ex + sx * 34, ey + sy * 10, ex + sx * 118, ey + sy * 2);
			ctx.stroke();
			for (const p of [
				{
					ox: 18,
					oy: 66,
					a: 1.05,
					sc: 1
				},
				{
					ox: 36,
					oy: 42,
					a: .72,
					sc: 1.1
				},
				{
					ox: 60,
					oy: 22,
					a: .42,
					sc: .95
				},
				{
					ox: 88,
					oy: 11,
					a: .16,
					sc: .85
				}
			]) {
				ctx.save();
				ctx.translate(ex + sx * p.ox, ey + sy * p.oy);
				ctx.scale(sx * p.sc, sy * p.sc);
				ctx.rotate(-p.a);
				ctx.fillStyle = "rgba(166, 120, 63, 0.25)";
				ctx.beginPath();
				ctx.moveTo(0, 0);
				ctx.quadraticCurveTo(13, -10, 28, 0);
				ctx.quadraticCurveTo(13, 10, 0, 0);
				ctx.fill();
				ctx.stroke();
				ctx.restore();
			}
			ctx.strokeStyle = paleta.primario;
			ctx.beginPath();
			ctx.arc(ex + sx * 24, ey + sy * 24, 15, 0, Math.PI * 2);
			ctx.stroke();
			ctx.fillStyle = paleta.oro;
			estrella4(ex + sx * 24, ey + sy * 24, 10, 3);
		});
		for (const mx of [x + 20, x + w - 20]) {
			ctx.strokeStyle = paleta.tinta;
			ctx.fillStyle = "rgba(166, 120, 63, 0.35)";
			ctx.beginPath();
			ctx.arc(mx, cy - 46, 9, 0, Math.PI * 2);
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(mx, cy, 12, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(mx, cy + 46, 9, 0, Math.PI * 2);
			ctx.stroke();
		}
	} else if (key.includes("centinela")) {
		ctx.lineWidth = 2.6;
		dibujarEsquinas((ex, ey, sx, sy) => {
			ctx.strokeStyle = "rgba(22, 18, 16, 0.72)";
			ctx.beginPath();
			ctx.moveTo(ex, ey + sy * 116);
			ctx.lineTo(ex, ey);
			ctx.lineTo(ex + sx * 116, ey);
			ctx.moveTo(ex + sx * 16, ey + sy * 84);
			ctx.lineTo(ex + sx * 16, ey + sy * 16);
			ctx.lineTo(ex + sx * 84, ey + sy * 16);
			ctx.stroke();
			ctx.fillStyle = paleta.primario;
			ctx.beginPath();
			ctx.moveTo(ex + sx * 16, ey + sy * 16);
			ctx.lineTo(ex + sx * 44, ey + sy * 16);
			ctx.lineTo(ex + sx * 16, ey + sy * 44);
			ctx.closePath();
			ctx.fill();
			ctx.strokeStyle = paleta.oro;
			ctx.beginPath();
			ctx.moveTo(ex + sx * 30, ey + sy * 62);
			ctx.lineTo(ex + sx * 30, ey + sy * 30);
			ctx.lineTo(ex + sx * 62, ey + sy * 30);
			ctx.stroke();
		});
		for (const mx of [x + 20, x + w - 20]) {
			ctx.fillStyle = paleta.primario;
			ctx.strokeStyle = paleta.tinta;
			for (const oy of [
				-58,
				0,
				58
			]) {
				ctx.beginPath();
				ctx.moveTo(mx, cy + oy - 13);
				ctx.lineTo(mx + 8, cy + oy);
				ctx.lineTo(mx, cy + oy + 13);
				ctx.lineTo(mx - 8, cy + oy);
				ctx.closePath();
				if (oy === 0) ctx.fill();
				ctx.stroke();
			}
		}
	} else if (key.includes("nomada")) {
		dibujarEsquinas((ex, ey, sx, sy) => {
			ctx.save();
			ctx.strokeStyle = paleta.oro;
			ctx.setLineDash([7, 7]);
			ctx.beginPath();
			ctx.moveTo(ex, ey + sy * 124);
			ctx.quadraticCurveTo(ex + sx * 30, ey + sy * 30, ex + sx * 124, ey);
			ctx.stroke();
			ctx.restore();
			ctx.fillStyle = paleta.primario;
			for (const [px, py] of [
				[14, 84],
				[44, 44],
				[84, 14]
			]) {
				ctx.beginPath();
				ctx.arc(ex + sx * px, ey + sy * py, 4, 0, Math.PI * 2);
				ctx.fill();
			}
			const bx = ex + sx * 24;
			const by = ey + sy * 24;
			ctx.strokeStyle = paleta.tinta;
			ctx.fillStyle = paleta.oro;
			estrella4(bx, by, 18, 4.5);
			ctx.beginPath();
			ctx.arc(bx, by, 12, 0, Math.PI * 2);
			ctx.stroke();
		});
		for (const mx of [x + 22, x + w - 22]) {
			ctx.strokeStyle = "rgba(42, 28, 16, 0.56)";
			ctx.beginPath();
			ctx.moveTo(mx, cy - 72);
			ctx.bezierCurveTo(mx - 12, cy - 36, mx + 12, cy - 12, mx, cy + 16);
			ctx.bezierCurveTo(mx - 12, cy + 44, mx + 12, cy + 60, mx, cy + 72);
			ctx.stroke();
		}
	} else if (key.includes("ancla")) {
		dibujarEsquinas((ex, ey, sx, sy) => {
			const ax = ex + sx * 34;
			const ay = ey + sy * 34;
			ctx.strokeStyle = paleta.tinta;
			ctx.beginPath();
			ctx.arc(ax, ay - 14, 6.5, 0, Math.PI * 2);
			ctx.moveTo(ax, ay - 7.5);
			ctx.lineTo(ax, ay + 24);
			ctx.moveTo(ax - 15, ay + 4);
			ctx.lineTo(ax + 15, ay + 4);
			ctx.moveTo(ax - 19, ay + 14);
			ctx.quadraticCurveTo(ax, ay + 30, ax + 19, ay + 14);
			ctx.stroke();
			ctx.strokeStyle = paleta.oro;
			ctx.beginPath();
			ctx.moveTo(ex, ey + sy * 92);
			ctx.lineTo(ex, ey);
			ctx.lineTo(ex + sx * 92, ey);
			ctx.stroke();
		});
		for (const my of [y + 20, y + h - 20]) {
			ctx.strokeStyle = paleta.tinta;
			ctx.beginPath();
			ctx.moveTo(cx - 64, my);
			ctx.lineTo(cx + 64, my);
			ctx.stroke();
			ctx.fillStyle = paleta.primario;
			estrella4(cx, my, 9, 3);
		}
	} else if (key.includes("observador")) {
		dibujarEsquinas((ex, ey, sx, sy) => {
			ctx.strokeStyle = paleta.tinta;
			ctx.beginPath();
			ctx.moveTo(ex, ey + sy * 68);
			ctx.lineTo(ex, ey);
			ctx.lineTo(ex + sx * 68, ey);
			ctx.stroke();
			const ox = ex + sx * 42;
			const oy = ey + sy * 34;
			ctx.fillStyle = "rgba(166, 120, 63, 0.22)";
			ctx.beginPath();
			ctx.moveTo(ox - 22, oy);
			ctx.quadraticCurveTo(ox, oy - 15, ox + 22, oy);
			ctx.quadraticCurveTo(ox, oy + 15, ox - 22, oy);
			ctx.fill();
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(ox, oy, 6, 0, Math.PI * 2);
			ctx.stroke();
			ctx.fillStyle = paleta.primario;
			ctx.beginPath();
			ctx.arc(ox, oy, 2.6, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = paleta.oro;
			estrella4(ex + sx * 86, ey + sy * 16, 8, 2.2);
			estrella4(ex + sx * 16, ey + sy * 86, 8, 2.2);
		});
		for (const mx of [x + 20, x + w - 20]) {
			ctx.fillStyle = paleta.oro;
			estrella4(mx, cy - 36, 7, 2);
			estrella4(mx, cy, 10, 2.6);
			estrella4(mx, cy + 36, 7, 2);
		}
	} else dibujarEsquinas((ex, ey, sx, sy) => {
		ctx.strokeStyle = paleta.tinta;
		ctx.beginPath();
		ctx.moveTo(ex, ey + sy * 72);
		ctx.lineTo(ex, ey);
		ctx.lineTo(ex + sx * 72, ey);
		ctx.stroke();
		ctx.fillStyle = paleta.oro;
		estrella4(ex + sx * 22, ey + sy * 22, 10, 3);
	});
	ctx.restore();
}
/**
* Dibuja una imagen recortada en modo "cover" dentro de un marco ornamental de carta o lámina.
*/
function dibujarImagenEnmarcada(ctx, img, x, y, w, h, opciones) {
	const radio = opciones?.radio ?? 8;
	const colorMarco = opciones?.colorMarco ?? "#2B2118";
	const colorOro = opciones?.colorOro ?? "#B8894B";
	const rot = opciones?.rotacionRad ?? 0;
	const conSombra = opciones?.conSombra ?? true;
	ctx.save();
	ctx.translate(x + w / 2, y + h / 2);
	if (rot) ctx.rotate(rot);
	const rx = -w / 2;
	const ry = -h / 2;
	const trazarRect = (ox, oy, ow, oh, r) => {
		const rr = Math.min(r, ow / 2, oh / 2);
		ctx.beginPath();
		ctx.moveTo(ox + rr, oy);
		ctx.lineTo(ox + ow - rr, oy);
		ctx.quadraticCurveTo(ox + ow, oy, ox + ow, oy + rr);
		ctx.lineTo(ox + ow, oy + oh - rr);
		ctx.quadraticCurveTo(ox + ow, oy + oh, ox + ow - rr, oy + oh);
		ctx.lineTo(ox + rr, oy + oh);
		ctx.quadraticCurveTo(ox, oy + oh, ox, oy + oh - rr);
		ctx.lineTo(ox, oy + rr);
		ctx.quadraticCurveTo(ox, oy, ox + rr, oy);
		ctx.closePath();
	};
	if (conSombra) {
		ctx.shadowColor = "rgba(38, 22, 10, 0.34)";
		ctx.shadowBlur = 22;
		ctx.shadowOffsetX = 0;
		ctx.shadowOffsetY = 10;
	}
	ctx.fillStyle = "#FAF4E6";
	trazarRect(rx - 5, ry - 5, w + 10, h + 10, radio + 3);
	ctx.fill();
	ctx.shadowColor = "transparent";
	ctx.shadowBlur = 0;
	ctx.shadowOffsetY = 0;
	ctx.save();
	trazarRect(rx, ry, w, h, radio);
	ctx.clip();
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = "high";
	const scale = Math.max(w / Math.max(1, img.width), h / Math.max(1, img.height));
	const sw = w / scale;
	const sh = h / scale;
	const sx = (img.width - sw) / 2;
	const sy = (img.height - sh) / 2;
	ctx.drawImage(img, sx, sy, sw, sh, rx, ry, w, h);
	ctx.restore();
	ctx.strokeStyle = colorMarco;
	ctx.lineWidth = 2.2;
	trazarRect(rx, ry, w, h, radio);
	ctx.stroke();
	ctx.strokeStyle = colorOro;
	ctx.lineWidth = 1.4;
	trazarRect(rx - 5, ry - 5, w + 10, h + 10, radio + 3);
	ctx.stroke();
	ctx.restore();
}
/**
* Dibuja un sello lacre borgoña realista con relieve radial, anilla grabada y sombra.
*/
function dibujarSelloLacre(ctx, sx, sy, radio, subtexto = "ARCHIVO") {
	ctx.save();
	ctx.fillStyle = "rgba(38, 18, 10, 0.34)";
	ctx.beginPath();
	ctx.arc(sx + 2, sy + 5, radio + 3, 0, Math.PI * 2);
	ctx.fill();
	const gradLacre = ctx.createRadialGradient(sx - radio * .3, sy - radio * .3, radio * .1, sx, sy, radio);
	gradLacre.addColorStop(0, "#B93C3D");
	gradLacre.addColorStop(.6, "#8F2123");
	gradLacre.addColorStop(1, "#5A1113");
	ctx.fillStyle = gradLacre;
	ctx.beginPath();
	for (let i = 0; i <= 24; i += 1) {
		const ang = i / 24 * Math.PI * 2;
		const onda = Math.sin(ang * 6) * 2.1 + Math.cos(ang * 4) * 1.1;
		const px = sx + Math.cos(ang) * (radio + onda);
		const py = sy + Math.sin(ang) * (radio + onda);
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();
	ctx.fill();
	ctx.strokeStyle = "rgba(248, 232, 200, 0.65)";
	ctx.lineWidth = 1.6;
	ctx.beginPath();
	ctx.arc(sx, sy, radio * .8, 0, Math.PI * 2);
	ctx.stroke();
	ctx.setLineDash([3, 4]);
	ctx.beginPath();
	ctx.arc(sx, sy, radio * .7, 0, Math.PI * 2);
	ctx.stroke();
	ctx.setLineDash([]);
	ctx.fillStyle = "#FBF4E6";
	ctx.textAlign = "center";
	ctx.font = `700 ${Math.round(radio * .36)}px "Cinzel", Georgia, serif`;
	ctx.fillText(BRAND_CONFIG.nombreCorto, sx, sy - Math.round(radio * .03));
	ctx.font = `600 ${Math.round(radio * .19)}px "Oswald", "Inter", sans-serif`;
	ctx.fillText(subtexto, sx, sy + Math.round(radio * .27));
	ctx.restore();
}
// src/utils/cedulaImagen.ts
var MARGEN = 48;
var ESCALA_HI_DPI = 2;
var FONT_DISPLAY = "\"Cinzel\", Georgia, serif";
var FONT_LABEL = "\"Oswald\", \"Inter\", system-ui, sans-serif";
var FONT_BODY = "\"Inter\", system-ui, -apple-system, sans-serif";
var FONT_QUOTE = "Georgia, \"Times New Roman\", serif";
var FONT_MONO = "\"IBM Plex Mono\", ui-monospace, monospace";
var TINTA = "#15110E";
var TINTA_SEC = "#332920";
var TINTA_MUTED = "#4C3E30";
var CREMA_PANEL = "rgba(252, 247, 236, 0.78)";
var CREMA_PANEL_WA = "rgba(252, 247, 236, 0.85)";
var FONDO_SI = "rgba(220, 236, 222, 0.78)";
var FONDO_SI_WA = "rgba(221, 237, 223, 0.86)";
var BORDE_SI = "rgba(72, 112, 80, 0.50)";
var TITULO_SI = "#244D2E";
var ACENTO_SI = "#3A7448";
var REMACHE_SI = "rgba(72, 112, 80, 0.62)";
var FONDO_NO = "rgba(226, 225, 222, 0.80)";
var FONDO_NO_WA = "rgba(228, 227, 224, 0.87)";
var BORDE_NO = "rgba(98, 96, 92, 0.48)";
var TITULO_NO = "#42403C";
var ACENTO_NO = "#6E6B66";
var REMACHE_NO = "rgba(98, 96, 92, 0.56)";
async function asegurarFuentesCargadas() {
	if (typeof document !== "undefined" && document.fonts?.ready) try {
		await document.fonts.ready;
	} catch {}
}
function crearCanvasHiDpi(ancho, alto) {
	const canvas = document.createElement("canvas");
	canvas.width = ancho * ESCALA_HI_DPI;
	canvas.height = alto * ESCALA_HI_DPI;
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("Canvas no disponible.");
	ctx.scale(ESCALA_HI_DPI, ESCALA_HI_DPI);
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = "high";
	return {
		canvas,
		ctx
	};
}
function envolverTexto(ctx, texto, maxWidth, maxLineas) {
	const limpio = (texto || "").trim().replace(/\s+/g, " ");
	if (!limpio) return [];
	const palabras = limpio.split(" ");
	const lineas = [];
	let actual = "";
	let idx = 0;
	while (idx < palabras.length) {
		const palabra = palabras[idx];
		const prueba = actual ? `${actual} ${palabra}` : palabra;
		if (ctx.measureText(prueba).width <= maxWidth) {
			actual = prueba;
			idx += 1;
		} else if (actual) {
			lineas.push(actual);
			actual = "";
			if (lineas.length === maxLineas - 1) {
				let ultima = palabra;
				idx += 1;
				while (idx < palabras.length) {
					const pNext = `${ultima} ${palabras[idx]}`;
					if (ctx.measureText(pNext).width <= maxWidth) {
						ultima = pNext;
						idx += 1;
					} else break;
				}
				if (idx < palabras.length) {
					while (ultima.length > 0 && ctx.measureText(`${ultima}…`).width > maxWidth) ultima = ultima.slice(0, -1);
					ultima = `${ultima.trimEnd()}…`;
				}
				lineas.push(ultima);
				return lineas;
			}
		} else {
			let rec = palabra;
			while (rec.length > 1 && ctx.measureText(`${rec}…`).width > maxWidth) rec = rec.slice(0, -1);
			lineas.push(`${rec}…`);
			idx += 1;
			if (lineas.length >= maxLineas) return lineas;
		}
	}
	if (actual && lineas.length < maxLineas) lineas.push(actual);
	return lineas;
}
function formatearInstagram(ig) {
	const raw = (ig || "").trim();
	if (!raw) return "";
	if (raw.startsWith("http") || raw.startsWith("@")) return raw;
	return `@${raw}`;
}
function dibujarBasePergamino(ctx, ancho, alto, tituloHoja, subtituloHoja, datos, reversoImg, esCuadrado, esHistoria, logoImg = null) {
	const arquetipo = datos.paquete.diagnostico?.arquetipo;
	const paleta = obtenerPaletaArquetipo(arquetipo);
	dibujarFondoPapiroCarta(ctx, 0, 0, ancho, alto, reversoImg, datos.optimizadoWhatsApp ? .35 : .44, Boolean(datos.optimizadoWhatsApp));
	dibujarMarcoTripleCarta(ctx, MARGEN, ancho, alto, paleta);
	dibujarBocetosArquetipo(ctx, 66, 66, ancho - 132, alto - 132, arquetipo);
	const yBase = esCuadrado ? 88 : esHistoria ? 122 : 104;
	if (logoImg) {
		const logoSize = esCuadrado ? 66 : 82;
		dibujarLogoDinkyCanvas(ctx, logoImg, 86, yBase - (esCuadrado ? 14 : 18), logoSize, { colorOro: paleta.oro });
	}
	const estudio = (datos.nombreEstudio || BRAND_CONFIG.nombreEstudio).toUpperCase();
	ctx.fillStyle = paleta.primario;
	ctx.font = `600 ${esCuadrado ? 19 : 22}px ${FONT_LABEL}`;
	ctx.textAlign = "center";
	ctx.fillText(estudio, ancho / 2, yBase);
	ctx.fillStyle = TINTA;
	ctx.font = `700 ${esCuadrado ? 40 : 48}px ${FONT_DISPLAY}`;
	ctx.fillText(tituloHoja, ancho / 2, yBase + (esCuadrado ? 44 : 52));
	ctx.fillStyle = TINTA_SEC;
	ctx.font = `italic ${esCuadrado ? 19 : 22}px ${FONT_QUOTE}`;
	ctx.fillText(subtituloHoja, ancho / 2, yBase + (esCuadrado ? 69 : 82));
	const sepY = yBase + (esCuadrado ? 84 : 104);
	dibujarOrnamentoDivisor(ctx, ancho / 2, sepY, ancho - 96 - 140, "#3B2B1B", paleta.primario);
	return {
		sepY,
		paleta
	};
}
function dibujarSelloYPie(ctx, ancho, alto, datos, selloEtiqueta, esCuadrado, notaSeguimiento) {
	const paleta = obtenerPaletaArquetipo(datos.paquete.diagnostico?.arquetipo);
	const altoPie = esCuadrado ? 188 : 242;
	const baseLineY = alto - altoPie;
	ctx.save();
	ctx.fillStyle = datos.optimizadoWhatsApp ? "rgba(252, 247, 236, 0.80)" : "rgba(252, 247, 236, 0.70)";
	ctx.fillRect(70, baseLineY, ancho - 140, altoPie - MARGEN - 18);
	ctx.restore();
	dibujarOrnamentoDivisor(ctx, ancho / 2, baseLineY, ancho - 96 - 96, "rgba(59, 43, 27, 0.55)", paleta.oro);
	dibujarSelloLacre(ctx, ancho - 142, alto - (esCuadrado ? 120 : 148), esCuadrado ? 42 : 52, selloEtiqueta);
	const xIzq = 88;
	const maxAnchoPie = ancho - 96 - 208;
	let py = baseLineY + (esCuadrado ? 24 : 32);
	if (notaSeguimiento && !esCuadrado) {
		ctx.textAlign = "left";
		ctx.fillStyle = paleta.primario;
		ctx.font = `italic 19px ${FONT_QUOTE}`;
		const lsNota = envolverTexto(ctx, notaSeguimiento, maxAnchoPie, 2);
		for (const ln of lsNota) {
			ctx.fillText(ln, xIzq, py);
			py += 24;
		}
		py += 6;
	}
	ctx.textAlign = "left";
	ctx.fillStyle = TINTA_MUTED;
	ctx.font = `600 ${esCuadrado ? 14 : 16}px ${FONT_LABEL}`;
	ctx.fillText("CONTACTO DEL ARTISTA Y ESTUDIO", xIzq, py);
	py += esCuadrado ? 23 : 29;
	ctx.fillStyle = TINTA;
	ctx.font = `700 ${esCuadrado ? 19 : 23}px ${FONT_BODY}`;
	const igFmt = formatearInstagram(datos.instagram);
	const lineaArtista = `${datos.nombreArtista}${igFmt ? `  ·  IG: ${igFmt}` : ""}`;
	ctx.fillText(envolverTexto(ctx, lineaArtista, maxAnchoPie, 1)[0] || datos.nombreArtista, xIzq, py);
	py += esCuadrado ? 22 : 28;
	const lineaTelCorreo = [
		datos.whatsapp ? `WhatsApp: ${datos.whatsapp}` : "",
		datos.telefono && datos.telefono !== datos.whatsapp ? `Tel: ${datos.telefono}` : "",
		datos.correo ? datos.correo : ""
	].filter(Boolean).join(" · ");
	ctx.fillStyle = TINTA_SEC;
	ctx.font = `600 ${esCuadrado ? 16 : 19}px ${FONT_BODY}`;
	if (lineaTelCorreo) {
		const ltc = envolverTexto(ctx, lineaTelCorreo, maxAnchoPie, 1)[0];
		if (ltc) {
			ctx.fillText(ltc, xIzq, py);
			py += esCuadrado ? 20 : 26;
		}
	}
	const lineaUbiPort = [datos.ubicacion ? datos.ubicacion : "", datos.horarios ? `Horario: ${datos.horarios}` : ""].filter(Boolean).join(" · ");
	if (lineaUbiPort) {
		const lup = envolverTexto(ctx, lineaUbiPort, maxAnchoPie, 1)[0];
		if (lup) {
			ctx.fillText(lup, xIzq, py);
			py += esCuadrado ? 20 : 26;
		}
	}
	if (datos.portafolioUrl && !esCuadrado) {
		ctx.fillStyle = paleta.primario;
		ctx.font = `500 16px ${FONT_MONO}`;
		const lp = envolverTexto(ctx, `Portafolio: ${datos.portafolioUrl}`, maxAnchoPie, 1)[0];
		if (lp) ctx.fillText(lp, xIzq, py);
	}
	const fechaTxt = datos.fechaEmision || formatFecha(/* @__PURE__ */ new Date(), void 0, {
		day: "2-digit",
		month: "long",
		year: "numeric"
	});
	ctx.fillStyle = TINTA_MUTED;
	ctx.font = `600 ${esCuadrado ? 13 : 15}px ${FONT_MONO}`;
	const idTxt = datos.paquete.idEnvio ? `${datos.paquete.idEnvio}  ·  ` : "";
	ctx.fillText(`${idTxt}${fechaTxt}`, xIzq, alto - (esCuadrado ? 71 : 74));
}
function dibujarCaja(ctx, x, y, w, h, fondo = CREMA_PANEL, borde = "rgba(42, 31, 22, 0.34)", colorRemache = "rgba(166, 120, 63, 0.65)") {
	ctx.save();
	ctx.fillStyle = fondo;
	ctx.fillRect(x, y, w, h);
	ctx.strokeStyle = borde;
	ctx.lineWidth = 1.4;
	ctx.strokeRect(x, y, w, h);
	ctx.fillStyle = colorRemache;
	const d = 6;
	for (const [cx, cy] of [
		[x + d, y + d],
		[x + w - d, y + d],
		[x + d, y + h - d],
		[x + w - d, y + h - d]
	]) {
		ctx.beginPath();
		ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}
function canvasABlob(canvas, mime = "image/png", calidad = .95) {
	return new Promise((resolve, reject) => {
		canvas.toBlob((blob) => {
			if (blob) resolve(blob);
			else reject(/* @__PURE__ */ new Error("No se pudo generar la imagen."));
		}, mime, calidad);
	});
}
function downsamplearCanvas(origen, anchoDestino, altoDestino) {
	const destino = document.createElement("canvas");
	destino.width = anchoDestino;
	destino.height = altoDestino;
	const ctx = destino.getContext("2d");
	if (!ctx) return origen;
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = "high";
	ctx.fillStyle = "#FBF5E6";
	ctx.fillRect(0, 0, anchoDestino, altoDestino);
	ctx.drawImage(origen, 0, 0, anchoDestino, altoDestino);
	return destino;
}
async function generarImagenHoja1Arquetipo(datos) {
	const formatoKey = datos.formato || "historia";
	const dim = FORMATOS_CEDULA_IMAGEN[formatoKey];
	const ancho = dim.ancho;
	const alto = dim.alto;
	const esCuadrado = formatoKey === "cuadricula";
	const esHistoria = formatoKey === "historia";
	const p = datos.paquete;
	const diag = p.diagnostico;
	const arquetipo = diag?.arquetipo || "Por definir";
	const perfilArq = obtenerPerfilArquetipo(arquetipo);
	const guia = obtenerGuiaTatuajeArquetipo(arquetipo);
	const rec = obtenerRecomendacionesArquetipo({
		arquetipo,
		estilo: diag?.estilo,
		tamano: diag?.tamano,
		zona: p.cita.zona,
		etapaEmocional: perfilArq?.Etapa_proceso
	});
	const fraseSecundaria = obtenerFraseSecundariaArquetipo(arquetipo);
	const [, reversoImg, logoImg, arquetipoImg, imgI, imgII, imgIII, imgIV] = await Promise.all([
		asegurarFuentesCargadas(),
		cargarImagenReversoCarta(),
		cargarImagenLogoDinky(),
		cargarImagenArquetipo(arquetipo),
		cargarImagenCartaRitual(p.ritual.bloqueI),
		cargarImagenCartaRitual(p.ritual.bloqueII),
		cargarImagenCartaRitual(p.ritual.bloqueIII),
		cargarImagenCartaRitual(p.ritual.bloqueIV)
	]);
	const { canvas, ctx } = crearCanvasHiDpi(ancho, alto);
	const esWA = Boolean(datos.optimizadoWhatsApp);
	const cremaPanel = esWA ? CREMA_PANEL_WA : CREMA_PANEL;
	const { sepY, paleta } = dibujarBasePergamino(ctx, ancho, alto, "CÉDULA DE ARQUETIPO", "Lámina oficial del ritual de cartas", datos, reversoImg, esCuadrado, esHistoria, logoImg);
	const xPad = 90;
	const wUtil = ancho - 180;
	const cartasData = [
		{
			etiqueta: "I · Pulso",
			valor: p.ritual.bloqueI || "—",
			img: imgI,
			rot: -.04
		},
		{
			etiqueta: "II · Núcleo",
			valor: p.ritual.bloqueII || "—",
			img: imgII,
			rot: -.015
		},
		{
			etiqueta: "III · Forma",
			valor: p.ritual.bloqueIII || "—",
			img: imgIII,
			rot: .015
		},
		{
			etiqueta: "IV · Sombra",
			valor: p.ritual.bloqueIV || "—",
			img: imgIV,
			rot: .04
		}
	];
	const dibujarColumnaCualidades = (opts) => {
		const { titulo, items, x, yTop, w, h, fondo, borde, colorRemache, colorTitulo, colorMarca, compacto } = opts;
		ctx.save();
		const fsTitulo = compacto ? 16 : esHistoria ? 20 : 18;
		const fsItem = compacto ? 18 : esHistoria ? 22 : 20;
		const lineH = compacto ? 23 : esHistoria ? 28 : 25;
		const gapItem = compacto ? 9 : esHistoria ? 14 : 11;
		dibujarCaja(ctx, x, yTop, w, h, fondo, borde, colorRemache);
		const padX = compacto ? 15 : 20;
		const innerW = w - padX * 2;
		const anchorX = x + padX;
		const bullet = "✦";
		const bulletW = compacto ? 18 : 22;
		const textX = anchorX + bulletW;
		const textMaxW = Math.max(60, innerW - bulletW);
		ctx.textAlign = "left";
		ctx.fillStyle = colorTitulo;
		ctx.font = `700 ${fsTitulo}px ${FONT_LABEL}`;
		ctx.fillText(titulo, anchorX, yTop + (compacto ? 28 : 36));
		const ruleY = yTop + (compacto ? 39 : 49);
		ctx.strokeStyle = colorMarca;
		ctx.lineWidth = 1.8;
		ctx.beginPath();
		ctx.moveTo(anchorX, ruleY);
		ctx.lineTo(anchorX + Math.min(130, innerW), ruleY);
		ctx.stroke();
		let cy = ruleY + (compacto ? 27 : 34);
		const maxY = yTop + h - (compacto ? 12 : 16);
		const lista = items.slice(0, compacto ? 4 : 5);
		for (const item of lista) {
			ctx.font = `600 ${fsItem}px ${FONT_BODY}`;
			const lineas = envolverTexto(ctx, item, textMaxW, 2);
			if (cy + (lineas.length - 1) * lineH > maxY) break;
			ctx.fillStyle = colorMarca;
			ctx.font = `700 ${compacto ? 15 : 18}px ${FONT_BODY}`;
			ctx.fillText(bullet, anchorX, cy);
			ctx.fillStyle = TINTA;
			ctx.font = `600 ${fsItem}px ${FONT_BODY}`;
			for (const ln of lineas) {
				ctx.fillText(ln, textX, cy);
				cy += lineH;
			}
			cy += gapItem;
		}
		ctx.restore();
	};
	let y = sepY + (esCuadrado ? 22 : esHistoria ? 30 : 24);
	ctx.textAlign = "center";
	if (p.cliente.nombre) {
		ctx.fillStyle = TINTA_MUTED;
		ctx.font = `600 ${esCuadrado ? 15 : 18}px ${FONT_LABEL}`;
		ctx.fillText(`OTORGADA A  ·  ${p.cliente.nombre.toUpperCase()}`.slice(0, 48), ancho / 2, y);
		y += esCuadrado ? 21 : esHistoria ? 28 : 24;
	}
	ctx.fillStyle = paleta.primario;
	ctx.font = `600 ${esCuadrado ? 16 : 19}px ${FONT_LABEL}`;
	ctx.fillText("ARQUETIPO REVELADO", ancho / 2, y);
	y += esCuadrado ? 47 : esHistoria ? 58 : 50;
	ctx.fillStyle = TINTA;
	ctx.font = `700 ${esCuadrado ? 52 : esHistoria ? 66 : 56}px ${FONT_DISPLAY}`;
	ctx.fillText(envolverTexto(ctx, arquetipo, wUtil - 24, 1)[0] || arquetipo, ancho / 2, y);
	y += esCuadrado ? 24 : esHistoria ? 32 : 27;
	const subIdentidad = [diag?.estilo || "Lectura de autor", perfilArq?.Etapa_proceso ? `Etapa: ${perfilArq.Etapa_proceso}` : ""].filter(Boolean).join("  ·  ");
	ctx.fillStyle = paleta.primario;
	ctx.font = `italic ${esCuadrado ? 19 : esHistoria ? 24 : 21}px ${FONT_QUOTE}`;
	ctx.fillText(envolverTexto(ctx, subIdentidad, wUtil - 20, 1)[0] || subIdentidad, ancho / 2, y);
	y += esCuadrado ? 14 : esHistoria ? 22 : 16;
	const artW = esCuadrado ? 170 : esHistoria ? 248 : 212;
	const artH = Math.round(artW * 1.33);
	const gapCol = esCuadrado ? 16 : 18;
	const sideW = Math.floor((wUtil - artW - gapCol * 2) / 2);
	const sideH = esCuadrado ? 246 : esHistoria ? 364 : 308;
	const artX = Math.round(ancho / 2 - artW / 2);
	const sideY = y;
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
		fondo: esWA ? FONDO_SI_WA : FONDO_SI,
		borde: BORDE_SI,
		colorRemache: REMACHE_SI,
		colorTitulo: TITULO_SI,
		colorMarca: ACENTO_SI,
		compacto: esCuadrado
	});
	dibujarColumnaCualidades({
		titulo: "LEJOS DE TU TRAZO",
		items: guia.cualidadesNo,
		x: artX + artW + gapCol,
		yTop: sideY,
		w: sideW,
		h: sideH,
		fondo: esWA ? FONDO_NO_WA : FONDO_NO,
		borde: BORDE_NO,
		colorRemache: REMACHE_NO,
		colorTitulo: TITULO_NO,
		colorMarca: ACENTO_NO,
		compacto: esCuadrado
	});
	if (arquetipoImg) dibujarImagenEnmarcada(ctx, arquetipoImg, artX, artY, artW, artH, {
		radio: 10,
		colorMarco: TINTA,
		colorOro: paleta.oro
	});
	else {
		dibujarCaja(ctx, artX, artY, artW, artH, cremaPanel, paleta.oro);
		ctx.fillStyle = paleta.primario;
		ctx.font = `700 ${esCuadrado ? 52 : 76}px ${FONT_DISPLAY}`;
		ctx.textAlign = "center";
		ctx.fillText(paleta.emblema, artX + artW / 2, artY + artH / 2 + 20);
	}
	y = sideY + sideH + (esCuadrado ? 14 : esHistoria ? 24 : 18);
	const altoNorte = esCuadrado ? 122 : esHistoria ? 264 : 188;
	dibujarCaja(ctx, xPad, y, wUtil, altoNorte, cremaPanel, paleta.oro);
	ctx.textAlign = "center";
	ctx.fillStyle = paleta.primario;
	ctx.font = `700 ${esCuadrado ? 16 : 20}px ${FONT_LABEL}`;
	ctx.fillText("LA BRÚJULA DE TU CAMINO", ancho / 2, y + (esCuadrado ? 26 : 34));
	ctx.fillStyle = TINTA;
	ctx.font = `600 ${esCuadrado ? 18 : esHistoria ? 23 : 20}px ${FONT_BODY}`;
	const norteLineas = envolverTexto(ctx, guia.porQue, wUtil - (esCuadrado ? 32 : 48), esCuadrado ? 3 : esHistoria ? 4 : 3);
	let ny = y + (esCuadrado ? 53 : esHistoria ? 70 : 62);
	for (const nl of norteLineas) {
		ctx.fillText(nl, ancho / 2, ny);
		ny += esCuadrado ? 24 : esHistoria ? 31 : 27;
	}
	if (!esCuadrado && perfilArq?.Respuesta_social && ny + 30 < y + altoNorte - 18) {
		ctx.fillStyle = TINTA_SEC;
		ctx.font = `italic ${esHistoria ? 20 : 18}px ${FONT_QUOTE}`;
		const rsLineas = envolverTexto(ctx, perfilArq.Respuesta_social, wUtil - 52, esHistoria ? 2 : 1);
		ny += 8;
		for (const rl of rsLineas) {
			if (ny > y + altoNorte - 38) break;
			ctx.fillText(rl, ancho / 2, ny);
			ny += esHistoria ? 26 : 22;
		}
	}
	if (!esCuadrado && rec?.tradicion) {
		ctx.fillStyle = TINTA_MUTED;
		ctx.font = `600 ${esHistoria ? 17 : 15}px ${FONT_BODY}`;
		const tradTxt = envolverTexto(ctx, rec.tradicion, wUtil - 48, 1)[0];
		if (tradTxt) ctx.fillText(tradTxt, ancho / 2, y + altoNorte - 17);
	}
	y += altoNorte + (esCuadrado ? 14 : esHistoria ? 24 : 18);
	if (!esCuadrado && diag?.fraseAutor) {
		const altoFrase = esHistoria ? 186 : 142;
		dibujarCaja(ctx, xPad, y, wUtil, altoFrase, cremaPanel, "rgba(66, 46, 26, 0.34)");
		ctx.textAlign = "center";
		ctx.fillStyle = paleta.primario;
		ctx.font = `700 18px ${FONT_LABEL}`;
		ctx.fillText("FRASE DE AUTOR", ancho / 2, y + 31);
		ctx.fillStyle = TINTA;
		ctx.font = `italic ${esHistoria ? 27 : 23}px ${FONT_QUOTE}`;
		const lsF = envolverTexto(ctx, `“${diag.fraseAutor}”`, wUtil - 48, esHistoria ? 3 : 2);
		let fy = y + (esHistoria ? 72 : 63);
		for (const lf of lsF) {
			ctx.fillText(lf, ancho / 2, fy);
			fy += esHistoria ? 34 : 29;
		}
		if (fraseSecundaria && y + altoFrase - 18 > fy + 8) {
			ctx.fillStyle = TINTA_MUTED;
			ctx.font = `italic ${esHistoria ? 18 : 16}px ${FONT_QUOTE}`;
			const lsSec = envolverTexto(ctx, fraseSecundaria, wUtil - 52, 1)[0];
			if (lsSec) ctx.fillText(lsSec, ancho / 2, y + altoFrase - 17);
		}
		y += altoFrase + (esHistoria ? 28 : 20);
	}
	ctx.textAlign = "center";
	ctx.fillStyle = paleta.primario;
	ctx.font = `700 ${esCuadrado ? 16 : 19}px ${FONT_LABEL}`;
	ctx.fillText("LAS CUATRO CARTAS DE TU LECTURA", ancho / 2, y);
	y += esCuadrado ? 16 : esHistoria ? 22 : 18;
	const cardW = esCuadrado ? 84 : esHistoria ? 148 : 118;
	const cardH = Math.round(cardW * 1.54);
	const gapC = esCuadrado ? 48 : esHistoria ? 46 : 58;
	const totalW = cardW * 4 + gapC * 3;
	const startX = ancho / 2 - totalW / 2;
	cartasData.forEach((c, idx) => {
		const cx = startX + idx * (cardW + gapC);
		const liftY = esCuadrado ? 0 : idx === 1 || idx === 2 ? -4 : 4;
		if (c.img) dibujarImagenEnmarcada(ctx, c.img, cx, y + liftY, cardW, cardH, {
			radio: esCuadrado ? 5 : 7,
			colorMarco: TINTA,
			colorOro: paleta.oro,
			rotacionRad: esCuadrado ? c.rot * .45 : c.rot * .8
		});
		else {
			dibujarCaja(ctx, cx, y + liftY, cardW, cardH);
			ctx.fillStyle = paleta.primario;
			ctx.font = `700 ${esCuadrado ? 18 : 22}px ${FONT_DISPLAY}`;
			ctx.fillText(c.etiqueta.split(" ")[0], cx + cardW / 2, y + liftY + cardH / 2);
		}
		ctx.textAlign = "center";
		ctx.fillStyle = paleta.primario;
		ctx.font = `700 ${esCuadrado ? 14 : 16}px ${FONT_LABEL}`;
		ctx.fillText(c.etiqueta.toUpperCase(), cx + cardW / 2, y + cardH + (esCuadrado ? 18 : 26));
		ctx.fillStyle = TINTA;
		ctx.font = `600 ${esCuadrado ? 15 : 17}px ${FONT_BODY}`;
		ctx.fillText(envolverTexto(ctx, c.valor, cardW + 44, 1)[0] || "—", cx + cardW / 2, y + cardH + (esCuadrado ? 36 : 48));
	});
	const verb = [p.ritual.intento1, p.ritual.intento2].filter(Boolean).join(" / ");
	const yVerb = y + cardH + (esHistoria ? 84 : 68);
	if (verb && !esCuadrado && yVerb < alto - 254) {
		ctx.textAlign = "center";
		ctx.fillStyle = TINTA_SEC;
		ctx.font = `italic 20px ${FONT_QUOTE}`;
		const lv = envolverTexto(ctx, `Tu palabra clave: “${verb}”`, wUtil - 40, 1)[0];
		if (lv) ctx.fillText(lv, ancho / 2, yVerb);
	}
	dibujarSelloYPie(ctx, ancho, alto, datos, "ARQUETIPO", esCuadrado, "Recuerda: puedes agendar cuando estés listo o escribirme para dar vida a tu diseño personalizado.");
	if (esWA) return canvasABlob(downsamplearCanvas(canvas, ancho, alto), "image/jpeg", .94);
	return canvasABlob(canvas);
}
/** Genera la lámina de arquetipo optimizada específicamente para Estado de WhatsApp (1080×1920 JPEG nítido). */
async function generarImagenEstadoWhatsApp(datos) {
	return generarImagenHoja1Arquetipo({
		...datos,
		formato: "historia",
		optimizadoWhatsApp: true
	});
}
async function generarImagenHoja2Registro(datos) {
	const formatoKey = datos.formato || "historia";
	const dim = FORMATOS_CEDULA_IMAGEN[formatoKey];
	const ancho = dim.ancho;
	const alto = dim.alto;
	const esCuadrado = formatoKey === "cuadricula";
	const esHistoria = formatoKey === "historia";
	const p = datos.paquete;
	const arqVal = (p.diagnostico?.arquetipo || "").trim();
	const hayArquetipo = Boolean(arqVal && arqVal !== "No definido");
	const [, reversoImg, logoImg, arquetipoImg] = await Promise.all([
		asegurarFuentesCargadas(),
		cargarImagenReversoCarta(),
		cargarImagenLogoDinky(),
		hayArquetipo ? cargarImagenArquetipo(arqVal) : Promise.resolve(null)
	]);
	const { canvas, ctx } = crearCanvasHiDpi(ancho, alto);
	const { sepY, paleta } = dibujarBasePergamino(ctx, ancho, alto, "REGISTRO HISTÓRICO", "Verificación de cita, datos y condiciones", datos, reversoImg, esCuadrado, esHistoria, logoImg);
	const xPad = 90;
	const wUtil = ancho - 180;
	let y = sepY + (esCuadrado ? 24 : esHistoria ? 48 : 34);
	const altoCod = esCuadrado ? 92 : 122;
	dibujarCaja(ctx, xPad, y, wUtil, altoCod, CREMA_PANEL, paleta.primario);
	ctx.textAlign = "left";
	ctx.fillStyle = paleta.primario;
	ctx.font = `700 ${esCuadrado ? 15 : 18}px ${FONT_LABEL}`;
	ctx.fillText("CÓDIGO DE REFERENCIA DE FICHA", 114, y + (esCuadrado ? 31 : 38));
	ctx.fillStyle = TINTA;
	ctx.font = `700 ${esCuadrado ? 29 : 36}px ${FONT_MONO}`;
	ctx.fillText(p.idEnvio || "PENDIENTE", 114, y + (esCuadrado ? 69 : 86));
	if (datos.codigoCita) {
		ctx.textAlign = "right";
		ctx.fillStyle = paleta.primario;
		ctx.font = `700 ${esCuadrado ? 15 : 18}px ${FONT_LABEL}`;
		ctx.fillText("VERIFICACIÓN DE CITA", xPad + wUtil - 24, y + (esCuadrado ? 31 : 38));
		ctx.fillStyle = TINTA;
		ctx.font = `700 ${esCuadrado ? 29 : 36}px ${FONT_MONO}`;
		ctx.fillText(datos.codigoCita, xPad + wUtil - 24, y + (esCuadrado ? 69 : 86));
	}
	ctx.textAlign = "left";
	y += altoCod + (esCuadrado ? 22 : esHistoria ? 38 : 28);
	ctx.fillStyle = paleta.primario;
	ctx.font = `700 ${esCuadrado ? 17 : 20}px ${FONT_LABEL}`;
	ctx.fillText("DATOS DEL CLIENTE", xPad, y);
	y += esCuadrado ? 12 : 16;
	const mayorTxt = p.cliente.mayorDeEdad === true ? "Sí" : p.cliente.mayorDeEdad === false ? "No (requiere tutor)" : "";
	const filasCliente = [
		["Nombre", p.cliente.nombre || "—"],
		["Correo", p.cliente.correo || "—"],
		["WhatsApp", p.cliente.telefono || "—"],
		["Edad", [p.cliente.edad ? `${p.cliente.edad} años` : "", mayorTxt].filter(Boolean).join(" · ") || "—"]
	];
	const rowH = esCuadrado ? 42 : esHistoria ? 62 : 52;
	dibujarCaja(ctx, xPad, y, wUtil, filasCliente.length * rowH + 14);
	filasCliente.forEach(([k, v], i) => {
		const ry = y + (esCuadrado ? 32 : 41) + i * rowH;
		ctx.fillStyle = TINTA_MUTED;
		ctx.font = `700 ${esCuadrado ? 15 : 17}px ${FONT_LABEL}`;
		ctx.fillText(k.toUpperCase(), 112, ry);
		ctx.fillStyle = TINTA;
		ctx.font = `600 ${esCuadrado ? 19 : 23}px ${FONT_BODY}`;
		ctx.fillText(envolverTexto(ctx, v, wUtil - (esCuadrado ? 185 : 246), 1)[0] || "—", xPad + (esCuadrado ? 162 : 224), ry);
	});
	y += filasCliente.length * rowH + (esCuadrado ? 26 : esHistoria ? 44 : 34);
	ctx.fillStyle = paleta.primario;
	ctx.font = `700 ${esCuadrado ? 17 : 20}px ${FONT_LABEL}`;
	ctx.fillText("DETALLES DE LA SOLICITUD", xPad, y);
	y += esCuadrado ? 12 : 16;
	const mostrarThumbArq = Boolean(arquetipoImg && !esCuadrado);
	const thumbW = 132;
	const thumbH = 176;
	const anchoBoxCita = mostrarThumbArq ? wUtil - thumbW - 24 : wUtil;
	const filasCita = [
		["Fecha", p.cita.fechaTentativa || "Por coordinar"],
		["Zona", p.cita.zona || "Por definir"],
		["Tamaño / Rango", [p.cliente.tamanoIdeal || p.diagnostico?.tamano, p.cita.rangoPresupuesto].filter(Boolean).join(" · ") || "Por definir"],
		[hayArquetipo ? "Arquetipo / Estilo" : "Estilo", [hayArquetipo ? arqVal : "", p.diagnostico?.estilo || p.cita.estiloDeseado || p.cliente.estiloInteres].filter(Boolean).join(" · ") || "Por definir"]
	];
	dibujarCaja(ctx, xPad, y, anchoBoxCita, filasCita.length * rowH + 14);
	filasCita.forEach(([k, v], i) => {
		const ry = y + (esCuadrado ? 32 : 41) + i * rowH;
		ctx.fillStyle = TINTA_MUTED;
		ctx.font = `700 ${esCuadrado ? 15 : 17}px ${FONT_LABEL}`;
		ctx.fillText(k.toUpperCase(), 112, ry);
		ctx.fillStyle = TINTA;
		ctx.font = `600 ${esCuadrado ? 19 : 22}px ${FONT_BODY}`;
		const xVal = xPad + (esCuadrado ? 198 : 228);
		ctx.fillText(envolverTexto(ctx, v, anchoBoxCita - (xVal - xPad) - 18, 1)[0] || "—", xVal, ry);
	});
	if (mostrarThumbArq && arquetipoImg) dibujarImagenEnmarcada(ctx, arquetipoImg, xPad + anchoBoxCita + 24, y + Math.max(0, (filasCita.length * rowH + 14 - thumbH) / 2), thumbW, thumbH, {
		radio: 6,
		colorMarco: TINTA,
		colorOro: paleta.oro
	});
	y += filasCita.length * rowH + (esCuadrado ? 24 : esHistoria ? 40 : 30);
	if (p.cita.idea && !esCuadrado) {
		ctx.fillStyle = TINTA_MUTED;
		ctx.font = `700 18px ${FONT_LABEL}`;
		ctx.fillText("IDEA DEL PROYECTO", xPad, y);
		y += 30;
		ctx.fillStyle = TINTA;
		ctx.font = `600 22px ${FONT_BODY}`;
		const lineasIdea = envolverTexto(ctx, p.cita.idea, wUtil, esHistoria ? 4 : 3);
		for (const li of lineasIdea) {
			ctx.fillText(li, xPad, y);
			y += 30;
		}
		y += esHistoria ? 26 : 16;
	}
	if (y + 110 < alto - (esCuadrado ? 192 : 248)) {
		const altoPol = esCuadrado ? 132 : 206;
		dibujarCaja(ctx, xPad, y, wUtil, altoPol, CREMA_PANEL, paleta.oro);
		ctx.fillStyle = paleta.primario;
		ctx.font = `700 ${esCuadrado ? 16 : 19}px ${FONT_LABEL}`;
		ctx.fillText("CONDICIONES Y MODALIDAD DE SERVICIO", 112, y + (esCuadrado ? 28 : 34));
		ctx.fillStyle = TINTA;
		ctx.font = `600 ${esCuadrado ? 16 : 19}px ${FONT_BODY}`;
		const condCustom = (datos.condicionesPersonalizadas || "").trim();
		const modsTxt = datos.modalidadesServicio && datos.modalidadesServicio.length > 0 ? `• Modalidades: ${datos.modalidadesServicio.slice(0, 4).join(" · ")}.` : "";
		const politicas = condCustom ? [
			...modsTxt ? [modsTxt] : [],
			`• ${condCustom}`,
			...!esCuadrado ? ["• Bioseguridad, cédula y firma se completan presencialmente el día de la cita."] : []
		] : esCuadrado ? [
			...modsTxt ? [modsTxt] : [],
			"• Fecha confirmada con seña/abono. Cambios con 48h de anticipación.",
			"• Bioseguridad, cédula y firma se completan el día de la cita."
		] : [
			...modsTxt ? [modsTxt] : [],
			"• La fecha tentativa queda confirmada una vez acordada la seña/abono con el artista.",
			"• Reagendados o cancelaciones requieren al menos 48 horas de anticipación.",
			"• El día de la cita se completan bioseguridad, cédula, consentimiento y firma digital.",
			"• Tus datos se resguardan de forma privada únicamente para gestionar tu proyecto."
		];
		let py = y + (esCuadrado ? 56 : 66);
		for (const pol of politicas) {
			const ls = envolverTexto(ctx, pol, wUtil - 44, condCustom ? 3 : 2);
			for (const l of ls) {
				if (py > y + altoPol - 14) break;
				ctx.fillText(l, 112, py);
				py += esCuadrado ? 22 : 27;
			}
		}
	}
	dibujarSelloYPie(ctx, ancho, alto, datos, "ARCHIVO", esCuadrado, "Si tienes alguna duda o quieres seguir con tu procedimiento, no dudes en escribirme.");
	return canvasABlob(canvas);
}
async function descargarOCompartirImagen(blob, nombreArchivo, tituloCompartir = `Cédula ${BRAND_CONFIG.nombreCorto}`, textoCompartir) {
	const mime = blob.type || (nombreArchivo.toLowerCase().endsWith(".jpg") ? "image/jpeg" : "image/png");
	const file = new File([blob], nombreArchivo, { type: mime });
	const nav = navigator;
	if (typeof nav.share === "function" && typeof nav.canShare === "function" && nav.canShare({ files: [file] })) try {
		await nav.share({
			files: [file],
			title: tituloCompartir,
			...textoCompartir ? { text: textoCompartir } : {}
		});
		return "compartido";
	} catch {}
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = nombreArchivo;
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);
	setTimeout(() => URL.revokeObjectURL(url), 1e3);
	return "descargado";
}
function limpiarTelefonoWa(tel) {
	return (tel ?? "").replace(/\D+/g, "");
}
function construirBloqueContactoTexto(params) {
	const igFmt = formatearInstagram(params.instagramArtista);
	return [
		`📇 Contacto de ${params.nombreArtista}:`,
		params.whatsappArtista ? `• WhatsApp: ${params.whatsappArtista}` : "",
		igFmt ? `• Instagram: ${igFmt}` : "",
		params.correoArtista ? `• Correo: ${params.correoArtista}` : "",
		params.ubicacionArtista ? `• Ubicación: ${params.ubicacionArtista}` : "",
		params.horariosArtista ? `• Horario: ${params.horariosArtista}` : "",
		params.portafolioUrl ? `• Portafolio: ${params.portafolioUrl}` : ""
	].filter(Boolean);
}
function construirBloqueCondicionesTexto(params) {
	const mods = params.modalidadesServicio?.filter(Boolean) ?? [];
	const cond = (params.condicionesPersonalizadas || "").trim();
	const lineas = [];
	if (mods.length > 0) lineas.push(`• Modalidades: ${mods.slice(0, 5).join(" · ")}.`);
	if (cond) lineas.push(`• Condiciones: ${cond}`);
	else lineas.push("• Condiciones: La fecha se confirma con seña/abono. Cambios o reagendados con al menos 48h de anticipación.");
	return lineas;
}
/** Auto-mensaje al propio WhatsApp del cliente con su código, seguridad de cita, condiciones y contacto del tatuador. */
function construirWhatsAppAutoMensajeCliente(params) {
	const tel = limpiarTelefonoWa(params.telefonoCliente);
	const lineas = [
		`📌 Mi resguardo de cita · ${params.nombreArtista}`,
		`Titular: ${params.nombreCliente || "Cliente"}`,
		params.codigoCita ? `🔐 Código de verificación de cita: ${params.codigoCita}` : "",
		params.idEnvio ? `🗂 Referencia de ficha: ${params.idEnvio}` : "",
		params.sesionId ? `ID de sesión: ${params.sesionId}` : "",
		params.arquetipo && params.arquetipo !== "No definido" ? `Arquetipo: ${params.arquetipo}` : "",
		params.fechaTentativa ? `Fecha tentativa: ${params.fechaTentativa}` : "",
		params.zona ? `Zona: ${params.zona}` : "",
		"",
		"🛡 Información de seguridad y chequeo:",
		"• Guarda este código de forma privada: te servirá para consultar el estado de tu cita.",
		"• El día de la sesión se completan bioseguridad, verificación de documento y firma digital.",
		params.urlConsultaCita ? `• Consulta tu cita aquí: ${params.urlConsultaCita}` : "",
		"",
		"📜 Condiciones de pago y reserva:",
		...construirBloqueCondicionesTexto({
			modalidadesServicio: params.modalidadesServicio,
			condicionesPersonalizadas: params.condicionesPersonalizadas
		}),
		"",
		`Si tienes alguna duda o quieres seguir con parte del procedimiento, con gusto no dudes en escribirme o consultar tu información a través de estos medios:`,
		...construirBloqueContactoTexto(params)
	].filter((l, i, arr) => l !== "" || i > 0 && arr[i - 1] !== "");
	const text = encodeURIComponent(lineas.join("\n"));
	return tel ? `https://wa.me/${tel}?text=${text}` : `https://wa.me/?text=${text}`;
}
/** Auto-mensaje al WhatsApp del cliente cuando completó el arquetipo SIN agendar aún, para seguimiento y contacto. */
function construirWhatsAppCedulaSoloArquetipo(params) {
	const tel = limpiarTelefonoWa(params.telefonoCliente);
	const p = params.paquete;
	const arq = p.diagnostico?.arquetipo || "Por definir";
	const estilo = p.diagnostico?.estilo || "";
	const frase = p.diagnostico?.fraseAutor || "";
	const lineas = [
		`✦ Mi Cédula de Arquetipo · ${params.nombreArtista}`,
		`Titular: ${params.nombreCliente || "Invitado"}`,
		`Arquetipo revelado: ${arq}`,
		estilo ? `Estilo sugerido: ${estilo}` : "",
		p.idEnvio ? `Código de referencia: ${p.idEnvio}` : "",
		frase ? `“${frase}”` : "",
		"",
		"Recuerda que puedes agendar con nosotros cuando te sientas listo. Para seguir con tu diseño personalizado o resolver cualquier duda sobre el proceso, no dudes en escribirme.",
		params.urlAgenda ? `Enlace para retomar o agendar: ${params.urlAgenda}` : "",
		"",
		"📜 Modalidades y condiciones:",
		...construirBloqueCondicionesTexto({
			modalidadesServicio: params.modalidadesServicio,
			condicionesPersonalizadas: params.condicionesPersonalizadas
		}),
		"",
		...construirBloqueContactoTexto(params)
	].filter((l, i, arr) => l !== "" || i > 0 && arr[i - 1] !== "");
	const text = encodeURIComponent(lineas.join("\n"));
	return tel ? `https://wa.me/${tel}?text=${text}` : `https://wa.me/?text=${text}`;
}
/** Mensaje corto y adaptado para el tatuador (sin volcar toda la cédula, que va en la imagen de 2 hojas). */
function construirWhatsAppResumenCortoArtista(params) {
	const tel = limpiarTelefonoWa(params.whatsappArtista);
	const p = params.paquete;
	const esSoloArquetipo = p.tipo === "arquetipo";
	const arqVal = (p.diagnostico?.arquetipo || "").trim();
	const hayArq = Boolean(arqVal && arqVal !== "No definido");
	const modsTxt = params.modalidadesServicio?.filter(Boolean).slice(0, 4).join(" · ");
	const condResumen = (params.condicionesPersonalizadas || "").trim();
	const lineas = [
		`Hola ${params.nombreArtista}, te escribo desde tu enlace de ${BRAND_CONFIG.nombreCorto}.`,
		esSoloArquetipo ? `Acabo de descubrir mi arquetipo:` : `Ya estoy agendando mi sesión:`,
		`• Nombre: ${p.cliente.nombre || "—"}`,
		p.idEnvio ? `• Código de ficha: ${p.idEnvio}` : "",
		params.codigoCita ? `• Verificación de cita: ${params.codigoCita}` : "",
		hayArq ? `• Arquetipo: ${arqVal}` : "",
		p.cita.fechaTentativa ? `• Fecha tentativa: ${p.cita.fechaTentativa}` : "",
		p.cita.zona ? `• Zona: ${p.cita.zona}` : "",
		p.cita.rangoPresupuesto ? `• Presupuesto: ${p.cita.rangoPresupuesto}` : "",
		modsTxt ? `• Modalidades revisadas: ${modsTxt}` : "",
		esSoloArquetipo ? `Quiero guardar mi resultado y consultarte sobre mi diseño personalizado.` : condResumen ? `Revisé tus condiciones (${condResumen.slice(0, 140)}). Te adjunto ${hayArq ? "las 2 hojas de mi cédula" : "mi comprobante de registro"} en imagen.` : `Acepto las condiciones de reserva (seña para confirmar y cambios con 48h de anticipación). Te adjunto ${hayArq ? "las 2 hojas de mi cédula" : "mi comprobante de registro"} en imagen.`
	].filter(Boolean);
	const text = encodeURIComponent(lineas.join("\n"));
	return tel ? `https://wa.me/${tel}?text=${text}` : `https://wa.me/?text=${text}`;
}
export { dibujarLogoDinkyCanvas as _, generarImagenEstadoWhatsApp as a, dibujarSelloLacre as b, FORMATOS_CEDULA_IMAGEN as c, cargarImagenCartaRitual as d, cargarImagenLogoDinky as f, dibujarImagenEnmarcada as g, dibujarFondoPapiroCarta as h, descargarOCompartirImagen as i, LISTA_FORMATOS_CEDULA as l, dibujarBocetosArquetipo as m, construirWhatsAppCedulaSoloArquetipo as n, generarImagenHoja1Arquetipo as o, cargarImagenReversoCarta as p, construirWhatsAppResumenCortoArtista as r, generarImagenHoja2Registro as s, construirWhatsAppAutoMensajeCliente as t, cargarImagenArquetipo as u, dibujarMarcoTripleCarta as v, obtenerPaletaArquetipo as x, dibujarOrnamentoDivisor as y };
