/**
 * Erzeugt das komplette CSS des Design-Systems:
 *
 *   @layer base, ds;              ← ds liegt sicher über den Vorlagen-Stilen (@layer base)
 *   :root { …Variablen… }         ← unlayered: schlägt tokens.css
 *   @layer ds { …Regeln… }        ← Buttons, Links, Überschriften, Sektionen
 *   @font-face …                  ← nur gewählte Schriften
 *   .bg-primary … (optional)      ← CoreFramework-Utility-Klassen
 *
 * Vorlagen-Tokens werden nur überschrieben, wenn der Wert vom Vorlagen-Standard
 * abweicht. So sieht eine gespeicherte, unveränderte Konfiguration exakt aus wie die
 * Vorlage; neue Variablen (--primary, --text-m …) verändern nichts am Aussehen.
 */
import {
	CF_SPACING_CLASSES,
	CF_TYPOGRAPHY_CLASSES,
	colorUtilityClasses,
	scaleUtilityClasses,
} from "../vendor/core-framework/utilityClasses";
import { lightDark, mix, resolveColor, type ModeValue, type ResolvedColor } from "./colors";
import { check, type ContrastCheck } from "./contrast";
import { createDefaultConfig, RADIUS_PRESETS, TEMPLATE_COLOR_TOKENS } from "./defaults";
import { assertSafeCss, num } from "./escape";
import { bodyPreloadUrl, fontFaces, fontStack, type FontAssets } from "./fonts";
import { buildPairs, buildScale, nearestStepByPx, stepOrNearest, type ScaleStep } from "./scales";
import type { CoreRole, DesignSystemConfig } from "./schema";

export interface GenerateOptions {
	fonts: FontAssets;
	/** ":root" für die Website, z. B. ".ds-preview" für die Vorschau im Admin */
	scope?: string;
}

export interface GeneratedCss {
	css: string;
	preloadUrl: string | null;
	contrast: ContrastCheck[];
	/** alle erzeugten eigenen Variablen (für Anzeige im Admin) */
	variables: string[];
	typeScale: ScaleStep[];
	spaceScale: ScaleStep[];
}

