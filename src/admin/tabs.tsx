/**
 * Die Bereiche des Design-System-Admins. Jeder Bereich bekommt die Entwurfs-Konfiguration
 * und eine update-Funktion (Kopie wird übergeben und darf verändert werden).
 *
 * Leitlinie: das Wichtigste sofort sichtbar und kompakt (wie im CoreFramework),
 * Technisches und Seltenes unter „Weitere Einstellungen“.
 */
import * as React from "react";
import { resolveColor, resolveDark } from "../engine/colors";
import type { FontAssets, UploadedFont } from "../engine/fonts";
import type { GeneratedCss } from "../engine/generate-css";
import { buildScale, stepNames, type ScaleStep } from "../engine/scales";
import {
	CORE_ROLES,
	OPTIONAL_ROLES,
	rolesUsingColor,
	type ColorMode,
	type CoreRole,
	type DesignSystemConfig,
	type FluidScale,
	type FontChoice,
	type PaletteColor,
	type ValidationIssue,
} from "../engine/schema";
import { toSlug } from "../io/core-format";
import { ColorInput, ColorText, Field, More, NumberInput, Section, Segmented, Select, SwatchPicker, Toggle } from "./fields";
import { sampleStack } from "./preview";

export type Update = (fn: (draft: DesignSystemConfig) => void) => void;

export interface TabProps {
	config: DesignSystemConfig;
	update: Update;
	issues: ValidationIssue[];
	generated: GeneratedCss | null;
	fonts: FontAssets;
}

const issueAt = (issues: ValidationIssue[], path: string) => issues.find((i) => i.path === path)?.message;

const Chevron = () => (
	<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
		<path d="m6 9 6 6 6-6" />
	</svg>
);

const GROUPS: Array<{ id: PaletteColor["group"]; label: string }> = [
	{ id: "brand", label: "Brand colors" },
	{ id: "neutral", label: "Neutral colors" },
	{ id: "status", label: "Status colors" },
	{ id: "custom", label: "More colors" },
];

export const ROLE_INFO: Record<CoreRole, { label: string; help: string }> = {
	brand: { label: "Accent & buttons", help: "Buttons, focus outlines, highlights. The text color on buttons is picked automatically for readability." },
	text: { label: "Text", help: "Headings and body text" },
	textSecondary: { label: "Text, secondary", help: "Intros and subtitles" },
	muted: { label: "Text, subtle", help: "Dates, captions. Leave empty = same as the template." },
	background: { label: "Page background", help: "Background of the whole page" },
	surface: { label: "Cards & fields", help: "Cards, input fields, menus, cookie banner" },
	border: { label: "Lines & borders", help: "Dividers and borders" },
};

const ROLE_SHORT: Record<string, string> = {
	brand: "Buttons",
	text: "Text",
	textSecondary: "Text 2",
	muted: "Subtle",
	background: "Background",
	surface: "Cards",
	border: "Lines",
	"links.color": "Links",
	"links.hoverColor": "Link hover",
};

const WEIGHTS = [
	{ value: 100, label: "100 · Thin" },
	{ value: 200, label: "200 · Extra Light" },
	{ value: 300, label: "300 · Light" },
	{ value: 400, label: "400 · Regular" },
	{ value: 500, label: "500 · Medium" },
	{ value: 600, label: "600 · Semi Bold" },
	{ value: 700, label: "700 · Bold" },
	{ value: 800, label: "800 · Extra Bold" },
	{ value: 900, label: "900 · Black" },
];

/** Farbwert, wie er im gewählten Farbschema auf der Website erscheint. */
const shownColor = (c: PaletteColor, cm: ColorMode) => (cm === "dark" ? resolveDark(c) : c.light);

// ===========================================================================
// Farben
// ===========================================================================

function uniqueSlug(base: string, taken: Set<string>): string {
	const letters = "abcdefghijklmnopqrstuvwxyz";
	let slug = toSlug(base);
	for (let i = 0; taken.has(slug); i++) slug = `${toSlug(base).slice(0, 36)}-${letters[i % 26]}${i >= 26 ? letters[Math.floor(i / 26) % 26] : ""}`;
	return slug;
}

function ColorModeCard({ config, update }: Pick<TabProps, "config" | "update">) {
	const find = (role: CoreRole) => config.colors.find((c) => c.id === config.roles[role]);
	const bg = find("background");
	const text = find("text");
	const pic = (m: "light" | "dark") => {
		const b = bg ? (m === "light" ? bg.light : resolveDark(bg)) : m === "light" ? "#fafafa" : "#0a0a0a";
		const t = text ? (m === "light" ? text.light : resolveDark(text)) : m === "light" ? "#171717" : "#ededed";
		return (
			<span key={m} style={{ background: b, color: t }}>
				<i />
				<i />
			</span>
		);
	};
	const modes: Array<{ value: ColorMode; title: string; text: string; pics: Array<"light" | "dark"> }> = [
		{ value: "both", title: "Light & dark", text: "Follows the device setting; visitors can switch in the footer.", pics: ["light", "dark"] },
		{ value: "light", title: "Light only", text: "Always light. The switch in the footer is hidden.", pics: ["light"] },
		{ value: "dark", title: "Dark only", text: "Always dark. The switch in the footer is hidden.", pics: ["dark"] },
	];
	return (
		<Section title="Color scheme" intro="Should your website be light, dark or offer both?">
			<div className="dsa-modes" role="radiogroup" aria-label="Color scheme">
				{modes.map((m) => (
					<button key={m.value} type="button" role="radio" aria-checked={config.colorMode === m.value} className="dsa-mode" onClick={() => update((d) => (d.colorMode = m.value))}>
						<span className="dsa-mode__pic">{m.pics.map(pic)}</span>
						<strong>{m.title}</strong>
						<small>{m.text}</small>
					</button>
				))}
			</div>
		</Section>
	);
}

