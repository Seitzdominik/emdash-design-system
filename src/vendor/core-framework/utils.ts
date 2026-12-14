/**
 * Vendored from CoreFramework (MIT, © David Babinec) – see ./LICENSE and ./VENDORED.md
 * Source: packages/core/src/utils/index.ts (functions round, pxToRem, getVariableName,
 * convertToDesiredUnit, convertToKebabCase, convertToDesiredColorFormat)
 *
 * [EmDash-Anpassung] Only the pure helpers were copied. The original module reads
 * `window` / `process.env` at import time and depends on ulid; both removed so the
 * code runs in a Cloudflare Worker and in the browser.
 */
import { colord, type Colord } from "colord";

export const round = (value: number) => Number(value.toFixed(2));

export const pxToRem = (px: number, root_font_size: number = 16) => `${round(px / root_font_size)}rem`;

export const getVariableName = (namingConvention: string, step: string) =>
	`--${namingConvention.replace("{step}", step).replace(/\s/g, "-")}${
		namingConvention.includes("{step}") ? "" : `-${step}`
	}`;

export function convertToDesiredUnit(value: number | string, unit: string, root_font_size: number = 16) {
	switch (unit) {
		case "px":
			return `${value}px`;
		case "rem":
			return pxToRem(Number(value), root_font_size);
		default:
			return String(value);
	}
}

export function convertToKebabCase(title: string) {
	return title.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
}

export function convertToDesiredColorFormat(instance: Colord | string, format?: string) {
	if (typeof instance === "string") {
		const color = colord(instance);
		if (!color.isValid()) return "#000000";
		instance = color;
	}

	const alpha = Math.round(instance.alpha() * 100) / 100;
	switch (format) {
		case "name":
		case "hex":
			return instance.toHex();
		case "hexa": {
			const hex = instance.toHex().slice(0, 7);
			const hexAlpha = Math.round(alpha * 255)
				.toString(16)
				.padStart(2, "0");
			return `${hex}${hexAlpha}`;
		}
		case "rgb":
			return instance.toRgbString();
		case "rgba": {
			const { r, g, b } = instance.toRgb();
			return `rgba(${r}, ${g}, ${b}, ${alpha})`;
		}
		case "hsl":
			return instance.toHslString();
		case "hsla": {
			const { h, s, l } = instance.toHsl();
			return `hsla(${h}, ${s}%, ${l}%, ${alpha})`;
		}
		default:
			return instance.toHex();
	}
}
