/**
 * CoreFramework-Presets (.core) lesen und schreiben.
 *
 * Dateiformat (CF, functions/sanitizePreset.ts + PresetManager):
 *   compressToUTF16(JSON.stringify(preset))
 *
 * Abgebildet werden COLOR_SYSTEM, die erste Gruppe von FLUID_TYPOGRAPHY und
 * FLUID_SPACING, variablePrefix und – nur als Hinweis – FONTS. Alles andere
 * (styleSheetData, COMPONENTS, STYLESHEETS, Breakpoints, weitere Gruppen …)
 * landet im Bericht „nicht übernommen“.
 */
import { colord, extend } from "colord";
import hwbPlugin from "colord/plugins/hwb";
import labPlugin from "colord/plugins/lab";
import lchPlugin from "colord/plugins/lch";
import namesPlugin from "colord/plugins/names";
import { compressToUTF16, decompressFromUTF16 } from "../vendor/lz-string";
import { resolveColor, resolveDark } from "../engine/colors";
import { stepNames } from "../engine/scales";
import {
	CORE_ROLES,
	isReservedSlug,
	SLUG_RE,
	validateConfig,
	type CoreRole,
	type DesignSystemConfig,
	type FluidScale,
	type PaletteColor,
	type ValidationIssue,
} from "../engine/schema";
import type { CatalogFont } from "../fonts/catalog-data";
import {
	CF_APP_VERSION,
	CF_DEFAULT_SPACING_GROUP,
	CF_DEFAULT_TYPOGRAPHY_GROUP,
	corePresetSchema,
	type CoreColorItem,
	type CoreFluidGroup,
	type CorePreset,
} from "../vendor/core-framework/presetSchema";

extend([namesPlugin, lchPlugin, labPlugin, hwbPlugin]);

export type CoreImportResult =
	| { ok: true; config: DesignSystemConfig; report: CoreReport }
	| { ok: false; error: string; issues?: ValidationIssue[] };

export interface CoreReport {
	/** übernommen */
	applied: string[];
	/** Hinweise (z. B. Schrift im Katalog verfügbar) */
	notes: string[];
	/** nicht abbildbar */
	skipped: string[];
}

// ---------------------------------------------------------------------------
// Datei <-> Objekt
// ---------------------------------------------------------------------------

export function decodeCoreFile(text: string): unknown {
	const trimmed = text.trim();
	if (trimmed.startsWith("{")) {
		try {
			return JSON.parse(trimmed);
		} catch {
			return null;
		}
	}
	const json = decompressFromUTF16(text);
	if (!json) return null;
	try {
		return JSON.parse(json);
	} catch {
		return null;
	}
}

