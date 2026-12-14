/**
 * Eigenes Preset-Format (lesbares JSON). Enthält die komplette Konfiguration,
 * keine hochgeladenen Schrift-Dateien (die liegen im R2-Bucket der jeweiligen Seite).
 */
import { validateConfig, type DesignSystemConfig, type ValidationIssue } from "../engine/schema";

export const PRESET_FORMAT = "emdash-design-system";
export const PRESET_VERSION = 1;

export interface DesignSystemPreset {
	format: typeof PRESET_FORMAT;
	version: number;
	name?: string;
	exportedAt: string;
	config: DesignSystemConfig;
}

export function exportPreset(config: DesignSystemConfig, name?: string): DesignSystemPreset {
	return {
		format: PRESET_FORMAT,
		version: PRESET_VERSION,
		...(name ? { name } : {}),
		exportedAt: new Date().toISOString(),
		config,
	};
}

export function exportPresetJson(config: DesignSystemConfig, name?: string): string {
	return `${JSON.stringify(exportPreset(config, name), null, "\t")}\n`;
}

export type ImportResult =
	| { ok: true; config: DesignSystemConfig; report: string[] }
	| { ok: false; error: string; issues?: ValidationIssue[] };

/** Nimmt ein Preset ({format, config}) oder eine nackte Konfiguration an. */
export function importPresetJson(text: string): ImportResult {
	let data: unknown;
	try {
		data = JSON.parse(text);
	} catch {
		return { ok: false, error: "The file is not valid JSON." };
	}
	if (!data || typeof data !== "object") return { ok: false, error: "Empty or invalid file." };
	const obj = data as Record<string, unknown>;
	const report: string[] = [];
	let config: unknown = obj;
	if (obj.format === PRESET_FORMAT) {
		if (typeof obj.version === "number" && obj.version > PRESET_VERSION) {
			return { ok: false, error: `Preset version ${obj.version} is newer than this plugin (${PRESET_VERSION}).` };
		}
		config = obj.config;
		if (typeof obj.name === "string") report.push(`Preset "${obj.name}" loaded.`);
	} else if ("modulesData" in obj) {
		return { ok: false, error: "This is a CoreFramework preset as JSON. Please load it via \"Import .core\"." };
	}
	const result = validateConfig(config);
	if (!result.ok) return { ok: false, error: "The preset contains invalid values.", issues: result.issues };
	return { ok: true, config: result.config, report };
}
