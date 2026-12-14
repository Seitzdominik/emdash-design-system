/**
 * Aufgelöste Token-Werte für Orte ohne CSS-Variablen (PDF-Rechnungen, E-Mails).
 *
 * Reine Funktion ohne Datenbank: bekommt die gespeicherte Konfiguration (oder null = Vorlagen-Standard)
 * und liefert dieselben Werte, die die Website über tokens.css + generateCss() zeigt. Die Regeln hier
 * spiegeln generate-css.ts: Weicht eine Rolle nicht von der Vorlage ab, gilt der Vorlagenwert
 * (z. B. --color-brand-hover #404040 statt eines berechneten Hover-Werts).
 */
import { resolveColor, type ModeValue, type ResolvedColor } from "../engine/colors";
import { createDefaultConfig, RADIUS_PRESETS, TEMPLATE_COLOR_TOKENS } from "../engine/defaults";
import { SYSTEM_STACKS, type FontAssets } from "../engine/fonts";
import { buildScale, stepOrNearest } from "../engine/scales";
import type { CoreRole, DesignSystemConfig, FontChoice } from "../engine/schema";

export type Mode = "light" | "dark";

/** Farbrollen als Hex-Werte. In Klammern die CSS-Variable der Vorlage. */
export interface ColorRoles {
	/** Buttons, Links, Fokus (--color-brand) */
	brand: string;
	/** Hover der Markenfarbe (--color-brand-hover) */
	brandHover: string;
	/** Text auf der Markenfarbe (--color-on-brand) */
	onBrand: string;
	/** Fließtext (--color-text) */
	text: string;
	/** Zweitrangiger Text (--color-text-secondary) */
	textSecondary: string;
	/** Meta-Text, Beschriftungen (--color-muted) */
	muted: string;
	/** Linien, Rahmen (--color-border) */
	border: string;
	/** Karten, Eingabefelder (--color-surface) */
	surface: string;
	/** Seitenhintergrund (--color-bg) */
	bg: string;
}

export interface PaletteToken {
	slug: string;
	label: string;
	group: "brand" | "neutral" | "status" | "custom";
	light: string;
	dark: string;
}

export interface FontFile {
	/** Relativ (/_astro/…) oder absolut, wenn `origin` übergeben wurde */
	url: string;
	style: "normal" | "italic";
	/** CSS font-weight, z. B. "100 900" (variabel) oder "400" */
	weight: string;
	/** "woff2-variations" bei variablen Katalogschriften, sonst "woff2" */
	format: "woff2" | "woff2-variations";
	unicodeRange?: string;
}

export interface FontToken {
	/** Quelle der Auswahl; "template" wird als Inter aus dem Katalog aufgelöst */
	source: FontChoice["source"];
	/** Familienname für @font-face und font-family */
	family: string;
	/** Vollständiger font-family-Wert mit Ausweichschriften */
	stack: string;
	weights: number[];
	italic: boolean;
	/** WOFF2-Dateien (leer bei Systemschriften) */
	files: FontFile[];
}

export interface DesignTokens {
	/** false = keine gespeicherten Einstellungen, alle Werte sind die der Vorlage */
	saved: boolean;
	colorMode: DesignSystemConfig["colorMode"];
	/** Schema für Druck und E-Mail: "dark" nur bei colorMode "dark", sonst "light" */
	primaryMode: Mode;
	colors: Record<Mode, ColorRoles>;
	/** Statusfarben aus der Palette (falls vorhanden), z. B. für „bezahlt“ / „überfällig“ */
	status: Partial<Record<"success" | "warning" | "error" | "info", { light: string; dark: string }>>;
	palette: PaletteToken[];
	fonts: { heading: FontToken; body: FontToken };
	typography: {
		/** Fließtextgröße in px: min = kleiner Bildschirm, max = großer Bildschirm, base = max (für Druck) */
		baseSize: { base: number; min: number; max: number };
		headingWeight: number;
		lineHeightBody: number;
		lineHeightHeading: number;
		/** em, z. B. -0.02 */
		letterSpacingHeading: number;
	};
	/** Rundungen in px */
	radius: {
		/** Eingabefelder, Code (--radius, fest in der Vorlage) */
		base: number;
		/** Bilder (--radius-lg) */
		image: number;
		/** Karten (--radius-xl) */
		card: number;
		/** Buttons (999 = Pille) */
		button: number;
	};
	updatedAt: string | null;
}