function ColorRow(props: {
	color: PaletteColor;
	index: number;
	prevIndex: number;
	nextIndex: number;
	config: DesignSystemConfig;
	update: Update;
	issues: ValidationIssue[];
	open: boolean;
	onToggle: () => void;
	autoSlug: boolean;
	setAutoSlug: (on: boolean) => void;
}) {
	const { color, index, config, update } = props;
	const cm = config.colorMode;
	const resolved = React.useMemo(() => resolveColor(color), [color]);
	const used = rolesUsingColor(config, color.id);
	const dark = resolveDark(color);
	const value = shownColor(color, cm);
	const set = (fn: (c: PaletteColor) => void) => update((d) => fn(d.colors[index]));
	const setValue = (hex: string) => set((c) => (cm === "dark" ? (c.dark = hex) : (c.light = hex)));
	const slugError = issueAt(props.issues, `colors.${index}.slug`);
	const valueError = issueAt(props.issues, `colors.${index}.${cm === "dark" ? "dark" : "light"}`);
	const labelError = issueAt(props.issues, `colors.${index}.label`);
	const v = `--${config.variablePrefix}${color.slug}`;
	const modes = cm === "both" ? (["light", "dark"] as const) : ([cm] as const);
	return (
		<div className={`dsa-crow${props.open ? " is-open" : ""}`}>
			<div
				className="dsa-crow__head"
				onClick={props.onToggle}
				role="button"
				aria-expanded={props.open}
				tabIndex={0}
				onKeyDown={(e) => e.target === e.currentTarget && (e.key === "Enter" || e.key === " ") && (e.preventDefault(), props.onToggle())}
			>
				<span onClick={(e) => e.stopPropagation()}>
					<SwatchPicker value={value} onChange={setValue} label={color.label} />
				</span>
				<span className="dsa-crow__name">
					<span className="dsa-crow__title">
						<strong>{color.label}</strong>
						{used.map((r) => (
							<span key={r} className="dsa-chip dsa-chip--brand">
								{ROLE_SHORT[r] ?? r}
							</span>
						))}
						{slugError || valueError || labelError ? <span className="dsa-badge">!</span> : null}
					</span>
					<code>{v}</code>
				</span>
				<ColorText value={value} onChange={setValue} label={`${color.label} – color value`} />
				{cm === "both" ? (
					<span className="dsa-crow__dark" title={`Dark value ${dark}`}>
						<span className="dsa-dot" style={{ background: dark }} />
						{color.dark === "auto" ? "Dark: auto" : "Dark: custom"}
					</span>
				) : (
					<span />
				)}
				<span className="dsa-chev">
					<Chevron />
				</span>
			</div>
			{props.open ? (
				<div className="dsa-crow__body">
					<div className="dsa-grid">
						<Field label="Name" error={labelError}>
							{(id) => (
								<input
									id={id}
									className="dsa-input"
									value={color.label}
									maxLength={60}
									onChange={(e) => {
										const label = e.target.value;
										set((c) => {
											c.label = label;
											if (props.autoSlug && label.trim()) {
												const taken = new Set(config.colors.filter((x) => x.id !== c.id).map((x) => x.slug));
												c.slug = uniqueSlug(label, taken);
											}
										});
									}}
								/>
							)}
						</Field>
						<Field label="Variable name" error={slugError}>
							{(id) => (
								<input
									id={id}
									className="dsa-input dsa-mono"
									value={color.slug}
									maxLength={40}
									spellCheck={false}
									onChange={(e) => {
										props.setAutoSlug(false);
										const slug = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-");
										set((c) => (c.slug = slug));
									}}
								/>
							)}
						</Field>
						<Field label="Group">
							{(id) => <Select id={id} value={color.group} options={GROUPS.map((g) => ({ value: g.id, label: g.label }))} onChange={(g) => set((c) => (c.group = g))} />}
						</Field>
						{cm === "both" ? (
							<Field label="Dark value" help={color.dark === "auto" ? "Calculated from the light value." : undefined}>
								{(id) => (
									<div className="dsa-stack" style={{ gap: 8 }}>
										<Segmented
											label="Dark value"
											full
											value={color.dark === "auto" ? "auto" : "manual"}
											options={[
												{ value: "auto", label: "Automatic" },
												{ value: "manual", label: "Custom" },
											]}
											onChange={(m) => set((c) => (c.dark = m === "auto" ? "auto" : dark))}
										/>
										{color.dark !== "auto" ? <ColorInput id={id} label="Dark value" value={color.dark} onChange={(hex) => set((c) => (c.dark = hex))} /> : null}
									</div>
								)}
							</Field>
						) : null}
					</div>
					<h4 style={{ margin: "20px 0 10px" }}>Shades</h4>
					<div className="dsa-grid">
						<Field label="Darker shades">
							{(id) => <NumberInput id={id} value={color.shades} min={0} max={10} onChange={(n) => set((c) => ((c.shades = Math.round(n)), delete c.locked))} />}
						</Field>
						<Field label="Lighter shades">
							{(id) => <NumberInput id={id} value={color.tints} min={0} max={10} onChange={(n) => set((c) => ((c.tints = Math.round(n)), delete c.locked))} />}
						</Field>
						<div className="dsa-field" style={{ justifyContent: "flex-end", paddingBottom: 6 }}>
							<Toggle checked={color.transparencies} onChange={(on) => set((c) => (c.transparencies = on))} label="Transparencies" help="5% to 90% opacity" />
						</div>
					</div>
					{resolved.shades.length || resolved.tints.length ? (
						<div style={{ marginTop: 10 }}>
							{modes.map((m) => (
								<div key={m} className="dsa-ramp" title={m === "light" ? "Light" : "Dark"}>
									{[...resolved.shades].reverse().map((s, i) => (
										<span key={`d${i}`} style={{ background: s[m] }} title={`${v}-d-${resolved.shades.length - i}`} />
									))}
									<span style={{ background: resolved.base[m], flex: 1.6 }} title={v} />
									{resolved.tints.map((s, i) => (
										<span key={`l${i}`} style={{ background: s[m] }} title={`${v}-l-${i + 1}`} />
									))}
								</div>
							))}
						</div>
					) : null}
					{color.locked ? (
						<p className="dsa-help" style={{ marginTop: 8 }}>
							These shades come exactly from a .core file.{" "}
							<button type="button" className="dsa-btn dsa-btn--sm" onClick={() => set((c) => delete c.locked)}>
								Recalculate
							</button>
						</p>
					) : null}
					<More label="Description">
						<Field label="Description" wide help="Only shown here in the admin, for your reference.">
							{(id) => (
								<input
									id={id}
									className="dsa-input"
									value={color.description ?? ""}
									maxLength={200}
									placeholder="e.g. what it is used for"
									onChange={(e) => set((c) => (c.description = e.target.value || undefined))}
								/>
							)}
						</Field>
					</More>
					<div className="dsa-actions" style={{ marginTop: 16 }}>
						<button type="button" className="dsa-btn dsa-btn--sm" disabled={props.prevIndex < 0} onClick={() => update((d) => d.colors.splice(props.prevIndex, 0, ...d.colors.splice(index, 1)))}>
							↑ Move up
						</button>
						<button type="button" className="dsa-btn dsa-btn--sm" disabled={props.nextIndex < 0} onClick={() => update((d) => d.colors.splice(props.nextIndex, 0, ...d.colors.splice(index, 1)))}>
							↓ Move down
						</button>
						<button
							type="button"
							className="dsa-btn dsa-btn--sm"
							disabled={config.colors.length >= 60}
							onClick={() =>
								update((d) => {
									const taken = new Set(d.colors.map((x) => x.slug));
									const copy = structuredClone(d.colors[index]);
									copy.id = `c${Date.now().toString(36)}`;
									copy.label = `${copy.label} (copy)`.slice(0, 60);
									copy.slug = uniqueSlug(`${copy.slug}-copy`, taken);
									d.colors.splice(index + 1, 0, copy);
								})
							}
						>
							Duplicate
						</button>
						<span style={{ flex: 1 }} />
						{used.length ? <span className="dsa-help">In use – assign a different color before deleting.</span> : null}
						<button
							type="button"
							className="dsa-btn dsa-btn--sm dsa-btn--danger"
							disabled={used.length > 0 || config.colors.length <= 1}
							onClick={() => {
								if (window.confirm(`Delete color “${color.label}”? The variable ${v} will then no longer exist on the website.`)) update((d) => d.colors.splice(index, 1));
							}}
						>
							Delete
						</button>
					</div>
				</div>
			) : null}
		</div>
	);
}

