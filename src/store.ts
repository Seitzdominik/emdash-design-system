/** Einstellungen, Schriftenliste und CSS-Cache in ctx.kv lesen und schreiben. */
import type { PluginContext } from "emdash";
import type { UploadedFont } from "./engine/fonts";
import { generateCss } from "./engine/generate-css";
import { validateConfig, type DesignSystemConfig, type ValidationIssue } from "./engine/schema";
import { fontAssets } from "./fonts/catalog";
import { GENERATOR_VERSION, KV_KEYS } from "./meta";

export interface CachedCss {
	generator: number;
	css: string;
	preloadUrl: string | null;
	updatedAt: string;
}

type Ctx = Pick<PluginContext, "kv" | "settings" | "log">;

export async function loadUploads(ctx: Pick<Ctx, "kv">): Promise<UploadedFont[]> {
	return (await ctx.kv.get<UploadedFont[]>(KV_KEYS.fonts)) ?? [];
}

export async function loadConfig(ctx: Pick<Ctx, "kv" | "log">): Promise<{ config: DesignSystemConfig; revision: string } | null> {
	const stored = await ctx.kv.getVersioned<unknown>(KV_KEYS.config);
	if (!stored) return null;
	const result = validateConfig(stored.value);
	if (!result.ok) {
		ctx.log.warn("Stored design system configuration is invalid", { issues: result.issues.slice(0, 5) });
		return null;
	}
	return { config: result.config, revision: stored.revision };
}

function buildCache(config: DesignSystemConfig, uploads: UploadedFont[]): CachedCss {
	const generated = generateCss(config, { fonts: fontAssets(uploads) });
	return {
		generator: GENERATOR_VERSION,
		css: generated.css,
		preloadUrl: generated.preloadUrl,
		updatedAt: new Date().toISOString(),
	};
}

export async function rebuildCache(ctx: Ctx, config: DesignSystemConfig, prebuilt?: CachedCss): Promise<CachedCss> {
	const cached = prebuilt ?? buildCache(config, await loadUploads(ctx));
	await ctx.kv.set(KV_KEYS.css, cached);
	// Für DesignSystemFonts.astro: Inter-Preload der Vorlage nur, wenn die Vorlagen-Schrift aktiv ist.
	await ctx.settings.set("templateBodyFont", config.typography.body.source === "template");
	return cached;
}

export type StoreResult =
	| { ok: true; revision: string; config: DesignSystemConfig }
	| { ok: false; error: "INVALID"; issues: ValidationIssue[] }
	| { ok: false; error: "CONFLICT" };

/** Prüfen, CSS erzeugen, mit Konfliktschutz speichern. Einziger Weg, die Einstellungen der Website zu ändern. */
export async function storeConfig(ctx: Ctx, input: unknown, expectedRevision: string | null): Promise<StoreResult> {
	const result = validateConfig(input);
	if (!result.ok) return { ok: false, error: "INVALID", issues: result.issues };
	const config = { ...result.config, meta: { ...result.config.meta, updatedAt: new Date().toISOString() } };
	// Upload-Schriften müssen existieren
	const uploads = await loadUploads(ctx);
	for (const role of ["heading", "body"] as const) {
		const f = config.typography[role];
		if (f.source === "upload" && !uploads.some((u) => u.family === f.family)) {
			return { ok: false, error: "INVALID", issues: [{ path: `typography.${role}`, message: `Font "${f.family}" is not uploaded` }] };
		}
	}
	// CSS zuerst erzeugen: schlägt das fehl, wird nichts gespeichert.
	let prebuilt: CachedCss;
	try {
		prebuilt = buildCache(config, uploads);
	} catch (err) {
		ctx.log.error("CSS generation failed", { error: String(err) });
		return { ok: false, error: "INVALID", issues: [{ path: "", message: "Could not generate safe CSS from these settings." }] };
	}
	const write = await ctx.kv.compareAndSet(KV_KEYS.config, expectedRevision, config);
	if (!write.applied) return { ok: false, error: "CONFLICT" };
	await rebuildCache(ctx, config, prebuilt);
	return { ok: true, revision: write.revision, config };
}
