/**
 * @font-face-Regeln und Schrift-Stacks. Nur WOFF2, nur die gewählten Schriften,
 * font-display: swap, Fallback mit size-adjust gegen Layout-Shift.
 */
import type { CatalogFont } from "../fonts/catalog-data";
import type { FontChoice } from "./schema";

export interface UploadedFont {
	id: string;
	family: string;
	/** fester Wert oder Bereich bei variablen Schriften */
	weight: number | [number, number];
	style: "normal" | "italic";
	url: string;
	size: number;
	createdAt: string;
}

export interface FontAssets {
	catalog: CatalogFont[];
	/** Schlüssel "<id>/<normal|italic>/<latin|latinExt>" → URL */
	catalogUrls: Record<string, string>;
	uploads: UploadedFont[];
}

export const SYSTEM_STACKS = {
	sans: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
	serif: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
	mono: 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
} as const;

const quote = (family: string) => `"${family}"`;

/** CSS-Wert für --font-body / --font-heading oder null (= Vorlage behalten). */
export function fontStack(choice: FontChoice, assets: FontAssets): string | null {
	switch (choice.source) {
		case "template":
			return null;
		case "system":
			return SYSTEM_STACKS[choice.fallback];
		case "catalog": {
			const font = assets.catalog.find((f) => f.id === choice.family);
			if (!font) return null;
			return `${quote(font.family)}, ${quote(`${font.family} Fallback`)}, ${SYSTEM_STACKS[choice.fallback]}`;
		}
		case "upload": {
			if (!assets.uploads.some((u) => u.family === choice.family)) return null;
			return `${quote(choice.family)}, ${SYSTEM_STACKS[choice.fallback]}`;
		}
	}
}

/** @font-face nur für die gewählten Schriften (doppelte Auswahl wird zusammengefasst). */
export function fontFaces(choices: FontChoice[], assets: FontAssets): string {
	let css = "";
	const done = new Set<string>();
	for (const choice of choices) {
		const key = `${choice.source}:${choice.family}`;
		if (done.has(key)) continue;
		done.add(key);
		if (choice.source === "catalog") {
			const font = assets.catalog.find((f) => f.id === choice.family);
			if (!font) continue;
			const italicWanted = choices.some((c) => c.source === "catalog" && c.family === choice.family && c.italic);
			for (const file of font.files) {
				if (file.style === "italic" && !italicWanted) continue;
				const url = assets.catalogUrls[`${font.id}/${file.style}/${file.subset}`];
				if (!url) continue;
				css += `@font-face{font-family:${quote(font.family)};font-style:${file.style};font-display:swap;font-weight:${font.weights[0]} ${font.weights[1]};src:url(${url}) format("woff2-variations");unicode-range:${file.range}}`;
			}
			const fb = font.fallback;
			css += `@font-face{font-family:${quote(`${font.family} Fallback`)};src:local(${quote(fb.local)});size-adjust:${fb.sizeAdjust}%;ascent-override:${fb.ascent}%;descent-override:${fb.descent}%;line-gap-override:${fb.lineGap}%}`;
		} else if (choice.source === "upload") {
			for (const u of assets.uploads.filter((x) => x.family === choice.family)) {
				const weight = Array.isArray(u.weight) ? `${u.weight[0]} ${u.weight[1]}` : String(u.weight);
				css += `@font-face{font-family:${quote(u.family)};font-style:${u.style};font-display:swap;font-weight:${weight};src:url(${u.url}) format("woff2")}`;
			}
		}
	}
	return css;
}

/** URL der Fließtext-Schrift (latin, normal) für <link rel="preload">. */
export function bodyPreloadUrl(body: FontChoice, assets: FontAssets): string | null {
	if (body.source === "catalog") return assets.catalogUrls[`${body.family}/normal/latin`] ?? null;
	if (body.source === "upload") {
		const files = assets.uploads.filter((u) => u.family === body.family && u.style === "normal");
		const best =
			files.find((u) => (Array.isArray(u.weight) ? u.weight[0] <= 400 && u.weight[1] >= 400 : u.weight === 400)) ?? files[0];
		return best?.url ?? null;
	}
	return null;
}