export interface TokenOptions {
	/** z. B. "https://example.com": macht Schrift-URLs absolut (für PDF-Renderer und E-Mails) */
	origin?: string;
}

/** Vorlagenwerte aus tokens.css, die das Design System nicht einstellt. */
const TEMPLATE_RADIUS = 8;
const TEMPLATE_CARD_PADDING = 6;
const TEMPLATE_FONT_SIZE = 16;
const TEMPLATE_FONT = "inter";

const T = TEMPLATE_COLOR_TOKENS;
const tpl = (token: keyof typeof T, mode: Mode) => T[token][mode === "light" ? 0 : 1];

export function absoluteUrl(url: string, origin?: string): string {
	if (!origin) return url;
	try {
		return new URL(url, origin).href;
	} catch {
		return url;
	}
}

function fontToken(choice: FontChoice, assets: FontAssets, opts: TokenOptions): FontToken {
	const base = { source: choice.source, weights: [...choice.weights], italic: choice.italic };
	if (choice.source === "system") {
		return { ...base, family: SYSTEM_STACKS[choice.fallback].split(",")[0]!.trim(), stack: SYSTEM_STACKS[choice.fallback], files: [] };
	}
	if (choice.source === "upload") {
		const files = assets.uploads.filter((u) => u.family === choice.family);
		if (files.length) {
			return {
				...base,
				family: choice.family,
				stack: `"${choice.family}", ${SYSTEM_STACKS[choice.fallback]}`,
				files: files.map((u) => ({
					url: absoluteUrl(u.url, opts.origin),
					style: u.style,
					weight: Array.isArray(u.weight) ? `${u.weight[0]} ${u.weight[1]}` : String(u.weight),
					format: "woff2",
				})),
			};
		}
		// Hochgeladene Schrift fehlt: Website fällt auf die Vorlage zurück, hier ebenso.
		return fontToken({ ...choice, source: "template", family: "Inter" }, assets, opts);
	}
	const id = choice.source === "catalog" ? choice.family : TEMPLATE_FONT;
	const font = assets.catalog.find((f) => f.id === id);
	if (!font) return fontToken({ ...choice, source: "system" }, assets, opts);
	const wantItalic = choice.italic;
	return {
		...base,
		family: font.family,
		stack: `"${font.family}", ${SYSTEM_STACKS[font.category === "mono" ? "mono" : choice.source === "template" ? "sans" : choice.fallback]}`,
		files: font.files
			.filter((f) => f.style === "normal" || wantItalic)
			.flatMap((f) => {
				const url = assets.catalogUrls[`${font.id}/${f.style}/${f.subset}`];
				return url
					? [{ url: absoluteUrl(url, opts.origin), style: f.style, weight: `${font.weights[0]} ${font.weights[1]}`, format: "woff2-variations" as const, unicodeRange: f.range }]
					: [];
			}),
	};
}

