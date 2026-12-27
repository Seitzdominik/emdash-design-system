/**
 * Feste Kennungen des Plugins. Plugin-ID und KV-Schlüssel nie ändern: Bestehende Seiten behalten damit ihre
 * Einstellungen (EmDash speichert ctx.kv in der Tabelle `options` unter `plugin:<id>:<key>`).
 */
export const PLUGIN_ID = "design-system";
export const VERSION = "0.3.0";

/** Erhöhen, wenn sich der CSS-Generator ändert → Cache wird beim nächsten Seitenaufruf neu erzeugt. */
export const GENERATOR_VERSION = 2;

export const KV_KEYS = {
	/** Einstellungen (DesignSystemConfig, versioniert) */
	config: "config",
	/** Fertig erzeugtes CSS für page:fragments */
	css: "cache:css",
	/** Hochgeladene Schriften (UploadedFont[]) */
	fonts: "fonts:index",
	/** Logo-Varianten (LogoSettings), seit 0.2.0 */
	logos: "logos",
	/** Vorschlag der KI (StoredProposal, höchstens einer), seit 0.3.0. Wirkt nicht auf die Website. */
	proposal: "proposal",
} as const;

/** Vollständiger Name in der Tabelle `options` (für Lesezugriffe ohne Plugin-Kontext). */
export const optionName = (key: (typeof KV_KEYS)[keyof typeof KV_KEYS]) => `plugin:${PLUGIN_ID}:${key}`;

export const CAPABILITIES = ["hooks.page-fragments:register"] as const;
