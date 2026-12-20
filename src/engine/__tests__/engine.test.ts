import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { contrastRatio, onColor } from "../contrast";
import { createDefaultConfig } from "../defaults";
import { assertSafeCss, UnsafeCssError } from "../escape";
import type { FontAssets } from "../fonts";
import { generateCss } from "../generate-css";
import { formatOklch, parseOklch } from "../oklch";
import { buildScale, stepNames } from "../scales";
import { rolesUsingColor, validateConfig, type DesignSystemConfig } from "../schema";

const fonts: FontAssets = {
	catalog: [
		{
			id: "lora",
			label: "Lora",
			family: "Lora Variable",
			category: "serif",
			weights: [400, 700],
			italic: true,
			fallback: { local: "Times New Roman", sizeAdjust: 115.2, ascent: 87, descent: 23.7, lineGap: 0 },
			files: [
				{ style: "normal", subset: "latin", range: "U+0000-00FF" },
				{ style: "italic", subset: "latin", range: "U+0000-00FF" },
			],
		},
	],
	catalogUrls: { "lora/normal/latin": "/_astro/lora-latin.woff2", "lora/italic/latin": "/_astro/lora-latin-italic.woff2" },
	uploads: [],
};

const cfg = (fn?: (c: DesignSystemConfig) => void) => {
	const c = createDefaultConfig();
	fn?.(c);
	return c;
};
const rootBlock = (css: string) => /:root\{([^}]*)\}/.exec(css)![1];

