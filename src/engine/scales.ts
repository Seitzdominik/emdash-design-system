/**
 * Fließende Skalen für Schriftgrößen und Abstände. Die Mathematik kommt unverändert
 * aus der CoreFramework-Engine (vendor/core-framework/fluidScale.ts); hier werden nur
 * Stufennamen und Parameter aus dem Datenmodell übersetzt. Abstands-Paare (--space-s-m)
 * sind eine eigene Erweiterung im Utopia-Stil.
 */
import { generateFluidVariables, getCssForSingleTypeScale } from "../vendor/core-framework/fluidScale";
import type { FluidScale } from "./schema";

export const ROOT_FONT_SIZE = 16;

/** Stufennamen wie CoreFramework: …, 2xs, xs, s, m, l, xl, 2xl, … */
export function stepNames(below: number, above: number): string[] {
	const lower: string[] = [];
	for (let i = 1; i <= below; i++) lower.unshift(i === 1 ? "s" : i === 2 ? "xs" : `${i - 1}xs`);
	const upper: string[] = [];
	for (let i = 1; i <= above; i++) upper.push(i === 1 ? "l" : i === 2 ? "xl" : `${i - 1}xl`);
	return [...lower, "m", ...upper];
}

export interface ScaleStep {
	step: string;
	/** Variablenname ohne Präfix, z. B. "text-m" */
	name: string;
	value: string;
	min: number;
	max: number;
}

export function buildScale(scale: FluidScale, namingConvention: "text" | "space"): ScaleStep[] {
	const steps = stepNames(scale.stepsBelow, scale.stepsAbove);
	return generateFluidVariables(
		{
			min: { size: scale.minBase, ratio: scale.minRatio },
			max: { size: scale.maxBase, ratio: scale.maxRatio },
			steps: steps.join(","),
			namingConvention,
			baseScaleIndex: scale.stepsBelow,
		},
		{
			min_screen_width: scale.minViewport,
			max_screen_width: scale.maxViewport,
			is_rem: true,
			root_font_size: ROOT_FONT_SIZE,
			fixSmallSteps: scale.fixSmallSteps,
		},
	).map((v) => ({ step: v.step, name: v.name.slice(2), value: v.value, min: v.min, max: v.max }));
}

/** --space-s-m: von der kleineren Stufe (mobil) zur größeren (Desktop). */
export function buildPairs(scale: FluidScale, steps: ScaleStep[], pairs: Array<[string, string]>, convention = "space") {
	const byStep = new Map(steps.map((s) => [s.step, s]));
	const out: ScaleStep[] = [];
	for (const [a, b] of pairs) {
		const from = byStep.get(a);
		const to = byStep.get(b);
		if (!from || !to) continue;
		out.push({
			step: `${a}-${b}`,
			name: `${convention}-${a}-${b}`,
			min: from.min,
			max: to.max,
			value: getCssForSingleTypeScale({
				minSize: from.min,
				maxSize: to.max,
				minScreenWidth: scale.minViewport,
				maxScreenWidth: scale.maxViewport,
				isRem: true,
				rootFontSize: ROOT_FONT_SIZE,
			}),
		});
	}
	return out;
}

/** Existierende Stufe oder die nächstliegende am Rand der Skala. */
export function stepOrNearest(steps: ScaleStep[], wanted: string): ScaleStep {
	const hit = steps.find((s) => s.step === wanted);
	if (hit) return hit;
	const order = stepNames(8, 10); // Referenzreihenfolge
	const wi = order.indexOf(wanted);
	let best = steps[0];
	let bestDist = Infinity;
	for (const s of steps) {
		const d = Math.abs(order.indexOf(s.step) - wi);
		if (d < bestDist) {
			best = s;
			bestDist = d;
		}
	}
	return best;
}

/** Stufe, deren Mittelwert einem px-Wert am nächsten liegt. */
export function nearestStepByPx(steps: ScaleStep[], px: number): ScaleStep {
	return steps.reduce((best, s) => (Math.abs((s.min + s.max) / 2 - px) < Math.abs((best.min + best.max) / 2 - px) ? s : best));
}