function RolesCard({ config, update, issues }: TabProps) {
	const cm = config.colorMode;
	const byId = new Map(config.colors.map((c) => [c.id, c]));
	const options = config.colors.map((c) => ({ value: c.id, label: c.label }));
	return (
		<Section title="Usage on the website" intro="Which color the template uses for what. All other colors are available as variables for your own blocks.">
			<div className="dsa-roles">
				{CORE_ROLES.map((role) => {
					const c = config.roles[role] ? byId.get(config.roles[role]!) : undefined;
					const err = issueAt(issues, `roles.${role}`);
					return (
						<div key={role} className="dsa-role">
							<div>
								<strong>{ROLE_INFO[role].label}</strong>
								{err ? <p className="dsa-error">{err}</p> : <span className="dsa-help">{ROLE_INFO[role].help}</span>}
							</div>
							<div className="dsa-role__pick">
								<span className="dsa-dot" style={{ background: c ? shownColor(c, cm) : "transparent", border: c ? undefined : "1px dashed var(--dsa-line)" }} />
								<Select
									value={config.roles[role] ?? ""}
									options={[...(OPTIONAL_ROLES.includes(role) ? [{ value: "", label: "Same as template" }] : []), ...options]}
									onChange={(id) => update((d) => ((d.roles as Record<CoreRole, string | null>)[role] = id === "" ? null : id))}
								/>
							</div>
						</div>
					);
				})}
			</div>
		</Section>
	);
}

function ContrastCard({ config, generated }: { config: DesignSystemConfig; generated: GeneratedCss | null }) {
	if (!generated) return null;
	const both = config.colorMode === "both";
	const failing = generated.contrast.filter((c) => !c.ok);
	const passing = generated.contrast.filter((c) => c.ok);
	const row = (c: (typeof generated.contrast)[number]) => (
		<li key={`${c.label}-${c.mode}`}>
			<span className="dsa-contrast__aa" style={{ background: c.bg, color: c.fg }}>
				Aa
			</span>
			<span>
				{c.label}
				{both ? <span className="dsa-help" style={{ display: "inline" }}> · {c.mode}</span> : null}
			</span>
			<span className="dsa-contrast__ratio">{c.ratio.toFixed(2)} : 1</span>
			<span className={c.ok ? "dsa-pass" : "dsa-fail"}>{c.ok ? "OK" : `min. ${c.required}`}</span>
		</li>
	);
	return (
		<Section
			title="Readability"
			intro={
				failing.length
					? `${failing.length} of ${generated.contrast.length} combinations are hard to read (below WCAG AA). You can still save.`
					: `All ${generated.contrast.length} combinations are easy to read (WCAG AA).`
			}
		>
			{failing.length ? <ul className="dsa-contrast">{failing.map(row)}</ul> : null}
			<More label={`All passed checks (${passing.length})`}>
				<ul className="dsa-contrast">{passing.map(row)}</ul>
			</More>
		</Section>
	);
}

export function ColorsTab(props: TabProps) {
	const { config, update, issues } = props;
	const [open, setOpen] = React.useState<string | null>(null);
	const [autoSlug, setAutoSlug] = React.useState<Set<string>>(new Set());
	const add = (group: PaletteColor["group"]) => {
		const id = `c${Date.now().toString(36)}`;
		update((d) => {
			const taken = new Set(d.colors.map((x) => x.slug));
			const last = d.colors.map((c) => c.group).lastIndexOf(group);
			const color: PaletteColor = { id, label: "New color", slug: uniqueSlug("new-color", taken), group, light: "#3b82f6", dark: "auto", shades: 0, tints: 0, transparencies: false };
			if (last >= 0) d.colors.splice(last + 1, 0, color);
			else d.colors.push(color);
		});
		setAutoSlug((s) => new Set(s).add(id));
		setOpen(id);
	};
	return (
		<>
			<ColorModeCard config={config} update={update} />
			<Section
				title="Palette"
				intro="Click a swatch to open the color picker. Enter values as hex (#0f766e) or OKLCH. Expand a row for shades and more."
				flush
			>
				{GROUPS.map((g) => {
					const indices = config.colors.map((c, i) => (c.group === g.id ? i : -1)).filter((i) => i >= 0);
					if (!indices.length && g.id !== "custom") return null;
					return (
						<div key={g.id} className="dsa-cgroup">
							<div className="dsa-cgroup__head">
								<h4>{g.label}</h4>
								<button type="button" className="dsa-btn dsa-btn--sm dsa-btn--ghost" onClick={() => add(g.id)} disabled={config.colors.length >= 60}>
									+ Color
								</button>
							</div>
							{indices.length === 0 ? (
								<p className="dsa-help" style={{ padding: "0 20px 14px" }}>
									Your own extra colors, e.g. for highlights in individual blocks.
								</p>
							) : null}
							{indices.map((i, k) => {
								const c = config.colors[i];
								return (
									<ColorRow
										key={c.id}
										color={c}
										index={i}
										prevIndex={k > 0 ? indices[k - 1] : -1}
										nextIndex={k < indices.length - 1 ? indices[k + 1] : -1}
										config={config}
										update={update}
										issues={issues}
										open={open === c.id}
										onToggle={() => setOpen(open === c.id ? null : c.id)}
										autoSlug={autoSlug.has(c.id)}
										setAutoSlug={(on) =>
											setAutoSlug((s) => {
												const n = new Set(s);
												if (on) n.add(c.id);
												else n.delete(c.id);
												return n;
											})
										}
									/>
								);
							})}
						</div>
					);
				})}
			</Section>
			<RolesCard {...props} />
			<ContrastCard config={config} generated={props.generated} />
		</>
	);
}

