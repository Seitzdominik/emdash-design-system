import { describe, expect, it } from "vitest";
import { createDefaultConfig, TEMPLATE_COLOR_TOKENS } from "../../engine/defaults";
import type { FontAssets } from "../../engine/fonts";
import { generateCss } from "../../engine/generate-css";
import { emptyLogos, parseLogos, pickLogoRef } from "../../engine/logos";
import type { DesignSystemConfig } from "../../engine/schema";
import { CATALOG } from "../../fonts/catalog-data";
import { optionName } from "../../meta";
import { getLogo, getLogos, readDesignTokens } from "../index";
import { fontFaceCss, tokensFromConfig } from "../tokens";

const assets: FontAssets = {
	catalog: CATALOG,
	catalogUrls: {
		"inter/normal/latin": "/_astro/inter-latin.woff2",
		"inter/normal/latinExt": "/_astro/inter-latin-ext.woff2",
		"inter/italic/latin": "/_astro/inter-latin-italic.woff2",
		"manrope/normal/latin": "/_astro/manrope-latin.woff2",
	},
	uploads: [],
};

const T = TEMPLATE_COLOR_TOKENS;
const cfg = (fn: (c: DesignSystemConfig) => void) => {
	const c = createDefaultConfig();
	fn(c);
	return c;
};

/** Wert einer Variable aus dem erzeugten CSS (nur einfache Werte oder light-dark()). */
function cssVar(css: string, name: string): { light: string; dark: string } | null {
	const m = new RegExp(`${name}:([^;}]+)`).exec(css);
	if (!m) return null;
	const v = m[1]!.trim();
	const ld = /^light-dark\(([^,]+),\s*([^)]+)\)$/.exec(v);
	return ld ? { light: ld[1]!, dark: ld[2]! } : { light: v, dark: v };
}

describe("tokensFromConfig", () => {
	it("ohne Einstellungen: exakt die Vorlagenwerte", () => {
		const t = tokensFromConfig(null, assets);
		expect(t.saved).toBe(false);
		expect(t.primaryMode).toBe("light");
		expect(t.colors.light).toEqual({
			brand: T["--color-brand"][0],
			brandHover: T["--color-brand-hover"][0],
			onBrand: T["--color-on-brand"][0],
			text: T["--color-text"][0],
			textSecondary: T["--color-text-secondary"][0],
			muted: T["--color-muted"][0],
			border: T["--color-border"][0],
			surface: T["--color-surface"][0],
			bg: T["--color-bg"][0],
		});
		expect(t.colors.dark.bg).toBe(T["--color-bg"][1]);
		expect(t.colors.dark.onBrand).toBe(T["--color-on-brand"][1]);
		expect(t.typography.baseSize).toEqual({ base: 16, min: 16, max: 16 });
		expect(t.radius).toEqual({ base: 8, image: 12, card: 18, button: 999 });
		expect(t.fonts.body.family).toBe("Inter Variable");
		expect(t.fonts.heading.family).toBe("Inter Variable");
		// Vorlage = Inter, nur aufrechte Schnitte (italic: false)
		expect(t.fonts.body.files.map((f) => f.url).sort()).toEqual(["/_astro/inter-latin-ext.woff2", "/_astro/inter-latin.woff2"]);
		expect(t.status.error).toEqual({ light: "#b91c1c", dark: "#f87171" });
	});

	it("geänderte Markenfarbe: Werte wie im erzeugten CSS", () => {
		const c = cfg((x) => {
			x.colors.find((k) => k.id === "primary")!.light = "#0f5132";
			x.colors.find((k) => k.id === "primary")!.dark = "auto";
		});
		const t = tokensFromConfig(c, assets);
		const css = generateCss(c, { fonts: assets }).css;
		expect(cssVar(css, "--primary")).toEqual({ light: t.colors.light.brand, dark: t.colors.dark.brand });
		expect(cssVar(css, "--primary-hover")).toEqual({ light: t.colors.light.brandHover, dark: t.colors.dark.brandHover });
		expect(cssVar(css, "--on-primary")).toEqual({ light: t.colors.light.onBrand, dark: t.colors.dark.onBrand });
		expect(t.colors.light.brand).toBe("#0f5132");
		// übrige Rollen bleiben Vorlage
		expect(t.colors.light.text).toBe(T["--color-text"][0]);
	});

	it("nur dunkel: beide Einträge dunkel, primaryMode dark", () => {
		const t = tokensFromConfig(cfg((x) => (x.colorMode = "dark")), assets);
		expect(t.primaryMode).toBe("dark");
		expect(t.colors.light).toEqual(t.colors.dark);
		expect(t.colors.light.bg).toBe(T["--color-bg"][1]);
	});

	it("nur hell: beide Einträge hell", () => {
		const t = tokensFromConfig(cfg((x) => (x.colorMode = "light")), assets);
		expect(t.colors.dark).toEqual(t.colors.light);
		expect(t.colors.dark.bg).toBe(T["--color-bg"][0]);
	});

	it("muted-Rolle gesetzt: Palettenwert statt Vorlage", () => {
		const t = tokensFromConfig(cfg((x) => (x.roles.muted = "tertiary")), assets);
		expect(t.colors.light.muted).toBe("#6d28d9");
	});

	it("Schriften, Größe, Rundungen", () => {
		const c = cfg((x) => {
			x.typography.heading = { source: "catalog", family: "manrope", weights: [700], italic: false, fallback: "sans" };
			x.typography.body = { source: "system", family: "serif", weights: [400], italic: false, fallback: "serif" };
			x.typography.applyToTemplate = true;
			x.radii.card = "concentric";
			x.radii.image = 4;
			x.buttons.radius = 6;
		});
		const t = tokensFromConfig(c, assets, { origin: "https://example.com" });
		expect(t.fonts.heading.family).toBe("Manrope Variable");
		expect(t.fonts.heading.files[0]?.url).toBe("https://example.com/_astro/manrope-latin.woff2");
		expect(t.fonts.heading.files[0]?.format).toBe("woff2-variations");
		expect(t.fonts.body.files).toEqual([]);
		expect(t.fonts.body.stack).toMatch(/^ui-serif/);
		expect(t.typography.baseSize).toEqual({ base: 18, min: 16, max: 18 });
		expect(t.radius).toEqual({ base: 8, image: 4, card: 10, button: 6 });
		expect(fontFaceCss(t)).toContain('@font-face{font-family:"Manrope Variable"');
	});

	it("fehlende hochgeladene Schrift fällt auf die Vorlage zurück", () => {
		const t = tokensFromConfig(
			cfg((x) => (x.typography.body = { source: "upload", family: "Gone", weights: [400], italic: false, fallback: "sans" })),
			assets,
		);
		expect(t.fonts.body.family).toBe("Inter Variable");
	});
});