export function tokensFromConfig(stored: DesignSystemConfig | null, assets: FontAssets, opts: TokenOptions = {}): DesignTokens {
	const config = stored ?? createDefaultConfig();
	const cm = config.colorMode;
	const resolved = new Map<string, ResolvedColor>(config.colors.map((c) => [c.id, resolveColor(c)]));
	const role = (r: CoreRole) => {
		const id = config.roles[r];
		return id ? resolved.get(id) : undefined;
	};
	const brand = role("brand")!;
	const brandSame = (m: Mode) => brand.base[m] === tpl("--color-brand", m);
	// generate-css vergleicht bei "both" beide Modi, sonst nur den aktiven
	const brandChanged = cm === "both" ? !brandSame("light") || !brandSame("dark") : !brandSame(cm);

	const pick = (c: ResolvedColor | undefined, token: keyof typeof T, m: Mode) => (c ? c.base[m] : tpl(token, m));
	const rolesFor = (m: Mode): ColorRoles => ({
		brand: brandChanged ? brand.base[m] : tpl("--color-brand", m),
		brandHover: brandChanged ? brand.hover[m] : tpl("--color-brand-hover", m),
		onBrand: brandChanged ? brand.on[m] : tpl("--color-on-brand", m),
		text: pick(role("text"), "--color-text", m),
		textSecondary: pick(role("textSecondary"), "--color-text-secondary", m),
		muted: pick(role("muted"), "--color-muted", m),
		border: pick(role("border"), "--color-border", m),
		surface: pick(role("surface"), "--color-surface", m),
		bg: pick(role("background"), "--color-bg", m),
	});
	// Bei nur einem Schema zeigt die Website immer dieses → beide Einträge gleich.
	const light = rolesFor(cm === "dark" ? "dark" : "light");
	const dark = rolesFor(cm === "light" ? "light" : "dark");

	const palette: PaletteToken[] = config.colors.map((c) => {
		const base: ModeValue = resolved.get(c.id)!.base;
		return { slug: c.slug, label: c.label, group: c.group, light: base.light, dark: base.dark };
	});
	const status: DesignTokens["status"] = {};
	for (const key of ["success", "warning", "error", "info"] as const) {
		const c = palette.find((p) => p.slug === key);
		if (c) status[key] = { light: c.light, dark: c.dark };
	}

	const ty = config.typography;
	const body = fontToken(ty.body, assets, opts);
	// Vorlage: --font-heading: var(--font-body)
	const heading = ty.heading.source === "template" ? { ...body, weights: [...ty.heading.weights] } : fontToken(ty.heading, assets, opts);
	const m = ty.applyToTemplate ? stepOrNearest(buildScale(ty.scale, "text"), "m") : null;
	const baseSize = m
		? { base: m.max, min: m.min, max: m.max }
		: { base: TEMPLATE_FONT_SIZE, min: TEMPLATE_FONT_SIZE, max: TEMPLATE_FONT_SIZE };

	const preset = (r: number | keyof typeof RADIUS_PRESETS) => (typeof r === "number" ? r : RADIUS_PRESETS[r]);
	const image = preset(config.radii.image);
	const card = config.radii.card === "concentric" ? image + TEMPLATE_CARD_PADDING : preset(config.radii.card);

	return {
		saved: stored !== null,
		colorMode: cm,
		primaryMode: cm === "dark" ? "dark" : "light",
		colors: { light, dark },
		status,
		palette,
		fonts: { heading, body },
		typography: {
			baseSize,
			headingWeight: ty.headingWeight,
			lineHeightBody: ty.lineHeightBody,
			lineHeightHeading: ty.lineHeightHeading,
			letterSpacingHeading: ty.letterSpacingHeading,
		},
		radius: {
			base: TEMPLATE_RADIUS,
			image,
			card,
			button: config.buttons.radius === "pill" ? 999 : config.buttons.radius,
		},
		updatedAt: stored ? stored.meta.updatedAt : null,
	};
}

/** @font-face-Regeln für Überschrift und Fließtext, z. B. für das HTML einer PDF-Rechnung. */
export function fontFaceCss(tokens: Pick<DesignTokens, "fonts">): string {
	let css = "";
	const done = new Set<string>();
	for (const font of [tokens.fonts.heading, tokens.fonts.body]) {
		for (const f of font.files) {
			const key = `${font.family}|${f.url}`;
			if (done.has(key)) continue;
			done.add(key);
			const safeUrl = f.url.replace(/["\\\n\r]/g, "");
			css += `@font-face{font-family:"${font.family}";font-style:${f.style};font-weight:${f.weight};font-display:swap;src:url("${safeUrl}") format("${f.format}")${f.unicodeRange ? `;unicode-range:${f.unicodeRange}` : ""}}`;
		}
	}
	return css;
}