// ===========================================================================
// Schriften
// ===========================================================================

const CATEGORY = { sans: "Sans-serif", serif: "Serif", mono: "Monospace" } as const;

function FontRole(props: { role: "heading" | "body"; config: DesignSystemConfig; update: Update; fonts: FontAssets }) {
	const { role, config, update, fonts } = props;
	const t = config.typography;
	const choice = t[role];
	const set = (next: Partial<FontChoice>) => update((d) => (d.typography[role] = { ...d.typography[role], ...next }));
	const families = [...new Set(fonts.uploads.map((u) => u.family))];
	const catalogFont = choice.source === "catalog" ? fonts.catalog.find((f) => f.id === choice.family) : undefined;
	const stack = sampleStack(choice, fonts);
	const heading = role === "heading";
	return (
		<Section title={heading ? "Headings" : "Body text"} intro={heading ? "Page titles, headings and card titles" : "Text, menus, buttons and forms"}>
			<div className="dsa-fontsample" style={{ fontFamily: stack }}>
				{heading ? (
					<>
						<div className="dsa-fontsample__big" style={{ fontWeight: t.displayWeight, letterSpacing: `${t.letterSpacingHeading}em` }}>
							Clear design that works
						</div>
						<div className="dsa-fontsample__text" style={{ fontWeight: t.headingWeight, fontSize: 20, color: "inherit" }}>
							Subheading in weight {t.headingWeight}
						</div>
					</>
				) : (
					<>
						<div className="dsa-fontsample__big" style={{ fontSize: 24 }}>
							Aa Bb Cc 0123456789
						</div>
						<div className="dsa-fontsample__text" style={{ lineHeight: t.lineHeightBody }}>
							The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs.
						</div>
					</>
				)}
			</div>
			<div className="dsa-grid dsa-grid--2">
				<Field label="Source" wide>
					{() => (
						<Segmented
							label="Source"
							value={choice.source}
							options={[
								{ value: "template", label: "Template (Inter)" },
								{ value: "catalog", label: "Font library" },
								{ value: "upload", label: "Custom font" },
								{ value: "system", label: "System font" },
							]}
							onChange={(source) => {
								if (source === "template") set({ source, family: "Inter", fallback: "sans" });
								else if (source === "catalog") {
									const f = fonts.catalog.find((x) => x.id === choice.family) ?? fonts.catalog[0];
									if (f) set({ source, family: f.id, fallback: f.category, italic: false });
								} else if (source === "upload") set({ source, family: families[0] ?? "Custom font", italic: false });
								else set({ source, family: "System", italic: false });
							}}
						/>
					)}
				</Field>
				{choice.source === "catalog" ? (
					<Field label="Font" help={catalogFont ? `${CATEGORY[catalogFont.category]} · self-hosted, no Google` : undefined}>
						{(id) => (
							<Select
								id={id}
								value={choice.family}
								options={fonts.catalog.map((f) => ({ value: f.id, label: `${f.label} · ${CATEGORY[f.category]}` }))}
								onChange={(family) => set({ family, fallback: fonts.catalog.find((f) => f.id === family)?.category ?? choice.fallback, italic: false })}
							/>
						)}
					</Field>
				) : null}
				{choice.source === "upload" ? (
					families.length ? (
						<Field label="Font">
							{(id) => <Select id={id} value={choice.family} options={families.map((f) => ({ value: f, label: f }))} onChange={(family) => set({ family })} />}
						</Field>
					) : (
						<p className="dsa-help dsa-field--wide">No custom font yet – upload a WOFF2 file below under “Custom fonts”.</p>
					)
				) : null}
				{choice.source === "system" ? (
					<Field label="Type" help="No file is loaded.">
						{(id) => (
							<Select
								id={id}
								value={choice.fallback}
								options={(["sans", "serif", "mono"] as const).map((v) => ({ value: v, label: CATEGORY[v] }))}
								onChange={(fallback) => set({ fallback })}
							/>
						)}
					</Field>
				) : null}
				{heading ? (
					<>
						<Field label="Page title weight (H1)">{(id) => <Select id={id} value={t.displayWeight} options={WEIGHTS} onChange={(n) => update((d) => (d.typography.displayWeight = n))} />}</Field>
						<Field label="Heading weight (H2–H6)">{(id) => <Select id={id} value={t.headingWeight} options={WEIGHTS} onChange={(n) => update((d) => (d.typography.headingWeight = n))} />}</Field>
					</>
				) : null}
			</div>
			<More>
				<div className="dsa-grid">
					{heading ? (
						<>
							<Field label="Line height">
								{(id) => <NumberInput id={id} value={t.lineHeightHeading} min={0.8} max={2.5} step={0.05} onChange={(n) => update((d) => (d.typography.lineHeightHeading = n))} />}
							</Field>
							<Field label="Letter spacing" help="negative = tighter">
								{(id) => <NumberInput id={id} value={t.letterSpacingHeading} min={-0.1} max={0.2} step={0.005} unit="em" onChange={(n) => update((d) => (d.typography.letterSpacingHeading = n))} />}
							</Field>
						</>
					) : (
						<Field label="Line height">
							{(id) => <NumberInput id={id} value={t.lineHeightBody} min={1} max={2.5} step={0.05} onChange={(n) => update((d) => (d.typography.lineHeightBody = n))} />}
						</Field>
					)}
					{choice.source === "catalog" || choice.source === "upload" ? (
						<Field label="Fallback font" help="Shown until the font has loaded.">
							{(id) => (
								<Select
									id={id}
									value={choice.fallback}
									options={(["sans", "serif", "mono"] as const).map((v) => ({ value: v, label: CATEGORY[v] }))}
									onChange={(fallback) => set({ fallback })}
								/>
							)}
						</Field>
					) : null}
					{choice.source === "catalog" ? (
						<div className="dsa-field dsa-field--wide">
							<Toggle
								checked={choice.italic}
								onChange={(italic) => set({ italic })}
								label="Load italic style"
								help={catalogFont?.italic ? "Only needed if you use italic text." : "Not available for this font."}
							/>
						</div>
					) : null}
				</div>
			</More>
		</Section>
	);
}

