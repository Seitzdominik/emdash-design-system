/**
 * Datenmodell des Design-Systems (Zod = einzige Quelle für Typen und Validierung).
 * Läuft im Worker und im Admin-Browser.
 */
import { z } from "zod";

export const SCHEMA_VERSION = 1 as const;

export const HEX_RE = /^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/;
export const SLUG_RE = /^[a-z][a-z0-9-]{0,39}$/;
export const STEP_RE = /^(?:\d{0,2}x?s|m|\d{0,2}x?l)$/; // xs, 2xs, s, m, l, xl, 3xl …
export const FAMILY_RE = /^[A-Za-z0-9][A-Za-z0-9 \-]{0,59}$/;

const hex = z
	.string()
	.transform((v) => v.trim().toLowerCase())
	.pipe(z.string().regex(HEX_RE, "Color must be a hex value (#rrggbb)"));
const step = z.string().regex(STEP_RE, "Invalid step");
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);

export const colorGroupEnum = z.enum(["brand", "neutral", "status", "custom"]);

export const paletteColorSchema = z.object({
	id,
	label: z.string().trim().min(1).max(60),
	slug: z.string().regex(SLUG_RE, "Only a–z, 0–9 and hyphens, starting with a letter"),
	group: colorGroupEnum,
	description: z.string().max(200).optional(),
	light: hex,
	dark: z.union([hex, z.literal("auto")]),
	shades: z.number().int().min(0).max(10),
	tints: z.number().int().min(0).max(10),
	transparencies: z.boolean(),
	/** Aus einer .core-Datei übernommene, fertig berechnete Abstufungen (CF speichert sie im Preset). */
	locked: z
		.object({
			lightShades: z.array(hex).max(10).optional(),
			lightTints: z.array(hex).max(10).optional(),
			darkShades: z.array(hex).max(10).optional(),
			darkTints: z.array(hex).max(10).optional(),
		})
		.optional(),
});

export const CORE_ROLES = ["brand", "text", "textSecondary", "muted", "background", "surface", "border"] as const;
export type CoreRole = (typeof CORE_ROLES)[number];
/** Rollen, die leer bleiben dürfen (leer = Vorlagenwert bleibt). */
export const OPTIONAL_ROLES: readonly CoreRole[] = ["muted"];

export const fontChoiceSchema = z.object({
	source: z.enum(["template", "catalog", "upload", "system"]),
	/** catalog: Katalog-ID (z. B. "inter"); upload: Familienname; system: "sans" | "serif" | "mono" */
	family: z.string().regex(FAMILY_RE),
	weights: z.array(z.number().int().min(100).max(900).multipleOf(50)).min(1).max(9),
	italic: z.boolean(),
	fallback: z.enum(["sans", "serif", "mono"]),
});

/** Felder ohne die übergreifende Prüfung (Zod erlaubt .partial() nur ohne refine; gebraucht für Vorschläge der KI). */
export const fluidScaleFields = z.object({
	minViewport: z.number().int().min(240).max(1200),
	maxViewport: z.number().int().min(600).max(2560),
	minBase: z.number().min(4).max(64),
	maxBase: z.number().min(4).max(96),
	minRatio: z.number().min(1).max(2),
	maxRatio: z.number().min(1).max(2),
	stepsBelow: z.number().int().min(0).max(6),
	stepsAbove: z.number().int().min(0).max(8),
	fixSmallSteps: z.boolean(),
});

export const fluidScaleSchema = fluidScaleFields.refine((s) => s.maxViewport > s.minViewport, {
	message: "Max viewport must be greater than min",
	path: ["maxViewport"],
});

const lengthOrStep = z.union([step, z.number().min(0).max(200)]);
const radiusPreset = z.union([z.enum(["none", "sm", "md", "lg"]), z.number().min(0).max(200)]);