describe("Logos", () => {
	it("parseLogos: ungültig → leer", () => {
		expect(parseLogos(undefined)).toEqual(emptyLogos());
		expect(parseLogos({ dark: { mediaId: "x y" } })).toEqual(emptyLogos());
		expect(parseLogos({ dark: { mediaId: "01ABC" } })).toEqual({ dark: { mediaId: "01ABC" }, print: null });
	});

	it("pickLogoRef: Variante, sonst Hauptlogo, sonst null", () => {
		const main = { mediaId: "MAIN" };
		expect(pickLogoRef("print", main, { dark: null, print: { mediaId: "P" } })).toEqual({ ref: { mediaId: "P" }, variant: "print" });
		expect(pickLogoRef("dark", main, emptyLogos())).toEqual({ ref: main, variant: "default" });
		expect(pickLogoRef("dark", null, emptyLogos())).toBeNull();
	});
});

/** Minimaler Kysely-Ersatz: selectFrom().select().where(col, "in", values).execute() */
function fakeDb(tables: Record<string, Array<Record<string, unknown>>>) {
	return {
		selectFrom(table: string) {
			const rows = tables[table] ?? [];
			let filtered = rows;
			const q = {
				select: () => q,
				where: (col: string, _op: string, values: unknown[]) => {
					filtered = rows.filter((r) => values.includes(r[col]));
					return q;
				},
				execute: async () => filtered,
			};
			return q;
		},
	};
}

const media = (id: string, key: string, mime = "image/svg+xml", status = "ready") => ({
	id,
	filename: `${id}.svg`,
	mime_type: mime,
	storage_key: key,
	width: 200,
	height: 50,
	alt: `${id} alt`,
	status,
});

describe("readDesignTokens / getLogos mit Datenbank", () => {
	it("liest Konfiguration aus options", async () => {
		const c = cfg((x) => (x.colors.find((k) => k.id === "primary")!.light = "#123456"));
		const db = fakeDb({ options: [{ name: optionName("config"), value: JSON.stringify(c) }] });
		const t = await readDesignTokens(db);
		expect(t.saved).toBe(true);
		expect(t.colors.light.brand).toBe("#123456");
	});

	it("ungültige Konfiguration → Vorlage", async () => {
		const db = fakeDb({ options: [{ name: optionName("config"), value: JSON.stringify({ nope: true }) }] });
		expect((await readDesignTokens({ db })).saved).toBe(false);
	});

	it("Logos mit Rückfall und absoluten URLs", async () => {
		const db = fakeDb({
			options: [
				{ name: "site:logo", value: JSON.stringify({ mediaId: "MAIN", alt: "Firma" }) },
				{ name: optionName("logos"), value: JSON.stringify({ dark: { mediaId: "DARK" }, print: { mediaId: "GONE" } }) },
			],
			media: [media("MAIN", "main.svg"), media("DARK", "dark.svg")],
		});
		const logos = await getLogos(db, { origin: "https://example.com" });
		expect(logos.default).toMatchObject({ variant: "default", fallback: false, url: "https://example.com/_emdash/api/media/file/main.svg", alt: "Firma" });
		expect(logos.dark).toMatchObject({ variant: "dark", requested: "dark", fallback: false, mediaId: "DARK", alt: "DARK alt" });
		// Druck-Logo verweist auf gelöschte Datei → Hauptlogo
		expect(logos.print).toMatchObject({ variant: "default", requested: "print", fallback: true, mediaId: "MAIN" });
		expect(await getLogo("print", db)).toMatchObject({ url: "/_emdash/api/media/file/main.svg" });
	});

	it("kein Hauptlogo und keine Varianten → null; Nicht-Bild wird ignoriert", async () => {
		const db = fakeDb({
			options: [{ name: optionName("logos"), value: JSON.stringify({ print: { mediaId: "PDF" } }) }],
			media: [media("PDF", "doc.pdf", "application/pdf")],
		});
		expect(await getLogos(db)).toEqual({ default: null, dark: null, print: null });
	});
});