function UploadFonts(props: { fonts: FontAssets; onUpload: (file: File, meta: { family: string; weight: string; style: string }) => Promise<string | null>; onDelete: (font: UploadedFont) => Promise<string | null> }) {
	const [file, setFile] = React.useState<File | null>(null);
	const [family, setFamily] = React.useState("");
	const [weight, setWeight] = React.useState("400");
	const [style, setStyle] = React.useState<"normal" | "italic">("normal");
	const [busy, setBusy] = React.useState(false);
	const [msg, setMsg] = React.useState<{ kind: "ok" | "error"; text: string } | null>(null);
	const inputRef = React.useRef<HTMLInputElement>(null);
	const submit = async () => {
		if (!file) return;
		setBusy(true);
		setMsg(null);
		const error = await props.onUpload(file, { family: family.trim(), weight: weight.trim(), style });
		setBusy(false);
		if (error) setMsg({ kind: "error", text: error });
		else {
			setMsg({ kind: "ok", text: `“${family}” uploaded – now select it above under “Custom font”.` });
			setFile(null);
			if (inputRef.current) inputRef.current.value = "";
		}
	};
	return (
		<Section title="Custom fonts" intro="Upload a WOFF2 file (max. 2 MB). Please respect the font license. The file is served from your own domain.">
			{msg ? (
				<div className={`dsa-msg dsa-msg--${msg.kind}`} style={{ marginBottom: 12 }}>
					{msg.text}
				</div>
			) : null}
			<div className="dsa-upload">
				<Field label="File (.woff2)">
					{(id) => (
						<input
							ref={inputRef}
							id={id}
							type="file"
							accept=".woff2,font/woff2"
							onChange={(e) => {
								const f = e.target.files?.[0] ?? null;
								setFile(f);
								if (f && !family) {
									const base = f.name.replace(/\.woff2$/i, "").replace(/[-_](?:regular|variable|vf|wght|latin|normal|italic|\d+)+/gi, " ");
									setFamily(base.replace(/[^A-Za-z0-9 -]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60));
								}
								if (f && /italic/i.test(f.name)) setStyle("italic");
							}}
						/>
					)}
				</Field>
				<Field label="Font name">{(id) => <input id={id} className="dsa-input" value={family} maxLength={60} onChange={(e) => setFamily(e.target.value)} />}</Field>
				<Field label="Weight" help="e.g. 400 or 100-900 (variable)">
					{(id) => <input id={id} className="dsa-input dsa-mono" value={weight} onChange={(e) => setWeight(e.target.value)} />}
				</Field>
				<Field label="Style">
					{(id) => (
						<Select
							id={id}
							value={style}
							options={[
								{ value: "normal", label: "Normal" },
								{ value: "italic", label: "Italic" },
							]}
							onChange={setStyle}
						/>
					)}
				</Field>
				<div>
					<button type="button" className="dsa-btn dsa-btn--primary" disabled={!file || !family.trim() || busy} onClick={submit}>
						{busy ? "Uploading …" : "Upload"}
					</button>
				</div>
			</div>
			{props.fonts.uploads.length ? (
				<ul className="dsa-list">
					{props.fonts.uploads.map((u) => (
						<li key={u.id}>
							<span>
								<strong style={{ fontFamily: `"${u.family}"` }}>{u.family}</strong>{" "}
								<span className="dsa-help" style={{ display: "inline" }}>
									{Array.isArray(u.weight) ? u.weight.join("–") : u.weight} · {u.style === "italic" ? "italic" : "normal"} · {Math.round(u.size / 1024)} KB
								</span>
							</span>
							<button
								type="button"
								className="dsa-btn dsa-btn--sm dsa-btn--danger"
								onClick={async () => {
									if (!window.confirm(`Delete font file “${u.family}” (${u.style})?`)) return;
									const error = await props.onDelete(u);
									setMsg(error ? { kind: "error", text: error } : { kind: "ok", text: "Font file deleted." });
								}}
							>
								Delete
							</button>
						</li>
					))}
				</ul>
			) : null}
		</Section>
	);
}

export function FontsTab(props: TabProps & { onUpload: Parameters<typeof UploadFonts>[0]["onUpload"]; onDelete: Parameters<typeof UploadFonts>[0]["onDelete"] }) {
	return (
		<>
			<FontRole role="heading" config={props.config} update={props.update} fonts={props.fonts} />
			<FontRole role="body" config={props.config} update={props.update} fonts={props.fonts} />
			<UploadFonts fonts={props.fonts} onUpload={props.onUpload} onDelete={props.onDelete} />
		</>
	);
}

// ===========================================================================
// Skalen (Schriftgrößen + Abstände)
// ===========================================================================

const RATIOS = [
	{ value: 1.067, label: "1.067 · Minor Second" },
	{ value: 1.125, label: "1.125 · Major Second" },
	{ value: 1.2, label: "1.2 · Minor Third" },
	{ value: 1.25, label: "1.25 · Major Third" },
	{ value: 1.333, label: "1.333 · Perfect Fourth" },
	{ value: 1.414, label: "1.414 · Augmented Fourth" },
	{ value: 1.5, label: "1.5 · Perfect Fifth" },
	{ value: 1.618, label: "1.618 · Golden Ratio" },
];

function RatioInput(props: { id: string; value: number; onChange: (v: number) => void }) {
	const preset = RATIOS.some((r) => r.value === props.value);
	return (
		<div className="dsa-stack" style={{ gap: 6 }}>
			<Select id={props.id} value={preset ? props.value : 0} options={[...RATIOS, { value: 0, label: "Custom value …" }]} onChange={(n) => n && props.onChange(n)} />
			{!preset ? <NumberInput value={props.value} min={1} max={2} step={0.001} onChange={props.onChange} /> : null}
		</div>
	);
}

function safeScale(scale: FluidScale, kind: "text" | "space"): ScaleStep[] {
	try {
		return buildScale(scale, kind);
	} catch {
		return stepNames(scale.stepsBelow, scale.stepsAbove).map((step) => ({ step, name: `${kind}-${step}`, value: "", min: 0, max: 0 }));
	}
}

const stepLabel = (s: ScaleStep) => `${s.step} · ${s.min === s.max ? s.min : `${s.min}–${s.max}`} px`;

