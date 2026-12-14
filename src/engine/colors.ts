/**
 * Farbableitungen pro Palettenfarbe. Shades/Tints und Transparenzen kommen aus der
 * CoreFramework-Engine (CF-Naming: -d-n, -l-n, -5…-90), On-Color und Hover sind eigene
 * Erweiterungen. Jede Variable trägt Hell- und Dunkelwert (light-dark()).
 */
import { colord, extend } from "colord";
import mixPlugin from "colord/plugins/mix";
import {
	DEFAULT_OPACITY_VARIANTS,
	generateShades,
	generateTints,
	getTransparentVariable,
} from "../vendor/core-framework/shadesTints";
import { onColor } from "./contrast";
import { hexToOklch, oklchToHex } from "./oklch";
import type { PaletteColor } from "./schema";

extend([mixPlugin]);

export interface ModeValue {
	light: string;
	dark: string;
}

export interface ResolvedColor {
	color: PaletteColor;
	base: ModeValue;
	hover: ModeValue;
	on: ModeValue;
	shades: ModeValue[]; // -d-1 … -d-n
	tints: ModeValue[]; // -l-1 … -l-n
	transparencies: Array<{ variant: number; value: ModeValue }>;
}

/** Dunkelwert automatisch ableiten (OKLCH-Helligkeit). */
export function autoDark(hex: string, group: PaletteColor["group"]): string {
	const { l, c, h } = hexToOklch(hex);
	if (group === "neutral") {
		// Neutrale Töne spiegeln: helle Hintergründe werden dunkel, dunkler Text hell.
		const l2 = Math.min(0.98, Math.max(0.12, 1.08 - l));
		return oklchToHex({ l: l2, c: c * 0.8, h });
	}
	// Markenfarben: auf dunklem Grund aufhellen, damit sie lesbar bleiben.
	const l2 = l < 0.68 ? 0.68 + (0.68 - l) * 0.25 : l;
	return oklchToHex({ l: Math.min(0.92, l2), c: c * 0.92, h });
}

export function resolveDark(color: PaletteColor): string {
	return color.dark === "auto" ? autoDark(color.light, color.group) : color.dark;
}

/** Hover: dunkle Farben werden heller, helle dunkler (wie --color-brand-hover der Vorlage). */
export function hoverOf(hex: string): string {
	const c = colord(hex);
	return c.isDark() ? c.mix("#ffffff", 0.18).toHex() : c.mix("#000000", 0.15).toHex();
}

const toHex = (value: string) => colord(value).toHex();

function variants(hex: string, name: string, count: number, kind: "shade" | "tint", locked?: string[]): string[] {
	if (count <= 0) return [];
	if (locked && locked.length === count) return locked;
	const gen = kind === "shade" ? generateShades : generateTints;
	return gen({ midColor: hex, name, number: count, format: "hex" }).map((v) => toHex(v.value));
}

export function resolveColor(color: PaletteColor): ResolvedColor {
	const light = color.light;
	const dark = resolveDark(color);
	const l = color.locked ?? {};
	const lShades = variants(light, color.slug, color.shades, "shade", l.lightShades);
	const dShades = variants(dark, color.slug, color.shades, "shade", l.darkShades);
	const lTints = variants(light, color.slug, color.tints, "tint", l.lightTints);
	const dTints = variants(dark, color.slug, color.tints, "tint", l.darkTints);
	const zip = (a: string[], b: string[]) => a.map((v, i) => ({ light: v, dark: b[i] ?? v }));

	return {
		color,
		base: { light, dark },
		hover: { light: hoverOf(light), dark: hoverOf(dark) },
		on: { light: onColor(light), dark: onColor(dark) },
		shades: zip(lShades, dShades),
		tints: zip(lTints, dTints),
		transparencies: color.transparencies
			? DEFAULT_OPACITY_VARIANTS.map((variant) => ({
					variant,
					value: {
						light: toHex(getTransparentVariable(color.slug, light, variant, "hexa")!.value),
						dark: toHex(getTransparentVariable(color.slug, dark, variant, "hexa")!.value),
					},
				}))
			: [],
	};
}

export const lightDark = ({ light, dark }: ModeValue) => (light === dark ? light : `light-dark(${light}, ${dark})`);

/** Mischen wie color-mix(in srgb, a p%, b) – für abgeleitete Vorlagen-Tokens. */
export function mix(a: string, b: string, amountOfA: number): string {
	return colord(b).mix(a, amountOfA).toHex();
}
