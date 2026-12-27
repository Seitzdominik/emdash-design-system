/**
 * Vorschlag der KI: lesen, prüfen, speichern (Werkzeuge) sowie anzeigen, übernehmen, verwerfen (Admin-Karte).
 * Es gibt höchstens einen Vorschlag (KV-Schlüssel `proposal`). Er wirkt erst durch applyProposal() auf die Website.
 */
import type { RouteContext } from "emdash";
import { z } from "zod";
import { resolveDark } from "./engine/colors";
import type { ContrastCheck } from "./engine/contrast";
import { createDefaultConfig } from "./engine/defaults";
import type { FontAssets } from "./engine/fonts";
import { generateCss } from "./engine/generate-css";
import { applyChanges, changesSchema, diffConfigs, type DesignChanges, type DiffRow, type StoredProposal } from "./engine/proposal";
import { validateConfig, type DesignSystemConfig, type ValidationIssue } from "./engine/schema";
import { fontAssets } from "./fonts/catalog";
import { checkInput, proposeInput } from "./mcp";
import { KV_KEYS, PLUGIN_ID } from "./meta";
import { getLogos } from "./server";
import { loadConfig, loadUploads, storeConfig } from "./store";

/** Vollständige Adresse der Admin-Seite; ohne eingetragene Website-Adresse gilt die der Anfrage. */
const adminUrl = (ctx: RouteContext) => new URL(ctx.url(`/_emdash/admin/plugins/${PLUGIN_ID}/`), ctx.request.url).href;

interface State {
	saved: boolean;
	config: DesignSystemConfig;
	revision: string | null;
	fonts: FontAssets;
}

async function readState(ctx: RouteContext): Promise<State> {
	const [loaded, uploads] = [await loadConfig(ctx), await loadUploads(ctx)];
	return { saved: loaded !== null, config: loaded?.config ?? createDefaultConfig(), revision: loaded?.revision ?? null, fonts: fontAssets(uploads) };
}

const storedSchema = z.object({
	id: z.string(),
	createdAt: z.string(),
	note: z.string(),
	changes: changesSchema,
	baseRevision: z.string().nullable(),
	base: z.unknown(),
});

async function loadProposal(ctx: RouteContext): Promise<{ proposal: StoredProposal; revision: string } | null> {
	const stored = await ctx.kv.getVersioned<unknown>(KV_KEYS.proposal);
	if (!stored) return null;
	const parsed = storedSchema.safeParse(stored.value);
	const base = parsed.success ? validateConfig(parsed.data.base) : null;
	if (!parsed.success || !base?.ok) {
		ctx.log.warn("Stored AI suggestion is invalid and ignored");
		return null;
	}
	return { proposal: { ...parsed.data, base: base.config }, revision: stored.revision };
}

type Prepared =
	| { ok: true; config: DesignSystemConfig; contrast: ContrastCheck[]; differences: DiffRow[] }
	| { ok: false; issues: ValidationIssue[] };

/** Änderungen auf den aktuellen Stand setzen und genauso prüfen wie beim Speichern im Admin. */
function prepare(state: State, changes: DesignChanges, base: DesignSystemConfig): Prepared {
	const applied = applyChanges(state.config, changes, state.fonts);
	if (applied.issues.length) return { ok: false, issues: applied.issues };
	const valid = validateConfig(applied.config);
	if (!valid.ok) return { ok: false, issues: valid.issues };
	try {
		const { contrast } = generateCss(valid.config, { fonts: state.fonts });
		return { ok: true, config: valid.config, contrast, differences: diffConfigs(base, state.config, valid.config, state.fonts) };
	} catch {
		return { ok: false, issues: [{ path: "", message: "Could not generate safe CSS from these settings." }] };
	}
}

const zodIssues = (error: z.ZodError): ValidationIssue[] => error.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
const failed = (checks: ContrastCheck[]) => checks.filter((c) => !c.ok);
const forAgent = (rows: DiffRow[]) => rows.map((r) => ({ path: r.path, from: r.from?.text ?? null, to: r.to?.text ?? null }));

// ── Werkzeuge ───────────────────────────────────────────────────────────────

export async function readDesign(ctx: RouteContext) {
	const state = await readState(ctx);
	const pending = await loadProposal(ctx);
	const { colors, meta: _meta, schemaVersion: _version, ...design } = state.config;
	return {
		saved: state.saved,
		revision: state.revision,
		design: {
			...design,
			colors: colors.map(({ locked: _locked, ...c }) => ({ ...c, darkValue: resolveDark(c) })),
		},
		fonts: {
			catalog: state.fonts.catalog.map((f) => ({ id: f.id, label: f.label, category: f.category, weights: f.weights, italic: f.italic })),
			uploads: [...new Set(state.fonts.uploads.map((u) => u.family))],
		},
		logos: await getLogos(),
		proposal: pending
			? {
					id: pending.proposal.id,
					createdAt: pending.proposal.createdAt,
					note: pending.proposal.note,
					changes: pending.proposal.changes,
					outdated: pending.proposal.baseRevision !== state.revision,
				}
			: null,
		adminUrl: adminUrl(ctx),
	};
}