function ScaleEditor(props: {
	kind: "text" | "space";
	scale: FluidScale;
	onChange: (fn: (s: FluidScale) => void) => void;
	steps: ScaleStep[];
	prefix: string;
	issuesPrefix: string;
	issues: ValidationIssue[];
	sampleFont?: { heading: string; body: string; weight: number };
}) {
	const s = props.scale;
	const set = props.onChange;
	const largest = Math.max(1, ...props.steps.map((x) => Math.max(x.min, x.max)));
	const what = props.kind === "text" ? "font size" : "spacing";
	return (
		<div className="dsa-scale">
			<div className="dsa-scale__settings">
				<h4>Mobile</h4>
				<Field label={`Base ${what} (m)`}>{(id) => <NumberInput id={id} value={s.minBase} min={4} max={64} step={0.5} unit="px" onChange={(n) => set((x) => (x.minBase = n))} />}</Field>
				<Field label="Scale ratio per step">{(id) => <RatioInput id={id} value={s.minRatio} onChange={(n) => set((x) => (x.minRatio = n))} />}</Field>
				<h4>Desktop</h4>
				<Field label={`Base ${what} (m)`}>{(id) => <NumberInput id={id} value={s.maxBase} min={4} max={96} step={0.5} unit="px" onChange={(n) => set((x) => (x.maxBase = n))} />}</Field>
				<Field label="Scale ratio per step">{(id) => <RatioInput id={id} value={s.maxRatio} onChange={(n) => set((x) => (x.maxRatio = n))} />}</Field>
				<More label="Advanced">
					<div className="dsa-stack">
						<Field label="Start growing at screen width" help="Below this, the mobile values apply.">
							{(id) => <NumberInput id={id} value={s.minViewport} min={240} max={1200} step={10} unit="px" onChange={(n) => set((x) => (x.minViewport = Math.round(n)))} />}
						</Field>
						<Field label="… up to screen width" help="Above this, the desktop values apply." error={issueAt(props.issues, `${props.issuesPrefix}.maxViewport`)}>
							{(id) => <NumberInput id={id} value={s.maxViewport} min={600} max={2560} step={10} unit="px" onChange={(n) => set((x) => (x.maxViewport = Math.round(n)))} />}
						</Field>
						<Toggle
							checked={s.fixSmallSteps}
							onChange={(on) => set((x) => (x.fixSmallSteps = on))}
							label="Let small steps grow too"
							help="Prevents small steps from being smaller on desktop than on mobile."
						/>
					</div>
				</More>
			</div>
			<div className="dsa-scale__list">
				<div className="dsa-scale__add">
					<button type="button" className="dsa-btn dsa-btn--sm dsa-btn--ghost" disabled={s.stepsBelow >= 6} onClick={() => set((x) => (x.stepsBelow += 1))}>
						+ smaller step
					</button>
					<button type="button" className="dsa-btn dsa-btn--sm dsa-btn--ghost" disabled={s.stepsBelow <= 0} onClick={() => set((x) => (x.stepsBelow -= 1))} aria-label="Remove smallest step">
						−
					</button>
				</div>
				{props.steps.map((st) => {
					const isBase = st.step === "m";
					const small = /s$/.test(st.step) || isBase;
					return (
						<div key={st.step} className={`dsa-step${isBase ? " dsa-step--base" : ""}${st.min > st.max ? " dsa-step--warn" : ""}`}>
							<code title={st.value}>--{props.prefix + st.name}</code>
							<span className="dsa-step__px" title="Mobile / Desktop">
								<span>{st.min} px</span>
								<b>{st.max} px</b>
							</span>
							{props.kind === "text" && props.sampleFont ? (
								<span
									className="dsa-sample"
									style={{ fontSize: Math.min(st.max, 96), fontFamily: small ? props.sampleFont.body : props.sampleFont.heading, fontWeight: small ? 400 : props.sampleFont.weight }}
								>
									Sample text
								</span>
							) : (
								<span className="dsa-bars" aria-hidden>
									<span style={{ width: `${(st.min / largest) * 100}%` }} />
									<span style={{ width: `${(st.max / largest) * 100}%` }} />
								</span>
							)}
						</div>
					);
				})}
				<div className="dsa-scale__add" style={{ borderTop: "1px solid var(--dsa-line)" }}>
					<button type="button" className="dsa-btn dsa-btn--sm dsa-btn--ghost" disabled={s.stepsAbove >= 8} onClick={() => set((x) => (x.stepsAbove += 1))}>
						+ larger step
					</button>
					<button type="button" className="dsa-btn dsa-btn--sm dsa-btn--ghost" disabled={s.stepsAbove <= 0} onClick={() => set((x) => (x.stepsAbove -= 1))} aria-label="Remove largest step">
						−
					</button>
				</div>
			</div>
		</div>
	);
}

export function TypeTab({ config, update, issues, generated, fonts }: TabProps) {
	const t = config.typography;
	const steps = generated?.typeScale ?? safeScale(t.scale, "text");
	const stepOptions = steps.map((s) => ({ value: s.step, label: stepLabel(s) }));
	return (
		<>
			<Toggle
				boxed
				checked={t.applyToTemplate}
				onChange={(on) => update((d) => (d.typography.applyToTemplate = on))}
				label="Apply font sizes to the website"
				help="On: body text, headings and page titles use this scale. Off: the sizes are only available as variables (--text-m …) for your own blocks."
			/>
			<Section title="Font sizes" intro="Each step grows smoothly from the mobile to the desktop value – no breakpoints needed." flush>
				<ScaleEditor
					kind="text"
					scale={t.scale}
					steps={steps}
					prefix={config.variablePrefix}
					issuesPrefix="typography.scale"
					issues={issues}
					onChange={(fn) => update((d) => fn(d.typography.scale))}
					sampleFont={{ heading: sampleStack(t.heading, fonts), body: sampleStack(t.body, fonts), weight: t.headingWeight }}
				/>
			</Section>
			<Section title="Headings" intro="Which size should each heading get?">
				<div className="dsa-hmap">
					{(["h1", "h2", "h3", "h4", "h5", "h6"] as const).map((h) => {
						const err = issueAt(issues, `typography.headingMap.${h}`);
						return (
							<label key={h} className="dsa-hmap__item">
								<b>{h.toUpperCase()}</b>
								<Select
									value={t.headingMap[h]}
									options={stepOptions.some((o) => o.value === t.headingMap[h]) ? stepOptions : [{ value: t.headingMap[h], label: `${t.headingMap[h]} (missing)` }, ...stepOptions]}
									onChange={(v) => update((d) => (d.typography.headingMap[h] = v))}
								/>
								{err ? <span className="dsa-error">{err}</span> : null}
							</label>
						);
					})}
				</div>
			</Section>
		</>
	);
}