export function encodeCoreFile(preset: CorePreset): string {
	return compressToUTF16(JSON.stringify(preset));
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** ULID-ähnliche ID wie in CF-Presets (Zeit + Zufall). */
function ulid(): string {
	let time = Date.now();
	let out = "";
	for (let i = 0; i < 10; i++) {
		out = CROCKFORD[time % 32] + out;
		time = Math.floor(time / 32);
	}
	const rnd = crypto.getRandomValues(new Uint8Array(16));
	for (let i = 0; i < 16; i++) out += CROCKFORD[rnd[i] % 32];
	return out;
}

const GROUP_NAMES: Record<PaletteColor["group"], string> = {
	brand: "Brand",
	neutral: "Neutral",
	status: "Status",
	custom: "Custom",
};

function toCoreColor(color: PaletteColor, prefixId: (id: string) => string): CoreColorItem {
	const r = resolveColor(color);
	const dark = resolveDark(color);
	const named = (suffix: string, list: Array<{ light: string; dark: string }>, mode: "light" | "dark") =>
		list.map((v, i) => ({ name: `${color.slug}-${suffix}-${i + 1}`, value: v[mode] }));
	return {
		id: prefixId(color.id),
		name: color.slug,
		value: color.light,
		format: "hex",
		isDarkMode: dark !== color.light,
		darkValue: dark,
		transparent: color.transparencies,
		transparentVariables: color.transparencies ? r.transparencies.map((t) => t.variant) : [],
		isShades: color.shades > 0,
		shadesNumber: color.shades,
		shades: named("d", r.shades, "light"),
		darkShades: named("d", r.shades, "dark"),
		isTints: color.tints > 0,
		tintsNumber: color.tints,
		tints: named("l", r.tints, "light"),
		darkTints: named("l", r.tints, "dark"),
		gen: ["text", "bg", "border"],
	};
}

function toCoreGroup(scale: FluidScale, base: typeof CF_DEFAULT_TYPOGRAPHY_GROUP | typeof CF_DEFAULT_SPACING_GROUP, key: "fontSize" | "size") {
	return {
		id: base.id,
		name: base.name,
		min: { [key]: scale.minBase, scaleRatio: scale.minRatio, screenWidth: scale.minViewport },
		max: { [key]: scale.maxBase, scaleRatio: scale.maxRatio, screenWidth: scale.maxViewport },
		steps: stepNames(scale.stepsBelow, scale.stepsAbove).join(","),
		namingConvention: base.namingConvention,
		baseScaleIndex: scale.stepsBelow,
		mode: "fluid" as const,
	};
}

/**
 * Vollständiges CF-Preset. root_font_size ist 16 (EmDash-Vorlage), nicht CFs 10 –
 * CF rechnet damit dieselben rem-Werte wie diese Website.
 */
export function exportCorePreset(config: DesignSystemConfig, name = "EmDash Design System"): { preset: CorePreset; report: string[] } {
	const ids = new Set<string>();
	const prefixId = (id: string) => {
		let out = /^[0-9A-Z]{26}$/.test(id) ? id : ulid();
		while (ids.has(out)) out = ulid();
		ids.add(out);
		return out;
	};
	const groups = (Object.keys(GROUP_NAMES) as PaletteColor["group"][])
		.map((g) => ({
			id: ulid(),
			name: GROUP_NAMES[g],
			colors: config.colors.filter((c) => c.group === g).map((c) => toCoreColor(c, prefixId)),
		}))
		.filter((g) => g.colors.length > 0);

	const preset: CorePreset = {
		id: ulid(),
		name,
		description: "Exportiert aus dem EmDash Design-System",
		date: new Date().toISOString(),
		app_version: CF_APP_VERSION,
		variablePrefix: config.variablePrefix,
		preferences: {
			root_font_size: 16,
			min_screen_width: config.typography.scale.minViewport,
			max_screen_width: config.typography.scale.maxViewport,
			is_rem: true,
		},
		breakpoints: [
			[0, 1400],
			[0, 992],
			[0, 768],
			[0, 480],
		],
		styleSheetData: {
			colorStyles: [],
			typographyStyles: [],
			spacingStyles: [],
			layoutsStyles: [],
			designStyles: [],
			componentsStyles: [],
			otherStyles: [],
		},
		modulesData: {
			COLOR_SYSTEM: { groups },
			FLUID_TYPOGRAPHY: { groups: [toCoreGroup(config.typography.scale, CF_DEFAULT_TYPOGRAPHY_GROUP, "fontSize")] },
			FLUID_SPACING: { groups: [toCoreGroup(config.spacing.scale, CF_DEFAULT_SPACING_GROUP, "size")] },
			COMPONENTS: { components: [] },
			FONTS: { fonts: [] },
		},
	};
	const report = [
		"Exported: colors (with light/dark values, shades, tints, transparencies), font size scale, spacing scale, variable prefix.",
		"Only included in the JSON preset: roles, fonts, spacing pairs, heading mapping, buttons, links, corner radii.",
	];
	if (config.typography.scale.minViewport !== config.spacing.scale.minViewport || config.typography.scale.maxViewport !== config.spacing.scale.maxViewport) {
		report.push("Note: the font size and spacing scales use different viewports. CF only has one global range (the font size scale's range is used; each group also stores its own values).");
	}
	return { preset, report };
}

export function exportCoreFile(config: DesignSystemConfig, name?: string): { file: string; report: string[] } {
	const { preset, report } = exportCorePreset(config, name);
	return { file: encodeCoreFile(preset), report };
}

// ---------------------------------------------------------------------------
// Import
// ---------------------------------------------------------------------------

function toHex(value: string | undefined): string | null {
	if (!value || /var\(/.test(value)) return null;
	const c = colord(value.trim());
	return c.isValid() ? c.toHex() : null;
}

export function toSlug(name: string): string {
	let s = name
		.toLowerCase()
		.normalize("NFKD")
		.replace(/[̀-ͯ]/g, "")
		.replace(/ß/g, "ss")
		.replace(/[^a-z0-9-]+/g, "-")
		.replace(/-+/g, "-")
		.replace(/^-|-$/g, "");
	if (!/^[a-z]/.test(s)) s = `c-${s}`;
	return s.slice(0, 40).replace(/-$/, "") || "color";
}

function groupFromName(name: string): PaletteColor["group"] {
	if (/brand|marke/i.test(name)) return "brand";
	if (/status|feedback|state/i.test(name)) return "status";
	if (/neutral|base|background|text|grau|gray|grey/i.test(name)) return "neutral";
	return "custom";
}

const ROLE_CANDIDATES: Record<CoreRole, string[]> = {
	brand: ["primary", "brand", "action", "accent"],
	text: ["text", "text-body", "body-text", "text-dark", "foreground", "text-primary"],
	textSecondary: ["text-secondary", "text-light", "text-subtle", "secondary-text", "text-muted"],
	muted: ["muted", "text-muted", "text-meta"],
	background: ["background", "bg-body", "bg", "body", "bg-base"],
	surface: ["surface", "bg-surface", "card", "bg-card", "bg-light"],
	border: ["border", "border-color", "line", "divider", "border-light"],
};

const ROLE_LABELS: Record<CoreRole, string> = {
	brand: "Primary/brand",
	text: "Text",
	textSecondary: "Secondary text",
	muted: "Muted text",
	background: "Background",
	surface: "Surface",
	border: "Border",
};

function lockedList(list: Array<{ value: string }> | undefined, count: number): string[] | undefined {
	if (!list || list.length !== count || count === 0) return undefined;
	const hexes = list.map((v) => toHex(v.value));
	return hexes.every((h): h is string => h !== null) ? hexes : undefined;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const numberOf = (v: unknown, fallback: number) => {
	const n = typeof v === "string" ? Number.parseFloat(v) : typeof v === "number" ? v : Number.NaN;
	return Number.isFinite(n) ? n : fallback;
};

function scaleFromGroup(
	group: CoreFluidGroup,
	key: "fontSize" | "size",
	current: FluidScale,
	prefs: { min?: number; max?: number },
	label: string,
	report: CoreReport,
): FluidScale {
	const steps = group.steps.split(",").map((s) => s.trim()).filter(Boolean);
	const base = clamp(Math.round(group.baseScaleIndex), 0, Math.max(0, steps.length - 1));
	const stepsBelow = clamp(base, 0, 6);
	const stepsAbove = clamp(steps.length - 1 - base, 0, 8);
	if (stepsBelow !== base || stepsAbove !== steps.length - 1 - base) {
		report.skipped.push(`${label}: more steps than supported (max. 6 smaller, 8 larger), truncated.`);
	}
	const ours = stepNames(stepsBelow, stepsAbove);
	if (ours.join(",") !== steps.slice(base - stepsBelow, base + stepsAbove + 1).join(",")) {
		report.notes.push(`${label}: steps are named ${ours.join(", ")} here (in the .core file: ${steps.join(", ")}).`);
	}
	if (group.mode === "fluid_manual") report.skipped.push(`${label}: manual sizes (fluid_manual) are not supported, the calculated scale is used.`);
	const scale: FluidScale = {
		minViewport: clamp(Math.round(numberOf(group.min.screenWidth, prefs.min ?? current.minViewport)), 240, 1200),
		maxViewport: clamp(Math.round(numberOf(group.max.screenWidth, prefs.max ?? current.maxViewport)), 600, 2560),
		minBase: clamp(numberOf(group.min[key], current.minBase), 4, 64),
		maxBase: clamp(numberOf(group.max[key], current.maxBase), 4, 96),
		minRatio: clamp(numberOf(group.min.scaleRatio, current.minRatio), 1, 2),
		maxRatio: clamp(numberOf(group.max.scaleRatio, current.maxRatio), 1, 2),
		stepsBelow,
		stepsAbove,
		fixSmallSteps: current.fixSmallSteps,
	};
	if (scale.maxViewport <= scale.minViewport) scale.maxViewport = Math.max(600, scale.minViewport + 100);
	report.applied.push(
		`${label}: ${scale.minBase}→${scale.maxBase} px, ratio ${scale.minRatio}→${scale.maxRatio}, ${scale.minViewport}–${scale.maxViewport} px, ${ours.length} steps.`,
	);
	return scale;
}

function firstGroup(module: unknown): { group: CoreFluidGroup | null; extra: number } {
	if (!module || typeof module !== "object") return { group: null, extra: 0 };
	const m = module as { groups?: CoreFluidGroup[]; isDisabled?: boolean } & CoreFluidGroup;
	if (Array.isArray(m.groups)) {
		if (m.isDisabled) return { group: null, extra: 0 };
		const active = m.groups.filter((g) => !g.isDisabled);
		return { group: active[0] ?? null, extra: Math.max(0, active.length - 1) };
	}
	return typeof m.steps === "string" ? { group: m, extra: 0 } : { group: null, extra: 0 };
}

/**
 * .core → Konfiguration. Ausgangspunkt ist die aktuelle Konfiguration: Was die
 * .core-Datei nicht enthält (Schriften, Buttons, Links …), bleibt erhalten.
 */
export function importCoreFile(text: string, current: DesignSystemConfig, catalog: CatalogFont[] = []): CoreImportResult {
	const raw = decodeCoreFile(text);
	if (!raw) return { ok: false, error: "The file could not be read (not a valid .core file)." };
	const parsed = corePresetSchema.safeParse(raw);
	if (!parsed.success) return { ok: false, error: "The .core file has an unknown format." };
	const preset = parsed.data;
	const report: CoreReport = { applied: [], notes: [], skipped: [] };
	const config: DesignSystemConfig = structuredClone(current);
	const modules = preset.modulesData ?? {};

	// --- Farben ---------------------------------------------------------------
	const cs = modules.COLOR_SYSTEM;
	if (cs && !cs.isDisabled && cs.groups.length) {
		const colors: PaletteColor[] = [];
		const slugs = new Set<string>();
		const ids = new Set<string>();
		let skippedColors = 0;
		for (const group of cs.groups) {
			if (group.isDisabled) {
				report.skipped.push(`Color group "${group.name}" is disabled in CF, not imported.`);
				continue;
			}
			for (const item of group.colors) {
				const light = toHex(item.value);
				if (!light) {
					report.skipped.push(`Color "${item.name}": value "${item.value.slice(0, 40)}" is not a fixed color (e.g. var()), not imported.`);
					continue;
				}
				if (colors.length >= 60) {
					skippedColors++;
					continue;
				}
				const darkHex = item.isDarkMode ? toHex(item.darkValue) : null;
				let slug = toSlug(item.name);
				if (isReservedSlug(slug)) slug = `c-${slug.slice(0, 34)}-x`;
				for (let n = 2; slugs.has(slug) || !SLUG_RE.test(slug); n++) slug = `${toSlug(item.name).slice(0, 34)}-v${n}`;
				slugs.add(slug);
				let id = /^[a-zA-Z0-9_-]{1,64}$/.test(item.id) ? item.id : `c${colors.length}`;
				while (ids.has(id)) id = `${id}-x`;
				ids.add(id);
				const shades = item.isShades ? clamp(item.shadesNumber ?? item.shades?.length ?? 0, 0, 10) : 0;
				const tints = item.isTints ? clamp(item.tintsNumber ?? item.tints?.length ?? 0, 0, 10) : 0;
				const locked = {
					lightShades: lockedList(item.shades, shades),
					lightTints: lockedList(item.tints, tints),
					darkShades: darkHex ? lockedList(item.darkShades, shades) : undefined,
					darkTints: darkHex ? lockedList(item.darkTints, tints) : undefined,
				};
				const hasLocked = Object.values(locked).some(Boolean);
				colors.push({
					id,
					label: item.name.slice(0, 60) || slug,
					slug,
					group: groupFromName(group.name),
					light,
					dark: darkHex ?? light,
					shades,
					tints,
					transparencies: Boolean(item.transparent),
					...(hasLocked ? { locked: JSON.parse(JSON.stringify(locked)) } : {}),
				});
			}
		}
		if (skippedColors) report.skipped.push(`${skippedColors} more colors skipped (max. 60).`);
		if (colors.length) {
			const noDark = colors.filter((c) => c.dark === c.light).length;
			report.applied.push(`${colors.length} colors imported (shades/tints calculated exactly as in CF).`);
			if (noDark) report.notes.push(`${noDark} colors have no dark value in the .core file: same value in both modes (can be switched to "automatic" under "Colors").`);

			// Rollen zuordnen
			const bySlug = new Map(colors.map((c) => [c.slug, c]));
			const previous = config.colors;
			for (const role of CORE_ROLES) {
				const hit = ROLE_CANDIDATES[role].map((s) => bySlug.get(s)).find(Boolean);
				if (hit) {
					config.roles[role] = hit.id;
					report.applied.push(`Role ${ROLE_LABELS[role]} → "${hit.label}".`);
					continue;
				}
				const target = config.roles[role];
				if (target === null) continue; // optionale Rolle bleibt Vorlage
				const keep = previous.find((c) => c.id === target);
				if (!keep) continue;
				if (colors.some((c) => c.id === keep.id)) continue;
				let slug = keep.slug;
				for (let n = 1; colors.some((c) => c.slug === slug); n++) slug = `${keep.slug.slice(0, 30)}-template${n > 1 ? n : ""}`;
				colors.push({ ...keep, slug });
				report.notes.push(`Role ${ROLE_LABELS[role]}: no matching color in the .core file, kept previous color "${keep.label}".`);
			}
			config.colors = colors.slice(0, 60);
			const ok = new Set(config.colors.map((c) => c.id));
			for (const key of ["color", "hoverColor"] as const) {
				if (!ok.has(config.links[key])) config.links[key] = config.roles.text;
			}
		}
	} else {
		report.notes.push("No colors in the .core file, colors unchanged.");
	}

	// --- Skalen ---------------------------------------------------------------
	const prefs = { min: preset.preferences?.min_screen_width, max: preset.preferences?.max_screen_width };
	const typo = firstGroup(modules.FLUID_TYPOGRAPHY);
	if (typo.group) {
		config.typography.scale = scaleFromGroup(typo.group, "fontSize", config.typography.scale, prefs, "Font sizes", report);
		const names = new Set(stepNames(config.typography.scale.stepsBelow, config.typography.scale.stepsAbove));
		const fallback = [...names];
		for (const h of ["h1", "h2", "h3", "h4", "h5", "h6"] as const) {
			if (!names.has(config.typography.headingMap[h])) {
				const idx = Math.max(0, fallback.length - 1 - (Number(h[1]) - 1));
				config.typography.headingMap[h] = fallback[idx];
			}
		}
	}
	if (typo.extra) report.skipped.push(`${typo.extra} more font size group(s), only the first one is imported.`);
	const space = firstGroup(modules.FLUID_SPACING);
	if (space.group) {
		config.spacing.scale = scaleFromGroup(space.group, "size", config.spacing.scale, prefs, "Spacing", report);
		const names = new Set(stepNames(config.spacing.scale.stepsBelow, config.spacing.scale.stepsAbove));
		config.spacing.pairs = config.spacing.pairs.filter(([a, b]) => names.has(a) && names.has(b));
		if (!names.has(config.spacing.pagePadding)) config.spacing.pagePadding = "m";
		const [a, b] = config.spacing.sectionSpace.split("-");
		if (!names.has(a) || (b && !names.has(b))) config.spacing.sectionSpace = names.has("xl") ? "xl" : "m";
	}
	if (space.extra) report.skipped.push(`${space.extra} more spacing group(s), only the first one is imported.`);

	// --- Präfix ---------------------------------------------------------------
	if (typeof preset.variablePrefix === "string" && preset.variablePrefix) {
		const p = preset.variablePrefix.toLowerCase().replace(/^-+/, "");
		const normalized = p.endsWith("-") ? p : `${p}-`;
		if (/^[a-z][a-z0-9]{0,9}-$/.test(normalized)) {
			config.variablePrefix = normalized;
			report.applied.push(`Variable prefix "${normalized}".`);
		} else report.skipped.push(`Variable prefix "${preset.variablePrefix}" is not allowed here, imported without prefix.`);
	}
	const rootSize = preset.preferences?.root_font_size;
	if (rootSize && rootSize !== 16) {
		report.notes.push(`CF used root_font_size ${rootSize}; 16 px applies here. The px sizes stay the same, the rem values are recalculated.`);
	}

	// --- Schriften (nur Hinweise) ----------------------------------------------
	const fonts = modules.FONTS?.fonts ?? [];
	for (const font of fonts) {
		if (font.enable === false) continue;
		const fam = font.family.replace(/["']/g, "").trim();
		const match = catalog.find((c) => [c.label, c.family, c.family.replace(/ Variable$/, "")].some((n) => n.toLowerCase() === fam.toLowerCase()));
		if (match) report.notes.push(`Font "${fam}" is available in the catalog. Select it under "Fonts".`);
		else report.skipped.push(`Font "${fam}" is not in the catalog. Please upload it as WOFF2 under "Fonts".`);
	}

	// --- Nicht abbildbar ------------------------------------------------------
	const sheet = preset.styleSheetData ?? {};
	const sheetGroups = Object.values(sheet).reduce<number>((n, v) => n + (Array.isArray(v) ? v.length : 0), 0);
	if (sheetGroups) report.skipped.push(`${sheetGroups} stylesheet groups (styleSheetData: utilities, layouts, headings …). Custom CSS is not imported for security reasons.`);
	const comps = (modules.COMPONENTS as { components?: unknown[] } | undefined)?.components;
	if (Array.isArray(comps) && comps.length) report.skipped.push(`${comps.length} components (COMPONENTS). Please set up buttons/links in the tabs.`);
	if (modules.STYLESHEETS) report.skipped.push("Custom stylesheets (STYLESHEETS), not imported.");
	if (preset.breakpoints?.length) report.skipped.push("Breakpoints, not imported: the template has its own breakpoints.");
	if (preset.classPrefix) report.skipped.push(`Class prefix "${preset.classPrefix}", not imported: utility classes have no prefix here.`);

	const result = validateConfig(config);
	if (!result.ok) return { ok: false, error: "The configuration is invalid after the import.", issues: result.issues };
	return { ok: true, config: result.config, report };
}
