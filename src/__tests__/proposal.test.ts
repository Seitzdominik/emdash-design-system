/** Vorschlag der KI: Änderungen anwenden und Unterschiede beschreiben (reine Funktionen). */
import { describe, expect, it } from "vitest";
import { createDefaultConfig } from "../engine/defaults";
import type { FontAssets } from "../engine/fonts";
import { applyChanges, changesSchema, diffConfigs, type DesignChanges } from "../engine/proposal";
import { validateConfig, type DesignSystemConfig } from "../engine/schema";
import { CATALOG } from "../fonts/catalog-data";

const fonts: FontAssets = { catalog: CATALOG, catalogUrls: {}, uploads: [{ id: "x", family: "Hausschrift", weight: 400, style: "normal", url: "/f", size: 1, createdAt: "" }] };

function change(changes: DesignChanges, config: DesignSystemConfig = createDefaultConfig()) {
	const applied = applyChanges(config, changesSchema.parse(changes), fonts);
	const valid = validateConfig(applied.config);
	return { ...applied, valid, rows: valid.ok ? diffConfigs(config, config, valid.config, fonts) : [] };
}

describe("applyChanges", () => {
	it("leere Änderung ändert nichts und setzt keine Standardwerte", () => {
		const config = createDefaultConfig();
		config.colorMode = "dark";
		config.output.formStyles = true;
		expect(change({}, config).config).toEqual(config);
		expect(change({ buttons: { uppercase: true } }, config).config).toMatchObject({ colorMode: "dark", output: { formStyles: true } });
	});

	it("ändert nur genannte Werte, das Original bleibt unberührt", () => {
		const config = createDefaultConfig();
		const { config: next } = change({ colors: [{ id: "primary", light: "#0F766E" }], typography: { scale: { maxBase: 20 } } }, config);
		expect(next.colors.find((c) => c.id === "primary")).toMatchObject({ light: "#0F766E", dark: "#fafafa", label: "Primary" });
		expect(next.typography.scale).toEqual({ ...config.typography.scale, maxBase: 20 });
		expect(config).toEqual(createDefaultConfig());
	});

	it("neue Farbe mit Standardwerten; ohne Pflichtangaben ein Hinweis", () => {
		expect(change({ colors: [{ id: "accent", label: "Accent", light: "#aa3300" }] }).config.colors.at(-1)).toEqual({
			id: "accent", label: "Accent", slug: "accent", group: "custom", light: "#aa3300", dark: "auto", shades: 0, tints: 0, transparencies: false,
		});
		expect(change({ colors: [{ id: "accent", light: "#aa3300" }] }).issues[0]!.path).toBe("colors.0");
		expect(change({ colors: [{ id: "Accent", label: "A", light: "#aa3300" }] }).issues).toHaveLength(1);
		expect(change({ colors: [{ id: "text-m", label: "A", light: "#aa3300" }] }).issues).toHaveLength(1);
	});

	it("feste Abstufungen aus .core werden bei neuer Farbe neu berechnet, sonst behalten", () => {
		const config = createDefaultConfig();
		config.colors[0]!.locked = { lightShades: ["#111111"] };
		expect(change({ colors: [{ id: "primary", light: "#0f766e" }] }, config).config.colors[0]!.locked).toBeUndefined();
		expect(change({ colors: [{ id: "primary", label: "Haupt" }] }, config).config.colors[0]!.locked).toBeDefined();
	});

	it("nur vorhandene Schriften", () => {
		expect(change({ typography: { heading: { source: "catalog", family: "manrope" } } }).issues).toEqual([]);
		expect(change({ typography: { body: { source: "upload", family: "Hausschrift" } } }).issues).toEqual([]);
		expect(change({ typography: { heading: { source: "catalog", family: "comic-sans" } } }).issues[0]!.path).toBe("typography.heading.family");
		expect(change({ typography: { body: { source: "upload", family: "Fremd" } } }).issues).toHaveLength(1);
	});

	it("Verweis auf eine fehlende Farbe scheitert an der normalen Prüfung", () => {
		expect(change({ roles: { brand: "gibt-es-nicht" } }).valid.ok).toBe(false);
		expect(change({ typography: { scale: { minViewport: 1200, maxViewport: 700 } } }).valid.ok).toBe(false);
	});

	it("Unbekanntes und Technisches wird abgelehnt statt still ignoriert", () => {
		for (const bad of [
			{ variablePrefix: "x-" },
			{ meta: { name: "x" } },
			{ logos: { dark: null } },
			{ output: { utilityClasses: true } },
			{ colors: [{ id: "primary", slug: "neu" }] },
			{ colors: [{ id: "primary", locked: {} }] },
			{ colors: [{ id: "primary", light: "red;}body{display:none" }] },
			{ colors: [{ id: "primary", light: "url(https://example.com)" }] },
			{ typography: { heading: { family: 'x";}</style>' } } },
			{ buttons: { farbe: "rot" } },
		]) {
			expect(changesSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
		}
	});
});

describe("diffConfigs", () => {
	it("keine Zeilen ohne Unterschied, auch bei anderer Schreibweise", () => {
		expect(change({ colors: [{ id: "primary", light: "#171717" }], links: { underline: "always" } }).rows).toEqual([]);
		// family ist bei der Vorlagen-Schrift ohne Wirkung
		expect(change({ typography: { heading: { family: "Lora" } } }).rows).toEqual([]);
	});

	it("beschreibt Farben, Rollen, Schriften und Auswahlwerte verständlich", () => {
		const { rows } = change({
			colorMode: "light",
			colors: [{ id: "primary", light: "#0f766e" }],
			roles: { muted: "text-secondary" },
			typography: { heading: { source: "catalog", family: "manrope" }, scale: { maxBase: 20 } },
			buttons: { radius: 10, primaryStyle: "outline" },
			radii: { card: "none" },
		});
		const by = Object.fromEntries(rows.map((r) => [r.path, r]));
		expect(by["colors.primary.light"]).toMatchObject({ area: "Colors", label: "Primary, light", from: { text: "#171717", swatch: "#171717" }, to: { text: "#0f766e", swatch: "#0f766e" } });
		expect(by["roles.muted"]).toMatchObject({ from: { text: "Same as template" }, to: { text: "Secondary text" } });
		expect(by["typography.heading.font"]).toMatchObject({ from: { text: "Template (Inter)" }, to: { text: "Manrope" } });
		expect(by["typography.scale.maxBase"]).toMatchObject({ area: "Font sizes", from: { text: "18 px" }, to: { text: "20 px" } });
		expect(by["buttons.radius"]).toMatchObject({ from: { text: "Pill" }, to: { text: "10 px" } });
		expect(by["buttons.primaryStyle"]!.to!.text).toBe("Outline only");
		expect(by["radii.card"]!.to!.text).toBe("Square");
		expect(by.colorMode!.to!.text).toBe("Light only");
		expect(rows).toHaveLength(8);
		expect([...new Set(rows.map((r) => r.area))]).toEqual(["Colors", "Fonts", "Font sizes", "Buttons & forms", "Images & cards"]);
	});

	it("automatisches Dunkel erscheint, wenn sich die helle Farbe ändert", () => {
		const config = createDefaultConfig();
		config.colors[0]!.dark = "auto";
		const { rows } = change({ colors: [{ id: "primary", light: "#0f766e" }] }, config);
		expect(rows.map((r) => r.path)).toEqual(["colors.primary.light", "colors.primary.dark"]);
		expect(rows[1]!.to!.text).toMatch(/^#[0-9a-f]{6} \(automatic\)$/);
	});

	it("neue Farbe: kein Vorher", () => {
		const { rows } = change({ colors: [{ id: "accent", label: "Accent", light: "#aa3300" }] });
		expect(rows.map((r) => [r.label, r.from])).toEqual([["New color “Accent”, light", null], ["New color “Accent”, dark", null]]);
	});

	it("jeder änderbare Wert hat eine Beschriftung", () => {
		const a = createDefaultConfig();
		const b = createDefaultConfig();
		// alle Blätter verändern
		const twist = (o: Record<string, unknown>) => {
			for (const [k, v] of Object.entries(o)) {
				if (Array.isArray(v)) o[k] = [];
				else if (v && typeof v === "object") twist(v as Record<string, unknown>);
				else o[k] = typeof v === "number" ? v + 1 : typeof v === "boolean" ? !v : `${String(v)}x`;
			}
		};
		for (const key of ["roles", "typography", "spacing", "buttons", "links", "radii"] as const) twist(b[key] as Record<string, unknown>);
		b.output.formStyles = true;
		const rows = diffConfigs(a, a, b, fonts);
		expect(rows.length).toBeGreaterThan(50);
		expect(rows.filter((r) => r.label === r.path)).toEqual([]);
	});

	it("markiert Werte, die seit dem Vorschlag geändert wurden", () => {
		const base = createDefaultConfig();
		const current = createDefaultConfig();
		current.colors[0]!.light = "#222222";
		const next = structuredClone(current);
		next.colors[0]!.light = "#0f766e";
		next.buttons.uppercase = true;
		const rows = diffConfigs(base, current, next, fonts);
		expect(rows.map((r) => [r.path, r.changedSince])).toEqual([["colors.primary.light", true], ["buttons.uppercase", false]]);
	});
});