export const configSchema = z.object({
	schemaVersion: z.literal(SCHEMA_VERSION),
	variablePrefix: z.string().regex(/^(?:[a-z][a-z0-9]{0,9}-)?$/, "Prefix like \"ds-\" (lowercase, ends with -)"),
	/** both = Hell + Dunkel (folgt System, Umschalter im Footer); light/dark = nur dieses Schema, Umschalter ausgeblendet */
	colorMode: z.enum(["both", "light", "dark"]).default("both"),
	colors: z.array(paletteColorSchema).min(1).max(60),
	roles: z.object({
		brand: id,
		text: id,
		textSecondary: id,
		muted: id.nullable(),
		background: id,
		surface: id,
		border: id,
	}),
	typography: z.object({
		heading: fontChoiceSchema,
		body: fontChoiceSchema,
		headingWeight: z.number().int().min(100).max(900),
		displayWeight: z.number().int().min(100).max(900),
		scale: fluidScaleSchema,
		applyToTemplate: z.boolean(),
		headingMap: z.object({
			h1: step,
			h2: step,
			h3: step,
			h4: step,
			h5: step,
			h6: step,
		}),
		lineHeightHeading: z.number().min(0.8).max(2.5),
		lineHeightBody: z.number().min(1).max(2.5),
		letterSpacingHeading: z.number().min(-0.1).max(0.2),
	}),
	spacing: z.object({
		scale: fluidScaleSchema,
		pairs: z.array(z.tuple([step, step])).max(12),
		applyToTemplate: z.boolean(),
		sectionSpace: z.union([step, z.string().regex(/^(?:\d{0,2}x?s|m|\d{0,2}x?l)-(?:\d{0,2}x?s|m|\d{0,2}x?l)$/)]),
		containerWidth: z.number().int().min(640).max(2400),
		pagePadding: step,
	}),
	buttons: z.object({
		radius: z.union([z.literal("pill"), z.number().min(0).max(100)]),
		paddingY: lengthOrStep,
		paddingX: lengthOrStep,
		fontWeight: z.number().int().min(100).max(900),
		uppercase: z.boolean(),
		letterSpacing: z.number().min(-0.05).max(0.3),
		primaryStyle: z.enum(["filled", "outline"]),
		secondaryStyle: z.enum(["filled", "outline"]),
		hover: z.enum(["color", "lift", "none"]),
	}),
	links: z.object({
		color: id,
		hoverColor: id,
		underline: z.enum(["always", "hover", "never"]),
		thickness: z.number().min(0.5).max(6),
		offset: z.number().min(0).max(0.6),
	}),
	radii: z.object({
		image: radiusPreset,
		card: z.union([radiusPreset, z.literal("concentric")]),
	}),
	output: z.object({
		utilityClasses: z.boolean(),
		/** Formulare (Forms-Plugin, .ec-form) im Stil der Vorlage gestalten; die Vorlage selbst lässt sie ungestylt */
		formStyles: z.boolean().default(false),
	}),
	meta: z.object({ updatedAt: z.string().max(40), name: z.string().max(80).optional() }),
});

export type PaletteColor = z.infer<typeof paletteColorSchema>;
export type FontChoice = z.infer<typeof fontChoiceSchema>;
export type FluidScale = z.infer<typeof fluidScaleSchema>;
export type DesignSystemConfig = z.infer<typeof configSchema>;
export type ColorMode = DesignSystemConfig["colorMode"];

export interface ValidationIssue {
	path: string;
	message: string;
}

/** Zod + semantische Prüfungen (eindeutige Slugs, Rollen zeigen auf existierende Farben …). */
export function validateConfig(input: unknown): { ok: true; config: DesignSystemConfig } | { ok: false; issues: ValidationIssue[] } {
	const migrated = migrateConfig(input);
	const parsed = configSchema.safeParse(migrated);
	if (!parsed.success) {
		return {
			ok: false,
			issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
		};
	}
	const config = parsed.data;
	const issues: ValidationIssue[] = [];
	const ids = new Set<string>();
	const slugs = new Set<string>();
	config.colors.forEach((c, i) => {
		if (ids.has(c.id)) issues.push({ path: `colors.${i}.id`, message: "Duplicate color ID" });
		if (slugs.has(c.slug)) issues.push({ path: `colors.${i}.slug`, message: `Technical name "${c.slug}" is used twice` });
		if (isReservedSlug(c.slug))
			issues.push({ path: `colors.${i}.slug`, message: `"${c.slug}" is reserved (conflicts with scale variables)` });
		ids.add(c.id);
		slugs.add(c.slug);
	});
	for (const role of CORE_ROLES) {
		const target = config.roles[role];
		if (target === null) {
			if (!OPTIONAL_ROLES.includes(role)) issues.push({ path: `roles.${role}`, message: "Role needs a color" });
			continue;
		}
		if (!ids.has(target)) issues.push({ path: `roles.${role}`, message: "Role points to a deleted color" });
	}
	for (const key of ["color", "hoverColor"] as const) {
		if (!ids.has(config.links[key])) issues.push({ path: `links.${key}`, message: "Link color no longer exists" });
	}
	return issues.length ? { ok: false, issues } : { ok: true, config };
}

/**
 * Slugs, deren Variablen mit Skalen- und Ableitungs-Variablen kollidieren würden
 * (z. B. Farbe „text-m“ ↔ Schriftstufe --text-m, „on-primary“ ↔ On-Color).
 */
export function isReservedSlug(slug: string): boolean {
	return (
		/^h[1-6]$/.test(slug) ||
		/^(?:text|space)-(?:\d{0,2}x?s|m|\d{0,2}x?l)(?:-|$)/.test(slug) ||
		/^(?:on|btn|section)(?:-|$)/.test(slug) ||
		/-(?:hover|d-\d+|l-\d+|\d+)$/.test(slug)
	);
}

/**
 * Migrationen älterer Schema-Versionen. Version 1 ist die erste; neue Versionen
 * hängen hier einen Schritt an (v1 → v2 …), bevor Zod validiert.
 */
export function migrateConfig(input: unknown): unknown {
	if (!input || typeof input !== "object") return input;
	const v = (input as { schemaVersion?: unknown }).schemaVersion;
	if (v === SCHEMA_VERSION) return input;
	return input; // unbekannte Version → Zod meldet den Fehler
}

/** Rollen, die auf eine Farbe zeigen (für den Löschschutz im Admin). */
export function rolesUsingColor(config: DesignSystemConfig, colorId: string): string[] {
	const used: string[] = [];
	for (const role of CORE_ROLES) if (config.roles[role] === colorId) used.push(role);
	if (config.links.color === colorId) used.push("links.color");
	if (config.links.hoverColor === colorId) used.push("links.hoverColor");
	return used;
}