const TEMPLATE_SPACING_PX: Record<string, number> = { 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64, 20: 80, 24: 96 };
const TEMPLATE_FONT_SIZES: Array<[string, string]> = [
	["xs", "xs"],
	["sm", "s"],
	["base", "m"],
	["lg", "l"],
	["xl", "xl"],
	["2xl", "2xl"],
	["3xl", "3xl"],
	["4xl", "4xl"],
	["5xl", "5xl"],
];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function generateCss(config: DesignSystemConfig, opts: GenerateOptions): GeneratedCss {
	const defaults = createDefaultConfig();
	const scope = opts.scope ?? ":root";
	const p = config.variablePrefix;
	const v = (name: string) => `--${p}${name}`;
	const ref = (name: string) => `var(--${p}${name})`;
	const cm = config.colorMode;
	/** Farbwert für CSS: beide Modi per light-dark(), bei nur einem Schema der feste Wert. */
	const cv = (m: ModeValue) => (cm === "both" ? lightDark(m) : m[cm]);
	/** Weicht der Wert vom Vorlagen-Token ab? (bei nur einem Schema zählt nur dieses) */
	const eqMode = (a: ModeValue, b: readonly [string, string]) =>
		cm === "both" ? a.light === b[0] && a.dark === b[1] : a[cm] === b[cm === "light" ? 0 : 1];
	const sel = (s: string) => (scope === ":root" ? s : s.split(",").map((x) => `${scope} ${x.trim()}`).join(","));

	const vars: Array<[string, string]> = [];
	const tpl: Array<[string, string]> = [];
	const rules: string[] = [];
	const own = (name: string, value: string) => vars.push([v(name), value]);
	const rule = (selector: string, decls: Record<string, string | undefined>) =>
		rules.push(`${sel(selector)}{${Object.entries(decls).filter((e): e is [string, string] => e[1] !== undefined).map(([k, val]) => `${k}:${val}`).join(";")}}`);

	// ── Farben ────────────────────────────────────────────────────────────────
	const resolved = new Map<string, ResolvedColor>();
	for (const color of config.colors) {
		const r = resolveColor(color);
		resolved.set(color.id, r);
		const s = color.slug;
		own(s, cv(r.base));
		for (const t of r.transparencies) own(`${s}-${t.variant}`, cv(t.value));
		r.shades.forEach((m, i) => own(`${s}-d-${i + 1}`, cv(m)));
		r.tints.forEach((m, i) => own(`${s}-l-${i + 1}`, cv(m)));
		own(`${s}-hover`, cv(r.hover));
		own(`on-${s}`, cv(r.on));
	}
	const role = (r: CoreRole) => {
		const id = config.roles[r];
		return id ? resolved.get(id) : undefined;
	};
	const T = TEMPLATE_COLOR_TOKENS;
	const brand = role("brand")!;
	const text = role("text")!;
	const textSecondary = role("textSecondary")!;
	const muted = role("muted");
	const bg = role("background")!;
	const surface = role("surface")!;
	const border = role("border")!;

	const brandChanged = !eqMode(brand.base, T["--color-brand"]);
	if (brandChanged) {
		tpl.push(["--color-brand", ref(brand.color.slug)]);
		tpl.push(["--color-brand-hover", ref(`${brand.color.slug}-hover`)]);
		tpl.push(["--color-on-brand", ref(`on-${brand.color.slug}`)]);
	}
	const direct: Array<[string, ResolvedColor | undefined]> = [
		["--color-text", text],
		["--color-text-secondary", textSecondary],
		["--color-muted", muted],
		["--color-bg", bg],
		["--color-surface", surface],
		["--color-border", border],
	];
	for (const [token, c] of direct) {
		if (c && !eqMode(c.base, T[token as keyof typeof T])) tpl.push([token, ref(c.color.slug)]);
	}
	const textChanged = !eqMode(text.base, T["--color-text"]);
	const surfaceChanged = !eqMode(surface.base, T["--color-surface"]);
	const borderChanged = !eqMode(border.base, T["--color-border"]);
	const derive = (fn: (mode: "light" | "dark") => string): string => cv({ light: fn("light"), dark: fn("dark") });
	if (textChanged || surfaceChanged) {
		tpl.push(["--color-fill", derive((m) => mix(text.base[m], surface.base[m], 0.055))]);
		tpl.push(["--color-fill-strong", derive((m) => mix(text.base[m], surface.base[m], 0.095))]);
	}
	if (borderChanged || surfaceChanged || textChanged) {
		tpl.push(["--color-border-subtle", derive((m) => mix(border.base[m], surface.base[m], 0.55))]);
		tpl.push(["--color-border-strong", derive((m) => mix(text.base[m], border.base[m], 0.09))]);
	}

	if (cm === "dark") {
		// Nur dunkel: unveränderte Vorlagen-Tokens fest auf den Dunkelwert setzen. Sonst zeigten
		// Browser ohne light-dark() (Fallback in tokens.css) die helle Variante.
		const set = new Set(tpl.map(([k]) => k));
		for (const [token, [, dark]] of Object.entries(T)) if (!set.has(token)) tpl.push([token, dark]);
	}

	// ── Schriften ─────────────────────────────────────────────────────────────
	const ty = config.typography;
	const bodyStack = fontStack(ty.body, opts.fonts);
	const headingStack = fontStack(ty.heading, opts.fonts);
	if (bodyStack) tpl.push(["--font-body", bodyStack]);
	if (headingStack) tpl.push(["--font-heading", headingStack]);
	if (ty.headingWeight !== 600) tpl.push(["--font-weight-heading", num(ty.headingWeight)]);
	if (ty.displayWeight !== 600) tpl.push(["--font-weight-display", num(ty.displayWeight)]);
	if (ty.lineHeightHeading !== 1.1) tpl.push(["--leading-tight", num(ty.lineHeightHeading)]);
	if (ty.lineHeightBody !== 1.5) tpl.push(["--leading-normal", num(ty.lineHeightBody)]);
	if (ty.letterSpacingHeading !== -0.02) {
		tpl.push(["--tracking-snug", `${num(ty.letterSpacingHeading)}em`]);
		tpl.push(["--tracking-tight", `${num(ty.letterSpacingHeading * 1.75)}em`]);
	}

	// ── Schriftgrößen (fließend) ──────────────────────────────────────────────
	const typeScale = buildScale(ty.scale, "text");
	for (const s of typeScale) own(s.name, s.value);
	const headings = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;
	for (const h of headings) own(h, ref(stepOrNearest(typeScale, ty.headingMap[h]).name));
	if (ty.applyToTemplate) {
		for (const [token, step] of TEMPLATE_FONT_SIZES) {
			tpl.push([`--font-size-${token}`, ref(stepOrNearest(typeScale, step).name)]);
		}
		tpl.push(["--font-size-display", ref("h1")]);
		for (const h of headings) rule(`.prose ${h}`, { "font-size": ref(h) });
	}

	// ── Abstände (fließend) ───────────────────────────────────────────────────
	const sp = config.spacing;
	const spaceScale = buildScale(sp.scale, "space");
	for (const s of spaceScale) own(s.name, s.value);
	const pairList = [...sp.pairs];
	if (sp.sectionSpace.includes("-")) {
		const [a, b] = sp.sectionSpace.split("-");
		if (!pairList.some(([x, y]) => x === a && y === b)) pairList.push([a, b]);
	}
	const pairs = buildPairs(sp.scale, spaceScale, pairList);
	for (const s of pairs) own(s.name, s.value);
	if (sp.containerWidth !== 1200) tpl.push(["--wide-width", `${num(sp.containerWidth)}px`]);
	if (sp.applyToTemplate) {
		for (const [n, px] of Object.entries(TEMPLATE_SPACING_PX)) {
			tpl.push([`--spacing-${n}`, ref(nearestStepByPx(spaceScale, px).name)]);
		}
		tpl.push(["--frame-padding", ref(stepOrNearest(spaceScale, sp.pagePadding).name)]);
		const section = pairs.find((x) => x.step === sp.sectionSpace) ?? stepOrNearest(spaceScale, sp.sectionSpace);
		own("section-space", ref(section.name));
		rule(".section", { "padding-block": ref("section-space") });
	}

	// ── Rundungen ─────────────────────────────────────────────────────────────
	const radius = (r: number | keyof typeof RADIUS_PRESETS) => `${num(typeof r === "number" ? r : RADIUS_PRESETS[r])}px`;
	if (!same(config.radii.image, defaults.radii.image)) tpl.push(["--radius-lg", radius(config.radii.image)]);
	if (!same(config.radii.card, defaults.radii.card)) {
		tpl.push([
			"--radius-xl",
			config.radii.card === "concentric" ? "calc(var(--radius-lg) + var(--card-padding))" : radius(config.radii.card),
		]);
	}

	// ── Buttons ───────────────────────────────────────────────────────────────
	const b = config.buttons;
	if (!same(b, defaults.buttons)) {
		const len = (x: number | string) => (typeof x === "number" ? `${num(x)}px` : ref(stepOrNearest(spaceScale, x).name));
		own("btn-radius", b.radius === "pill" ? "999px" : `${num(b.radius)}px`);
		own("btn-py", len(b.paddingY));
		own("btn-px", len(b.paddingX));
		own("btn-weight", num(b.fontWeight));
		own("btn-transform", b.uppercase ? "uppercase" : "none");
		own("btn-tracking", `${num(b.letterSpacing)}em`);
		rule(".btn", {
			"border-radius": ref("btn-radius"),
			"font-weight": ref("btn-weight"),
			"text-transform": ref("btn-transform"),
			"letter-spacing": ref("btn-tracking"),
		});
		rule(".btn:not(.btn--sm)", { padding: `${ref("btn-py")} ${ref("btn-px")}` });

		const primary =
			b.primaryStyle === "filled"
				? { background: "var(--color-brand)", color: "var(--color-on-brand)", "box-shadow": "none" }
				: { background: "transparent", color: "var(--color-brand)", "box-shadow": "inset 0 0 0 1.5px var(--color-brand)" };
		const primaryHover =
			b.primaryStyle === "filled"
				? { background: "var(--color-brand-hover)" }
				: { background: "var(--color-brand)", color: "var(--color-on-brand)" };
		const ghost =
			b.secondaryStyle === "outline"
				? {
						background: "var(--color-surface)",
						color: "var(--color-text)",
						"box-shadow": "inset 0 0 0 1px var(--color-border), var(--shadow-sm)",
					}
				: { background: "var(--color-fill)", color: "var(--color-text)", "box-shadow": "none" };
		const ghostHover =
			b.secondaryStyle === "outline"
				? { background: "var(--color-surface)", "box-shadow": "inset 0 0 0 1px var(--color-border-strong), var(--shadow-sm)" }
				: { background: "var(--color-fill-strong)" };

		rule(".btn:not(.btn--ghost)", primary);
		rule(".btn--ghost", ghost);
		if (b.hover === "color") {
			rule(".btn:not(.btn--ghost):hover", primaryHover);
			rule(".btn--ghost:hover", ghostHover);
		} else {
			rule(".btn:not(.btn--ghost):hover", primary);
			rule(".btn--ghost:hover", ghost);
		}
		if (b.hover === "lift") {
			rule(".btn", { transition: "translate var(--transition-fast), box-shadow var(--transition-fast)" });
			rule(".btn:hover", { translate: "0 -2px" });
		}
		if (b.hover === "none") rule(".btn:active", { scale: "none" });
	}

	// ── Formulare (Forms-Plugin) ──────────────────────────────────────────────
	// Die Vorlage bindet forms.css nicht ein; auf Wunsch bekommen .ec-form-Elemente
	// Felder und Buttons im Stil der Vorlage – alles über Tokens, folgt also Farben,
	// Rundungen und Button-Einstellungen.
	if (config.output.formStyles) {
		const customBtn = !same(b, defaults.buttons);
		const btnRadius = customBtn ? ref("btn-radius") : "var(--radius-full)";
		const btnPad = customBtn ? `${ref("btn-py")} ${ref("btn-px")}` : "var(--spacing-2) var(--spacing-5)";
		const btnBase = {
			"border-radius": btnRadius,
			padding: btnPad,
			"min-height": "2.5rem",
			font: "inherit",
			"font-size": "var(--font-size-sm)",
			"font-weight": customBtn ? ref("btn-weight") : "500",
			"text-transform": customBtn ? ref("btn-transform") : "none",
			"letter-spacing": customBtn ? ref("btn-tracking") : "normal",
			"line-height": "1",
			cursor: "pointer",
			transition: "background-color var(--transition-fast), color var(--transition-fast), box-shadow var(--transition-fast)",
		};
		const statusColor = (slug: string, fallback: string) => {
			const c = config.colors.find((x) => x.slug === slug);
			return c ? ref(c.slug) : fallback;
		};
		const errorColor = statusColor("error", "var(--color-text)");
		const successColor = statusColor("success", "var(--color-text)");
		rule(".ec-form", { display: "flex", "flex-direction": "column", gap: "var(--spacing-5)" });
		rule(".ec-form-page", { display: "flex", "flex-wrap": "wrap", gap: "var(--spacing-5)", border: "0", margin: "0", padding: "0", "min-width": "0" });
		rule(".ec-form-page-title", { width: "100%", "font-family": "var(--font-heading)", "font-size": "var(--font-size-lg)", "font-weight": "var(--font-weight-heading)", padding: "0" });
		rule(".ec-form-field", { display: "flex", "flex-direction": "column", gap: "var(--spacing-2)", width: "100%" });
		rule(".ec-form-field--half", { width: "calc(50% - var(--spacing-5) / 2)" });
		rules.push(`@media (max-width:640px){${sel(".ec-form-field--half")}{width:100%}}`);
		rule(".ec-form-label", { "font-size": "var(--font-size-sm)", "font-weight": "500", color: "var(--color-text)" });
		rule(".ec-form-required", { color: errorColor, "margin-inline-start": "0.125rem" });
		rule(".ec-form-input,.ec-form select,.ec-form textarea", {
			"box-sizing": "border-box",
			width: "100%",
			font: "inherit",
			color: "var(--color-text)",
			background: "var(--color-surface)",
			border: "1px solid var(--color-border-strong)",
			"border-radius": "var(--radius)",
			padding: "var(--spacing-2) var(--spacing-3)",
			transition: "border-color var(--transition-fast), box-shadow var(--transition-fast)",
		});
		rule(".ec-form-input:hover,.ec-form select:hover,.ec-form textarea:hover", { "border-color": "var(--color-muted)" });
		rule(".ec-form-input:focus-visible,.ec-form select:focus-visible,.ec-form textarea:focus-visible", {
			outline: "none",
			"border-color": "var(--color-brand)",
			"box-shadow": "0 0 0 3px var(--color-brand-ring)",
		});
		rule(".ec-form textarea", { "min-height": "7rem", resize: "vertical" });
		rule(".ec-form-help", { "font-size": "var(--font-size-xs)", color: "var(--color-muted)" });
		rule(".ec-form-error", { "font-size": "var(--font-size-xs)", color: errorColor });
		rule(".ec-form-error:empty,.ec-form-status:empty", { display: "none" });
		rule(".ec-form-radio-group,.ec-form-checkbox-group", { display: "flex", "flex-direction": "column", gap: "var(--spacing-2)", border: "0", margin: "0", padding: "0" });
		rule(".ec-form-radio-label,.ec-form-checkbox-label", { display: "flex", "align-items": "center", gap: "var(--spacing-2)", "font-size": "var(--font-size-sm)", cursor: "pointer" });
		rule(".ec-form input[type=checkbox],.ec-form input[type=radio]", { "accent-color": "var(--color-brand)" });
		rule(".ec-form-nav", { display: "flex", "flex-wrap": "wrap", gap: "var(--spacing-3)", "align-items": "center" });
		const filled = b.primaryStyle === "filled";
		rule(".ec-form-submit,.ec-form-next", {
			...btnBase,
			border: "0",
			background: filled ? "var(--color-brand)" : "transparent",
			color: filled ? "var(--color-on-brand)" : "var(--color-brand)",
			"box-shadow": filled ? "none" : "inset 0 0 0 1.5px var(--color-brand)",
		});
		rule(".ec-form-submit:hover,.ec-form-next:hover", filled ? { background: "var(--color-brand-hover)" } : { background: "var(--color-brand)", color: "var(--color-on-brand)" });
		rule(".ec-form-submit:disabled", { opacity: "0.6", cursor: "not-allowed" });
		rule(".ec-form-prev", { ...btnBase, border: "0", background: "var(--color-surface)", color: "var(--color-text)", "box-shadow": "inset 0 0 0 1px var(--color-border), var(--shadow-sm)" });
		rule(".ec-form-progress", { "font-size": "var(--font-size-sm)", color: "var(--color-muted)" });
		rule(".ec-form-status", { padding: "var(--spacing-3) var(--spacing-4)", "border-radius": "var(--radius)", "font-size": "var(--font-size-sm)", border: "1px solid var(--color-border)" });
		rule(".ec-form-status--success", { color: successColor, "border-color": `color-mix(in srgb, ${successColor} 40%, transparent)`, background: `color-mix(in srgb, ${successColor} 8%, var(--color-surface))` });
		rule(".ec-form-status--error", { color: errorColor, "border-color": `color-mix(in srgb, ${errorColor} 40%, transparent)`, background: `color-mix(in srgb, ${errorColor} 8%, var(--color-surface))` });
	}

	// ── Links (nur Fließtext) ─────────────────────────────────────────────────
	const l = config.links;
	if (!same(l, defaults.links)) {
		const link = '.prose a:where(:not([class*="emdash"]))';
		const linkColor = resolved.get(l.color);
		const hoverColor = resolved.get(l.hoverColor);
		rule(link, {
			color: linkColor ? ref(linkColor.color.slug) : "var(--color-text)",
			"text-decoration-line": l.underline === "always" ? "underline" : "none",
			"text-decoration-thickness": `${num(l.thickness)}px`,
			"text-underline-offset": `${num(l.offset)}em`,
		});
		rule(`${link}:hover`, {
			color: hoverColor ? ref(hoverColor.color.slug) : "var(--color-text)",
			"text-decoration-line": l.underline === "never" ? "none" : "underline",
			"text-decoration-color": "currentColor",
		});
	}

	// ── Zusammensetzen ────────────────────────────────────────────────────────
	const decl = (list: Array<[string, string]>) => list.map(([k, val]) => `${k}:${val}`).join(";");
	let css = `@layer base,ds;${scope}{${decl(vars)}${tpl.length ? `;${decl(tpl)}` : ""}}`;
	if (cm !== "both") {
		// Nur ein Farbschema: color-scheme festnageln (auch gegen html.light/.dark aus dem
		// Footer-Umschalter bzw. Cookie) und den Umschalter ausblenden.
		css +=
			scope === ":root"
				? `:root,html:root.light,html:root.dark{color-scheme:${cm}}html .theme-switcher{display:none!important}`
				: `${scope}{color-scheme:${cm}}`;
	}
	if (rules.length) css += `@layer ds{${rules.join("")}}`;
	// Cookie-Banner (vanilla-cookieconsent): Die Vorlage setzt --cc-btn-border-radius
	// unlayered auf #cc-main; „html #cc-main“ ist spezifischer. Farben folgen ohnehin den Tokens.
	if (scope === ":root" && !same(config.buttons, defaults.buttons)) css += `html #cc-main{--cc-btn-border-radius:${ref("btn-radius")}}`;
	if (scope === ":root") css += fontFaces([ty.body, ty.heading], opts.fonts);

	if (config.output.utilityClasses && scope === ":root") {
		let util = "";
		for (const color of config.colors) {
			const r = resolved.get(color.id)!;
			const names = [
				color.slug,
				...r.transparencies.map((t) => `${color.slug}-${t.variant}`),
				...r.shades.map((_, i) => `${color.slug}-d-${i + 1}`),
				...r.tints.map((_, i) => `${color.slug}-l-${i + 1}`),
			];
			util += colorUtilityClasses(names, ["bg", "text", "border"], ref);
		}
		util += scaleUtilityClasses(CF_TYPOGRAPHY_CLASSES, typeScale.map((s) => ({ step: s.step, variable: s.name })), ref);
		util += scaleUtilityClasses(CF_SPACING_CLASSES, spaceScale.map((s) => ({ step: s.step, variable: s.name })), ref);
		css += util;
	}

	return {
		css: assertSafeCss(css),
		preloadUrl: scope === ":root" ? bodyPreloadUrl(ty.body, opts.fonts) : null,
		contrast: contrastChecks(config, resolved).filter((c) => cm === "both" || c.mode === cm),
		variables: vars.map(([k]) => k),
		typeScale,
		spaceScale,
	};
}

