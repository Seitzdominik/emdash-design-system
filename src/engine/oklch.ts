/**
 * OKLCH ⇄ sRGB (Björn Ottosson, https://bottosson.github.io/posts/oklab/).
 * Für die Eingabe im Admin und die automatische Dunkel-Ableitung.
 */

export interface Oklch {
	l: number; // 0–1
	c: number; // 0–~0.4
	h: number; // 0–360
}

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const fromLinear = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

export function hexToRgb(hex: string): { r: number; g: number; b: number; a: number } {
	const h = hex.replace("#", "");
	return {
		r: parseInt(h.slice(0, 2), 16),
		g: parseInt(h.slice(2, 4), 16),
		b: parseInt(h.slice(4, 6), 16),
		a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
	};
}

export function rgbToHex(r: number, g: number, b: number, a = 1): string {
	const c = (v: number) =>
		Math.round(Math.min(255, Math.max(0, v)))
			.toString(16)
			.padStart(2, "0");
	return `#${c(r)}${c(g)}${c(b)}${a < 1 ? c(a * 255) : ""}`;
}

export function hexToOklch(hex: string): Oklch {
	const { r, g, b } = hexToRgb(hex);
	const lr = toLinear(r / 255);
	const lg = toLinear(g / 255);
	const lb = toLinear(b / 255);
	const l_ = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
	const m_ = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
	const s_ = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
	const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
	const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
	const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
	const c = Math.sqrt(A * A + B * B);
	let h = (Math.atan2(B, A) * 180) / Math.PI;
	if (h < 0) h += 360;
	return { l: L, c, h: c < 1e-4 ? 0 : h };
}

function oklchToLinear({ l, c, h }: Oklch): [number, number, number] {
	const hr = (h * Math.PI) / 180;
	const A = c * Math.cos(hr);
	const B = c * Math.sin(hr);
	const l_ = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3;
	const m_ = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3;
	const s_ = (l - 0.0894841775 * A - 1.291485548 * B) ** 3;
	return [
		4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
		-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
		-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
	];
}

/** Konvertiert nach sRGB; außerhalb des Farbraums wird die Buntheit reduziert (Gamut-Mapping). */
export function oklchToHex(input: Oklch): string {
	let { c } = input;
	for (let i = 0; i < 24; i++) {
		const rgb = oklchToLinear({ ...input, c });
		if (rgb.every((v) => v >= -0.0005 && v <= 1.0005)) {
			return rgbToHex(...(rgb.map((v) => fromLinear(Math.min(1, Math.max(0, v))) * 255) as [number, number, number]));
		}
		c *= 0.9;
	}
	const rgb = oklchToLinear({ ...input, c: 0 });
	return rgbToHex(...(rgb.map((v) => fromLinear(Math.min(1, Math.max(0, v))) * 255) as [number, number, number]));
}

/** "oklch(62% 0.19 255)" oder "oklch(0.62 0.19 255)" → Hex, sonst null */
export function parseOklch(input: string): string | null {
	const m = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/\s*[\d.%]+\s*)?\)$/i.exec(input.trim());
	if (!m) return null;
	const l = Number(m[1]) / (m[2] ? 100 : 1);
	const c = Number(m[3]);
	const h = Number(m[4]);
	if (![l, c, h].every(Number.isFinite) || l < 0 || l > 1) return null;
	return oklchToHex({ l, c, h });
}

export function formatOklch(hex: string): string {
	const { l, c, h } = hexToOklch(hex);
	return `oklch(${(l * 100).toFixed(1)}% ${c.toFixed(3)} ${h.toFixed(1)})`;
}
