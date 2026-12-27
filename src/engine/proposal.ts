/**
 * Vorschlag der KI (0.3.0): Was ein Vorschlag ändern darf, wie er auf die Einstellungen angewendet wird und welche
 * Unterschiede die Admin-Karte zeigt. Reine Funktionen ohne Datenbank.
 *
 * Gespeichert werden nur die gewünschten Änderungen (nicht die ganze Konfiguration). „Übernehmen“ setzt sie auf den
 * aktuellen Stand; was jemand seitdem an anderer Stelle geändert hat, bleibt also erhalten.
 *
 * Bewusst nicht änderbar: Variablen-Präfix, Variablennamen (slug) vorhandener Farben, Löschen von Farben und die
 * Utility-Klassen (würden eigene Blöcke der Website brechen) sowie Logos und Schriftdateien.
 */
import { z } from "zod";
import { resolveDark } from "./colors";
import type { FontAssets } from "./fonts";
import {
	colorGroupEnum,
	configSchema,
	fluidScaleFields,
	fontChoiceSchema,
	isReservedSlug,
	SLUG_RE,
	type DesignSystemConfig,
	type FontChoice,
	type PaletteColor,
	type ValidationIssue,
} from "./schema";

const shape = configSchema.shape;
const hex = z
	.string()
	.regex(/^#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/)
	.describe("Hex-Farbe, z. B. #0f766e");
const count = z.number().int().min(0).max(10);
const strictPartial = <T extends z.ZodRawShape>(o: z.ZodObject<T>) => z.strictObject(o.shape).partial();

const colorChange = z.strictObject({
	id: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/).describe("Farb-ID aus get. Eine neue ID (a–z, 0–9, Bindestrich) legt eine neue Farbe an."),
	label: z.string().trim().min(1).max(60).optional().describe("Name im Admin; bei neuen Farben Pflicht"),
	description: z.string().max(200).optional(),
	group: colorGroupEnum.optional().describe("Gruppe; neue Farben ohne Angabe: custom"),
	light: hex.optional().describe("Farbe im hellen Schema; bei neuen Farben Pflicht"),
	dark: z.union([hex, z.literal("auto")]).optional().describe("Farbe im dunklen Schema oder auto (berechnet); neue Farben ohne Angabe: auto"),
	shades: count.optional().describe("Anzahl dunklerer Abstufungen"),
	tints: count.optional().describe("Anzahl hellerer Abstufungen"),
	transparencies: z.boolean().optional(),
});

const typography = shape.typography.shape;
const spacing = shape.spacing.shape;

export const changesSchema = z.strictObject({
	colorMode: z.enum(["both", "light", "dark"]).optional().describe("both = hell und dunkel, sonst nur dieses Schema"),
	colors: z.array(colorChange).min(1).max(60).optional().describe("Nur Farben, die sich ändern oder neu sind"),
	roles: strictPartial(shape.roles).optional().describe("Welche Farbe (ID) wofür gilt; muted darf null sein"),
	typography: z
		.strictObject({
			heading: strictPartial(fontChoiceSchema),
			body: strictPartial(fontChoiceSchema),
			headingWeight: typography.headingWeight,
			displayWeight: typography.displayWeight,
			scale: strictPartial(fluidScaleFields),
			applyToTemplate: z.boolean().describe("true = Schriftgrößen gelten auf der Website, sonst nur als Variablen"),
			headingMap: strictPartial(typography.headingMap),
			lineHeightHeading: typography.lineHeightHeading,
			lineHeightBody: typography.lineHeightBody,
			letterSpacingHeading: typography.letterSpacingHeading,
		})
		.partial()
		.optional()
		.describe("Schriften: source catalog mit family = ID aus get.fonts.catalog, source upload mit family aus get.fonts.uploads"),
	spacing: z
		.strictObject({
			scale: strictPartial(fluidScaleFields),
			pairs: spacing.pairs,
			applyToTemplate: z.boolean().describe("true = Abstände gelten auf der Website, sonst nur als Variablen"),
			sectionSpace: spacing.sectionSpace,
			containerWidth: spacing.containerWidth,
			pagePadding: spacing.pagePadding,
		})
		.partial()
		.optional(),
	buttons: strictPartial(shape.buttons).optional(),
	links: strictPartial(shape.links).optional(),
	radii: strictPartial(shape.radii).optional(),
	output: z.strictObject({ formStyles: z.boolean().describe("Formulare im Stil der Website gestalten") }).optional(),
});
export type DesignChanges = z.infer<typeof changesSchema>;

