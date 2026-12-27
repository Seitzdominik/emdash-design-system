/**
 * Design-System – Admin-Seite (nur Administratoren, Route-Permission plugins:manage).
 * Entwurf wird lokal bearbeitet und live in der Vorschau gezeigt; „Speichern“ schreibt
 * ihn auf den Server, der das CSS für die Website erzeugt.
 */
import { apiFetch, parseApiResponse } from "emdash/plugin-utils";
import * as React from "react";
import type { FontAssets, UploadedFont } from "../engine/fonts";
import { generateCss, type GeneratedCss } from "../engine/generate-css";
import { validateConfig, type DesignSystemConfig, type ValidationIssue } from "../engine/schema";
import { exportCoreFile, importCoreFile, type CoreReport } from "../io/core-format";
import { exportPresetJson, importPresetJson } from "../io/json-format";
import { download, Field, More, Section, Segmented, Toggle } from "./fields";
import { Preview, PreviewStyles } from "./preview";
import { ADMIN_CSS } from "./styles";
import { LogosTab } from "./logos";
import { ProposalCard } from "./proposal";
import { ButtonsTab, ColorsTab, FontsTab, LinksTab, RadiiTab, SpacingTab, TypeTab, type Update } from "./tabs";

const API = "/_emdash/api/plugins/design-system";

interface LoadResponse {
	saved: boolean;
	config: DesignSystemConfig;
	revision: string | null;
	defaults: DesignSystemConfig;
	fonts: FontAssets;
}

type SaveResponse = { ok: true; revision: string; config: DesignSystemConfig } | { ok: false; error: "INVALID" | "CONFLICT"; issues?: ValidationIssue[] };

const ICONS: Record<string, string> = {
	farben: "M12 22a10 10 0 1 1 10-10c0 2.5-2 3.5-3.5 3.5H16a2 2 0 0 0-1.5 3.3A2 2 0 0 1 12 22ZM7.5 11.5h.01M10.5 7.5h.01M15.5 8.5h.01",
	schriften: "M4 7V5h16v2M9 19h6M12 5v14",
	groessen: "M3 20 8 6l5 14M4.7 15h6.6M15 20l3-8 3 8M15.9 17.6h4.2",
	abstaende: "M3 4v16M21 4v16M7 12h10M10 9l-3 3 3 3M14 9l3 3-3 3",
	buttons: "M3 8.5A2.5 2.5 0 0 1 5.5 6h13A2.5 2.5 0 0 1 21 8.5v7a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 15.5ZM8 12h8",
	links: "M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7",
	rundungen: "M4 20v-8a8 8 0 0 1 8-8h8M4 20h0M20 4h0",
	logos: "M4 5h16v14H4ZM4 15l4.5-4.5 4 4L15 12l5 5M15.5 9h.01",
	daten: "M12 3v12M7 10l5 5 5-5M5 21h14",
	einstellungen: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z",
};

const TABS = [
	{ id: "farben", label: "Colors", intro: "Palette, color scheme and where each color is used." },
	{ id: "schriften", label: "Fonts", intro: "Fonts for headings and body text – all self-hosted." },
	{ id: "groessen", label: "Font sizes", intro: "Fluid font sizes from mobile to desktop." },
	{ id: "abstaende", label: "Spacing", intro: "Fluid spacing and the page layout." },
	{ id: "buttons", label: "Buttons & forms", intro: "How buttons look and behave, and how forms are styled." },
	{ id: "links", label: "Links", intro: "How links look in your text." },
	{ id: "rundungen", label: "Images & cards", intro: "Corners of images and cards." },
	{ id: "logos", label: "Logos", intro: "Logo variants for dark backgrounds, print and invoices. Saved right away." },
	{ id: "daten", label: "Import / Export", intro: "Back up, transfer or reset your settings.", bottom: true },
	{ id: "einstellungen", label: "Settings", intro: "Technical options for developers.", bottom: true },
] as const;
type TabId = (typeof TABS)[number]["id"];

function tabOfIssue(path: string): TabId {
	if (path.startsWith("colors") || path.startsWith("roles")) return "farben";
	if (/^typography\.(heading|body|headingWeight|displayWeight|lineHeight|letterSpacing)/.test(path)) return "schriften";
	if (path.startsWith("typography")) return "groessen";
	if (path.startsWith("spacing")) return "abstaende";
	if (path.startsWith("buttons") || path === "output.formStyles") return "buttons";
	if (path.startsWith("links")) return "links";
	if (path.startsWith("radii")) return "rundungen";
	if (path.startsWith("variablePrefix") || path.startsWith("meta") || path.startsWith("output")) return "einstellungen";
	if (path === "colorMode") return "farben";
	return "daten";
}

