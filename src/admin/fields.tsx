/**
 * Kleine, abhängigkeitsfreie Eingabe-Bausteine für das Admin (reines React, Stile in styles.ts).
 */
import * as React from "react";
import { HEX_RE } from "../engine/schema";
import { formatOklch, parseOklch } from "../engine/oklch";

let uid = 0;
const useId = () => React.useMemo(() => `dsa-${++uid}`, []);

export function Field(props: { label: string; help?: React.ReactNode; error?: string; children: (id: string) => React.ReactNode; wide?: boolean }) {
	const id = useId();
	return (
		<div className={`dsa-field${props.wide ? " dsa-field--wide" : ""}${props.error ? " dsa-field--error" : ""}`}>
			<label htmlFor={id} className="dsa-label">
				{props.label}
			</label>
			{props.children(id)}
			{props.error ? <p className="dsa-error">{props.error}</p> : props.help ? <p className="dsa-help">{props.help}</p> : null}
		</div>
	);
}

export function NumberInput(props: {
	id?: string;
	value: number;
	onChange: (v: number) => void;
	min?: number;
	max?: number;
	step?: number;
	unit?: string;
	width?: number;
	/** +/–-Knöpfe anzeigen (Standard: an) */
	stepper?: boolean;
}) {
	const [text, setText] = React.useState(String(props.value));
	React.useEffect(() => setText(String(props.value)), [props.value]);
	const clamp = (n: number) => Math.min(props.max ?? Infinity, Math.max(props.min ?? -Infinity, n));
	const commit = (raw: string) => {
		const n = Number.parseFloat(raw.replace(",", "."));
		if (!Number.isFinite(n)) return setText(String(props.value));
		const clamped = clamp(n);
		setText(String(clamped));
		if (clamped !== props.value) props.onChange(clamped);
	};
	const nudge = (dir: 1 | -1, big = false) => commit(String(Math.round((props.value + (props.step ?? 1) * (big ? 10 : 1) * dir) * 1000) / 1000));
	return (
		<span className="dsa-num" style={props.width ? { width: props.width } : undefined}>
			<input
				id={props.id}
				className="dsa-input"
				inputMode="decimal"
				value={text}
				onChange={(e) => {
					setText(e.target.value);
					const n = Number.parseFloat(e.target.value.replace(",", "."));
					if (Number.isFinite(n) && n >= (props.min ?? -Infinity) && n <= (props.max ?? Infinity)) props.onChange(n);
				}}
				onBlur={(e) => commit(e.target.value)}
				onKeyDown={(e) => {
					if (e.key === "ArrowUp" || e.key === "ArrowDown") {
						e.preventDefault();
						nudge(e.key === "ArrowUp" ? 1 : -1, e.shiftKey);
					}
				}}
			/>
			{props.unit ? <span className="dsa-unit">{props.unit}</span> : null}
			{props.stepper !== false ? (
				<span className="dsa-stepper">
					<button type="button" tabIndex={-1} aria-label="Increase" onClick={() => nudge(1)}>
						+
					</button>
					<button type="button" tabIndex={-1} aria-label="Decrease" onClick={() => nudge(-1)}>
						–
					</button>
				</span>
			) : null}
		</span>
	);
}

export function Select<T extends string | number>(props: {
	id?: string;
	value: T;
	options: Array<{ value: T; label: string; disabled?: boolean }>;
	onChange: (v: T) => void;
	width?: number;
}) {
	return (
		<select
			id={props.id}
			className="dsa-input dsa-select"
			style={props.width ? { width: props.width } : undefined}
			value={String(props.value)}
			onChange={(e) => {
				const opt = props.options.find((o) => String(o.value) === e.target.value);
				if (opt) props.onChange(opt.value);
			}}
		>
			{props.options.map((o) => (
				<option key={String(o.value)} value={String(o.value)} disabled={o.disabled}>
					{o.label}
				</option>
			))}
		</select>
	);
}

/** Schalter mit Titel und optionaler Erklärung (wie die Optionen im CoreFramework). */
export function Toggle(props: { checked: boolean; onChange: (v: boolean) => void; label: React.ReactNode; help?: React.ReactNode; boxed?: boolean }) {
	const id = useId();
	return (
		<div className={`dsa-toggle${props.boxed ? " dsa-toggle--boxed" : ""}`}>
			<input id={id} type="checkbox" role="switch" className="dsa-switch" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} />
			<label htmlFor={id}>
				<span className="dsa-toggle__title">{props.label}</span>
				{props.help ? <span className="dsa-help">{props.help}</span> : null}
			</label>
		</div>
	);
}