export const NOTE_MAX = 500;

export interface StoredProposal {
	id: string;
	createdAt: string;
	/** Begründung der KI, reiner Text */
	note: string;
	changes: DesignChanges;
	/** Stand, auf dem der Vorschlag beruht: Revision (null = Vorlage) und Einstellungen */
	baseRevision: string | null;
	base: DesignSystemConfig;
}

const isRecord = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

/** Objekte zusammenführen, Listen und Einzelwerte ersetzen; `undefined` ändert nichts. */
function merge<T>(target: T, patch: unknown): T {
	if (!isRecord(target) || !isRecord(patch)) return patch as T;
	const out: Record<string, unknown> = { ...target };
	for (const [k, v] of Object.entries(patch)) if (v !== undefined) out[k] = isRecord(out[k]) ? merge(out[k], v) : v;
	return out as T;
}

const catalogOrUploadMissing = (f: FontChoice, fonts: FontAssets) =>
	(f.source === "catalog" && !fonts.catalog.some((c) => c.id === f.family)) || (f.source === "upload" && !fonts.uploads.some((u) => u.family === f.family));

/**
 * Änderungen auf eine Konfiguration anwenden. `issues` nennt nur, was erst im Zusammenspiel auffällt (neue Farbe ohne
 * Pflichtangaben, unbekannte Schrift). Die vollständige Prüfung macht danach validateConfig().
 */
export function applyChanges(config: DesignSystemConfig, changes: DesignChanges, fonts: FontAssets): { config: DesignSystemConfig; issues: ValidationIssue[] } {
	const issues: ValidationIssue[] = [];
	const { colors, ...rest } = changes;
	const next = merge(structuredClone(config), rest);

	(colors ?? []).forEach((change, i) => {
		const index = next.colors.findIndex((c) => c.id === change.id);
		if (index >= 0) {
			const merged: PaletteColor = merge(next.colors[index]!, change);
			// Feste Abstufungen aus einer .core-Datei passen nicht mehr zur neuen Farbe: neu berechnen
			if (change.light !== undefined || change.dark !== undefined || change.shades !== undefined || change.tints !== undefined) delete merged.locked;
			next.colors[index] = merged;
			return;
		}
		if (!SLUG_RE.test(change.id) || isReservedSlug(change.id)) {
			issues.push({ path: `colors.${i}.id`, message: "A new color needs an ID with a–z, 0–9 and hyphens that is not reserved" });
			return;
		}
		if (!change.label || !change.light) {
			issues.push({ path: `colors.${i}`, message: `Color "${change.id}" does not exist. A new color needs label and light` });
			return;
		}
		next.colors.push({
			id: change.id,
			label: change.label,
			slug: change.id,
			group: change.group ?? "custom",
			...(change.description ? { description: change.description } : {}),
			light: change.light,
			dark: change.dark ?? "auto",
			shades: change.shades ?? 0,
			tints: change.tints ?? 0,
			transparencies: change.transparencies ?? false,
		});
	});

	for (const role of ["heading", "body"] as const) {
		if (changes.typography?.[role] && catalogOrUploadMissing(next.typography[role], fonts)) {
			issues.push({ path: `typography.${role}.family`, message: `Font "${next.typography[role].family}" is not available` });
		}
	}
	return { config: next, issues };
}

// ── Unterschiede ────────────────────────────────────────────────────────────

export interface DiffValue {
	text: string;
	/** Hex-Farbe für ein Farbfeld */
	swatch?: string;
}