function describeIssue(issue: ValidationIssue, config: DesignSystemConfig): string {
	const m = /^colors\.(\d+)\.(\w+)/.exec(issue.path);
	if (m) {
		const c = config.colors[Number(m[1])];
		const field = { slug: "Variable name", label: "Name", light: "Light", dark: "Dark" }[m[2]] ?? m[2];
		return `Color “${c?.label ?? m[1]}” – ${field}: ${issue.message}`;
	}
	const tab = TABS.find((t) => t.id === tabOfIssue(issue.path))?.label ?? "";
	return `${tab}: ${issue.message}`;
}

const cfgKey = (c: DesignSystemConfig) => JSON.stringify({ ...c, meta: { ...c.meta, updatedAt: "" } });

function DesignSystemPage() {
	const [load, setLoad] = React.useState<{ status: "loading" } | { status: "error"; message: string } | { status: "ready" }>({ status: "loading" });
	const [draft, setDraft] = React.useState<DesignSystemConfig | null>(null);
	const [saved, setSaved] = React.useState<{ config: DesignSystemConfig; revision: string | null; exists: boolean } | null>(null);
	const [defaults, setDefaults] = React.useState<DesignSystemConfig | null>(null);
	const [fonts, setFonts] = React.useState<FontAssets>({ catalog: [], catalogUrls: {}, uploads: [] });
	const [tab, setTab] = React.useState<TabId>("farben");
	const [mode, setMode] = React.useState<"light" | "dark">("light");
	const [viewport, setViewport] = React.useState<"desktop" | "tablet" | "mobile">("desktop");
	const [showPreview, setShowPreview] = React.useState<boolean>(() => {
		try {
			const v = window.localStorage.getItem("dsa-preview");
			if (v !== null) return v === "1";
		} catch {
			/* kein Speicher */
		}
		return window.innerWidth >= 1500;
	});
	const togglePreview = (on: boolean) => {
		setShowPreview(on);
		try {
			window.localStorage.setItem("dsa-preview", on ? "1" : "0");
		} catch {
			/* egal */
		}
	};
	const previewSuggestion = React.useCallback((config: DesignSystemConfig | null) => {
		setSuggested(config);
		// Nur öffnen, nicht als Vorliebe merken
		if (config) setShowPreview(true);
	}, []);
	const [busy, setBusy] = React.useState(false);
	const [message, setMessage] = React.useState<{ kind: "ok" | "error" | "warn"; text: string; list?: string[] } | null>(null);
	/** Vorschlag der KI in der Live-Vorschau (statt des Entwurfs) */
	const [suggested, setSuggested] = React.useState<DesignSystemConfig | null>(null);
	const previewRef = React.useRef<HTMLElement>(null);
	// Auf schmalen Bildschirmen liegt die Vorschau unter dem Editor: hinspringen (sonst ist sie schon sichtbar)
	React.useEffect(() => {
		if (suggested) previewRef.current?.scrollIntoView({ block: "nearest" });
	}, [suggested]);
	const lastGood = React.useRef<GeneratedCss | null>(null);

	const reload = React.useCallback(async () => {
		setLoad({ status: "loading" });
		try {
			const data = await parseApiResponse<LoadResponse>(await apiFetch(`${API}/config/get`), "Could not load settings");
			setDraft(data.config);
			setSaved({ config: data.config, revision: data.revision, exists: data.saved });
			setDefaults(data.defaults);
			setFonts(data.fonts ?? { catalog: [], catalogUrls: {}, uploads: [] });
			setLoad({ status: "ready" });
		} catch (err) {
			setLoad({ status: "error", message: err instanceof Error ? err.message : String(err) });
		}
	}, []);
	React.useEffect(() => void reload(), [reload]);

	const update: Update = React.useCallback((fn) => {
		setDraft((d) => {
			if (!d) return d;
			const next = structuredClone(d);
			fn(next);
			return next;
		});
	}, []);

	const validation = React.useMemo(() => (draft ? validateConfig(draft) : null), [draft]);
	const issues = validation && !validation.ok ? validation.issues : [];
	const generated = React.useMemo(() => {
		if (!validation?.ok) return lastGood.current;
		try {
			lastGood.current = generateCss(validation.config, { fonts, scope: ".ds-preview" });
		} catch {
			/* letzte gültige Vorschau behalten */
		}
		return lastGood.current;
	}, [validation, fonts]);

	const suggestedCss = React.useMemo(() => {
		if (!suggested) return null;
		try {
			return generateCss(suggested, { fonts, scope: ".ds-preview" });
		} catch {
			return null;
		}
	}, [suggested, fonts]);

	const dirty = !!draft && !!saved && cfgKey(draft) !== cfgKey(saved.config);
	React.useEffect(() => {
		if (!dirty) return;
		const warn = (e: BeforeUnloadEvent) => e.preventDefault();
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [dirty]);

	const save = async () => {
		if (!draft || !saved || !validation?.ok) return;
		setBusy(true);
		setMessage(null);
		try {
			const res = await apiFetch(`${API}/config/save`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ config: draft, revision: saved.revision }),
			});
			const data = await parseApiResponse<SaveResponse>(res, "Saving failed");
			if (data.ok) {
				setSaved({ config: data.config, revision: data.revision, exists: true });
				setDraft(data.config);
				const weak = generated?.contrast.filter((c) => !c.ok).length ?? 0;
				setMessage({
					kind: weak ? "warn" : "ok",
					text: weak ? `Saved – your website is updated. Note: ${weak} contrast check${weak === 1 ? "" : "s"} failed.` : "Saved – your website is updated.",
				});
			} else if (data.error === "CONFLICT") {
				setMessage({ kind: "error", text: "The settings were saved somewhere else in the meantime. Please reload the page (export your changes first if needed)." });
			} else {
				setMessage({ kind: "error", text: "Not saved – please check your entries:", list: (data.issues ?? []).map((i) => describeIssue(i, draft)) });
			}
		} catch (err) {
			setMessage({ kind: "error", text: err instanceof Error ? err.message : String(err) });
		}
		setBusy(false);
	};

	const upload = async (file: File, meta: { family: string; weight: string; style: string }): Promise<string | null> => {
		const q = new URLSearchParams({ filename: file.name, family: meta.family, weight: meta.weight, style: meta.style, contentType: file.type });
		try {
			const res = await apiFetch(`${API}/fonts/upload?${q}`, { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: file });
			const data = await parseApiResponse<{ ok: true; uploads: UploadedFont[] } | { ok: false; error: string }>(res, "Upload failed");
			if (!data.ok) return data.error;
			setFonts((f) => ({ ...f, uploads: data.uploads }));
			return null;
		} catch (err) {
			return err instanceof Error ? err.message : String(err);
		}
	};

	const removeFont = async (font: UploadedFont): Promise<string | null> => {
		if (draft) {
			const lastOfFamily = fonts.uploads.filter((u) => u.family === font.family).length === 1;
			const inUse = (["heading", "body"] as const).some((r) => draft.typography[r].source === "upload" && draft.typography[r].family === font.family);
			if (lastOfFamily && inUse) return `“${font.family}” is still selected in your draft. Please choose a different font first.`;
		}
		try {
			const res = await apiFetch(`${API}/fonts/delete`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: font.id }) });
			const data = await parseApiResponse<{ ok: true; uploads: UploadedFont[] } | { ok: false; error: string }>(res, "Delete failed");
			if (!data.ok) return data.error;
			setFonts((f) => ({ ...f, uploads: data.uploads }));
			return null;
		} catch (err) {
			return err instanceof Error ? err.message : String(err);
		}
	};

	const resetServer = async () => {
		if (!window.confirm("Delete all Design System settings? Your website will look exactly like the template again. Uploaded fonts are kept.")) return;
		setBusy(true);
		try {
			await parseApiResponse(await apiFetch(`${API}/config/reset`, { method: "POST" }), "Reset failed");
			await reload();
			setMessage({ kind: "ok", text: "Reset – your website uses the template values again." });
		} catch (err) {
			setMessage({ kind: "error", text: err instanceof Error ? err.message : String(err) });
		}
		setBusy(false);
	};

	if (load.status !== "ready" || !draft || !saved || !defaults) {
		return (
			<div className="dsa">
				<style>{ADMIN_CSS}</style>
				{load.status === "error" ? (
					<div className="dsa-msg dsa-msg--error">
						{load.message}{" "}
						<button type="button" className="dsa-btn dsa-btn--sm" onClick={reload}>
							Try again
						</button>
					</div>
				) : (
					<p className="dsa-loading">Loading …</p>
				)}
			</div>
		);
	}

	const issueCount = (id: TabId) => issues.filter((i) => tabOfIssue(i.path) === id).length;
	const failing = generated?.contrast.filter((c) => !c.ok).length ?? 0;
	const tabProps = { config: draft, update, issues, generated, fonts };
	const current = TABS.find((t) => t.id === tab)!;
	const previewConfig = suggested ?? (validation?.ok ? validation.config : draft);
	const previewCss = suggested ? suggestedCss : generated;
	const previewMode = previewConfig.colorMode === "both" ? mode : previewConfig.colorMode;
	const navButton = (t: (typeof TABS)[number]) => {
		const n = issueCount(t.id) || (t.id === "farben" && failing ? failing : 0);
		return (
			<button key={t.id} type="button" aria-current={tab === t.id ? "page" : undefined} onClick={() => setTab(t.id)}>
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
					<path d={ICONS[t.id]} />
				</svg>
				{t.label}
				{n ? <span className="dsa-badge" title={issueCount(t.id) ? "Check your entries" : "Contrast warnings"}>{n}</span> : null}
			</button>
		);
	};

	return (
		<div className="dsa">
			<style>{ADMIN_CSS}</style>
			<PreviewStyles draft={draft} config={previewConfig} generated={previewCss} fonts={fonts} />
			<header className="dsa-head">
				<div>
					<h2>Design System</h2>
					<p>{saved.exists ? "Your settings are live on the website." : "Nothing saved yet – your website uses the template values."}</p>
				</div>
				<div className="dsa-actions">
					<span className={`dsa-status${dirty ? " dsa-status--dirty" : ""}`}>{dirty ? "Unsaved changes" : "All saved"}</span>
					<button type="button" className={`dsa-btn dsa-btn--sm${showPreview ? " is-on" : ""}`} aria-pressed={showPreview} onClick={() => togglePreview(!showPreview)}>
						Preview
					</button>
					<button type="button" className="dsa-btn" disabled={!dirty || busy} onClick={() => (setDraft(saved.config), setMessage(null))}>
						Discard
					</button>
					<button type="button" className="dsa-btn dsa-btn--primary" disabled={(!dirty && saved.exists) || busy || issues.length > 0} onClick={save}>
						{busy ? "Saving …" : "Save"}
					</button>
				</div>
			</header>
			<div className={`dsa-shell${showPreview ? " dsa-shell--preview" : ""}`}>
				<nav className="dsa-nav" aria-label="Sections">
					{TABS.filter((t) => !("bottom" in t)).map(navButton)}
					<div className="dsa-nav__sep" />
					{TABS.filter((t) => "bottom" in t).map(navButton)}
				</nav>
				<main className="dsa-main">
					<ProposalCard
						revision={saved.revision}
						dirty={dirty}
						previewing={suggested !== null}
						onPreview={previewSuggestion}
						onApplied={async () => {
							setSuggested(null);
							await reload();
							setMessage({ kind: "ok", text: "Suggestion applied – your website is updated." });
						}}
					/>
					<div className="dsa-pagehead">
						<h2>{current.label}</h2>
						<p>{current.intro}</p>
					</div>
					{message ? (
						<div className={`dsa-msg dsa-msg--${message.kind}`} role="status">
							{message.text}
							{message.list?.length ? (
								<ul>
									{message.list.map((t) => (
										<li key={t}>{t}</li>
									))}
								</ul>
							) : null}
						</div>
					) : null}
					{issues.length ? (
						<div className="dsa-msg dsa-msg--error" role="alert">
							Please fix the following so you can save:
							<ul>
								{issues.slice(0, 8).map((i) => (
									<li key={i.path + i.message}>{describeIssue(i, draft)}</li>
								))}
							</ul>
						</div>
					) : null}
					{tab === "farben" ? <ColorsTab {...tabProps} /> : null}
					{tab === "schriften" ? <FontsTab {...tabProps} onUpload={upload} onDelete={removeFont} /> : null}
					{tab === "groessen" ? <TypeTab {...tabProps} /> : null}
					{tab === "abstaende" ? <SpacingTab {...tabProps} /> : null}
					{tab === "buttons" ? <ButtonsTab {...tabProps} /> : null}
					{tab === "links" ? <LinksTab {...tabProps} /> : null}
					{tab === "rundungen" ? <RadiiTab {...tabProps} /> : null}
					{tab === "logos" ? <LogosTab /> : null}
					{tab === "daten" ? (
						<DataTab config={draft} defaults={defaults} fonts={fonts} setDraft={setDraft} onReset={resetServer} savedExists={saved.exists} busy={busy} />
					) : null}
					{tab === "einstellungen" ? <SettingsTab config={draft} generated={generated} update={update} /> : null}
				</main>
				{showPreview ? (
					<aside ref={previewRef} className="dsa-side" aria-label="Preview">
						<div className="dsa-preview-wrap">
							<div className="dsa-preview-bar">
								<strong>{suggested ? "Preview of the AI suggestion" : "Preview"}</strong>
								<div className="dsa-actions" style={{ gap: 6 }}>
									<Segmented
										label="Screen"
										value={viewport}
										options={[
											{ value: "desktop", label: "Desktop" },
											{ value: "tablet", label: "Tablet" },
											{ value: "mobile", label: "Mobile" },
										]}
										onChange={setViewport}
									/>
									{previewConfig.colorMode === "both" ? (
										<Segmented
											label="Color scheme"
											value={mode}
											options={[
												{ value: "light", label: "Light" },
												{ value: "dark", label: "Dark" },
											]}
											onChange={setMode}
										/>
									) : null}
								</div>
							</div>
							<div className="dsa-preview-scroll">
								<Preview
									config={previewConfig}
									generated={previewCss}
									fonts={fonts}
									mode={previewMode}
									width={viewport === "tablet" ? 768 : viewport === "mobile" ? 390 : null}
								/>
							</div>
						</div>
					</aside>
				) : null}
			</div>
		</div>
	);
}

