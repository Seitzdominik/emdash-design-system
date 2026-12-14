/**
 * Vendored from CoreFramework (MIT, © David Babinec) – see ./LICENSE and ./VENDORED.md
 * Source: packages/core/src/components/modules/colorSystem/functions/generateShadesTints.ts
 *         packages/core/src/components/modules/colorSystem/functions/generateColorSystemVariables.ts
 *         (getTransparentVariable, L8-42)
 *
 * [EmDash-Anpassung]
 *  - chroma-js validity check replaced by colord().isValid()
 *  - Mantine ColorFormat type replaced by string
 *  - UI-only merge logic (generateWithCheck / custom swatch detection) not copied
 */
import { colord, extend, getFormat } from "colord";
import mixPlugin from "colord/plugins/mix";
import { convertToDesiredColorFormat } from "./utils";

extend([mixPlugin]);

export const DEFAULT_SHADES_COUNT = 8;
export const DEFAULT_OPACITY_VARIANTS = [5, 10, 20, 30, 40, 50, 60, 70, 80, 90];

type ColorType = "shade" | "tint";

interface IGenerateShadesOrTints {
	number?: number;
	midColor: string;
	name: string;
	format?: string;
}

function generateShadesOrTints({
	number = DEFAULT_SHADES_COUNT,
	midColor,
	name,
	format,
	type,
}: IGenerateShadesOrTints & { type: ColorType }): Array<{ name: string; value: string }> {
	if (!colord(midColor.trim()).isValid()) return [];
	if (number === 0) number = 3;

	const colorFormat = format ?? getFormat(midColor.trim());
	const instance = colord(midColor.trim());
	const colorsArray = type === "shade" ? instance.shades(number + 2) : instance.tints(number + 2);

	return colorsArray.slice(1, -1).map((color, index) => ({
		name: generateAdditionalColorName({ name, index, type }),
		value: convertToDesiredColorFormat(color, colorFormat),
	}));
}

export function generateShades(options: IGenerateShadesOrTints) {
	return generateShadesOrTints({ ...options, type: "shade" });
}

export function generateTints(options: IGenerateShadesOrTints) {
	return generateShadesOrTints({ ...options, type: "tint" });
}

export function generateAdditionalColorName({
	name,
	index,
	type,
}: {
	name: string;
	index: number;
	type: ColorType;
}): string {
	const types = { shade: "d", tint: "l" };
	return `${name}-${types[type]}-${index + 1}`;
}

/** CF naming: `${name}-${variant}` → --primary-5 … --primary-90 */
export function getTransparentVariable(name: string, colorValue: string, variant: number, format?: string) {
	if (!colord(colorValue).isValid()) return null;
	const instance = colord(colorValue).alpha(Number(variant) / 100);
	return {
		name: `${name}-${String(variant).replace("0.", "")}`,
		value: convertToDesiredColorFormat(instance, format),
	};
}