export interface DiffRow {
	path: string;
	/** Bereich wie in der Navigation des Admins */
	area: string;
	label: string;
	/** null = gibt es bisher nicht (neue Farbe) */
	from: DiffValue | null;
	to: DiffValue | null;
	/** Dieser Wert wurde geändert, seit der Vorschlag gemacht wurde */
	changedSince: boolean;
}

const AREA = {
	colors: "Colors",
	fonts: "Fonts",
	sizes: "Font sizes",
	spacing: "Spacing",
	buttons: "Buttons & forms",
	links: "Links",
	radii: "Images & cards",
} as const;

/** Beschriftungen wie im Admin (tabs.tsx). Unbekannte Pfade zeigen ihren technischen Namen. */
const LABELS: Record<string, [area: string, label: string, unit?: string]> = {
	colorMode: [AREA.colors, "Color scheme"],
	"roles.brand": [AREA.colors, "Accent & buttons uses"],
	"roles.text": [AREA.colors, "Text uses"],
	"roles.textSecondary": [AREA.colors, "Text, secondary uses"],
	"roles.muted": [AREA.colors, "Text, subtle uses"],
	"roles.background": [AREA.colors, "Page background uses"],
	"roles.surface": [AREA.colors, "Cards & fields uses"],
	"roles.border": [AREA.colors, "Lines & borders uses"],
	"typography.heading.font": [AREA.fonts, "Heading font"],
	"typography.heading.weights": [AREA.fonts, "Heading font: weights"],
	"typography.heading.italic": [AREA.fonts, "Heading font: italic style"],
	"typography.heading.fallback": [AREA.fonts, "Heading font: fallback"],
	"typography.body.font": [AREA.fonts, "Body font"],
	"typography.body.weights": [AREA.fonts, "Body font: weights"],
	"typography.body.italic": [AREA.fonts, "Body font: italic style"],
	"typography.body.fallback": [AREA.fonts, "Body font: fallback"],
	"typography.headingWeight": [AREA.fonts, "Heading weight (H2–H6)"],
	"typography.displayWeight": [AREA.fonts, "Page title weight (H1)"],
	"typography.lineHeightHeading": [AREA.fonts, "Line height, headings"],
	"typography.lineHeightBody": [AREA.fonts, "Line height, body text"],
	"typography.letterSpacingHeading": [AREA.fonts, "Letter spacing, headings", "em"],
	"typography.applyToTemplate": [AREA.sizes, "Apply font sizes to the website"],
	"spacing.applyToTemplate": [AREA.spacing, "Apply spacing to the website"],
	"spacing.pairs": [AREA.spacing, "Spacing pairs"],
	"spacing.sectionSpace": [AREA.spacing, "Space between sections"],
	"spacing.containerWidth": [AREA.spacing, "Maximum content width", "px"],
	"spacing.pagePadding": [AREA.spacing, "Page margin"],
	"buttons.radius": [AREA.buttons, "Corners", "px"],
	"buttons.paddingY": [AREA.buttons, "Padding top/bottom", "px"],
	"buttons.paddingX": [AREA.buttons, "Padding left/right", "px"],
	"buttons.fontWeight": [AREA.buttons, "Font weight"],
	"buttons.uppercase": [AREA.buttons, "Uppercase"],
	"buttons.letterSpacing": [AREA.buttons, "Letter spacing", "em"],
	"buttons.primaryStyle": [AREA.buttons, "Main button"],
	"buttons.secondaryStyle": [AREA.buttons, "Second button"],
	"buttons.hover": [AREA.buttons, "On hover"],
	"output.formStyles": [AREA.buttons, "Style forms to match"],
	"links.color": [AREA.links, "Color"],
	"links.hoverColor": [AREA.links, "Hover color"],
	"links.underline": [AREA.links, "Underline"],
	"links.thickness": [AREA.links, "Line thickness", "px"],
	"links.offset": [AREA.links, "Distance from text", "em"],
	"radii.image": [AREA.radii, "Images", "px"],
	"radii.card": [AREA.radii, "Cards", "px"],
};
const SCALE_LABELS: Record<string, [label: string, unit?: string]> = {
	minBase: ["Base size, mobile", "px"],
	maxBase: ["Base size, desktop", "px"],
	minRatio: ["Scale ratio, mobile"],
	maxRatio: ["Scale ratio, desktop"],
	minViewport: ["Start growing at screen width", "px"],
	maxViewport: ["Stop growing at screen width", "px"],
	stepsBelow: ["Steps below the base"],
	stepsAbove: ["Steps above the base"],
	fixSmallSteps: ["Let small steps grow too"],
};
const COLOR_FIELDS: Record<string, string> = {
	light: "light",
	dark: "dark",
	label: "name",
	description: "description",
	group: "group",
	slug: "variable name",
	shades: "darker shades",
	tints: "lighter shades",
	transparencies: "transparencies",
};
const COLOR_FIELD_ORDER = Object.keys(COLOR_FIELDS);

