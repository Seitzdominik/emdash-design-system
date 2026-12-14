import { readFileSync } from "node:fs";
import LZString from "lz-string";
import { describe, expect, it } from "vitest";
import { resolveColor } from "../../engine/colors";
import { createDefaultConfig } from "../../engine/defaults";
import { validateConfig } from "../../engine/schema";
import { CATALOG } from "../../fonts/catalog-data";
import { decodeCoreFile, exportCoreFile, exportCorePreset, importCoreFile } from "../core-format";
import { exportPreset, exportPresetJson, importPresetJson } from "../json-format";

describe("JSON-Preset", () => {
	it("Round-Trip ist verlustfrei", () => {
		const c = createDefaultConfig();
		c.colors[0].light = "#123456";
		c.buttons.radius = 6;
		const back = importPresetJson(exportPresetJson(c, "Test"));
		expect(back.ok).toBe(true);
		if (back.ok) expect(back.config).toEqual(c);
	});

	it("lehnt ungültige Werte ab", () => {
		const c = createDefaultConfig() as unknown as { colors: Array<{ light: string }> };
		c.colors[0].light = "red;}body{x:y";
		const r = importPresetJson(JSON.stringify({ format: "emdash-design-system", version: 1, config: c }));
		expect(r.ok).toBe(false);
		expect(importPresetJson("kein json").ok).toBe(false);
	});

	it("default-preset.json entspricht dem Vorlagen-Standard", () => {
		const file = JSON.parse(readFileSync(new URL("../../default-preset.json", import.meta.url), "utf8"));
		const expected = exportPreset(createDefaultConfig(), "EmDash template (default)");
		expect({ ...file, exportedAt: "" }).toEqual({ ...JSON.parse(JSON.stringify(expected)), exportedAt: "" });
	});
});