function ReportList(props: { title: string; items: string[] }) {
	if (!props.items.length) return null;
	return (
		<>
			<h4>{props.title}</h4>
			<ul>
				{props.items.map((l) => (
					<li key={l}>{l}</li>
				))}
			</ul>
		</>
	);
}

function DataTab(props: {
	config: DesignSystemConfig;
	defaults: DesignSystemConfig;
	fonts: FontAssets;
	setDraft: (c: DesignSystemConfig) => void;
	onReset: () => void;
	savedExists: boolean;
	busy: boolean;
}) {
	const { config } = props;
	const [report, setReport] = React.useState<{ title: string; kind: "ok" | "error"; core?: CoreReport; lines?: string[] } | null>(null);
	const jsonRef = React.useRef<HTMLInputElement>(null);
	const coreRef = React.useRef<HTMLInputElement>(null);
	const stamp = new Date().toISOString().slice(0, 10);

	const onFile = async (kind: "json" | "core", file: File | undefined) => {
		if (!file) return;
		const text = await file.text();
		if (kind === "json") {
			const r = importPresetJson(text);
			if (r.ok) {
				props.setDraft(r.config);
				setReport({ title: `“${file.name}” loaded – not saved yet.`, kind: "ok", lines: r.report });
			} else setReport({ title: r.error, kind: "error", lines: r.issues?.slice(0, 8).map((i) => `${i.path}: ${i.message}`) });
		} else {
			const r = importCoreFile(text, config, props.fonts.catalog);
			if (r.ok) {
				props.setDraft(r.config);
				setReport({ title: `“${file.name}” imported – not saved yet. Please check the preview, then save.`, kind: "ok", core: r.report });
			} else setReport({ title: r.error, kind: "error", lines: r.issues?.slice(0, 8).map((i) => `${i.path}: ${i.message}`) });
		}
		if (jsonRef.current) jsonRef.current.value = "";
		if (coreRef.current) coreRef.current.value = "";
	};

	return (
		<>
			{report ? (
				<div className={`dsa-msg dsa-msg--${report.kind} dsa-report`}>
					<strong>{report.title}</strong>
					{report.lines?.length ? (
						<ul>
							{report.lines.map((l) => (
								<li key={l}>{l}</li>
							))}
						</ul>
					) : null}
					{report.core ? (
						<>
							<ReportList title="Imported" items={report.core.applied} />
							<ReportList title="Notes" items={report.core.notes} />
							<ReportList title="Not imported" items={report.core.skipped} />
						</>
					) : null}
				</div>
			) : null}
			<Section title="Back up & transfer" intro="The preset file contains all settings – as a backup or for your next EmDash website. Importing replaces your draft; nothing is saved until you click “Save”.">
				<div className="dsa-actions">
					<button type="button" className="dsa-btn" onClick={() => download(`design-system-${stamp}.json`, exportPresetJson(config, config.meta.name), "application/json")}>
						Download preset
					</button>
					<button type="button" className="dsa-btn" onClick={() => jsonRef.current?.click()}>
						Load preset …
					</button>
					<input ref={jsonRef} type="file" accept=".json,application/json" hidden onChange={(e) => onFile("json", e.target.files?.[0])} />
				</div>
			</Section>
			<Section title="CoreFramework" intro="Exchange settings with CoreFramework using .core files. Colors and scales are transferred; components and custom stylesheets are not – the report shows the details.">
				<div className="dsa-actions">
					<button
						type="button"
						className="dsa-btn"
						onClick={() => {
							const { file, report: lines } = exportCoreFile(config, config.meta.name);
							download(`design-system-${stamp}.core`, file, "text/plain;charset=utf-8");
							setReport({ title: ".core file created.", kind: "ok", lines });
						}}
					>
						Download .core
					</button>
					<button type="button" className="dsa-btn" onClick={() => coreRef.current?.click()}>
						Load .core file …
					</button>
					<input ref={coreRef} type="file" accept=".core,.json,text/plain" hidden onChange={(e) => onFile("core", e.target.files?.[0])} />
				</div>
			</Section>
			<Section title="Reset">
				<div className="dsa-stack">
					<div className="dsa-row" style={{ justifyContent: "space-between" }}>
						<div>
							<strong>Reset draft to template</strong>
							<span className="dsa-help">Sets all fields back to the template values. Takes effect after “Save”.</span>
						</div>
						<button
							type="button"
							className="dsa-btn"
							onClick={() => (props.setDraft(structuredClone(props.defaults)), setReport({ title: "Draft reset to template – not saved yet.", kind: "ok" }))}
						>
							Reset to template
						</button>
					</div>
					<div className="dsa-row" style={{ justifyContent: "space-between" }}>
						<div>
							<strong>Delete settings</strong>
							<span className="dsa-help">Removes everything saved right away – your website will look exactly like the template. Uploaded fonts are kept.</span>
						</div>
						<button type="button" className="dsa-btn dsa-btn--danger" disabled={!props.savedExists || props.busy} onClick={props.onReset}>
							Delete settings
						</button>
					</div>
				</div>
			</Section>
		</>
	);
}