const WORDS: Record<string, string> = {
	both: "Light and dark",
	light: "Light only",
	dark: "Dark only",
	pill: "Pill",
	filled: "Filled",
	outline: "Outline only",
	color: "Color",
	lift: "Lift",
	none: "None",
	always: "Always",
	hover: "On hover",
	never: "Never",
	concentric: "Matching",
	sm: "Small",
	md: "Medium",
	lg: "Large",
};
/** Nur hier sind Wörter Auswahlwerte; in Abständen und Größen sind „sm“/„l“ Stufennamen. */
const WORD_PATHS = /^(?:colorMode|buttons\.(?:radius|primaryStyle|secondaryStyle|hover)|links\.underline|radii\.)/;

interface Cell {
	/** Vergleichswert */
	key: string;
	value: DiffValue;
}

function labelOf(path: string): { area: string; label: string; unit?: string } {
	const known = LABELS[path];
	if (known) return { area: known[0], label: known[1], unit: known[2] };
	const scale = /^(typography|spacing)\.scale\.(\w+)$/.exec(path);
	if (scale && SCALE_LABELS[scale[2]!]) {
		const [label, unit] = SCALE_LABELS[scale[2]!]!;
		return { area: scale[1] === "typography" ? AREA.sizes : AREA.spacing, label, unit };
	}
	const heading = /^typography\.headingMap\.(h\d)$/.exec(path);
	if (heading) return { area: AREA.sizes, label: `Size of ${heading[1]!.toUpperCase()}` };
	return { area: "Settings", label: path };
}

function fontName(f: FontChoice, fonts: FontAssets): string {
	if (f.source === "template") return "Template (Inter)";
	if (f.source === "system") return "System font";
	if (f.source === "upload") return `${f.family} (custom font)`;
	return fonts.catalog.find((c) => c.id === f.family)?.label ?? f.family;
}

function textOf(path: string, value: unknown, unit?: string): string {
	if (value === null || value === undefined || value === "") return "–";
	if (typeof value === "boolean") return value ? "On" : "Off";
	if (typeof value === "number") return unit ? `${value} ${unit}` : String(value);
	if (Array.isArray(value)) return value.length ? value.map((v) => (Array.isArray(v) ? v.join(" → ") : String(v))).join(", ") : "–";
	const s = String(value);
	if (path.startsWith("radii.") && s === "none") return "Square";
	return WORD_PATHS.test(path) ? (WORDS[s] ?? s) : s;
}

