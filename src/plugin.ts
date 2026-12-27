/**
 * Design-System für EmDash (natives Plugin, läuft im Worker). Export `emdash-design-system/plugin`.
 *
 * - Einstellungen als ein JSON-Objekt in ctx.kv ("config", mit schemaVersion)
 * - fertig generiertes CSS in ctx.kv ("cache:css") → pro Seitenaufruf ein Lesezugriff
 * - Ausgabe über page:fragments als <style id="design-system"> im <head>
 * - ohne gespeicherte Einstellungen wird nichts ausgegeben (Seite exakt wie bisher)
 * - KI-Zugriff (mcp.ts): lesen, Kontrast prüfen, einen Vorschlag speichern; übernehmen nur per Klick im Admin
 * - Logo-Varianten (dunkel, Druck) als Verweise auf Mediendateien in ctx.kv ("logos")
 */
import { env } from "cloudflare:workers";
import { definePlugin, pluginResponse } from "emdash";
import type { ResolvedPlugin } from "emdash";
import { createDefaultConfig } from "./engine/defaults";
import type { UploadedFont } from "./engine/fonts";
import { logoSettingsSchema, parseLogos } from "./engine/logos";
import { fontAssets } from "./fonts/catalog";
import {
	FONT_ID_RE,
	FONT_KEY_PREFIX,
	MAX_FONT_BYTES,
	fontUrl,
	newFontId,
	uploadMetaSchema,
	validateWoff2,
} from "./fonts/upload";
import { MCP_TOOLS } from "./mcp";
import { CAPABILITIES, GENERATOR_VERSION, KV_KEYS, PLUGIN_ID, VERSION } from "./meta";
import { applyProposal, checkDesign, discardProposal, proposalView, readDesign, saveProposal } from "./proposals";
import { getLogos } from "./server";
import { loadConfig, loadUploads, rebuildCache, storeConfig, type CachedCss } from "./store";
import { adminOnly } from "./token-guard";

const ADMIN = "plugins:manage";

