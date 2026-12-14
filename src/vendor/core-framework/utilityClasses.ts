/**
 * Vendored from CoreFramework (MIT, © David Babinec) – see ./LICENSE and ./VENDORED.md
 * Sources:
 *   packages/core/src/components/modules/colorSystem/functions/generateColorSystemObjects.ts (L164-187)
 *   packages/core/src/components/modules/typography/functions/getFluidTypeVariables.ts (L112-152)
 *   packages/core/src/components/modules/spacing/functions/getFluidSpacingVariables.ts (L10-50)
 *   packages/core/src/data/defaults.ts (default class patterns)
 *
 * [EmDash-Anpassung] Returns CSS text directly instead of CssObjects; class names are
 * identical to a CoreFramework export (.bg-primary, .text-m, .padding-top-l, …).
 */

export const CF_COLOR_CLASS_TYPES = {
	bg: "background-color",
	text: "color",
	border: "border-color",
	fill: "fill",
} as const;

export type ColorClassType = keyof typeof CF_COLOR_CLASS_TYPES;

export const CF_TYPOGRAPHY_CLASSES = [{ name: ".text-*", property: ["font-size"] }];

export const CF_SPACING_CLASSES = [
	{ name: ".padding-*", property: ["padding"] },
	{ name: ".padding-left-*", property: ["padding-left"] },
	{ name: ".padding-right-*", property: ["padding-right"] },
	{ name: ".padding-top-*", property: ["padding-top"] },
	{ name: ".padding-bottom-*", property: ["padding-bottom"] },
	{ name: ".padding-horizontal-*", property: ["padding-left", "padding-right"] },
	{ name: ".padding-vertical-*", property: ["padding-top", "padding-bottom"] },
	{ name: ".margin-*", property: ["margin"] },
	{ name: ".margin-left-*", property: ["margin-left"] },
	{ name: ".margin-right-*", property: ["margin-right"] },
	{ name: ".margin-top-*", property: ["margin-top"] },
	{ name: ".margin-bottom-*", property: ["margin-bottom"] },
	{ name: ".margin-horizontal-*", property: ["margin-left", "margin-right"] },
	{ name: ".margin-vertical-*", property: ["margin-top", "margin-bottom"] },
	{ name: ".gap-*", property: ["gap"] },
];

/** `.bg-{name}{background-color:var(--{name})}` for each variable of a colour, order bg,text,border,fill */
export function colorUtilityClasses(
	variableNames: string[],
	gen: ColorClassType[],
	varRef: (name: string) => string,
): string {
	const order: ColorClassType[] = ["bg", "text", "border", "fill"];
	let css = "";
	for (const type of order) {
		if (!gen.includes(type)) continue;
		for (const name of variableNames) {
			css += `.${type}-${name}{${CF_COLOR_CLASS_TYPES[type]}:${varRef(name)}}`;
		}
	}
	return css;
}

/** `.text-m{font-size:var(--text-m)}`, `.padding-top-l{padding-top:var(--space-l)}` … */
export function scaleUtilityClasses(
	patterns: Array<{ name: string; property: string[] }>,
	steps: Array<{ step: string; variable: string }>,
	varRef: (name: string) => string,
): string {
	let css = "";
	for (const { name, property } of patterns) {
		for (const { step, variable } of steps) {
			const selector = name.replace("*", step);
			css += `${selector}{${property.map((p) => `${p}:${varRef(variable)}`).join(";")}}`;
		}
	}
	return css;
}