/** Sinnvolle Paare je Modus (WCAG 2.2 AA). */
export function contrastChecks(config: DesignSystemConfig, resolved: Map<string, ResolvedColor>): ContrastCheck[] {
	const out: ContrastCheck[] = [];
	const get = (id: string | null) => (id ? resolved.get(id) : undefined);
	const bg = get(config.roles.background);
	const surface = get(config.roles.surface);
	const text = get(config.roles.text);
	const textSecondary = get(config.roles.textSecondary);
	const muted = get(config.roles.muted);
	const brand = get(config.roles.brand);
	const link = get(config.links.color);
	if (!bg || !surface || !text || !textSecondary || !brand) return out;

	for (const [mode, key] of [
		["light", "light"],
		["dark", "dark"],
	] as const) {
		out.push(check("Text on background", mode, text.base[key], bg.base[key], 4.5));
		out.push(check("Text on surface", mode, text.base[key], surface.base[key], 4.5));
		out.push(check("Secondary text on background", mode, textSecondary.base[key], bg.base[key], 4.5));
		if (muted) out.push(check("Muted text on background", mode, muted.base[key], bg.base[key], 4.5));
		if (link) out.push(check("Link on background", mode, link.base[key], bg.base[key], 4.5));
		out.push(check("Button text on primary button", mode, brand.on[key], brand.base[key], 4.5));
		out.push(check("Primary color as UI element on background", mode, brand.base[key], bg.base[key], 3));
		for (const c of config.colors) {
			if (c.id === brand.color.id || (c.group !== "brand" && c.group !== "status")) continue;
			const r = resolved.get(c.id)!;
			out.push(check(`Text on "${c.label}" (--on-${c.slug})`, mode, r.on[key], r.base[key], 4.5));
		}
	}
	return out;
}
