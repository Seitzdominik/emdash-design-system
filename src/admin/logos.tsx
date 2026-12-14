/**
 * Logos: Hauptlogo (nur Anzeige, gepflegt in den EmDash-Einstellungen) und zwei optionale Varianten als
 * Verweis auf Bilder der Mediathek. Speichert sofort beim Auswählen bzw. Entfernen (eigener KV-Eintrag,
 * unabhängig vom Entwurf der übrigen Einstellungen).
 */
import { apiFetch, parseApiResponse } from "emdash/plugin-utils";
import * as React from "react";
import type { LogoSettings, MediaRef } from "../engine/logos";
import { Section } from "./fields";

const API = "/_emdash/api/plugins/design-system";
const MIME = "image/svg+xml,image/png,image/webp,image/jpeg,image/avif,image/gif";

interface ResolvedLogo {
	variant: "default" | "dark" | "print";
	fallback: boolean;
	mediaId: string;
	url: string;
	alt: string;
}
interface LogosResponse {
	logos: LogoSettings;
	revision: string | null;
	resolved: Record<"default" | "dark" | "print", ResolvedLogo | null>;
}
type SaveResponse = ({ ok: true } & LogosResponse) | { ok: false; error: string; message?: string };

interface MediaItem {
	id: string;
	filename: string;
	mimeType: string;
	url: string;
	alt?: string | null;
}

const VARIANTS = [
	{
		key: "dark" as const,
		title: "Logo for dark backgrounds",
		help: "Light version of your logo, e.g. for dark headers, footers or dark mode. PNG or WebP with a transparent background.",
		bg: "dark",
	},
	{
		key: "print" as const,
		title: "Logo for print & invoices",
		help: "Used on PDF invoices and in emails. Ideally a dark logo on white, as PNG or WebP (the media library does not accept SVG).",
		bg: "light",
	},
];

