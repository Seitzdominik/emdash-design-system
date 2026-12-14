/**
 * emdash-design-system: Registrierung in astro.config.mjs
 *
 *   import { designSystem } from "emdash-design-system";
 *   emdash({ plugins: [designSystem()] })
 *
 * Weitere Einstiege:
 * - `emdash-design-system/astro`: <DesignSystemFonts /> für Base.astro
 * - `emdash-design-system/server`: readDesignTokens(), getLogo() für PDF, E-Mail, Webhooks (ohne Astro)
 * Einbau siehe EINBAU.md.
 */
import type { PluginDescriptor } from "emdash";
import { CAPABILITIES, PLUGIN_ID, VERSION } from "./meta";

export function designSystem(): PluginDescriptor {
	return {
		id: PLUGIN_ID,
		displayName: "Design System",
		description: "Visually adjust colors, fonts, sizes, spacing, buttons, links, corner radii and logo variants.",
		version: VERSION,
		entrypoint: "emdash-design-system/plugin",
		adminEntry: "emdash-design-system/admin",
		adminPages: [{ path: "/", label: "Design System", icon: "palette" }],
		format: "native",
		capabilities: [...CAPABILITIES],
	} as PluginDescriptor;
}

export default designSystem;
export { PLUGIN_ID, VERSION } from "./meta";