export function Segmented<T extends string>(props: { value: T; options: Array<{ value: T; label: React.ReactNode; title?: string }>; onChange: (v: T) => void; label?: string; full?: boolean }) {
	return (
		<div className={`dsa-seg${props.full ? " dsa-seg--full" : ""}`} role="radiogroup" aria-label={props.label}>
			{props.options.map((o) => (
				<button
					key={o.value}
					type="button"
					role="radio"
					title={o.title}
					aria-checked={props.value === o.value}
					className={props.value === o.value ? "is-active" : ""}
					onClick={() => props.onChange(o.value)}
				>
					{o.label}
				</button>
			))}
		</div>
	);
}

/** Eingabe als #rrggbb oder oklch(L C H); gespeichert wird immer Hex. */
export function parseColorInput(raw: string): string | null {
	const v = raw.trim().toLowerCase();
	const short = /^#?([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(v);
	if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
	const long = /^#?([0-9a-f]{6}|[0-9a-f]{8})$/.exec(v);
	if (long) return `#${long[1]}`;
	if (v.startsWith("oklch")) return parseOklch(v);
	return null;
}

/** Farbfläche, die beim Klick den Farbwähler des Browsers öffnet. */
export function SwatchPicker(props: { value: string; onChange: (hex: string) => void; label: string; size?: "sm" | "md"; title?: string }) {
	return (
		<span className={`dsa-swatchpick dsa-swatchpick--${props.size ?? "md"}`} style={{ background: props.value }} title={props.title ?? props.label}>
			<input type="color" aria-label={`${props.label} – color picker`} value={props.value.slice(0, 7)} onChange={(e) => props.onChange(e.target.value)} />
		</span>
	);
}

/** Textfeld für Hex/OKLCH; übernimmt gültige Werte sofort, ungültige werden markiert. */
export function ColorText(props: { id?: string; value: string; onChange: (hex: string) => void; label: string }) {
	const [text, setText] = React.useState(props.value);
	const [bad, setBad] = React.useState(false);
	React.useEffect(() => {
		setText(props.value);
		setBad(false);
	}, [props.value]);
	const commit = (raw: string) => {
		const hex = parseColorInput(raw);
		if (!hex || !HEX_RE.test(hex)) return setBad(true);
		setBad(false);
		if (hex !== props.value) props.onChange(hex);
		else setText(hex);
	};
	return (
		<input
			id={props.id}
			aria-label={props.label}
			className={`dsa-input dsa-mono dsa-colortext${bad ? " is-invalid" : ""}`}
			value={text}
			spellCheck={false}
			title={`${formatOklch(props.value)} – enter as hex or oklch(…)`}
			aria-invalid={bad}
			onClick={(e) => e.stopPropagation()}
			onChange={(e) => {
				setText(e.target.value);
				const hex = parseColorInput(e.target.value);
				if (hex && HEX_RE.test(hex)) {
					setBad(false);
					props.onChange(hex);
				}
			}}
			onBlur={(e) => commit(e.target.value)}
			onKeyDown={(e) => e.key === "Enter" && commit((e.target as HTMLInputElement).value)}
		/>
	);
}

export function ColorInput(props: { id?: string; value: string; onChange: (hex: string) => void; label: string }) {
	return (
		<span className="dsa-color">
			<SwatchPicker value={props.value} onChange={props.onChange} label={props.label} size="sm" />
			<ColorText id={props.id} value={props.value} onChange={props.onChange} label={props.label} />
		</span>
	);
}

export function Section(props: { title: string; intro?: React.ReactNode; children: React.ReactNode; actions?: React.ReactNode; flush?: boolean }) {
	return (
		<section className={`dsa-card${props.flush ? " dsa-card--flush" : ""}`}>
			<header className="dsa-card__head">
				<div>
					<h3>{props.title}</h3>
					{props.intro ? <p className="dsa-intro">{props.intro}</p> : null}
				</div>
				{props.actions ? <div className="dsa-actions">{props.actions}</div> : null}
			</header>
			{props.children}
		</section>
	);
}

/** Aufklappbarer Bereich für selten gebrauchte Einstellungen. */
export function More(props: { label?: string; children: React.ReactNode }) {
	return (
		<details className="dsa-more">
			<summary>{props.label ?? "More settings"}</summary>
			<div className="dsa-more__body">{props.children}</div>
		</details>
	);
}

export function download(filename: string, content: string, type: string) {
	const blob = new Blob([content], { type });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function readFileText(file: File): Promise<string> {
	return file.text();
}
