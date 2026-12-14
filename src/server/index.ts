/**
 * emdash-design-system/server: Design-Werte und Logos serverseitig lesen, ohne Astro und ohne CSS-Variablen.
 * Gedacht für PDF-Rechnungen, E-Mails, Webhooks und Cron in anderen Plugins (z. B. emdash-commerce).
 *
 *   import { readDesignTokens, getLogo, fontFaceCss } from "emdash-design-system/server";
 *
 *   const tokens = await readDesignTokens();                     // Anfrage-Kontext (getDb)
 *   const tokens = await readDesignTokens(db, { origin });       // eigenes Kysely-Objekt, absolute URLs
 *   const logo = await getLogo("print", undefined, { origin });  // Druck-Logo, sonst Hauptlogo, sonst null
 *
 * Eine Datenbankabfrage für die Einstellungen (+ eine für Medien bei Logos). Nichts wird geschrieben.
 */
import { fontAssets } from "../fonts/catalog";
import type { UploadedFont } from "../engine/fonts";
import { LOGO_MIME_RE, LOGO_VARIANTS, parseLogos, pickLogoRef, type LogoSettings, type LogoVariant, type MediaRef } from "../engine/logos";
import { validateConfig, type DesignSystemConfig } from "../engine/schema";
import { KV_KEYS, optionName } from "../meta";
import { mediaFileUrl, readMedia, readOptions, resolveDb, type DbLike, type DbSource } from "./db";
import { absoluteUrl, tokensFromConfig, type DesignTokens, type TokenOptions } from "./tokens";

export { fontFaceCss, tokensFromConfig } from "./tokens";
export type { ColorRoles, DesignTokens, FontFile, FontToken, Mode, PaletteToken, TokenOptions } from "./tokens";
export type { DbLike, DbSource } from "./db";
export { LOGO_VARIANTS } from "../engine/logos";
export type { LogoSettings, LogoVariant, MediaRef } from "../engine/logos";

const SITE_LOGO = "site:logo";

interface StoredState {
	config: DesignSystemConfig | null;
	uploads: UploadedFont[];
	logos: LogoSettings;
	mainLogo: MediaRef | null;
}

async function readState(db: DbLike): Promise<StoredState> {
	const names = [optionName(KV_KEYS.config), optionName(KV_KEYS.fonts), optionName(KV_KEYS.logos), SITE_LOGO];
	const opts = await readOptions(db, names);
	const rawConfig = opts.get(names[0]!);
	const parsed = rawConfig === undefined ? null : validateConfig(rawConfig);
	const uploads = opts.get(names[1]!);
	const main = opts.get(SITE_LOGO) as MediaRef | undefined;
	return {
		config: parsed?.ok ? parsed.config : null,
		uploads: Array.isArray(uploads) ? (uploads as UploadedFont[]) : [],
		logos: parseLogos(opts.get(names[2]!)),
		mainLogo: main && typeof main.mediaId === "string" ? main : null,
	};
}

/**
 * Aufgelöste Design-Werte (Farbrollen hell/dunkel, Schriften mit WOFF2-URLs, Basisgröße, Rundungen).
 * Ohne gespeicherte Einstellungen: Werte der Vorlage (`saved: false`).
 */
export async function readDesignTokens(source?: DbSource, opts: TokenOptions = {}): Promise<DesignTokens> {
	const state = await readState(await resolveDb(source));
	return tokensFromConfig(state.config, fontAssets(state.uploads), opts);
}

export interface LogoAsset {
	/** Variante, die tatsächlich geliefert wird */
	variant: LogoVariant;
	/** Angefragte Variante */
	requested: LogoVariant;
	/** true, wenn auf das Hauptlogo zurückgefallen wurde */
	fallback: boolean;
	mediaId: string;
	/** /_emdash/api/media/file/<key> bzw. absolut, wenn `origin` übergeben wurde */
	url: string;
	alt: string;
	contentType: string;
	width: number | null;
	height: number | null;
}

export type Logos = Record<LogoVariant, LogoAsset | null>;

/** Alle drei Varianten mit Rückfall auf das Hauptlogo (eine Abfrage für Einstellungen, eine für Medien). */
export async function getLogos(source?: DbSource, opts: TokenOptions = {}): Promise<Logos> {
	const db = await resolveDb(source);
	const state = await readState(db);
	const picks = LOGO_VARIANTS.map((v) => [v, pickLogoRef(v, state.mainLogo, state.logos)] as const);
	const media = await readMedia(
		db,
		picks.flatMap(([, p]) => (p ? [p.ref.mediaId] : [])).concat(state.mainLogo ? [state.mainLogo.mediaId] : []),
	);
	const asset = (requested: LogoVariant, ref: MediaRef, variant: LogoVariant): LogoAsset | null => {
		const m = media.get(ref.mediaId);
		if (!m || !LOGO_MIME_RE.test(m.mimeType)) return null;
		return {
			variant,
			requested,
			fallback: variant !== requested,
			mediaId: m.id,
			url: absoluteUrl(mediaFileUrl(m.storageKey), opts.origin),
			alt: ref.alt ?? m.alt ?? "",
			contentType: m.mimeType,
			width: m.width,
			height: m.height,
		};
	};
	const out = {} as Logos;
	for (const [requested, pick] of picks) {
		let a = pick ? asset(requested, pick.ref, pick.variant) : null;
		// Eigene Variante gelöscht oder kein Bild mehr → Hauptlogo
		if (!a && pick?.variant !== "default" && state.mainLogo) a = asset(requested, state.mainLogo, "default");
		out[requested] = a;
	}
	return out;
}

/** Eine Logo-Variante: "dark" bzw. "print", sonst das Hauptlogo aus den EmDash-Einstellungen, sonst null. */
export async function getLogo(variant: LogoVariant = "default", source?: DbSource, opts: TokenOptions = {}): Promise<LogoAsset | null> {
	return (await getLogos(source, opts))[variant];
}
