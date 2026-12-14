/**
 * Vendored from CoreFramework (MIT, © David Babinec) – see ./LICENSE and ./VENDORED.md
 * Sources:
 *   packages/core/src/schema/preset.schema.ts
 *   packages/core/src/components/modules/colorSystem/schema/colorSystem.schema.ts
 *   packages/core/src/components/modules/typography/schema/fluidTypographyCalculator.schema.ts
 *   packages/core/src/components/modules/spacing/schema/SpacingCalculator.schema.ts
 *   packages/core/src/components/modules/fonts/schema/*.ts
 *   packages/core/src/data/defaults.ts (DEFAULT_PREFERENCES, typography/spacing initial state)
 *   packages/core/src/constants/version.ts (APP_VERSION)
 *
 * [EmDash-Anpassung]
 *  - Trimmed to what the .core import/export needs. styleSheetData, COMPONENTS,
 *    STYLESHEETS, groups are accepted as `unknown` (passthrough) and reported as
 *    "nicht abbildbar" by io/core-format.ts instead of being validated in depth.
 *  - The media enum import (1,446-line CSS reference table) was dropped.
 *  - Legacy single-object typography/spacing forms (oldFluidTypographySchema)
 *    are accepted and normalised by io/core-format.ts.
 */
import { z } from "zod";

export const CF_APP_VERSION = "2.1.0";

const numOrStr = z.union([z.number(), z.string()]);

export const shadeOrTintSchema = z.object({
	name: z.string(),
	value: z.string(),
	isCustom: z.boolean().optional(),
});

export const colorItemSchema = z
	.object({
		id: z.string(),
		name: z.string(),
		value: z.string(),
		isDarkMode: z.boolean().optional(),
		darkValue: z.string().optional(),
		format: z.string().optional(),
		transparent: z.boolean().optional(),
		transparentVariables: z.array(numOrStr).optional(),
		isShades: z.boolean().optional(),
		shades: z.array(shadeOrTintSchema).optional(),
		darkShades: z.array(shadeOrTintSchema).optional(),
		shadesNumber: z.number().optional(),
		isTints: z.boolean().optional(),
		tints: z.array(shadeOrTintSchema).optional(),
		darkTints: z.array(shadeOrTintSchema).optional(),
		tintsNumber: z.number().optional(),
		gen: z.array(z.string()).optional(),
		prevFormat: z.string().optional(),
	})
	.passthrough();

export const colorGroupSchema = z
	.object({
		id: z.string(),
		name: z.string(),
		colors: z.array(colorItemSchema),
		isDisabled: z.boolean().optional(),
	})
	.passthrough();

export const colorSystemSchema = z
	.object({
		groups: z.array(colorGroupSchema),
		isDisabled: z.boolean().optional(),
	})
	.passthrough();

const breakpointConfigSchema = z
	.object({
		fontSize: numOrStr.optional(),
		size: numOrStr.optional(),
		screenWidth: numOrStr.optional(),
		scaleRatio: numOrStr,
		isCustomScaleRatio: z.boolean().optional(),
		scaleRatioInputValue: z.number().optional(),
	})
	.passthrough();

export const fluidGroupSchema = z
	.object({
		id: z.string().optional(),
		name: z.string().optional(),
		min: breakpointConfigSchema,
		max: breakpointConfigSchema,
		steps: z.string(),
		namingConvention: z.string(),
		baseScaleIndex: z.number(),
		isDisabled: z.boolean().optional(),
		mode: z.enum(["fluid", "fluid_manual"]).optional(),
		manualSizes: z.array(z.unknown()).optional(),
	})
	.passthrough();

export const fluidModuleSchema = z.union([
	z
		.object({
			groups: z.array(fluidGroupSchema),
			isDisabled: z.boolean().optional(),
			classes: z.array(z.unknown()).optional(),
		})
		.passthrough(),
	// legacy single-group form
	fluidGroupSchema,
]);

export const userFontSchema = z
	.object({
		id: z.string(),
		family: z.string(),
		title: z.string().optional(),
		category: z.string().optional(),
		enable: z.boolean().optional(),
		files: z.record(z.string(), z.string()).optional(),
	})
	.passthrough();

export const presetPreferencesSchema = z
	.object({
		root_font_size: z.number().optional(),
		min_screen_width: z.number().optional(),
		max_screen_width: z.number().optional(),
		is_rem: z.boolean().optional(),
		theme_mode: z.enum(["light", "dark", "auto"]).optional(),
	})
	.passthrough();

export const corePresetSchema = z
	.object({
		id: z.string().optional(),
		name: z.string().optional(),
		description: z.string().optional(),
		date: z.string().optional(),
		app_version: z.string().optional(),
		classPrefix: z.string().optional(),
		variablePrefix: z.string().optional(),
		groups: z.unknown().optional(),
		breakpoints: z.array(z.array(z.number())).optional(),
		styleSheetData: z.record(z.string(), z.unknown()).optional(),
		modulesData: z
			.object({
				FLUID_TYPOGRAPHY: fluidModuleSchema.optional(),
				COLOR_SYSTEM: colorSystemSchema.optional(),
				FLUID_SPACING: fluidModuleSchema.optional(),
				COMPONENTS: z.unknown().optional(),
				FONTS: z
					.object({ fonts: z.array(userFontSchema), isDisabled: z.boolean().optional() })
					.passthrough()
					.optional(),
				STYLESHEETS: z.unknown().optional(),
			})
			.passthrough()
			.optional(),
		preferences: presetPreferencesSchema.optional(),
	})
	.passthrough();

export type CorePreset = z.infer<typeof corePresetSchema>;
export type CoreColorItem = z.infer<typeof colorItemSchema>;
export type CoreFluidGroup = z.infer<typeof fluidGroupSchema>;

/** CF data/defaults.ts DEFAULT_PREFERENCES (root_font_size 10 in CF!) */
export const CF_DEFAULT_PREFERENCES = {
	root_font_size: 10,
	postcss: true,
	min_screen_width: 320,
	max_screen_width: 1400,
	is_rem: true,
};

/** CF typography defaults (data/defaults.ts:244-329), ids from constants/modules.ts */
export const CF_DEFAULT_TYPOGRAPHY_GROUP = {
	id: "01GXBWJFMNRRW8CM456QY1B2BQGG",
	name: "Typography",
	min: { fontSize: 16, scaleRatio: 1.125 },
	max: { fontSize: 18, scaleRatio: 1.333 },
	steps: "xs,s,m,l,xl,2xl,3xl,4xl",
	namingConvention: "text",
	baseScaleIndex: 2,
	mode: "fluid" as const,
};

/** CF spacing defaults (data/defaults.ts:37-230) */
export const CF_DEFAULT_SPACING_GROUP = {
	id: "01GXBWJF103RRW8CM456QY1B2BQGG",
	name: "Spacing",
	min: { size: 16, scaleRatio: 1.25 },
	max: { size: 28, scaleRatio: 1.414 },
	steps: "4xs,3xs,2xs,xs,s,m,l,xl,2xl,3xl,4xl",
	namingConvention: "space",
	baseScaleIndex: 5,
	mode: "fluid" as const,
};
