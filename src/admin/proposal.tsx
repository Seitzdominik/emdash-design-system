/**
 * Karte „AI suggestion“: zeigt den gespeicherten Vorschlag der KI mit allen Unterschieden. Erst „Apply“ ändert die
 * Website. Ohne Vorschlag erscheint nichts.
 */
import { apiFetch, parseApiResponse } from "emdash/plugin-utils";
import * as React from "react";
import type { DiffRow, DiffValue } from "../engine/proposal";
import type { DesignSystemConfig, ValidationIssue } from "../engine/schema";
import type { ProposalView } from "../proposals";

type ActionResponse = { ok: true } | { ok: false; error: "INVALID" | "CONFLICT" | "GONE"; issues?: ValidationIssue[] };

function Value(props: { value: DiffValue | null }) {
	if (!props.value) return <span className="dsa-diff__none">new</span>;
	return (
		<span className="dsa-diff__value">
			{props.value.swatch ? <span className="dsa-diff__swatch" style={{ background: props.value.swatch }} aria-hidden /> : null}
			{props.value.text}
		</span>
	);
}

function DiffList(props: { rows: DiffRow[] }) {
	const areas = [...new Set(props.rows.map((r) => r.area))];
	return (
		<div className="dsa-diff">
			{areas.map((area) => (
				<section key={area}>
					<h4>{area}</h4>
					<ul>
						{props.rows
							.filter((r) => r.area === area)
							.map((r) => (
								<li key={r.path}>
									<span className="dsa-diff__label">
										{r.label}
										{r.changedSince ? <span className="dsa-chip dsa-chip--warn">Changed since the suggestion</span> : null}
									</span>
									<span className="dsa-diff__change">
										<Value value={r.from} />
										<span aria-hidden>→</span>
										<span className="dsa-sr">becomes</span>
										<Value value={r.to} />
									</span>
								</li>
							))}
					</ul>
				</section>
			))}
		</div>
	);
}

export function ProposalCard(props: {
	/** Revision der gespeicherten Einstellungen: nach jedem Speichern neu vergleichen */
	revision: string | null;
	/** Ungespeicherte Änderungen im Editor */
	dirty: boolean;
	previewing: boolean;
	onPreview: (config: DesignSystemConfig | null) => void;
	onApplied: () => Promise<void>;
}) {
	const { onPreview } = props;
	const [proposal, setProposal] = React.useState<ProposalView | null>(null);
	const [busy, setBusy] = React.useState(false);
	const [notice, setNotice] = React.useState<{ kind: "ok" | "error" | "warn"; text: string } | null>(null);

	const load = React.useCallback(async () => {
		try {
			const data = await parseApiResponse<{ proposal: ProposalView | null }>(await apiFetch("/_emdash/api/plugins/design-system/proposal/get"), "Could not load the AI suggestion");
			setProposal(data.proposal);
			onPreview(null);
		} catch (err) {
			setNotice({ kind: "error", text: err instanceof Error ? err.message : String(err) });
		}
	}, [onPreview]);
	React.useEffect(() => void load(), [load, props.revision]);

	const act = async (action: "apply" | "discard") => {
		if (!proposal) return;
		setBusy(true);
		setNotice(null);
		try {
			const res = await apiFetch(`/_emdash/api/plugins/design-system/proposal/${action}`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ id: proposal.id, revision: proposal.revision }),
			});
			const data = await parseApiResponse<ActionResponse>(res, action === "apply" ? "The suggestion was not applied" : "The suggestion was not discarded");
			if (data.ok && action === "apply") return await props.onApplied();
			if (data.ok) setNotice({ kind: "ok", text: "Suggestion discarded. Your website was not changed." });
			else if (data.error === "CONFLICT") setNotice({ kind: "warn", text: "Nothing was changed: the settings were saved in the meantime. The differences below are now up to date, please check them again." });
			else if (data.error === "GONE") setNotice({ kind: "warn", text: "Nothing was changed: this suggestion was replaced or removed in the meantime." });
			else setNotice({ kind: "error", text: "Nothing was changed: this suggestion no longer fits your settings." });
			await load();
		} catch (err) {
			setNotice({ kind: "error", text: err instanceof Error ? err.message : String(err) });
		} finally {
			setBusy(false);
		}
	};

	const message = notice ? (
		<div className={`dsa-msg dsa-msg--${notice.kind}`} role="status">
			{notice.text}
		</div>
	) : null;
	if (!proposal) return message;

	const { differences, contrastFailed, issues } = proposal;
	const blocked = issues.length > 0;
	const nothingLeft = !blocked && differences.length === 0;
	return (
		<section className="dsa-card dsa-proposal" aria-label="AI suggestion">
			<header className="dsa-card__head">
				<div>
					<h3>AI suggestion</h3>
					<p className="dsa-intro">
						From {new Date(proposal.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}. Your website only changes when you click “Apply”.
					</p>
				</div>
				<div className="dsa-actions">
					{proposal.config && !nothingLeft ? (
						<button type="button" className={`dsa-btn${props.previewing ? " is-on" : ""}`} aria-pressed={props.previewing} onClick={() => onPreview(props.previewing ? null : proposal.config)}>
							{props.previewing ? "Stop preview" : "Preview"}
						</button>
					) : null}
					<button type="button" className="dsa-btn" disabled={busy} onClick={() => act("discard")}>
						Discard
					</button>
					<button type="button" className="dsa-btn dsa-btn--primary" disabled={busy || blocked || nothingLeft || props.dirty} onClick={() => act("apply")}>
						Apply
					</button>
				</div>
			</header>
			<div className="dsa-stack">
				{message}
				<p className="dsa-proposal__note">{proposal.note}</p>
				{props.dirty ? <div className="dsa-msg dsa-msg--warn">You have unsaved changes. Save or discard them at the top before you apply the suggestion.</div> : null}
				{proposal.outdated && !blocked && !nothingLeft ? (
					<div className="dsa-msg dsa-msg--warn">
						Your settings have changed since this suggestion was made. The list compares it with your current settings, and “Apply” only changes what is listed.
					</div>
				) : null}
				{nothingLeft ? <div className="dsa-msg dsa-msg--ok">Your settings already match this suggestion. You can discard it.</div> : null}
				{blocked ? (
					<div className="dsa-msg dsa-msg--error">
						This suggestion no longer fits your settings and cannot be applied:
						<ul>
							{issues.slice(0, 8).map((i) => (
								<li key={i.path + i.message}>{i.message}</li>
							))}
						</ul>
					</div>
				) : null}
				{contrastFailed.length ? (
					<div className="dsa-msg dsa-msg--warn">
						With this suggestion, {contrastFailed.length === 1 ? "1 contrast check fails" : `${contrastFailed.length} contrast checks fail`}:
						<ul>
							{contrastFailed.map((c) => (
								<li key={c.mode + c.label}>
									{c.label} ({c.mode}): {c.ratio} : 1, needs {c.required} : 1
								</li>
							))}
						</ul>
					</div>
				) : null}
				{differences.length ? <DiffList rows={differences} /> : null}
			</div>
		</section>
	);
}
