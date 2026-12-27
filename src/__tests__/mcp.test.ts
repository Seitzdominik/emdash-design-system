/** KI-Zugriff: Werkzeugliste, Rechte, Sperre für Tokens, Ablauf Vorschlag → Übernehmen/Verwerfen. */
import { Permissions } from "@emdash-cms/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createDefaultConfig } from "../engine/defaults";
import type { ProposalView } from "../proposals";
import { hasToken } from "../token-guard";
import { fakeCtx } from "./helpers";

const { bucket } = vi.hoisted(() => ({ bucket: { put: vi.fn(), get: vi.fn(), delete: vi.fn() } }));
vi.mock("cloudflare:workers", () => ({ env: { MEDIA: bucket } }));
vi.mock("../server", () => ({ getLogos: async () => ({ default: null, dark: null, print: null }) }));
const { createPlugin } = await import("../plugin");

type Route = { handler: (ctx: never) => Promise<any>; permission?: string; methods?: string[]; public?: boolean };
type Tool = { route: string; input: z.ZodType; destructive?: boolean; description: string };
const plugin = createPlugin() as unknown as { routes: Record<string, Route>; mcp: { tools: Record<string, Tool> } };

let t: ReturnType<typeof fakeCtx>;
beforeEach(() => {
	t = fakeCtx();
	vi.clearAllMocks();
});

const call = (route: string, input?: unknown, headers?: Record<string, string>) =>
	plugin.routes[route]!.handler({ ...t.ctx, input, request: new Request("https://example.com/", { method: "POST", headers }) } as never);
const tool = (name: string, input: unknown = {}) => call(plugin.mcp.tools[name]!.route, plugin.mcp.tools[name]!.input.parse(input), { Authorization: "Bearer ec_pat_test" });
const view = async () => (await call("proposal/get")).proposal as ProposalView | null;
const suggest = async (changes: unknown = { colors: [{ id: "primary", light: "#0f766e" }] }, note = "Passt zum Logo") =>
	tool("propose", { revision: (await tool("get")).revision, changes, note });

/** Routen der Stufen 2 und 3: ändern die Website, Dateien oder den Vorschlag */
const ADMIN_ONLY = ["config/save", "config/reset", "logos/save", "fonts/upload", "fonts/delete", "proposal/apply", "proposal/discard"];
const READ_ONLY = ["config/get", "logos/get", "proposal/get"];

describe("Werkzeugliste und Rechte", () => {
	it("feste Liste: ein neues Werkzeug fällt hier auf", () => {
		expect(Object.fromEntries(Object.entries(plugin.mcp.tools).map(([name, x]) => [name, x.route]))).toEqual({ get: "mcp/get", check: "mcp/check", propose: "mcp/propose" });
	});

	it("kein Werkzeug führt zu einer gesperrten Route", () => {
		for (const x of Object.values(plugin.mcp.tools)) expect(ADMIN_ONLY).not.toContain(x.route);
	});

	it("jede Route ist eingeordnet: Werkzeug, nur lesen, nur Admin oder öffentliche Schriftdatei", () => {
		const tools = Object.values(plugin.mcp.tools).map((x) => x.route);
		expect(Object.keys(plugin.routes).sort()).toEqual([...tools, ...ADMIN_ONLY, ...READ_ONLY, "font"].sort());
	});

	it("alles nur für Administrator:innen (Rolle 50): niedrigere Rollen und Kundenkonten kommen nicht durch", () => {
		expect(Permissions["plugins:manage"]).toBe(50);
		for (const [name, route] of Object.entries(plugin.routes)) {
			if (name === "font") expect(route.public).toBe(true);
			else expect([name, route.permission, route.public ?? false]).toEqual([name, "plugins:manage", false]);
		}
	});

	it("Schemas lassen sich als JSON Schema ausgeben (EmDash braucht das für Freigabe und MCP)", () => {
		for (const x of Object.values(plugin.mcp.tools)) {
			for (const io of ["input", "output"] as const) {
				expect(z.toJSONSchema(x.input, { target: "draft-7", io })).toMatchObject({ type: "object", additionalProperties: false });
			}
		}
	});
});

describe("Sperre für Tokens", () => {
	it.each(ADMIN_ONLY)("%s lehnt ein Token ab und ändert nichts", async (route) => {
		await suggest();
		const before = JSON.stringify([...t.kv]);
		const id = (await view())!.id;
		for (const Authorization of ["Bearer ec_pat_x", "bearer ec_pat_x", "Bearer", "Token x"]) {
			await expect(call(route, { config: createDefaultConfig(), revision: null, logos: {}, id }, { Authorization })).rejects.toMatchObject({ status: 403, code: "ADMIN_ONLY" });
		}
		expect(JSON.stringify([...t.kv])).toBe(before);
		expect(bucket.put).not.toHaveBeenCalled();
		expect(bucket.delete).not.toHaveBeenCalled();
	});

	it("Admin im Browser (ohne Header) und Passwortschutz einer Test-Adresse (Basic) bleiben möglich", async () => {
		expect(hasToken(new Request("https://example.com/"))).toBe(false);
		expect(hasToken(new Request("https://example.com/", { headers: { Authorization: "Basic eDp5" } }))).toBe(false);
		expect(await call("config/save", { config: createDefaultConfig(), revision: null })).toMatchObject({ ok: true });
	});
});

