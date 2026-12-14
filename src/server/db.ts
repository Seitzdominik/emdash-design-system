/**
 * Lesezugriff auf die EmDash-Datenbank ohne Plugin-Kontext (Kysely, Tabelle `options` und `media`).
 *
 * Quelle der Datenbank, in dieser Reihenfolge:
 * 1. ein Kysely-Objekt (hat selectFrom)
 * 2. ein Objekt mit `.db` (z. B. eigener Kontext)
 * 3. sonst `getDb()` aus `emdash/runtime` (Anfrage-Kontext: Astro-Seiten, Plugin-Routen, Hooks, Cron)
 *
 * Ein PluginContext eines anderen Plugins hilft nicht: dessen ctx.kv ist auf das eigene Plugin beschränkt.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- bewusst schmal: kein Kysely-Typ als Abhängigkeit
type AnyQuery = any;

export interface DbLike {
	selectFrom(table: string): AnyQuery;
}

/** Was readDesignTokens()/getLogo() als erstes Argument annehmen. */
export type DbSource = DbLike | { db?: unknown } | null | undefined | object;

function isDb(x: unknown): x is DbLike {
	return !!x && typeof (x as DbLike).selectFrom === "function";
}

export async function resolveDb(source?: DbSource): Promise<DbLike> {
	if (isDb(source)) return source;
	const inner = source && typeof source === "object" && "db" in source ? (source as { db?: unknown }).db : undefined;
	if (isDb(inner)) return inner;
	const { getDb } = await import("emdash/runtime");
	return (await getDb()) as unknown as DbLike;
}

/** Mehrere Einträge der Tabelle `options` in einer Abfrage, JSON bereits geparst. */
export async function readOptions(db: DbLike, names: string[]): Promise<Map<string, unknown>> {
	const rows: Array<{ name: string; value: string }> = await db
		.selectFrom("options")
		.select(["name", "value"])
		.where("name", "in", names)
		.execute();
	const out = new Map<string, unknown>();
	for (const row of rows) {
		try {
			out.set(row.name, JSON.parse(row.value));
		} catch {
			// kaputter Eintrag: wie nicht vorhanden behandeln
		}
	}
	return out;
}

export interface MediaRow {
	id: string;
	filename: string;
	mimeType: string;
	storageKey: string;
	width: number | null;
	height: number | null;
	alt: string | null;
}

export async function readMedia(db: DbLike, ids: string[]): Promise<Map<string, MediaRow>> {
	const unique = [...new Set(ids.filter(Boolean))];
	const out = new Map<string, MediaRow>();
	if (!unique.length) return out;
	const rows: Array<Record<string, unknown>> = await db
		.selectFrom("media")
		.select(["id", "filename", "mime_type", "storage_key", "width", "height", "alt", "status"])
		.where("id", "in", unique)
		.execute();
	for (const r of rows) {
		if (r.status !== "ready") continue;
		out.set(String(r.id), {
			id: String(r.id),
			filename: String(r.filename),
			mimeType: String(r.mime_type),
			storageKey: String(r.storage_key),
			width: typeof r.width === "number" ? r.width : null,
			height: typeof r.height === "number" ? r.height : null,
			alt: typeof r.alt === "string" ? r.alt : null,
		});
	}
	return out;
}

/** Gleiche URL wie EmDash für Einstellungs-Medien (resolveMediaReference) */
export const mediaFileUrl = (storageKey: string) => `/_emdash/api/media/file/${storageKey}`;