type R2Like = {
	put(key: string, value: Uint8Array, opts?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
	get(key: string): Promise<{ arrayBuffer(): Promise<ArrayBuffer> } | null>;
	delete(key: string): Promise<void>;
};

function bucket(): R2Like {
	const b = (env as unknown as { MEDIA?: R2Like }).MEDIA;
	if (!b) throw new Error("R2 binding MEDIA is missing (wrangler.jsonc)");
	return b;
}

const SAFE_ATTR_URL = /^\/[A-Za-z0-9_\-./?=&%@]+$/;

function headHtml(cached: CachedCss): string {
	const preload =
		cached.preloadUrl && SAFE_ATTR_URL.test(cached.preloadUrl)
			? `<link rel="preload" href="${cached.preloadUrl}" as="font" type="font/woff2" crossorigin>`
			: "";
	return `${preload}<style id="design-system">${cached.css}</style>`;
}

function queryParams(request: Request): Record<string, string> {
	return Object.fromEntries(new URL(request.url).searchParams.entries());
}

export function createPlugin(): ResolvedPlugin {
	return definePlugin({
		id: PLUGIN_ID,
		version: VERSION,
		capabilities: [...CAPABILITIES],
		hooks: {
			"page:fragments": {
				errorPolicy: "continue",
				handler: async (_event, ctx) => {
					let cached = await ctx.kv.get<CachedCss>(KV_KEYS.css);
					if (cached && cached.generator !== GENERATOR_VERSION) {
						const loaded = await loadConfig(ctx);
						cached = loaded ? await rebuildCache(ctx, loaded.config) : null;
					}
					if (!cached) return null;
					return { kind: "html", placement: "head", key: "design-system", html: headHtml(cached) };
				},
			},
		},
		routes: {
			/** Konfiguration, Standardwerte, Schriftenliste */
			"config/get": {
				permission: ADMIN,
				handler: async (ctx) => {
					const loaded = await loadConfig(ctx);
					// fonts: Katalog inkl. Asset-URLs + Uploads → Live-Vorschau im Admin mit echten Schriften
					return {
						saved: loaded !== null,
						config: loaded?.config ?? createDefaultConfig(),
						revision: loaded?.revision ?? null,
						defaults: createDefaultConfig(),
						fonts: fontAssets(await loadUploads(ctx)),
					};
				},
			},

			/** Speichern (mit Konfliktschutz über die Revision) */
			"config/save": {
				permission: ADMIN,
				methods: ["POST"],
				handler: async (ctx) => {
					adminOnly(ctx.request);
					const input = ctx.input as { config?: unknown; revision?: string | null } | null;
					return storeConfig(ctx, input?.config, input?.revision ?? null);
				},
			},

			/** Auf Vorlagen-Standard zurücksetzen: Einstellungen und CSS löschen */
			"config/reset": {
				permission: ADMIN,
				methods: ["POST"],
				handler: async (ctx) => {
					adminOnly(ctx.request);
					await ctx.kv.delete(KV_KEYS.config);
					await ctx.kv.delete(KV_KEYS.css);
					await ctx.settings.set("templateBodyFont", true);
					return { ok: true };
				},
			},

			/** Logo-Varianten: gespeicherte Verweise + aufgelöste Vorschau (mit Rückfall aufs Hauptlogo) */
			"logos/get": {
				permission: ADMIN,
				handler: async (ctx) => {
					const stored = await ctx.kv.getVersioned<unknown>(KV_KEYS.logos);
					return { logos: parseLogos(stored?.value), revision: stored?.revision ?? null, resolved: await getLogos() };
				},
			},

			/** Logo-Varianten speichern. Nur Verweise auf vorhandene Bilder der Mediathek, keine eigenen Uploads. */
			"logos/save": {
				permission: ADMIN,
				methods: ["POST"],
				handler: async (ctx) => {
					adminOnly(ctx.request);
					const input = ctx.input as { logos?: unknown; revision?: string | null } | null;
					const parsed = logoSettingsSchema.safeParse(input?.logos);
					if (!parsed.success) return { ok: false, error: "INVALID", message: parsed.error.issues[0]?.message ?? "Invalid input" };
					const write = await ctx.kv.compareAndSet(KV_KEYS.logos, input?.revision ?? null, parsed.data);
					if (!write.applied) return { ok: false, error: "CONFLICT" };
					return { ok: true, revision: write.revision, logos: parsed.data, resolved: await getLogos() };
				},
			},

			/** Vorschlag der KI für die Admin-Karte: Unterschiede zum aktuellen Stand (null = keiner) */
			"proposal/get": {
				permission: ADMIN,
				handler: proposalView,
			},

			/** Vorschlag übernehmen: erst dieser Klick ändert die Website. Nur im Admin, nie mit Token. */
			"proposal/apply": {
				permission: ADMIN,
				methods: ["POST"],
				handler: async (ctx) => {
					adminOnly(ctx.request);
					return applyProposal(ctx);
				},
			},

			"proposal/discard": {
				permission: ADMIN,
				methods: ["POST"],
				handler: async (ctx) => {
					adminOnly(ctx.request);
					return discardProposal(ctx);
				},
			},

			/** KI-Werkzeuge (mcp.ts): lesen, prüfen, einen Vorschlag speichern. Keins davon ändert die Website. */
			"mcp/get": { permission: ADMIN, methods: ["POST"], handler: readDesign },
			"mcp/check": { permission: ADMIN, methods: ["POST"], handler: checkDesign },
			"mcp/propose": { permission: ADMIN, methods: ["POST"], handler: saveProposal },

			/** WOFF2 hochladen: Body = Datei-Bytes, Metadaten in der Query */
			"fonts/upload": {
				permission: ADMIN,
				methods: ["POST"],
				request: { body: "bytes", maxBytes: MAX_FONT_BYTES + 1024 },
				handler: async (ctx) => {
					adminOnly(ctx.request);
					const meta = uploadMetaSchema.safeParse(queryParams(ctx.request));
					if (!meta.success) return { ok: false, error: meta.error.issues[0]?.message ?? "Invalid input" };
					const bytes = ctx.input as Uint8Array;
					const problem = validateWoff2(meta.data, bytes);
					if (problem) return { ok: false, error: problem };
					const id = newFontId();
					await bucket().put(`${FONT_KEY_PREFIX}${id}.woff2`, bytes, { httpMetadata: { contentType: "font/woff2" } });
					const font: UploadedFont = {
						id,
						family: meta.data.family,
						weight: meta.data.weight,
						style: meta.data.style,
						url: fontUrl(id),
						size: bytes.byteLength,
						createdAt: new Date().toISOString(),
					};
					const uploads = [...(await loadUploads(ctx)), font];
					await ctx.kv.set(KV_KEYS.fonts, uploads);
					const loaded = await loadConfig(ctx);
					if (loaded) await rebuildCache(ctx, loaded.config);
					return { ok: true, font, uploads };
				},
			},

			"fonts/delete": {
				permission: ADMIN,
				methods: ["POST"],
				handler: async (ctx) => {
					adminOnly(ctx.request);
					const id = (ctx.input as { id?: string } | null)?.id ?? "";
					if (!FONT_ID_RE.test(id)) return { ok: false, error: "Invalid ID" };
					const uploads = await loadUploads(ctx);
					const font = uploads.find((u) => u.id === id);
					if (!font) return { ok: false, error: "Font not found" };
					const remaining = uploads.filter((u) => u.id !== id);
					const loaded = await loadConfig(ctx);
					if (loaded && !remaining.some((u) => u.family === font.family)) {
						for (const role of ["heading", "body"] as const) {
							const f = loaded.config.typography[role];
							if (f.source === "upload" && f.family === font.family) {
								return { ok: false, error: `"${font.family}" is still selected as a font. Please choose a different font and save first.` };
							}
						}
					}
					await bucket().delete(`${FONT_KEY_PREFIX}${id}.woff2`);
					await ctx.kv.set(KV_KEYS.fonts, remaining);
					if (loaded) await rebuildCache(ctx, loaded.config);
					return { ok: true, uploads: remaining };
				},
			},

			/** Öffentliche Auslieferung hochgeladener Schriften (eigene Domain, lange gecacht) */
			font: {
				public: true,
				methods: ["GET"],
				response: "raw",
				cacheControl: "public, max-age=31536000, immutable",
				handler: async (ctx) => {
					const id = new URL(ctx.request.url).searchParams.get("id") ?? "";
					if (!FONT_ID_RE.test(id)) return pluginResponse({ status: 404 });
					const obj = await bucket().get(`${FONT_KEY_PREFIX}${id}.woff2`);
					if (!obj) return pluginResponse({ status: 404 });
					return pluginResponse({
						status: 200,
						headers: { "Content-Type": "font/woff2" },
						body: { kind: "bytes", value: new Uint8Array(await obj.arrayBuffer()) },
					});
				},
			},
		},
		mcp: { tools: { ...MCP_TOOLS } },
		admin: {
			pages: [{ path: "/", label: "Design System", icon: "palette" }],
		},
	});
}

export default createPlugin;