describe("Vorlagen-Standard", () => {
	it("ist gültig", () => {
		expect(validateConfig(createDefaultConfig()).ok).toBe(true);
	});

	it("überschreibt keine Vorlagen-Tokens und erzeugt keine Regeln", () => {
		const { css } = generateCss(cfg(), { fonts });
		expect(rootBlock(css)).not.toMatch(/--color-|--font-|--spacing-|--radius-|--leading|--tracking|--wide-width/);
		expect(css).not.toContain("@layer ds{");
		expect(css).not.toContain("@font-face");
	});

	it("gibt die CF-Variablen aus", () => {
		const { css } = generateCss(cfg(), { fonts });
		expect(css).toContain("--primary:light-dark(#171717, #fafafa)");
		expect(css).toMatch(/--primary-d-1:light-dark\(#[0-9a-f]{6}, #[0-9a-f]{6}\)/);
		expect(css).toContain("--primary-l-4:");
		expect(css).toMatch(/--primary-50:light-dark\(#17171780, #fafafa80\)/);
		expect(css).toContain("--text-m:clamp(1rem, calc(0.19vw + 0.96rem), 1.13rem)");
		expect(css).toContain("--space-s-m:");
		expect(css).toContain("--h1:var(--text-4xl)");
	});
});

describe("Frei erweiterbare Palette", () => {
	it("neue Farbe erscheint sofort als Variable inkl. On-Color", () => {
		const c = cfg((c) =>
			c.colors.push({
				id: "c1",
				label: "Akzent",
				slug: "akzent",
				group: "custom",
				light: "#ff0066",
				dark: "auto",
				shades: 2,
				tints: 0,
				transparencies: false,
			}),
		);
		expect(validateConfig(c).ok).toBe(true);
		const { css } = generateCss(c, { fonts });
		expect(css).toMatch(/--akzent:light-dark\(#ff0066, #[0-9a-f]{6}\)/);
		expect(css).toContain("--akzent-d-2:");
		expect(css).not.toContain("--akzent-l-1");
		expect(css).toMatch(/--on-akzent:/);
	});

	it("gelöschte Farbe kann nicht entfernt werden, solange eine Rolle sie nutzt", () => {
		const c = cfg((c) => (c.colors = c.colors.filter((x) => x.id !== "primary")));
		const r = validateConfig(c);
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.issues.map((i) => i.path)).toContain("roles.brand");
		expect(rolesUsingColor(createDefaultConfig(), "text")).toEqual(["text", "links.color", "links.hoverColor"]);
	});

	it("Rolle neu zuordnen → Vorlagen-Token zeigt auf die neue Farbe", () => {
		const c = cfg((c) => (c.roles.brand = "secondary"));
		const { css } = generateCss(c, { fonts });
		expect(css).toContain("--color-brand:var(--secondary)");
		expect(css).toContain("--color-brand-hover:var(--secondary-hover)");
		expect(css).toContain("--color-on-brand:var(--on-secondary)");
	});

	it("Slugs: eindeutig, nur a–z/0–9/-, keine reservierten", () => {
		const dup = cfg((c) => (c.colors[1].slug = "primary"));
		expect(validateConfig(dup).ok).toBe(false);
		const bad = cfg((c) => (c.colors[1].slug = "Not Valid"));
		expect(validateConfig(bad).ok).toBe(false);
		for (const slug of ["text-m", "space-2xl", "h2", "on-primary", "brand-hover", "blue-d-1"]) {
			expect(validateConfig(cfg((c) => (c.colors[1].slug = slug))).ok, slug).toBe(false);
		}
		expect(validateConfig(cfg((c) => (c.colors[1].slug = "text-muted"))).ok).toBe(true);
	});

	it("Präfix wird auf alle eigenen Variablen angewendet, nicht auf Vorlagen-Tokens", () => {
		const c = cfg((c) => {
			c.variablePrefix = "ds-";
			c.roles.brand = "secondary";
		});
		const { css } = generateCss(c, { fonts });
		expect(css).toContain("--ds-primary:");
		expect(css).toContain("--ds-text-m:");
		expect(css).toContain("--color-brand:var(--ds-secondary)");
		expect(css).not.toMatch(/[;{]--primary:/);
	});
});

describe("Kontrast", () => {
	it("WCAG-Verhältnis", () => {
		expect(contrastRatio("#000000", "#ffffff")).toBe(21);
		expect(contrastRatio("#767676", "#ffffff")).toBeGreaterThanOrEqual(4.5);
		expect(onColor("#171717")).toBe("#ffffff");
		expect(onColor("#fde047")).toBe("#0a0a0a");
	});

	it("warnt bei zu schwachem Text-Kontrast (hell und dunkel getrennt)", () => {
		const c = cfg((c) => (c.colors.find((x) => x.id === "text")!.light = "#cccccc"));
		const { contrast } = generateCss(c, { fonts });
		const failing = contrast.filter((x) => !x.ok).map((x) => `${x.label}/${x.mode}`);
		expect(failing).toContain("Text on background/light");
		expect(failing).not.toContain("Text on background/dark");
	});
});

describe("Skalen und Mapping", () => {
	it("Stufennamen wie CoreFramework", () => {
		expect(stepNames(2, 5)).toEqual(["xs", "s", "m", "l", "xl", "2xl", "3xl", "4xl"]);
		expect(stepNames(5, 5)).toEqual(["4xs", "3xs", "2xs", "xs", "s", "m", "l", "xl", "2xl", "3xl", "4xl"]);
	});

	it("fixSmallSteps macht kleine Stufen fließend", () => {
		const s = createDefaultConfig().typography.scale;
		const off = buildScale({ ...s, minRatio: 1.125, maxRatio: 1.333 }, "text")[0];
		const on = buildScale({ ...s, minRatio: 1.125, maxRatio: 1.333, fixSmallSteps: true }, "text")[0];
		expect(off.min).toBeGreaterThan(off.max);
		expect(on.min).toBeLessThan(on.max);
	});

	it("applyToTemplate mappt Schriftgrößen und Abstände auf die Vorlage", () => {
		const c = cfg((c) => {
			c.typography.applyToTemplate = true;
			c.spacing.applyToTemplate = true;
		});
		const { css } = generateCss(c, { fonts });
		expect(css).toContain("--font-size-base:var(--text-m)");
		expect(css).toContain("--font-size-display:var(--h1)");
		expect(css).toMatch(/--spacing-16:var\(--space-[0-9]*x?l\)/);
		expect(css).toContain(".section{padding-block:var(--section-space)}");
		expect(css).toContain("--section-space:var(--space-xl-2xl)");
	});
});

describe("Buttons, Links, Rundungen", () => {
	it("Button-Einstellungen erzeugen Regeln in @layer ds", () => {
		const c = cfg((c) => {
			c.buttons.radius = 4;
			c.buttons.uppercase = true;
			c.buttons.primaryStyle = "outline";
		});
		const { css } = generateCss(c, { fonts });
		expect(css).toContain("@layer ds{");
		expect(css).toContain("--btn-radius:4px");
		expect(css).toContain("--btn-transform:uppercase");
		expect(css).toContain(".btn:not(.btn--ghost){background:transparent");
		expect(css).toContain("html #cc-main{--cc-btn-border-radius:var(--btn-radius)}");
		expect(generateCss(cfg(), { fonts }).css).not.toContain("#cc-main");
	});

	it("Links nur für Fließtext", () => {
		const { css } = generateCss(cfg((c) => (c.links.underline = "hover")), { fonts });
		expect(css).toContain('.prose a:where(:not([class*="emdash"])){');
		expect(css).toContain("text-decoration-line:none");
	});

	it("Rundungen mappen auf --radius-lg/--radius-xl", () => {
		const { css } = generateCss(cfg((c) => ((c.radii.image = 0), (c.radii.card = "concentric"))), { fonts });
		expect(css).toContain("--radius-lg:0px");
		expect(css).toContain("--radius-xl:calc(var(--radius-lg) + var(--card-padding))");
	});

	it("--surface-padding folgt den Vorlagen-Abständen (24 px, unter 640 px 20 px)", () => {
		const tokens = readFileSync(fileURLToPath(new URL("../../admin/template/tokens.css", import.meta.url)), "utf8");
		expect(tokens).toContain("--surface-padding: var(--spacing-6);");
		expect(tokens).toMatch(/@media \(max-width: 639\.98px\) \{\s*:root \{\s*--surface-padding: var\(--spacing-5\);/);
		expect(tokens).toContain("--card-padding: 6px;");
		const { css } = generateCss(cfg((c) => (c.spacing.applyToTemplate = true)), { fonts });
		expect(css).toMatch(/--spacing-6:var\(--space-[0-9]*x?[sml]\)/);
		expect(css).toMatch(/--spacing-5:var\(--space-[0-9]*x?[sml]\)/);
	});
});

describe("Formulare", () => {
	it("nur auf Wunsch, mit Tokens und Button-Einstellungen", () => {
		expect(generateCss(cfg(), { fonts }).css).not.toContain(".ec-form");
		const { css } = generateCss(cfg((c) => ((c.output.formStyles = true), (c.buttons.radius = 4))), { fonts });
		expect(css).toContain(".ec-form-input,.ec-form select,.ec-form textarea{");
		expect(css).toContain("border-radius:var(--btn-radius)");
		expect(css).toContain("@media (max-width:640px){.ec-form-field--half{width:100%}}");
		expect(css).toContain("var(--error)");
	});

	it("ältere Konfiguration ohne formStyles bleibt gültig", () => {
		const c = cfg() as unknown as { output: Record<string, unknown> };
		delete c.output.formStyles;
		const r = validateConfig(c);
		expect(r.ok).toBe(true);
		if (r.ok) expect(r.config.output.formStyles).toBe(false);
	});
});

describe("Farbschema (nur hell / nur dunkel)", () => {
	it("Standard „both“: keine Festlegung, Umschalter bleibt", () => {
		const { css } = generateCss(cfg(), { fonts });
		expect(css).not.toContain("color-scheme");
		expect(css).not.toContain("theme-switcher");
	});

	it("nur dunkel: feste Dunkelwerte, Schema festgenagelt, Umschalter weg, Kontrast nur dunkel", () => {
		const r = generateCss(cfg((c) => (c.colorMode = "dark")), { fonts });
		expect(r.css).not.toContain("light-dark(");
		expect(r.css).toContain(":root,html:root.light,html:root.dark{color-scheme:dark}");
		expect(r.css).toContain("html .theme-switcher{display:none!important}");
		expect(rootBlock(r.css)).toContain("--color-bg:#0a0a0a");
		expect(r.contrast.length).toBeGreaterThan(0);
		expect(r.contrast.every((c) => c.mode === "dark")).toBe(true);
	});

	it("nur hell: helle Werte, Vorlagen-Tokens unverändert", () => {
		const r = generateCss(cfg((c) => (c.colorMode = "light")), { fonts });
		expect(r.css).not.toContain("light-dark(");
		expect(r.css).toContain("color-scheme:light");
		expect(rootBlock(r.css)).not.toContain("--color-bg");
		expect(r.contrast.every((c) => c.mode === "light")).toBe(true);
	});

	it("Vorschau-Scope bekommt nur color-scheme, ohne Seiten-Selektoren", () => {
		const { css } = generateCss(cfg((c) => (c.colorMode = "dark")), { fonts, scope: ".ds-preview" });
		expect(css).toContain(".ds-preview{color-scheme:dark}");
		expect(css).not.toContain("theme-switcher");
	});

	it("ältere Konfiguration ohne colorMode bleibt gültig", () => {
		const c = cfg() as unknown as Record<string, unknown>;
		delete c.colorMode;
		const r = validateConfig(c);
		expect(r.ok && r.config.colorMode).toBe("both");
	});
});

describe("Schriften", () => {
	it("@font-face nur für gewählte Schriften, Italic nur bei Bedarf, mit Fallback-Metriken", () => {
		const c = cfg((c) => (c.typography.body = { source: "catalog", family: "lora", weights: [400], italic: false, fallback: "serif" }));
		const r = generateCss(c, { fonts });
		expect(r.css).toContain('--font-body:"Lora Variable", "Lora Variable Fallback"');
		expect(r.css).toContain("src:url(/_astro/lora-latin.woff2)");
		expect(r.css).not.toContain("italic.woff2");
		expect(r.css).toContain("size-adjust:115.2%");
		expect(r.preloadUrl).toBe("/_astro/lora-latin.woff2");
	});
});

describe("Sicherheit / Escaping", () => {
	it("lehnt CSS-Ausbruchsversuche in allen Freitext-Feldern ab", () => {
		const evil = ["</style><script>alert(1)</script>", "red;}body{display:none", "x{", "url(https://evil)"];
		for (const e of evil) {
			const c = cfg((c) => {
				c.colors[0].slug = e;
			});
			expect(validateConfig(c).ok).toBe(false);
			const c2 = cfg((c) => (c.colors[0].light = e));
			expect(validateConfig(c2).ok).toBe(false);
			const c3 = cfg((c) => (c.typography.body = { ...c.typography.body, source: "upload", family: e }));
			expect(validateConfig(c3).ok).toBe(false);
		}
		const c4 = cfg((c) => (c.variablePrefix = "a;b-"));
		expect(validateConfig(c4).ok).toBe(false);
	});

	it("Labels landen nie im CSS", () => {
		const c = cfg((c) => (c.colors[0].label = "</style>"));
		expect(validateConfig(c).ok).toBe(true);
		expect(generateCss(c, { fonts }).css).not.toContain("</style>");
	});

	it("assertSafeCss blockiert gefährliche Konstrukte", () => {
		expect(() => assertSafeCss(":root{--a:1}</style>")).toThrow(UnsafeCssError);
		expect(() => assertSafeCss("@import url(/x.css);")).toThrow(UnsafeCssError);
		expect(() => assertSafeCss("a{b:url(https://evil.example/x)}")).toThrow(UnsafeCssError);
		expect(() => assertSafeCss("a{b:c")).toThrow(UnsafeCssError);
		expect(assertSafeCss("a{src:url(/_astro/x.woff2)}")).toBeTruthy();
	});
});

describe("OKLCH", () => {
	it("Round-Trip", () => {
		expect(parseOklch(formatOklch("#0f766e"))).toBe("#0f766e");
		expect(parseOklch("oklch(62% 0.19 255)")).toMatch(/^#[0-9a-f]{6}$/);
		expect(parseOklch("rgb(1,2,3)")).toBeNull();
	});
});