describe("Lesen und prüfen", () => {
	it("get: Vorlage, Schriften und Revision, ohne Interna", async () => {
		const r = await tool("get");
		expect(r).toMatchObject({ saved: false, revision: null, proposal: null, adminUrl: "https://example.com/_emdash/admin/plugins/design-system/" });
		expect(r.design.colors[0]).toMatchObject({ id: "primary", darkValue: "#fafafa" });
		expect(r.design).not.toHaveProperty("meta");
		expect(r.fonts.catalog.map((f: { id: string }) => f.id)).toContain("manrope");
	});

	it("check: aktueller Stand und Entwurf, speichert nichts", async () => {
		const before = JSON.stringify([...t.kv]);
		const now = await tool("check");
		expect(now).toMatchObject({ ok: true, failed: 0 });
		const bad = await tool("check", { changes: { colors: [{ id: "text", light: "#dddddd" }] } });
		expect(bad.failed).toBeGreaterThan(0);
		expect(bad).toMatchObject({ failedBefore: 0, differences: [{ path: "colors.text.light", from: "#171717", to: "#dddddd" }] });
		expect(await tool("check", { changes: { roles: { brand: "weg" } } })).toMatchObject({ ok: false, error: "INVALID" });
		expect(JSON.stringify([...t.kv])).toBe(before);
	});
});

describe("Vorschlag", () => {
	it("speichern ändert die Website nicht", async () => {
		await call("config/save", { config: createDefaultConfig(), revision: null });
		const live = t.live();
		const r = await suggest();
		expect(r).toMatchObject({ ok: true, replaced: false, differences: [{ path: "colors.primary.light" }] });
		expect(r.next).toContain("Website ist unverändert");
		expect(t.live()).toBe(live);
	});

	it("höchstens einer: ein neuer ersetzt den alten", async () => {
		const a = await suggest();
		const b = await suggest({ buttons: { uppercase: true } }, "Zweiter");
		expect(b.replaced).toBe(true);
		expect(await view()).toMatchObject({ id: b.id, note: "Zweiter", differences: [{ path: "buttons.uppercase" }] });
		expect(await call("proposal/apply", { id: a.id, revision: null })).toEqual({ ok: false, error: "GONE" });
	});

	it("ungültig, veraltet oder ohne Änderung: nichts wird gespeichert", async () => {
		expect(await suggest({ typography: { heading: { source: "catalog", family: "nope" } } })).toMatchObject({ ok: false, error: "INVALID" });
		expect(await suggest({ colors: [{ id: "primary", light: "#171717" }] })).toMatchObject({ ok: false, error: "NO_CHANGES" });
		expect(await tool("propose", { revision: "alt", changes: { buttons: { uppercase: true } }, note: "x" })).toMatchObject({ ok: false, error: "CONFLICT" });
		expect(await call("mcp/propose", { revision: null, changes: { variablePrefix: "x-" }, note: "x" })).toMatchObject({ ok: false, error: "INVALID" });
		expect(await view()).toBeNull();
	});

	it("übernehmen: speichert, erzeugt das CSS und entfernt den Vorschlag", async () => {
		await suggest();
		const p = (await view())!;
		expect(p).toMatchObject({ outdated: false, issues: [], revision: null });
		const r = await call("proposal/apply", { id: p.id, revision: p.revision });
		expect(r.ok).toBe(true);
		expect(r.config.colors[0].light).toBe("#0f766e");
		expect((t.kv.get("cache:css")!.value as { css: string }).css).toContain("#0f766e");
		expect(await view()).toBeNull();
		expect(await call("proposal/apply", { id: p.id, revision: r.revision })).toEqual({ ok: false, error: "GONE" });
	});

	it("verwerfen: nur der Vorschlag verschwindet", async () => {
		await suggest();
		const live = t.live();
		expect(await call("proposal/discard", { id: "falsch" })).toEqual({ ok: false, error: "GONE" });
		expect(await call("proposal/discard", { id: (await view())!.id })).toEqual({ ok: true });
		expect(await view()).toBeNull();
		expect(t.live()).toBe(live);
	});

	it("Stand seitdem geändert: die Karte sagt es, fremde Änderungen bleiben erhalten", async () => {
		await suggest({ colors: [{ id: "primary", light: "#0f766e" }] });
		const shown = (await view())!;
		const mine = createDefaultConfig();
		mine.colors[0]!.light = "#222222";
		mine.buttons.uppercase = true;
		await call("config/save", { config: mine, revision: null });

		// Karte war noch offen: nichts passiert
		const live = t.live();
		expect(await call("proposal/apply", { id: shown.id, revision: shown.revision })).toEqual({ ok: false, error: "CONFLICT" });
		expect(t.live()).toBe(live);

		const now = (await view())!;
		expect(now.outdated).toBe(true);
		expect(now.differences).toMatchObject([{ path: "colors.primary.light", from: { text: "#222222" }, to: { text: "#0f766e" }, changedSince: true }]);
		expect((await tool("get")).proposal.outdated).toBe(true);
		const r = await call("proposal/apply", { id: now.id, revision: now.revision });
		expect(r.config.colors[0].light).toBe("#0f766e");
		expect(r.config.buttons.uppercase).toBe(true);
	});

	it("passt nicht mehr (Farbe inzwischen gelöscht): Grund statt Übernahme", async () => {
		await suggest({ links: { color: "secondary" } });
		const mine = createDefaultConfig();
		mine.colors = mine.colors.filter((c) => c.id !== "secondary");
		await call("config/save", { config: mine, revision: null });
		const now = (await view())!;
		expect(now.issues).toHaveLength(1);
		expect(now.config).toBeNull();
		const live = t.live();
		expect(await call("proposal/apply", { id: now.id, revision: now.revision })).toMatchObject({ ok: false, error: "INVALID" });
		expect(t.live()).toBe(live);
	});

	it("kaputter Eintrag gilt als keiner", async () => {
		await t.ctx.kv.set("proposal", { id: 1, changes: { variablePrefix: "x-" } });
		expect(await view()).toBeNull();
		expect((await suggest()).ok).toBe(true);
	});
});