function SettingsTab(props: { config: DesignSystemConfig; generated: GeneratedCss | null; update: Update }) {
	const { config, update } = props;
	const prefixOk = /^(?:[a-z][a-z0-9]{0,9}-)?$/.test(config.variablePrefix);
	return (
		<>
			<Section title="CSS variables">
				<div className="dsa-grid dsa-grid--2">
					<Field
						label="Prefix"
						error={prefixOk ? undefined : "Lowercase letters/digits, starts with a letter, ends with “-” (e.g. ds-)"}
						help="Empty = names as in CoreFramework (--primary, --text-m). With a prefix, e.g. --ds-primary."
					>
						{(id) => (
							<input
								id={id}
								className="dsa-input dsa-mono"
								value={config.variablePrefix}
								maxLength={11}
								placeholder="no prefix"
								onChange={(e) => {
									const v = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
									update((d) => (d.variablePrefix = v));
								}}
							/>
						)}
					</Field>
					<Field label="Preset name" help="Shown in exported files.">
						{(id) => <input id={id} className="dsa-input" value={config.meta.name ?? ""} maxLength={80} onChange={(e) => update((d) => (d.meta.name = e.target.value || undefined))} />}
					</Field>
				</div>
				{props.generated ? (
					<More label={`Show all ${props.generated.variables.length} variables`}>
						<div className="dsa-vars">{props.generated.variables.join("\n")}</div>
					</More>
				) : null}
			</Section>
			<Section title="Utility classes">
				<Toggle
					checked={config.output.utilityClasses}
					onChange={(on) => update((d) => (d.output.utilityClasses = on))}
					label="Output CoreFramework utility classes"
					help="Classes like .bg-primary, .text-l or .padding-m for your own blocks. Makes the CSS larger – only turn on if you use them."
				/>
			</Section>
		</>
	);
}

export const pages = { "/": DesignSystemPage };