export async function checkDesign(ctx: RouteContext) {
	const input = checkInput.safeParse(ctx.input ?? {});
	if (!input.success) return { ok: false, error: "INVALID", issues: zodIssues(input.error) };
	const state = await readState(ctx);
	const now = generateCss(state.config, { fonts: state.fonts }).contrast;
	if (!input.data.changes) return { ok: true, failed: failed(now).length, contrast: now };
	const result = prepare(state, input.data.changes, state.config);
	if (!result.ok) return { ok: false, error: "INVALID", issues: result.issues };
	return {
		ok: true,
		failed: failed(result.contrast).length,
		failedBefore: failed(now).length,
		contrast: result.contrast,
		differences: forAgent(result.differences),
	};
}

export async function saveProposal(ctx: RouteContext) {
	const input = proposeInput.safeParse(ctx.input);
	if (!input.success) return { ok: false, error: "INVALID", issues: zodIssues(input.error) };
	const { changes, note, revision } = input.data;
	const state = await readState(ctx);
	if (revision !== state.revision) {
		return { ok: false, error: "CONFLICT", message: "Das Design wurde inzwischen geändert. Bitte get erneut lesen und den Vorschlag anpassen." };
	}
	const result = prepare(state, changes, state.config);
	if (!result.ok) return { ok: false, error: "INVALID", issues: result.issues };
	if (!result.differences.length) return { ok: false, error: "NO_CHANGES", message: "Der Vorschlag ändert nichts am aktuellen Design." };
	const replaced = (await ctx.kv.get(KV_KEYS.proposal)) !== null;
	const proposal: StoredProposal = {
		id: crypto.randomUUID(),
		createdAt: new Date().toISOString(),
		note,
		changes,
		baseRevision: state.revision,
		base: state.config,
	};
	await ctx.kv.set(KV_KEYS.proposal, proposal);
	return {
		ok: true,
		id: proposal.id,
		replaced,
		differences: forAgent(result.differences),
		contrastFailed: failed(result.contrast),
		next: "Gespeichert, die Website ist unverändert. Ein Mensch prüft den Vorschlag im Admin unter Design System und klickt auf „Apply“ oder „Discard“.",
		adminUrl: adminUrl(ctx),
	};
}

// ── Admin-Karte ─────────────────────────────────────────────────────────────

export interface ProposalView {
	id: string;
	createdAt: string;
	note: string;
	/** Stand, mit dem verglichen wurde; geht beim Übernehmen wieder mit */
	revision: string | null;
	/** Die Einstellungen haben sich seit dem Vorschlag geändert */
	outdated: boolean;
	differences: DiffRow[];
	/** Kontrastprüfungen, die mit dem Vorschlag nicht bestehen */
	contrastFailed: ContrastCheck[];
	/** Gründe, warum er sich nicht mehr übernehmen lässt */
	issues: ValidationIssue[];
	/** Ergebnis für die Live-Vorschau */
	config: DesignSystemConfig | null;
}

export async function proposalView(ctx: RouteContext): Promise<{ proposal: ProposalView | null }> {
	const pending = await loadProposal(ctx);
	if (!pending) return { proposal: null };
	const { proposal } = pending;
	const state = await readState(ctx);
	const result = prepare(state, proposal.changes, proposal.base);
	return {
		proposal: {
			id: proposal.id,
			createdAt: proposal.createdAt,
			note: proposal.note,
			revision: state.revision,
			outdated: proposal.baseRevision !== state.revision,
			differences: result.ok ? result.differences : [],
			contrastFailed: result.ok ? failed(result.contrast) : [],
			issues: result.ok ? [] : result.issues,
			config: result.ok ? result.config : null,
		},
	};
}

const applyInput = z.object({ id: z.string().min(1).max(64), revision: z.string().max(200).nullable() });
const discardInput = applyInput.pick({ id: true });

/** Übernimmt genau das, was die Karte gezeigt hat: gleicher Vorschlag und gleicher Stand, sonst passiert nichts. */
export async function applyProposal(ctx: RouteContext) {
	const input = applyInput.safeParse(ctx.input);
	if (!input.success) return { ok: false, error: "INVALID", issues: zodIssues(input.error) };
	const pending = await loadProposal(ctx);
	if (!pending || pending.proposal.id !== input.data.id) return { ok: false, error: "GONE" };
	const state = await readState(ctx);
	if (state.revision !== input.data.revision) return { ok: false, error: "CONFLICT" };
	const result = prepare(state, pending.proposal.changes, pending.proposal.base);
	if (!result.ok) return { ok: false, error: "INVALID", issues: result.issues };
	const stored = await storeConfig(ctx, result.config, state.revision);
	if (!stored.ok) return stored;
	// Nur diesen Vorschlag entfernen, nicht einen, der gerade eben neu dazukam
	await ctx.kv.compareAndDelete(KV_KEYS.proposal, pending.revision);
	return stored;
}

export async function discardProposal(ctx: RouteContext) {
	const input = discardInput.safeParse(ctx.input);
	if (!input.success) return { ok: false, error: "INVALID", issues: zodIssues(input.error) };
	const pending = await loadProposal(ctx);
	if (!pending || pending.proposal.id !== input.data.id) return { ok: false, error: "GONE" };
	const removed = await ctx.kv.compareAndDelete(KV_KEYS.proposal, pending.revision);
	return removed.applied ? { ok: true } : { ok: false, error: "GONE" };
}