export function SpacingTab({ config, update, issues, generated }: TabProps) {
	const sp = config.spacing;
	const steps = generated?.spaceScale ?? safeScale(sp.scale, "space");
	const names = steps.map((s) => s.step);
	const stepOptions = steps.map((s) => ({ value: s.step, label: stepLabel(s) }));
	const shortOptions = steps.map((s) => ({ value: s.step, label: s.step }));
	const sectionOptions = [
		...sp.pairs.filter(([a, b]) => names.includes(a) && names.includes(b)).map(([a, b]) => ({ value: `${a}-${b}`, label: `Pair ${a} → ${b}` })),
		...stepOptions,
	];
	if (!sectionOptions.some((o) => o.value === sp.sectionSpace)) sectionOptions.unshift({ value: sp.sectionSpace, label: `${sp.sectionSpace} (missing)` });
	const p = config.variablePrefix;
	return (
		<>
			<Toggle
				boxed
				checked={sp.applyToTemplate}
				onChange={(on) => update((d) => (d.spacing.applyToTemplate = on))}
				label="Apply spacing to the website"
				help="On: the template spacing, section spacing and page margin follow the scale. Off: the spacing values are only available as variables (--space-m …)."
			/>
			<Section title="Spacing" intro="For padding and margins. Each step grows smoothly from the mobile to the desktop value." flush>
				<ScaleEditor kind="space" scale={sp.scale} steps={steps} prefix={p} issuesPrefix="spacing.scale" issues={issues} onChange={(fn) => update((d) => fn(d.spacing.scale))} />
			</Section>
			<Section title="Page layout">
				<div className="dsa-grid dsa-grid--2">
					<Field label="Space between sections" help="Above and below each section" error={issueAt(issues, "spacing.sectionSpace")}>
						{(id) => <Select id={id} value={sp.sectionSpace} options={sectionOptions} onChange={(v) => update((d) => (d.spacing.sectionSpace = v))} />}
					</Field>
					<Field label="Page margin" help="Space between the screen edge and the content" error={issueAt(issues, "spacing.pagePadding")}>
						{(id) => <Select id={id} value={sp.pagePadding} options={stepOptions} onChange={(v) => update((d) => (d.spacing.pagePadding = v))} />}
					</Field>
					<Field label="Maximum content width" help="Template: 1200 px · always applies">
						{(id) => <NumberInput id={id} value={sp.containerWidth} min={640} max={2400} step={10} unit="px" onChange={(n) => update((d) => (d.spacing.containerWidth = Math.round(n)))} />}
					</Field>
				</div>
			</Section>
			<Section
				title="Spacing pairs"
				intro="A pair grows more: from the first step on mobile to the second on desktop."
				actions={
					<button
						type="button"
						className="dsa-btn dsa-btn--sm"
						disabled={sp.pairs.length >= 12 || names.length < 2}
						onClick={() => update((d) => d.spacing.pairs.push([names[Math.max(0, names.indexOf("m"))], names[Math.min(names.length - 1, names.indexOf("m") + 2)]]))}
					>
						+ Pair
					</button>
				}
			>
				{sp.pairs.length === 0 ? <p className="dsa-help">No pairs yet.</p> : null}
				<div className="dsa-pairs">
					{sp.pairs.map(([a, b], i) => (
						<div key={i} className="dsa-pair">
							<Select value={a} options={shortOptions} width={96} onChange={(v) => update((d) => (d.spacing.pairs[i][0] = v))} />
							<span aria-hidden>→</span>
							<Select value={b} options={shortOptions} width={96} onChange={(v) => update((d) => (d.spacing.pairs[i][1] = v))} />
							<code>
								--{p}space-{a}-{b}
							</code>
							<button type="button" className="dsa-btn dsa-btn--icon dsa-btn--ghost" aria-label="Remove pair" onClick={() => update((d) => d.spacing.pairs.splice(i, 1))}>
								×
							</button>
						</div>
					))}
				</div>
			</Section>
		</>
	);
}

// ===========================================================================
// Buttons, Links, Rundungen
// ===========================================================================

function LengthOrStep(props: { label: string; value: number | string; steps: ScaleStep[]; onChange: (v: number | string) => void; help?: string }) {
	const isStep = typeof props.value === "string";
	return (
		<Field label={props.label} help={props.help}>
			{(id) => (
				<div className="dsa-stack" style={{ gap: 6 }}>
					{isStep ? (
						<Select id={id} value={props.value as string} options={props.steps.map((s) => ({ value: s.step, label: stepLabel(s) }))} onChange={props.onChange} />
					) : (
						<NumberInput id={id} value={props.value as number} min={0} max={200} unit="px" onChange={props.onChange} />
					)}
					<Segmented
						label={props.label}
						value={isStep ? "step" : "px"}
						options={[
							{ value: "px", label: "Fixed value" },
							{ value: "step", label: "From spacing scale" },
						]}
						onChange={(m) => props.onChange(m === "px" ? 12 : "s")}
					/>
				</div>
			)}
		</Field>
	);
}

const BTN_RADII: Array<{ value: string; label: string; px?: number }> = [
	{ value: "0", label: "Square", px: 0 },
	{ value: "4", label: "Slight", px: 4 },
	{ value: "10", label: "Round", px: 10 },
	{ value: "pill", label: "Pill" },
	{ value: "custom", label: "Custom" },
];

export function ButtonsTab(props: TabProps) {
	const { config, update, generated } = props;
	const b = config.buttons;
	const steps = generated?.spaceScale ?? safeScale(config.spacing.scale, "space");
	const radiusMode = b.radius === "pill" ? "pill" : BTN_RADII.some((r) => r.px === b.radius) ? String(b.radius) : "custom";
	return (
		<>
			<Section title="Buttons" intro="Applies to all buttons on the website – including in forms and the cookie banner.">
				<div className="dsa-grid dsa-grid--2">
					<Field label="Corners" wide>
						{(id) => (
							<div className="dsa-row">
								<Segmented
									label="Corners"
									value={radiusMode}
									options={BTN_RADII.map((r) => ({ value: r.value, label: r.label }))}
									onChange={(m) => update((d) => (d.buttons.radius = m === "pill" ? "pill" : m === "custom" ? (typeof d.buttons.radius === "number" ? d.buttons.radius : 6) : Number(m)))}
								/>
								{radiusMode === "custom" && typeof b.radius === "number" ? (
									<NumberInput id={id} value={b.radius} min={0} max={100} unit="px" width={130} onChange={(n) => update((d) => (d.buttons.radius = n))} />
								) : null}
							</div>
						)}
					</Field>
					<Field label="Main button">
						{() => (
							<Segmented
								label="Main button"
								full
								value={b.primaryStyle}
								options={[
									{ value: "filled", label: "Filled" },
									{ value: "outline", label: "Outline only" },
								]}
								onChange={(v) => update((d) => (d.buttons.primaryStyle = v))}
							/>
						)}
					</Field>
					<Field label="Second button">
						{() => (
							<Segmented
								label="Second button"
								full
								value={b.secondaryStyle}
								options={[
									{ value: "filled", label: "Filled" },
									{ value: "outline", label: "Outline only" },
								]}
								onChange={(v) => update((d) => (d.buttons.secondaryStyle = v))}
							/>
						)}
					</Field>
					<Field label="On hover">
						{() => (
							<Segmented
								label="On hover"
								full
								value={b.hover}
								options={[
									{ value: "color", label: "Color" },
									{ value: "lift", label: "Lift" },
									{ value: "none", label: "None" },
								]}
								onChange={(v) => update((d) => (d.buttons.hover = v))}
							/>
						)}
					</Field>
					<Field label="Font weight">{(id) => <Select id={id} value={b.fontWeight} options={WEIGHTS} onChange={(n) => update((d) => (d.buttons.fontWeight = n))} />}</Field>
					<div className="dsa-field dsa-field--wide">
						<Toggle checked={b.uppercase} onChange={(on) => update((d) => (d.buttons.uppercase = on))} label="Uppercase" help="Button text in CAPITALS" />
					</div>
				</div>
				<More label="Size and letter spacing">
					<div className="dsa-grid dsa-grid--2">
						<LengthOrStep label="Padding top/bottom" value={b.paddingY} steps={steps} onChange={(v) => update((d) => (d.buttons.paddingY = v))} help="Template: 8 px" />
						<LengthOrStep label="Padding left/right" value={b.paddingX} steps={steps} onChange={(v) => update((d) => (d.buttons.paddingX = v))} help="Template: 20 px" />
						<Field label="Letter spacing">
							{(id) => <NumberInput id={id} value={b.letterSpacing} min={-0.05} max={0.3} step={0.01} unit="em" onChange={(n) => update((d) => (d.buttons.letterSpacing = n))} />}
						</Field>
					</div>
				</More>
			</Section>
			<Section title="Forms">
				<Toggle
					checked={config.output.formStyles}
					onChange={(on) => update((d) => (d.output.formStyles = on))}
					label="Style forms to match"
					help="Input fields and the submit button of the contact form use the colors, corners and button style set here. Off: default browser fields, as in the template."
				/>
			</Section>
		</>
	);
}