/** Konfiguration als flache Liste vergleichbarer Werte (ohne Farben, meta, Präfix). */
function flatten(config: DesignSystemConfig, fonts: FontAssets): Map<string, Cell> {
	const out = new Map<string, Cell>();
	const put = (path: string, raw: unknown, value: DiffValue) => out.set(path, { key: JSON.stringify(raw) ?? "null", value });
	const colorRef = (path: string, id: string | null) => {
		const c = config.colors.find((x) => x.id === id);
		put(path, id, c ? { text: c.label, swatch: c.light } : { text: id ?? "Same as template" });
	};
	const walk = (path: string, value: unknown) => {
		if (path.startsWith("roles.") || path === "links.color" || path === "links.hoverColor") return colorRef(path, value as string | null);
		if (path === "typography.heading" || path === "typography.body") {
			const { source, family, ...others } = value as FontChoice;
			// Bei Vorlagen- und Systemschrift ist family ohne Wirkung
			put(`${path}.font`, source === "template" || source === "system" ? [source] : [source, family], { text: fontName(value as FontChoice, fonts) });
			return walk(path === "typography.heading" ? "typography.heading." : "typography.body.", others);
		}
		if (isRecord(value)) {
			const prefix = path && !path.endsWith(".") ? `${path}.` : path;
			for (const [k, v] of Object.entries(value)) walk(`${prefix}${k}`, v);
			return;
		}
		put(path, value, { text: textOf(path, value, labelOf(path).unit) });
	};
	const { colorMode, roles, typography: ty, spacing: sp, buttons, links, radii, output } = config;
	walk("", { colorMode, roles, typography: ty, spacing: sp, buttons, links, radii, output });
	return out;
}

function colorCells(c: PaletteColor): Map<string, Cell> {
	const out = new Map<string, Cell>();
	const dark = resolveDark(c);
	for (const field of COLOR_FIELD_ORDER) {
		const raw = c[field as keyof PaletteColor];
		if (field === "light") out.set(field, { key: c.light, value: { text: c.light, swatch: c.light } });
		// Automatisches Dunkel ändert sich mit der hellen Farbe: der sichtbare Wert zählt
		else if (field === "dark") out.set(field, { key: `${c.dark === "auto"}:${dark}`, value: { text: c.dark === "auto" ? `${dark} (automatic)` : dark, swatch: dark } });
		else out.set(field, { key: JSON.stringify(raw ?? null), value: { text: textOf(field, raw) } });
	}
	return out;
}

/** Unterschiede von `current` nach `next`; `base` ist der Stand, auf dem der Vorschlag beruht. */
export function diffConfigs(base: DesignSystemConfig, current: DesignSystemConfig, next: DesignSystemConfig, fonts: FontAssets): DiffRow[] {
	const rows: DiffRow[] = [];
	for (const color of next.colors) {
		const cur = current.colors.find((c) => c.id === color.id);
		const to = colorCells(color);
		if (!cur) {
			for (const field of ["light", "dark"]) {
				rows.push({ path: `colors.${color.id}.${field}`, area: AREA.colors, label: `New color “${color.label}”, ${field}`, from: null, to: to.get(field)!.value, changedSince: false });
			}
			continue;
		}
		const from = colorCells(cur);
		const old = base.colors.find((c) => c.id === color.id);
		const oldCells = old && colorCells(old);
		for (const field of COLOR_FIELD_ORDER) {
			const a = from.get(field)!;
			const b = to.get(field)!;
			if (a.key === b.key) continue;
			rows.push({
				path: `colors.${color.id}.${field}`,
				area: AREA.colors,
				label: `${cur.label}, ${COLOR_FIELDS[field]}`,
				from: a.value,
				to: b.value,
				changedSince: oldCells?.get(field)!.key !== a.key,
			});
		}
	}
	const was = flatten(base, fonts);
	const from = flatten(current, fonts);
	for (const [path, b] of flatten(next, fonts)) {
		const a = from.get(path);
		if (a?.key === b.key) continue;
		const { area, label } = labelOf(path);
		rows.push({ path, area, label, from: a?.value ?? null, to: b.value, changedSince: was.get(path)?.key !== a?.key });
	}
	const order: string[] = Object.values(AREA);
	return rows
		.map((row, i) => ({ row, i, o: order.indexOf(row.area) }))
		.sort((x, y) => (x.o < 0 ? 99 : x.o) - (y.o < 0 ? 99 : y.o) || x.i - y.i)
		.map((x) => x.row);
}
