/**
 * Vorlagen-Standard: Startzustand des Editors. Alle Werte entsprechen tokens.css bzw.
 * Base.astro der Blog-Vorlage, damit ein Speichern ohne Änderungen die Seite nicht
 * verändert. Neu hinzukommende Variablen (--primary, --text-m …) ändern nichts am Aussehen.
 */
import { SCHEMA_VERSION, type DesignSystemConfig, type PaletteColor } from "./schema";

const color = (
	id: string,
	label: string,
	group: PaletteColor["group"],
	light: string,
	dark: string,
	opts: Partial<PaletteColor> = {},
): PaletteColor => ({
	id,
	label,
	slug: id,
	group,
	light,
	dark,
	shades: group === "brand" ? 4 : 0,
	tints: group === "brand" ? 4 : 0,
	transparencies: group === "brand",
	...opts,
});

export const DEFAULT_COLORS: PaletteColor[] = [
	color("primary", "Primary", "brand", "#171717", "#fafafa", { description: "Buttons, links, focus (template: --color-brand)" }),
	color("secondary", "Secondary", "brand", "#0f766e", "#2dd4bf"),
	color("tertiary", "Tertiary", "brand", "#6d28d9", "#a78bfa"),
	color("text", "Text", "neutral", "#171717", "#ededed"),
	color("text-secondary", "Secondary text", "neutral", "#525252", "#a3a3a3"),
	color("background", "Background", "neutral", "#fafafa", "#0a0a0a", { description: "Page background" }),
	color("surface", "Surface", "neutral", "#ffffff", "#141414", { description: "Cards, inputs, menus" }),
	color("border", "Border", "neutral", "#e5e5e5", "#262626"),
	color("success", "Success", "status", "#15803d", "#4ade80"),
	color("warning", "Warning", "status", "#b45309", "#fbbf24"),
	color("error", "Error", "status", "#b91c1c", "#f87171"),
	color("info", "Info", "status", "#1d4ed8", "#60a5fa"),
];

export function createDefaultConfig(): DesignSystemConfig {
	return {
		schemaVersion: SCHEMA_VERSION,
		variablePrefix: "",
		colorMode: "both",
		colors: structuredClone(DEFAULT_COLORS),
		roles: {
			brand: "primary",
			text: "text",
			textSecondary: "text-secondary",
			muted: null,
			background: "background",
			surface: "surface",
			border: "border",
		},
		typography: {
			heading: { source: "template", family: "Inter", weights: [600], italic: false, fallback: "sans" },
			body: { source: "template", family: "Inter", weights: [400, 500, 600, 700], italic: false, fallback: "sans" },
			headingWeight: 600,
			displayWeight: 600,
			scale: {
				minViewport: 320,
				maxViewport: 1400,
				minBase: 16,
				maxBase: 18,
				minRatio: 1.125,
				maxRatio: 1.25,
				stepsBelow: 2,
				stepsAbove: 5,
				fixSmallSteps: false,
			},
			applyToTemplate: false,
			headingMap: { h1: "4xl", h2: "3xl", h3: "2xl", h4: "xl", h5: "l", h6: "m" },
			lineHeightHeading: 1.1,
			lineHeightBody: 1.5,
			letterSpacingHeading: -0.02,
		},
		spacing: {
			scale: {
				minViewport: 320,
				maxViewport: 1400,
				minBase: 16,
				maxBase: 20,
				minRatio: 1.25,
				maxRatio: 1.333,
				stepsBelow: 5,
				stepsAbove: 5,
				fixSmallSteps: false,
			},
			pairs: [
				["s", "m"],
				["m", "l"],
				["l", "xl"],
				["xl", "2xl"],
			],
			applyToTemplate: false,
			sectionSpace: "xl-2xl",
			containerWidth: 1200,
			pagePadding: "m",
		},
		buttons: {
			radius: "pill",
			paddingY: 8,
			paddingX: 20,
			fontWeight: 500,
			uppercase: false,
			letterSpacing: 0,
			primaryStyle: "filled",
			secondaryStyle: "outline",
			hover: "color",
		},
		links: { color: "text", hoverColor: "text", underline: "always", thickness: 1, offset: 0.2 },
		radii: { image: "md", card: "lg" },
		output: { utilityClasses: false, formStyles: false },
		meta: { updatedAt: new Date(0).toISOString() },
	};
}

/** Werte der Vorlage (tokens.css), gegen die verglichen wird: nur Abweichungen werden ausgegeben. */
export const TEMPLATE_COLOR_TOKENS = {
	"--color-brand": ["#171717", "#fafafa"],
	"--color-brand-hover": ["#404040", "#d4d4d4"],
	"--color-on-brand": ["#ffffff", "#0a0a0a"],
	"--color-text": ["#171717", "#ededed"],
	"--color-text-secondary": ["#525252", "#a3a3a3"],
	"--color-muted": ["#6b6b6b", "#8f8f8f"],
	"--color-bg": ["#fafafa", "#0a0a0a"],
	"--color-surface": ["#ffffff", "#141414"],
	"--color-fill": ["#f2f2f2", "#1f1f1f"],
	"--color-fill-strong": ["#e8e8e8", "#2a2a2a"],
	"--color-border": ["#e5e5e5", "#262626"],
	"--color-border-subtle": ["#efefef", "#1c1c1c"],
	"--color-border-strong": ["#d4d4d4", "#3a3a3a"],
} as const satisfies Record<string, readonly [string, string]>;

export const RADIUS_PRESETS = { none: 0, sm: 6, md: 12, lg: 18 } as const;
