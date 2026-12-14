/**
 * Vendored from CoreFramework (MIT, © David Babinec) – see ./LICENSE and ./VENDORED.md
 * Sources:
 *   packages/core/src/components/modules/typography/functions/getTypeScale.ts
 *   packages/core/src/components/modules/typography/functions/getFluidTypeVariables.ts (L252-269)
 *   packages/core/src/components/modules/spacing/functions/getTypeScale.ts (identical code)
 *
 * [EmDash-Anpassung]
 *  - Typography and spacing merged into one function (`size` replaces `fontSize`/`size`).
 *  - Returns plain `{ name, value }` pairs instead of CssObjects with ulid ids.
 *  - Optional `fixSmallSteps` re-enables the swap that is commented out upstream
 *    (getTypeScale.ts:34-36). Default false = byte-identical to CoreFramework.
 *  - The undefined global `name` bug (getFluidTypeVariables.ts:282) does not apply
 *    because the `includeVariants` branch was not copied.
 */
import { convertToDesiredUnit, getVariableName, round } from "./utils";

export interface FluidScaleSide {
	/** Base size in px at this viewport (CF: min.fontSize / min.size) */
	size: number;
	/** Scale ratio (CF: scaleRatio, or scaleRatioInputValue when isCustomScaleRatio) */
	ratio: number;
}

export interface FluidScaleGroup {
	min: FluidScaleSide;
	max: FluidScaleSide;
	/** CSV of step names, e.g. "xs,s,m,l,xl,2xl,3xl,4xl" */
	steps: string;
	/** Variable naming convention, e.g. "text" → --text-m */
	namingConvention: string;
	/** Index of the base step (exponent 0) */
	baseScaleIndex: number;
}

export interface FluidScalePreferences {
	min_screen_width: number;
	max_screen_width: number;
	is_rem: boolean;
	root_font_size: number;
	/** [EmDash-Anpassung] swap min/max for steps where min > max */
	fixSmallSteps?: boolean;
}

export interface TypeScaleStep {
	step: string;
	/** px, rounded like CF */
	min: number;
	max: number;
	/** e.g. "0.19vw + 15.39" (intercept in px) */
	preferred: string;
}

export function getTypeScale(group: FluidScaleGroup, prefs: FluidScalePreferences): TypeScaleStep[] {
	const steps = group.steps.split(",");
	const sizes: TypeScaleStep[] = [];
	const minScreenWidth = prefs.min_screen_width;
	const maxScreenWidth = prefs.max_screen_width;

	steps.forEach((step, index) => {
		const i = index - group.baseScaleIndex;
		let min = { fontSize: Number(group.min.size) * Math.pow(Number(group.min.ratio), i), breakpoint: minScreenWidth };
		let max = { fontSize: Number(group.max.size) * Math.pow(Number(group.max.ratio), i), breakpoint: maxScreenWidth };

		// [EmDash-Anpassung] upstream has this swap commented out
		if (prefs.fixSmallSteps && min.fontSize > max.fontSize) {
			[min, max] = [
				{ fontSize: max.fontSize, breakpoint: minScreenWidth },
				{ fontSize: min.fontSize, breakpoint: maxScreenWidth },
			];
		}

		const slope = (max.fontSize - min.fontSize) / (max.breakpoint - min.breakpoint);
		const slopeVw = `${round(slope * 100)}vw`;
		const intercept = min.fontSize - slope * min.breakpoint;

		sizes.push({
			step: step.trim(),
			min: round(min.fontSize),
			max: round(max.fontSize),
			preferred: `${slopeVw} + ${round(intercept)}`,
		});
	});

	return sizes;
}

/** CF output: `--{namingConvention}-{step}: clamp(min, calc(slope + intercept), max)` */
export function generateFluidVariables(
	group: FluidScaleGroup,
	prefs: FluidScalePreferences,
): Array<{ name: string; step: string; value: string; min: number; max: number }> {
	const targetUnit = prefs.is_rem ? "rem" : "px";
	const root = prefs.root_font_size;
	return getTypeScale(group, prefs).map(({ step, min, max, preferred }) => {
		const [slope, intercept] = preferred.split(" + ");
		return {
			name: getVariableName(group.namingConvention, step),
			step,
			min,
			max,
			value: `clamp(${convertToDesiredUnit(min, targetUnit, root)}, calc(${[
				slope,
				convertToDesiredUnit(intercept, targetUnit, root),
			].join(" + ")}), ${convertToDesiredUnit(max, targetUnit, root)})`,
		};
	});
}

/**
 * Single fluid value between two px sizes (CF getCssForSingleTypeScale).
 * Used for spacing pairs (--space-s-m), which are an EmDash extension.
 */
export function getCssForSingleTypeScale(opts: {
	minSize: number;
	maxSize: number;
	minScreenWidth: number;
	maxScreenWidth: number;
	isRem: boolean;
	rootFontSize?: number;
}): string {
	const { minSize, maxSize, minScreenWidth, maxScreenWidth, isRem, rootFontSize = 16 } = opts;
	const slope = (maxSize - minSize) / (maxScreenWidth - minScreenWidth);
	const slopeVw = `${round(slope * 100)}vw`;
	const intercept = minSize - slope * minScreenWidth;
	const unit = isRem ? "rem" : "px";
	const min = convertToDesiredUnit(round(minSize), unit, rootFontSize);
	const max = convertToDesiredUnit(round(maxSize), unit, rootFontSize);
	return `clamp(${min}, calc(${slopeVw} + ${convertToDesiredUnit(round(intercept), unit, rootFontSize)}), ${max})`;
}
