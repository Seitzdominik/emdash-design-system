/**
 * Golden-Master-Tests gegen CoreFramework. Erwartete Werte stammen aus den
 * Upstream-Tests (typography/__tests__/fluidTypeScale.test.ts,
 * www/__tests__/cssGenerator/defaultPreset.test.ts, wp/Tests/VariableExtractorTest.php)
 * und den gespeicherten Default-Shades (colorSystem/data/defaults.ts).
 */
import { describe, expect, it } from "vitest";
import { generateFluidVariables } from "../../vendor/core-framework/fluidScale";
import { generateShades, generateTints, getTransparentVariable } from "../../vendor/core-framework/shadesTints";
import { CF_DEFAULT_SPACING_GROUP, CF_DEFAULT_TYPOGRAPHY_GROUP } from "../../vendor/core-framework/presetSchema";

const cfGroup = (g: typeof CF_DEFAULT_TYPOGRAPHY_GROUP | typeof CF_DEFAULT_SPACING_GROUP) => ({
	min: { size: "fontSize" in g.min ? g.min.fontSize : g.min.size, ratio: g.min.scaleRatio },
	max: { size: "fontSize" in g.max ? g.max.fontSize : g.max.size, ratio: g.max.scaleRatio },
	steps: g.steps,
	namingConvention: g.namingConvention,
	baseScaleIndex: g.baseScaleIndex,
});

const asMap = (list: Array<{ name: string; value: string }>) => Object.fromEntries(list.map((x) => [x.name, x.value]));

describe("CoreFramework fluid scale (byte-identisch)", () => {
	const group = {
		min: { size: 16, ratio: 1.25 },
		max: { size: 19, ratio: 1.25 },
		steps: "sm,md,lg",
		namingConvention: "font-size",
		baseScaleIndex: 0,
	};

	it("px-Ausgabe wie fluidTypeScale.test.ts", () => {
		const vars = asMap(
			generateFluidVariables(group, { min_screen_width: 400, max_screen_width: 1280, is_rem: false, root_font_size: 16 }),
		);
		expect(vars["--font-size-sm"]).toBe("clamp(16px, calc(0.34vw + 14.64px), 19px)");
	});

	it("rem-Ausgabe bei Root 16 wie fluidTypeScale.test.ts", () => {
		const vars = asMap(
			generateFluidVariables(group, { min_screen_width: 400, max_screen_width: 1280, is_rem: true, root_font_size: 16 }),
		);
		expect(vars["--font-size-sm"]).toBe("clamp(1rem, calc(0.34vw + 0.92rem), 1.19rem)");
	});

	it("CF-Default-Preset (Root 10) wie defaultPreset.test.ts", () => {
		const prefs = { min_screen_width: 320, max_screen_width: 1400, is_rem: true, root_font_size: 10 };
		const text = asMap(generateFluidVariables(cfGroup(CF_DEFAULT_TYPOGRAPHY_GROUP), prefs));
		expect(text).toEqual({
			"--text-xs": "clamp(1.26rem, calc(-0.23vw + 1.34rem), 1.01rem)",
			"--text-s": "clamp(1.42rem, calc(-0.07vw + 1.44rem), 1.35rem)",
			"--text-m": "clamp(1.6rem, calc(0.19vw + 1.54rem), 1.8rem)",
			"--text-l": "clamp(1.8rem, calc(0.55vw + 1.62rem), 2.4rem)",
			"--text-xl": "clamp(2.02rem, calc(1.09vw + 1.68rem), 3.2rem)",
			"--text-2xl": "clamp(2.28rem, calc(1.84vw + 1.69rem), 4.26rem)",
			"--text-3xl": "clamp(2.56rem, calc(2.89vw + 1.64rem), 5.68rem)",
			"--text-4xl": "clamp(2.88rem, calc(4.34vw + 1.49rem), 7.58rem)",
		});
		const space = asMap(generateFluidVariables(cfGroup(CF_DEFAULT_SPACING_GROUP), prefs));
		expect(space["--space-4xs"]).toBe("clamp(0.52rem, calc(-0.03vw + 0.53rem), 0.49rem)");
		expect(space["--space-m"]).toBe("clamp(1.6rem, calc(1.11vw + 1.24rem), 2.8rem)");
		expect(space["--space-4xl"]).toBe("clamp(4.88rem, calc(10.13vw + 1.64rem), 15.83rem)");
	});

	it("Root 16 wie VariableExtractorTest.php", () => {
		const prefs = { min_screen_width: 320, max_screen_width: 1400, is_rem: true, root_font_size: 16 };
		expect(asMap(generateFluidVariables(cfGroup(CF_DEFAULT_TYPOGRAPHY_GROUP), prefs))["--text-m"]).toBe(
			"clamp(1rem, calc(0.19vw + 0.96rem), 1.13rem)",
		);
		expect(asMap(generateFluidVariables(cfGroup(CF_DEFAULT_SPACING_GROUP), prefs))["--space-m"]).toBe(
			"clamp(1rem, calc(1.11vw + 0.78rem), 1.75rem)",
		);
	});
});

describe("CoreFramework Farbabstufungen", () => {
	const primary = "hsla(238, 100%, 62%, 1)";

	it("Shades wie im CF-Default (primary-d-1 … d-4)", () => {
		expect(generateShades({ midColor: primary, name: "primary", number: 4, format: "hsla" })).toEqual([
			{ name: "primary-d-1", value: "hsla(240, 56%, 50%, 1)" },
			{ name: "primary-d-2", value: "hsla(243, 54%, 37%, 1)" },
			{ name: "primary-d-3", value: "hsla(246, 51%, 25%, 1)" },
			{ name: "primary-d-4", value: "hsla(250, 43%, 13%, 1)" },
		]);
	});

	it("Tints wie im CF-Default (primary-l-1 … l-4)", () => {
		expect(generateTints({ midColor: primary, name: "primary", number: 4, format: "hsla" })).toEqual([
			{ name: "primary-l-1", value: "hsla(247, 100%, 70%, 1)" },
			{ name: "primary-l-2", value: "hsla(251, 100%, 77%, 1)" },
			{ name: "primary-l-3", value: "hsla(254, 100%, 85%, 1)" },
			{ name: "primary-l-4", value: "hsla(256, 100%, 92%, 1)" },
		]);
	});

	it("Transparenz-Naming --primary-5 … --primary-90", () => {
		expect(getTransparentVariable("primary", primary, 5, "hsla")).toEqual({
			name: "primary-5",
			value: "hsla(238, 100%, 62%, 0.05)",
		});
		expect(getTransparentVariable("primary", primary, 90, "hsla")?.name).toBe("primary-90");
	});
});
