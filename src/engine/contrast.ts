/**
 * Kontrastprüfung nach WCAG 2.2 (relative Luminanz, Kontrastverhältnis).
 * AA: normaler Text 4,5 : 1 · große Schrift / UI-Elemente 3 : 1.
 */
import { hexToRgb, rgbToHex } from "./oklch";

const channel = (v: number) => {
	const s = v / 255;
	return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

/** Halbtransparente Vordergrundfarbe auf den Hintergrund rechnen. */
export function composite(fg: string, bg: string): string {
	const f = hexToRgb(fg);
	const b = hexToRgb(bg);
	if (f.a >= 1) return fg.slice(0, 7);
	return rgbToHex(f.r * f.a + b.r * (1 - f.a), f.g * f.a + b.g * (1 - f.a), f.b * f.a + b.b * (1 - f.a));
}

export function luminance(hex: string): number {
	const { r, g, b } = hexToRgb(hex);
	return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(fg: string, bg: string): number {
	const solidBg = bg.length > 7 ? composite(bg, "#ffffff") : bg;
	const a = luminance(composite(fg, solidBg));
	const b = luminance(solidBg);
	const [hi, lo] = a > b ? [a, b] : [b, a];
	return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

export const ON_LIGHT = "#ffffff";
export const ON_DARK = "#0a0a0a";

/** Lesbare Textfarbe auf einer Farbe: Weiß oder Fast-Schwarz, je nachdem was mehr Kontrast hat. */
export function onColor(bg: string): string {
	return contrastRatio(ON_LIGHT, bg) >= contrastRatio(ON_DARK, bg) ? ON_LIGHT : ON_DARK;
}

export interface ContrastCheck {
	label: string;
	mode: "light" | "dark";
	fg: string;
	bg: string;
	ratio: number;
	required: 4.5 | 3;
	ok: boolean;
}

export function check(label: string, mode: ContrastCheck["mode"], fg: string, bg: string, required: 4.5 | 3): ContrastCheck {
	const ratio = contrastRatio(fg, bg);
	return { label, mode, fg, bg, ratio, required, ok: ratio >= required };
}