function ColorPick(p: { config: DesignSystemConfig; id: string; value: string; onChange: (v: string) => void }) {
	const c = p.config.colors.find((x) => x.id === p.value);
	return (
		<div className="dsa-role__pick">
			<span className="dsa-dot" style={{ background: c ? shownColor(c, p.config.colorMode) : "transparent" }} />
			<Select id={p.id} value={p.value} options={p.config.colors.map((x) => ({ value: x.id, label: x.label }))} onChange={p.onChange} />
		</div>
	);
}

export function LinksTab({ config, update, issues }: TabProps) {
	const l = config.links;
	return (
		<Section title="Links in text" intro="Applies to links in posts and pages. Navigation and buttons are not affected.">
			<div className="dsa-grid dsa-grid--2">
				<Field label="Color" error={issueAt(issues, "links.color")}>
					{(id) => <ColorPick config={config} id={id} value={l.color} onChange={(v) => update((d) => (d.links.color = v))} />}
				</Field>
				<Field label="Hover color" error={issueAt(issues, "links.hoverColor")}>
					{(id) => <ColorPick config={config} id={id} value={l.hoverColor} onChange={(v) => update((d) => (d.links.hoverColor = v))} />}
				</Field>
				<Field label="Underline" wide>
					{() => (
						<Segmented
							label="Underline"
							value={l.underline}
							options={[
								{ value: "always", label: "Always" },
								{ value: "hover", label: "On hover" },
								{ value: "never", label: "Never" },
							]}
							onChange={(v) => update((d) => (d.links.underline = v))}
						/>
					)}
				</Field>
			</div>
			{l.underline === "never" ? (
				<p className="dsa-msg dsa-msg--warn" style={{ marginTop: 14 }}>
					Without an underline, links can only be recognized by their color – make sure it clearly stands out from the text color.
				</p>
			) : null}
			<More label="Adjust line">
				<div className="dsa-grid">
					<Field label="Line thickness">{(id) => <NumberInput id={id} value={l.thickness} min={0.5} max={6} step={0.5} unit="px" onChange={(n) => update((d) => (d.links.thickness = n))} />}</Field>
					<Field label="Distance from text">{(id) => <NumberInput id={id} value={l.offset} min={0} max={0.6} step={0.05} unit="em" onChange={(n) => update((d) => (d.links.offset = n))} />}</Field>
				</div>
			</More>
		</Section>
	);
}

type Radius = "none" | "sm" | "md" | "lg" | number;

function RadiusTiles(props: { label: string; value: Radius | "concentric"; allowConcentric?: boolean; onChange: (v: Radius | "concentric") => void }) {
	const tiles: Array<{ value: string; label: string; r: number | null }> = [
		{ value: "none", label: "Square", r: 0 },
		{ value: "sm", label: "Small", r: 6 },
		{ value: "md", label: "Medium", r: 12 },
		{ value: "lg", label: "Large", r: 18 },
		...(props.allowConcentric ? [{ value: "concentric", label: "Matching", r: null }] : []),
		{ value: "px", label: "Custom", r: typeof props.value === "number" ? props.value : 8 },
	];
	const mode = typeof props.value === "number" ? "px" : props.value;
	return (
		<div className="dsa-row" style={{ alignItems: "flex-end" }}>
			<div className="dsa-tiles" role="radiogroup" aria-label={props.label}>
				{tiles.map((t) => (
					<button
						key={t.value}
						type="button"
						role="radio"
						aria-checked={mode === t.value}
						className="dsa-tile"
						title={t.value === "concentric" ? "Image radius + card padding – the corners run parallel" : undefined}
						onClick={() => props.onChange(t.value === "px" ? (typeof props.value === "number" ? props.value : 8) : (t.value as Radius | "concentric"))}
					>
						<i style={{ borderTopLeftRadius: t.r === null ? 20 : Math.min(t.r * 1.4, 32), borderStyle: t.r === null ? "dashed" : "solid" }} />
						{t.label}
					</button>
				))}
			</div>
			{typeof props.value === "number" ? <NumberInput value={props.value} min={0} max={200} unit="px" width={130} onChange={props.onChange} /> : null}
		</div>
	);
}

export function RadiiTab({ config, update }: TabProps) {
	return (
		<>
			<Section title="Images" intro="Corners of images in cards and posts. Template: Medium (12 px).">
				<RadiusTiles label="Images" value={config.radii.image} onChange={(v) => update((d) => (d.radii.image = v as Radius))} />
			</Section>
			<Section title="Cards" intro="Corners of cards and boxes. Template: Large (18 px). “Matching” aligns the card with the image so the corners run parallel.">
				<RadiusTiles label="Cards" value={config.radii.card} allowConcentric onChange={(v) => update((d) => (d.radii.card = v))} />
			</Section>
		</>
	);
}