describe(".core (CoreFramework)", () => {
	it("Datei ist LZString-UTF16 und enthält ein vollständiges CF-Preset mit root 16", () => {
		const { file } = exportCoreFile(createDefaultConfig());
		const preset = JSON.parse(LZString.decompressFromUTF16(file)!);
		expect(preset.app_version).toBe("2.1.0");
		expect(preset.preferences.root_font_size).toBe(16);
		expect(preset.modulesData.FLUID_TYPOGRAPHY.groups[0].steps).toBe("xs,s,m,l,xl,2xl,3xl,4xl");
		expect(preset.modulesData.FLUID_SPACING.groups[0].baseScaleIndex).toBe(5);
		const primary = preset.modulesData.COLOR_SYSTEM.groups[0].colors[0];
		expect(primary.name).toBe("primary");
		expect(primary.shades).toHaveLength(4);
		expect(primary.shades[0].name).toBe("primary-d-1");
		expect(primary.isDarkMode).toBe(true);
	});

	it("Round-Trip: Farben, Abstufungen und Skalen bleiben gleich", () => {
		const c = createDefaultConfig();
		c.colors.push({ id: "akzent", label: "Akzent", slug: "akzent", group: "custom", light: "#ff0066", dark: "auto", shades: 3, tints: 2, transparencies: true });
		const { file } = exportCoreFile(c);
		const r = importCoreFile(file, createDefaultConfig(), CATALOG);
		expect(r.ok).toBe(true);
		if (!r.ok) return;
		expect(r.config.typography.scale).toEqual(c.typography.scale);
		expect(r.config.spacing.scale).toEqual(c.spacing.scale);
		for (const orig of c.colors) {
			const imported = r.config.colors.find((x) => x.slug === orig.slug)!;
			expect(imported, orig.slug).toBeTruthy();
			const a = resolveColor(orig);
			const b = resolveColor(imported);
			expect(b.base).toEqual(a.base);
			expect(b.shades).toEqual(a.shades);
			expect(b.tints).toEqual(a.tints);
			expect(b.transparencies.length).toBe(a.transparencies.length);
		}
		// Rollen über die Namen wiedergefunden
		const bySlug = (s: string) => r.config.colors.find((x) => x.slug === s)!.id;
		expect(r.config.roles.brand).toBe(bySlug("primary"));
		expect(r.config.roles.background).toBe(bySlug("background"));
	});

	it("importiert ein CF-Preset (HSLA, root 10, Zusatzdaten) und meldet Nicht-Abbildbares", () => {
		const cf = {
			name: "Kunde",
			app_version: "2.1.0",
			preferences: { root_font_size: 10, min_screen_width: 320, max_screen_width: 1400, is_rem: true },
			breakpoints: [[0, 1400], [0, 992]],
			styleSheetData: { typographyStyles: [{ id: "0", name: "Headings", cssObjects: [] }], layoutsStyles: [{ id: "1" }] },
			modulesData: {
				COLOR_SYSTEM: {
					groups: [
						{
							id: "g1",
							name: "Brand",
							colors: [
								{
									id: "01GXBWJFMN0FTV5W63KFVZYHHA",
									name: "primary",
									value: "hsla(238, 100%, 62%, 1)",
									format: "hsla",
									transparent: true,
									isShades: true,
									shadesNumber: 2,
									shades: [
										{ name: "primary-d-1", value: "hsla(240, 56%, 50%, 1)" },
										{ name: "primary-d-2", value: "hsla(240, 56%, 40%, 1)" },
									],
									isTints: false,
								},
								{ id: "x2", name: "Akzent Farbe", value: "var(--primary)", format: "raw" },
							],
						},
						{
							id: "g2",
							name: "Background",
							colors: [{ id: "bg1", name: "bg-body", value: "hsla(0, 0%, 90%, 1)", isDarkMode: true, darkValue: "hsla(0, 0%, 5%, 1)" }],
						},
					],
				},
				FLUID_TYPOGRAPHY: {
					groups: [
						{ id: "t1", name: "Typography", min: { fontSize: 16, scaleRatio: 1.2 }, max: { fontSize: 20, scaleRatio: 1.333 }, steps: "s,m,l,xl,2xl,3xl", namingConvention: "text", baseScaleIndex: 1 },
						{ id: "t2", name: "Display", min: { fontSize: 40, scaleRatio: 1.2 }, max: { fontSize: 60, scaleRatio: 1.2 }, steps: "m,l", namingConvention: "display", baseScaleIndex: 0 },
					],
				},
				FLUID_SPACING: { min: { size: 16, scaleRatio: 1.25 }, max: { size: 28, scaleRatio: 1.414 }, steps: "4xs,3xs,2xs,xs,s,m,l,xl,2xl,3xl,4xl", namingConvention: "space", baseScaleIndex: 5 },
				COMPONENTS: { components: [{ id: "btn" }] },
				FONTS: { fonts: [{ id: "f1", family: "Manrope" }, { id: "f2", family: "Comic Neue" }] },
			},
		};
		const file = LZString.compressToUTF16(JSON.stringify(cf));
		expect(decodeCoreFile(file)).toEqual(cf);
		const r = importCoreFile(file, createDefaultConfig(), CATALOG);
		expect(r.ok).toBe(true);
		if (!r.ok) return;
		const primary = r.config.colors.find((c) => c.slug === "primary")!;
		expect(primary.light).toMatch(/^#[0-9a-f]{6}$/);
		expect(primary.locked?.lightShades).toHaveLength(2);
		expect(primary.dark).toBe(primary.light);
		const bg = r.config.colors.find((c) => c.slug === "bg-body")!;
		expect(bg.dark).not.toBe(bg.light);
		expect(r.config.roles.background).toBe(bg.id);
		expect(r.config.roles.brand).toBe(primary.id);
		// Text-Rolle fehlt in der Datei → bisherige Farbe behalten
		expect(r.config.colors.some((c) => c.slug === "text")).toBe(true);
		expect(r.config.typography.scale.stepsBelow).toBe(1);
		expect(r.config.typography.scale.maxBase).toBe(20);
		expect(r.config.spacing.scale.maxBase).toBe(28);
		const all = [...r.report.skipped, ...r.report.notes].join("\n");
		expect(all).toContain("var()");
		expect(all).toContain("stylesheet groups");
		expect(all).toContain("components (COMPONENTS)");
		expect(all).toContain("more font size group");
		expect(all).toContain('"Manrope" is available in the catalog');
		expect(all).toContain('"Comic Neue" is not in the catalog');
		expect(all).toContain("root_font_size 10");
		expect(validateConfig(r.config).ok).toBe(true);
	});

	it("reservierte und doppelte Namen werden umbenannt", () => {
		const cf = {
			modulesData: {
				COLOR_SYSTEM: {
					groups: [
						{
							id: "g",
							name: "Custom",
							colors: [
								{ id: "a", name: "text-m", value: "#ff0000" },
								{ id: "b", name: "blue-10", value: "#0000ff" },
								{ id: "c", name: "Blau", value: "#0000aa" },
								{ id: "d", name: "blau", value: "#000099" },
							],
						},
					],
				},
			},
		};
		const r = importCoreFile(JSON.stringify(cf), createDefaultConfig());
		expect(r.ok).toBe(true);
		if (r.ok) expect(r.config.colors.map((c) => c.slug)).toEqual(expect.arrayContaining(["c-text-m-x", "c-blue-10-x", "blau", "blau-v2"]));
	});

	it("Export-Bericht nennt, was nur im JSON steckt", () => {
		expect(exportCorePreset(createDefaultConfig()).report.join(" ")).toContain("Only included in the JSON preset");
	});
});