function MediaPicker(props: { onPick: (item: MediaItem) => void; onClose: () => void }) {
	const [items, setItems] = React.useState<MediaItem[]>([]);
	const [cursor, setCursor] = React.useState<string | null>(null);
	const [state, setState] = React.useState<"loading" | "ready" | "error">("loading");
	const [q, setQ] = React.useState("");

	const load = React.useCallback(async (next: string | null, query: string) => {
		setState("loading");
		try {
			const params = new URLSearchParams({ mimeType: MIME, limit: "48" });
			if (next) params.set("cursor", next);
			if (query.trim()) params.set("q", query.trim());
			const data = await parseApiResponse<{ items: MediaItem[]; nextCursor?: string | null }>(
				await apiFetch(`/_emdash/api/media?${params}`),
				"Could not load media",
			);
			setItems((prev) => (next ? [...prev, ...data.items] : data.items));
			setCursor(data.nextCursor ?? null);
			setState("ready");
		} catch {
			setState("error");
		}
	}, []);
	React.useEffect(() => void load(null, ""), [load]);
	React.useEffect(() => {
		const onKey = (e: KeyboardEvent) => e.key === "Escape" && props.onClose();
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [props]);

	return (
		<div className="dsa-modal" role="dialog" aria-modal="true" aria-label="Choose an image" onClick={props.onClose}>
			<div className="dsa-modal__box" onClick={(e) => e.stopPropagation()}>
				<div className="dsa-modal__head">
					<strong>Choose an image from the media library</strong>
					<button type="button" className="dsa-btn dsa-btn--sm" onClick={props.onClose}>
						Close
					</button>
				</div>
				<form
					className="dsa-modal__search"
					onSubmit={(e) => {
						e.preventDefault();
						void load(null, q);
					}}
				>
					<input className="dsa-input" placeholder="Search by file name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search media" />
					<button type="submit" className="dsa-btn dsa-btn--sm">
						Search
					</button>
				</form>
				{state === "error" ? <p className="dsa-msg dsa-msg--error">Could not load the media library.</p> : null}
				{state !== "error" && !items.length && state === "ready" ? (
					<p className="dsa-help">No images yet. Upload your logo under Media first, then choose it here.</p>
				) : null}
				<div className="dsa-mediagrid">
					{items.map((m) => (
						<button key={m.id} type="button" className="dsa-mediagrid__item" onClick={() => props.onPick(m)} title={m.filename}>
							<img src={m.url} alt={m.alt ?? ""} loading="lazy" />
							<span>{m.filename}</span>
						</button>
					))}
				</div>
				{cursor ? (
					<button type="button" className="dsa-btn dsa-btn--sm" disabled={state === "loading"} onClick={() => load(cursor, q)}>
						Load more
					</button>
				) : null}
				{state === "loading" ? <p className="dsa-help">Loading …</p> : null}
			</div>
		</div>
	);
}

function LogoTile(props: { logo: ResolvedLogo | null; bg: "light" | "dark" | "check"; empty: string }) {
	return (
		<div className={`dsa-logo dsa-logo--${props.bg}`}>
			{props.logo ? <img src={props.logo.url} alt={props.logo.alt} /> : <span className="dsa-help">{props.empty}</span>}
		</div>
	);
}

export function LogosTab() {
	const [data, setData] = React.useState<LogosResponse | null>(null);
	const [error, setError] = React.useState<string | null>(null);
	const [picking, setPicking] = React.useState<"dark" | "print" | null>(null);
	const [busy, setBusy] = React.useState(false);
	const [notice, setNotice] = React.useState<string | null>(null);

	const reload = React.useCallback(async () => {
		try {
			setData(await parseApiResponse<LogosResponse>(await apiFetch(`${API}/logos/get`), "Could not load logos"));
			setError(null);
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		}
	}, []);
	React.useEffect(() => void reload(), [reload]);

	const save = async (key: "dark" | "print", ref: MediaRef | null) => {
		if (!data) return;
		setBusy(true);
		setNotice(null);
		try {
			const logos = { ...data.logos, [key]: ref };
			const res = await parseApiResponse<SaveResponse>(
				await apiFetch(`${API}/logos/save`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ logos, revision: data.revision }),
				}),
				"Saving failed",
			);
			if (res.ok) {
				setData(res);
				setNotice("Saved.");
			} else if (res.error === "CONFLICT") {
				setError("The logos were changed somewhere else. Reloaded – please try again.");
				await reload();
			} else {
				setError(res.message ?? "Not saved.");
			}
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		}
		setBusy(false);
	};

	if (!data) {
		return error ? <div className="dsa-msg dsa-msg--error">{error}</div> : <p className="dsa-loading">Loading …</p>;
	}

	return (
		<>
			{error ? <div className="dsa-msg dsa-msg--error">{error}</div> : null}
			{notice ? (
				<div className="dsa-msg dsa-msg--ok" role="status">
					{notice}
				</div>
			) : null}
			<Section
				title="Main logo"
				intro={
					<>
						Your main logo is set in EmDash under <a href="/_emdash/admin/settings">Settings</a>. The variants below fall back to it.
					</>
				}
			>
				<LogoTile logo={data.resolved.default} bg="check" empty="No main logo set yet." />
			</Section>
			{VARIANTS.map((v) => {
				const own = data.logos[v.key];
				const shown = data.resolved[v.key];
				return (
					<Section
						key={v.key}
						title={v.title}
						intro={v.help}
						actions={
							<>
								<button type="button" className="dsa-btn dsa-btn--sm" disabled={busy} onClick={() => setPicking(v.key)}>
									{own ? "Replace" : "Choose image"}
								</button>
								{own ? (
									<button type="button" className="dsa-btn dsa-btn--sm" disabled={busy} onClick={() => save(v.key, null)}>
										Remove
									</button>
								) : null}
							</>
						}
					>
						<LogoTile logo={shown} bg={v.bg === "dark" ? "dark" : "light"} empty="Nothing to show yet." />
						<p className="dsa-help">
							{own && shown && !shown.fallback
								? "Own variant in use."
								: own
									? "The chosen image is no longer available – the main logo is used instead."
									: "Not set – the main logo is used."}
						</p>
					</Section>
				);
			})}
			{picking ? (
				<MediaPicker
					onClose={() => setPicking(null)}
					onPick={(m) => {
						const key = picking;
						setPicking(null);
						void save(key, { mediaId: m.id, ...(m.alt ? { alt: m.alt } : {}) });
					}}
				/>
			) : null}
		</>
	);
}
